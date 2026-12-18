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
