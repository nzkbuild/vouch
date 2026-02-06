import { AuthShell } from "@/components/auth/auth-shell";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

type AuthPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function toSingleValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const params = await searchParams;
  const mode = toSingleValue(params.mode) === "register" ? "register" : "login";
  const error = toSingleValue(params.error);
  const success = toSingleValue(params.success);

  return (
    <>
      <SiteHeader showMarketingLinks={false} />
      <AuthShell initialMode={mode} error={error} success={success} />
      <SiteFooter />
    </>
  );
}
