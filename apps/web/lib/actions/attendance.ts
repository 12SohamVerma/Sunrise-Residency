'use server';

import { revalidatePath } from 'next/cache';
import { ApiError, apiFetch } from '../api-client';

export interface AttendanceActionState {
  error?: string;
  success?: string;
}

export async function markAttendanceAction(
  societyId: string,
  staffId: string,
  status: 'PRESENT' | 'ABSENT' | 'LEAVE',
): Promise<void> {
  try {
    await apiFetch(`/societies/${societyId}/staff/${staffId}/attendance`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    // Swallowed by design: this is invoked as a fire-and-revalidate Server Action from a
    // plain <form action>; the page re-fetches on revalidate and a duplicate-mark 409
    // is simply a no-op (today's attendance already reflects reality).
    if (!(err instanceof ApiError)) throw err;
  }
  revalidatePath(`/staff/${staffId}/attendance`);
  revalidatePath('/staff');
  revalidatePath('/attendance');
  revalidatePath('/dashboard');
}
