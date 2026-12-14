'use server';

import { createFlatSchema } from '@societyos/shared';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError, apiFetch } from '../api-client';

export interface FlatFormState {
  error?: string;
  issues?: { path: string; message: string }[];
}

export async function createFlatAction(societyId: string, _prev: FlatFormState, formData: FormData): Promise<FlatFormState> {
  const raw = {
    blockId: String(formData.get('blockId') ?? ''),
    number: String(formData.get('number') ?? ''),
    floorNumber: String(formData.get('floorNumber') ?? ''),
    type: String(formData.get('type') ?? '') || undefined,
    areaSqft: String(formData.get('areaSqft') ?? '') || undefined,
    status: String(formData.get('status') ?? 'VACANT'),
  };
  const parsed = createFlatSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: 'Please fix the highlighted fields.',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  }

  try {
    await apiFetch(`/societies/${societyId}/flats`, { method: 'POST', body: JSON.stringify(parsed.data) });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }

  revalidatePath('/flats');
  redirect('/flats');
}
