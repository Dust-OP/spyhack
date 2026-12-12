import type { Report } from "./case.ts";
import { findEntities, sentences, toneOf } from "./entities.ts";
import { readSyslog, readWindows, windowsRow } from "./log-formats.ts";
import { fixesFor, sigmaMatches, technique, weaknessesOn, type Fix, type RuleSource, type Technique, type Weakness } from "./open-data.ts";
import { aiFactor, handlingFor, type AiVerdict } from "./route.ts";
import { checkClaim, type Corrections, type Verdict } from "./verify.ts";

export type LogEvent = {
  line: number;
  raw: string;
  time: number;
  kind: string;
  action: string;
  fields: Record<string, string>;
  /** The original Windows fields, when the event came from a real Windows log. */
  windows?: Record<string, string>;
};

export function parseLog(text: string): { events: LogEvent[]; rejected: number[] } {
  const events: LogEvent[] = [];
  const rejected: number[] = [];
  const windows: Parameters<typeof readWindows>[0] = [];
  text.split("\n").forEach((raw, i) => {
    if (!raw.trim()) return;
    const row = windowsRow(raw);
    if (row) return void windows.push({ row, line: i + 1 });
    const syslog = readSyslog(raw, i + 1);
    if (syslog) return void events.push(...syslog);
    const match = raw.trim().match(/^(\S+)\s+(\w+)\s+(\w+)\s*(.*)$/);
    const time = match ? Date.parse(match[1]) : NaN;
    if (!match || Number.isNaN(time)) return void rejected.push(i + 1);
    const fields: Record<string, string> = {};
    for (const f of match[4].matchAll(/(\w+)=(?:"([^"]*)"|(\S+))/g)) fields[f[1]] = f[2] ?? f[3];
    events.push({ line: i + 1, raw: raw.trim(), time, kind: match[2], action: match[3], fields });
  });
  if (windows.length) for (const e of readWindows(windows)) events.push(e);
  return { events: events.sort((a, b) => a.time - b.time || a.line - b.line), rejected };
}

export type Severity = 1 | 2 | 3 | 4;
export const SEVERITY = { 1: "Low", 2: "Medium", 3: "High", 4: "Critical" } as const;

export type Alert = {
  id: string;
  title: string;
  why: string;
  technique: Technique;
  /** The Sigma rules that raised this alert. Empty for our own rules. */
  rules: RuleSource[];
  severity: Severity;
  /** Set when an AI raised this alert and no rule did. It decides who looks at the case. */
  raisedByAi?: AiVerdict;
  events: LogEvent[];
  ips: string[];
  users: string[];
  hosts: string[];
};

const MIN = 60_000;
const LOG_NAME: Record<string, string> = { auth: "login", proc: "program", net: "network", file: "file", log: "audit" };
const unique = (values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => !!v))];
export const isInternal = (ip: string) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);

const T = {
  guess: technique("T1110"),
  valid: technique("T1078"),
  recovery: technique("T1490"),
  clear: technique("T1685.005"),
  encrypt: technique("T1486"),
  exfil: technique("T1048"),
  lateral: technique("T1021"),
};

/** Lines the rules passed over, which an AI flagged and a person approved. Kept as text, because line numbers change. */
export type AiRaised = { verdict: "attack" | "cannot_tell"; reason: string; lines: string[] };
/** An AI reading does not name a MITRE technique, so it has no link. */
const AI_READING: Technique = { id: "AI", name: "Raised by an AI", url: "" };

/** Plain titles for the techniques people are most likely to meet. Others use the rule's own title. */
const PLAIN: Record<string, { title: string; why: string }> = {
  [T.recovery.id]: { title: "Recovery copies deleted", why: "This removes the copies used to restore files." },
  [T.clear.id]: { title: "Logs cleared", why: "This can hide earlier activity." },
};

