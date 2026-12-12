import "server-only";
import { collect } from "./collect";
import { sql } from "./db";
import { askWith } from "./providers";
import type { Deps } from "./runtime";

export const deps: Deps = { sql, collect, askWith, aiRunsPerDay: Number(process.env.AI_RUNS_PER_DAY) || 100 };
