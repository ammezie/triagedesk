import { z } from 'zod';

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    // The console's origin. CORS allows exactly this origin and nothing else.
    WEB_ORIGIN: z.url().default('http://localhost:5173'),
    // The model that triages tickets and drafts replies.
    MODEL_STANDARD: z.string().min(1, 'Set MODEL_STANDARD in api/.env'),
    // A cheaper model for summarising old turns and judging free text.
    MODEL_SMALL: z.string().min(1).optional(),
    DATABASE_URL: z.string().min(1, 'Set DATABASE_URL in api/.env'),
    // Longest a streamed reply may run, including context building.
    STREAM_REPLY_TIMEOUT_MS: z.coerce.number().int().positive().default(60_000),
    // Estimated tokens of history sent to the model before older turns are summarised.
    CONTEXT_TOKEN_BUDGET: z.coerce.number().int().positive().default(6_000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
  })
  .refine(({ NODE_ENV }) => NODE_ENV === 'test' || Boolean(process.env.OPENAI_API_KEY?.trim()), {
    path: ['OPENAI_API_KEY'],
    message: 'Set OPENAI_API_KEY in api/.env',
  });

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  const problems = parsed.error.issues.map(
    (issue) => `  ${issue.path.join('.')}: ${issue.message}`,
  );
  console.error(`Invalid environment:\n${problems.join('\n')}`);
  process.exit(1);
}

export const env = parsed.data;
export const smallModelId = env.MODEL_SMALL ?? env.MODEL_STANDARD;
