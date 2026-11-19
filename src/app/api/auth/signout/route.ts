import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@/lib/supabase/route-client';

export async function POST(request: NextRequest) {
  let scope: 'global' | 'local' = 'local';
  try {
    const body = await request.json();
    if (body?.scope === 'global') {
      scope = 'global';
    }
  } catch {
    // Default to local
  }

  const res = NextResponse.json({ success: true, message: 'Signed out successfully' });
  res.cookies.delete('blizzplay_guest');
  const supabase = createRouteHandlerClient(request, res);

  try {
    await supabase.auth.signOut({ scope });
  } catch {
    // Ignore signout error if session already expired
  }

  return res;
}
