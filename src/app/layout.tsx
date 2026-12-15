import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Omni 1.2 — Your AI workspace",
  description: "A unified workspace for people, administration, and multiple AI models.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
