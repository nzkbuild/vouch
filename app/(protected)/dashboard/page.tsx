import { redirect } from "next/navigation";

import { signOutAction } from "@/app/auth/actions";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth?mode=login&next=%2Fdashboard");
  }

  return (
    <main className="hero-mesh flex min-h-screen items-center justify-center px-6 py-20">
      <div className="card-border-glow w-full max-w-xl rounded-[2rem] bg-white/[0.03] p-10">
        <p className="mb-3 text-xs font-black tracking-widest text-indigo-400 uppercase">Protected Route</p>
        <h1 className="mb-4 text-4xl font-black tracking-tight uppercase">Welcome to VouchPlay</h1>
        <p className="mb-8 text-gray-400">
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
      </div>
    </main>
  );
}
