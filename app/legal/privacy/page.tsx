import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader showMarketingLinks={false} />
      <main id="main-content" className="hero-mesh px-6 pt-36 pb-20">
        <article className="card-border-glow mx-auto max-w-4xl rounded-[2rem] bg-white/[0.03] p-8 md:p-12">
          <header className="mb-10 border-white/10 pb-6 border-b">
            <p className="text-xs font-black tracking-widest text-indigo-400 uppercase">Legal</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight uppercase">Privacy Policy</h1>
            <p className="mt-4 text-sm text-gray-400">Last updated: February 6, 2026</p>
          </header>

          <div className="space-y-8 text-sm leading-relaxed text-gray-300">
            <section>
              <h2 className="mb-3 text-lg font-bold text-white">1. Data We Collect</h2>
              <p>
                We collect account details, authentication metadata, tournament participation records,
                platform activity, and security telemetry required to operate VouchPlay safely.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">2. How We Use Data</h2>
              <p>
                We use data to provide platform features, secure user accounts, enforce tournament integrity,
                improve product performance, and communicate service-related updates.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">3. Sharing and Disclosure</h2>
              <p>
                We may share data with infrastructure and payment providers strictly for service delivery.
                We may disclose information where required by law or for abuse, fraud, and safety response.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">4. Retention and Security</h2>
              <p>
                We retain data only as long as needed for operational, legal, and fraud-prevention reasons.
                Security controls include authenticated access paths, abuse controls, and audit logging.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">5. Your Rights</h2>
              <p>
                Subject to applicable law, you may request access, correction, or deletion of your personal
                data. Requests can be submitted to privacy@vouchplay.app.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">6. International Operations</h2>
              <p>
                VouchPlay may process data across infrastructure regions used by approved service providers.
                We apply contractual and technical safeguards aligned with applicable requirements.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold text-white">7. Policy Updates</h2>
              <p>
                This policy may change as product capabilities or legal requirements evolve. Any material
                update will be posted on this page with a revised effective date.
              </p>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
