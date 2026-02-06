const PUBLISHABLE_STATUSES = new Set(["draft"]);
const REGISTRATION_OPEN_STATUSES = new Set(["active", "registration_open"]);

export function canPublishTournament(status: string | null | undefined) {
  return PUBLISHABLE_STATUSES.has((status ?? "").toLowerCase());
}

export function isRegistrationOpenStatus(status: string | null | undefined) {
  return REGISTRATION_OPEN_STATUSES.has((status ?? "").toLowerCase());
}

export function deriveTournamentStart(
  startsAt: string | null | undefined,
  legacyStartAt: string | null | undefined,
) {
  const value = startsAt ?? legacyStartAt;
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

export function resolvePublishWindow({
  requestedRegistrationClosesAt,
  tournamentStart,
  now,
}: {
  requestedRegistrationClosesAt: string | null | undefined;
  tournamentStart: Date;
  now: Date;
}) {
  if (requestedRegistrationClosesAt) {
    const parsedClose = new Date(requestedRegistrationClosesAt);
    if (Number.isNaN(parsedClose.getTime())) {
      return { ok: false as const, error: "registrationClosesAt must be a valid ISO datetime." };
    }
    if (parsedClose > tournamentStart) {
      return {
        ok: false as const,
        error: "registrationClosesAt cannot be after tournament start time.",
      };
    }
    return {
      ok: true as const,
      registrationOpensAt: now.toISOString(),
      registrationClosesAt: parsedClose.toISOString(),
    };
  }

  return {
    ok: true as const,
    registrationOpensAt: now.toISOString(),
    registrationClosesAt: tournamentStart.toISOString(),
  };
}

export function isWithinRegistrationWindow({
  now,
  opensAt,
  closesAt,
}: {
  now: Date;
  opensAt: string | null | undefined;
  closesAt: string | null | undefined;
}) {
  if (opensAt) {
    const opens = new Date(opensAt);
    if (!Number.isNaN(opens.getTime()) && now < opens) {
      return {
        ok: false as const,
        error: "Registration is not open yet.",
      };
    }
  }

  if (closesAt) {
    const closes = new Date(closesAt);
    if (!Number.isNaN(closes.getTime()) && now > closes) {
      return {
        ok: false as const,
        error: "Registration is closed for this tournament.",
      };
    }
  }

  return { ok: true as const };
}

export function isCapacityExceeded({
  currentRegistrations,
  maxTeams,
}: {
  currentRegistrations: number;
  maxTeams: number | null | undefined;
}) {
  const cap = Math.max(1, maxTeams ?? 16);
  return currentRegistrations >= cap;
}
