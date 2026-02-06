# API Workflow Error Contract

Last updated: 2026-02-06

## Response Shapes

Success:

```json
{
  "success": true,
  "data": {}
}
```

Failure:

```json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "Human-readable explanation",
    "details": {}
  }
}
```

`details` is optional and used primarily for validation payloads.

## Error Codes

- `UNAUTHORIZED`: missing/invalid authenticated session.
- `FORBIDDEN`: authenticated user lacks permission for requested operation.
- `NOT_FOUND`: target resource does not exist or is inaccessible.
- `CONFLICT`: state transition/rule conflict (status, capacity, duplicates).
- `VALIDATION_FAILED`: payload shape or field validation failed.
- `BAD_REQUEST`: request cannot be processed due to data/runtime input issues.
- `SERVICE_UNAVAILABLE`: transient downstream/service failure.

## Current Route Matrix

- `POST /api/tournaments/:id/publish`
  - `401 UNAUTHORIZED`
  - `400 VALIDATION_FAILED` for invalid body
  - `404 NOT_FOUND` for missing/inaccessible tournament
  - `409 CONFLICT` for invalid publish state
  - `400 BAD_REQUEST` for invalid start/close-time constraints

- `POST /api/tournaments/:id/register`
  - `401 UNAUTHORIZED`
  - `400 VALIDATION_FAILED` for invalid body
  - `404 NOT_FOUND` for missing tournament
  - `409 CONFLICT` for closed/not-open/cap-reached registrations
  - `403 FORBIDDEN` for non-manager team registration attempts
  - `409 CONFLICT` for duplicate registration constraint violations

- `POST /api/matches/:id/check-in`
  - `401 UNAUTHORIZED`
  - `400 VALIDATION_FAILED` for invalid body
  - `404 NOT_FOUND` for missing match
  - `409 CONFLICT` for invalid match status transitions
  - `403 FORBIDDEN` for team-not-in-match or missing manager/organizer/admin access

- `POST /api/matches/:id/result`
  - `401 UNAUTHORIZED`
  - `400 VALIDATION_FAILED` for invalid body
  - `404 NOT_FOUND` for missing match
  - `409 CONFLICT` for invalid match status transitions
  - `400 BAD_REQUEST` for winner team mismatch or invalid update payload
  - `403 FORBIDDEN` for missing organizer/admin access

- `POST /api/teams`
  - `401 UNAUTHORIZED`
  - `400 VALIDATION_FAILED` for invalid body
  - `400 BAD_REQUEST` for insert errors

- `POST /api/tournaments`
  - `401 UNAUTHORIZED`
  - `400 VALIDATION_FAILED` for invalid body
  - `400 BAD_REQUEST` for insert errors
