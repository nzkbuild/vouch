import { redirect } from "next/navigation";

import { signOutAction } from "@/app/auth/actions";
import {
  type AppRole,
  type RegistrationSummary,
  type ScoutListSummary,
  type TeamSummary,
  type TournamentSummary,
  RoleWorkspace,
} from "@/components/dashboard/role-workspace";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createServerSupabaseClient>>;

function normalizeRole(value: string | null | undefined): AppRole {
  if (value === "organizer") return "organizer";
  if (value === "scout") return "scout";
  if (value === "admin") return "admin";
  return "player";
}

async function loadTeams(supabase: SupabaseServerClient, userId: string): Promise<TeamSummary[]> {
  const { data, error } = await supabase
    .from("teams")
    .select("id,name,slug,region,created_at")
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: false })
    .limit(8);
  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    region: row.region ?? "MY",
    createdAt: row.created_at,
  }));
}

async function loadTournaments(
  supabase: SupabaseServerClient,
  userId: string,
  role: AppRole,
): Promise<TournamentSummary[]> {
  let query = supabase
    .from("tournaments")
    .select("id,title,name,slug,status,starts_at,start_at,max_teams,slots_total,created_at")
    .order("created_at", { ascending: false })
    .limit(8);

  if (role === "organizer" || role === "admin") {
    query = query.or(`organizer_user_id.eq.${userId},organizer_id.eq.${userId}`);
  } else {
    query = query.neq("status", "draft");
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    title: row.title ?? row.name ?? "Untitled tournament",
    slug: row.slug ?? row.id,
    status: row.status ?? "unknown",
    startsAt: row.starts_at ?? row.start_at ?? null,
    maxTeams: row.max_teams ?? row.slots_total ?? null,
    createdAt: row.created_at,
  }));
}

async function loadRegistrations(
  supabase: SupabaseServerClient,
  userId: string,
): Promise<RegistrationSummary[]> {
  const { data, error } = await supabase
    .from("tournament_registrations")
    .select("id,tournament_id,team_id,status,created_at")
    .eq("submitted_by_user_id", userId)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    tournamentId: row.tournament_id,
    teamId: row.team_id,
    status: row.status ?? "pending",
    createdAt: row.created_at,
  }));
}

async function loadScoutLists(
  supabase: SupabaseServerClient,
  userId: string,
): Promise<ScoutListSummary[]> {
  const { data, error } = await supabase
    .from("scout_lists")
    .select("id,name,created_at")
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: false })
    .limit(8);
  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  }));
}

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth?mode=login&next=%2Fdashboard");
  }

  const { data: roleData } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  const role = normalizeRole(roleData?.role ?? null);

  const [teams, tournaments, registrations, scoutLists] = await Promise.all([
    loadTeams(supabase, user.id),
    loadTournaments(supabase, user.id, role),
    loadRegistrations(supabase, user.id),
    loadScoutLists(supabase, user.id),
  ]);

  return (
    <main className="hero-mesh min-h-screen px-6 py-20">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <section className="card-border-glow rounded-[2rem] bg-white/[0.03] p-8">
          <p className="mb-3 text-xs font-black tracking-widest text-indigo-400 uppercase">Dashboard</p>
          <h1 className="mb-3 text-3xl font-black tracking-tight uppercase">Welcome to VouchPlay</h1>
          <p className="mb-6 text-gray-400">
            Signed in as <span className="font-semibold text-white">{user.email}</span>
          </p>

          <form action={signOutAction}>
            <button
              type="submit"
              className="rounded-xl border border-white/15 px-6 py-3 text-sm font-bold transition-colors hover:bg-white/10"
            >
              Sign Out
            </button>
          </form>
        </section>

        <RoleWorkspace
          role={role}
          teams={teams}
          tournaments={tournaments}
          registrations={registrations}
          scoutLists={scoutLists}
        />
      </div>
    </main>
  );
}
