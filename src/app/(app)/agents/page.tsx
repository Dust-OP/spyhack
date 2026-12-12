import type { Metadata } from "next";
import { Agents } from "@/components/agents";
import { PageTitle } from "@/components/shell/page-title";

export const metadata: Metadata = { title: "Agents" };

export default function AgentsPage() {
  return (
    <>
      <PageTitle title="Agents">Give an agent a question. It keeps looking for evidence, changes its mind when the evidence does, and leaves every decision to you.</PageTitle>
      <Agents />
    </>
  );
}
