import type { Report } from "./case.ts";
import type { Incident } from "./detect.ts";
import type { Entity, Link } from "./entities.ts";
import type { Check } from "./verify.ts";

type StixObject = { type: string; id: string; [key: string]: unknown };

/** Builds a STIX 2.1 bundle: https://docs.oasis-open.org/cti/stix/v2.1/stix-v2.1.html */
export function toStix({ name, reports, entities, links, checks, incident, now }: {
  name: string;
  reports: Report[];
  entities: Entity[];
  links: Link[];
  checks: Check[];
  incident: Incident;
  now: Date;
}) {
  const time = now.toISOString();
  const id = (type: string) => `${type}--${crypto.randomUUID()}`;
  const author = id("identity");
  const dated = { created: time, modified: time };
  const objects: StixObject[] = [
    { type: "identity", spec_version: "2.1", id: author, ...dated, name: "CyberSight 2026 team", identity_class: "group" },
  ];
  const add = (type: string, fields: Record<string, unknown>, isObservable = false) => {
    const object: StixObject = { type, spec_version: "2.1", id: id(type), ...(isObservable ? {} : { ...dated, created_by_ref: author }), ...fields };
    objects.push(object);
    return object.id;
  };

  const refs = new Map<string, string>();
  for (const e of entities) {
    if (e.type === "address") refs.set(e.name, add("ipv4-addr", { value: e.name }, true));
    if (e.type === "domain") refs.set(e.name, add("domain-name", { value: e.name }, true));
    if (e.type === "account") refs.set(e.name, add("user-account", { account_login: e.name }, true));
    if (e.type === "host") refs.set(e.name, add("infrastructure", { name: e.name }));
    if (e.type === "organisation") refs.set(e.name, add("identity", { name: e.name, identity_class: "organization" }));
    // Places are left out: STIX needs a country, region or position, and we only have a name.
    if (e.type === "person") refs.set(e.name, add("identity", { name: e.name, identity_class: "individual" }));
    if (e.type === "vulnerability")
      refs.set(e.name, add("vulnerability", { name: e.name, external_references: [{ source_name: "cve", external_id: e.name }] }));
  }
  for (const l of links) {
    const [source_ref, target_ref] = [refs.get(l.from), refs.get(l.to)];
    if (source_ref && target_ref)
      add("relationship", { relationship_type: "related-to", source_ref, target_ref, description: `Named together in ${l.reports.join(", ")}.` });
  }

  for (const c of checks) {
    const ip = entities.find((e) => e.type === "address" && c.claim.endsWith(e.name))?.name;
    if (!ip) continue;
    const ids = (stance: string) => c.evidence.filter((e) => e.stance === stance).map((e) => e.report.id).join(", ") || "none";
    add("note", { abstract: `${c.verdict}: ${c.claim}`, content: `For: ${ids("supports")}. Against: ${ids("contradicts")}.`, object_refs: [refs.get(ip)] });
    // Only a supported claim becomes an indicator, because other tools may block these automatically.
    if (c.verdict === "Supported")
      add("indicator", { name: c.claim, indicator_types: ["malicious-activity"], pattern: `[ipv4-addr:value = '${ip}']`, pattern_type: "stix", valid_from: time });
  }

  for (const t of new Map(incident.alerts.filter((a) => a.technique.url).map((a) => [a.technique.id, a.technique])).values())
    add("attack-pattern", { name: t.name, external_references: [{ source_name: "mitre-attack", external_id: t.id, url: t.url }] });

  add("report", {
    name,
    description: reports.map((r) => `${r.id} ${r.title} (${r.reliability}${r.credibility}): ${r.text}`).join("\n"),
    report_types: ["threat-report"],
    published: time,
    object_refs: objects.map((o) => o.id),
  });
  return { type: "bundle", id: id("bundle"), objects };
}
