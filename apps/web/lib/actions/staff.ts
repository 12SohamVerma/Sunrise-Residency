'use server';

import { createStaffSchema } from '@societyos/shared';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError, apiFetch } from '../api-client';

export interface StaffFormState {
  error?: string;
  issues?: { path: string; message: string }[];
}

export async function createStaffAction(societyId: string, _prev: StaffFormState, formData: FormData): Promise<StaffFormState> {
  const raw = {
    employeeCode: String(formData.get('employeeCode') ?? ''),
    fullName: String(formData.get('fullName') ?? ''),
    role: String(formData.get('role') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    email: String(formData.get('email') ?? '') || undefined,
    joiningDate: String(formData.get('joiningDate') ?? ''),
  };
  const parsed = createStaffSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: 'Please fix the highlighted fields.',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  }

  try {
    await apiFetch(`/societies/${societyId}/staff`, { method: 'POST', body: JSON.stringify(parsed.data) });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }

  revalidatePath('/staff');
  redirect('/staff');
}
