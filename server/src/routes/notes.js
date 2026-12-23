import { Hono } from 'hono';
import mongoose from 'mongoose';
import { connectDb } from '../lib/db.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import Note from '../models/Note.js';

const notes = new Hono();
notes.use('*', requireAuth);

notes.delete('/:id', async (c) => {
  const id = c.req.param('id');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'NOT_FOUND', 'Note not found');
  }
  await connectDb();
  const userId = c.get('userId');
  const note = await Note.findOneAndDelete({ _id: id, userId });
  if (!note) {
    throw new AppError(404, 'NOT_FOUND', 'Note not found');
  }
  return c.json({ ok: true });
});

export default notes;
