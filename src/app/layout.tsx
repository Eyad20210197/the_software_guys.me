import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Software Guys — Faster. Smarter. Software.",
  description: "We turn your idea into real software — faster and smarter.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
