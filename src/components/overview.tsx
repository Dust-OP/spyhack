"use client";

import Link from "next/link";
import { Badge } from "@/components/ui-kit/badge";
import { buttonVariants } from "@/components/ui-kit/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui-kit/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui-kit/table";
import { analyse, type Incident } from "@/lib/detect";
import { withAi } from "@/lib/route";
import { incidentKey, openIncident, useCase } from "@/lib/use-case";
import { useReports } from "@/lib/use-reports";
import { AddEvidence } from "./add-evidence";
import { AlertChart } from "./alert-chart";

const HANDLING: Record<Incident["handling"], string> = {
  "Needs a person now": "border-critical text-critical",
  "Analyst review": "border-warning text-warning",
  "Keep on record": "border-border text-muted",
};

// Columns a phone has no room for. The incident page shows the same facts.
const wide = "hidden md:table-cell";

export function Overview() {
  const { log, checkReports, corrections, findings, raised } = useCase();
  const { reports } = useReports();
  const { events, alerts, incidents: found } = analyse(log, reports, checkReports, corrections, raised);
  const incidents = found.map((i) => withAi(i, findings[incidentKey(i)])).sort((a, b) => b.score - a.score);
  const held = incidents.flatMap((incident) => incident.actions.filter((a) => a.held).map((action) => ({ incident, action })));
  const open = (i: Incident) => () => openIncident(incidentKey(i));

  const figures = [
    { label: "Need a person now", value: incidents.filter((i) => i.handling === "Needs a person now").length, note: `of ${incidents.length} incidents`, urgent: true },
    { label: "Responses on hold", value: held.length, note: "until the evidence is better" },
    { label: "Alerts", value: alerts.length, note: `grouped into ${incidents.length} incidents` },
    { label: "Log lines read", value: events.length, note: `and ${reports.length} reports` },
  ];

  return (
    <div className="space-y-4">
      <AddEvidence />
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {figures.map((f) => (
          <Card key={f.label} size="sm">
            <CardContent>
              <dt className="text-sm text-muted">{f.label}</dt>
              <dd className={`mt-1 text-3xl font-semibold ${f.urgent && f.value ? "text-critical" : ""}`}>{f.value.toLocaleString("en-GB")}</dd>
              <dd className="text-xs text-muted">{f.note}</dd>
            </CardContent>
          </Card>
        ))}
      </dl>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader>
            <CardTitle><h2>Alerts over time</h2></CardTitle>
            <CardDescription>Point at a bar to see its alerts.</CardDescription>
          </CardHeader>
          <CardContent>
            {alerts.length ? <AlertChart alerts={alerts} from={events[0].time} to={events[events.length - 1].time} /> : <p className="text-muted">No alerts in this log.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle><h2>Responses on hold</h2></CardTitle>
            <CardDescription>Nobody can approve these yet.</CardDescription>
          </CardHeader>
          <CardContent>
            {held.length === 0 && <p className="text-muted">{checkReports ? "Nothing is on hold." : "Report checking is off, so nothing is held back."}</p>}
            <ul className="space-y-4">
              {held.map(({ incident, action }) => (
                <li key={`${incident.id}${action.id}`}>
                  <p className="font-medium">{action.title}</p>
                  <p className="mt-1 text-warning">{action.held}</p>
                  <Link href="/incidents" onClick={open(incident)} className="mt-1 inline-block text-muted underline underline-offset-2 hover:text-foreground">{incident.id}: {incident.title}</Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle><h2>Incidents by priority</h2></CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Incident</TableHead><TableHead>Handling</TableHead><TableHead className="text-right">Priority</TableHead>
                <TableHead className={wide}>Confidence</TableHead><TableHead className={wide}>Systems</TableHead><TableHead className={`${wide} text-right`}>Alerts</TableHead><TableHead className={wide}><span className="sr-only">Open</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incidents.map((i) => (
                <TableRow key={incidentKey(i)}>
                  <TableCell className="min-w-48 whitespace-normal"><span className="mr-2 font-mono text-xs text-lav">{i.id}</span><Link href="/incidents" onClick={open(i)} className="underline decoration-border underline-offset-4 hover:decoration-lav">{i.title}</Link></TableCell>
                  <TableCell><Badge variant="outline" className={HANDLING[i.handling]}>{i.handling}</Badge></TableCell>
                  <TableCell className="text-right tabular-nums">{i.score}</TableCell>
                  <TableCell className={wide}>{i.confidence}</TableCell>
                  <TableCell className={`${wide} font-mono text-xs`}>{i.hosts.join(", ")}</TableCell>
                  <TableCell className={`${wide} text-right tabular-nums`}>{i.alerts.length}</TableCell>
                  <TableCell className={`${wide} text-right`}><Link href="/incidents" onClick={open(i)} aria-label={`Review ${i.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Review</Link></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {!incidents.length && <p className="pt-4 text-muted">{events.length ? "The rules found nothing suspicious in this log." : "Add log lines or a log file above to find incidents."}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
