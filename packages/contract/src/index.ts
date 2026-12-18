import { z } from 'zod';

// The shared contract between the API and the console. Both sides import these
// schemas, so a change here breaks the build wherever the other side disagrees.

export const CategorySchema = z.enum([
  'billing',
  'technical',
  'account',
  'shipping',
  'feature_request',
  'complaint',
  'other',
]);
export type Category = z.infer<typeof CategorySchema>;

export const PrioritySchema = z.enum(['low', 'medium', 'high', 'urgent']);
export type Priority = z.infer<typeof PrioritySchema>;

export const SentimentSchema = z.enum(['positive', 'neutral', 'negative', 'frustrated']);
export type Sentiment = z.infer<typeof SentimentSchema>;

export const LanguageSchema = z.enum(['en', 'fr', 'es', 'pt', 'de', 'other']);
export type Language = z.infer<typeof LanguageSchema>;

export const TriageResultSchema = z.object({
  category: CategorySchema.describe('The main issue the customer wants resolved.'),
  priority: PrioritySchema.describe(
    'Urgent for many people blocked, money at risk or security concerns. High when one customer cannot use the product. Medium when an answer is needed soon. Low for feedback and requests.',
  ),
  sentiment: SentimentSchema.describe('The tone of the customer’s own words.'),
  language: LanguageSchema.describe(
    'The language of the customer’s own sentences, ignoring quoted material.',
  ),
  summary: z
    .string()
    .min(1)
    .max(280)
    .describe('Summarize the issue and its impact in 1 to 280 characters.'),
  suggested_action: z
    .string()
    .min(1)
    .max(280)
    .describe('Give the support agent a concrete next step in 1 to 280 characters.'),
  needs_human: z.boolean().describe('True when the issue requires human escalation.'),
});
export type TriageResult = z.infer<typeof TriageResultSchema>;

export const TriageRequestSchema = z.object({
  customer_email: z.email().max(254),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(8000),
});
export type TriageRequest = z.infer<typeof TriageRequestSchema>;

// One tool call the model made while triaging, in the order it happened.
export const ToolInvocationSchema = z.object({
  tool: z.string(),
  input: z.unknown(),
  output: z.unknown(),
  error: z.string().nullable(),
});
export type ToolInvocation = z.infer<typeof ToolInvocationSchema>;

export const TriageResponseSchema = z.object({
  decision: TriageResultSchema,
  tools: z.array(ToolInvocationSchema),
  escalated_by_tool: z.boolean(),
});
export type TriageResponse = z.infer<typeof TriageResponseSchema>;

export const TicketStatusSchema = z.enum(['open', 'triaged', 'needs_human', 'closed']);
export type TicketStatus = z.infer<typeof TicketStatusSchema>;

export const MessageRoleSchema = z.enum(['customer', 'assistant']);
export type MessageRole = z.infer<typeof MessageRoleSchema>;

export const TicketSchema = z.object({
  id: z.uuid(),
  customer_email: z.string(),
  subject: z.string(),
  status: TicketStatusSchema,
  category: CategorySchema.nullable(),
  priority: PrioritySchema.nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Ticket = z.infer<typeof TicketSchema>;

export const TicketMessageSchema = z.object({
  id: z.uuid(),
  role: MessageRoleSchema,
  body: z.string(),
  created_at: z.string(),
});
export type TicketMessage = z.infer<typeof TicketMessageSchema>;

export const TriageRunSchema = z.object({
  id: z.uuid(),
  decision: TriageResultSchema,
  tools: z.array(ToolInvocationSchema),
  escalated_by_tool: z.boolean(),
  model: z.string(),
  created_at: z.string(),
});
export type TriageRun = z.infer<typeof TriageRunSchema>;

export const TicketDetailSchema = z.object({
  ticket: TicketSchema,
  messages: z.array(TicketMessageSchema),
  latest_triage: TriageRunSchema.nullable(),
});
export type TicketDetail = z.infer<typeof TicketDetailSchema>;

export const TicketListSchema = z.object({ tickets: z.array(TicketSchema) });
export type TicketList = z.infer<typeof TicketListSchema>;

export const CreateTicketSchema = TriageRequestSchema;
export type CreateTicket = z.infer<typeof CreateTicketSchema>;

export const CustomerReplySchema = z.object({
  body: z.string().trim().min(1).max(8000),
});
export type CustomerReply = z.infer<typeof CustomerReplySchema>;

export const TicketIdSchema = z.object({ id: z.uuid() });

export const ApiErrorSchema = z.object({
  error: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;
