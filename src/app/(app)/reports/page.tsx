import type { Metadata } from "next";
import { AddEvidence } from "@/components/add-evidence";
import { ReportEditor } from "@/components/report-editor";
import { PageTitle } from "@/components/shell/page-title";

export const metadata: Metadata = { title: "Reports" };

export default function Reports() {
  return (
    <>
      <PageTitle title="Reports">Everything we have been told, with a grade for each source. Changes here carry through to every incident.</PageTitle>
      <div className="space-y-5">
        <AddEvidence />
        <ReportEditor />
      </div>
    </>
  );
}
