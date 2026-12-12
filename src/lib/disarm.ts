import data from "../data/disarm.json" with { type: "json" };
import type { Check } from "./verify.ts";

// Names the method behind a claim, using ids from the open DISARM list. It describes what
// the text does. It never says who did it or that they meant to, because we cannot see that.

export type Method = { id: string; name: string; url: string; why: string; reports: string[] };
const named = (id: string) => data.techniques.find((t) => t.id === id)!;

/** Nothing is named for a supported claim: copying a true statement is not disinformation. */
export function methodsFor(check: Check): Method[] {
  if (check.verdict === "Supported") return [];
  const methods: Method[] = [];
  const add = (id: string, reports: string[], why: string) => methods.push({ id, name: named(id).name, url: named(id).url, why, reports });
  const spreading = check.evidence.filter((e) => e.stance === "supports").map((e) => e.report);

  const copies = spreading.filter((r) => r.repeats && r.shared);
  if (copies.length) add("T0084.001", copies.map((r) => r.id), `${copies.map((r) => `${r.id} copies ${Math.round((r.shared ?? 0) * 100)}% of its wording from ${r.repeats}`).join(", and ")}.`);
  const repeats = spreading.filter((r) => r.repeats && !r.shared);
  if (repeats.length) add("T0118", repeats.map((r) => r.id), `${repeats.map((r) => `${r.id} repeats ${r.repeats}`).join(", and ")} without new evidence, which makes the claim look better supported than it is.`);
  if (check.verdict === "Contradicted" && spreading.length) {
    const against = check.evidence.filter((e) => e.stance === "contradicts" && e.counted).map((e) => e.report.id);
    add("T0023", spreading.map((r) => r.id), `${against.join(" and ")} shows that the claim is wrong.`);
  }
  return methods;
}
