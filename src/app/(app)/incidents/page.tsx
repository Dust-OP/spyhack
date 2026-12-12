import type { Metadata } from "next";
import { IncidentApp } from "@/components/incident-app";
import { PageTitle } from "@/components/shell/page-title";

export const metadata: Metadata = { title: "Incidents" };

export default function Incidents() {
  return (
    <>
      <PageTitle title="Incident review">Choose an incident, see what we still need to find out, then check the evidence before deciding how to respond.</PageTitle>
      <IncidentApp />
    </>
  );
}
