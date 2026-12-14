'use server';

import { createNoticeSchema } from '@societyos/shared';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError, apiFetch } from '../api-client';

export interface NoticeFormState {
  error?: string;
  issues?: { path: string; message: string }[];
}

export async function createNoticeAction(societyId: string, _prev: NoticeFormState, formData: FormData): Promise<NoticeFormState> {
  const raw = {
    title: String(formData.get('title') ?? ''),
    body: String(formData.get('body') ?? ''),
    category: String(formData.get('category') ?? 'GENERAL'),
    isPinned: formData.get('isPinned') === 'on',
    // A date-only expiry means "visible through that whole day".
    expiresAt: formData.get('expiresAt') ? `${String(formData.get('expiresAt'))}T23:59:59` : undefined,
  };
  const parsed = createNoticeSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: 'Please fix the highlighted fields.',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  }
  try {
    await apiFetch(`/societies/${societyId}/notices`, { method: 'POST', body: JSON.stringify(parsed.data) });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }
  revalidatePath('/notices');
  revalidatePath('/dashboard');
  redirect('/notices');
}

export async function archiveNoticeAction(societyId: string, id: string): Promise<void> {
  await apiFetch(`/societies/${societyId}/notices/${id}`, { method: 'DELETE' });
  revalidatePath('/notices');
  revalidatePath('/dashboard');
}
