import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import { projects } from "@/lib/projects";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "SpyHack 2026", template: "%s | SpyHack 2026" },
  description: "Intelligence analysis, information verification and cyber defence tools.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <header className="border-b border-border bg-panel">
          <nav className="mx-auto flex max-w-[1400px] flex-wrap gap-x-6 gap-y-2 px-6 py-3 text-sm">
            <Link href="/" className="font-medium">
              SpyHack 2026
            </Link>
            {projects.map((p) => (
              <Link key={p.slug} href={`/${p.slug}`} className="text-muted hover:text-foreground">
                {p.name}
              </Link>
            ))}
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
