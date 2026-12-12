"use client";

import { useState } from "react";
import type { Report } from "@/lib/case";
import { ENTITY_TYPES, extractGraph, type EntityType } from "@/lib/entities";
import { IntelGraph } from "./intel-graph";
import { ReportEditor } from "./report-editor";
import { Panel } from "./ui";

const PLURAL: Record<EntityType, string> = {
  address: "Addresses", host: "Hosts", account: "Accounts", organisation: "Organisations", domain: "Domains", vulnerability: "Vulnerabilities", person: "People", place: "Places",
};

export function ReportsStep({ related }: { related: Report[] }) {
  const [types, setTypes] = useState<EntityType[]>([...ENTITY_TYPES]);
  const { entities, links } = extractGraph(related, types);

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_380px]">
      <Panel title="Links found in reports about this incident">
        {related.length === 0 ? (
          <p className="text-muted">No report mentions the addresses, accounts or hosts in this incident.</p>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted">From {related.map((r) => `${r.id} ${r.title}`).join(", ")}.</p>
            <fieldset className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
              <legend className="sr-only">Show in the graph</legend>
              {ENTITY_TYPES.map((t) => (
                <label key={t} className="flex items-center gap-2">
                  <input type="checkbox" className="accent-accent" checked={types.includes(t)} onChange={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])} />
                  {PLURAL[t]}
                </label>
              ))}
            </fieldset>
            {entities.length ? <IntelGraph entities={entities} links={links} /> : <p className="text-muted">Nothing to show. Turn on more types.</p>}
          </>
        )}
      </Panel>
      <ReportEditor />
    </div>
  );
}
