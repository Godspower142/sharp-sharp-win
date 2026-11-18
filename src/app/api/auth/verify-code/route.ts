import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { normaliseEmail } from '@/server/auth/normalise';
import { hashIdentifier } from '@/server/auth/hash';
import { checkRateLimit, clearRateLimit } from '@/server/auth/rate-limiter';
import { createRouteHandlerClient } from '@/lib/supabase/route-client';
import { createAdminClient } from '@/lib/supabase/admin';

const VerifyCodeSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  code: z.string().trim().regex(/^\d{6}$/, 'Verification code must be exactly 6 digits'),
});

const WRONG_CODE_MAX = 5;
const WRONG_CODE_WINDOW_SEC = 10 * 60; // 10 minutes
const WRONG_CODE_BASE_LOCK_SEC = 15 * 60; // 15 minutes base lock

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

  const parseResult = VerifyCodeSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_FAILED',
          message: parseResult.error.issues[0]?.message || 'Invalid verification request',
        },
      },
      { status: 400 }
    );
  }

  const email = normaliseEmail(parseResult.data.email);
  const code = parseResult.data.code;
  const wrongCodeKey = hashIdentifier(email, 'wrong_code');

  // 1. Check if email is currently locked
  const lockStatus = await checkRateLimit(
    wrongCodeKey,
    WRONG_CODE_MAX,
    WRONG_CODE_WINDOW_SEC,
    WRONG_CODE_BASE_LOCK_SEC
  );

  if (lockStatus.locked) {
    return NextResponse.json(
      {
        error: {
          code: 'ACCOUNT_LOCKED',
          message: `Account temporarily locked due to too many failed attempts. Try again in ${Math.ceil(
            lockStatus.retryAfterSeconds / 60
          )} minutes.`,
          retryAfterSeconds: lockStatus.retryAfterSeconds,
        },
      },
      {
        status: 423,
        headers: {
          'Retry-After': String(lockStatus.retryAfterSeconds),
        },
      }
    );
  }

  // 2. Prepare response with session cookies via route client
  const res = NextResponse.json({ success: true, message: 'Signed in successfully' });
  const supabase = createRouteHandlerClient(request, res);

  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: 'email',
  });

  if (error || !data.user) {
    // Record failed attempt
    const newLockStatus = await checkRateLimit(
      wrongCodeKey,
      WRONG_CODE_MAX,
      WRONG_CODE_WINDOW_SEC,
      WRONG_CODE_BASE_LOCK_SEC
    );

    if (newLockStatus.locked) {
      return NextResponse.json(
        {
          error: {
            code: 'ACCOUNT_LOCKED',
            message: `Too many invalid codes. Account locked for ${Math.ceil(
              newLockStatus.retryAfterSeconds / 60
            )} minutes.`,
            retryAfterSeconds: newLockStatus.retryAfterSeconds,
          },
        },
        {
          status: 423,
          headers: {
            'Retry-After': String(newLockStatus.retryAfterSeconds),
          },
        }
      );
    }

    return NextResponse.json(
      {
        error: {
          code: 'INVALID_CODE',
          message: 'Invalid or expired verification code. Check code and try again.',
          remainingAttempts: Math.max(0, newLockStatus.remaining),
        },
      },
      { status: 401 }
    );
  }

  // Clear rate limits on success
  await clearRateLimit(wrongCodeKey);

  // Fetch or ensure profile display name
  let displayName = 'Player';
  try {
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('display_name, role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profile?.display_name) {
      displayName = profile.display_name;
    }
  } catch {
    // Profile fallback
  }

  const role = (data.user.app_metadata?.role as string) || 'player';

  return NextResponse.json(
    {
      success: true,
      message: 'Signed in successfully',
      user: {
        id: data.user.id,
        email: data.user.email,
        displayName,
        role,
      },
    },
    { headers: res.headers }
  );
}
