import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { emailAuthMethod, GENERIC_REQUEST_CODE_MESSAGE } from '@/server/auth/email-auth';
import { checkDevAuthEnv } from '@/server/auth/env-check';

const RequestCodeSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  captchaToken: z.string().optional(),
  mode: z.enum(['signin', 'signup']).optional(),
});

export async function POST(request: NextRequest) {
  checkDevAuthEnv();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid request body' } },
      { status: 400 }
    );
  }

  const parseResult = RequestCodeSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_FAILED',
          message: parseResult.error.issues[0]?.message || 'Invalid email address',
        },
      },
      { status: 400 }
    );
  }

  const { email, captchaToken, mode } = parseResult.data;
  const ip =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '127.0.0.1';

  // Automatically detect live app origin from request headers or environment
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || (host && !host.includes('localhost') ? 'https' : 'http');
  const detectedOrigin = host ? `${proto}://${host}` : request.nextUrl.origin;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || (detectedOrigin.includes('localhost') && process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : detectedOrigin);

  const result = await emailAuthMethod.requestCode(email, {
    ip,
    captchaToken,
    userAgent: request.headers.get('user-agent') || undefined,
    mode,
    appUrl,
  });

  if (!result.success && result.retryAfterSeconds) {
    return NextResponse.json(
      {
        error: {
          code: 'RATE_LIMITED',
          message: result.message,
          retryAfterSeconds: result.retryAfterSeconds,
        },
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(result.retryAfterSeconds),
        },
      }
    );
  }

  if (!result.success) {
    return NextResponse.json(
      {
        error: {
          code: result.code || 'AUTH_FAILED',
          message: result.message,
        },
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    message: result.message || GENERIC_REQUEST_CODE_MESSAGE,
    expiresInSeconds: result.expiresInSeconds || 600,
  });
}
