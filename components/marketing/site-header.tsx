import Link from "next/link";

import { TrackedLink } from "@/components/analytics/tracked-link";

type SiteHeaderProps = {
  showMarketingLinks?: boolean;
};

export function SiteHeader({ showMarketingLinks = true }: SiteHeaderProps) {
  return (
    <header className="glass-nav fixed z-[100] w-full">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <nav aria-label="Primary" className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center space-x-10">
          <Link href="/" aria-label="VouchPlay home" className="group flex items-center space-x-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-xl font-black italic transition-transform group-hover:rotate-6">
              V
            </div>
            <span className="text-xl font-extrabold tracking-tighter uppercase">
              Vouch<span className="text-indigo-500">Play</span>
            </span>
          </Link>

          {showMarketingLinks ? (
            <div className="hidden items-center space-x-8 text-[13px] font-bold tracking-widest text-gray-300 uppercase lg:flex">
              <a href="#tournaments" className="transition-colors hover:text-white focus-visible:outline-none">
                Find Matches
              </a>
              <a href="#roles" className="transition-colors hover:text-white focus-visible:outline-none">
                Organizers
              </a>
              <a href="#scouts" className="transition-colors hover:text-white focus-visible:outline-none">
                Scouting
              </a>
              <a href="#support" className="transition-colors hover:text-white focus-visible:outline-none">
                Support
              </a>
            </div>
          ) : (
            <div className="hidden text-[13px] font-bold tracking-widest text-gray-500 uppercase lg:block">
              Secure Auth
            </div>
          )}
        </div>

        <div className="flex items-center space-x-6">
          <Link
            href="/auth?mode=login"
            className="text-sm font-bold text-gray-300 transition-colors hover:text-white focus-visible:outline-none"
          >
            Log In
          </Link>
          <TrackedLink
            href="/auth?mode=register"
            eventName="landing_cta_click"
            eventProperties={{ cta: "header_register_now", placement: "header" }}
            className="btn-primary rounded-full px-6 py-2.5 text-sm font-bold transition-all hover:scale-105 focus-visible:outline-none"
          >
            Register Now
          </TrackedLink>
        </div>
      </nav>
    </header>
  );
}
