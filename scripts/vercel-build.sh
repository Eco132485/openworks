#!/usr/bin/env bash
set -euo pipefail

if [[ "${VERCEL_ENV:-}" == "production" ]]; then
  case "${CONVEX_DEPLOY_KEY:-}" in
    prod:*) ;;
    *)
      echo "Production deploy blocked: CONVEX_DEPLOY_KEY must be a Convex prod: deploy key."
      exit 1
      ;;
  esac

  case "${VITE_CLERK_PUBLISHABLE_KEY:-}" in
    pk_live_*) ;;
    *)
      echo "Production deploy blocked: add the Clerk production publishable key (pk_live_*) to Vercel Production."
      exit 1
      ;;
  esac

  : "${TINYFISH_API_KEY:?Production deploy blocked: TINYFISH_API_KEY is required.}"
  : "${CLERK_ISSUER_URL:?Production deploy blocked: set CLERK_ISSUER_URL to the Clerk production JWT issuer.}"
  : "${OPENWORKS_OWNER_EMAIL:?Production deploy blocked: set OPENWORKS_OWNER_EMAIL to the owner email used by Clerk.}"

  npx convex env set TINYFISH_API_KEY "$TINYFISH_API_KEY"
  npx convex env set CLERK_ISSUER_URL "$CLERK_ISSUER_URL"
  npx convex env set OPENWORKS_OWNER_EMAIL "$OPENWORKS_OWNER_EMAIL"
  npx convex deploy --cmd-url-env-var-name VITE_CONVEX_URL --cmd 'pnpm build:app'
else
  pnpm build:app
fi
