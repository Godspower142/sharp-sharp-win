#!/usr/bin/env bash
set -e

FORBIDDEN_PACKAGES='(paystack|flutterwave|stripe|monnify|remita|interswitch)'

if grep -iE "$FORBIDDEN_PACKAGES" package.json >/dev/null 2>&1; then
  echo "BLOCKED: Forbidden payment package detected in package.json!"
  exit 1
fi

echo "Payments dependency check passed: no forbidden payment libraries found."

