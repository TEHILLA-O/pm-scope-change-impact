import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { Shell } from "@/components/shell";
import { AppToaster } from "@/components/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { pageAccess } from "@/lib/access";
import { siteUrl } from "@/lib/site";
import { getDesk } from "@/lib/store";
import "./globals.css";

const sans = localFont({
  src: [
    { path: "./fonts/outfit-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/outfit-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/outfit-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-sans",
  display: "swap",
});
const serif = localFont({
  src: [
    { path: "./fonts/fraunces-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/fraunces-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/fraunces-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-serif",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: "Scope Change Impact Analysis",
      template: "%s · Harbor Pine",
    },
    description: "Evaluate a change request against scope, budget, resources, and timeline before approval.",
    openGraph: {
      title: "Scope Change Impact Analysis",
      description: "Evaluate a change request against scope, budget, resources, and timeline before approval.",
      siteName: "Harbor Pine",
      type: "website",
    },
  };
}

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const access = await pageAccess();
  let incoming = 0;
  try {
    incoming = (await getDesk()).requests({ status: "incoming" }).length;
  } catch {
    incoming = 0;
  }
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body className="font-sans text-ink antialiased">
        <TooltipProvider>
          <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-navy focus:px-3 focus:py-2 focus:text-white">
            Skip to content
          </a>
          <Shell incoming={incoming} access={{ mode: access.mode, role: access.role }}>
            <div id="content">{children}</div>
          </Shell>
          <AppToaster />
        </TooltipProvider>
      </body>
    </html>
  );
}
