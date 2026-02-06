# VouchPlay Production Readiness Plan

Last updated: 2026-02-06

## 1) Completed Foundation (Do Not Re-open Unless Regression)

- [x] Harden auth flow (`app/auth/actions.ts`, `app/auth/callback/route.ts`) for redirect safety, input validation, and clearer failures.
- [x] Lock protected-route behavior (`lib/supabase/middleware.ts`, `proxy.ts`) for session edge cases.
- [x] Add auth-focused automated tests (email auth, OAuth callback, protected redirects, abuse controls, env validation).
- [x] Add auth abuse controls (rate limiting + repeated-failure lockout/backoff).
- [x] Add strict runtime env validation (`lib/supabase/env.ts`, `.env.example`) with fail-fast behavior.
- [x] Improve auth UX/a11y states (loading, disabled, error, success, labels, focus behavior).
- [x] Improve landing performance fundamentals (lazy-loading, tuned image quality, reduced-motion handling).
- [x] Add structured auth observability logs (`lib/observability/auth-logger.ts`).
- [x] Add CI quality gates (`test`, `lint`, `typecheck`, `build`) in `.github/workflows/ci.yml`.

## 2) Current Gaps Blocking Professional Production Launch

### Product gaps

- [ ] No tournament domain backend yet (CRUD, lifecycle, registration, bracket/match progression).
- [-] Baseline player/team and organizer workflows exist (team create, tournament create/publish, registration) but are still MVP-level and not fully tested end-to-end.
- [-] Dashboard now includes an operations console, but not yet a complete role-specific workspace.
- [-] V1 domain model + RLS are applied in Supabase; authorization behavior tests are passing and baseline API integration is live, but route-level integration tests are still pending.

### Business gaps

- [ ] No monetization model implemented (plans, billing, invoicing, payout/commission logic).
- [-] Baseline conversion instrumentation exists (landing CTA, auth success, tournament registration), but analytics quality checks and decision dashboards are still missing.
- [ ] No clear packaging for organizer tiers (free/pro/enterprise) in-product.

### Trust, legal, and compliance gaps

- [-] Legal placeholder surfaces are live; legal review and policy-enforcement mapping still pending.
- [ ] No moderation/dispute workflow for tournaments, results, abuse reports.
- [ ] No auditable admin workflow for penalties, bans, and organizer compliance actions.

### Operations gaps

- [-] Shared durable auth abuse controls are implemented (Supabase-backed with in-memory fallback), but production migration/env rollout verification is pending.
- [ ] No centralized error monitoring, alerting, SLOs, or incident runbooks beyond auth logging.
- [ ] No deploy environment matrix (staging/prod), release checklist automation, or rollback playbook.

## 3) Execution Plan (Broaden + Deepen)

Status legend: `[ ]` Not started, `[-]` In progress, `[x]` Complete

- [-] 1. Domain data model + Supabase RLS
  - Scope: tables for users/profiles, teams, tournaments, registrations, matches, brackets, standings, scout-notes.
  - Verify: migrations applied cleanly, RLS policies enforced, unauthorized cross-tenant reads/writes blocked by tests.

- [-] 2. Organizer operations MVP
  - Scope: organizer can create/edit/publish tournament, define rules, set registration caps, close registration.
  - Verify: one full organizer flow from draft to published tournament works in UI + API tests.

- [-] 3. Player/team competition flow MVP
  - Scope: player profile, team creation/join, tournament registration, check-in, result submission.
  - Verify: player can complete end-to-end flow with proper permission checks.

- [ ] 4. Match + bracket engine baseline
  - Scope: single elimination first, then optional double elimination; deterministic progression and audit trail.
  - Verify: bracket state transitions validated by unit tests and replayable from event history.

- [ ] 5. Scouting workspace MVP
  - Scope: searchable player directory, filters (role, rank, recent performance), shortlist and notes.
  - Verify: scout persona can discover and save candidates in a protected dashboard view.

- [ ] 6. Monetization + pricing implementation
  - Scope: paid organizer tiers, usage limits, billing integration, payment webhook handling, invoice visibility.
  - Verify: successful paid upgrade, failed payment handling, downgrade/cancel behavior covered by tests.

- [ ] 7. Analytics + business intelligence foundation
  - Scope: event taxonomy, funnel tracking, activation metrics, organizer retention and revenue dashboards.
  - Verify: analytics events validated in staging and match documented tracking plan.

- [ ] 8. Legal/compliance and trust-safety package
  - Scope: Terms, Privacy, rules, report-abuse flow, moderation tooling, sanctions audit log.
  - Verify: legal pages published, report flow operational, moderation actions immutable in audit records.

- [ ] 9. Production operations hardening
  - Scope: shared rate limit store (Redis/Upstash), error monitoring, uptime checks, alert routing, backups.
  - Verify: on-call smoke test passes; alerts trigger and recovery runbook validated.

