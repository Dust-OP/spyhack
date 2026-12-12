import type { Report } from "./case.ts";
import type { Incident } from "./detect.ts";
import { checkClaim, type Corrections } from "./verify.ts";

// Starts each incident from a question and works out which parts are still open. Code
// decides this from the logs and reports, so the plan changes when the evidence does.
// The idea of scoring gaps, missing above thin, comes from Forkei/worldgraph.

export type Status = "Answered" | "Partly answered" | "Conflicting" | "Not answered";
export type Need = {
  id: string;
  question: string;
  status: Status;
  found: string;
  /** Where the answer came from: report ids, or "logs". */
  from: string[];
  /** The next thing to find out, unless it is answered. */
  next?: string;
  priority: 1 | 2 | 3;
};

export const defaultQuestion = (i: Pick<Incident, "title">) => `Is "${i.title}" a real attack, and what is safe to do about it?`;

const GAP = { "Not answered": 1.4, Conflicting: 1.2, "Partly answered": 1, Answered: 0 };
const list = (ids: string[]) => ids.join(" and ");

export function planFor(incident: Incident, reports: Report[], extra: string[] = [], corrections: Corrections = {}): Need[] {
  const { hosts, users, missing, confidence } = incident;
  const techniques = new Set(incident.alerts.map((a) => a.technique.id.split(".")[0]));
  const serious = incident.alerts.some((a) => a.severity >= 3);
  const alert = (id: string) => incident.alerts.find((a) => a.technique.id.startsWith(id));
  const needs: Need[] = [];

  // Always ask for the harmless explanation first.
  const known = incident.actions.filter((a) => a.ownedBy);
  const confirmed = incident.excuses.filter((x) => x.confirmedBy.length);
  if (confirmed.length)
    needs.push({ id: "harmless", priority: 3, question: "Could this be harmless?", status: "Conflicting", from: ["logs", ...confirmed.flatMap((x) => x.confirmedBy)], found: `${list(confirmed.flatMap((x) => x.confirmedBy))} mentions ${confirmed[0].change}, but the logs show an attack pattern.`, next: `Ask the owner of ${hosts[0]} exactly what ${confirmed[0].change} covered.` });
  else if (serious)
    needs.push({ id: "harmless", priority: 3, question: "Could this be harmless?", status: confidence === "High" ? "Answered" : "Partly answered", from: ["logs"], found: `Unlikely. ${incident.confidenceWhy}`, next: confidence === "High" ? undefined : `Get the logs that are missing, or ask the owner of ${hosts[0]} whether this was expected.` });
  else if (known.length)
    needs.push({ id: "harmless", priority: 3, question: "Could this be harmless?", status: "Answered", from: known[0].ownedBy ?? [], found: `Probably. ${list(known[0].ownedBy ?? [])} lists ${known[0].title.replace("Block ", "")} as a company system.` });
  else
    needs.push({ id: "harmless", priority: 3, question: "Could this be harmless?", status: "Partly answered", from: ["logs"], found: "Nothing serious in the logs, but nobody has confirmed it was expected.", next: `Ask the owner of ${hosts[0]} whether this was expected.` });

  for (const ip of incident.ips.filter((x) => !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x))) {
    const match = incident.intel.find((m) => m.ip === ip);
    const base = { id: `who-${ip}`, priority: 2 as const, question: `Is ${ip} an attacker?` };
    if (!match) needs.push({ ...base, status: "Not answered", from: [], found: "No report calls this address hostile.", next: `Look for a report about ${ip}, for example from a partner or a threat feed.` });
    else if (match.verdict === "Supported") needs.push({ ...base, status: "Answered", from: match.reports, found: `Yes. ${list(match.reports)} ${match.reports.length > 1 ? "support" : "supports"} it.` });
    else if (match.verdict === "Contradicted") needs.push({ ...base, status: "Answered", from: match.against, found: `No. ${list(match.against)} contradicts the claim${match.reports.length ? ` in ${list(match.reports)}` : ""}.` });
    else if (match.verdict === "Disputed") needs.push({ ...base, status: "Conflicting", from: [...match.reports, ...match.against], found: `${list(match.reports)} says yes, ${list(match.against)} says no.`, next: "Find a third source that does not rely on either of them." });
    else needs.push({ ...base, status: "Partly answered", from: match.reports, found: `Only ${list(match.reports) || "a weak report"} says so.`, next: "Find a second independent source, or one graded A or B." });
  }

  if (serious) {
    const taken = alert("T1078");
    needs.push(
      taken && taken.severity >= 3
        ? { id: "entry", priority: 2, question: "How did they get in?", status: "Answered", from: ["logs"], found: taken.why }
        : { id: "entry", priority: 2, question: "How did they get in?", status: "Not answered", from: [], found: missing.includes("auth") ? "Login logs are missing." : "The logs do not show a stolen login.", next: missing.includes("auth") ? "Get login logs from the login server or a backup." : `Check ${hosts[0]} for other ways in, such as a known weakness.` },
    );
    const left = alert("T1048");
    needs.push(
      left
        ? { id: "data", priority: 3, question: "Did data leave, and what was in it?", status: "Partly answered", from: ["logs"], found: `${left.why} The logs do not show what it was.`, next: `Ask the owner of ${left.hosts[0]} what was stored there, and whether it included personal data.` }
        : { id: "data", priority: 3, question: "Did data leave, and what was in it?", status: missing.includes("net") ? "Not answered" : "Partly answered", from: missing.includes("net") ? [] : ["logs"], found: missing.includes("net") ? "Network logs are missing." : "The logs show no large transfer. A small one could be missed.", next: missing.includes("net") ? "Get network logs from the firewall or internet provider." : "Check for smaller transfers." },
    );
    if (techniques.has("T1486") || techniques.has("T1490"))
      needs.push({ id: "recover", priority: 3, question: "Can the files be restored?", status: "Not answered", from: [], found: techniques.has("T1490") ? "The copies on the computer itself were deleted." : "Nothing here says whether a clean backup exists.", next: `Check that a separate backup of ${hosts[0]} from before the attack is intact.` });
    if (users.length)
      needs.push({ id: "spread", priority: 2, question: "Where else was the account used?", status: missing.includes("auth") ? "Not answered" : "Partly answered", from: missing.includes("auth") ? [] : ["logs"], found: missing.includes("auth") ? "Login logs are missing." : `${users.join(", ")} appears on ${hosts.join(", ")}. Only computers in this log are covered.`, next: `Search logs from other computers for ${users.join(", ")}.` });
  }

  for (const claim of extra) {
    const c = checkClaim(claim, reports, corrections[claim]);
    const ids = (stance: string) => c.evidence.filter((e) => e.stance === stance).map((e) => e.report.id);
    const base = { id: `own-${claim}`, priority: 2 as const, question: claim };
    if (c.verdict === "Supported") needs.push({ ...base, status: "Answered", from: ids("supports"), found: `Supported by ${list(ids("supports"))}.` });
    else if (c.verdict === "Contradicted") needs.push({ ...base, status: "Answered", from: ids("contradicts"), found: `Contradicted by ${list(ids("contradicts"))}.` });
    else if (c.verdict === "Disputed") needs.push({ ...base, status: "Conflicting", from: [...ids("supports"), ...ids("contradicts")], found: `${list(ids("supports"))} says yes, ${list(ids("contradicts"))} says no.`, next: "Find a third source that does not rely on either of them." });
    else needs.push({ ...base, status: c.held ? "Partly answered" : "Not answered", from: [...ids("supports"), ...ids("contradicts")], found: c.held ?? "No report settles this.", next: c.held ? "Find a second independent source, or one graded A or B." : "Find a report that says whether this is true." });
  }

  return needs.sort((a, b) => b.priority * GAP[b.status] - a.priority * GAP[a.status]);
}

/** The short answer at the top of the report. It never says more than the plan supports. */
export function answerFor(incident: Incident, needs: Need[], settled = true): string {
  const harmless = needs.find((n) => n.id === "harmless");
  const open = needs.filter((n) => n.status !== "Answered").length;
  const verdict = incident.alerts.some((a) => a.severity >= 3)
    ? harmless?.status === "Conflicting" ? "It looks like an attack, but a trusted report may explain it." : "Yes, the evidence points to a real attack."
    : harmless?.status === "Answered" ? "Probably not. It looks like normal company activity." : "Nothing serious so far, but this is not confirmed.";
  return `${verdict} Confidence: ${incident.confidence.toLowerCase()}. ${open ? `${open} of ${needs.length} questions are still open.` : settled ? "Every question has an answer." : "Every question has an answer, but more than one explanation still fits."}`;
}
