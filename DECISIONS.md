# Decisions

One entry per decision: what you chose, what you considered, and why. This becomes the design note in the README.

<!--
## Provider and model (M1)
Chose:
Considered:
Why:
-->

## Provider and model (M1)
Chose: OpenAI GPT-5.4 mini (`gpt-5.4-mini`).
Considered: Google Gemini 3.1 Flash-Lite.
Why: Both models support structured outputs and tool calling. I prioritised OpenAI’s enforcement of the 1–280 character limits on `summary` and `suggested_action` during generation over Gemini’s lower token costs. The application still validates every decision with Zod.

## Prompt structure (M1)
Chose: Zero-shot prompting with explicit rules and schema descriptions.
Considered: Few-shot prompting and a hybrid with examples for ambiguous cases.
Why: Keep the prompt simple and establish a baseline before adding examples.

## Category guidance (M1)
Chose: Keep the broad category description for the zero-shot baseline.
Considered: Define each category and explicitly classify by the underlying issue.
Why: Compare the two approaches in M5.

## Step budget (M2)
Chose: Six model steps per triage, including the final decision.
Considered: Four or ten steps.
Why: Six steps balance cost and flexibility. A refund dispute can take all six. Look up the customer and account together, list orders, verify the matching order, check refund eligibility, escalate, then return the decision. Four steps can cut that short. Ten allow more calls than this sequence needs.

## Tool inputs and descriptions (M2)
Chose: Reject extra fields. Require order IDs matching `^ord_[0-9]+$` and a non-blank escalation reason. Describe when to call each tool and what it returns.
Considered: Flexible string inputs and shorter descriptions.
Why: Keep tool inputs predictable by rejecting malformed order IDs, unexpected arguments and blank escalation reasons before a lookup or escalation runs.

## Tool results (M2)
Chose: Return the selected fields below, scoped to the sender.
Considered: Minimal results or complete records.
Why: Limit token usage and unnecessary exposure of customer data.

Updated after review: The original order results omitted items. Both order tools now include `item_descriptions` so the model can match a customer’s description to an order ID and verify the match. SKUs and quantities stay out of the results.

| Tool | Input | When to call | Result |
| --- | --- | --- | --- |
| `lookup_customer` | `{}` | Identify the sender and their plan | found, customer_id, name, plan |
| `list_customer_orders` | `{}` | Find orders when the ID is missing or unclear | found, orders with order_id, item_descriptions, status, placed_at and total_usd, newest first |
| `get_order_status` | `{ order_id }` | Verify order, delivery or refund details | found, order_id, item_descriptions, status, placed_at, total_usd, tracking, refunded_at |
| `check_account_status` | `{}` | Investigate access, suspension or payment issues | found, status, last_payment_status, seats, note |
| `check_refund_eligibility` | `{ order_id }` | Check policy before recommending a refund | order_id, eligible, reason, window_ends_at |
| `escalate_to_human` | `{ reason }` | Flag a case requiring human intervention | `{ escalated: true }` |