- [ ] 10. Launch readiness and commercialization gate
  - Scope: staging sign-off, production checklist, support SLA, pricing page, onboarding docs, sales kit.
  - Verify: all launch gates in Section 4 pass with evidence links.

## 4) Launch Gates (Definition of "Professionally Finished Product")

All gates must be true before public commercial launch:

- [ ] Product gate: organizer, player, and scout each have a complete usable workflow in production.
- [ ] Security gate: auth + authorization + RLS + abuse controls validated by automated tests.
- [ ] Reliability gate: error monitoring, alerting, backup/restore, rollback procedure proven.
- [ ] Business gate: paid plan purchase-to-renewal flow works and revenue events are tracked.
- [ ] Legal gate: Terms/Privacy/rules are published and mapped to product behavior.
- [ ] Support gate: incident response and user support runbooks are operational.

## 5) Next Immediate Sprint (First 2 Weeks)

- [x] Finalize v1 schema and RLS policy plan; create migrations.
- [x] Implement authorization behavior tests for cross-tenant RLS and domain access control.
- [x] Replace in-memory auth limiter with shared store-backed limiter.
- [-] Implement organizer tournament create + publish flow.
- [-] Implement player registration flow for a published tournament.
- [x] Add initial funnel instrumentation (landing CTA, auth success, first tournament registration).
- [x] Publish legal placeholders (Terms + Privacy) and link from footer.

## 6) Working Agreement for This Plan

- Completed foundation items stay complete unless regression is found.
- New work must include verification evidence (tests, logs, screenshots, or staging links).
- No feature is marked complete without both technical and business acceptance criteria.
- Before starting any new implementation task, update this file with:
  - what was completed,
  - current status changes (`[ ]` / `[-]` / `[x]`),
  - and the immediate next execution step.

## 7) Latest Execution Notes

