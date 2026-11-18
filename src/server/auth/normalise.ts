export const DISPLAY_NAME_REGEX = /^[a-zA-Z0-9 _-]+$/;
export const MIN_DISPLAY_NAME_LENGTH = 3;
export const MAX_DISPLAY_NAME_LENGTH = 20;

/**
 * Normalises an email address by trimming whitespace and lowercasing.
 */
export function normaliseEmail(rawEmail: string): string {
  if (!rawEmail || typeof rawEmail !== 'string') return '';
  return rawEmail.trim().toLowerCase();
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates display name:
 * - 3 to 20 characters
 * - Only letters, numbers, spaces, underscore, and hyphen
 */
export function validateDisplayName(name: string): ValidationResult {
  if (typeof name !== 'string') {
    return { valid: false, error: 'Display name must be a string' };
  }
  const trimmed = name.trim();
  if (trimmed.length < MIN_DISPLAY_NAME_LENGTH) {
    return {
      valid: false,
      error: `Display name must be at least ${MIN_DISPLAY_NAME_LENGTH} characters`,
    };
  }
  if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
    return {
      valid: false,
      error: `Display name cannot exceed ${MAX_DISPLAY_NAME_LENGTH} characters`,
    };
  }
  if (!DISPLAY_NAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: 'Display name can only contain letters, numbers, spaces, underscores, and hyphens',
    };
  }
  return { valid: true };
}

/**
 * Generates default player display name: "Player" + 4 digits (e.g. "Player4821").
 */
export function generateDefaultDisplayName(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Player${digits}`;
}
