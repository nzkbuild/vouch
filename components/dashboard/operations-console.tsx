"use client";

import { useState } from "react";

type ApiResult = {
  success: boolean;
  error?: string;
  data?: unknown;
};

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
    return {
      ok: false,
      message: json.error ?? "Request failed",
    };
  }

  return {
    ok: true,
    message: JSON.stringify(json.data, null, 2),
  };
}

export function OperationsConsole() {
  const [teamName, setTeamName] = useState("My Team");
  const [tournamentTitle, setTournamentTitle] = useState("Weekend Cup");
  const [publishTournamentId, setPublishTournamentId] = useState("");
  const [registerTournamentId, setRegisterTournamentId] = useState("");
  const [registerTeamId, setRegisterTeamId] = useState("");
  const [output, setOutput] = useState("Ready.");
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<{ ok: boolean; message: string }>) {
    setBusy(true);
    try {
      const result = await fn();
      setOutput(result.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-6 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
      <h2 className="text-xl font-black tracking-tight uppercase">Operations Console</h2>
      <p className="text-sm text-gray-400">
        Minimal API workflow for team creation, tournament creation/publish, and registration.
      </p>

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
            run(() =>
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
            run(() =>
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
          <input
            value={publishTournamentId}
            onChange={(event) => setPublishTournamentId(event.target.value)}
            className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-medium tracking-normal text-white uppercase normal-case"
          />
        </label>

        <button
          type="button"
          disabled={busy || !publishTournamentId}
          onClick={() =>
            run(() =>
              callApi(`/api/tournaments/${publishTournamentId}/publish`, "POST", {}),
            )
          }
          className="rounded-lg border border-indigo-500/40 px-4 py-3 text-sm font-bold hover:bg-indigo-500/20 disabled:opacity-60"
        >
          Publish Tournament
        </button>

        <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
          Register Tournament ID
          <input
            value={registerTournamentId}
            onChange={(event) => setRegisterTournamentId(event.target.value)}
            className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-medium tracking-normal text-white uppercase normal-case"
          />
        </label>

        <label className="flex flex-col gap-2 text-xs font-bold tracking-widest text-gray-300 uppercase">
          Register Team ID
          <input
            value={registerTeamId}
            onChange={(event) => setRegisterTeamId(event.target.value)}
            className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-medium tracking-normal text-white uppercase normal-case"
          />
        </label>

        <button
          type="button"
          disabled={busy || !registerTournamentId || !registerTeamId}
          onClick={() =>
            run(() =>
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
    </section>
  );
}

