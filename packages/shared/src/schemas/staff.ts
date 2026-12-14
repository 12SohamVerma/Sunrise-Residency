import { z } from 'zod';
import { emailSchema, paginationQuerySchema, phoneSchema } from './common';

export const createStaffSchema = z.object({
  employeeCode: z.string().min(1).max(50),
  fullName: z.string().min(1).max(150),
  role: z.string().min(1).max(100),
  phone: phoneSchema,
  email: emailSchema.optional(),
  joiningDate: z.coerce.date(),
});
export type CreateStaffInput = z.infer<typeof createStaffSchema>;

export const updateStaffSchema = createStaffSchema.partial();
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;

export const staffSearchQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().min(1).optional(),
});
export type StaffSearchQuery = z.infer<typeof staffSearchQuerySchema>;
