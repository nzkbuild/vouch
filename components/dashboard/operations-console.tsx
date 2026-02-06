"use client";

import { useEffect, useMemo, useState } from "react";

type ApiResult = {
  success: boolean;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  data?: unknown;
};

type RunResult = {
  ok: boolean;
  message: string;
};

type ActionHistoryItem = {
  id: string;
  action: string;
  ok: boolean;
  message: string;
  at: string;
};

type TeamOption = {
  id: string;
  name: string;
};

type TournamentOption = {
  id: string;
  title: string;
  status: string;
};

type OperationsConsoleProps = {
  teamOptions?: TeamOption[];
  tournamentOptions?: TournamentOption[];
};

function toActionHint(code: string | undefined) {
  if (code === "UNAUTHORIZED") return "Sign in again and retry.";
  if (code === "FORBIDDEN") return "Use a team where you are captain/manager.";
  if (code === "NOT_FOUND") return "Confirm IDs are correct and accessible in your workspace.";
  if (code === "CONFLICT") return "Check tournament status, registration window, and capacity.";
  if (code === "VALIDATION_FAILED") return "Fix the input format and submit again.";
  return "Review request payload and retry.";
}

async function callApi(url: string, method: "GET" | "POST", body?: Record<string, unknown>) {
  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = (await response.json()) as ApiResult;
  if (!response.ok || !json.success) {
    const errorCode = json.error?.code;
    const errorMessage = json.error?.message ?? "Request failed";
    const guidance = toActionHint(errorCode);
    return {
      ok: false,
      message: [
        `Error: ${errorMessage}`,
        errorCode ? `Code: ${errorCode}` : null,
        `Hint: ${guidance}`,
      ]
        .filter(Boolean)
        .join("\n"),
    };
  }

  return {
    ok: true,
    message: JSON.stringify(json.data, null, 2),
  };
}

