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
Why: GPT-5.4 mini supports structured outputs and tool calling.

## Prompt structure (M1)
Chose: Zero-shot prompting with explicit rules and schema descriptions.
Considered: Few-shot prompting and a hybrid with examples for ambiguous cases.
Why: Keep the prompt simple and establish a baseline before adding examples.

## Category guidance (M1)
Chose: Keep the broad category description for the zero-shot baseline.
Considered: Define each category and explicitly classify by the underlying issue.
Why: Compare the two approaches in M5.
