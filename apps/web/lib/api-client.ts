import { IronSession } from 'iron-session';
import { getSession, SessionData } from './session';

const API_BASE = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public issues?: unknown,
  ) {
    super(message);
  }
}

async function safeJson(res: Response): Promise<Record<string, unknown> | null> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// Best-effort refresh: succeeds and persists the new tokens when called from a context
// that can write cookies (Server Actions, Route Handlers, middleware). When called from
// a plain Server Component render, `session.save()` throws — caught and treated as a
// failed refresh, so the caller just surfaces the original 401 (middleware already
// refreshes proactively, so this path is the rare fallback, not the common case).
async function tryRefresh(session: IronSession<SessionData>): Promise<boolean> {
  if (!session.refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { accessToken: string; refreshToken: string; expiresIn: number };
    session.accessToken = data.accessToken;
    session.refreshToken = data.refreshToken;
    session.expiresAt = Date.now() + data.expiresIn * 1000;
    await session.save();
    return true;
  } catch {
    return false;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = await getSession();

  const doFetch = () =>
    fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(session.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
        ...init.headers,
      },
      cache: 'no-store',
    });

  let res = await doFetch();

  if (res.status === 401 && session.refreshToken) {
    const refreshed = await tryRefresh(session);
    if (refreshed) {
      res = await doFetch();
    }
  }

  if (!res.ok) {
    const body = await safeJson(res);
    throw new ApiError(res.status, (body?.message as string) ?? res.statusText, body?.issues);
  }
  if (res.status === 204) return undefined as T;
  return ((await safeJson(res)) ?? undefined) as T;
}
