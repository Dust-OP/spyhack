import Link from "next/link";
import { projects } from "@/lib/projects";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-6 py-10">
      <h1 className="text-3xl font-semibold">From raw reports to a defended decision</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Three tools that share one evidence format. Each works alone, and each can feed the next.
      </p>
      <ol className="mt-8 grid gap-4 md:grid-cols-3">
        {projects.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/${p.slug}`}
              className="block h-full rounded border border-border bg-panel p-5 hover:border-accent focus-visible:outline-2 focus-visible:outline-accent"
            >
              <p className="text-xs text-accent">{p.challenge}</p>
              <h2 className="mt-2 text-lg font-medium">{p.name}</h2>
              <p className="mt-2 text-sm text-muted">{p.summary}</p>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
