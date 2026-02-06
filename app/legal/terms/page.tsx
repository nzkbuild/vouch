import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export default function TermsPage() {
  return (
    <>
      <SiteHeader showMarketingLinks={false} />
      <main id="main-content" className="hero-mesh px-6 pt-36 pb-20">
        <article className="card-border-glow mx-auto max-w-4xl rounded-[2rem] bg-white/[0.03] p-8 md:p-12">
          <header className="mb-10 border-white/10 pb-6 border-b">
            <p className="text-xs font-black tracking-widest text-indigo-400 uppercase">Legal</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight uppercase">Terms of Service</h1>
            <p className="mt-4 text-sm text-gray-400">Last updated: February 6, 2026</p>
          </header>

          <div className="space-y-8 text-sm leading-relaxed text-gray-300">
            <section>
              <h2 className="mb-3 text-lg font-bold text-white">1. Acceptance of Terms</h2>
              <p>
                By accessing or using VouchPlay, you agree to these Terms and to applicable tournament,
                community, and platform rules. If you do not agree, you must stop using the service.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">2. Accounts and Eligibility</h2>
              <p>
                You are responsible for account security and all activity under your account. Organizer and
                scout capabilities may require additional verification by VouchPlay.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">3. Platform Rules and Fair Play</h2>
              <p>
                Cheating, match manipulation, harassment, or abuse of tournament operations is prohibited.
                VouchPlay may suspend accounts, remove content, or disqualify participants for violations.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">4. Organizer Responsibilities</h2>
              <p>
                Organizers are responsible for accurate tournament information, timely updates, and lawful
                prize handling. VouchPlay may enforce platform standards where organizer behavior risks users
                or platform trust.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">5. Billing and Paid Features</h2>
              <p>
                Paid plans, billing cycles, and renewal conditions are presented during checkout. Access to
                paid features may be limited or revoked for failed payments or account violations.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">6. Limitation of Liability</h2>
              <p>
                VouchPlay is provided on an &quot;as is&quot; basis. To the maximum extent permitted by law,
                VouchPlay disclaims indirect and consequential damages resulting from service use.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">7. Updates and Contact</h2>
              <p>
                We may update these Terms as the product evolves. Material changes will be published on this
                page. For legal inquiries, contact: legal@vouchplay.app.
              </p>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
