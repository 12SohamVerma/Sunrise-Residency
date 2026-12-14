'use server';

import { redirect } from 'next/navigation';
import { getSession } from '../session';

const API_BASE = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

export interface LoginFormState {
  error?: string;
}

export async function loginAction(_prevState: LoginFormState, formData: FormData): Promise<LoginFormState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const next = String(formData.get('next') ?? '/dashboard');

  if (!email || !password) {
    return { error: 'Enter your email and password.' };
  }

  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  });

  if (!res.ok) {
    return { error: 'Invalid email or password.' };
  }

  const data = (await res.json()) as { accessToken: string; refreshToken: string; expiresIn: number };
  const session = await getSession();
  session.accessToken = data.accessToken;
  session.refreshToken = data.refreshToken;
  session.expiresAt = Date.now() + data.expiresIn * 1000;
  await session.save();

  redirect(next.startsWith('/') ? next : '/dashboard');
}

export async function logoutAction(): Promise<void> {
  const session = await getSession();
  if (session.refreshToken) {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
      cache: 'no-store',
    }).catch(() => undefined);
  }
  session.destroy();
  redirect('/login');
}
