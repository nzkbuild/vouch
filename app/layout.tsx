import type { Metadata } from "next";

import { getAppRuntimeEnv } from "@/lib/supabase/env";

import "./globals.css";

getAppRuntimeEnv();

export const metadata: Metadata = {
  metadataBase: new URL("https://vouchplay.app"),
  title: "VouchPlay | The Competitive Standard for MLBB Malaysia",
  description:
    "The ultimate infrastructure for Malaysian MLBB. Join verified tournaments, track your career stats, and get scouted by professional teams.",
  openGraph: {
    title: "VouchPlay",
    description:
      "Join verified tournaments, track your career stats, and get scouted by pro teams.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="antialiased">{children}</body>
    </html>
  );
}
