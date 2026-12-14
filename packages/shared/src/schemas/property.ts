import { z } from 'zod';
import { paginationQuerySchema } from './common';

export const flatStatusValues = ['VACANT', 'OCCUPIED', 'UNDER_MAINTENANCE'] as const;
export const flatStatusSchema = z.enum(flatStatusValues);
export type FlatStatus = (typeof flatStatusValues)[number];

export const createBuildingSchema = z.object({
  name: z.string().min(1).max(150),
});
export type CreateBuildingInput = z.infer<typeof createBuildingSchema>;

export const createBlockSchema = z.object({
  buildingId: z.string().uuid(),
  name: z.string().min(1).max(50),
});
export type CreateBlockInput = z.infer<typeof createBlockSchema>;

export const createFlatSchema = z.object({
  blockId: z.string().uuid(),
  number: z.string().min(1).max(20),
  floorNumber: z.coerce.number().int().min(0).max(200),
  type: z.string().max(50).optional(),
  areaSqft: z.coerce.number().positive().optional(),
  status: flatStatusSchema.default('VACANT'),
});
export type CreateFlatInput = z.infer<typeof createFlatSchema>;

export const updateFlatSchema = createFlatSchema.omit({ blockId: true }).partial();
export type UpdateFlatInput = z.infer<typeof updateFlatSchema>;

export const flatQuerySchema = paginationQuerySchema.extend({
  blockId: z.string().uuid().optional(),
  status: flatStatusSchema.optional(),
});
export type FlatQuery = z.infer<typeof flatQuerySchema>;
