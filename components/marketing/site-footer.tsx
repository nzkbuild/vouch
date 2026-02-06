import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-white/5 bg-[#030406] px-6 py-20 border-t">
      <div className="mx-auto max-w-7xl">
        <div className="mb-20 grid grid-cols-2 gap-12 md:grid-cols-4 lg:grid-cols-5">
          <div className="col-span-2 lg:col-span-2">
            <div className="mb-8 flex items-center space-x-2">
              <div className="flex h-8 w-8 items-center justify-center rounded bg-indigo-600 text-sm font-black italic">
                V
              </div>
              <span className="text-lg font-black tracking-tighter uppercase">VouchPlay</span>
            </div>
            <p className="mb-8 max-w-sm text-sm leading-relaxed font-medium text-gray-500">
              The premiere SaaS infrastructure empowering competitive MLBB in Southeast Asia.
              Verified by the community, built for the players.
            </p>
          </div>

          <div>
            <h5 className="mb-8 text-xs font-black tracking-widest text-white uppercase">Platform</h5>
            <ul className="space-y-4 text-sm font-medium text-gray-400">
              <li>
                <a href="#tournaments" className="transition-colors hover:text-white focus-visible:outline-none">
                  Find Matches
                </a>
              </li>
              <li>
                <a href="#roles" className="transition-colors hover:text-white focus-visible:outline-none">
                  Local Leaderboards
                </a>
              </li>
              <li>
                <a href="#scouts" className="transition-colors hover:text-white focus-visible:outline-none">
                  Scouting Hub
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="mb-8 text-xs font-black tracking-widest text-white uppercase">Resources</h5>
            <ul className="space-y-4 text-sm font-medium text-gray-400">
              <li>
                <a href="#support" className="transition-colors hover:text-white focus-visible:outline-none">
                  Organizer Kit
                </a>
              </li>
              <li>
                <Link href="/auth" className="transition-colors hover:text-white focus-visible:outline-none">
                  API Docs
                </Link>
              </li>
              <li>
                <a href="#support" className="transition-colors hover:text-white focus-visible:outline-none">
                  Tournament Rules
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="mb-8 text-xs font-black tracking-widest text-white uppercase">Company</h5>
            <ul className="space-y-4 text-sm font-medium text-gray-400">
              <li>
                <a href="#support" className="transition-colors hover:text-white focus-visible:outline-none">
                  About Vouch
                </a>
              </li>
              <li>
                <a href="#support" className="transition-colors hover:text-white focus-visible:outline-none">
                  Careers
                </a>
              </li>
              <li>
                <Link href="/legal/terms" className="transition-colors hover:text-white focus-visible:outline-none">
                  Legal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-white/5 pt-8 md:flex-row border-t">
          <p className="text-[10px] font-bold tracking-widest text-gray-500 uppercase">
            (c) 2026 VouchPlay Global. All rights reserved.
          </p>
          <div className="flex items-center space-x-6 text-[10px] font-bold tracking-widest text-gray-500 uppercase">
            <Link href="/legal/privacy" className="transition-colors hover:text-white focus-visible:outline-none">
              Privacy Policy
            </Link>
            <Link href="/legal/terms" className="transition-colors hover:text-white focus-visible:outline-none">
              Terms of Service
            </Link>
            <span className="text-indigo-500/50">Made in Malaysia</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
