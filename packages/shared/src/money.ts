import { z } from 'zod';

/**
 * All money in SocietyOS is stored and computed as integer minor units (paise for
 * INR) — never floating point. The only place a decimal rupee value exists is at the
 * form-input boundary, converted immediately via `moneyInputSchema`.
 */

export function formatMoney(minorUnits: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(minorUnits / 100);
}

export function minorToMajor(minorUnits: number): number {
  return minorUnits / 100;
}

export function majorToMinor(majorUnits: number): number {
  return Math.round(majorUnits * 100);
}

// Converts a human-entered rupee amount (e.g. "500" or "500.50") into integer paise.
export const moneyInputSchema = z.coerce.number().nonnegative().transform(majorToMinor);
