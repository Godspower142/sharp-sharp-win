import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  // 1. Refresh Supabase auth session via cookies
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
          })
        );
      },
    },
  });

  // Get current session/user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 2. Auth requirement gate (mandatory by default unless explicitly disabled with 'false')
  const isAuthRequired = process.env.NEXT_PUBLIC_AUTH_REQUIRED !== 'false';
  const path = request.nextUrl.pathname;
  const isGuest = request.cookies.get('blizzplay_guest')?.value === 'true';

  // Paths that are publicly accessible without authentication
  const isPublicPath =
    path === '/login' ||
    path.startsWith('/privacy') ||
    path.startsWith('/api/auth');

  if (isAuthRequired) {
    // If incoming request has Supabase auth params (?code=... or ?token_hash=...),
    // forward directly to /api/auth/callback to establish the session:
    if (
      request.nextUrl.searchParams.has('code') ||
      request.nextUrl.searchParams.has('token_hash')
    ) {
      const callbackUrl = new URL('/api/auth/callback', request.url);
      request.nextUrl.searchParams.forEach((val, key) => {
        callbackUrl.searchParams.set(key, val);
      });
      return NextResponse.redirect(callbackUrl);
    }

    // If not authenticated and not in guest mode, protect paths
    if (!user && !isGuest && !isPublicPath) {
      if (path.startsWith('/api/')) {
        return NextResponse.json(
          { error: { code: 'AUTH_REQUIRED', message: 'Sign in is required' } },
          { status: 401 }
        );
      }
      const loginUrl = new URL('/login', request.url);
      if (path !== '/') {
        loginUrl.searchParams.set('redirect', path);
      }
      return NextResponse.redirect(loginUrl);
    }

    // If already logged in with a full Supabase user and visiting /login, send them to the game lobby
    if (user && path === '/login') {
      return NextResponse.redirect(new URL('/', request.url));
    }
  } else {
    // Protected /account page always requires sign-in even in public demo mode
    if (path.startsWith('/account') && !user) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', path);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets (/audio, /images, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp3|wav|ogg)$).*)',
  ],
};
