import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createRouteHandlerClient } from '@/lib/supabase/route-client';
import { createAdminClient } from '@/lib/supabase/admin';

const DeleteAccountSchema = z.object({
  confirmation: z.literal('DELETE'),
});

const MAX_SIGN_IN_AGE_MS = 10 * 60 * 1000; // 10 minutes

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid request body' } },
      { status: 400 }
    );
  }

  const parseResult = DeleteAccountSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      {
        error: {
          code: 'CONFIRMATION_MISMATCH',
          message: 'You must type DELETE exactly in capital letters to confirm account deletion.',
        },
      },
      { status: 400 }
    );
  }

  const res = NextResponse.json({ success: true, message: 'Account deleted successfully' });
  const supabase = createRouteHandlerClient(request, res);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'You must be signed in to delete your account' } },
      { status: 401 }
    );
  }

  // Check that the user signed in within the last 10 minutes
  const lastSignInAt = user.last_sign_in_at ? new Date(user.last_sign_in_at).getTime() : 0;
  const now = Date.now();
  const ageMs = now - lastSignInAt;

  if (ageMs > MAX_SIGN_IN_AGE_MS) {
    return NextResponse.json(
      {
        error: {
          code: 'RECENT_AUTH_REQUIRED',
          message:
            'For security, deleting your account requires a recent sign-in within the last 10 minutes. Please sign in again and retry.',
        },
      },
      { status: 403 }
    );
  }

  try {
    const admin = createAdminClient();

    // 1. Delete the user from auth.users via service role — cascades to profiles and related rows
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      return NextResponse.json(
        { error: { code: 'DELETION_FAILED', message: error.message } },
        { status: 500 }
      );
    }

    // 2. Sign out and clear cookies
    await supabase.auth.signOut();

    return NextResponse.json(
      {
        success: true,
        message: 'Your account and all associated data have been permanently deleted.',
      },
      { headers: res.headers }
    );
  } catch {
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred while deleting account' } },
      { status: 500 }
    );
  }
}
