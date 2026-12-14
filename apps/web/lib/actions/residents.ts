'use server';

import { createResidentSchema, updateResidentSchema } from '@societyos/shared';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError, apiFetch } from '../api-client';

export interface ResidentFormState {
  error?: string;
  issues?: { path: string; message: string }[];
}

function parseIssues(issues: { path: (string | number)[]; message: string }[]) {
  return issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
}

export async function createResidentAction(
  societyId: string,
  _prev: ResidentFormState,
  formData: FormData,
): Promise<ResidentFormState> {
  const raw = {
    flatId: String(formData.get('flatId') ?? ''),
    fullName: String(formData.get('fullName') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    email: String(formData.get('email') ?? '') || undefined,
    relation: String(formData.get('relation') ?? ''),
    isPrimary: formData.get('isPrimary') === 'on',
  };
  const parsed = createResidentSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: 'Please fix the highlighted fields.', issues: parseIssues(parsed.error.issues) };
  }

  try {
    await apiFetch(`/societies/${societyId}/residents`, { method: 'POST', body: JSON.stringify(parsed.data) });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }

  revalidatePath('/residents');
  redirect('/residents');
}

export async function updateResidentAction(
  societyId: string,
  residentId: string,
  _prev: ResidentFormState,
  formData: FormData,
): Promise<ResidentFormState> {
  const raw = {
    fullName: String(formData.get('fullName') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    email: String(formData.get('email') ?? '') || undefined,
    relation: String(formData.get('relation') ?? ''),
    isPrimary: formData.get('isPrimary') === 'on',
  };
  const parsed = updateResidentSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: 'Please fix the highlighted fields.', issues: parseIssues(parsed.error.issues) };
  }

  try {
    await apiFetch(`/societies/${societyId}/residents/${residentId}`, {
      method: 'PATCH',
      body: JSON.stringify(parsed.data),
    });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }

  revalidatePath('/residents');
  redirect('/residents');
}

export async function archiveResidentAction(societyId: string, residentId: string): Promise<void> {
  await apiFetch(`/societies/${societyId}/residents/${residentId}`, { method: 'DELETE' });
  revalidatePath('/residents');
}
