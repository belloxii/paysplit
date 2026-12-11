import type { Metadata } from "next";
import "./globals.css";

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


import type { ReactNode } from "react";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
