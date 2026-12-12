import { readReports, type Draft } from "./import.ts";

// Reads dropped files in the browser, so they are never uploaded. PDF text comes from
// unpdf (Mozilla's PDF.js) and emails from postal-mime. Both load only when needed.

const MAX_TEXT = 20_000;
export const FILE_TYPES = ".txt,.md,.csv,.json,.pdf,.eml";
export const maxBytes = (name: string) => (/\.(pdf|eml)$/i.test(name) ? 10_000_000 : 2_000_000);

type Result = { drafts: Draft[]; problem?: string };

/** One long document becomes one report. Nobody has graded it yet, so it starts as F6. */
export function asReport(f: { title: string; text: string; published?: string; url?: string }): Result {
  const text = f.text.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*/g, "\n\n").trim();
  if (!text) return { drafts: [], problem: "No text found." };
  return {
    drafts: [{ title: f.title.slice(0, 200), text: text.slice(0, MAX_TEXT), reliability: "F", credibility: 6, published: f.published, url: f.url }],
    problem: text.length > MAX_TEXT ? `Only the first ${MAX_TEXT.toLocaleString("en-GB")} characters were kept.` : undefined,
  };
}

export async function readPdf(bytes: ArrayBuffer, name: string, url?: string): Promise<Result> {
  const { extractText } = await import("unpdf");
  try {
    const { text } = await extractText(new Uint8Array(bytes), { mergePages: true });
    if (!text.trim()) return { drafts: [], problem: "This PDF has no text in it. It may be a scan." };
    return asReport({ title: name.replace(/\.pdf$/i, ""), text, url });
  } catch {
    return { drafts: [], problem: "This PDF could not be read. It may be damaged or locked." };
  }
}

export async function readEmail(raw: ArrayBuffer | string): Promise<Result> {
  const { default: PostalMime } = await import("postal-mime");
  const mail = await PostalMime.parse(raw);
  const text = mail.text || (mail.html ?? "").replace(/<(style|script)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ");
  const from = mail.from?.name || mail.from?.address || "unknown sender";
  const sent = mail.date ? new Date(mail.date) : undefined;
  const result = asReport({ title: `Email from ${from}${mail.subject ? `: ${mail.subject}` : ""}`, text, published: sent && !Number.isNaN(sent.getTime()) ? sent.toISOString().slice(0, 16) : undefined });
  const files = mail.attachments.length;
  return files && result.drafts.length ? { ...result, problem: `${files} attachment${files === 1 ? " was" : "s were"} not read.` } : result;
}

export async function readFile(file: { name: string; size: number; text(): Promise<string>; arrayBuffer(): Promise<ArrayBuffer> }): Promise<Result> {
  if (!/\.(txt|md|csv|json|pdf|eml)$/i.test(file.name)) return { drafts: [], problem: "Use a txt, md, csv, json, pdf or eml file." };
  if (file.size > maxBytes(file.name)) return { drafts: [], problem: `Larger than ${maxBytes(file.name) / 1e6} MB.` };
  if (/\.pdf$/i.test(file.name)) return readPdf(await file.arrayBuffer(), file.name);
  if (/\.eml$/i.test(file.name)) return readEmail(await file.arrayBuffer());
  return readReports(await file.text(), file.name);
}
