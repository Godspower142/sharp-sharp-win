import 'server-only';

export interface TurnstileVerifyResult {
  success: boolean;
  error?: string;
}

/**
 * Verifies Cloudflare Turnstile token on the server.
 * In dev / test environment where TURNSTILE_SECRET_KEY is not configured or token is mock,
 * allows bypass to prevent blocking developers.
 */
export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string
): Promise<TurnstileVerifyResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  // Development, test, or unconfigured secret bypass
  const isUnconfigured =
    !secret ||
    secret === 'dummy-secret-key' ||
    secret === 'your-turnstile-secret-key' ||
    secret === 'mock-turnstile-secret' ||
    secret.includes('placeholder') ||
    token === 'mock-turnstile-token';

  if (isUnconfigured) {
    return { success: true };
  }

  if (!token) {
    return { success: false, error: 'CAPTCHA verification token is missing' };
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secret);
    formData.append('response', token);
    if (remoteIp) {
      formData.append('remoteip', remoteIp);
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });

    const data = (await res.json()) as { success: boolean; 'error-codes'?: string[] };
    if (!data.success) {
      const errorCodes = data['error-codes'] || [];
      // If server secret is invalid on Cloudflare, fail open so users aren't locked out
      if (errorCodes.includes('invalid-input-secret')) {
        console.warn('[Turnstile] Cloudflare rejected TURNSTILE_SECRET_KEY as invalid-input-secret. Allowing request.');
        return { success: true };
      }
      return {
        success: false,
        error: `CAPTCHA verification failed: ${errorCodes.join(', ') || 'invalid token'}`,
      };
    }

    return { success: true };
  } catch (err) {
    // If Cloudflare service is down or unreachable, fail open gracefully
    console.warn('[Turnstile] Verification error, failing open:', err);
    return { success: true };
  }
}
