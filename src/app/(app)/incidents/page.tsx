import type { Metadata } from "next";
import { IncidentApp } from "@/components/incident-app";
import { PageTitle } from "@/components/shell/page-title";

export const metadata: Metadata = { title: "Incidents" };

export default function Incidents() {
  return (
    <>
      <PageTitle title="Incident review">Choose an incident to see the answer and what to do. The evidence behind it is one tab away.</PageTitle>
      <IncidentApp />
    </>
  );
}
