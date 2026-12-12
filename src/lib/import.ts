import type { Credibility, Reliability, Report } from "./case.ts";

// Turns pasted text or a dropped file into draft reports. It runs in the browser, so
// nothing is uploaded. A date we cannot read is left empty, never guessed.

export type Draft = Omit<Report, "id">;
export const MAX_REPORTS = 200;

const clean = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");

/** Reads ISO dates and UK dates (day first). Anything else returns undefined. */
export function readDate(value: string): string | undefined {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  const uk = value.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})(?:,?\s+(\d{1,2}):(\d{2}))?/);
  const [y, m, d, h = "00", min = "00"] = iso ? iso.slice(1) : uk ? [uk[3], uk[2], uk[1], uk[4], uk[5]] : [];
  if (!y) return undefined;
  const out = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}T${h.padStart(2, "0")}:${min}`;
  const check = new Date(`${out}Z`);
  return !Number.isNaN(check.getTime()) && check.getUTCDate() === Number(d) ? out : undefined;
}

function draft(f: { title?: string; text: string; date?: string; url?: string; grade?: string; reliability?: string; credibility?: string }): Draft | null {
  const text = f.text.trim();
  if (!text) return null;
  const grade = (f.grade || `${f.reliability ?? ""}${f.credibility ?? ""}`).toUpperCase().match(/^([A-F])([1-6])$/);
  const start = text.split(/\s+/).slice(0, 8).join(" ");
  return {
    title: f.title?.trim() || (start.length < text.length ? `${start}…` : start),
    text,
    // Nobody has judged an imported report yet, so it starts as "cannot be judged".
    reliability: (grade?.[1] ?? "F") as Reliability,
    credibility: Number(grade?.[2] ?? 6) as Credibility,
    published: f.date ? readDate(f.date.trim()) : undefined,
    url: f.url && /^https?:\/\//i.test(f.url.trim()) ? f.url.trim() : undefined,
  };
}

/** CSV with quoted fields, doubled quotes and line breaks inside quotes (RFC 4180). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]];
  let cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === ",") { rows[rows.length - 1].push(cell); cell = ""; }
    else if (c === "\n") { rows[rows.length - 1].push(cell.replace(/\r$/, "")); cell = ""; rows.push([]); }
    else cell += c;
  }
  rows[rows.length - 1].push(cell.replace(/\r$/, ""));
  return rows.filter((r) => r.some((x) => x.trim()));
}

const NAMES: Record<string, string[]> = {
  title: ["title", "source", "name", "headline", "author"],
  text: ["text", "content", "body", "message", "report", "description"],
  date: ["published", "date", "time", "timestamp", "created_at"],
  url: ["url", "link"],
  grade: ["grade"],
  reliability: ["reliability"],
  credibility: ["credibility"],
};

function fromRecord(row: Record<string, unknown>): Draft | null {
  const lower = Object.fromEntries(Object.entries(row).map(([k, v]) => [k.trim().toLowerCase(), clean(v)]));
  const get = (f: string) => NAMES[f].map((n) => lower[n]).find(Boolean);
  return draft({ title: get("title"), text: get("text") ?? "", date: get("date"), url: get("url"), grade: get("grade"), reliability: get("reliability"), credibility: get("credibility") });
}

function fromBlock(block: string): Draft | null {
  const found: Record<string, string> = {};
  const lines = block.trim().split("\n");
  // Optional lines at the top, such as "Source: Police statement" or "Grade: A1".
  while (lines.length > 1) {
    const m = lines[0].match(/^\s*(title|source|date|published|link|url|grade)\s*:\s*(.+)$/i);
    if (!m) break;
    const key = m[1].toLowerCase();
    found[Object.keys(NAMES).find((k) => NAMES[k].includes(key)) ?? key] = m[2].trim();
    lines.shift();
  }
  return draft({ ...found, text: lines.join("\n") });
}

export function readReports(input: string, fileName = ""): { drafts: Draft[]; problem?: string } {
  const text = input.replace(/^﻿/, "").replace(/\r\n/g, "\n").trim();
  if (!text) return { drafts: [] };
  let drafts: (Draft | null)[];
  if (/\.json$/i.test(fileName) || (!fileName && /^[[{]/.test(text))) {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return { drafts: [], problem: "This is not valid JSON." };
    }
    const box = data as { reports?: unknown; sources?: unknown } | null;
    const rows = Array.isArray(data) ? data : Array.isArray(box?.reports) ? box.reports : Array.isArray(box?.sources) ? box.sources : null;
    if (!rows) return { drafts: [], problem: 'The JSON needs a list of reports, or an object with "reports".' };
    drafts = rows.map((r) => (typeof r === "string" ? draft({ text: r }) : r && typeof r === "object" ? fromRecord(r as Record<string, unknown>) : null));
  } else if (/\.csv$/i.test(fileName)) {
    const [head = [], ...rows] = parseCsv(text);
    if (!head.some((h) => NAMES.text.includes(h.trim().toLowerCase()))) return { drafts: [], problem: 'The CSV needs a column called "text".' };
    drafts = rows.map((r) => fromRecord(Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""]))));
  } else {
    const blocks = /^\s*-{3,}\s*$/m.test(text) ? text.split(/^\s*-{3,}\s*$/m) : text.split(/\n\s*\n/);
    drafts = blocks.map(fromBlock);
  }
  const good = drafts.filter((d): d is Draft => !!d);
  if (!good.length) return { drafts: [], problem: "No report text found." };
  if (good.length > MAX_REPORTS) return { drafts: good.slice(0, MAX_REPORTS), problem: `Only the first ${MAX_REPORTS} of ${good.length} reports are shown.` };
  const empty = drafts.length - good.length;
  return { drafts: good, problem: empty ? `${empty} had no text and ${empty === 1 ? "was" : "were"} skipped.` : undefined };
}
