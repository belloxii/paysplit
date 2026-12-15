import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./workspace-overrides.css";
import { NumberInputGuard } from "../components/ui/number-input-guard";

export const metadata: Metadata = {
  title: "PaySplit — Make every payday intentional",
  description: "Plan how your income is shared across the things that matter.",
  applicationName: "PaySplit",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "PaySplit",
    statusBarStyle: "default",
  },
};


export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Loaded here, not with a CSS @import, so the font stylesheet downloads in parallel
            with the app CSS instead of after it. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- root layout: applies to every page */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body><NumberInputGuard />{children}</body>
    </html>
  );
}
