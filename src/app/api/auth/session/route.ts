import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  let body: { access_token?: string; refresh_token?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const { access_token, refresh_token } = body;

  if (!access_token || !refresh_token) {
    return NextResponse.json({ error: 'Missing tokens' }, { status: 400 });
  }

  const response = NextResponse.json({ success: true });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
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

  const { data: sessionData, error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }

  // Auto-create profile row for new users (upsert is safe — no-op if already exists)
  const user = sessionData?.user;
  if (user?.id) {
    try {
      const admin = createAdminClient();
      // Derive a default display name from their email (before the @)
      const emailPart = user.email ? user.email.split('@')[0] : null;
      const defaultName = emailPart
        ? emailPart.substring(0, 20).replace(/[^a-zA-Z0-9_\- ]/g, '')
        : 'Player';

      await admin.from('profiles').upsert(
        {
          id: user.id,
          display_name: defaultName || 'Player',
          role: 'player',
        },
        {
          onConflict: 'id',
          ignoreDuplicates: true, // Don't overwrite an existing custom name
        }
      );
    } catch {
      // Non-blocking — session cookie is already set
    }
  }

  return response;
}
