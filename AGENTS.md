# Triagedesk: brief for coding agents

You're helping a senior engineer build Triagedesk to learn AI engineering hands-on. They direct the work and own every product and AI decision; you implement. Read this whole file before changing anything, and follow the working agreement even when a shortcut looks faster.

## The product

Triagedesk is a support-ticket console. A model triages every ticket into a validated decision, after checking the customer's records through tools. The application stays in charge: it scopes what the model can read, caps its steps, and enforces escalation in code. Agents see the evidence behind every decision, draft replies that stream in, and long conversations are compacted to fit the model's context.

Out of scope: authentication, multiple users, RAG, autonomous agents.

## Product rules (fixed)

**The decision** returned by every triage:

| Field | Values |
| --- | --- |
| `category` | billing, technical, account, shipping, feature_request, complaint, other |
| `priority` | urgent (many people blocked, money at risk, or security), high (one customer can't use the product), medium (needs an answer soon), low (feedback and requests) |
| `sentiment` | positive, neutral, negative, frustrated |
| `language` | en, fr, es, pt, de, other: the language of the customer's own sentences |
| `summary` | 1 to 280 characters |
| `suggested_action` | 1 to 280 characters |
| `needs_human` | boolean |

The incoming ticket has a valid email (at most 254 characters), a subject of 1 to 200 characters and a body of 1 to 8000, both trimmed.

**Escalation** is required for failed or disputed payments, charges on a suspended account, security concerns, legal threats, data loss, and outages affecting many users. Once the model calls `escalate_to_human`, `needs_human` is true, whatever the final answer says. This rule lives in code, not only in the prompt.

**Records:** the demo company's customers, accounts and orders are in `api/src/data/` (read-only, provided). A tool may only read the records of the ticket's sender. Another customer's order must look exactly like a missing one.

**Refund policy:** refundable within 30 days of `placed_at`. An order that's already refunded, cancelled or unknown isn't refundable.

## Working agreement

1. **Decisions belong to the human.** Before you start a milestone, read `DECISIONS.md`. If a decision that milestone needs (listed below) isn't recorded there, stop. Lay out two or three options, each with its trade-offs in a few lines, and ask which they want. Don't pick one yourself.
2. **Record what was agreed.** Once the human has decided, add the decision to `DECISIONS.md` in its existing format: what was chosen, what else was considered, and why. Use their reasons, not reasons you'd have given. Record only decisions they made explicitly in the conversation, never an assumption or your own suggestion that they didn't confirm. Show them the entry after writing it. If they later change their mind, update the entry and note what changed and why, rather than deleting the old reasoning.
3. **The tests are the spec.** Never edit, skip, delete or weaken anything in `api/test/`, and never change the provided types or the stubs' signatures. If you believe a test is wrong, stop and explain why.
4. **Hands off their files.** Apart from recording agreed decisions in `DECISIONS.md`, never write or edit the eval cases in `api/src/evals/cases.ts`, anything in `reports/`, or the README's design note and "what I'd do next" sections.
5. **No paid calls.** Don't run anything that calls a real model provider: `pnpm --filter api eval`, or a server with a real key. When a live check is due, print the exact commands for the human, and stop.
6. **One milestone at a time,** on a branch named `m1-decisions`, `m2-tools`, `m3-tickets`, `m4-replies-context`, `m5-evals` or `m6-console`. Commit in small steps. In the pull request that completes a milestone, add it to `MILESTONES` in `.github/workflows/ci.yml` (for example `'m1 m2'`), so CI runs its tests from then on.
7. **Conventional Commits.** Write every commit message as `type(scope): summary`, following [Conventional Commits](https://www.conventionalcommits.org). Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`, `build`, `perf`. Scopes: `api`, `web`, `contract`, `db`, `evals`, `ci`, or leave it out when a change spans several. Keep the summary in the imperative and under 72 characters, with no trailing full stop, for example `feat(api): scope tool lookups to the ticket sender`. Put the why in the body. Mark a breaking change with `!` after the type or scope, and explain it in a `BREAKING CHANGE:` footer.
8. **Explain as you go.** After each meaningful change, say in two or three sentences what you did and why, and flag anything subtle: a transaction boundary, where a rule is enforced, a prompt choice.

## Stack and commands

TypeScript, Express 5, AI SDK 7, PostgreSQL, Drizzle ORM, React and Vite, pnpm workspaces (`api`, `web`, `packages/contract`).

| Command | Does |
| --- | --- |
| `pnpm install` | Install |
| `pnpm test:m1` … `pnpm test:m5` | One milestone's tests: a scripted model and in-memory Postgres, free |
| `pnpm test` | Every test |
| `pnpm typecheck` | Strict TypeScript across the workspace |
| `pnpm format` | Format everything with Prettier (CI checks it) |
| `pnpm --filter api db:generate` | Generate a migration from `api/src/db/schema.ts` |
| `docker compose up -d` | Local Postgres, for the human's live checks |

Tests replace `api/src/ai/provider.ts` and `api/src/db/client.ts`, so implementation code must get its model only through `getModel()` and its database only through `db`.

## Milestone 1: Reliable decisions

**Implement:** `TriageResultSchema` and `TriageRequestSchema` in `packages/contract/src/index.ts`, replacing the placeholders, with `.describe()` on each decision field; `getModel` in `api/src/ai/provider.ts`; `logModelCall`; `wrapCustomerText`; and `triageTicket`, with one structured-output call (`Output.object`) using `env.MODEL_STANDARD`.

**Decisions needed in DECISIONS.md:** the provider and model; how the prompt is structured.

**Notes:** customer text appears only inside one `<customer_message>` pair, and any tag lookalike inside it is neutralised. No customer text goes in the system prompt. Log tokens, including reasoning tokens, never the customer's text.

**Done when:** `pnpm test:m1` and typecheck pass. Then print the live-check commands for the human.

## Milestone 2: Grounded tool use

**Implement:** `createTriageTools` (six tools, scoped to the sender, every call recorded in order, including failures); `checkRefundEligibility`; and in `triageTicket` the tools, the step budget (`MAX_STEPS`), the escalation rule, and `TriageLoopFailedError` when no valid decision comes back in time.

**Decisions needed:** `MAX_STEPS`; each tool's input schema and description; what the tools return.

**Done when:** `pnpm test:m2` and typecheck pass.

## Milestone 3: Durable tickets

**Implement:** the schema and migrations (tickets, messages, triage runs, tool evidence); rebuilding model messages from stored rows, with replayed customer text wrapped like new text; saving a run, its evidence and the ticket's new status in one transaction; and every route in `api/src/routes/tickets.ts` except `/reply`, returning the contract's response shapes. `POST /tickets` stores the ticket and its first message before triage, so a provider failure still returns 201 with `triage_failed: true` and no partial run.

**Decisions needed:** the schema, including what's copied onto the ticket for listing; and the failure behaviour.

**Done when:** `pnpm test:m3` and typecheck pass.

## Milestone 4: Streaming replies and context

**Implement:** `POST /tickets/:id/reply`, a UI message stream of a drafted reply with tool parts. Only when the draft finishes, save the customer message, the reply and its evidence together, write `data-saved`, triage again, and write `data-triage`. Abort on disconnect or after `env.STREAM_REPLY_TIMEOUT_MS`, saving nothing. Also `estimateTokens`, `compactHistory`, `buildTicketContext` (store and reuse the summary, and never replace it with one covering less), and `recordMessage`.

**Decisions needed:** the token budget and how many recent turns stay word for word; the summary's fields; whether drafting may use `escalate_to_human`.

**Notes:** stored messages are never deleted or rewritten. Compaction only changes what's sent to the model.

**Done when:** `pnpm test:m4` and typecheck pass.

## Milestone 5: Evals

**Implement:** `gradeCase`; `computeMetrics`; the runner in `runEvals.ts` (several trials per case, a concurrency limit, results saved to `api/eval-results/latest.json`, a non-zero exit when the blocking metric fails); and `compareRuns.ts` against `api/eval-results/baseline.json`.

**Decisions needed:** the blocking metric and its threshold; the default number of trials and the concurrency.

**Human's part, not yours:** the cases in `api/src/evals/cases.ts`, running the evals, and `reports/evals.md`. The case-set tests fail until they're written. That's expected, so leave them.

**Done when:** every M5 test passes except the case-set checks, and typecheck passes.

## Milestone 6: The console and shipping

**Implement:** the console in `web/`, importing the contract's types: the ticket list, logging a ticket, the ticket view (conversation, decision, evidence in order), retrying failed triage, closing, and the streamed reply through `useChat`, with live tool states and a stop button that puts the text back. Also demo seed data that needs no model call, a rate limit on the routes that call the model, and deployment config for the host the human chose.

**Decisions needed:** hosting; the console's design direction.

**Done when:** typecheck passes and every console state works, including errors and a phone-width screen.

## Code conventions

- Strict TypeScript, with no `any` unless you explain it in a comment.
- Provider packages are imported only in `api/src/ai/provider.ts`.
- Every API error leaves as `{ error, message }`, through `api/src/middleware/errorHandler.ts`, with stable codes: `invalid_request`, `invalid_json`, `not_found`, `provider_error`, `model_output_invalid`.
- Validate input at the HTTP boundary with the contract's schemas.
- Never log customer text.
- Prefer small, plain functions over abstractions. This codebase is meant to be read and explained.

## Readable code

Write code that's clean, spacious and clear. A reader should follow it top to bottom without scrolling back.

Prettier handles layout: run `pnpm format` before every commit. CI runs `pnpm format:check` and fails on unformatted code. The rules below cover what a formatter can't.

- **Give the code room.** Leave a blank line between logical steps inside a function, and between functions. Never pack several arguments, properties or statements onto one line to save space. When a call or object doesn't fit comfortably on one line, put one argument or property per line.
- **Keep lines short:** about 100 characters at most.
- **Use names that say what something is.** For example, `senderOrders`, not `so` or `data`. Booleans read as questions: `isEligible`, `hasEscalated`.
- **One job per function.** Keep functions short enough to read without scrolling. Pull a step out into a named helper when the name explains it better than a comment would.
- **Prefer flat to nested.** Return early instead of nesting `if`s. Avoid nested ternaries and clever one-liners.
- **Comment the why, not the what.** Explain decisions, constraints and non-obvious behaviour in a sentence. Don't narrate what the code plainly does.
- **Be consistent with what's already there:** naming, file layout, error handling and import order.
- **Leave it tidy.** Remove dead code, unused imports and debugging output before committing.
