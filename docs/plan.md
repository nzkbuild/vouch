# VouchPlay Production Readiness Plan

Last updated: 2026-02-06

## 1) Planning Decision (Locked)

- We will prioritize **application readiness first**, then **monetization rollout**.
- Rationale:
  - charging before stable workflow quality increases churn, refund risk, and support burden,
  - stable organizer/player operations are required before paid tier enforcement is trustworthy.

## 2) Current Reality Snapshot

Status legend: `[ ]` Not started, `[-]` In progress, `[x]` Complete

### Completed baseline

- [x] Auth hardening, redirect safety, callback resilience.
- [x] Protected-route session handling.
- [x] Auth abuse controls baseline + shared durable Supabase-backed controls (with safe fallback).
- [x] Runtime env validation and fail-fast behavior.
- [x] Structured auth observability logs.
- [x] CI quality gates (`lint`, `typecheck`, `test`, `build`).
- [x] Domain schema + RLS migrations applied and validated in Supabase.
- [x] Domain API baseline:
  - teams create/list
  - tournaments create/list
  - publish tournament
  - register team
- [x] Workflow guardrails:
  - publish-state validation
  - registration window validation
  - registration-cap validation
  - team-manager permission validation
- [x] Route-level and progression tests for publish/register workflows.
- [x] Baseline funnel instrumentation:
  - landing CTA click
  - auth success
  - tournament registration submitted
- [x] Legal placeholders published (`/legal/terms`, `/legal/privacy`).

### In progress

- [-] Organizer/player workflow UX: role-aware dashboard + guided actions shipped; advanced fallback console still present.
- [-] Product flow depth: core workflow exists, but not yet full production-grade end-to-end experience.
- [-] Analytics foundation: capture exists, dashboards/quality governance still pending.
- [-] Match operations baseline: check-in/result endpoints and tests shipped, bracket progression still pending.

### Not started / major gaps

- [ ] Bracket/match progression engine baseline.
- [ ] Scout workspace MVP (search/filter/shortlist flow).
- [ ] Moderation/dispute/admin compliance workflows.
- [ ] Centralized monitoring/alerting/SLO/runbook package.
- [ ] Monetization implementation (tiers, limits, billing, invoices).

## 3) Correct Flow From Here

### Phase A: Product Readiness (current priority)

- [-] A1. Organizer flow completion
  - Outcome: organizer can reliably create -> configure -> publish -> manage registrations.
  - Remaining: end-to-end scenario validation and richer post-publish management UX.

- [-] A2. Player/team flow completion
  - Outcome: player/team can create/join team -> register -> check status with clear feedback.
  - Remaining: check-in/result submission UX and tighter end-to-end journey validation.

- [ ] A3. Match & bracket baseline
  - Outcome: single-elimination deterministic progression with audit trail.
  - Verify: unit tests for progression rules and state transitions.

- [ ] A4. Scout workflow baseline
  - Outcome: scout can search, shortlist, and annotate candidates.
  - Verify: protected workflow test + role permission validation.

### Phase B: Reliability + Trust Readiness

- [ ] B1. Observability & operations
  - Error tracking, alerting, uptime checks, on-call runbook.

- [ ] B2. Trust & compliance workflows
  - Report-abuse flow, moderation actions, immutable audit records.

- [ ] B3. Legal behavior mapping
  - Ensure product behavior maps to published terms/privacy/rules.

### Phase C: Monetization Readiness and Rollout

- [ ] C1. Tier policy model
  - Free/Pro/Enterprise capabilities and limits in backend policy layer.

- [ ] C2. Usage-limit enforcement hooks
  - Enforce caps at domain boundaries (organizer features, registrations, events, etc.).

- [ ] C3. Billing integration
  - Checkout, webhook handling, lifecycle states, invoices, failure handling.

- [ ] C4. Commercial UX
  - Pricing page, upgrade flows, account billing settings, renewal/cancel handling.

## 4) Immediate Execution Queue (Next 10 Working Days)

- [x] 1. Replace console-first organizer actions with production UI workflow modules.
- [-] 2. Complete player registration journey UX (status + actionability + guardrail clarity).
- [x] 3. Add result/check-in workflow entry points with permission checks.
- [-] 4. Add E2E-style scenario coverage for organizer and player critical journeys.
- [ ] 5. Implement bracket engine v1 (single elimination) and unit tests.
- [ ] 6. Add monitoring starter pack (error tracking + alert routing + runbook draft).
- [ ] 7. Finalize analytics quality checks and first operational dashboard queries.

## 5) Launch Gates (Must all be true)

- [ ] Product gate: organizer, player, and scout each have complete usable production workflows.
- [ ] Security gate: auth + RLS + abuse controls + workflow permissions tested and passing.
- [ ] Reliability gate: monitoring, alerting, rollback, and backup/restore are proven.
- [ ] Business gate: paid plan purchase-to-renewal works with reliable revenue/funnel tracking.
- [ ] Legal/trust gate: legal pages mapped to behavior, moderation and abuse handling operational.
- [ ] Support gate: incident and support runbooks are actionable by operators.

## 6) What Is Explicitly Next

Next implementation block:

- Add E2E-style scenario coverage for primary organizer and player journeys.
- Start bracket engine v1 implementation (single elimination) with deterministic progression tests.
- Add minimal organizer-facing bracket management workflow entry point.
- Keep route guardrails and response contracts as backend source of truth.
- Current execution focus: move from endpoint readiness to bracket progression readiness.

## 7) Working Agreement

- Before each new implementation block: update this file first.
- No item marked complete without verification evidence (`lint`, `typecheck`, `test`, and relevant scenario checks).
- We do not prioritize monetization over core workflow reliability.
