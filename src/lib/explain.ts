import type { Report } from "./case.ts";
import { companyReports, isInternal, type Incident } from "./detect.ts";
import { reportWeight } from "./verify.ts";

// Compares rival explanations for an incident. The best one has the least evidence
// AGAINST it, not the most for it, so a story cannot win just by being repeated.
// The method is Analysis of Competing Hypotheses (Richards Heuer). The scoring follows
// danielneustadter/ach-workbench (MIT). The ratings and weights here are our own choices.

export type Rating = "fits" | "against" | "neutral";
export const EXPLANATIONS = [
  { id: "outsider", title: "An outsider broke in" },
  { id: "insider", title: "Someone inside misused their access" },
  { id: "normal", title: "Normal or approved company work" },
  { id: "faked", title: "The logs were faked or altered" },
] as const;
export type ExplanationId = (typeof EXPLANATIONS)[number]["id"];
export type Ratings = Record<ExplanationId, Rating>;

export type Clue = {
  id: string;
  text: string;
  /** Report ids, or "logs". */
  from: string[];
  weight: number;
  ratings: Ratings;
  /** Ratings a person changed. */
  changed: ExplanationId[];
  /** False when it rates every explanation the same, so it cannot help to choose. */
  useful: boolean;
};
export type Scored = { id: ExplanationId; title: string; against: number; support: number; open: boolean; test: string };
export type Comparison = {
  clues: Clue[];
  /** Best first. */
  ranked: Scored[];
  /** Set only when one explanation is clearly ahead. */
  best?: Scored;
  summary: string;
  /** Clues that would change the result if they turned out to be wrong. */
  dependsOn: Clue[];
};
/** A person's changed ratings, by clue and then explanation. */
export type Changes = Record<string, Partial<Ratings>>;

/** Explanations this close to the leader are still possible. About one good source. */
const CLOSE = 0.6;

const rate = (outsider: Rating, insider: Rating, normal: Rating, faked: Rating): Ratings => ({ outsider, insider, normal, faked });

function cluesFor(incident: Incident, reports: Report[], checkReports: boolean): Omit<Clue, "changed" | "useful">[] {
  const clues: Omit<Clue, "changed" | "useful">[] = [];
  const usedToClear = new Set<string>();
  const company = (ip: string) => (checkReports ? companyReports(ip, reports) : []);

  for (const a of incident.alerts) {
    const [technique] = a.technique.id.split(".");
    const known = a.ips.length > 0 && a.ips.every((ip) => company(ip).length);
    const inside = a.ips.length > 0 && a.ips.every(isInternal);
    let ratings = rate("fits", "fits", a.severity >= 3 ? "against" : "neutral", "neutral");
    if (technique === "T1110") ratings = inside ? rate("neutral", "fits", "neutral", "neutral") : rate("fits", "against", "against", "neutral");
    else if (technique === "T1078") ratings = a.severity >= 3 ? rate("fits", "neutral", "against", "neutral") : rate(inside ? "against" : "neutral", "neutral", "fits", "neutral");
    else if (technique === "T1048") ratings = rate("fits", "fits", "against", "neutral");
    else if (a.title.startsWith("Logs cleared")) ratings = rate("fits", "fits", "against", "fits");
    if (known) ratings = rate("against", "neutral", "fits", "neutral");
    const owners = known ? [...new Set(a.ips.flatMap(company))] : [];
    const blamed = known && incident.intel.some((m) => a.ips.includes(m.ip) && m.verdict === "Contradicted");
    owners.forEach((id) => usedToClear.add(id));
    clues.push({ id: `${a.title}|${a.events[0].raw}`, text: `${a.title}. ${a.why}${known ? ` ${owners.join(" and ")} shows ${a.ips.join(" and ")} is a company system${blamed ? ", so the report blaming it is wrong" : ""}.` : ""}`, from: ["logs", ...owners], weight: 1, ratings });
  }

  const kinds = new Set(incident.events.map((e) => e.kind)).size;
  if (kinds >= 3) clues.push({ id: "kinds", text: `${kinds} different kinds of log tell the same story. All of them would have to be faked.`, from: ["logs"], weight: 1, ratings: rate("neutral", "neutral", "neutral", "against") });

  // One clue per checked claim. Its sources often describe the same logs, so adding
  // them up one by one would count the same evidence twice.
  for (const m of incident.intel) {
    // The report that clears this address is already part of the alert above.
    if (checkReports && m.verdict === "Contradicted" && m.against.every((id) => usedToClear.has(id))) continue;
    const weigh = (ids: string[]) => Math.max(0.1, ...reports.filter((r) => ids.includes(r.id)).map(reportWeight));
    const base = { id: `claim-${m.ip}` };
    if (!checkReports) clues.push({ ...base, text: `Reports say: “${m.claim}”. This was not checked.`, from: m.reports, weight: 1, ratings: rate("fits", "against", "against", "against") });
    else if (m.verdict === "Supported") clues.push({ ...base, text: `“${m.claim}” is supported.`, from: m.reports, weight: weigh(m.reports), ratings: rate("fits", "against", "against", "against") });
    else if (m.verdict === "Contradicted") clues.push({ ...base, text: `“${m.claim}” is contradicted.`, from: m.against, weight: weigh(m.against), ratings: rate("against", "neutral", "fits", "neutral") });
    else clues.push({ ...base, text: `“${m.claim}” is not settled, so it counts for nothing yet.`, from: [...m.reports, ...m.against], weight: weigh(m.reports), ratings: rate("neutral", "neutral", "neutral", "neutral") });
  }

  for (const x of incident.excuses)
    clues.push(
      x.confirmedBy.length
        ? { id: `excuse-${x.text}`, text: `${x.confirmedBy.join(" and ")} mentions ${x.change}, the approval named in the log.`, from: x.confirmedBy, weight: Math.max(...reports.filter((r) => x.confirmedBy.includes(r.id)).map(reportWeight)), ratings: rate("against", "against", "fits", "neutral") }
        : { id: `excuse-${x.text}`, text: `The log says “${x.text}” No trusted report confirms it, and anyone on the computer could have written it.`, from: ["logs"], weight: 1, ratings: rate("neutral", "neutral", "neutral", "neutral") },
    );
  return clues;
}

