import { Router } from 'express';
import { HttpError } from '../lib/errors.js';

export const ticketsRouter = Router();

const notYet = (route: string, milestone: string) => () => {
  throw new HttpError(501, 'not_implemented', `${route} is not implemented yet (${milestone}).`);
};

// M3. Response shapes come from the contract package (TicketListSchema,
// TicketDetailSchema, TicketSchema). Validate every input with the contract's
// schemas, and let the error handler turn failures into { error, message }.

/** GET /tickets: { tickets }, most recently updated first. */
ticketsRouter.get('/', notYet('GET /tickets', 'M3'));

/** POST /tickets: store the ticket and its first message, then triage. 201 with the detail plus `triage_failed`. */
ticketsRouter.post('/', notYet('POST /tickets', 'M3'));

/** GET /tickets/:id: the detail. 404 not_found for an unknown or malformed id. */
ticketsRouter.get('/:id', notYet('GET /tickets/:id', 'M3'));

/** POST /tickets/:id/triage: triage the stored thread again. 200 with the detail. */
ticketsRouter.post('/:id/triage', notYet('POST /tickets/:id/triage', 'M3'));

/** POST /tickets/:id/messages { body }: add a customer message and triage the thread. 201 with the detail. */
ticketsRouter.post('/:id/messages', notYet('POST /tickets/:id/messages', 'M3'));

/** POST /tickets/:id/close: { ticket } fields as TicketSchema. Closing a closed ticket returns it unchanged. */
ticketsRouter.post('/:id/close', notYet('POST /tickets/:id/close', 'M3'));

/**
 * M4. POST /tickets/:id/reply { text }: a UI message stream of a drafted reply,
 * with tool parts as the draft looks things up. Only when the draft finishes:
 * save the customer message, the reply and its evidence together, send a
 * `data-saved` part, triage the thread, and send a `data-triage` part with the
 * new detail. Stop the model when the client disconnects or the time limit
 * (env.STREAM_REPLY_TIMEOUT_MS) passes, and save nothing then.
 */
ticketsRouter.post('/:id/reply', notYet('POST /tickets/:id/reply', 'M4'));
