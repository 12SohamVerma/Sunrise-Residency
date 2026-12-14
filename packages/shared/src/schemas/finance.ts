import { z } from 'zod';
import { moneyInputSchema } from '../money';
import { paginationQuerySchema } from './common';

// --- Enums (kept in sync with apps/api/prisma/schema.prisma by hand — there is no
// automatic sync between Prisma enums and this package) ---

export const billingFrequencyValues = ['MONTHLY', 'QUARTERLY', 'CUSTOM'] as const;
export const billingFrequencySchema = z.enum(billingFrequencyValues);
export type BillingFrequency = (typeof billingFrequencyValues)[number];

// DAILY currently behaves like a one-time FIXED fee applied when a charge first goes
// OVERDUE — true daily compounding is deferred (see README "Known limitations").
export const lateFeeTypeValues = ['NONE', 'FIXED', 'PERCENTAGE', 'DAILY'] as const;
export const lateFeeTypeSchema = z.enum(lateFeeTypeValues);
export type LateFeeType = (typeof lateFeeTypeValues)[number];

export const chargeStatusValues = ['PENDING', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED'] as const;
export const chargeStatusSchema = z.enum(chargeStatusValues);
export type ChargeStatus = (typeof chargeStatusValues)[number];

export const paymentMethodValues = ['CASH', 'BANK_TRANSFER', 'UPI', 'CARD', 'CHEQUE', 'ONLINE', 'OTHER'] as const;
export const paymentMethodSchema = z.enum(paymentMethodValues);
export type PaymentMethod = (typeof paymentMethodValues)[number];

export const paymentStatusValues = ['PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED'] as const;
export const paymentStatusSchema = z.enum(paymentStatusValues);
export type PaymentStatus = (typeof paymentStatusValues)[number];

export const expenseStatusValues = ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PAID', 'CANCELLED'] as const;
export const expenseStatusSchema = z.enum(expenseStatusValues);
export type ExpenseStatus = (typeof expenseStatusValues)[number];

export const fundTransactionTypeValues = ['INCOME', 'EXPENSE', 'DONATION', 'MAINTENANCE', 'ADJUSTMENT', 'REFUND'] as const;
export const fundTransactionTypeSchema = z.enum(fundTransactionTypeValues);
export type FundTransactionType = (typeof fundTransactionTypeValues)[number];

export const reconciliationStatusValues = ['UNRECONCILED', 'RECONCILED', 'MISMATCH'] as const;
export const reconciliationStatusSchema = z.enum(reconciliationStatusValues);
export type ReconciliationStatus = (typeof reconciliationStatusValues)[number];

// --- Financial categories ---

export const createFinancialCategorySchema = z.object({
  name: z.string().min(1).max(100),
});
export type CreateFinancialCategoryInput = z.infer<typeof createFinancialCategorySchema>;

export const updateFinancialCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
});
export type UpdateFinancialCategoryInput = z.infer<typeof updateFinancialCategorySchema>;

// --- Maintenance plans + exemptions ---

export const createMaintenancePlanSchema = z.object({
  name: z.string().min(1).max(150),
  billingFrequency: billingFrequencySchema.default('MONTHLY'),
  baseAmount: moneyInputSchema,
  lateFeeType: lateFeeTypeSchema.default('NONE'),
  // Minor units (paise) for FIXED/DAILY; a plain 0-100 percentage for PERCENTAGE.
  // Left as a raw number rather than moneyInputSchema because its meaning depends on
  // the sibling lateFeeType field, chosen in the UI, not on this schema.
  lateFeeValue: z.coerce.number().int().nonnegative().default(0),
  gracePeriodDays: z.coerce.number().int().min(0).max(90).default(0),
  dueDayOfMonth: z.coerce.number().int().min(1).max(28).default(5),
  isActive: z.boolean().default(true),
});
export type CreateMaintenancePlanInput = z.infer<typeof createMaintenancePlanSchema>;

export const updateMaintenancePlanSchema = createMaintenancePlanSchema.partial();
export type UpdateMaintenancePlanInput = z.infer<typeof updateMaintenancePlanSchema>;

export const createMaintenanceExemptionSchema = z.object({
  flatId: z.string().uuid(),
  reason: z.string().min(1).max(300),
  exemptFrom: z.coerce.date().optional(),
  exemptUntil: z.coerce.date().optional(),
});
export type CreateMaintenanceExemptionInput = z.infer<typeof createMaintenanceExemptionSchema>;

// --- Maintenance charges ---

export const generateChargesSchema = z.object({
  planId: z.string().uuid(),
  periodYear: z.coerce.number().int().min(2000).max(2100),
  periodMonth: z.coerce.number().int().min(1).max(12),
});
export type GenerateChargesInput = z.infer<typeof generateChargesSchema>;

