import type { Metadata } from "next";
import { ProjectPlaceholder } from "@/components/project-placeholder";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = { title: getProject("intel").name };

export default function Page() {
  return <ProjectPlaceholder slug="intel" />;
}
