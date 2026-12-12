// Checks a finished report: which statements name a source, and is that source real?
// The word count and the rule (6 or more words need a source, unless marked as worked out
// by the tool) come from maxgfr/ultrasearch src/check.ts (MIT), cut down to our report.

const MIN_CLAIM_WORDS = 6;
/** Put after a statement the app worked out itself, so it is not mistaken for a reported fact. */
export const WORKED_OUT = "[worked out by the app]";

function claimWordCount(unit: string): number {
  const stripped = unit
    .replace(/\[[^\]\n]+\](?!\()/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*`_~|]/g, " ");
  return stripped.split(/\s+/).filter((w) => /[\p{L}\p{N}]{2,}/u.test(w)).length;
}

export type Citations = { total: number; sourced: number; workedOut: number; unsourced: string[]; missing: string[] };

export function checkCitations(markdown: string, known: string[]): Citations {
  const result: Citations = { total: 0, sourced: 0, workedOut: 0, unsourced: [], missing: [] };
  const real = new Set([...known, "logs"]);
  let section = "";
  for (const line of markdown.split("\n")) {
    if (line.startsWith("#")) { section = line.replace(/^#+\s*/, ""); continue; }
    // The question is not a statement, and the source table is the list itself.
    if (section === "Question" || section === "Sources" || claimWordCount(line) < MIN_CLAIM_WORDS) continue;
    const cited = [...line.matchAll(/\[((?:S\d+|logs)(?:,\s*(?:S\d+|logs))*)\]/g)].flatMap((m) => m[1].split(/,\s*/));
    result.total++;
    for (const id of cited) if (!real.has(id) && !result.missing.includes(id)) result.missing.push(id);
    if (cited.some((id) => real.has(id))) result.sourced++;
    else if (line.includes(WORKED_OUT)) result.workedOut++;
    else result.unsourced.push(line.replace(/^-\s*/, "").slice(0, 160));
  }
  return result;
}
