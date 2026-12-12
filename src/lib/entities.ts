import { extractDomains } from "ioc-extractor";
import type { Report } from "./case.ts";
import { peopleAndPlaces } from "./names.ts";

export const ENTITY_TYPES = ["address", "host", "account", "organisation", "domain", "vulnerability", "person", "place"] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];
export type Entity = { name: string; type: EntityType };

const PATTERNS: [EntityType, RegExp][] = [
  ["address", /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g],
  ["vulnerability", /\bCVE-\d{4}-\d{4,7}\b/g],
  ["host", /\b(?!CVE-)[A-Z]{2,}-\d{2,3}\b/g],
  ["account", /\b(?:svc|adm|usr)_[a-z0-9_]+\b/g],
  [
    "organisation",
    /\b(?:[A-Z][a-z]+ )+(?:Logistics|Freight|Haulage|Bank|Group|Ltd|Limited|University|Hospital|Council|Systems|Energy|Police|Trust)\b/g,
  ],
  // These two endings are kept for examples, so no real list of domains has them.
  ["domain", /\b(?:[a-z0-9-]+\.)+(?:example|test)\b/g],
];

/** ioc-extractor knows every real ending. Leave out file names and sentences with no space after the stop. */
const FILE_LIKE = /\.(?:zip|md|sh|py|rs|pl|ps|mov|so)$/i;
const domains = (text: string) => extractDomains(text, { strict: true, sort: false }).filter((d) => !FILE_LIKE.test(d) && !/\.[A-Z][a-z]+$/.test(d));

export function findEntities(text: string): Entity[] {
  const found = new Map<string, Entity>();
  for (const [type, pattern] of PATTERNS)
    for (const match of text.matchAll(pattern)) found.set(match[0], { name: match[0], type });
  for (const name of domains(text)) found.set(name, { name, type: "domain" });
  return [...found.values()];
}

/** Splits on sentence ends without breaking addresses such as 10.0.0.1. */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export type Tone = "hostile" | "safe" | "neutral";

const HOSTILE =
  /\b(attack\w*|malicious|breach\w*|compromis\w*|intru\w*|failed logins?|stole\w*|ransomware|phishing|hostile)\b/i;
const SAFE = /\b(authori[sz]ed|owned by|legitimate|harmless|benign|backup server|our own)\b/i;
const NEGATED = /\b(not|never|no evidence|isn't|wasn't|didn't|unlikely)\b/i;

export function toneOf(sentence: string): Tone {
  const hostile = HOSTILE.test(sentence);
  const safe = SAFE.test(sentence);
  if (hostile === safe) return "neutral";
  const flip = NEGATED.test(sentence);
  return hostile !== flip ? "hostile" : "safe";
}

export type Link = { from: string; to: string; tone: Tone; reports: string[] };

export function extractGraph(reports: Report[], types: readonly EntityType[] = ENTITY_TYPES) {
  const entities = new Map<string, Entity & { reports: string[] }>();
  const links = new Map<string, Link>();
  for (const report of reports) {
    for (const sentence of sentences(report.text)) {
      const exact = findEntities(sentence);
      const found: Entity[] = [...exact, ...peopleAndPlaces(sentence, exact.map((e) => e.name))].filter((e) => types.includes(e.type));
      for (const e of found) {
        const known = entities.get(e.name) ?? { ...e, reports: [] };
        if (!known.reports.includes(report.id)) known.reports.push(report.id);
        entities.set(e.name, known);
      }
      const tone = toneOf(sentence);
      for (let i = 0; i < found.length; i++)
        for (let j = i + 1; j < found.length; j++) {
          const [from, to] = [found[i].name, found[j].name].sort();
          const key = `${from}|${to}|${tone}`;
          const link = links.get(key) ?? { from, to, tone, reports: [] };
          if (!link.reports.includes(report.id)) link.reports.push(report.id);
          links.set(key, link);
        }
    }
  }
  return { entities: [...entities.values()], links: [...links.values()] };
}
