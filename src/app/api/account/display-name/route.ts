import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerClient } from '@supabase/ssr';
import { createAdminClient } from '@/lib/supabase/admin';
import { validateDisplayName } from '@/server/auth/normalise';

const DisplayNameSchema = z.object({
  displayName: z.string().trim(),
});

export async function PATCH(request: NextRequest) {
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
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'You must be signed in to change display name' } },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid request body' } },
      { status: 400 }
    );
  }

  const parseResult = DisplayNameSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_FAILED', message: 'Display name is required' } },
      { status: 400 }
    );
  }

  const { displayName } = parseResult.data;
  const validation = validateDisplayName(displayName);
  if (!validation.valid) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_FAILED', message: validation.error || 'Invalid display name' } },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('profiles')
      .update({
        display_name: displayName,
        last_seen_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select('id, display_name, role')
      .single();

    if (error) {
      return NextResponse.json(
        { error: { code: 'UPDATE_FAILED', message: error.message } },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Display name updated successfully',
      profile: data,
    });
  } catch {
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Failed to update display name' } },
      { status: 500 }
    );
  }
}
