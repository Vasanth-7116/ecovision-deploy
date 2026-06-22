#!/bin/bash
set -e

# Write RSA keys from environment variables to files (avoids baking secrets into image)
if [ -n "$JWT_PRIVATE_KEY_CONTENT" ]; then
  echo "$JWT_PRIVATE_KEY_CONTENT" > /app/keys/private.pem
  export JWT_PRIVATE_KEY_PATH=file:/app/keys/private.pem
fi

if [ -n "$JWT_PUBLIC_KEY_CONTENT" ]; then
  echo "$JWT_PUBLIC_KEY_CONTENT" > /app/keys/public.pem
  export JWT_PUBLIC_KEY_PATH=file:/app/keys/public.pem
fi

exec dumb-init -- sh -c "java $JAVA_OPTS -jar /app/app.jar"