function alertsFrom(events: LogEvent[], raised: AiRaised[]): Alert[] {
  const alerts: Alert[] = [];
  const add = (a: Omit<Alert, "id" | "ips" | "users" | "hosts" | "rules"> & { rules?: RuleSource[] }) =>
    alerts.push({
      rules: [],
      ...a,
      id: `A${alerts.length + 1}`,
      ips: unique(a.events.flatMap((e) => [e.fields.src, e.fields.dst])),
      users: unique(a.events.map((e) => e.fields.user)),
      hosts: unique(a.events.map((e) => e.fields.host)),
    });

  const logins = events.filter((e) => e.kind === "auth");
  const pairs = new Map<string, LogEvent[]>();
  for (const e of logins) {
    const key = `${e.fields.src}|${e.fields.user}|${e.fields.host}`;
    pairs.set(key, [...(pairs.get(key) ?? []), e]);
  }
  const takenOver = new Map<string, number>();
  for (const group of pairs.values()) {
    const fails = group.filter((e) => e.action === "login_fail");
    if (fails.length < 3) continue;
    const { src, user, host } = fails[0].fields;
    const last = fails[fails.length - 1];
    const minutes = Math.max(1, Math.round((last.time - fails[0].time) / MIN));
    const success = group.find((e) => e.action === "login_ok" && e.time >= last.time && e.time - last.time <= 30 * MIN);
    if (fails.length >= 10)
      add({ title: `Password guessing against ${host}`, why: `${fails.length} failed logins for ${user} from ${src} in ${minutes} min.`, technique: T.guess, severity: 2, events: fails });
    if (success && fails.length >= 10) {
      takenOver.set(user, success.time);
      add({ title: `${user} taken over on ${host}`, why: `${src} logged in as ${user} straight after ${fails.length} failures.`, technique: T.valid, severity: 3, events: [success] });
    } else if (success)
      add({ title: `Login after a few failures on ${host}`, why: `${user} failed ${fails.length} times, then logged in. Often a mistyped password.`, technique: T.valid, severity: 1, events: [...fails, success] });
  }

  for (const e of events) {
    const { host, user, dst, src } = e.fields;
    const found = sigmaMatches(e);
    if (found.length) {
      // Several rules can describe one command, so raise one alert and credit them all.
      const ids = found.flatMap((r) => r.techniques);
      const known = ids.find((id) => PLAIN[id]);
      const did = e.fields.cmd ? `${user} ran "${e.fields.cmd}".` : `${user} cleared the event log.`;
      add({
        title: `${known ? PLAIN[known].title : found[0].title} on ${host}`,
        why: known ? `${did} ${PLAIN[known].why}` : did,
        technique: technique(known ?? ids[0]),
        severity: found.some((r) => r.level === "critical") ? 4 : 3,
        events: [e],
        rules: found.map(({ title, author, url }) => ({ title, author, url })),
      });
    }
    if (e.kind === "file" && e.action === "rename" && Number(e.fields.count) >= 500)
      add({ title: `Mass file change on ${host}`, why: `${user} renamed ${e.fields.count} files to ${e.fields.ext}.`, technique: T.encrypt, severity: 4, events: [e] });
    if (e.kind === "net" && Number(e.fields.mb) >= 1000 && dst && !isInternal(dst))
      add({ title: `Large transfer out of ${host}`, why: `${Number(e.fields.mb).toLocaleString("en-GB")} MB went to ${dst}.`, technique: T.exfil, severity: 2, events: [e] });
    const since = user ? takenOver.get(user) : undefined;
    if (e.kind === "auth" && e.action === "login_ok" && since && e.time > since && e.time - since <= 360 * MIN && src && isInternal(src))
      add({ title: `${user} moved to ${host}`, why: `The account taken over earlier logged in to ${host} from inside the network.`, technique: T.lateral, severity: 3, events: [e] });
  }
  for (const r of raised) {
    const read = events.filter((e) => r.lines.includes(e.raw));
    // Medium at most, so an AI alone never leads to an offer to cut off a computer or an account.
    if (read.length)
      add({ title: `${r.verdict === "attack" ? "Possible attack" : "Unclear activity"} on ${read[0].fields.host ?? "an unknown computer"}`, why: `${r.verdict === "attack" ? "An AI read this as an attack" : "An AI could not tell if this is harmless"}: “${r.reason}”`, technique: AI_READING, severity: 2, raisedByAi: r.verdict, events: read });
  }
  return alerts;
}

