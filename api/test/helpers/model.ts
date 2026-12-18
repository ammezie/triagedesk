import type { LanguageModel } from 'ai';
import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';

type GenerateResult = Awaited<ReturnType<MockLanguageModelV4['doGenerate']>>;
type StreamResult = Awaited<ReturnType<MockLanguageModelV4['doStream']>>;
type StreamPart = StreamResult['stream'] extends ReadableStream<infer P> ? P : never;

const usage = {
  inputTokens: { total: 120, noCache: 120, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 40, text: 40, reasoning: 0 },
};

export function toolCalls(...calls: { name: string; input?: unknown }[]): GenerateResult {
  return {
    content: calls.map((call, index) => ({
      type: 'tool-call' as const,
      toolCallId: `call_${index}_${call.name}`,
      toolName: call.name,
      input: JSON.stringify(call.input ?? {}),
    })),
    finishReason: { unified: 'tool-calls', raw: 'tool_calls' },
    usage,
    warnings: [],
  };
}

export function finalText(value: unknown): GenerateResult {
  return {
    content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }],
    finishReason: { unified: 'stop', raw: 'stop' },
    usage,
    warnings: [],
  };
}

// Streams text word by word, optionally after a tool call step.
export function streamedText(text: string, delayMs = 0): StreamResult {
  const words = text.split(/(?<= )/);
  return {
    stream: simulateReadableStream<StreamPart>({
      initialDelayInMs: delayMs,
      chunkDelayInMs: delayMs,
      chunks: [
        { type: 'stream-start', warnings: [] },
        { type: 'text-start', id: 't1' },
        ...words.map((delta) => ({ type: 'text-delta' as const, id: 't1', delta })),
        { type: 'text-end', id: 't1' },
        { type: 'finish', finishReason: { unified: 'stop', raw: 'stop' }, usage },
      ] as StreamPart[],
    }),
  };
}

export function streamedToolCall(name: string, input: unknown = {}): StreamResult {
  return {
    stream: simulateReadableStream<StreamPart>({
      chunks: [
        { type: 'stream-start', warnings: [] },
        {
          type: 'tool-call',
          toolCallId: `call_${name}`,
          toolName: name,
          input: JSON.stringify(input),
        },
        { type: 'finish', finishReason: { unified: 'tool-calls', raw: 'tool_calls' }, usage },
      ] as StreamPart[],
    }),
  };
}

let model: MockLanguageModelV4 | null = null;

export function useModel(
  options: ConstructorParameters<typeof MockLanguageModelV4>[0],
): MockLanguageModelV4 {
  model = new MockLanguageModelV4(options);
  return model;
}

export function currentModel(): LanguageModel {
  if (!model) throw new Error('No mock model configured for this test');
  return model;
}

export function resetModel() {
  model = null;
}
