import { pino } from 'pino';
import { env } from '../config/env.js';

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
  // Customer text never goes to the logs; only ids, counts, and outcomes do.
  redact: ['req.headers.authorization', 'req.headers.cookie'],
});
