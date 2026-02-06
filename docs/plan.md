## Status

- [x] 1. High Harden auth flow (`app/auth/actions.ts`, `app/auth/callback/route.ts`) for redirect safety, invalid input paths, and clearer failure handling.
- [x] 2. High Lock protected-route behavior (`lib/supabase/middleware.ts`, `proxy.ts`) to avoid session edge-case leaks.
- [x] 3. High Add automated auth coverage (register/login/logout/OAuth callback/protected-route redirect) with integration tests.
- [x] 4. High Add abuse controls for auth endpoints (rate limiting, repeated-failure handling).
- [ ] 5. Medium Add strict env/config validation on startup (`lib/supabase/env.ts`, `.env.example`) so misconfig fails fast.
- [ ] 6. Medium Improve auth UX states (loading/disabled/error/success consistency) in `components/auth/auth-shell.tsx`.
- [ ] 7. Medium Run accessibility pass on auth + landing (focus order, labels, contrast, keyboard navigation).
- [ ] 8. Medium Optimize landing performance (image/font strategy, heavy visual effects audit) in `components/marketing/landing-page.tsx`.
- [ ] 9. Low Add observability for auth failures and callback issues (structured server logs + error capture).
- [ ] 10. Low Finalize release readiness (README runbook, CI checks: lint/build/test, deploy checklist).

## Completed Work Notes

- Auth hardening completed:
  - Callback `next` sanitization + open-redirect prevention.
  - Clearer auth failure messaging and stricter server-side input validation.
  - Callback handling for OAuth error/missing-code paths.
- Middleware/session hardening completed:
  - Strict protected-path matching.
  - Auth redirect `next` preservation for protected routes.
  - Signed-in users redirected away from `/auth` to safe targets.
  - Safer middleware matcher exclusions in `proxy.ts`.
- Auth abuse controls completed:
  - In-memory per-client request throttling.
  - Repeated-failure lockout/backoff for email auth.
  - Callback endpoint attempt throttling.
- Test coverage completed:
  - New auth-focused tests under `tests/`.
  - Current verification evidence: `test`, `lint`, `typecheck` pass; `build` passes when run outside sandbox restrictions.
