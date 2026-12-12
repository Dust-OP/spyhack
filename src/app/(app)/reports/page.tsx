import type { Metadata } from "next";
import { ReportEditor } from "@/components/report-editor";
import { PageTitle } from "@/components/shell/page-title";

export const metadata: Metadata = { title: "Reports" };

export default function Reports() {
  return (
    <>
      <PageTitle title="Reports">Everything we have been told, with a grade for each source. Changes here carry through to every incident.</PageTitle>
      <ReportEditor />
    </>
  );
}