- 2026-02-06:
  - Added initial v1 schema + RLS migration draft at `supabase/migrations/20260206_001_v1_domain_schema_rls.sql`.
  - Added post-migration smoke-check SQL at `docs/migrations/v1_schema_validation.sql`.
  - Initial apply attempt of `v1_domain_schema_rls` failed due existing legacy tables (`profiles`, `tournaments`) already present in Supabase.
  - Added reconciliation migration `supabase/migrations/20260206_002_v1_domain_schema_rls_reconcile.sql`.
  - Added follow-up trigger migration `supabase/migrations/20260206_003_v1_domain_updated_at_triggers.sql`.
  - Applied migrations in Supabase: `v1_domain_schema_rls_reconcile` and `v1_domain_updated_at_triggers`.
  - Validation passed for domain table existence, RLS enabled, policy presence, auth trigger wiring, helper functions, and `updated_at` trigger coverage.
  - Added authorization behavior validation script `docs/migrations/rls_authorization_behavior_validation.sql`.
  - Executed RLS behavior validation in Supabase with rollback-scoped test users/data:
    - owner can create team,
    - cross-tenant team update/delete blocked,
    - organizer can create tournament,
    - cross-tenant tournament update blocked,
    - scout can create scout list,
    - non-owner scout list read blocked.
  - Status remains `[-]` for full domain readiness until API integration and route-level domain tests are implemented.
  - Next immediate step: implement domain API integration for organizer tournament create/publish and player registration flow.
  - Execution started: Organizer operations MVP and player/team competition flow moved to `[-]` in-progress.
  - Added legal placeholder pages at `app/legal/terms/page.tsx` and `app/legal/privacy/page.tsx`.
  - Linked footer legal navigation to `/legal/terms` and `/legal/privacy` in `components/marketing/site-footer.tsx`.
  - Added domain operations building blocks:
    - `app/api/teams/route.ts`
    - `app/api/tournaments/route.ts`
    - `app/api/tournaments/[id]/publish/route.ts`
    - `app/api/tournaments/[id]/register/route.ts`
    - `lib/domain/operations.ts`
    - `components/dashboard/operations-console.tsx`
  - Updated dashboard to host operations console at `app/(protected)/dashboard/page.tsx`.
  - Added domain utility tests at `tests/domain-operations.test.ts`.
  - Verification evidence (latest local run): `npm run lint`, `npm run typecheck`, and `npm run test` all passing.
  - Implemented shared auth abuse controls:
    - new server admin client `lib/supabase/admin.ts`,
    - shared limiter wrapper `lib/security/auth-abuse-controls-shared.ts`,
    - auth flows updated to async shared limiter usage in `app/auth/actions.ts` and `app/auth/callback/route.ts`,
    - migration added `supabase/migrations/20260206_004_auth_abuse_shared_store.sql`.
  - Implemented funnel instrumentation baseline:
    - event definitions `lib/analytics/events.ts`,
    - server writer `lib/analytics/funnel.ts`,
    - analytics ingest API `app/api/analytics/events/route.ts`,
    - client tracker `lib/analytics/client.ts`,
    - tracked CTA component `components/analytics/tracked-link.tsx`,
    - landing/header CTA instrumentation and tournament registration event wiring.
    - migration added `supabase/migrations/20260206_005_product_funnel_events.sql`.
  - Regression verification after these changes: `npm run lint`, `npm run typecheck`, and `npm run test` all passing.
  - Applied migrations to Supabase:
    - `auth_abuse_shared_store` (version `20260206124121`)
    - `product_funnel_events` (version `20260206124130`)
  - Supabase verification:
    - table existence confirmed for `auth_abuse_windows` and `product_funnel_events`,
    - function existence confirmed for `consume_auth_abuse_window`, `get_auth_abuse_block_status`, `clear_auth_abuse_window`,
    - smoke tests confirmed shared limiter block/unblock behavior and funnel event insert path.
  - Immediate next execution step: deepen organizer/player workflows from MVP to production UX (role-aware dashboard views, route-level integration tests, and workflow guardrails).
  - Sprint A kickoff: role-aware dashboard workspace implementation is now in progress (organizer/player/scout views with actionable modules).
  - Completed Sprint A Task 1:
    - replaced placeholder dashboard shell with role-aware workspace modules in `components/dashboard/role-workspace.tsx`,
    - wired role and dashboard data loading in `app/(protected)/dashboard/page.tsx` (teams, tournaments, registrations, scout lists),
    - retained operations console as transitional power-user module while full workflow screens are being expanded.
  - Verification evidence after dashboard role-workspace implementation:
    - `npm run lint` passed,
    - `npm run typecheck` passed,
    - `npm run test` passed.
  - Immediate next execution step: implement organizer/player workflow guardrails (state transitions, registration windows/caps) and add route-level integration tests for publish/register paths.
  - Sprint A task 2 is now in progress: publish/register guardrails and workflow validation coverage.
  - Completed workflow guardrails for publish/register:
    - added reusable guard utilities in `lib/domain/workflow-guards.ts`,
    - enforced publish-state and registration-window validation in `app/api/tournaments/[id]/publish/route.ts`,
    - enforced tournament status, registration windows, team manager authorization, and registration-cap checks in `app/api/tournaments/[id]/register/route.ts`.
  - Added guardrail validation tests in `tests/domain-workflow-guards.test.ts`.
  - Verification evidence after guardrail implementation:
    - `npm run lint` passed,
    - `npm run typecheck` passed,
    - `npm run test` passed (34/34).
  - Added route-level API tests for publish/register:
    - `tests/tournament-publish-route.test.ts`
    - `tests/tournament-register-route.test.ts`
    - route handlers were made injectable for testability via:
      - `createTournamentPublishHandler` in `app/api/tournaments/[id]/publish/route.ts`
      - `createTournamentRegisterHandler` in `app/api/tournaments/[id]/register/route.ts`
  - Verification evidence after route-level coverage:
    - `npm run lint` passed,
    - `npm run typecheck` passed,
    - `npm run test` passed (40/40).
  - Standardized API workflow error contracts:
    - added typed contract helpers in `lib/api/contracts.ts`,
    - applied across current organizer/player domain APIs (`teams`, `tournaments`, `publish`, `register`, analytics event ingest),
    - documented status + error-code matrix in `docs/api/workflow-error-contract.md`.
  - Verification evidence after error-contract standardization:
    - `npm run lint` passed,
    - `npm run typecheck` passed,
    - `npm run test` passed (40/40).
  - Extended integration coverage with publish-to-register happy-path progression:
    - added `tests/tournament-workflow-progression.test.ts` with shared stateful mock across publish and register handlers.
  - Mirrored workflow guardrails into dashboard UX messaging:
    - improved `components/dashboard/operations-console.tsx` error guidance using standardized `error.code` contract hints.
  - Reduced operator input risk in dashboard workflow actions:
    - updated operations console to use workspace-driven dropdown selections for tournaments and teams (while keeping action flexibility),
    - wired role workspace data into console selector options in `components/dashboard/role-workspace.tsx`.
  - Added explicit dashboard workflow feedback states:
    - toast-style success/error banner after each action,
    - local action-history timeline for operator auditability in `components/dashboard/operations-console.tsx`.
  - Updated verification evidence:
    - `npm run lint` passed,
    - `npm run typecheck` passed,
    - `npm run test` passed (41/41).
  - Immediate next execution step: begin monetization readiness implementation (tier policy model + usage-limit enforcement hooks), now that organizer/player workflow guardrails and contracts are stable.
  - Execution in progress: dashboard workflow feedback states and operator action timeline.
  - Execution in progress: API error-contract standardization across organizer/player domain routes.
