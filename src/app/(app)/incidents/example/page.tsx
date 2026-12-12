import type { Metadata } from "next";
import { PageTitle } from "@/components/shell/page-title";
import { WorkedCase } from "@/components/worked-case";

export const metadata: Metadata = { title: "Worked example" };

export default function Example() {
  return (
    <>
      <PageTitle title="One case, from start to finish">How the platform took a company from “our files are locked” to a safe response, in seven stages.</PageTitle>
      <WorkedCase />
    </>
  );
}
