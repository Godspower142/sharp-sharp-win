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
      setAll() {},
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const admin = createAdminClient();

    // Fetch profile
    const { data: profile } = await admin
      .from('profiles')
      .select('id, display_name, role, created_at')
      .eq('id', user.id)
      .maybeSingle();

    // Fetch best score and games played from game_scores
    const { data: scores } = await admin
      .from('game_scores')
      .select('score, game_id')
      .eq('user_id', user.id);

    const gamesPlayed = scores?.length || 0;
    const bestScore = scores?.reduce((max, row) => Math.max(max, row.score || 0), 0) || 0;

    // Format member since date
    const createdAt = profile?.created_at || user.created_at;
    const memberSince = createdAt
      ? new Date(createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : 'Recently';

    // Short player ID from UUID
    const shortId = `BP-${user.id.substring(0, 4).toUpperCase()}`;

    return NextResponse.json({
      id: user.id,
      email: user.email,
      displayName: profile?.display_name || 'Player',
      playerId: shortId,
      memberSince,
      role: profile?.role || 'player',
      stats: {
        gamesPlayed,
        bestScore,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}
