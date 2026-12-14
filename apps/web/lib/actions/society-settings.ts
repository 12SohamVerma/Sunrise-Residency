'use server';

import { updateSocietySchema } from '@societyos/shared';
import { revalidatePath } from 'next/cache';
import { ApiError, apiFetch } from '../api-client';

export interface SocietySettingsFormState {
  error?: string;
  success?: boolean;
  issues?: { path: string; message: string }[];
}

export async function updateSocietySettingsAction(
  societyId: string,
  _prev: SocietySettingsFormState,
  formData: FormData,
): Promise<SocietySettingsFormState> {
  const raw = {
    name: String(formData.get('name') ?? ''),
    addressLine1: String(formData.get('addressLine1') ?? ''),
    city: String(formData.get('city') ?? ''),
    state: String(formData.get('state') ?? ''),
    pincode: String(formData.get('pincode') ?? ''),
    contactPhone: String(formData.get('contactPhone') ?? ''),
    contactEmail: String(formData.get('contactEmail') ?? ''),
  };
  const parsed = updateSocietySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: 'Please fix the highlighted fields.',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  }

  try {
    await apiFetch(`/societies/${societyId}/settings`, { method: 'PATCH', body: JSON.stringify(parsed.data) });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }

  revalidatePath('/settings/society');
  return { success: true };
}
