import assert from "node:assert/strict";
import https from "node:https";
import { test } from "node:test";
import { FAKE_EXCUSE, sampleAttackLines, sampleClaims, sampleLog, sampleReports } from "../src/lib/case.ts";
import { analyse, reportsAbout, scoreDetection } from "../src/lib/detect.ts";
import { readText } from "../src/lib/stance.ts";
import { readDate, readReports } from "../src/lib/import.ts";
import { checkFindings } from "../src/lib/findings.ts";
import { peopleAndPlaces } from "../src/lib/names.ts";
import { readEmail } from "../src/lib/read-file.ts";
import { LinkError, readLink } from "../src/lib/read-link.ts";
import { momentsIn } from "../src/lib/times.ts";
import { linkCopies } from "../src/lib/origin.ts";
import { compareExplanations } from "../src/lib/explain.ts";
import { answerFor, planFor } from "../src/lib/plan.ts";
import { checkClaim } from "../src/lib/verify.ts";
import { buildReport } from "../src/lib/report.ts";
import { ENTITY_TYPES } from "../src/lib/entities.ts";
import { matchesRule } from "../src/lib/sigma.ts";
import { toStix } from "../src/lib/stix.ts";
import { fromWindows } from "../src/lib/windows.ts";

test("claims get the expected verdicts", () => {
  assert.deepEqual(sampleClaims.map((c) => checkClaim(c, sampleReports).verdict), ["Contradicted", "Supported", "Not enough evidence"]);
});

test("a repeated report does not add weight", () => {
  const without = checkClaim(sampleClaims[0], sampleReports.filter((r) => r.id !== "S5"));
  const withRepeat = checkClaim(sampleClaims[0], sampleReports);
  assert.equal(withRepeat.support, without.support);
});

test("copies of one post count as one source, and one weak source cannot decide", () => {
  const post = "The attack came from 198.51.100.20. Block it now.";
  const make = (id: string, text: string, extra = {}) => ({ id, title: id, text, reliability: "C" as const, credibility: 3 as const, ...extra });
  const copies = [make("C1", post), make("C2", `BREAKING: ${post}`), make("C3", `${post} Please share.`)];
  const check = checkClaim(sampleClaims[0], copies);
  assert.deepEqual([check.independent, check.verdict], [1, "Not enough evidence"]);
  assert.match(check.held ?? "", /Only C1 supports/);

  // The earliest report is the original, and a person can overrule the link.
  const dated = copies.map((r, i) => ({ ...r, published: `2026-12-1${3 - i}T09:00` }));
  assert.deepEqual(linkCopies(dated).map((r) => r.repeats), ["C3", "C3", undefined]);
  assert.equal(checkClaim(sampleClaims[0], copies.map((r) => ({ ...r, original: true }))).independent, 3);
  // Quoting a story to deny it is not copying it.
  assert.equal(linkCopies([copies[0], make("D1", `A post says "${post}" This is false.`)])[1].repeats, undefined);
});

test("denials, doubts and unrelated sentences are not read as support", () => {
  const stolen = "Patient data was stolen from Leeds Hospital";
  const boom = "There was an explosion at Piccadilly station";
  const cases: [string, string, string][] = [
    [stolen, "Leeds Hospital was hit by ransomware on Monday. Patient data was not accessed or stolen.", "contradicts"],
    [stolen, "The BlackVale gang stole patient data from Leeds Hospital.", "supports"],
    [stolen, "The hospital denied that patient data was stolen.", "contradicts"],
    [stolen, "Claims that patient data was stolen are false.", "contradicts"],
    [stolen, "Police are investigating whether patient data was stolen.", "unclear"],
    [stolen, "Systems were not restored until Friday, but patient data was stolen.", "supports"],
    [stolen, "Patient data from Leeds Hospital was moved to new servers.", "unclear"],
    [boom, "There was no explosion at Piccadilly station.", "contradicts"],
    [boom, "Trains are running at Piccadilly station after a false alarm.", "contradicts"],
    [boom, "Explosion at Piccadilly station! Share this now.", "supports"],
    ["Patient data was not stolen", "Patient data was not stolen, the hospital said.", "supports"],
  ];
  for (const [claim, text, want] of cases) assert.equal(readText(claim, text).stance, want, text);
});

