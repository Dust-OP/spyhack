import type { LogEvent } from "./detect.ts";

// Turns recorded Windows events (Sysmon and the Security log, one JSON object each) into
// the app's own events, so real logs go through the same rules as the sample case.

export type WindowsEvent = Record<string, unknown>;

/** The Security log uses different names from the ones Sigma rules expect. */
const RENAMED: Record<string, string> = { NewProcessName: "Image", ParentProcessName: "ParentImage" };
const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
const shortName = (v: string) => v.replace(/^.*\\/, "");

export function fromWindows(rows: WindowsEvent[]): LogEvent[] {
  const events: LogEvent[] = [];
  const started = new Map<string, { at: number; sysmon: boolean }>();
  rows.forEach((row, i) => {
    const id = Number(row.EventID);
    const channel = text(row.Channel).toLowerCase();
    const sysmon = channel.includes("sysmon");
    const security = channel === "security";
    const time = Date.parse(text(row["@timestamp"]) || text(row.UtcTime) || text(row.EventTime));
    if (Number.isNaN(time)) return;
    const host = (text(row.Hostname) || text(row.Computer)).split(".")[0].toUpperCase();
    const add = (kind: string, action: string, fields: Record<string, string>, windows?: Record<string, string>) =>
      events.push({ line: i + 1, raw: `${new Date(time).toISOString()} ${kind} ${action} host=${host}`, time, kind, action, fields: Object.fromEntries(Object.entries({ host, ...fields }).filter(([, v]) => v)), ...(windows && { windows }) });

    if ((sysmon && id === 1) || (security && id === 4688)) {
      const windows = Object.fromEntries(Object.entries(row).map(([k, v]) => [RENAMED[k] ?? k, text(v)]).filter(([, v]) => v));
      const pid = Number(sysmon ? row.ProcessId : row.NewProcessId);
      // Both logs record the same start. Keep the Sysmon one, which says more.
      const key = `${host}|${pid}|${(windows.Image ?? "").toLowerCase()}`;
      const target = text(row.TargetUserName);
      const user = sysmon ? text(row.User) : target && target !== "-" ? target : text(row.SubjectUserName);
      const before = started.get(key);
      if (before && before.sysmon !== sysmon && Math.abs(events[before.at].time - time) < 60_000) {
        if (!sysmon) return;
        events[before.at] = { ...events[before.at], line: i + 1, fields: { ...events[before.at].fields, cmd: windows.CommandLine || windows.Image, user: shortName(user) }, windows };
        before.sysmon = true;
        return;
      }
      started.set(key, { at: events.length, sysmon });
      add("proc", "start", { user: shortName(user), cmd: windows.CommandLine || windows.Image || "" }, windows);
    } else if (security && (id === 4624 || id === 4625)) {
      const src = text(row.IpAddress).replace(/^::ffff:/, "");
      if (/^\d+(\.\d+){3}$/.test(src) && src !== "127.0.0.1")
        add("auth", id === 4624 ? "login_ok" : "login_fail", { user: text(row.TargetUserName), src });
    } else if (security && id === 1102) add("log", "cleared", { user: text(row.SubjectUserName) });
  });
  return events.sort((a, b) => a.time - b.time || a.line - b.line);
}
