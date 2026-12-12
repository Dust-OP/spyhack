import assert from "node:assert/strict";
import { test } from "node:test";
import { analyse } from "../src/lib/detect.ts";
import { fromWindows } from "../src/lib/windows.ts";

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
