import { redirect } from "next/navigation";

import { signOutAction } from "@/app/auth/actions";
import { OperationsConsole } from "@/components/dashboard/operations-console";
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
    <main className="hero-mesh min-h-screen px-6 py-20">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <section className="card-border-glow rounded-[2rem] bg-white/[0.03] p-8">
          <p className="mb-3 text-xs font-black tracking-widest text-indigo-400 uppercase">
            Protected Route
          </p>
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

        <OperationsConsole />
      </div>
    </main>
  );
}