test("missing logs lower confidence and a fake approval changes nothing", () => {
  const top = (log: string, reports = sampleReports) => analyse(log, reports).incidents[0];
  const normal = top(sampleLog);
  const blind = top(sampleLog.split("\n").filter((l) => !l.includes(" auth ")).join("\n"));
  assert.deepEqual([normal.confidence, blind.confidence, blind.missing], ["High", "Medium", ["auth"]]);
  assert.match(blind.gaps[0], /Login logs are missing/);

  const fooled = top(`${sampleLog}\n${FAKE_EXCUSE}`);
  assert.deepEqual([fooled.score, fooled.handling, fooled.confidence], [normal.score, normal.handling, normal.confidence]);
  assert.deepEqual(fooled.excuses.map((x) => [x.change, x.confirmedBy]), [["CHG-4471", []]]);
  const backed = { id: "S9", title: "Change record", text: "CHG-4471 covers FILE-01.", reliability: "A" as const, credibility: 1 as const };
  assert.deepEqual(top(`${sampleLog}\n${FAKE_EXCUSE}`, [...sampleReports, backed]).excuses[0].confirmedBy, ["S9"]);
  assert.deepEqual(normal.excuses, []);
});

test("the plan shows what is answered and what to find out next", () => {
  const { incidents } = analyse(sampleLog, sampleReports);
  const status = (needs: ReturnType<typeof planFor>) => Object.fromEntries(needs.map((n) => [n.id, n.status]));
  const attack = planFor(incidents[0], sampleReports, ["Customer payment records were stolen"]);
  assert.deepEqual(status(attack), {
    recover: "Not answered", "own-Customer payment records were stolen": "Not answered", data: "Partly answered", spread: "Partly answered",
    harmless: "Answered", "who-203.0.113.45": "Answered", entry: "Answered",
  });
  assert.ok(attack.every((n) => (n.status === "Answered") === !n.next));
  assert.match(answerFor(incidents[0], attack), /real attack.*Confidence: high\. 4 of 7/);

  const backup = incidents.find((i) => i.ips.includes("198.51.100.20"))!;
  assert.deepEqual(status(planFor(backup, sampleReports)), { harmless: "Answered", "who-198.51.100.20": "Answered" });

  const blind = analyse(sampleLog.split("\n").filter((l) => !l.includes(" auth ")).join("\n"), sampleReports).incidents[0];
  assert.equal(status(planFor(blind, sampleReports)).entry, "Not answered");
});

test("many reports can be read from text, CSV and JSON", () => {
  const pasted = readReports("Source: Police statement\nDate: 11/12/2026 09:30\nGrade: A1\nLink: https://example.org/a\nThere was no explosion.\n\nSecond report.").drafts;
  assert.deepEqual(pasted.map((d) => [d.title, d.reliability, d.credibility, d.published, d.url]), [["Police statement", "A", 1, "2026-12-11T09:30", "https://example.org/a"], ["Second report.", "F", 6, undefined, undefined]]);
  assert.equal(readReports("One.\n\nStill one.\n---\nTwo.").drafts.length, 2);
  const csv = readReports('title,text,url\nA,"Line one, ""quoted""\nline two",javascript:alert(1)\nB,,', "x.csv");
  assert.deepEqual(csv.drafts.map((d) => [d.text, d.url]), [['Line one, "quoted"\nline two', undefined]]);
  assert.match(csv.problem ?? "", /1 had no text/);
  assert.equal(readReports(JSON.stringify({ sources: sampleReports }), "case.json").drafts.length, sampleReports.length);
  assert.match(readReports("{oops", "x.json").problem ?? "", /not valid JSON/);
  assert.deepEqual([readDate("31/02/2026"), readDate("yesterday"), readDate("2026-12-11")], [undefined, undefined, "2026-12-11T00:00"]);
});

