import Link from "next/link";

type SiteHeaderProps = {
  showMarketingLinks?: boolean;
};

export function SiteHeader({ showMarketingLinks = true }: SiteHeaderProps) {
  return (
    <nav className="glass-nav fixed z-[100] w-full">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center space-x-10">
          <Link href="/" className="group flex items-center space-x-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-xl font-black italic transition-transform group-hover:rotate-6">
              V
            </div>
            <span className="text-xl font-extrabold tracking-tighter uppercase">
              Vouch<span className="text-indigo-500">Play</span>
            </span>
          </Link>

          {showMarketingLinks ? (
            <div className="hidden items-center space-x-8 text-[13px] font-bold tracking-widest text-gray-400 uppercase lg:flex">
              <a href="#tournaments" className="transition-colors hover:text-white">
                Find Matches
              </a>
              <a href="#roles" className="transition-colors hover:text-white">
                Organizers
              </a>
              <a href="#scouts" className="transition-colors hover:text-white">
                Scouting
              </a>
              <a href="#support" className="transition-colors hover:text-white">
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
          <Link href="/auth?mode=login" className="text-sm font-bold text-gray-400 hover:text-white">
            Log In
          </Link>
          <Link
            href="/auth?mode=register"
            className="btn-primary rounded-full px-6 py-2.5 text-sm font-bold transition-all hover:scale-105"
          >
            Register Now
          </Link>
        </div>
      </div>
    </nav>
  );
}
