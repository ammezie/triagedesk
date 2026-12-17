# Triagedesk

A support-ticket console where a model triages every ticket, and the application stays in charge of what that decision can do.

> Work in progress. The tests that define each milestone are in this repository; the README fills in as the milestones land.

## Run the tests

```bash
pnpm install
pnpm test:m1     # through test:m5, or pnpm test for all
```

Tests use an in-memory Postgres and a scripted model: no API key, no cost. Every test fails until its milestone is built.

## Run it locally

```bash
docker compose up -d              # Postgres on :5432
cp api/.env.example api/.env      # add your provider key and model
cp web/.env.example web/.env
pnpm --filter api db:migrate      # after you've written the schema (M3)
pnpm dev                          # API on :3000, console on :5173
```

## Layout

| Path | What's there |
| --- | --- |
| `packages/contract` | The schemas the API and console share (M1 adds the decision) |
| `api/src/ai/` | M1–M2: the provider, cost logging, the tools |
| `api/src/data/` | The company's customers and orders (provided), and the refund policy (M2) |
| `api/src/services/` | M1–M4: triage, tickets, context |
| `api/src/routes/` | M3–M4: the HTTP API |
| `api/src/evals/` | M5: cases, graders, metrics, the runner |
| `api/test/` | The milestone tests and their helpers |
| `web/` | M6: the console |
| `reports/` | Your eval report |
| `DECISIONS.md` | Every decision and why |
