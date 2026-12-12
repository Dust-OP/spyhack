import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SpyHack 2026",
  description: "Find the security incidents that matter, check what reports say about them and choose a safe response.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        {children}
      </body>
    </html>
  );
}
