// Runs the parts of the Sigma rule format that our imported rules use.
// Format: https://github.com/SigmaHQ/sigma-specification

type Scalar = string | number | null;
type FieldMap = Record<string, Scalar | Scalar[]>;
export type Detection = Record<string, FieldMap | FieldMap[] | string>;
export type SigmaRule = {
  id: string;
  title: string;
  author: string;
  level: "high" | "critical";
  path: string;
  techniques: string[];
  detection: Detection;
};

const MODIFIERS = new Set(["contains", "startswith", "endswith", "all", "windash", "re", "i"]);
const DASHES = ["-", "/", "–", "—", "―"];

/** Sigma text is case-insensitive, with * and ? as wildcards and \ to escape them. */
function toPattern(value: string, modifiers: string[]): RegExp {
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (c === "\\" && ["*", "?", "\\"].includes(value[i + 1])) {
      out += "\\" + value[++i];
    } else if (c === "*") out += ".*";
    else if (c === "?") out += ".";
    else if (modifiers.includes("windash") && c === "-" && !/\w/.test(value[i - 1] ?? "")) out += `[${DASHES.map((d) => "\\u" + d.charCodeAt(0).toString(16).padStart(4, "0")).join("")}]`;
    else out += c.replace(/[.+^${}()|[\]\\/]/g, "\\$&");
  }
  const start = modifiers.includes("contains") || modifiers.includes("endswith") ? "" : "^";
  const end = modifiers.includes("contains") || modifiers.includes("startswith") ? "" : "$";
  return new RegExp(start + out + end, "is");
}

function fieldMatches(key: string, expected: Scalar | Scalar[], event: Record<string, string>) {
  const [field, ...modifiers] = key.split("|");
  const unknown = modifiers.find((m) => !MODIFIERS.has(m));
  if (unknown || !field) throw new Error(`Unsupported field: ${key}`);
  const actual = event[field];
  const one = (value: Scalar) => {
    if (value === null || value === "") return !actual;
    if (actual === undefined) return false;
    if (modifiers.includes("re")) return new RegExp(String(value), modifiers.includes("i") ? "i" : "").test(actual);
    return toPattern(String(value), modifiers).test(actual);
  };
  const values = Array.isArray(expected) ? expected : [expected];
  // Test every value rather than stopping early, so the import script sees any that cannot run.
  const results = values.map(one);
  return modifiers.includes("all") ? results.every(Boolean) : results.some(Boolean);
}

function selectionMatches(selection: FieldMap | FieldMap[], event: Record<string, string>): boolean {
  if (Array.isArray(selection)) return selection.some((s) => selectionMatches(s, event));
  if (typeof selection !== "object" || selection === null) throw new Error("Keyword searches are not supported");
  // Check every field rather than stopping early, so an unsupported one is never missed.
  return Object.entries(selection).map(([k, v]) => fieldMatches(k, v, event)).every(Boolean);
}

export function matchesRule(detection: Detection, event: Record<string, string>): boolean {
  const { condition, ...selections } = detection;
  if (typeof condition !== "string") throw new Error("Unsupported condition");
  const results = new Map(
    Object.entries(selections).map(([name, s]) => [name, selectionMatches(s as FieldMap | FieldMap[], event)]),
  );
  const tokens = condition.match(/\(|\)|[^\s()]+/g) ?? [];
  let i = 0;

  function term(): boolean {
    const token = tokens[i++];
    if (token === "not") return !term();
    if (token === "(") {
      const value = either();
      if (tokens[i++] !== ")") throw new Error("Unbalanced condition");
      return value;
    }
    if ((token === "1" || token === "all") && tokens[i] === "of") {
      i++;
      const target = tokens[i++];
      const names = [...results.keys()].filter((n) =>
        target === "them" ? !n.startsWith("_") : target.endsWith("*") ? n.startsWith(target.slice(0, -1)) : n === target,
      );
      if (!names.length) throw new Error(`Nothing matches ${target}`);
      return token === "all" ? names.every((n) => results.get(n)) : names.some((n) => results.get(n));
    }
    if (!results.has(token)) throw new Error(`Unknown name: ${token}`);
    return results.get(token)!;
  }
  function both(): boolean {
    let value = term();
    while (tokens[i] === "and") {
      i++;
      const next = term();
      value = value && next;
    }
    return value;
  }
  function either(): boolean {
    let value = both();
    while (tokens[i] === "or") {
      i++;
      const next = both();
      value = value || next;
    }
    return value;
  }
  const value = either();
  if (i !== tokens.length) throw new Error("Unsupported condition");
  return value;
}