test("the attack is one incident at the top and harmless activity stays off the queue", () => {
  const { incidents } = analyse(sampleLog, sampleReports);
  assert.equal(incidents[0].handling, "Needs a person now");
  assert.deepEqual(scoreDetection(incidents, sampleAttackLines), { caught: 43, total: 43, falseAlarms: 0 });
});

test("checking reports stops the backup server being blocked", () => {
  const block = (checked: boolean) =>
    analyse(sampleLog, sampleReports, checked).incidents.flatMap((i) => i.actions).find((a) => a.id === "block-198.51.100.20");
  assert.ok(block(true)?.held);
  assert.ok(block(false) && !block(false)?.held);
});

test("a person's corrected reading reaches the incident", () => {
  const claim = "The attack came from 203.0.113.45";
  const verdict = (corrections = {}) =>
    analyse(sampleLog, sampleReports, true, corrections).incidents[0].intel.find((m) => m.claim === claim)?.verdict;
  assert.equal(verdict(), "Supported");
  assert.equal(verdict({ [claim]: { S1: "contradicts", S3: "contradicts" } }), "Contradicted");
});

test("an incident finds the reports that name it", () => {
  const ids = (ips: string[]) => reportsAbout({ ips, users: [], hosts: [] }, sampleReports).map((r) => r.id);
  assert.deepEqual(ids(["198.51.100.20"]), ["S4", "S5", "S6"]);
  assert.deepEqual(ids(["198.51.100.2"]), []);
});

test("bad log lines are reported, not dropped silently", () => {
  assert.deepEqual(analyse("nonsense\n2026-12-11T02:00:00Z auth login_ok host=A-01 user=x src=10.0.0.1", []).rejected, [1]);
});

test("the report cites its sources", () => {
  const { markdown } = buildReport("Case", sampleReports, ENTITY_TYPES);
  assert.match(markdown, /Contradicted:\*\* The attack came from 198\.51\.100\.20\. For: S4, S5\. Against: S6\./);
});

test("Sigma conditions, wildcards and filters work", () => {
  const rule = {
    tool: { "Image|endswith": ["\\vssadmin.exe", "\\wmic.exe"] },
    words: { "CommandLine|contains|all": ["delete", "shadow"] },
    filter_test: { "CommandLine|contains": "/dry?run" },
    condition: "all of them and not 1 of filter_*",
  };
  const run = (CommandLine: string, condition = "tool and words and not 1 of filter_*") =>
    matchesRule({ ...rule, condition }, { Image: "C:\\Windows\\System32\\VSSADMIN.EXE", CommandLine });
  assert.equal(run("vssadmin Delete Shadows /all"), true);
  assert.equal(run("vssadmin list shadows"), false);
  assert.equal(run("vssadmin delete shadows /dry-run"), false);
  assert.equal(matchesRule({ a: { "Image|contains": "\\" }, condition: "a" }, { Image: "C:\\x.exe" }), true);
  assert.throws(() => run("x", "tool | count() > 5"));
  assert.throws(() => matchesRule({ a: { "Image|base64": "x" }, condition: "a" }, {}));
});

test("real Sigma rules catch attack commands and ignore everyday ones", () => {
  const alerts = (cmd: string) => analyse(`2026-12-11T02:00:00Z proc start host=PC-01 user=x cmd="${cmd}"`, []).alerts;
  assert.equal(alerts("vssadmin delete shadows /all /quiet")[0].technique.id, "T1490");
  assert.ok(alerts("wbadmin delete catalog -quiet")[0].rules.length);
  for (const cmd of ["vssadmin list shadows", "notepad.exe report.txt", "ipconfig /all", "ping 10.0.0.1", "powershell Get-ChildItem", "schtasks /query", "taskmgr"]) assert.deepEqual(alerts(cmd), []);
});

test("a known exploited weakness is tied to the host a report names", () => {
  const [first, ...rest] = analyse(sampleLog, sampleReports).incidents;
  assert.deepEqual(first.weaknesses.map((w) => [w.cve, w.host, w.exploited?.ransomware]), [["CVE-2021-34527", "FILE-01", true]]);
  assert.ok(first.fixes.length && rest.every((i) => !i.weaknesses.length));
});