export type IntelMatch = { ip: string; claim: string; verdict: Verdict; reports: string[]; against: string[] };

/** Every address a report calls hostile, with the result of checking that claim. */
export function readIntel(reports: Report[], corrections: Corrections = {}): IntelMatch[] {
  const named = new Set(
    reports.flatMap((r) =>
      sentences(r.text)
        .filter((s) => toneOf(s) === "hostile")
        .flatMap((s) => findEntities(s).filter((e) => e.type === "address").map((e) => e.name)),
    ),
  );
  return [...named].map((ip) => {
    const claim = `The attack came from ${ip}`;
    const check = checkClaim(claim, reports, corrections[claim]);
    const ids = (stance: string) => check.evidence.filter((e) => e.stance === stance).map((e) => e.report.id);
    return { ip, claim, verdict: check.verdict, reports: ids("supports"), against: ids("contradicts") };
  });
}

export type Action = { id: string; title: string; effect: string; held?: string; /** Reports that list the address as a company system. */ ownedBy?: string[] };
/** Log text that says the activity was approved. Anyone who controls a computer can write this. */
export type Excuse = { line: number; text: string; change?: string; confirmedBy: string[] };
export type Incident = {
  id: string;
  title: string;
  alerts: Alert[];
  events: LogEvent[];
  ips: string[];
  users: string[];
  hosts: string[];
  score: number;
  factors: { label: string; points: number }[];
  confidence: "High" | "Medium" | "Low";
  confidenceWhy: string;
  gaps: string[];
  /** Kinds of log our rules need that were not supplied at all. */
  missing: string[];
  excuses: Excuse[];
  handling: "Needs a person now" | "Analyst review" | "Keep on record";
  intel: IntelMatch[];
  actions: Action[];
  weaknesses: Weakness[];
  fixes: Fix[];
};

function groupAlerts(alerts: Alert[]): Alert[][] {
  const parent = alerts.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const gap = (a: Alert, b: Alert) =>
    Math.max(a.events[0].time, b.events[0].time) -
    Math.min(a.events[a.events.length - 1].time, b.events[b.events.length - 1].time);
  const share = (a: string[], b: string[]) => a.some((x) => b.includes(x));
  for (let i = 0; i < alerts.length; i++)
    for (let j = i + 1; j < alerts.length; j++) {
      const [a, b] = [alerts[i], alerts[j]];
      const strong = share(a.ips, b.ips) || share(a.users, b.users);
      // A shared host alone is weak: busy servers appear in unrelated alerts.
      if ((strong && gap(a, b) <= 360 * MIN) || (share(a.hosts, b.hosts) && gap(a, b) <= 60 * MIN))
        parent[find(i)] = find(j);
    }
  const groups = new Map<number, Alert[]>();
  alerts.forEach((a, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), a]));
  return [...groups.values()];
}

const EXCUSE = /\b(approved|authori[sz]ed|scheduled|maintenance|planned|benign|false positive|ignore this|known test)\b/i;
const CHANGE = /\b(?:CHG|CHANGE|CR|RFC)-?\d{3,}\b/i;

