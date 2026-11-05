# PAYMENTS_BOUNDARY.md

**Rule: Antigravity / Gemini never builds, edits, or configures payments. Claude (via Gp) builds that module separately.**
Antigravity only *reads* pass status through a frozen contract and builds *UI* against it.

## 1. Protected paths (never edit, create, delete, or rename)
```
src/server/payments/**
src/app/api/payments/**
src/app/api/webhooks/**
src/app/api/pass/**
src/contracts/payments.ts
supabase/migrations/*payments*
.env* (payment keys)
```

## 2. Forbidden actions
- Importing or installing any payment SDK or library (Paystack, Flutterwave, Stripe, Monnify, Remita, etc.)
- Creating tables `payments`, `passes`, `webhook_events`, or any table holding payment data
- Writing pass start/expiry anywhere; computing or "activating" a pass
- Building checkout, callbacks, webhooks, refunds, receipts logic, or retries
- Handling card, bank or account data; logging payment payloads
- Adding payment keys to env files or docs

## 3. Allowed (read-only + UI)
- Call `getPayments().getPassStatus(userId)` from `src/server/payments` **only via import** to decide access in `src/server/sessions/gate.ts`
- Build UI in `src/components/pass/**`: PassStatusPill, PassPaywallSheet, MyPassScreen. They call `GET /api/pass/status`, `POST /api/pass/checkout`, `GET /api/pass/receipts` exactly as in the contract
- Use `PAYMENTS_MODE=mock` in `.env.local` for development

## 4. Frozen contract (`src/contracts/payments.ts`) — placed by Gp, not Antigravity
```ts
export type PassStatus = {
  active: boolean;
  expiresAt: string | null;      // ISO 8601
  secondsRemaining: number;
};
export type Receipt = {
  reference: string;
  amountNgn: number;             // display only
  paidAt: string;
  passStart: string;
  passEnd: string;
  status: 'paid';
};
export type CheckoutResult = { checkoutUrl: string; reference: string };

export interface PaymentsFacade {
  getPassStatus(userId: string): Promise<PassStatus>;
  createCheckout(userId: string): Promise<CheckoutResult>;
  listReceipts(userId: string): Promise<Receipt[]>;
}
```

## 5. Payment shell (placed by Gp/Claude before Milestone 1; Antigravity never edits)
`src/server/payments/index.ts`
```ts
import type { PaymentsFacade } from '@/contracts/payments';
import { mockPayments } from './mock';

export function getPayments(): PaymentsFacade {
  if (process.env.PAYMENTS_MODE === 'mock') return mockPayments;
  throw new Error('Real payments module not installed');
}
```
`src/server/payments/mock.ts` — in-memory, dev only: refuses to run when `NODE_ENV === 'production'`; exposes a fake pass that can be toggled via `POST /api/pass/checkout` returning a local `/dev/mock-checkout` URL.
Route shells `src/app/api/pass/{status,checkout,receipts}/route.ts` are thin handlers: auth user, call `getPayments()`, return JSON.

## 6. Enforcement (do not rely on instructions alone)
1. `.github/CODEOWNERS`: protected paths owned by Gp only.
2. `scripts/guard-protected.sh` as a pre-commit and CI step:
```bash
#!/usr/bin/env bash
PROTECTED='^(src/server/payments/|src/app/api/payments/|src/app/api/webhooks/|src/app/api/pass/|src/contracts/payments\.ts|supabase/migrations/.*payments)'
if git diff --cached --name-only | grep -E "$PROTECTED" >/dev/null && [ "$ALLOW_PAYMENTS_EDIT" != "1" ]; then
  echo "BLOCKED: protected payments path changed."; exit 1
fi
```
3. CI fails if `package.json` contains any of: `paystack`, `flutterwave`, `stripe`, `monnify`, `remita`, `interswitch`.
4. If Antigravity offers per-path permissions or approval prompts, require approval for the protected paths.

## 7. Handoff
When a task needs something payment-related, Antigravity writes it in `HANDOFF_PAYMENTS.md` (what it needs, which contract field, which screen), then moves on. Gp takes it to Claude.

## 8. What the Claude payments module will deliver later
Gateway integration, signed webhook verification, idempotent callbacks (no double charge), `payments`/`passes`/`webhook_events` tables, 24-hour pass from confirmed payment time, receipts, failed-payment handling. It will implement `PaymentsFacade` and replace the mock when `PAYMENTS_MODE` is unset.
