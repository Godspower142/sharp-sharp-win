import 'server-only';
import { AuthMethod, AuthRequestContext, AuthRequestResult, AuthVerifyContext, AuthVerifyResult } from './types';
import { normaliseEmail } from './normalise';
import { isDisposableEmail } from './disposable-domains';
import { hashIdentifier } from './hash';
import { verifyTurnstileToken } from './turnstile';
import { checkRateLimit, clearRateLimit } from './rate-limiter';
import { createAdminClient } from '@/lib/supabase/admin';

export const GENERIC_REQUEST_CODE_MESSAGE =
  'If this email is valid, a 6-digit sign-in code has been sent.';

// Rate Limit Configurations
const EMAIL_REQUEST_MAX = 3;
const EMAIL_REQUEST_WINDOW_SEC = 10 * 60; // 10 minutes

const IP_REQUEST_MAX = 10;
const IP_REQUEST_WINDOW_SEC = 60 * 60; // 1 hour

const WRONG_CODE_MAX = 5;
const WRONG_CODE_WINDOW_SEC = 10 * 60; // 10 minutes
const WRONG_CODE_BASE_LOCK_SEC = 15 * 60; // 15 minutes base lock

async function logAuthEvent(event: string, hashedIdentifier: string): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl || supabaseUrl.includes('placeholder') || supabaseUrl.includes('mock')) {
    return;
  }
  try {
    const admin = createAdminClient();
    await admin.from('auth_events').insert({
      event,
      hashed_identifier: hashedIdentifier,
    });
  } catch {
    // Non-blocking observability log
  }
}

export class EmailAuthMethod implements AuthMethod {
  readonly type = 'email' as const;

  async requestCode(rawEmail: string, context: AuthRequestContext): Promise<AuthRequestResult> {
    const email = normaliseEmail(rawEmail);
    const emailHash = hashIdentifier(email, 'email_req');
    const ipHash = hashIdentifier(context.ip, 'ip_req');

    // 1. Validate CAPTCHA
    if (context.captchaToken) {
      const captchaRes = await verifyTurnstileToken(context.captchaToken, context.ip);
      if (!captchaRes.success) {
        return {
          success: false,
          error: captchaRes.error || 'CAPTCHA verification failed',
          message: captchaRes.error || 'CAPTCHA verification failed',
        };
      }
    }

    // 2. Disposable domain check
    if (isDisposableEmail(email)) {
      await logAuthEvent('disposable_email_blocked', emailHash);
      // Return generic response to avoid leaking domain block intelligence
      return {
        success: true,
        message: GENERIC_REQUEST_CODE_MESSAGE,
      };
    }

    // 3. IP Rate Limiting (10 requests per IP per hour)
    const ipCheck = await checkRateLimit(ipHash, IP_REQUEST_MAX, IP_REQUEST_WINDOW_SEC);
    if (!ipCheck.allowed) {
      await logAuthEvent('ip_rate_limited', ipHash);
      return {
        success: false,
        error: 'Too many requests from this network. Please try again later.',
        message: 'Too many requests from this network. Please try again later.',
        retryAfterSeconds: ipCheck.retryAfterSeconds,
      };
    }

    // 4. Email Rate Limiting (3 requests per email per 10 minutes)
    const emailCheck = await checkRateLimit(emailHash, EMAIL_REQUEST_MAX, EMAIL_REQUEST_WINDOW_SEC);
    if (!emailCheck.allowed) {
      await logAuthEvent('email_rate_limited', emailHash);
      return {
        success: false,
        error: 'Too many requests for this email. Please wait before trying again.',
        message: 'Too many requests for this email. Please wait before trying again.',
        retryAfterSeconds: emailCheck.retryAfterSeconds,
      };
    }

    // 5. Trigger Supabase authentication based on mode (Sign In vs Sign Up)
    const mode = context.mode;
    const appUrl =
      context.appUrl ||
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    // Test / placeholder environment mock return
    if (!supabaseUrl || supabaseUrl.includes('placeholder') || supabaseUrl.includes('mock')) {
      await logAuthEvent('otp_requested', emailHash);
      return {
        success: true,
        message: mode === 'signup'
          ? 'Welcome! A confirmation link has been sent to activate your new account.'
          : mode === 'signin'
          ? 'A sign-in link has been sent to your email.'
          : GENERIC_REQUEST_CODE_MESSAGE,
        expiresInSeconds: 600,
      };
    }

    try {
      const admin = createAdminClient();

      if (!mode) {
        // Default / Generic mode (preserves generic message)
        await admin.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: true,
            emailRedirectTo: `${appUrl}/api/auth/callback`,
          },
        });

