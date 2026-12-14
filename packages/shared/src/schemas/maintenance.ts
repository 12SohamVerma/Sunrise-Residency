import { z } from 'zod';
import { paginationQuerySchema } from './common';

export const maintenanceStatusValues = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;
export const maintenanceStatusSchema = z.enum(maintenanceStatusValues);
export type MaintenanceStatus = (typeof maintenanceStatusValues)[number];

export const maintenancePriorityValues = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export const maintenancePrioritySchema = z.enum(maintenancePriorityValues);
export type MaintenancePriority = (typeof maintenancePriorityValues)[number];

export const maintenanceCategoryValues = [
  'PLUMBING',
  'ELECTRICAL',
  'LIFT',
  'CLEANING',
  'SECURITY',
  'CARPENTRY',
  'COMMON_AREA',
  'OTHER',
] as const;
export const maintenanceCategorySchema = z.enum(maintenanceCategoryValues);
export type MaintenanceCategory = (typeof maintenanceCategoryValues)[number];

export const createMaintenanceRequestSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(2000).optional(),
  category: maintenanceCategorySchema.default('OTHER'),
  priority: maintenancePrioritySchema.default('MEDIUM'),
  flatId: z.string().uuid().optional(),
});
export type CreateMaintenanceRequestInput = z.infer<typeof createMaintenanceRequestSchema>;

export const updateMaintenanceRequestSchema = z
  .object({
    status: maintenanceStatusSchema.optional(),
    priority: maintenancePrioritySchema.optional(),
    // null unassigns.
    assignedStaffId: z.string().uuid().nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });
export type UpdateMaintenanceRequestInput = z.infer<typeof updateMaintenanceRequestSchema>;

export const maintenanceQuerySchema = paginationQuerySchema.extend({
  status: maintenanceStatusSchema.optional(),
  priority: maintenancePrioritySchema.optional(),
  q: z.string().trim().min(1).optional(),
});
export type MaintenanceQuery = z.infer<typeof maintenanceQuerySchema>;
