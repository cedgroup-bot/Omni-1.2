import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Omni 1.2 — Your private AI workspace",
  description: "A multi-user AI workspace with individual accounts and private user data.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
