import { z } from 'zod';
import { paginationQuerySchema } from './common';

export const noticeCategoryValues = ['GENERAL', 'EVENT', 'MAINTENANCE', 'MEETING', 'EMERGENCY'] as const;
export const noticeCategorySchema = z.enum(noticeCategoryValues);
export type NoticeCategory = (typeof noticeCategoryValues)[number];

export const createNoticeSchema = z.object({
  title: z.string().trim().min(3).max(150),
  body: z.string().trim().min(1).max(5000),
  category: noticeCategorySchema.default('GENERAL'),
  isPinned: z.boolean().default(false),
  expiresAt: z.coerce.date().optional(),
});
export type CreateNoticeInput = z.infer<typeof createNoticeSchema>;

export const noticeQuerySchema = paginationQuerySchema.extend({
  category: noticeCategorySchema.optional(),
  // Include notices past their expiry date.
  includeExpired: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});
export type NoticeQuery = z.infer<typeof noticeQuerySchema>;