        await logAuthEvent('otp_requested', emailHash);
        return {
          success: true,
          message: GENERIC_REQUEST_CODE_MESSAGE,
          expiresInSeconds: 600,
        };
      } else if (mode === 'signin') {
        // Sign-in mode: require existing player account
        const { error: signInError } = await admin.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: false,
            emailRedirectTo: `${appUrl}/api/auth/callback`,
          },
        });

        if (signInError) {
          const msg = signInError.message.toLowerCase();
          if (
            msg.includes('not found') ||
            msg.includes('signups not allowed') ||
            signInError.status === 400 ||
            signInError.status === 422
          ) {
            return {
              success: false,
              code: 'USER_NOT_FOUND',
              message: 'No player account found with this email. Please switch to Sign Up to create your free account.',
            };
          }
          return {
            success: false,
            code: 'AUTH_FAILED',
            message: signInError.message || 'Unable to send sign-in link.',
          };
        }

        await logAuthEvent('signin_otp_requested', emailHash);
        return {
          success: true,
          message: 'A sign-in link has been sent to your email.',
          expiresInSeconds: 600,
        };
      } else {
        // Sign-up / Register mode: check if account already exists
        const { error: existingCheck } = await admin.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: false,
          },
        });

        // If no error, this email is already registered
        if (!existingCheck) {
          return {
            success: false,
            code: 'USER_EXISTS',
            message: 'An account already exists with this email. Please switch to Sign In.',
          };
        }

        // Account does not exist: proceed to create new player account
        const { error: signUpError } = await admin.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: true,
            emailRedirectTo: `${appUrl}/api/auth/callback`,
          },
        });

        if (signUpError) {
          return {
            success: false,
            code: 'SIGNUP_FAILED',
            message: signUpError.message || 'Could not create account. Please try again.',
          };
        }

        await logAuthEvent('signup_otp_requested', emailHash);
        return {
          success: true,
          message: 'Welcome! A confirmation link has been sent to activate your new account.',
          expiresInSeconds: 600,
        };
      }
    } catch {
      await logAuthEvent('otp_request_error', emailHash);
      return {
        success: false,
        code: 'NETWORK_ERROR',
        message: 'Network error connecting to authentication service.',
      };
    }
  }

  async verifyCode(rawEmail: string, code: string, context: AuthVerifyContext): Promise<AuthVerifyResult> {
    const email = normaliseEmail(rawEmail);
    const emailHash = hashIdentifier(email, 'email_verify');
    const wrongCodeKey = hashIdentifier(email, 'wrong_code');

    // 1. Check if email is currently locked from too many wrong attempts
    const wrongCodeCheck = await checkRateLimit(
      wrongCodeKey,
      WRONG_CODE_MAX,
      WRONG_CODE_WINDOW_SEC,
      WRONG_CODE_BASE_LOCK_SEC
    );

    if (wrongCodeCheck.locked) {
      await logAuthEvent('verify_locked', `${emailHash}:${hashIdentifier(context.ip, 'ip')}`);
      return {
        success: false,
        locked: true,
        retryAfterSeconds: wrongCodeCheck.retryAfterSeconds,
        error: `Account temporarily locked due to too many failed attempts. Try again in ${Math.ceil(
          wrongCodeCheck.retryAfterSeconds / 60
        )} minutes.`,
        message: 'Account temporarily locked. Please wait before trying again.',
      };
    }

    // 2. Validate code format (6 digits)
    if (!code || !/^\d{6}$/.test(code.trim())) {
      return {
        success: false,
        error: 'Verification code must be exactly 6 digits.',
        message: 'Verification code must be exactly 6 digits.',
      };
    }

    // 3. Verify OTP via Supabase admin auth
    try {
      const admin = createAdminClient();
      const { data, error } = await admin.auth.verifyOtp({
        email,
        token: code.trim(),
        type: 'email',
      });

      if (error || !data.user) {
        // Record failed attempt
        await logAuthEvent('verify_failed', emailHash);
        const lockStatus = await checkRateLimit(
          wrongCodeKey,
          WRONG_CODE_MAX,
          WRONG_CODE_WINDOW_SEC,
          WRONG_CODE_BASE_LOCK_SEC
        );

        if (lockStatus.locked) {
          return {
            success: false,
            locked: true,
            retryAfterSeconds: lockStatus.retryAfterSeconds,
            error: `Too many invalid codes. Account locked for ${Math.ceil(
              lockStatus.retryAfterSeconds / 60
            )} minutes.`,
            message: 'Account temporarily locked.',
          };
        }

        return {
          success: false,
          error: 'Invalid or expired verification code.',
          message: 'Invalid or expired verification code.',
        };
      }

      // 4. Verification successful - clear rate limit
      await clearRateLimit(wrongCodeKey);
      await logAuthEvent('verify_success', emailHash);

      const role = (data.user.app_metadata?.role as string) || 'player';

      return {
        success: true,
        message: 'Successfully verified.',
        session: {
          userId: data.user.id,
          email: data.user.email,
          role,
        },
      };
    } catch {
      return {
        success: false,
        error: 'Authentication service temporarily unavailable.',
        message: 'Authentication service temporarily unavailable.',
      };
    }
  }
}

export const emailAuthMethod = new EmailAuthMethod();
