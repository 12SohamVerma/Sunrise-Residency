'use server';

import { redirect } from 'next/navigation';
import { getSession } from '../session';

const API_BASE = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

export async function selectSocietyAction(formData: FormData): Promise<void> {
  const societyId = String(formData.get('societyId') ?? '');
  const session = await getSession();

  const res = await fetch(`${API_BASE}/auth/switch-society`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.accessToken ?? ''}` },
    body: JSON.stringify({ societyId }),
    cache: 'no-store',
  });

  if (res.ok) {
    const data = (await res.json()) as { accessToken: string; expiresIn: number };
    session.accessToken = data.accessToken;
    session.expiresAt = Date.now() + data.expiresIn * 1000;
    await session.save();
  }

  redirect('/dashboard');
}
