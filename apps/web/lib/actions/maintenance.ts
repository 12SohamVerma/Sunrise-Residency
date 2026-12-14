'use server';

import { createMaintenanceRequestSchema, MaintenanceStatus } from '@societyos/shared';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError, apiFetch } from '../api-client';

export interface MaintenanceFormState {
  error?: string;
  issues?: { path: string; message: string }[];
}

function refresh() {
  revalidatePath('/maintenance');
  revalidatePath('/dashboard');
  revalidatePath('/reports');
}

export async function createMaintenanceAction(
  societyId: string,
  _prev: MaintenanceFormState,
  formData: FormData,
): Promise<MaintenanceFormState> {
  const raw = {
    title: String(formData.get('title') ?? ''),
    description: String(formData.get('description') ?? '') || undefined,
    category: String(formData.get('category') ?? 'OTHER'),
    priority: String(formData.get('priority') ?? 'MEDIUM'),
    flatId: String(formData.get('flatId') ?? '') || undefined,
  };
  const parsed = createMaintenanceRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: 'Please fix the highlighted fields.',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  }
  try {
    await apiFetch(`/societies/${societyId}/maintenance-requests`, { method: 'POST', body: JSON.stringify(parsed.data) });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }
  refresh();
  redirect('/maintenance');
}

export async function setMaintenanceStatusAction(societyId: string, id: string, status: MaintenanceStatus): Promise<void> {
  await apiFetch(`/societies/${societyId}/maintenance-requests/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
  refresh();
}

export async function assignMaintenanceAction(societyId: string, id: string, formData: FormData): Promise<void> {
  const staffId = String(formData.get('assignedStaffId') ?? '');
  await apiFetch(`/societies/${societyId}/maintenance-requests/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ assignedStaffId: staffId || null }),
  });
  refresh();
}
