# VouchPlay Web

VouchPlay is a Next.js 16 App Router app for MLBB Malaysia tournaments, player discovery, and organizer tooling.

## Stack

- Next.js 16 (App Router, TypeScript)
- React 19
- Tailwind CSS 4
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`)

## Core Routes

- `/` marketing landing page
- `/auth` login/register with email + OAuth
- `/auth/callback` OAuth + email-verification callback
- `/dashboard` protected route (session required)

## Local Setup

1. Install dependencies.

```bash
npm install
```

2. Create local env file.

```bash
cp .env.example .env.local
```

3. Fill all required values in `.env.local`:
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; required for shared abuse controls and analytics ingestion in production)

4. Start development server.

```bash
npm run dev
```

## Environment Validation (Fail-Fast)

Runtime env is strictly validated in `lib/supabase/env.ts`:

- URLs must be valid absolute `http/https` origins.
- Supabase URL must end with `.supabase.co`.
- Placeholder/missing anon keys are rejected.

The app intentionally fails early when env is invalid to prevent partial startup with broken auth.

`SUPABASE_SERVICE_ROLE_KEY` is intentionally not validated as mandatory at startup to keep local development simple.
When this key is missing, abuse controls fall back to in-memory behavior.

## Auth Runbook

1. Verify env is correct (see `.env.example`).
2. Confirm Supabase Auth providers are enabled (Email, Google, Discord).
3. Validate callback URL in provider settings:
- `${NEXT_PUBLIC_SITE_URL}/auth/callback`
4. Run test suite before release:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Observability Notes

Structured auth logs are emitted for:

- email auth failures and lockouts
- OAuth start failures
- callback rate-limit/missing-code/exchange failures

Log utilities live in `lib/observability/auth-logger.ts` and redact client identifiers.

## CI Checks

GitHub Actions workflow: `.github/workflows/ci.yml`

Checks on `push` + `pull_request` to `main`:

- lint
- test
- typecheck
- build

## Deploy Checklist

1. Env vars set in deployment target.
2. Supabase auth provider callback URLs match production URL.
3. `npm run lint`, `npm run test`, `npm run build` pass.
4. Review auth logs after first production deployment for callback/auth anomalies.
