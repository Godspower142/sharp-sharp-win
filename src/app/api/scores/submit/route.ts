import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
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

  let body: { gameId?: string; score?: number } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const { gameId, score } = body;
  if (!gameId || typeof score !== 'number' || score < 0) {
    return NextResponse.json({ error: 'Missing gameId or score' }, { status: 400 });
  }

  try {
    const admin = createAdminClient();

    // Insert the score
    const { error: insertError } = await admin.from('game_scores').insert({
      user_id: user.id,
      game_id: gameId,
      score,
    });

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    // Fetch the player's personal best for this game
    const { data: best } = await admin
      .from('game_scores')
      .select('score')
      .eq('user_id', user.id)
      .eq('game_id', gameId)
      .order('score', { ascending: false })
      .limit(1)
      .maybeSingle();

    const personalBest = best?.score ?? score;
    const isNewPersonalBest = score >= personalBest;

    return NextResponse.json({ success: true, personalBest, isNewPersonalBest });
  } catch {
    return NextResponse.json({ error: 'Failed to save score' }, { status: 500 });
  }
}
