#!/bin/bash
# ============================================================
# Generate RSA key pair for JWT signing
# Run this ONCE locally, then add the content to your cloud
# platform's environment variables.
# ============================================================
set -e

echo "Generating RSA 2048-bit key pair..."
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem

echo ""
echo "✅ Keys generated: private.pem and public.pem"
echo ""
echo "Copy the content below into your platform's env vars:"
echo ""
echo "=== JWT_PRIVATE_KEY_CONTENT ==="
cat private.pem
echo ""
echo "=== JWT_PUBLIC_KEY_CONTENT ==="
cat public.pem
echo ""
echo "⚠️  Keep private.pem SECRET. Do not commit either file."
