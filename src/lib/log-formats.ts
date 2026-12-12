import type { LogEvent } from "./detect.ts";
import { fromWindows, type WindowsEvent } from "./windows.ts";

// Reads real logs next to our own format: Linux login logs (sshd) and Windows events
// saved as JSON. The two patterns marked below are adapted from gmowses/log-parser,
// MIT License, Copyright (c) 2026 Gabriel Mowses.

/** From log-parser, with the process number split off. Newer systems write a full date. */
const SYSLOG = /^(\w{3}\s+\d{1,2}\s+[\d:]{8}|\d{4}-\d\d-\d\dT\S+)\s+(\S+)\s+([\w./()-]+)(?:\[\d+\])?:\s+(.*)$/;
/** From log-parser: Apache and Nginx visits. */
const WEB = /^(\S+)\s+\S+\s+\S+\s+\[([^\]]+)\]\s+"(\w+)\s+(\S+)\s+\S+"\s+(\d+)\s+(\d+|-)(.*)$/;

const LOGIN = /^(Failed|Accepted) (\S+) for (?:invalid user )?(.*?) from (\S+) port \d+/;
const REPEATED = /^message repeated (\d+) times: \[ ?(.*?)\]?$/;
const DAY = 86_400_000;

/** These logs leave out the year, so take the latest one that is not in the future. */
function timeOf(value: string, given?: number): number {
  if (/^\d{4}-/.test(value)) return Date.parse(value);
  // Read the clock only here, because a page built ahead of time must not depend on it.
  const now = given ?? Date.now();
  const year = new Date(now).getUTCFullYear();
  const time = Date.parse(`${value} ${year} UTC`);
  return time > now + DAY ? Date.parse(`${value} ${year - 1} UTC`) : time;
}

export const isWebLog = (line: string) => WEB.test(line.trim());
export const isSyslog = (line: string) => SYSLOG.test(line.trim());

/** Undefined when the line is in another format. A line with no login still counts as read. */
export function readSyslog(raw: string, line: number, now?: number): LogEvent[] | undefined {
  const match = raw.trim().match(SYSLOG);
  const time = match ? timeOf(match[1], now) : NaN;
  if (!match || Number.isNaN(time)) return undefined;
  const [, , host, program, text] = match;
  const repeated = text.match(REPEATED);
  const login = /^sshd/.test(program) ? (repeated?.[2] ?? text).match(LOGIN) : null;
  const base = { line, raw: raw.trim(), time };
  // "Failed none" is only the client asking which ways to log in are allowed.
  if (!login || login[2] === "none") return [{ ...base, kind: "other", action: "note", fields: { host } }];
  const event: LogEvent = { ...base, kind: "auth", action: login[1] === "Accepted" ? "login_ok" : "login_fail", fields: { host, user: login[3] || "(empty)", src: login[4] } };
  return Array.from({ length: Math.min(Number(repeated?.[1] ?? 1), 1000) }, () => event);
}

export function windowsRow(line: string): WindowsEvent | undefined {
  if (!line.trim().startsWith("{")) return undefined;
  try {
    const row: unknown = JSON.parse(line);
    return row && typeof row === "object" && "EventID" in row ? (row as WindowsEvent) : undefined;
  } catch {
    return undefined;
  }
}

/** The rows keep the line each one came from. */
export function readWindows(rows: { row: WindowsEvent; line: number }[]): LogEvent[] {
  return fromWindows(rows.map((r) => r.row)).map((e) => ({
    ...e,
    line: rows[e.line - 1].line,
    raw: `${new Date(e.time).toISOString()} ${e.kind} ${e.action} ${Object.entries(e.fields).map(([k, v]) => `${k}=${/\s/.test(v) ? `"${v}"` : v}`).join(" ")}`,
  }));
}
