"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type DashboardRole = "player" | "organizer" | "scout" | "admin";

type TeamOption = {
  id: string;
  name: string;
};

type TournamentOption = {
  id: string;
  title: string;
  status: string;
};

type ApiResult = {
  success: boolean;
  data?: unknown;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
};

type WorkflowActionsProps = {
  role: DashboardRole;
  teamOptions: TeamOption[];
  tournamentOptions: TournamentOption[];
};

function defaultStartAtLocal() {
  const date = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hour = pad(date.getHours());
  const minute = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

async function callApi(url: string, method: "POST", body: Record<string, unknown>) {
  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json()) as ApiResult;
  if (!response.ok || !payload.success) {
    return {
      ok: false,
      message: payload.error?.message ?? "Request failed",
      code: payload.error?.code ?? "UNKNOWN",
    };
  }

  return {
    ok: true,
    message: "Action completed successfully.",
    code: "OK",
  };
}

export function WorkflowActions({
  role,
  teamOptions,
  tournamentOptions,
}: WorkflowActionsProps) {
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);

  const [teamName, setTeamName] = useState("My Team");
  const [tournamentTitle, setTournamentTitle] = useState("Weekend Cup");
  const [startsAtLocal, setStartsAtLocal] = useState(defaultStartAtLocal);

  const draftTournaments = useMemo(
    () => tournamentOptions.filter((item) => item.status.toLowerCase() === "draft"),
    [tournamentOptions],
  );
  const openTournaments = useMemo(
    () =>
      tournamentOptions.filter((item) => {
        const status = item.status.toLowerCase();
        return status === "registration_open" || status === "active";
      }),
    [tournamentOptions],
  );

  const [publishTournamentId, setPublishTournamentId] = useState("");
  const [registerTournamentId, setRegisterTournamentId] = useState("");
  const [registerTeamId, setRegisterTeamId] = useState("");
  const [checkInMatchId, setCheckInMatchId] = useState("");
  const [checkInTeamId, setCheckInTeamId] = useState("");
  const [resultMatchId, setResultMatchId] = useState("");
  const [winnerTeamId, setWinnerTeamId] = useState("");
  const [scoreA, setScoreA] = useState("0");
  const [scoreB, setScoreB] = useState("0");

  useEffect(() => {
    if (!publishTournamentId && draftTournaments.length > 0) {
      setPublishTournamentId(draftTournaments[0].id);
    }
  }, [publishTournamentId, draftTournaments]);

  useEffect(() => {
    if (!registerTournamentId && openTournaments.length > 0) {
      setRegisterTournamentId(openTournaments[0].id);
    }
  }, [registerTournamentId, openTournaments]);

  useEffect(() => {
    if (!registerTeamId && teamOptions.length > 0) {
      setRegisterTeamId(teamOptions[0].id);
    }
  }, [registerTeamId, teamOptions]);

  useEffect(() => {
    if (!checkInTeamId && teamOptions.length > 0) {
      setCheckInTeamId(teamOptions[0].id);
    }
  }, [checkInTeamId, teamOptions]);

  useEffect(() => {
    if (!winnerTeamId && teamOptions.length > 0) {
      setWinnerTeamId(teamOptions[0].id);
    }
  }, [winnerTeamId, teamOptions]);

  const canRunOrganizer = role === "organizer" || role === "admin";
  const canRunPlayer = role === "player" || role === "admin";

  async function run(action: string, fn: () => Promise<{ ok: boolean; message: string }>) {
    setBusyAction(action);
    try {
      const result = await fn();
      setNotice({
        ok: result.ok,
        message: result.message,
      });
      if (result.ok) {
        router.refresh();
      }
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase">Guided Actions</p>
          <p className="text-sm text-gray-300">Use workflow-safe actions first. Advanced console stays available below.</p>
        </div>
      </div>

      {notice ? (
        <div
          className={[
            "rounded-xl border px-4 py-3 text-sm",
            notice.ok ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" : "border-rose-400/40 bg-rose-500/10 text-rose-200",
          ].join(" ")}
        >
          {notice.message}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {canRunOrganizer ? (
          <section className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-4">
            <p className="text-xs font-black tracking-widest text-indigo-300 uppercase">Organizer Actions</p>

            <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
              Tournament title
              <input
                value={tournamentTitle}
                onChange={(event) => setTournamentTitle(event.target.value)}
                className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
              />
            </label>

            <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
              Starts at
              <input
                type="datetime-local"
                value={startsAtLocal}
                onChange={(event) => setStartsAtLocal(event.target.value)}
                className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
              />
            </label>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() =>
                run("create-tournament", () =>
                  callApi("/api/tournaments", "POST", {
                    title: tournamentTitle,
                    startsAt: new Date(startsAtLocal).toISOString(),
                    locationLat: 3.139,
                    locationLng: 101.6869,
                    locationAddress: "Kuala Lumpur",
                    maxTeams: 16,
                    format: "single_elimination",
                    contactInfo: "ops@vouchplay.app",
                    approvalMode: "manual",
                    region: "MY",
                  }),
                )
              }
              className="w-full rounded-lg border border-indigo-500/40 px-4 py-2.5 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
            >
              {busyAction === "create-tournament" ? "Creating..." : "Create Tournament"}
            </button>

            <label className="flex flex-col gap-2 pt-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
              Draft tournament
              <select
                value={publishTournamentId}
                onChange={(event) => setPublishTournamentId(event.target.value)}
                className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
              >
                <option value="">Select draft</option>
                {draftTournaments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              disabled={busyAction !== null || !publishTournamentId}
              onClick={() =>
                run("publish-tournament", () =>
                  callApi(`/api/tournaments/${publishTournamentId}/publish`, "POST", {}),
                )
              }
              className="w-full rounded-lg border border-indigo-500/40 px-4 py-2.5 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
            >
              {busyAction === "publish-tournament" ? "Publishing..." : "Publish Tournament"}
            </button>

            <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-3">
              <p className="mb-2 text-[10px] font-black tracking-widest text-gray-400 uppercase">
                Match Result Entry
              </p>
              <label className="mb-2 flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
                Match ID
                <input
                  value={resultMatchId}
                  onChange={(event) => setResultMatchId(event.target.value)}
                  placeholder="Paste match UUID"
                  className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
                />
              </label>
              <label className="mb-2 flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
                Winner Team
                <select
                  value={winnerTeamId}
                  onChange={(event) => setWinnerTeamId(event.target.value)}
                  className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
                >
                  <option value="">Select team</option>
                  {teamOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="mb-3 grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-xs font-bold tracking-widest text-gray-300 uppercase">
                  Score A
                  <input
                    inputMode="numeric"
                    value={scoreA}
                    onChange={(event) => setScoreA(event.target.value)}
                    className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold tracking-widest text-gray-300 uppercase">
                  Score B
                  <input
                    inputMode="numeric"
                    value={scoreB}
                    onChange={(event) => setScoreB(event.target.value)}
                    className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={busyAction !== null || !resultMatchId || !winnerTeamId}
                onClick={() =>
                  run("report-match-result", () =>
                    callApi(`/api/matches/${resultMatchId}/result`, "POST", {
                      winnerTeamId,
                      score: {
                        teamA: Number.parseInt(scoreA, 10) || 0,
                        teamB: Number.parseInt(scoreB, 10) || 0,
                      },
                    }),
                  )
                }
                className="w-full rounded-lg border border-indigo-500/40 px-4 py-2.5 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
              >
                {busyAction === "report-match-result" ? "Submitting..." : "Submit Match Result"}
              </button>
            </div>
          </section>
        ) : null}

        {canRunPlayer ? (
          <section className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-4">
            <p className="text-xs font-black tracking-widest text-indigo-300 uppercase">Player Actions</p>

            <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
              Team name
              <input
                value={teamName}
                onChange={(event) => setTeamName(event.target.value)}
                className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
              />
            </label>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() =>
                run("create-team", () =>
                  callApi("/api/teams", "POST", {
                    name: teamName,
                  }),
                )
              }
              className="w-full rounded-lg border border-indigo-500/40 px-4 py-2.5 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
            >
              {busyAction === "create-team" ? "Creating..." : "Create Team"}
            </button>

            <label className="flex flex-col gap-2 pt-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
              Tournament
              <select
                value={registerTournamentId}
                onChange={(event) => setRegisterTournamentId(event.target.value)}
                className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
              >
                <option value="">Select tournament</option>
                {openTournaments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
              Team
              <select
                value={registerTeamId}
                onChange={(event) => setRegisterTeamId(event.target.value)}
                className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
              >
                <option value="">Select team</option>
                {teamOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              disabled={busyAction !== null || !registerTournamentId || !registerTeamId}
              onClick={() =>
                run("register-team", () =>
                  callApi(`/api/tournaments/${registerTournamentId}/register`, "POST", {
                    teamId: registerTeamId,
                  }),
                )
              }
              className="w-full rounded-lg border border-indigo-500/40 px-4 py-2.5 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
            >
              {busyAction === "register-team" ? "Registering..." : "Register Team"}
            </button>

            <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-3">
              <p className="mb-2 text-[10px] font-black tracking-widest text-gray-400 uppercase">
                Match Check-In
              </p>
              <label className="mb-2 flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
                Match ID
                <input
                  value={checkInMatchId}
                  onChange={(event) => setCheckInMatchId(event.target.value)}
                  placeholder="Paste match UUID"
                  className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
                />
              </label>
              <label className="mb-3 flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
                Team
                <select
                  value={checkInTeamId}
                  onChange={(event) => setCheckInTeamId(event.target.value)}
                  className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm font-medium tracking-normal text-white normal-case"
                >
                  <option value="">Select team</option>
                  {teamOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={busyAction !== null || !checkInMatchId || !checkInTeamId}
                onClick={() =>
                  run("match-check-in", () =>
                    callApi(`/api/matches/${checkInMatchId}/check-in`, "POST", {
                      teamId: checkInTeamId,
                    }),
                  )
                }
                className="w-full rounded-lg border border-indigo-500/40 px-4 py-2.5 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
              >
                {busyAction === "match-check-in" ? "Checking in..." : "Check In Match"}
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </section>
  );
}
