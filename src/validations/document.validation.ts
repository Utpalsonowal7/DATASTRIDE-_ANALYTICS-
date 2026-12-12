import { z } from 'zod';

export const shareDocumentSchema = z.object({
  userId: z.string().regex(/^[a-f\d]{24}$/i, 'userId must be a valid ID'),
  permission: z.enum(['view', 'edit']),
}).strict();

export type ShareDocumentInput = z.infer<typeof shareDocumentSchema>;
