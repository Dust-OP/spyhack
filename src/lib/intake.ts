import { refang } from "ioc-extractor";
import { parseLog } from "./detect.ts";
import { readReports, type Draft } from "./import.ts";
import { isSyslog, isWebLog, windowsRow } from "./log-formats.ts";
import { FILE_TYPES, maxBytes, readFile } from "./read-file.ts";

// One box for everything. It works out whether someone gave web links, security log
// lines or reports, so nobody has to choose a form first.

export type Intake = { drafts: Draft[]; logLines: string[]; links: string[]; problems: string[] };
export const INTAKE_FILES = `${FILE_TYPES},.log,.jsonl,.ndjson`;

const LINK = /^https?:\/\/\S+$/i;
// A sentence can start with a date too, so a log line also needs a field such as host=FILE-01.
const isLog = (line: string) => !!windowsRow(line) || isSyslog(line) || (/\s\w+=\S/.test(line) && parseLog(line).events.length === 1);
/** Threat reports write 203[.]0[.]113[.]9 so nobody opens it by mistake. Our checks need the plain address. */
const plain = (d: Draft): Draft => ({ ...d, title: refang(d.title), text: refang(d.text) });

/** One JSON list of Windows events becomes one line for each event. */
function windowsLines(text: string): string[] | undefined {
  if (!/^\s*\[/.test(text)) return undefined;
  try {
    const rows: unknown = JSON.parse(text);
    const lines = Array.isArray(rows) ? rows.map((r) => JSON.stringify(r)) : [];
    return lines.length && lines.every((l) => windowsRow(l)) ? lines : undefined;
  } catch {
    return undefined;
  }
}
const HEADER = /^\s*(title|source|date|published|link|url|grade)\s*:/i;

export function sort(text: string): Intake {
  const out: Intake = { drafts: [], logLines: [], links: [], problems: [] };
  const lines = text.split(/\r?\n/);
  const filled = lines.map((l) => l.trim()).filter(Boolean);
  if (filled.length && filled.every((l) => LINK.test(l))) return { ...out, links: [...new Set(filled)] };
  const windows = windowsLines(text);
  if (windows) return { ...out, logLines: windows };
  if (filled.some(isWebLog)) out.problems.push("We cannot read web server logs yet, so those lines were left out.");
  out.logLines = lines.filter(isLog).map((l) => l.trim());
  const rest = lines.filter((l) => !isLog(l) && !isWebLog(l)).join("\n");
  if (!rest.trim()) return out;
  // Blank lines split reports only when the parts are labelled. Otherwise they are paragraphs of one report.
  const parts = rest.split(/\n\s*\n/);
  const several = /^\s*-{3,}\s*$/m.test(rest) || parts.filter((p) => HEADER.test(p)).length > 1 || /^\s*[[{]/.test(rest);
  const { drafts, problem } = readReports(several ? rest : parts.join("\n"));
  return { ...out, drafts: drafts.map(plain), problems: [...out.problems, ...(problem ? [problem] : [])] };
}

type Picked = Parameters<typeof readFile>[0];
export async function sortFile(file: Picked): Promise<Intake> {
  const result = (drafts: Draft[], problem?: string): Intake => ({ drafts, logLines: [], links: [], problems: problem ? [`${file.name}: ${problem}`] : [] });
  try {
    if (/\.(log|txt|json|jsonl|ndjson)$/i.test(file.name) && file.size <= maxBytes(file.name)) {
      const found = sort(await file.text());
      if (found.logLines.length) return found;
      if (/\.(log|jsonl|ndjson)$/i.test(file.name)) return result([], "No log lines we can read. We read Linux login logs, Windows events saved as JSON, and lines with fields such as host=FILE-01.");
    }
    const { drafts, problem } = await readFile(file);
    return result(drafts.map(plain), problem);
  } catch {
    return result([], "This file could not be read.");
  }
}

/**
 * Websites that only public bodies can use get a starting grade. Everything else stays
 * ungraded, and so does email, because a sender's name is easy to fake.
 */
export function withSuggestedGrade(draft: Draft): Draft {
  if (draft.reliability !== "F" || draft.credibility !== 6 || !draft.url || !URL.canParse(draft.url)) return draft;
  const { hostname, protocol } = new URL(draft.url);
  return protocol === "https:" && /\.(gov\.uk|police\.uk|nhs\.uk|gov)$/.test(hostname) ? { ...draft, reliability: "B", credibility: 3 } : draft;
}
