import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaySplit — Make every payday intentional",
  description: "Plan how your income is shared across the things that matter.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
