import type { Metadata } from "next";
import { IntelTool } from "@/components/intel-tool";
import { PageHead } from "@/components/ui";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = { title: getProject("intel").name };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-6 py-8">
      <PageHead slug="intel" />
      <IntelTool />
    </main>
  );
}
