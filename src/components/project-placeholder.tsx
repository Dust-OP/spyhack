import { getProject, type ProjectSlug } from "@/lib/projects";

export function ProjectPlaceholder({ slug }: { slug: ProjectSlug }) {
  const project = getProject(slug);
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <p className="text-sm text-accent">{project.challenge}</p>
      <h1 className="mt-2 text-3xl font-semibold">{project.name}</h1>
      <p className="mt-3 max-w-2xl text-muted">{project.summary}</p>
      <p className="mt-8 rounded border border-border bg-panel p-4 text-sm text-muted">
        In development.
      </p>
    </main>
  );
}