test("the STIX export only marks the checked address as hostile", () => {
  const incident = analyse(sampleLog, sampleReports).incidents[0];
  const bundle = toStix({ name: "Case", reports: sampleReports, ...buildReport("Case", sampleReports, ENTITY_TYPES), incident, now: new Date(0) });
  assert.deepEqual(bundle.objects.filter((o) => o.type === "indicator").map((o) => o.pattern), ["[ipv4-addr:value = '203.0.113.45']"]);
  const ids = new Set(bundle.objects.map((o) => o.id));
  for (const o of bundle.objects) for (const ref of [o.source_ref, o.target_ref, ...((o.object_refs as string[]) ?? [])]) if (ref) assert.ok(ids.has(ref as string));
});

test("real Windows events go through the same rules, and a start logged twice counts once", () => {
  const time = "2026-12-11T02:00:00Z";
  const cmd = "vssadmin delete shadows /all /quiet";
  const image = "C:\\Windows\\System32\\vssadmin.exe";
  const events = fromWindows([
    { EventID: 4688, Channel: "Security", "@timestamp": time, Hostname: "file-01.corp.local", NewProcessId: "0x10", NewProcessName: image, SubjectUserName: "svc_admin" },
    { EventID: 1, Channel: "Microsoft-Windows-Sysmon/Operational", "@timestamp": time, Hostname: "file-01.corp.local", ProcessId: 16, Image: image, CommandLine: cmd, User: "CORP\\svc_admin" },
    { EventID: 4625, Channel: "Security", "@timestamp": time, Hostname: "file-01.corp.local", TargetUserName: "svc_admin", IpAddress: "203.0.113.45" },
  ]);
  assert.deepEqual(events.map((e) => `${e.kind} ${e.action} ${e.fields.host} ${e.fields.user}`).sort(), ["auth login_fail FILE-01 svc_admin", "proc start FILE-01 svc_admin"]);
  assert.equal(analyse(events, []).alerts[0].title, "Recovery copies deleted on FILE-01");
});

test("an unchecked rumour turns a routine backup into a break-in, and checking it stops that", () => {
  const backup = (check: boolean) => {
    const incident = analyse(sampleLog, sampleReports, check).incidents.find((i) => i.title.startsWith("Large transfer"))!;
    return compareExplanations(incident, sampleReports, check);
  };
  assert.equal(backup(false).best?.id, "outsider");
  assert.equal(backup(true).ranked[0].id, "normal");
  assert.equal(backup(true).best, undefined); // Not refuted is not the same as proved.
  assert.equal(backup(true).ranked.at(-1)!.against, 1); // S6 counts once, not twice.
});

test("the break-in explanation survives a fake approval and rests on less without login logs", () => {
  const compare = (log: string) => compareExplanations(analyse(log, sampleReports).incidents[0], sampleReports);
  const full = compare(sampleLog);
  assert.deepEqual([full.best?.id, full.dependsOn.length], ["outsider", 0]);
  const fake = compare(`${sampleLog}\n${FAKE_EXCUSE}`);
  assert.deepEqual(fake.ranked.map((e) => e.against), full.ranked.map((e) => e.against));
  assert.equal(fake.clues.find((c) => c.id.startsWith("excuse"))?.useful, false);
  const blind = compare(sampleLog.split("\n").filter((l) => !/ auth /.test(l)).join("\n"));
  assert.deepEqual(blind.dependsOn.map((c) => c.id), ["claim-203.0.113.45"]);
});

test("a person can change a rating, and the result follows", () => {
  const incident = analyse(sampleLog, sampleReports).incidents[0];
  const changes = Object.fromEntries(compareExplanations(incident, sampleReports).clues.map((c) => [c.id, { outsider: "against" as const, insider: "fits" as const }]));
  assert.equal(compareExplanations(incident, sampleReports, true, changes).best?.id, "insider");
});

