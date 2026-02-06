import Image from "next/image";

import { TrackedLink } from "@/components/analytics/tracked-link";

export function LandingPage() {
  return (
    <main id="main-content">
      <section className="hero-mesh relative px-6 pt-44 pb-32">
        <div className="mx-auto max-w-7xl">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <div>
              <div className="mb-8 inline-flex items-center space-x-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs font-bold tracking-widest text-indigo-400 uppercase">
                <span aria-hidden className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
                </span>
                <span>Now Live in Malaysia</span>
              </div>

              <h1 className="mb-8 text-6xl leading-[0.9] font-black tracking-tighter lg:text-8xl">
                THE ARENA <br />
                FOR THE{" "}
                <span className="bg-gradient-to-r from-indigo-400 to-pink-500 bg-clip-text text-transparent uppercase">
                  Next Pro.
                </span>
              </h1>

              <p className="mb-12 max-w-xl text-lg leading-relaxed font-medium text-gray-400 md:text-xl">
                The ultimate infrastructure for Malaysian MLBB. Join verified tournaments, track your
                career stats, and get scouted by professional teams.
              </p>

              <div className="flex flex-wrap gap-5">
                <a
                  href="#tournaments"
                  className="btn-primary flex items-center space-x-3 rounded-2xl px-10 py-4 text-base font-extrabold transition-all hover:brightness-110 focus-visible:outline-none"
                >
                  <span>Browse Tournaments</span>
                  <svg aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                </a>
                <TrackedLink
                  href="/auth?mode=register"
                  eventName="landing_cta_click"
                  eventProperties={{ cta: "hero_host_major", placement: "hero" }}
                  className="rounded-2xl border border-white/10 px-10 py-4 text-base font-bold transition-all hover:bg-white/5 focus-visible:outline-none"
                >
                  Host a Major
                </TrackedLink>
              </div>

              <div className="mt-16 border-white/5 pt-8 border-t">
                <p className="mb-6 text-[10px] font-black tracking-[0.2em] text-gray-500 uppercase">
                  In Collaboration with local communities
                </p>
                <div className="flex flex-wrap gap-8 opacity-40 transition-all hover:grayscale-0 grayscale">
                  <div className="h-6 w-24 rounded bg-white/20" />
                  <div className="h-6 w-28 rounded bg-white/20" />
                  <div className="h-6 w-20 rounded bg-white/20" />
                </div>
              </div>
            </div>

            <div className="relative hidden lg:block">
              <div className="animate-float relative z-10">
                <div className="card-border-glow overflow-hidden rounded-3xl bg-white/[0.03] p-4 backdrop-blur-3xl">
                  <div className="mb-6 flex items-center justify-between px-2">
                    <div className="flex space-x-1.5">
                      <div className="h-3 w-3 rounded-full bg-red-500/50" />
                      <div className="h-3 w-3 rounded-full bg-yellow-500/50" />
                      <div className="h-3 w-3 rounded-full bg-green-500/50" />
                    </div>
                    <div className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">
                      Player Profile: Vouch_Master
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex h-32 items-end rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 p-4">
                      <div className="flex items-center space-x-3">
                        <div className="h-12 w-12 rounded-full border-2 border-white/10 bg-indigo-500" />
                        <div>
                          <div className="text-sm font-bold tracking-tight text-white">Mythical Glory 120*</div>
                          <div className="text-[10px] text-gray-400">Top 1% Malaysia (Selangor)</div>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                        <div className="text-[10px] font-bold text-gray-500 uppercase">Win Rate</div>
                        <div className="text-xl font-bold text-indigo-400">72.4%</div>
                      </div>
                      <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                        <div className="text-[10px] font-bold text-gray-500 uppercase">Tournaments</div>
                        <div className="text-xl font-bold text-pink-400">14</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -top-20 -right-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-[100px]" />
            </div>
          </div>
        </div>
      </section>

      <section id="tournaments" className="defer-section relative border-white/5 bg-[#080a0f] py-32 border-y">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-16 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="mb-4 text-4xl font-black tracking-tight uppercase italic">Next Battles</h2>
              <p className="font-medium text-gray-400">Real-time matchmaking for teams of all levels.</p>
            </div>
            <div className="flex rounded-2xl border border-white/5 bg-white/[0.03] p-1.5">
              <button
                type="button"
                className="tab-active rounded-xl px-6 py-2.5 text-xs font-black tracking-tighter uppercase transition-all"
              >
                Major Events
              </button>
              <button
                type="button"
                className="rounded-xl px-6 py-2.5 text-xs font-black tracking-tighter text-gray-500 uppercase transition-all hover:text-white"
              >
                Weekly Scrims
              </button>
              <button
                type="button"
                className="rounded-xl px-6 py-2.5 text-xs font-black tracking-tighter text-gray-500 uppercase transition-all hover:text-white"
              >
                Community
              </button>
            </div>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <div className="card-border-glow group overflow-hidden rounded-[2rem] bg-white/[0.02]">
              <div className="relative h-56 overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800"
                  alt="Selangor Cup"
                  fill
                  loading="lazy"
                  quality={70}
                  sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0 grayscale"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080a0f] to-transparent" />
                <div className="absolute top-6 left-6 flex space-x-2">
                  <span className="rounded-full border border-green-500/30 bg-green-500/20 px-3 py-1 text-[10px] font-black tracking-widest text-green-400 uppercase">
                    Open
                  </span>
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black tracking-widest text-white uppercase">
                    5v5 Draft
                  </span>
                </div>
              </div>

              <div className="relative z-10 -mt-10 p-8">
                <div className="mb-2 flex items-center space-x-2 text-[10px] font-black tracking-[0.2em] text-indigo-400 uppercase">
                  <svg aria-hidden className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                  </svg>
                  <span>Selangor State Division</span>
                </div>
                <h3 className="mb-6 text-2xl font-extrabold tracking-tight">Kuala Lumpur Open Series</h3>

                <div className="mb-8 grid grid-cols-2 gap-6">
                  <div>
                    <div className="mb-1 text-[10px] font-black tracking-widest text-gray-500 uppercase">
                      Prize Pool
                    </div>
                    <div className="text-xl font-bold italic text-white">RM 15,000</div>
                  </div>
                  <div>
                    <div className="mb-1 text-[10px] font-black tracking-widest text-gray-500 uppercase">
                      Slots Fill
                    </div>
                    <div className="text-xl font-bold italic text-white">48 / 64</div>
                  </div>
                </div>

                <div className="mb-8 h-1 w-full overflow-hidden rounded-full bg-white/5">
                  <div className="h-full w-[75%] bg-indigo-500" style={{ boxShadow: "0 0 10px #6366f1" }} />
                </div>

                <TrackedLink
                  href="/auth?mode=register"
                  eventName="landing_cta_click"
                  eventProperties={{ cta: "tournament_join", placement: "tournaments_section" }}
                  className="block w-full rounded-xl border border-indigo-500/30 py-4 text-center text-xs font-black tracking-widest text-indigo-400 uppercase transition-all hover:bg-indigo-500 hover:text-white focus-visible:outline-none"
                >
                  Join Tournament
                </TrackedLink>
              </div>
            </div>

            <div className="card-border-glow group overflow-hidden rounded-[2rem] bg-white/[0.02] opacity-80">
              <div className="relative h-56 overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=800"
                  alt="Johor League"
                  fill
                  loading="lazy"
                  quality={70}
                  sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0 grayscale"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080a0f] to-transparent" />
                <div className="absolute top-6 left-6 flex space-x-2">
                  <span className="rounded-full border border-pink-500/30 bg-pink-500/20 px-3 py-1 text-[10px] font-black tracking-widest text-pink-400 uppercase">
                    Invitational
                  </span>
                </div>
              </div>

              <div className="relative z-10 -mt-10 p-8">
                <div className="mb-2 flex items-center space-x-2 text-[10px] font-black tracking-[0.2em] text-pink-400 uppercase">
                  <span>University Cup Series</span>
                </div>
                <h3 className="mb-6 text-2xl font-extrabold tracking-tight">Johor Student League S4</h3>

                <div className="mb-8 grid grid-cols-2 gap-6">
                  <div>
                    <div className="mb-1 text-[10px] font-black tracking-widest text-gray-500 uppercase">
                      Prize Pool
                    </div>
                    <div className="text-xl font-bold italic text-white">RM 5,000</div>
                  </div>
                  <div>
                    <div className="mb-1 text-[10px] font-black tracking-widest text-gray-500 uppercase">
                      Slots Fill
                    </div>
                    <div className="text-xl font-bold italic text-white">12 / 16</div>
                  </div>
                </div>

                <div className="mb-8 h-1 w-full overflow-hidden rounded-full bg-white/5">
                  <div className="h-full w-[75%] bg-pink-500" />
                </div>

                <TrackedLink
                  href="/auth?mode=register"
                  eventName="landing_cta_click"
                  eventProperties={{ cta: "tournament_view_details", placement: "tournaments_section" }}
                  className="block w-full rounded-xl border border-pink-500/30 py-4 text-center text-xs font-black tracking-widest text-pink-400 uppercase transition-all hover:bg-pink-500 hover:text-white focus-visible:outline-none"
                >
                  View Details
                </TrackedLink>
              </div>
            </div>

            <div className="card-border-glow flex flex-col items-center justify-center rounded-[2.5rem] border border-indigo-500/20 border-dashed bg-indigo-600/5 p-10 text-center">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500/10">
                <svg aria-hidden className="h-8 w-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <h3 className="mb-4 text-2xl font-black tracking-tighter uppercase">Instant Matchmaking</h3>
              <p className="mb-8 text-sm font-medium text-gray-500">
                Do not wait for a tournament. Find a team to scrim against right now in the Malaysian
                lobby.
              </p>
              <TrackedLink
                href="/auth?mode=register"
                eventName="landing_cta_click"
                eventProperties={{ cta: "start_scrim", placement: "tournaments_section" }}
                className="rounded-full bg-white px-8 py-3 text-xs font-black tracking-widest text-black uppercase transition-all hover:scale-105 focus-visible:outline-none"
              >
                Start Scrim
              </TrackedLink>
            </div>
          </div>
        </div>
      </section>

      <section id="roles" className="defer-section px-6 py-32">
        <div className="mx-auto max-w-7xl">
          <div className="mb-20 text-center">
            <h2 className="mb-6 text-5xl font-black tracking-tighter uppercase italic">Your Path To Glory</h2>
            <div className="gaming-gradient mx-auto h-1 w-20 rounded-full" />
          </div>

          <div className="grid gap-12 md:grid-cols-3">
            <div className="group relative pt-12">
              <div className="absolute top-0 left-0 -z-10 text-7xl font-black tracking-tighter text-white/[0.02]">
                01
              </div>
              <div className="card-border-glow rounded-[3rem] bg-white/[0.01] p-10 transition-all duration-500 group-hover:bg-white/[0.03]">
                <div className="mb-8">
                  <span className="text-xs font-black tracking-[0.3em] text-indigo-400 uppercase">
                    Join the fight
                  </span>
                  <h4 className="mt-2 text-3xl font-extrabold tracking-tight">Competitive Players</h4>
                </div>
                <p className="mb-8 leading-relaxed font-medium text-gray-500">
                  Build your digital resume. Every win in VouchPlay increases your regional rating and
                  visibility to professional coaches.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3 text-xs font-bold text-gray-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                    <span>Verified Tournament Access</span>
                  </div>
                  <div className="flex items-center space-x-3 text-xs font-bold text-gray-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                    <span>Stat Tracking and Heatmaps</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="group relative pt-12">
              <div className="absolute top-0 left-0 -z-10 text-7xl font-black tracking-tighter text-white/[0.02]">
                02
              </div>
              <div className="card-border-glow scale-105 rounded-[3rem] border border-indigo-500/20 bg-indigo-600/10 p-10 transition-all duration-500 group-hover:bg-indigo-600/20">
                <div className="mb-8">
                  <span className="text-xs font-black tracking-[0.3em] text-pink-400 uppercase">
                    Rule the arena
                  </span>
                  <h4 className="mt-2 text-3xl font-extrabold tracking-tight">Tournament Organizers</h4>
                </div>
                <p className="mb-8 leading-relaxed font-medium text-white/80">
                  Professional management software. From bracket generation to automatic result
                  verification and secure prize distribution.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3 text-xs font-bold text-white/60">
                    <span className="h-1.5 w-1.5 rounded-full bg-pink-500" />
                    <span>Escrow-Protected Prize Pools</span>
                  </div>
                  <div className="flex items-center space-x-3 text-xs font-bold text-white/60">
                    <span className="h-1.5 w-1.5 rounded-full bg-pink-500" />
                    <span>MPL-Standard Bracket Tools</span>
                  </div>
                </div>
              </div>
            </div>

            <div id="scouts" className="group relative pt-12">
              <div className="absolute top-0 left-0 -z-10 text-7xl font-black tracking-tighter text-white/[0.02]">
                03
              </div>
              <div className="card-border-glow rounded-[3rem] bg-white/[0.01] p-10 transition-all duration-500 group-hover:bg-white/[0.03]">
                <div className="mb-8">
                  <span className="text-xs font-black tracking-[0.3em] text-yellow-400 uppercase">
                    Find talent
                  </span>
                  <h4 className="mt-2 text-3xl font-extrabold tracking-tight">Professional Scouts</h4>
                </div>
                <p className="mb-8 leading-relaxed font-medium text-gray-500">
                  Skip trial-and-error. Filter players by hero pool, win rates, and consistency across
                  Malaysian state-level tournaments.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3 text-xs font-bold text-gray-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
                    <span>AI-Powered Talent Matching</span>
                  </div>
                  <div className="flex items-center space-x-3 text-xs font-bold text-gray-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
                    <span>Direct Recruiter Dashboard</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="support" className="defer-section px-6 py-32">
        <div className="group relative mx-auto max-w-7xl">
          <div className="absolute -inset-1 rounded-[4rem] bg-gradient-to-r from-indigo-500 to-pink-500 opacity-25 blur transition duration-1000 group-hover:opacity-50" />
          <div className="relative overflow-hidden rounded-[3.5rem] bg-[#0b0e14] p-12 lg:p-24">
            <div className="max-w-2xl">
              <h2 className="mb-8 text-5xl leading-tight font-black tracking-tighter lg:text-7xl">
                THE FUTURE OF MALAYSIAN{" "}
                <span className="bg-gradient-to-r from-indigo-400 to-pink-500 bg-clip-text text-transparent italic">
                  ESPORTS
                </span>{" "}
                IS HERE.
              </h2>
              <p className="mb-12 text-lg font-medium text-gray-400">
                Join 12,000+ players already carving their names in the Land of Dawn.
              </p>
              <div className="flex flex-col gap-6 sm:flex-row">
                <TrackedLink
                  href="/auth?mode=register"
                  eventName="landing_cta_click"
                  eventProperties={{ cta: "claim_your_tag", placement: "support_section" }}
                  className="btn-primary rounded-2xl px-12 py-5 text-center text-sm font-black tracking-widest uppercase transition-all hover:scale-105 focus-visible:outline-none"
                >
                  Claim Your Tag
                </TrackedLink>
                <div className="flex items-center space-x-4 px-6 text-gray-500">
                  <div className="flex -space-x-3">
                    <div className="h-10 w-10 rounded-full border-2 border-[#0b0e14] bg-indigo-600" />
                    <div className="h-10 w-10 rounded-full border-2 border-[#0b0e14] bg-pink-600" />
                    <div className="h-10 w-10 rounded-full border-2 border-[#0b0e14] bg-purple-600" />
                  </div>
                  <span className="text-xs font-bold tracking-widest uppercase">
                    + 40 New Signups Today
                  </span>
                </div>
              </div>
            </div>

            <div className="gaming-gradient absolute top-1/2 right-[-10%] hidden h-[120%] w-[40%] -translate-y-1/2 rounded-full opacity-10 blur-[120px] lg:block" />
          </div>
        </div>
      </section>
    </main>
  );
}
