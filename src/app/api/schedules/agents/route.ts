import { handleSchedule } from "@vercel/schedules";
import { deps } from "@/lib/agent/deps";
import { runDue } from "@/lib/agent/runtime";

// Private on Vercel: only the scheduler can call it, as set in vercel.json.
export const maxDuration = 300;

export const POST = handleSchedule(async () => {
  const runs = await runDue(deps);
  console.log(`Agents: ${runs.length} due, ${runs.filter((r) => r.status === "done").length} finished.`);
});
