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

  // Development / test bypass
  if (
    process.env.NODE_ENV !== 'production' &&
    (!secret ||
      secret === 'dummy-secret-key' ||
      secret === 'your-turnstile-secret-key' ||
      secret === 'mock-turnstile-secret' ||
      token === 'mock-turnstile-token')
  ) {
    return { success: true };
  }

  if (!token) {
    return { success: false, error: 'CAPTCHA verification token is missing' };
  }

  if (!secret) {
    return { success: false, error: 'Turnstile secret key not configured on server' };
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
      return {
        success: false,
        error: `CAPTCHA verification failed: ${(data['error-codes'] || []).join(', ') || 'invalid token'}`,
      };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to contact CAPTCHA verification service',
    };
  }
}
