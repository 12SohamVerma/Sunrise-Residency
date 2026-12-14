import { getIronSession } from 'iron-session';
import { NextRequest, NextResponse } from 'next/server';
import { SessionData, sessionOptions } from './lib/session';

const PUBLIC_PATHS = ['/login'];
const API_BASE = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  const isPublic = PUBLIC_PATHS.some((p) => request.nextUrl.pathname.startsWith(p));

  // Proactively rotate a soon-to-expire access token so page renders rarely have to.
  if (session.accessToken && session.refreshToken && session.expiresAt && Date.now() > session.expiresAt - 120_000) {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as { accessToken: string; refreshToken: string; expiresIn: number };
        session.accessToken = data.accessToken;
        session.refreshToken = data.refreshToken;
        session.expiresAt = Date.now() + data.expiresIn * 1000;
        await session.save();
      } else {
        session.destroy();
      }
    } catch {
      // Network hiccup talking to the API — leave the session as-is; a page-level
      // fetch will surface the failure instead of silently corrupting session state.
    }
  }

  if (!isPublic && !session.accessToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  if (isPublic && session.accessToken) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|images/|favicon.ico).*)'],
};