export function OperationsConsole({
  teamOptions = [],
  tournamentOptions = [],
}: OperationsConsoleProps) {
  const [teamName, setTeamName] = useState("My Team");
  const [tournamentTitle, setTournamentTitle] = useState("Weekend Cup");
  const [publishTournamentId, setPublishTournamentId] = useState("");
  const [registerTournamentId, setRegisterTournamentId] = useState("");
  const [registerTeamId, setRegisterTeamId] = useState("");
  const [output, setOutput] = useState("Ready.");
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<ActionHistoryItem | null>(null);
  const [history, setHistory] = useState<ActionHistoryItem[]>([]);

  async function run(action: string, fn: () => Promise<RunResult>) {
    setBusy(true);
    try {
      const result = await fn();
      setOutput(result.message);
      const item: ActionHistoryItem = {
        id: crypto.randomUUID(),
        action,
        ok: result.ok,
        message: result.message,
        at: new Date().toISOString(),
      };
      setLastResult(item);
      setHistory((prev) => [item, ...prev].slice(0, 8));
    } finally {
      setBusy(false);
    }
  }

  const publishableTournaments = useMemo(
    () =>
      tournamentOptions.filter(
        (tournament) =>
          tournament.status.toLowerCase() === "draft" ||
          tournament.status.toLowerCase() === "registration_open",
      ),
    [tournamentOptions],
  );

  useEffect(() => {
    if (!publishTournamentId && publishableTournaments.length > 0) {
      setPublishTournamentId(publishableTournaments[0].id);
    }
  }, [publishTournamentId, publishableTournaments]);

  useEffect(() => {
    if (!registerTournamentId && tournamentOptions.length > 0) {
      setRegisterTournamentId(tournamentOptions[0].id);
    }
  }, [registerTournamentId, tournamentOptions]);

  useEffect(() => {
    if (!registerTeamId && teamOptions.length > 0) {
      setRegisterTeamId(teamOptions[0].id);
    }
  }, [registerTeamId, teamOptions]);

  return (
    <section className="space-y-6 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
      <h2 className="text-xl font-black tracking-tight uppercase">Operations Console</h2>
      <p className="text-sm text-gray-400">
        Minimal API workflow for team creation, tournament creation/publish, and registration.
      </p>
      {lastResult ? (
        <div
          className={[
            "rounded-xl border px-4 py-3 text-sm",
            lastResult.ok
              ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-400/40 bg-rose-500/10 text-rose-200",
          ].join(" ")}
        >
          <p className="font-bold">{lastResult.ok ? "Success" : "Action blocked"}</p>
          <p className="text-xs opacity-90">
            {lastResult.action} | {new Date(lastResult.at).toLocaleTimeString("en-MY")}
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
          Team Name
          <input
            value={teamName}
            onChange={(event) => setTeamName(event.target.value)}
            className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-medium tracking-normal text-white uppercase normal-case"
          />
        </label>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            run("Create team", () =>
              callApi("/api/teams", "POST", {
                name: teamName,
              }),
            )
          }
          className="rounded-lg border border-indigo-500/40 px-4 py-3 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
        >
          Create Team
        </button>

        <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
          Tournament Title
          <input
            value={tournamentTitle}
            onChange={(event) => setTournamentTitle(event.target.value)}
            className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-medium tracking-normal text-white uppercase normal-case"
          />
        </label>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            run("Create tournament", () =>
              callApi("/api/tournaments", "POST", {
                title: tournamentTitle,
                startsAt: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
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
          className="rounded-lg border border-indigo-500/40 px-4 py-3 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
        >
          Create Tournament
        </button>

        <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
          Publish Tournament ID
          <select
            value={publishTournamentId}
            onChange={(event) => setPublishTournamentId(event.target.value)}
            className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-medium tracking-normal text-white uppercase normal-case"
          >
            <option value="">Select tournament</option>
            {publishableTournaments.map((tournament) => (
              <option key={tournament.id} value={tournament.id}>
                {tournament.title} ({tournament.status})
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={busy || !publishTournamentId}
          onClick={() =>
            run("Publish tournament", () =>
              callApi(`/api/tournaments/${publishTournamentId}/publish`, "POST", {}),
            )
          }
          className="rounded-lg border border-indigo-500/40 px-4 py-3 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
        >
          Publish Tournament
        </button>

        <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
          Register Tournament ID
          <select
            value={registerTournamentId}
            onChange={(event) => setRegisterTournamentId(event.target.value)}
            className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-medium tracking-normal text-white uppercase normal-case"
          >
            <option value="">Select tournament</option>
            {tournamentOptions.map((tournament) => (
              <option key={tournament.id} value={tournament.id}>
                {tournament.title} ({tournament.status})
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
          Register Team ID
          <select
            value={registerTeamId}
            onChange={(event) => setRegisterTeamId(event.target.value)}
            className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-medium tracking-normal text-white uppercase normal-case"
          >
            <option value="">Select team</option>
            {teamOptions.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={busy || !registerTournamentId || !registerTeamId}
          onClick={() =>
            run("Register team", () =>
              callApi(`/api/tournaments/${registerTournamentId}/register`, "POST", {
                teamId: registerTeamId,
              }),
            )
          }
          className="md:col-span-2 rounded-lg border border-indigo-500/40 px-4 py-3 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
        >
          Register Team to Tournament
        </button>
      </div>

      <pre className="max-h-72 overflow-auto rounded-lg border border-white/10 bg-black/30 p-4 text-xs text-gray-200">
        {output}
      </pre>

      <section className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-4">
        <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Action Timeline</p>
        {history.length === 0 ? (
          <p className="text-xs text-gray-500">No actions yet.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {history.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 rounded-md border border-white/10 px-3 py-2">
                <div>
                  <p className="font-semibold text-white">{item.action}</p>
                  <p className="text-gray-500">{new Date(item.at).toLocaleTimeString("en-MY")}</p>
                </div>
                <span
                  className={[
                    "rounded-full px-2 py-1 text-[10px] font-bold uppercase",
                    item.ok ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300",
                  ].join(" ")}
                >
                  {item.ok ? "ok" : "blocked"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

