import 'server-only';
import crypto from 'node:crypto';

/**
 * Returns salted SHA-256 hash of an identifier (email, IP, device, etc.).
 * Salt must be set via AUTH_HASH_SALT in production.
 * In development, a fallback salt is used if unspecified.
 */
export function hashIdentifier(value: string, prefix = ''): string {
  const salt = process.env.AUTH_HASH_SALT || 'ssw_default_dev_salt_do_not_use_in_prod';
  const cleanVal = value.trim().toLowerCase();
  const hash = crypto
    .createHash('sha256')
    .update(`${salt}:${prefix}:${cleanVal}`)
    .digest('hex');
  return prefix ? `${prefix}_${hash}` : hash;
}
