import type { ToolInvocation } from '@triagedesk/contract';
import type { Tool } from 'ai';
import { z } from 'zod';
import { checkRefundEligibility } from '../data/refundPolicy.js';
import { findAccount, findCustomerByEmail, listOrdersForCustomer } from '../data/store.js';
import type { Order } from '../data/types.js';

export const TOOL_NAMES = [
  'lookup_customer',
  'list_customer_orders',
  'get_order_status',
  'check_account_status',
  'check_refund_eligibility',
  'escalate_to_human',
] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

export type TriageTools = Record<ToolName, Tool>;

export interface ToolRecorder {
  /** Every call, in the order it happened, including failed ones (error set, output null). */
  invocations: ToolInvocation[];
  /** True once escalate_to_human has been called. */
  escalated: boolean;
}

const noInput = z.strictObject({});
const orderInput = z.strictObject({ order_id: z.string().regex(/^ord_[0-9]+$/) });
const escalationInput = z.strictObject({ reason: z.string().trim().min(1) });

function orderSummary(order: Order) {
  return {
    order_id: order.id,
    item_descriptions: order.items.map((item) => item.description),
    status: order.status,
    placed_at: order.placed_at,
    total_usd: order.total_usd,
  };
}

export function createTriageTools(
  customerEmail: string,
  now: () => Date = () => new Date(),
): { tools: TriageTools; recorder: ToolRecorder } {
  const recorder: ToolRecorder = { invocations: [], escalated: false };

  function recordedTool<Input>(
    name: ToolName,
    inputSchema: z.ZodType<Input>,
    description: string,
    run: (input: Input) => Promise<unknown>,
  ): Tool {
    return {
      description,
      inputSchema,
      strict: true,
      async execute(input: unknown) {
        // Reserve the position before awaiting any work. Parallel calls can finish out of order.
        const entry: ToolInvocation = { tool: name, input, output: null, error: null };
        recorder.invocations.push(entry);
        try {
          // Direct callers bypass the SDK's schema check.
          const args = inputSchema.parse(input);
          entry.output = await run(args);
          return entry.output;
        } catch (error) {
          entry.error =
            error instanceof z.ZodError ? 'Invalid tool input' : 'Tool execution failed';
          throw new Error(entry.error);
        }
      },
    };
  }

  async function senderOrders() {
    const customer = await findCustomerByEmail(customerEmail);
    return customer ? listOrdersForCustomer(customer.id) : null;
  }

  async function senderOrder(orderId: string) {
    const orders = await senderOrders();
    return orders?.find((order) => order.id === orderId) ?? null;
  }

  const tools: TriageTools = {
    lookup_customer: recordedTool(
      'lookup_customer',
      noInput,
      'Identify the sender. Returns whether they were found and their customer ID, name and plan.',
      async () => {
        const customer = await findCustomerByEmail(customerEmail);
        if (!customer) return { found: false };
        return { found: true, customer_id: customer.id, name: customer.name, plan: customer.plan };
      },
    ),
    list_customer_orders: recordedTool(
      'list_customer_orders',
      noInput,
      'Match the sender’s description to an order when the ID is missing or unclear. ' +
        'Returns IDs, item descriptions, status, placement date and USD total, newest first.',
      async () => {
        const orders = await senderOrders();

        if (!orders) return { found: false, orders: [] };

        return { found: true, orders: orders.map(orderSummary) };
      },
    ),
    get_order_status: recordedTool(
      'get_order_status',
      orderInput,
      'Verify the matching order, delivery or refund. Returns the order ID, item descriptions, ' +
        'status, placement date, USD total, tracking and refund date if found.',
      async ({ order_id }) => {
        const order = await senderOrder(order_id);

        if (!order) return { found: false, order_id };

        return {
          found: true,
          ...orderSummary(order),
          tracking: order.tracking,
          refunded_at: order.refunded_at,
        };
      },
    ),
    check_account_status: recordedTool(
      'check_account_status',
      noInput,
      'Investigate access, suspension or payment issues. Returns account status, last payment status, seats and account note if found.',
      async () => {
        const customer = await findCustomerByEmail(customerEmail);
        if (!customer) return { found: false };
        const account = await findAccount(customer.id);
        if (!account) return { found: false };
        const { status, last_payment_status, seats, note } = account;
        return { found: true, status, last_payment_status, seats, note };
      },
    ),
    check_refund_eligibility: recordedTool(
      'check_refund_eligibility',
      orderInput,
      'Before recommending a refund, check the policy. Returns the order ID, eligibility, reason and refund deadline.',
      async ({ order_id }) => checkRefundEligibility(order_id, await senderOrder(order_id), now()),
    ),
    escalate_to_human: recordedTool(
      'escalate_to_human',
      escalationInput,
      'When escalation is required, give a brief reason for human review. Returns confirmation that the ticket was escalated.',
      async () => {
        recorder.escalated = true;
        return { escalated: true };
      },
    ),
  };
  return { tools, recorder };
}
