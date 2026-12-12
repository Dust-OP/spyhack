// Downloads the open data this app uses and writes small copies to src/data.
// Run with: node scripts/update-sources.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CORE_SCHEMA, load } from "js-yaml";
import { matchesRule } from "../src/lib/sigma.ts";

const SIGMA_COMMIT = "97a340da810a1dc0a0f937caf462c912a9923528";
const ATTACK_URL = "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json";
const KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
/** Techniques our own login, file and network rules report. */
const OWN_TECHNIQUES = ["T1110", "T1078", "T1486", "T1048", "T1021"];

const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res;
};
const save = (name, data) => {
  writeFileSync(new URL(`../src/data/${name}`, import.meta.url), JSON.stringify(data) + "\n");
};

// Sigma: serious Windows program rules, plus the rule for a cleared security log.
const dir = mkdtempSync(join(tmpdir(), "sigma-"));
const rules = [];
let skipped = 0;
try {
  writeFileSync(join(dir, "s.tgz"), Buffer.from(await (await get(`https://github.com/SigmaHQ/sigma/archive/${SIGMA_COMMIT}.tar.gz`)).arrayBuffer()));
  execFileSync("tar", ["xzf", join(dir, "s.tgz"), "-C", dir, "--strip-components", "1"]);
  const programs = "rules/windows/process_creation";
  const paths = readdirSync(join(dir, programs)).filter((f) => f.endsWith(".yml")).map((f) => `${programs}/${f}`);
  paths.push("rules/windows/builtin/security/win_security_audit_log_cleared.yml");
  for (const path of paths) {
    const r = load(readFileSync(join(dir, path), "utf8"), { schema: CORE_SCHEMA });
    if (!["high", "critical"].includes(r.level) || !["stable", "test"].includes(r.status)) continue;
    try {
      matchesRule(r.detection, { Image: "x", CommandLine: "x" });
    } catch {
      skipped++;
      continue;
    }
    const techniques = (r.tags ?? []).filter((t) => /^attack\.t\d/.test(t)).map((t) => t.slice(7).toUpperCase());
    rules.push({ id: r.id, title: r.title, author: r.author, level: r.level, path, techniques, detection: r.detection });
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

// MITRE ATT&CK: the techniques those rules name, and what MITRE says reduces them.
const attack = (await (await get(ATTACK_URL)).json()).objects;
const byId = new Map(attack.map((o) => [o.id, o]));
const code = (o) => o.external_references?.find((r) => r.source_name === "mitre-attack")?.external_id;
const live = (o) => o && !o.revoked && !o.x_mitre_deprecated;
const wanted = new Set([...OWN_TECHNIQUES, ...rules.flatMap((r) => r.techniques)]);
const techniques = {};
for (const o of attack) if (o.type === "attack-pattern" && live(o) && wanted.has(code(o))) techniques[code(o)] = { name: o.name, mitigations: [] };
for (const r of attack) {
  if (r.type !== "relationship" || r.relationship_type !== "mitigates" || !live(r)) continue;
  const [from, to] = [byId.get(r.source_ref), byId.get(r.target_ref)];
  const target = live(to) && techniques[code(to)];
  if (target && live(from)) target.mitigations.push({ id: code(from), name: from.name });
}
for (const r of rules) r.techniques = r.techniques.filter((t) => techniques[t]);

// CISA: weaknesses known to be used in attacks. EPSS: chance of attempts in the next 30 days.
const kev = await (await get(KEV_URL)).json();
const ids = kev.vulnerabilities.map((v) => v.cveID);
const epss = new Map();
let epssDate = "";
for (let i = 0; i < ids.length; i += 100) {
  const page = await (await get(`https://api.first.org/data/v1/epss?limit=100&cve=${ids.slice(i, i + 100).join(",")}`)).json();
  for (const row of page.data) {
    epss.set(row.cve, Number(row.epss));
    epssDate = row.date;
  }
}
const exploited = Object.fromEntries(
  kev.vulnerabilities.map((v) => [
    v.cveID,
    { name: v.vulnerabilityName, added: v.dateAdded, ransomware: v.knownRansomwareCampaignUse === "Known", epss: epss.get(v.cveID) ?? null },
  ]),
);

save("sigma.json", { commit: SIGMA_COMMIT, rules });
save("attack.json", { version: attack.find((o) => o.type === "x-mitre-collection").x_mitre_version, techniques });
save("kev.json", { date: kev.dateReleased.slice(0, 10), epssDate, exploited });
console.log(`Sigma ${rules.length} rules (${skipped} skipped as unsupported), ATT&CK ${Object.keys(techniques).length} techniques, CISA ${ids.length} weaknesses (${epss.size} with EPSS)`);
