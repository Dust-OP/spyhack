import type { Report } from "./case.ts";
import type { LogEvent } from "./detect.ts";
import { findEntities, sentences } from "./entities.ts";
import { matchesRule, type SigmaRule } from "./sigma.ts";
import attackJson from "../data/attack.json" with { type: "json" };
import kevJson from "../data/kev.json" with { type: "json" };
import sigmaJson from "../data/sigma.json" with { type: "json" };

// Copies of public data, refreshed by scripts/update-sources.mjs.
const attack = attackJson as { version: string; techniques: Record<string, { name: string; mitigations: { id: string; name: string }[] }> };
const kev = kevJson as { date: string; epssDate: string; exploited: Record<string, Exploited> };
const sigma = sigmaJson as unknown as { commit: string; rules: SigmaRule[] };

export const DATA_DATES = { kev: kev.date, epss: kev.epssDate };

export type Technique = { id: string; name: string; url: string };
export function technique(id: string): Technique {
  const known = attack.techniques[id];
  if (!known) throw new Error(`${id} is not a current ATT&CK technique`);
  return { id, name: known.name, url: `https://attack.mitre.org/techniques/${id.replace(".", "/")}/` };
}

export type RuleSource = { title: string; author: string; url: string };

/** Puts one of our log lines into the Windows field names that Sigma rules expect. */
function toWindows(e: LogEvent): Record<string, string> | null {
  if (e.kind === "log" && e.action === "cleared") return { EventID: "1102", Provider_Name: "Microsoft-Windows-Eventlog" };
  if (e.kind === "proc" && e.windows) return e.windows;
  if (e.kind !== "proc" || !e.fields.cmd) return null;
  const program = e.fields.cmd.match(/^(?:"([^"]+)"|(\S+))/);
  const name = program?.[1] ?? program?.[2] ?? "";
  const image = /\.\w{3}$/.test(name) ? name : `${name}.exe`;
  return {
    // Some rules flag programs run from odd folders. If the log gives no folder, assume the usual one.
    Image: e.fields.image ?? (image.includes("\\") ? image : `C:\\Windows\\System32\\${image}`),
    CommandLine: e.fields.cmd,
    ...(e.fields.parent && { ParentImage: e.fields.parent }),
    ...(e.fields.user && { User: e.fields.user }),
  };
}

export function sigmaMatches(e: LogEvent) {
  const event = toWindows(e);
  if (!event) return [];
  return sigma.rules
    .filter((r) => r.techniques.length && matchesRule(r.detection, event))
    .map((r) => ({ ...r, url: `https://github.com/SigmaHQ/sigma/blob/${sigma.commit}/${r.path}` }));
}

export type Exploited = { name: string; added: string; ransomware: boolean; epss: number | null };
export type Weakness = { cve: string; host: string; reports: string[]; exploited?: Exploited };

/** Weaknesses that a report places on one of these hosts, in the same sentence. */
export function weaknessesOn(hosts: string[], reports: Report[]): Weakness[] {
  const found = new Map<string, Weakness>();
  for (const report of reports)
    for (const sentence of sentences(report.text)) {
      const names = findEntities(sentence);
      for (const { name: cve } of names.filter((n) => n.type === "vulnerability"))
        for (const { name: host } of names.filter((n) => n.type === "host" && hosts.includes(n.name))) {
          const known = found.get(`${cve}|${host}`) ?? { cve, host, reports: [], exploited: kev.exploited[cve] };
          if (!known.reports.includes(report.id)) known.reports.push(report.id);
          found.set(`${cve}|${host}`, known);
        }
    }
  return [...found.values()].sort((a, b) => Number(!!b.exploited) - Number(!!a.exploited));
}

export type Fix = { id: string; name: string; url: string; covers: string[] };

/** MITRE's mitigations for these techniques, most widely useful first. */
export function fixesFor(ids: string[], limit = 5): Fix[] {
  const fixes = new Map<string, Fix>();
  for (const id of ids)
    for (const m of attack.techniques[id]?.mitigations ?? []) {
      const fix = fixes.get(m.id) ?? { ...m, url: `https://attack.mitre.org/mitigations/${m.id}/`, covers: [] };
      fix.covers.push(attack.techniques[id].name);
      fixes.set(m.id, fix);
    }
  return [...fixes.values()].sort((a, b) => b.covers.length - a.covers.length).slice(0, limit);
}
