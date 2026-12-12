import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "CyberSight 2026", template: "%s | CyberSight 2026" },
  description: "Find the security incidents that matter, check what reports say about them and choose a safe response.",
};

// Runs before the page is drawn, so a saved light theme does not flash dark first.
const applyTheme = `try{if(localStorage.getItem("spyhack-theme")==="light")document.documentElement.dataset.theme="light"}catch{}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`h-full antialiased ${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: applyTheme }} /></head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">{children}</body>
    </html>
  );
}