/** Only a report graded A or B can confirm an excuse. The log cannot vouch for itself. */
function excusesFor(events: LogEvent[], group: LogEvent[], hosts: string[], users: string[], reports: Report[]): Excuse[] {
  const [start, end] = [group[0].time - 360 * MIN, group[group.length - 1].time + 360 * MIN];
  return events
    .filter((e) => e.time >= start && e.time <= end && (hosts.includes(e.fields.host) || users.includes(e.fields.user)))
    .flatMap((e) => {
      const text = Object.entries(e.fields).filter(([k]) => ["text", "note", "msg", "message", "comment"].includes(k)).map(([, v]) => v).find((v) => EXCUSE.test(v));
      if (!text) return [];
      const change = text.match(CHANGE)?.[0];
      const confirmedBy = change ? reports.filter((r) => "AB".includes(r.reliability) && r.text.toLowerCase().includes(change.toLowerCase())).map((r) => r.id) : [];
      return [{ line: e.line, text, change, confirmedBy }];
    });
}

/** What a missing kind of log stops us knowing. */
const BLIND: Record<string, string> = {
  auth: "Login logs are missing, so we cannot confirm or rule out a stolen account.",
  proc: "Program logs are missing, so we cannot see what was run.",
  net: "Network logs are missing, so we cannot see whether data left.",
  file: "File logs are missing, so we cannot see whether files were changed.",
};

/** Reports that name an address, account or host in this incident. */
export function reportsAbout(incident: Pick<Incident, "ips" | "users" | "hosts">, reports: Report[]) {
  const names = [...incident.ips, ...incident.users, ...incident.hosts].map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!names.length) return [];
  const pattern = new RegExp(`(?<![\\w.-])(?:${names.join("|")})(?![\\w-]|\\.\\d)`);
  return reports.filter((r) => pattern.test(r.text));
}

/** Trusted reports that list this address as a company system. */
export const companyReports = (ip: string, reports: Report[]) =>
  reports
    .filter((r) => "AB".includes(r.reliability) && sentences(r.text).some((s) => s.includes(ip) && toneOf(s) === "safe"))
    .map((r) => r.id);

