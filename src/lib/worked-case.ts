import { sampleLog, sampleReports } from "./case.ts";
import { analyse, reportsAbout, type Action, type Incident } from "./detect.ts";
import { compareExplanations } from "./explain.ts";
import { checkFindings, promptFor } from "./findings.ts";
import { answerFor, planFor } from "./plan.ts";
import { checkClaim } from "./verify.ts";
import saved from "../data/worked-case.json" with { type: "json" };

// The sample case, finished from start to end. Every number and verdict comes from the same
// code as the live app. Only two things are stored: the AI's answers, kept as
// they were given, and the decisions below, which stand in for the person in charge.

/** Our example decisions, in the order to carry them out. */
const DECISIONS: [id: string, reason: string][] = [
  ["preserve", "First, because the next steps could destroy evidence."],
  ["block-203.0.113.45", "Two sources support the claim, and nothing shows it is a company system."],
  ["disable-svc_admin", "The attacker logged in with this account."],
  ["isolate-FILE-01", "The files were changed and the data left from here."],
  ["isolate-HR-02", "The stolen account also logged in here."],
  ["fix-CVE-2021-34527-FILE-01", "Last, because it may need a restart. We do not know that the attacker used this weakness."],
];

export function workedCase() {
  const { events, alerts, incidents } = analyse(sampleLog, sampleReports);
  const about = (ip: string): Incident => incidents.find((i) => i.intel.some((m) => m.ip === ip))!;
  const [attack, rumour] = [about("203.0.113.45"), about("198.51.100.20")];

  const read = (incident: Incident, ai: { promptSha256: string; answer: string }) => {
    const related = reportsAbout(incident, sampleReports);
    const claim = incident.intel[0].claim;
    const { checked } = checkFindings(ai.answer, related, events);
    return {
      incident,
      related,
      check: checkClaim(claim, sampleReports),
      compared: compareExplanations(incident, sampleReports),
      prompt: promptFor(incident, related, incident.intel.map((m) => m.claim)),
      promptSha256: ai.promptSha256,
      checked,
      log: checked.flatMap(({ finding: f }) => (f.kind === "log" ? [f] : []))[0],
      onClaim: checked.flatMap(({ finding: f }) => (f.kind === "claim" && f.claim === claim ? [f] : [])),
    };
  };

  const needs = planFor(attack, sampleReports);
  const unchecked = analyse(sampleLog, sampleReports, false).incidents.flatMap((i) => i.actions);
  const held = rumour.actions.find((a) => a.held)!;
  // The last copy sent to the blamed address before the attack began.
  const backup = rumour.events.filter((e) => e.kind === "net" && e.time < attack.events[0].time).at(-1)!;

  return {
    model: saved.model,
    date: saved.date,
    events,
    alerts,
    incidents,
    reports: sampleReports,
    attack: read(attack, saved.attack),
    rumour: read(rumour, saved.rumour),
    needs,
    answer: answerFor(attack, needs),
    decisions: DECISIONS.flatMap(([id, reason]): { action: Action; reason: string }[] => {
      const action = attack.actions.find((a) => a.id === id && !a.held);
      return action ? [{ action, reason }] : [];
    }),
    held,
    /** True when the app would have offered the held response if nobody had checked the reports. */
    offeredUnchecked: unchecked.some((a) => a.id === held.id && !a.held),
    backup: { mb: Number(backup.fields.mb), from: backup.fields.host, hoursBefore: Math.round((attack.events[0].time - backup.time) / 3_600_000) },
  };
}
