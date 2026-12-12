import assert from "node:assert/strict";
import test from "node:test";
import { splitCase, sampleLog, sampleReports } from "../src/lib/case.ts";
import { analyse, parseLog } from "../src/lib/detect.ts";
import { findEntities } from "../src/lib/entities.ts";
import { sort, sortFile } from "../src/lib/intake.ts";
import { readSyslog } from "../src/lib/log-formats.ts";

const file = (name: string, text: string) => ({ name, size: text.length, text: async () => text, arrayBuffer: async () => new TextEncoder().encode(text).buffer as ArrayBuffer });
const ssh = (second: number, text: string) => `Dec 10 06:55:${String(second).padStart(2, "0")} web-1 sshd[24200]: ${text}`;

test("A real Linux login log goes through the same rules as the sample", () => {
  const lines = [...Array.from({ length: 12 }, (_, i) => ssh(i, "Failed password for root from 203.0.113.5 port 4711 ssh2")), ssh(30, "Accepted password for root from 203.0.113.5 port 4711 ssh2"), ssh(31, "pam_unix(sshd:session): session opened for user root by (uid=0)")];
  const read = sort(lines.join("\n"));
  assert.equal(read.logLines.length, 14);
  assert.equal(read.drafts.length, 0);
  const { incidents, rejected } = analyse(read.logLines.join("\n"), []);
  assert.deepEqual(rejected, []);
  assert.ok(incidents[0].alerts.some((a) => a.title === "root taken over on web-1"));
});

test("Login lines are read the way sshd means them", () => {
  const one = (text: string) => readSyslog(ssh(1, text), 1)?.map((e) => [e.kind, e.action, e.fields.user, e.fields.src]);
  assert.deepEqual(one("Failed password for invalid user web admin from 203.0.113.5 port 1 ssh2"), [["auth", "login_fail", "web admin", "203.0.113.5"]]);
  assert.equal(one("message repeated 5 times: [ Failed password for root from 203.0.113.5 port 1 ssh2]")?.length, 5);
  assert.equal(one("Failed none for root from 203.0.113.5 port 1 ssh2")?.[0][0], "other");
  // The year is missing, so a December line read in January belongs to last year.
  assert.equal(new Date(readSyslog(ssh(1, "x"), 1, Date.UTC(2027, 0, 5))![0].time).getUTCFullYear(), 2026);
  assert.equal(readSyslog("Note to staff: the office is closed.", 1), undefined);
});

test("Windows events saved as JSON are read, one per line or as a list", async () => {
  const row = { EventID: 1, Channel: "Microsoft-Windows-Sysmon/Operational", "@timestamp": "2026-12-10T10:00:00Z", Hostname: "pc-7.corp.example", ProcessId: "44", Image: "C:\\Windows\\System32\\vssadmin.exe", CommandLine: "vssadmin delete shadows /all /quiet", User: "CORP\\sam" };
  const list = await sortFile(file("events.json", JSON.stringify([row, { ...row, EventID: 3 }])));
  const lines = await sortFile(file("events.jsonl", `${JSON.stringify(row)}\n${JSON.stringify({ ...row, EventID: 3 })}`));
  assert.equal(list.logLines.length, 2);
  assert.deepEqual(list.logLines, lines.logLines);
  const { incidents } = analyse(list.logLines.join("\n"), []);
  assert.equal(incidents[0].title, "Recovery copies deleted on PC-7");
  assert.match(incidents[0].events[0].raw, /cmd="vssadmin delete shadows \/all \/quiet"/);
  assert.equal(parseLog(`\n${JSON.stringify(row)}`).events[0].line, 2);
  // A JSON list of reports is still a list of reports.
  assert.equal((await sortFile(file("r.json", '[{"title":"A","text":"One"}]'))).drafts.length, 1);
});

test("Web server logs are refused with a reason, not turned into a report", () => {
  const read = sort('192.0.2.1 - - [01/Apr/2026:12:00:00 +0000] "GET /a HTTP/1.1" 200 1234');
  assert.equal(read.drafts.length, 0);
  assert.match(read.problems[0], /web server logs/);
});

test("Disguised addresses in threat reports are read, and file names are not websites", () => {
  const [report] = sort("The attack came from 203[.]0[.]113[.]9 and hxxps://login-update[.]ru/a.").drafts;
  assert.match(report.text, /203\.0\.113\.9 and https:\/\/login-update\.ru/);
  assert.deepEqual(findEntities(`${report.text} See README.md and report.zip.It is done.`).map((e) => e.name), ["203.0.113.9", "login-update.ru"]);
});

test("The made-up case can be told apart from a person's own", () => {
  assert.deepEqual([splitCase(sampleLog, sampleReports).hasSample, splitCase(sampleLog, sampleReports).hasOwn], [true, false]);
  assert.deepEqual([splitCase("", []).hasSample, splitCase("", []).hasOwn], [false, false]);
  assert.equal(splitCase(`${sampleLog}\n${ssh(1, "x")}`, []).hasOwn, true);
});
