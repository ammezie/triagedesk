// M3: your ticket services go here: creating, reading, triaging, replying and
// closing tickets. Structure them however you like.

/**
 * M4. Stores one message on a ticket without triaging. `createdAt` lets tests
 * build a thread in time order. Returns the new message's id.
 */
export async function recordMessage(
  ticketId: string,
  role: 'customer' | 'assistant',
  body: string,
  createdAt?: Date,
): Promise<{ id: string }> {
  void ticketId;
  void role;
  void body;
  void createdAt;
  throw new Error('Not implemented (M4): recordMessage');
}
