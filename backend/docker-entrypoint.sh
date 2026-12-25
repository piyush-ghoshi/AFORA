#!/bin/sh
# docker-entrypoint.sh
# Handles Firebase credentials injection from environment variable at runtime.
# This avoids committing the firebase-service-account.json to the Docker image.

set -e

ACTIVE_PROFILE="${SPRING_PROFILES_ACTIVE:-prod}"

# If FIREBASE_SERVICE_ACCOUNT_JSON env var is set (base64-encoded JSON),
# decode it and write it to the expected location.
if [ -n "$FIREBASE_SERVICE_ACCOUNT_JSON" ]; then
    echo "[entrypoint] Writing Firebase service account from environment..."
    echo "$FIREBASE_SERVICE_ACCOUNT_JSON" | base64 -d > /tmp/firebase-service-account.json
    export FIREBASE_SA_PATH="file:/tmp/firebase-service-account.json"
elif [ "$ACTIVE_PROFILE" = "prod" ]; then
    echo "[entrypoint] ERROR: FIREBASE_SERVICE_ACCOUNT_JSON must be set when SPRING_PROFILES_ACTIVE=prod." >&2
    exit 1
else
    # Fallback allowed only for non-production local Docker runs
    echo "[entrypoint] FIREBASE_SERVICE_ACCOUNT_JSON not set — using classpath file for profile '$ACTIVE_PROFILE'."
    export FIREBASE_SA_PATH="classpath:firebase-service-account.json"
fi

exec java \
  -Dspring.profiles.active=${ACTIVE_PROFILE} \
  -Dfirebase.service-account-key=${FIREBASE_SA_PATH} \
  -Dserver.port=${PORT:-8080} \
  -jar /app/app.jar
