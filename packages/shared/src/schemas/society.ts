import { z } from 'zod';
import { emailSchema, phoneSchema } from './common';

export const createOrganizationSchema = z.object({
  name: z.string().min(1).max(200),
});
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;

export const createSocietySchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().min(1).max(200),
  addressLine1: z.string().min(1).max(300),
  city: z.string().min(1).max(120),
  state: z.string().min(1).max(120),
  pincode: z.string().min(1).max(20),
  contactPhone: phoneSchema,
  contactEmail: emailSchema,
  timezone: z.string().default('Asia/Kolkata'),
  currency: z.string().length(3).default('INR'),
});
export type CreateSocietyInput = z.infer<typeof createSocietySchema>;

export const updateSocietySchema = createSocietySchema
  .omit({ organizationId: true })
  .partial();
export type UpdateSocietyInput = z.infer<typeof updateSocietySchema>;
