import type { ApiError } from '@triagedesk/contract';
import { APICallError, NoObjectGeneratedError, NoOutputGeneratedError, RetryError } from 'ai';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { TriageLoopFailedError } from '../services/triageService.js';

function send(res: Parameters<ErrorRequestHandler>[2], status: number, body: ApiError) {
  res.status(status).json(body);
}

export const notFound: RequestHandler = (_req, res) => {
  send(res, 404, { error: 'not_found', message: 'No such route.' });
};

// SDK errors can include the full prompt or raw output. Log only the error type.
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  if (res.headersSent) {
    logger.error({ errorType }, 'error after response started');
    res.end();
    return;
  }
  if (error instanceof ZodError) {
    send(res, 400, { error: 'invalid_request', message: 'The request is not valid.', details: error.issues });
    return;
  }
  if (error instanceof HttpError) {
    send(res, error.status, { error: error.code, message: error.message });
    return;
  }
  // Malformed JSON and oversized bodies from express.json().
  if (typeof error === 'object' && error && 'type' in error) {
    if (error.type === 'entity.parse.failed') {
      send(res, 400, { error: 'invalid_json', message: 'The request body is not valid JSON.' });
      return;
    }
    if (error.type === 'entity.too.large') {
      send(res, 413, { error: 'payload_too_large', message: 'The request body is too large.' });
      return;
    }
  }
  if (
    error instanceof TriageLoopFailedError ||
    NoObjectGeneratedError.isInstance(error) ||
    NoOutputGeneratedError.isInstance(error)
  ) {
    logger.warn({ errorType }, 'model returned no usable decision');
    send(res, 502, { error: 'model_output_invalid', message: 'The model did not return a usable decision. Try again.' });
    return;
  }
  if (APICallError.isInstance(error) || RetryError.isInstance(error)) {
    logger.warn({ errorType }, 'model provider failed');
    send(res, 502, { error: 'provider_error', message: 'The AI provider could not be reached. Try again shortly.' });
    return;
  }
  logger.error({ errorType }, 'unhandled error');
  send(res, 500, { error: 'internal_error', message: 'Something went wrong.' });
};