export function analyse(log: string | LogEvent[], reports: Report[], checkReports = true, corrections: Corrections = {}, raised: AiRaised[] = []) {
  const { events, rejected } = typeof log === "string" ? parseLog(log) : { events: log, rejected: [] };
  const alerts = alertsFrom(events, raised);
  const missing = Object.keys(BLIND).filter((kind) => !events.some((e) => e.kind === kind));
  const intel = readIntel(reports, corrections);
  const trusted = (m: IntelMatch) => !checkReports || m.verdict === "Supported";
  const assetReports = (ip: string) => companyReports(ip, reports);

  const incidents: Incident[] = groupAlerts(alerts).map((group) => {
    const groupEvents = [...new Set(group.flatMap((a) => a.events))].sort((a, b) => a.time - b.time || a.line - b.line);
    const ips = unique(group.flatMap((a) => a.ips));
    const users = unique(group.flatMap((a) => a.users));
    const hosts = unique(group.flatMap((a) => a.hosts));
    const matches = intel.filter((m) => ips.includes(m.ip));
    const top = Math.max(...group.map((a) => a.severity)) as Severity;
    const techniques = unique(group.filter((a) => a.technique.url).map((a) => a.technique.id));
    const has = (t: { id: string }) => techniques.includes(t.id);

    const factors = [{ label: `Most serious alert is ${SEVERITY[top].toLowerCase()}`, points: { 1: 10, 2: 20, 3: 35, 4: 50 }[top] }];
    if (techniques.length > 1)
      factors.push({ label: `${techniques.length} different attack techniques`, points: Math.min(30, (techniques.length - 1) * 6) });
    if (matches.some(trusted))
      factors.push({ label: checkReports ? "Checked report names this address" : "A report names this address (not checked)", points: 20 });
    if (checkReports && ips.some((ip) => assetReports(ip).length)) factors.push({ label: "Address is a known company system", points: -15 });
    const total = () => Math.max(0, Math.min(100, factors.reduce((sum, f) => sum + f.points, 0)));
    for (const a of group) if (a.raisedByAi) factors.push(...aiFactor(total(), a.raisedByAi, true));
    const score = total();

    const kinds = unique(groupEvents.map((e) => LOG_NAME[e.kind] ?? e.kind));
    // A missing log must never look like a quiet one, so each one lowers confidence a level.
    const level = Math.max(0, Math.min(2, kinds.length - 1) - missing.length);
    const confidence = (["Low", "Medium", "High"] as const)[level];

    const gaps: string[] = missing.map((kind) => BLIND[kind]);
    if (has(T.exfil)) gaps.push("What was in the data that left the network.");
    if (has(T.clear)) gaps.push("What the cleared log held. Other systems may still have a copy.");
    if (has(T.valid) && top > 1) gaps.push(`Whether ${users.join(", ")} had multi-factor login turned on.`);
    if (has(T.lateral)) gaps.push(`What the account did on ${hosts[hosts.length - 1]}.`);
    if (group.some((a) => a.raisedByAi)) gaps.push("What this activity was for. No rule matched it, so a person should read the log lines.");
    if (kinds.length === 1) gaps.push(`Only ${kinds[0]} logs cover this, so there is nothing to compare against.`);

    const handling = handlingFor(score);

    const actions: Action[] = [];
    if (top >= 3)
      actions.push({ id: "preserve", title: "Save disk and memory copies first", effect: "Keeps evidence that isolation or a restart could destroy." });
    for (const ip of ips.filter((x) => !isInternal(x))) {
      const match = matches.find((m) => m.ip === ip);
      const known = checkReports && assetReports(ip).length > 0;
      if (known && match)
        actions.push({ id: `block-${ip}`, title: `Block ${ip}`, effect: "Would stop the company's own off-site backups.", held: `${match.reports.join(" and ") || "A report"} blamed this address, but ${assetReports(ip).join(" and ")} shows it is a company system.`, ownedBy: assetReports(ip) });
      else if (!known && (top >= 3 || (match && trusted(match))))
        actions.push({ id: `block-${ip}`, title: `Block ${ip}`, effect: "Stops traffic to and from this address." });
    }
    if (top >= 3) {
      for (const user of users) actions.push({ id: `disable-${user}`, title: `Disable ${user}`, effect: "Services that use this account will stop." });
      for (const host of hosts) actions.push({ id: `isolate-${host}`, title: `Isolate ${host}`, effect: `Staff lose access to ${host} until it is reconnected.` });
    }

    const weaknesses = top >= 3 ? weaknessesOn(hosts, reports) : [];
    for (const w of weaknesses)
      actions.push({ id: `fix-${w.cve}-${w.host}`, title: `Install the fix for ${w.cve} on ${w.host}`, effect: `${w.host} may need a restart, so save the copies first.` });

    const worst = [...group].sort((a, b) => b.severity - a.severity)[0];
    return {
      id: "", title: worst.title, alerts: group, events: groupEvents, ips, users, hosts, score, factors, confidence,
      confidenceWhy: `${kinds.length === 1 ? `Only ${kinds[0]} logs show this.` : `${kinds.length} kinds of log agree: ${kinds.join(", ")}.`}${missing.length ? ` Lowered because ${missing.map((k) => LOG_NAME[k]).join(" and ")} logs are missing.` : ""}`,
      gaps, missing, excuses: excusesFor(events, groupEvents, hosts, users, reports), handling, intel: matches, actions, weaknesses, fixes: top >= 3 ? fixesFor(techniques) : [],
    };
  });

  incidents.sort((a, b) => b.score - a.score || a.events[0].time - b.events[0].time);
  incidents.forEach((incident, i) => (incident.id = `INC-${i + 1}`));
  return { events, rejected, alerts, incidents, intel };
}

/** Scores the lines in incidents that ask for a person against known attack lines. */
export function scoreDetection(incidents: Incident[], attackLines: Set<number>) {
  const flagged = new Set(incidents.filter((i) => i.handling !== "Keep on record").flatMap((i) => i.events.map((e) => e.line)));
  const caught = [...flagged].filter((l) => attackLines.has(l)).length;
  return { caught, total: attackLines.size, falseAlarms: flagged.size - caught };
}