test("the link reader refuses private addresses, however they are written", async () => {
  for (const url of ["http://127.0.0.1/", "http://localhost/", "http://2130706433/", "http://[::ffff:10.0.0.1]/", "http://169.254.169.254/latest/", "http://10.0.0.1/"])
    await assert.rejects(readLink(url), /private address/, url);
  for (const url of ["file:///etc/passwd", "http://user:pw@example.com/", "http://example.com:22/", "nonsense"]) await assert.rejects(readLink(url), LinkError, url);
});

test("the link reader also refuses a public page that redirects to a private address", async (t) => {
  t.mock.method(https, "get", (_url: URL, _options: object, done: (r: object) => void) => {
    done({ statusCode: 302, headers: { location: "http://169.254.169.254/latest/" }, destroy() {} });
    return { on() {} };
  });
  await assert.rejects(readLink("https://example.com/"), /private address/);
});

test("an email becomes one ungraded report with its sender and time", async () => {
  const { drafts, problem } = await readEmail("From: Press Office <press@example.org>\r\nSubject: Update\r\nDate: Fri, 11 Dec 2026 11:30:00 +0200\r\nContent-Type: text/plain\r\n\r\nNo customer data was stolen.\r\n");
  assert.deepEqual(drafts, [{ title: "Email from Press Office: Update", text: "No customer data was stolen.", reliability: "F", credibility: 6, published: "2026-12-11T09:30", url: undefined }]);
  assert.equal(problem, undefined);
});

test("times are worked out from the day the report was published, or not at all", () => {
  const when = (text: string, published?: string) => momentsIn([{ ...sampleReports[0], text, published }]).map((m) => m.when);
  assert.deepEqual(when("The fire started last night at 9.", "2026-12-11T10:00"), ["2026-12-10 21:00"]);
  assert.deepEqual(when("The fire started last night at 9."), []);
  assert.deepEqual(when("At 02:14 the server restarted."), ["02:14"]);
  assert.deepEqual([when("Block it now."), when("Block it now.", "2026-12-11T10:00")], [[], []]);
  assert.deepEqual(when("It was used in attacks this month.", "2026-12-11T10:00"), []);
});

test("people and places are found, but part of a company name is not a place", () => {
  assert.deepEqual(peopleAndPlaces("Sarah Khan met Dr James Patel in Salford."), [{ name: "Sarah Khan", type: "person" }, { name: "James Patel", type: "person" }, { name: "Salford", type: "place" }]);
  assert.deepEqual(peopleAndPlaces("It attacked Harrow Freight.", ["Harrow Freight"]), []);
});

test("an AI finding needs a real quote, and never lowers a priority", () => {
  const { events, incidents } = analyse(sampleLog, sampleReports);
  const { line } = incidents[0].events.find((e) => e.kind === "proc")!;
  const answer = (claims: object[], log?: object) => `Here you go:\n\`\`\`json\n${JSON.stringify({ claims, log })}\n\`\`\``;
  const claim = { claim: "The attack came from 198.51.100.20", report: "S4", stance: "supports", quote: "came from 198.51.100.20", reason: "It says so." };
  const check = (a: string) => checkFindings(a, sampleReports, events).checked;
  assert.equal(check(answer([claim]))[0].rejected, undefined);
  assert.match(check(answer([{ ...claim, quote: "came from 198.51.100.2" }]))[0].rejected ?? "", /not in S4/); // Cuts an address short.
  assert.match(check(answer([{ ...claim, report: "S99" }]))[0].rejected ?? "", /no report called S99/);
  assert.match(check(answer([{ ...claim, quote: "It" }]))[0].rejected ?? "", /not in S4/); // Too short to prove anything.
  assert.match(check(answer([{ ...claim, stance: "contradicts" }]))[0].warning ?? "", /other way/);
  const log = (verdict: string, quote: string) => check(answer([], { verdict, reason: "x", evidence: [{ line, quote }] }))[0];
  assert.equal(log("attack", "vssadmin delete shadows").rejected, undefined);
  assert.match(log("attack", "mimikatz.exe sekurlsa").rejected ?? "", /None of its quotes/);
  assert.match(log("harmless", "vssadmin delete shadows").warning ?? "", /never lowers/);
  assert.match(checkFindings("Sorry, I cannot help.", sampleReports, events).problem ?? "", /not valid JSON/);
});
