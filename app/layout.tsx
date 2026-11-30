import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Outfit } from "next/font/google";
import { Shell } from "@/components/shell";
import { AppToaster } from "@/components/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getDesk } from "@/lib/store";
import "./globals.css";

const sans = Outfit({ subsets: ["latin"], variable: "--font-sans", weight: ["400", "500", "600"] });
const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif" });

export const metadata: Metadata = {
  title: "Scope Change Impact Analysis",
  description: "Evaluate a change request against scope, budget, resources, and timeline before approval.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: ReactNode }) {
  const incoming = getDesk().requests({ status: "incoming" }).length;
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body className="font-sans text-ink antialiased">
        <TooltipProvider>
          <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-navy focus:px-3 focus:py-2 focus:text-white">
            Skip to content
          </a>
          <Shell incoming={incoming}>
            <div id="content">{children}</div>
          </Shell>
          <AppToaster />
        </TooltipProvider>
      </body>
    </html>
  );
}
