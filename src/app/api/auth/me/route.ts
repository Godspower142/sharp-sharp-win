import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll() {
        // Read-only in GET /api/auth/me
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ authenticated: false, user: null, profile: null });
  }

  let profile = null;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('profiles')
      .select('id, display_name, role, created_at, last_seen_at')
      .eq('id', user.id)
      .maybeSingle();

    profile = data;
  } catch {
    // Return fallback profile if table not ready
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
      lastSignInAt: user.last_sign_in_at,
    },
    profile: profile || {
      id: user.id,
      display_name: 'Player',
      role: 'player',
    },
  });
}
