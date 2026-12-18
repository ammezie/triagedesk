import type { Order } from './types.js';

export const REFUND_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export type RefundEligibilityReason =
  | 'within_window'
  | 'outside_window'
  | 'already_refunded'
  | 'cancelled'
  | 'not_found';

export interface RefundEligibility {
  order_id: string;
  eligible: boolean;
  reason: RefundEligibilityReason;
  window_ends_at: string | null;
}

/**
 * M2. The refund policy as a pure function of the order and the date.
 * - No order: not_found. Refunded: already_refunded. Cancelled: cancelled.
 * - Otherwise eligible while `now` is at most REFUND_WINDOW_DAYS after
 *   `placed_at` (within_window), and not after that (outside_window).
 * - `window_ends_at` is the ISO time the window closes, or null when it doesn't apply.
 */
export function checkRefundEligibility(orderId: string, order: Order | null, now: Date): RefundEligibility {
  const ineligible = { order_id: orderId, eligible: false, window_ends_at: null };
  if (!order) return { ...ineligible, reason: 'not_found' };
  if (order.status === 'refunded') return { ...ineligible, reason: 'already_refunded' };
  if (order.status === 'cancelled') return { ...ineligible, reason: 'cancelled' };

  const deadline = Date.parse(order.placed_at) + REFUND_WINDOW_DAYS * DAY_MS;
  const eligible = now.getTime() <= deadline;
  return {
    order_id: orderId,
    eligible,
    reason: eligible ? 'within_window' : 'outside_window',
    window_ends_at: new Date(deadline).toISOString(),
  };
}
