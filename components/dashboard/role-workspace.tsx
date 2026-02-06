import Link from "next/link";

import { OperationsConsole } from "@/components/dashboard/operations-console";
import { WorkflowActions } from "@/components/dashboard/workflow-actions";

export type AppRole = "player" | "organizer" | "scout" | "admin";

export type TeamSummary = {
  id: string;
  name: string;
  slug: string;
  region: string;
  createdAt: string;
};

export type TournamentSummary = {
  id: string;
  title: string;
  slug: string;
  status: string;
  startsAt: string | null;
  maxTeams: number | null;
  createdAt: string;
};

export type RegistrationSummary = {
  id: string;
  tournamentId: string;
  teamId: string;
  status: string;
  createdAt: string;
};

export type ScoutListSummary = {
  id: string;
  name: string;
  createdAt: string;
};

type RoleWorkspaceProps = {
  role: AppRole;
  teams: TeamSummary[];
  tournaments: TournamentSummary[];
  registrations: RegistrationSummary[];
  scoutLists: ScoutListSummary[];
};

function formatDate(value: string | null) {
  if (!value) return "TBA";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "TBA";
  }
  return parsed.toLocaleDateString("en-MY", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function roleLabel(role: AppRole) {
  if (role === "organizer") return "Organizer";
  if (role === "scout") return "Scout";
  if (role === "admin") return "Admin";
  return "Player";
}

function RoleBadge({ role }: { role: AppRole }) {
  return (
    <span className="inline-flex rounded-full border border-indigo-400/40 bg-indigo-500/10 px-3 py-1 text-[10px] font-black tracking-widest text-indigo-300 uppercase">
      {roleLabel(role)} Workspace
    </span>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-4">
      <p className="text-sm font-bold text-white">{title}</p>
      <p className="mt-1 text-xs text-gray-400">{description}</p>
    </div>
  );
}

function TournamentList({ tournaments }: { tournaments: TournamentSummary[] }) {
  if (tournaments.length === 0) {
    return (
      <EmptyState
        title="No tournaments yet"
        description="Create or publish your first tournament to start onboarding teams."
      />
    );
  }

  return (
    <div className="space-y-3">
      {tournaments.map((tournament) => (
        <div key={tournament.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-white">{tournament.title}</p>
            <span className="rounded-full border border-white/20 px-2 py-1 text-[10px] font-bold tracking-wider text-gray-300 uppercase">
              {tournament.status}
            </span>
          </div>
          <p className="mt-2 text-xs text-gray-400">
            Starts: {formatDate(tournament.startsAt)} | Max teams: {tournament.maxTeams ?? "N/A"}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">Slug: {tournament.slug}</p>
        </div>
      ))}
    </div>
  );
}

function TeamList({ teams }: { teams: TeamSummary[] }) {
  if (teams.length === 0) {
    return (
      <EmptyState
        title="No teams yet"
        description="Create a team in the operations console to start registering for events."
      />
    );
  }

  return (
    <div className="space-y-3">
      {teams.map((team) => (
        <div key={team.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-sm font-bold text-white">{team.name}</p>
          <p className="mt-1 text-xs text-gray-400">
            Region: {team.region} | Created: {formatDate(team.createdAt)}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">Slug: {team.slug}</p>
        </div>
      ))}
    </div>
  );
}

function RegistrationList({ registrations }: { registrations: RegistrationSummary[] }) {
  if (registrations.length === 0) {
    return (
      <EmptyState
        title="No registrations submitted"
        description="Use the registration action in operations console after selecting a team and tournament."
      />
    );
  }

  return (
    <div className="space-y-3">
      {registrations.map((registration) => (
        <div key={registration.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-sm font-bold text-white uppercase">{registration.status}</p>
          <p className="mt-1 text-xs text-gray-400">Tournament: {registration.tournamentId}</p>
          <p className="mt-1 text-xs text-gray-400">Team: {registration.teamId}</p>
          <p className="mt-1 text-[11px] text-gray-500">Submitted: {formatDate(registration.createdAt)}</p>
        </div>
      ))}
    </div>
  );
}

function ScoutListCollection({ scoutLists }: { scoutLists: ScoutListSummary[] }) {
  if (scoutLists.length === 0) {
    return (
      <EmptyState
        title="No scout lists yet"
        description="Create shortlist collections to organize talent evaluations."
      />
    );
  }

  return (
    <div className="space-y-3">
      {scoutLists.map((list) => (
        <div key={list.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-sm font-bold text-white">{list.name}</p>
          <p className="mt-1 text-xs text-gray-400">Created: {formatDate(list.createdAt)}</p>
        </div>
      ))}
    </div>
  );
}

export function RoleWorkspace({
  role,
  teams,
  tournaments,
  registrations,
  scoutLists,
}: RoleWorkspaceProps) {
  const isOrganizer = role === "organizer" || role === "admin";
  const isPlayer = role === "player" || role === "admin";
  const isScout = role === "scout" || role === "admin";

  return (
    <section className="space-y-6 rounded-[2rem] border border-white/10 bg-white/[0.02] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black tracking-widest text-gray-400 uppercase">Dashboard Workspace</p>
          <h2 className="mt-1 text-2xl font-black tracking-tight uppercase">Role-Aware Operations</h2>
        </div>
        <RoleBadge role={role} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Teams</p>
          <p className="mt-2 text-2xl font-black">{teams.length}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Tournaments</p>
          <p className="mt-2 text-2xl font-black">{tournaments.length}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">My Registrations</p>
          <p className="mt-2 text-2xl font-black">{registrations.length}</p>
        </div>
      </div>

      <WorkflowActions
        role={role}
        teamOptions={teams.map((team) => ({ id: team.id, name: team.name }))}
        tournamentOptions={tournaments.map((tournament) => ({
          id: tournament.id,
          title: tournament.title,
          status: tournament.status,
        }))}
      />

      {isOrganizer ? (
        <div className="space-y-3">
          <p className="text-xs font-black tracking-widest text-indigo-300 uppercase">Organizer Module</p>
          <TournamentList tournaments={tournaments} />
        </div>
      ) : null}

      {isPlayer ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <p className="text-xs font-black tracking-widest text-indigo-300 uppercase">My Teams</p>
            <TeamList teams={teams} />
          </div>
          <div className="space-y-3">
            <p className="text-xs font-black tracking-widest text-indigo-300 uppercase">My Registrations</p>
            <RegistrationList registrations={registrations} />
          </div>
        </div>
      ) : null}

      {isScout ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <p className="text-xs font-black tracking-widest text-indigo-300 uppercase">Scout Lists</p>
            <ScoutListCollection scoutLists={scoutLists} />
          </div>
          <div className="space-y-3">
            <p className="text-xs font-black tracking-widest text-indigo-300 uppercase">
              Tournaments To Monitor
            </p>
            <TournamentList tournaments={tournaments} />
          </div>
        </div>
      ) : null}

      <details className="rounded-xl border border-white/10 bg-black/20 p-4">
        <summary className="cursor-pointer text-xs font-bold tracking-widest text-gray-400 uppercase">
          Advanced Console (Fallback)
        </summary>
        <p className="mt-3 text-xs text-gray-500">
          For edge-case operations, use the raw console below. Guided workflow actions above are preferred.
          See status in <Link href="/#support" className="underline">support notes</Link> and{" "}
          <span className="font-semibold">docs/plan.md</span>.
        </p>
        <div className="mt-4">
          <OperationsConsole
            teamOptions={teams.map((team) => ({ id: team.id, name: team.name }))}
            tournamentOptions={tournaments.map((tournament) => ({
              id: tournament.id,
              title: tournament.title,
              status: tournament.status,
            }))}
          />
        </div>
      </details>
    </section>
  );
}
