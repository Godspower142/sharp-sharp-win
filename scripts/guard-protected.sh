#!/usr/bin/env bash
set -e

PROTECTED='^(src/server/payments/|src/app/api/payments/|src/app/api/webhooks/|src/app/api/pass/|src/contracts/payments\.ts|supabase/migrations/.*payments)'

CHANGED_FILES=$(git diff --name-only HEAD 2>/dev/null || git status --porcelain | awk '{print $2}')

if echo "$CHANGED_FILES" | grep -E "$PROTECTED" >/dev/null && [ "$ALLOW_PAYMENTS_EDIT" != "1" ]; then
  echo "BLOCKED: protected payments path changed."
  exit 1
fi

echo "Guard check passed: no protected payment paths modified."

