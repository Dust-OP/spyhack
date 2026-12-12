import * as chrono from "chrono-node";
import type { Report } from "./case.ts";
import { sentences } from "./entities.ts";

// UK dates, plus one fix: chrono reads "last night at 9" as 9 in the morning.
const reader = chrono.en.GB.clone();
reader.refiners.push({
  refine: (_context, results) => {
    for (const { text, start } of results) {
      const hour = start.get("hour") ?? 0;
      if (/\b(night|evening)\b/i.test(text) && !start.isCertain("meridiem") && hour >= 5 && hour < 12) start.assign("hour", hour + 12);
    }
    return results;
  },
});

export type Moment = { when: string; text: string; id: string };

/**
 * Finds when things happened, using chrono. "Last night at 9" is worked out from the day
 * the report was published. Without that day, only written times and dates are used.
 */
export function momentsIn(reports: Report[]): Moment[] {
  return reports
    .flatMap((r) => {
      const base = r.published ? new Date(`${r.published}Z`) : undefined;
      return sentences(r.text).flatMap((text): Moment[] => {
        const [found] = reader.parse(text, { instant: base ?? new Date(0), timezone: 0 });
        const start = found?.start;
        if (!start || /^(?:right |just )?now$/i.test(found.text)) return [];
        const two = (k: "month" | "day" | "hour" | "minute") => String(start.get(k) ?? 0).padStart(2, "0");
        const time = start.isCertain("hour") ? `${two("hour")}:${two("minute")}` : "";
        const named = start.isCertain("day") || start.isCertain("weekday");
        const dated = base ? named || !!time : /\d{4}/.test(found.text) && start.isCertain("day") && start.isCertain("month");
        if (!dated && (!time || named)) return [];
        return [{ when: [dated && `${start.get("year")}-${two("month")}-${two("day")}`, time].filter(Boolean).join(" "), text, id: r.id }];
      });
    })
    .sort((a, b) => Number(a.when.length < 6) - Number(b.when.length < 6) || a.when.localeCompare(b.when));
}
