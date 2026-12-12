import type { Metadata } from "next";
import { ProjectPlaceholder } from "@/components/project-placeholder";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = { title: getProject("defence").name };

export default function Page() {
  return <ProjectPlaceholder slug="defence" />;
}