export const createManualChargeSchema = z.object({
  flatId: z.string().uuid(),
  categoryId: z.string().uuid().optional(),
  description: z.string().min(1).max(300),
  principal: moneyInputSchema,
  dueDate: z.coerce.date(),
  periodYear: z.coerce.number().int().min(2000).max(2100).optional(),
  periodMonth: z.coerce.number().int().min(1).max(12).optional(),
});
export type CreateManualChargeInput = z.infer<typeof createManualChargeSchema>;

export const updateChargeSchema = z.object({
  description: z.string().min(1).max(300).optional(),
  discount: moneyInputSchema.optional(),
  status: z.enum(['CANCELLED']).optional(),
});
export type UpdateChargeInput = z.infer<typeof updateChargeSchema>;

export const chargeQuerySchema = paginationQuerySchema.extend({
  flatId: z.string().uuid().optional(),
  status: chargeStatusSchema.optional(),
  periodYear: z.coerce.number().int().optional(),
  periodMonth: z.coerce.number().int().min(1).max(12).optional(),
  q: z.string().trim().min(1).optional(),
});
export type ChargeQuery = z.infer<typeof chargeQuerySchema>;

// --- Payments ---

export const createPaymentSchema = z.object({
  flatId: z.string().uuid(),
  amount: moneyInputSchema,
  method: paymentMethodSchema,
  reference: z.string().max(200).optional(),
  paidAt: z.coerce.date().optional(),
  chargeIds: z.array(z.string().uuid()).optional(),
  idempotencyKey: z.string().min(8).max(200).optional(),
  payerResidentId: z.string().uuid().optional(),
});
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

export const paymentQuerySchema = paginationQuerySchema.extend({
  flatId: z.string().uuid().optional(),
  status: paymentStatusSchema.optional(),
  method: paymentMethodSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  q: z.string().trim().min(1).optional(),
});
export type PaymentQuery = z.infer<typeof paymentQuerySchema>;

export const refundPaymentSchema = z.object({
  reason: z.string().min(1).max(300),
});
export type RefundPaymentInput = z.infer<typeof refundPaymentSchema>;

// --- Donations ---

export const createDonationSchema = z.object({
  flatId: z.string().uuid().optional(),
  donorResidentId: z.string().uuid().optional(),
  donorName: z.string().max(150).optional(),
  isAnonymous: z.boolean().default(false),
  amount: moneyInputSchema,
  categoryId: z.string().uuid().optional(),
  date: z.coerce.date().optional(),
  method: paymentMethodSchema.default('OTHER'),
  reference: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
});
export type CreateDonationInput = z.infer<typeof createDonationSchema>;

export const donationQuerySchema = paginationQuerySchema.extend({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  q: z.string().trim().min(1).optional(),
});
export type DonationQuery = z.infer<typeof donationQuerySchema>;

// --- Expenses ---

export const createExpenseSchema = z.object({
  vendorName: z.string().min(1).max(200),
  categoryId: z.string().uuid(),
  description: z.string().min(1).max(500),
  amount: moneyInputSchema,
  expenseDate: z.coerce.date(),
  invoiceReference: z.string().max(200).optional(),
  method: paymentMethodSchema.optional(),
});
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;

export const updateExpenseSchema = createExpenseSchema.partial();
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;

export const rejectExpenseSchema = z.object({
  reason: z.string().min(1).max(300),
});
export type RejectExpenseInput = z.infer<typeof rejectExpenseSchema>;

export const expenseQuerySchema = paginationQuerySchema.extend({
  status: expenseStatusSchema.optional(),
  categoryId: z.string().uuid().optional(),
  vendorName: z.string().trim().min(1).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export type ExpenseQuery = z.infer<typeof expenseQuerySchema>;

// --- Reconciliation ---

export const reconcilePaymentSchema = z.object({
  status: z.enum(['RECONCILED', 'MISMATCH']),
  externalReference: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
});
export type ReconcilePaymentInput = z.infer<typeof reconcilePaymentSchema>;

// --- Fund transactions / ledger ---

export const fundTransactionQuerySchema = paginationQuerySchema.extend({
  type: fundTransactionTypeSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export type FundTransactionQuery = z.infer<typeof fundTransactionQuerySchema>;

// --- Reports ---

export const monthlyReportQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});
export type MonthlyReportQuery = z.infer<typeof monthlyReportQuerySchema>;

export const dateRangeQuerySchema = z.object({
  from: z.coerce.date(),
  to: z.coerce.date(),
});
export type DateRangeQuery = z.infer<typeof dateRangeQuerySchema>;
