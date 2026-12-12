export const projects = [
  {
    slug: "intel",
    challenge: "Side challenge: Intelligence Evolved",
    name: "Intelligence Analysis",
    summary: "Turn raw reports into entities, relationships and a sourced intelligence report.",
  },
  {
    slug: "verify",
    challenge: "Side challenge: No Time to Lie",
    name: "Information Verification",
    summary: "Check a claim against several sources and see the evidence for and against it.",
  },
  {
    slug: "defence",
    challenge: "Main challenge: NCSC AI3",
    name: "Cyber Defence",
    summary: "Group security alerts into incidents, rank them and review response options.",
  },
] as const;

export type ProjectSlug = (typeof projects)[number]["slug"];

export function getProject(slug: ProjectSlug) {
  return projects.find((p) => p.slug === slug)!;
}
