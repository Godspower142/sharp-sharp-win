import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const period = searchParams.get('period') || 'weekly';
  const gameId = searchParams.get('gameId') || 'all';

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  // Get the current user (to flag "isCurrentUser" on rows)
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
  const currentUserId = user?.id || null;

  try {
    const admin = createAdminClient();

    // Determine date filter based on period
    let dateFilter: string | null = null;
    const now = new Date();
    if (period === 'weekly') {
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      dateFilter = weekAgo.toISOString();
    } else if (period === 'monthly') {
      const monthAgo = new Date(now);
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      dateFilter = monthAgo.toISOString();
    }

    // Query: aggregate scores from game_scores table joined to profiles
    // If game_scores table doesn't exist yet, fall back gracefully
    let query = admin
      .from('game_scores')
      .select('user_id, score, game_id, profiles!inner(display_name)')
      .order('score', { ascending: false })
      .limit(50);

    if (dateFilter) {
      query = query.gte('created_at', dateFilter);
    }
    if (gameId && gameId !== 'all') {
      query = query.eq('game_id', gameId);
    }

    const { data: rows, error } = await query;

    if (error || !rows || rows.length === 0) {
      // No data yet — return empty array (not fake data)
      return NextResponse.json({ entries: [], currentUserId });
    }

    // Aggregate: highest score per user
    const byUser: Record<string, { displayName: string; score: number; userId: string }> = {};
    for (const row of rows) {
      const uid = row.user_id as string;
      // profiles can be an array or object depending on query shape — normalise safely
      const profileData = Array.isArray(row.profiles)
        ? (row.profiles[0] as { display_name: string } | undefined)
        : (row.profiles as { display_name: string } | null);
      const name = profileData?.display_name || 'Player';
      const existing = byUser[uid];
      if (!existing || (row.score as number) > existing.score) {
        byUser[uid] = { userId: uid, displayName: name, score: row.score as number };
      }
    }

    const sorted = Object.values(byUser)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);

    const entries = sorted.map((entry, i) => ({
      rank: i + 1,
      userId: entry.userId,
      displayName: entry.displayName,
      score: entry.score,
      isCurrentUser: entry.userId === currentUserId,
    }));

    return NextResponse.json({ entries, currentUserId });
  } catch {
    return NextResponse.json({ entries: [], currentUserId });
  }
}
