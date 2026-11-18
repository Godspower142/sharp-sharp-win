import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { normaliseEmail, validateDisplayName, generateDefaultDisplayName } from '../normalise';
import { isDisposableEmail, DISPOSABLE_EMAIL_DOMAINS } from '../disposable-domains';
import { hashIdentifier } from '../hash';
import { checkRateLimit, resetMemoryRateLimits, clearRateLimit } from '../rate-limiter';
import { EmailAuthMethod, GENERIC_REQUEST_CODE_MESSAGE } from '../email-auth';
import type { AuthMethod } from '../types';

describe('Auth & Accounts Step 1 Suite', () => {
  beforeEach(() => {
    resetMemoryRateLimits();
    vi.restoreAllMocks();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 1. Email Normalisation
  // ───────────────────────────────────────────────────────────────────────────
  describe('Email Normalisation', () => {
    it('trims leading and trailing whitespace', () => {
      expect(normaliseEmail('  player@example.com  ')).toBe('player@example.com');
      expect(normaliseEmail('\t\nuser@test.ng\n')).toBe('user@test.ng');
    });

    it('converts email to lowercase', () => {
      expect(normaliseEmail('PLAYER@EXAMPLE.COM')).toBe('player@example.com');
      expect(normaliseEmail('John.Doe@SharpSharpWins.NG')).toBe('john.doe@sharpsharpwins.ng');
    });

    it('handles mixed case with whitespace', () => {
      expect(normaliseEmail('   SuperUser_99@Gmail.Com  ')).toBe('superuser_99@gmail.com');
    });

    it('returns empty string for null, undefined, or empty input', () => {
      expect(normaliseEmail('')).toBe('');
      expect(normaliseEmail(null as unknown as string)).toBe('');
      expect(normaliseEmail(undefined as unknown as string)).toBe('');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Disposable Email Domain Blocking
  // ───────────────────────────────────────────────────────────────────────────
  describe('Disposable Domain Blocking', () => {
    it('detects known disposable domains', () => {
      expect(isDisposableEmail('attacker@mailinator.com')).toBe(true);
      expect(isDisposableEmail('test@tempmail.com')).toBe(true);
      expect(isDisposableEmail('bot@10minutemail.com')).toBe(true);
      expect(isDisposableEmail('spam@yopmail.com')).toBe(true);
      expect(isDisposableEmail('throwaway@guerrillamail.com')).toBe(true);
    });

    it('allows legitimate email domains', () => {
      expect(isDisposableEmail('player@gmail.com')).toBe(false);
      expect(isDisposableEmail('user@yahoo.com')).toBe(false);
      expect(isDisposableEmail('gamer@outlook.com')).toBe(false);
      expect(isDisposableEmail('admin@sharpsharpwins.ng')).toBe(false);
    });

    it('handles case-insensitivity in disposable email check', () => {
      expect(isDisposableEmail('USER@MAILINATOR.COM')).toBe(true);
      expect(isDisposableEmail('SPAM@TempMail.com')).toBe(true);
    });

    it('returns false for invalid email strings without @', () => {
      expect(isDisposableEmail('invalidstring')).toBe(false);
      expect(isDisposableEmail('')).toBe(false);
    });

    it('provides an extensible list of disposable domains', () => {
      expect(DISPOSABLE_EMAIL_DOMAINS.size).toBeGreaterThanOrEqual(15);
      expect(DISPOSABLE_EMAIL_DOMAINS.has('mailinator.com')).toBe(true);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Hashing & Salt
  // ───────────────────────────────────────────────────────────────────────────
  describe('Identifier Hashing (SHA-256 with Salt)', () => {
    it('produces 64-character hex SHA-256 hash', () => {
      const hash = hashIdentifier('player@example.com');
      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it('is deterministic for identical input', () => {
      const h1 = hashIdentifier('user@domain.com');
      const h2 = hashIdentifier('  USER@domain.com  ');
      expect(h1).toBe(h2);
    });

    it('produces different hash when salt changes', () => {
      const originalSalt = process.env.AUTH_HASH_SALT;
      try {
        process.env.AUTH_HASH_SALT = 'salt_alpha';
        const h1 = hashIdentifier('test@example.com');

        process.env.AUTH_HASH_SALT = 'salt_beta';
        const h2 = hashIdentifier('test@example.com');

        expect(h1).not.toBe(h2);
      } finally {
        process.env.AUTH_HASH_SALT = originalSalt;
      }
    });

    it('appends prefix when provided', () => {
      const hash = hashIdentifier('127.0.0.1', 'ip_req');
      expect(hash.startsWith('ip_req_')).toBe(true);
      expect(hash.substring(7)).toMatch(/^[a-f0-9]{64}$/);
    });

    it('never contains the raw input in the output', () => {
      const raw = 'my-secret-email@example.com';
      const hash = hashIdentifier(raw);
      expect(hash.includes(raw)).toBe(false);
      expect(hash.includes('secret')).toBe(false);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Rate Limiting (Limits, Window Reset, Lock & Exponential Back-Off)
  // ───────────────────────────────────────────────────────────────────────────
  describe('Rate Limiter', () => {
    it('allows requests up to max within window', async () => {
      const key = 'test_key_1';
      const max = 3;
      const windowSec = 10;

      const r1 = await checkRateLimit(key, max, windowSec);
      expect(r1.allowed).toBe(true);
      expect(r1.remaining).toBe(2);

      const r2 = await checkRateLimit(key, max, windowSec);
      expect(r2.allowed).toBe(true);
      expect(r2.remaining).toBe(1);

      const r3 = await checkRateLimit(key, max, windowSec);
      expect(r3.allowed).toBe(true);
      expect(r3.remaining).toBe(0);

      // 4th request exceeds max
      const r4 = await checkRateLimit(key, max, windowSec);
      expect(r4.allowed).toBe(false);
      expect(r4.remaining).toBe(0);
      expect(r4.retryAfterSeconds).toBeGreaterThan(0);
    });

    it('resets window after window_seconds elapse', async () => {
      const key = 'test_key_window';
      const max = 2;
      const windowSec = 1; // 1 second

      await checkRateLimit(key, max, windowSec);
      await checkRateLimit(key, max, windowSec);

      const blocked = await checkRateLimit(key, max, windowSec);
      expect(blocked.allowed).toBe(false);

      // Advance time by 1100ms
      const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 1100);

      const afterReset = await checkRateLimit(key, max, windowSec);
      expect(afterReset.allowed).toBe(true);
      expect(afterReset.remaining).toBe(1);

      nowSpy.mockRestore();
    });

    it('applies lock with exponential back-off when lockSeconds > 0', async () => {
      const key = 'wrong_code_test';
      const max = 5;
      const windowSec = 3600; // 1 hour window
      const baseLockSec = 900; // 15 minutes base lock

      // Exhaust 5 attempts
      for (let i = 0; i < 5; i++) {
        const res = await checkRateLimit(key, max, windowSec, baseLockSec);
        expect(res.allowed).toBe(true);
      }

      // 6th attempt triggers initial lock of 900 seconds (baseLockSec * 2^0)
      const lock1 = await checkRateLimit(key, max, windowSec, baseLockSec);
      expect(lock1.allowed).toBe(false);
      expect(lock1.locked).toBe(true);
      expect(lock1.retryAfterSeconds).toBe(900);

      // While locked, check again
      const stillLocked = await checkRateLimit(key, max, windowSec, baseLockSec);
      expect(stillLocked.allowed).toBe(false);
      expect(stillLocked.locked).toBe(true);

      // Fast forward past lock 1 (901 seconds later, still within 3600s window)
      const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 901 * 1000);

      // Trigger second lock: lock time doubles (900 * 2^1 = 1800s)
      const lock2 = await checkRateLimit(key, max, windowSec, baseLockSec);
      expect(lock2.allowed).toBe(false);
      expect(lock2.locked).toBe(true);
      expect(lock2.retryAfterSeconds).toBe(1800);

      nowSpy.mockRestore();
    });

    it('clears rate limit key upon successful operation', async () => {
      const key = 'clearable_key';
      await checkRateLimit(key, 2, 60);
      await checkRateLimit(key, 2, 60);

      const blocked = await checkRateLimit(key, 2, 60);
      expect(blocked.allowed).toBe(false);

      await clearRateLimit(key);

      const fresh = await checkRateLimit(key, 2, 60);
      expect(fresh.allowed).toBe(true);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Generic Response Behavior
  // ───────────────────────────────────────────────────────────────────────────
  describe('Generic Response Behavior', () => {
    it('returns generic message for request code', async () => {
      const auth = new EmailAuthMethod();
      const res = await auth.requestCode('newuser@example.com', {
        ip: '127.0.0.1',
        captchaToken: 'mock-turnstile-token',
      });

      expect(res.success).toBe(true);
      expect(res.message).toBe(GENERIC_REQUEST_CODE_MESSAGE);
    });

    it('returns same generic message even if email is disposable domain', async () => {
      const auth = new EmailAuthMethod();
      const res = await auth.requestCode('bot@mailinator.com', {
        ip: '127.0.0.1',
        captchaToken: 'mock-turnstile-token',
      });

      expect(res.success).toBe(true);
      expect(res.message).toBe(GENERIC_REQUEST_CODE_MESSAGE);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Display Name Validation & Default Generation
  // ───────────────────────────────────────────────────────────────────────────
  describe('Display Name Validation', () => {
    it('accepts valid display names between 3 and 20 characters', () => {
      expect(validateDisplayName('Ade').valid).toBe(true);
      expect(validateDisplayName('Player_1042').valid).toBe(true);
      expect(validateDisplayName('Speed-Runner 99').valid).toBe(true);
      expect(validateDisplayName('ValidName1234567890').valid).toBe(true); // 19 chars
    });

    it('rejects names shorter than 3 characters', () => {
      const res = validateDisplayName('AB');
      expect(res.valid).toBe(false);
      expect(res.error).toContain('at least 3 characters');
    });

    it('rejects names longer than 20 characters', () => {
      const res = validateDisplayName('ThisNameIsWayTooLongForDisplay');
      expect(res.valid).toBe(false);
      expect(res.error).toContain('cannot exceed 20 characters');
    });

    it('rejects forbidden characters (symbols, HTML, emojis)', () => {
      expect(validateDisplayName('Hacker<script>').valid).toBe(false);
      expect(validateDisplayName('Player#1').valid).toBe(false);
      expect(validateDisplayName('Cool$Money').valid).toBe(false);
      expect(validateDisplayName('Winner!').valid).toBe(false);
    });

    it('generates default display name matching "Player" plus 4 digits', () => {
      const name = generateDefaultDisplayName();
      expect(name).toMatch(/^Player\d{4}$/);
      expect(validateDisplayName(name).valid).toBe(true);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 7. AuthMethod Interface Compliance
  // ───────────────────────────────────────────────────────────────────────────
  describe('AuthMethod Interface Compliance', () => {
    it('implements AuthMethod interface with type "email"', () => {
      const auth: AuthMethod = new EmailAuthMethod();
      expect(auth.type).toBe('email');
      expect(typeof auth.requestCode).toBe('function');
      expect(typeof auth.verifyCode).toBe('function');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 8. Service Role & Server-Only Safety Check
  // ───────────────────────────────────────────────────────────────────────────
  describe('Server-Only Isolation Safety Check', () => {
    it('ensures no client components import admin client or server-only', () => {
      const srcDir = path.resolve(process.cwd(), 'src');

      function getAllFiles(dir: string, fileList: string[] = []): string[] {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const filePath = path.join(dir, file);
          const stat = fs.statSync(filePath);
          if (stat.isDirectory()) {
            getAllFiles(filePath, fileList);
          } else if (
            (file.endsWith('.tsx') || file.endsWith('.ts')) &&
            !file.endsWith('.test.ts') &&
            !file.endsWith('.test.tsx')
          ) {
            fileList.push(filePath);
          }
        }
        return fileList;
      }

      const allFiles = getAllFiles(srcDir);
      const violations: string[] = [];

      for (const file of allFiles) {
        const content = fs.readFileSync(file, 'utf8');
        const isClientComponent = content.includes("'use client'") || content.includes('"use client"');

        if (isClientComponent) {
          if (
            content.includes('@/lib/supabase/admin') ||
            content.includes('/lib/supabase/admin') ||
            content.includes('createAdminClient') ||
            content.includes('SUPABASE_SERVICE_ROLE_KEY') ||
            content.includes("import 'server-only'")
          ) {
            violations.push(file);
          }
        }
      }

      expect(violations).toEqual([]);
    });
  });
});
