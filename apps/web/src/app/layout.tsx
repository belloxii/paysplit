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
      <body><NumberInputGuard />{children}</body>
    </html>
  );
}