function score(clues: Clue[], tests: Record<ExplanationId, string>): Scored[] {
  const total = (id: ExplanationId, rating: Rating) => clues.reduce((sum, c) => sum + (c.ratings[id] === rating ? c.weight : 0), 0);
  const all = EXPLANATIONS.map((e) => ({ ...e, against: total(e.id, "against"), support: total(e.id, "fits"), open: false, test: tests[e.id] }));
  all.sort((a, b) => a.against - b.against || b.support - a.support);
  // Allow for rounding, so that 0.6 apart never depends on how the sum was stored.
  for (const e of all) e.open = e.against - all[0].against < CLOSE - 1e-9;
  return all;
}

export function compareExplanations(incident: Incident, reports: Report[], checkReports = true, changes: Changes = {}): Comparison {
  const clues: Clue[] = cluesFor(incident, reports, checkReports).map((c) => {
    const ratings = { ...c.ratings, ...changes[c.id] };
    return { ...c, ratings, changed: EXPLANATIONS.map((e) => e.id).filter((id) => ratings[id] !== c.ratings[id]), useful: new Set(Object.values(ratings)).size > 1 };
  });
  const who = incident.users.join(" and ");
  const tests: Record<ExplanationId, string> = {
    outsider: incident.ips.length ? `Ask the company whether it knows ${incident.ips.join(" and ")}.` : `Check ${incident.hosts[0]} for logins from outside.`,
    insider: who ? `Find out who can use ${who}, and where they were at the time.` : `Find out who could use ${incident.hosts[0]} at the time.`,
    normal: `Ask the owner of ${incident.hosts[0]} for a change request that covers this time.`,
    faked: "Compare these logs with a copy kept on another system.",
  };
  const ranked = score(clues, tests);
  const open = ranked.filter((e) => e.open);
  const best = open.length === 1 ? open[0] : undefined;
  const key = (r: Scored[]) => r.filter((e) => e.open).map((e) => e.id).sort().join();
  const dependsOn = clues.filter((c) => c.useful && key(score(clues.filter((x) => x !== c), tests)) !== key(ranked));
  const name = (e: Scored) => `“${e.title}”`;
  const all = (list: Scored[]) => (list.length > 1 ? `${list.slice(0, -1).map(name).join(", ")} and ${name(list[list.length - 1])}` : name(list[0]));
  const ahead = open.length > 1 && open[0].against <= open[1].against && open[0].support > open[1].support;
  const summary = best
    ? `${name(best)} fits best. It has the least evidence against it.`
    : ahead
      ? `Not settled yet. ${name(open[0])} has the most support, but ${all(open.slice(1))} ${open.length > 2 ? "are" : "is"} not ruled out.`
      : `Not settled yet. The evidence cannot choose between ${all(open)}.`;
  return { clues, ranked, best, summary, dependsOn };
}
