import 'server-only';

let hasWarned = false;

/**
 * Checks for missing or placeholder authentication and protection environment variables.
 * Emits dev-time startup warnings to alert developers of dashboard settings or keys needed.
 */
export function checkDevAuthEnv(): void {
  if (hasWarned || process.env.NODE_ENV === 'production') return;
  hasWarned = true;

  const warnings: string[] = [];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl || supabaseUrl.includes('placeholder') || supabaseUrl.includes('your-project')) {
    warnings.push('NEXT_PUBLIC_SUPABASE_URL is unconfigured or set to placeholder.');
  }

  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!anonKey || anonKey.includes('placeholder') || anonKey.includes('your-anon-key')) {
    warnings.push('NEXT_PUBLIC_SUPABASE_ANON_KEY is unconfigured or placeholder.');
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey.includes('placeholder') || serviceKey.includes('your-service-role-key')) {
    warnings.push('SUPABASE_SERVICE_ROLE_KEY is unconfigured or placeholder.');
  }

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!turnstileSiteKey || turnstileSiteKey === 'dummy-site-key') {
    warnings.push('NEXT_PUBLIC_TURNSTILE_SITE_KEY is not configured (Turnstile will run in demo/bypass mode).');
  }

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (!turnstileSecret || turnstileSecret === 'dummy-secret-key') {
    warnings.push('TURNSTILE_SECRET_KEY is not configured.');
  }

  const hashSalt = process.env.AUTH_HASH_SALT;
  if (!hashSalt || hashSalt === 'placeholder-salt') {
    warnings.push('AUTH_HASH_SALT is unset or placeholder. Set a strong secret in production.');
  }

  if (warnings.length > 0) {
    console.warn('\n[DEV AUTH WARNING] Supabase / Security configuration notices:');
    warnings.forEach((w) => console.warn(`  ⚠  ${w}`));
    console.warn(
      '  → See docs/AUTH_SETUP.md for full dashboard setup: CAPTCHA, Rate limits, Custom SMTP, 6-digit OTP, etc.\n'
    );
  }
}
