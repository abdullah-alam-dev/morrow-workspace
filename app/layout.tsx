import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Morrow | Workspace manager",
  description: "A calm command center for focused teams.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
