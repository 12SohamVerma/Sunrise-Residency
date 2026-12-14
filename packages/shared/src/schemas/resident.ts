import { z } from 'zod';
import { emailSchema, paginationQuerySchema, phoneSchema } from './common';

export const residentRelationValues = ['OWNER', 'TENANT', 'FAMILY_MEMBER'] as const;
export const residentRelationSchema = z.enum(residentRelationValues);
export type ResidentRelation = (typeof residentRelationValues)[number];

export const createResidentSchema = z.object({
  flatId: z.string().uuid(),
  fullName: z.string().min(1).max(150),
  phone: phoneSchema,
  email: emailSchema.optional(),
  relation: residentRelationSchema,
  isPrimary: z.boolean().default(false),
});
export type CreateResidentInput = z.infer<typeof createResidentSchema>;

export const updateResidentSchema = createResidentSchema.omit({ flatId: true }).partial();
export type UpdateResidentInput = z.infer<typeof updateResidentSchema>;

export const residentSearchQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().min(1).optional(),
  blockId: z.string().uuid().optional(),
  flatId: z.string().uuid().optional(),
});
export type ResidentSearchQuery = z.infer<typeof residentSearchQuerySchema>;
