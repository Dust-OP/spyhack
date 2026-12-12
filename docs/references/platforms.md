# Complete platforms

27 entries from 26 repos in `platforms.jsonl`: 18 code-read, 9 readme-only. Nothing was run. "Code-read" means the named module was opened, not the whole platform. Where a project covers a stage, the evidence may be its README.

Stages: 1 plan, 2 collect, 3 process, 4 verify, 5 analyse, 6 report, 7 act.

| Project | 1 | 2 | 3 | 4 | 5 | 6 | 7 | Basis |
|---|---|---|---|---|---|---|---|---|
| 0nlyDevs/checky-platform | part | x | x | x | x | x | public alert, not cyber | code |
| Pranith-Jain/dfir-threat-intel-agent | x | x | x | own report | x | x | detection rules | code |
| Vigil-SOC/vigil | x | x | | x | x | x | x | code |
| scientistayat-engineer/Sentinel-Mind | | x | x | own verdict | x | x | x | code |
| YanpengQi7/ai-reliability-copilot | x | x | | x | x | x | outages | code |
| Forkei/worldgraph | x | x | x | x | x | x | | code |
| Hurgoneta/sextant_osint | x | x | x | identity | x | x | | code |
| vericle/intellyweave | x | x | x | x | x | x | | code |
| project-89/veritas | part | x | x | x | x | x | | readme |
| sochub/soc-hub | x | x | x | | x | x | x | readme |
| OpenCTI-Platform/opencti | x | x | x | | x | x | x | readme |
| lions-admin/truthshield-ai | | x | x | x | x | x | | code |
| MaximumCell/sherlock | | x | x | links | x | x | | code |
| CLS-1000/spec-1V0.7 | x | x | x | no evidence used | x | x | | code |
| 7onez/cti-expert | x | x | x | | x | x | | readme |
| VallarianConsulting/osint-agent | x | x | | citations | | x | | code |
| yassine-krichen/menacraft-veralyze | | x | x | x | x | | | code |
| cwccie/sentinelforge | | x | x | | x | | x | code |
| jellaharshith/ai-soc-lab | | x | | | x | x | x | code |
| sanskaar-tiwari/prahari-osint | | x | x | | x | x | | readme |
| Porselvi28/trace-x | | x | x | | x | x | | readme |

Covering three or fewer: CrisisMind-AI (3, 4, 5), CrazyBong/Sentinel (2, 3, 5), worldmonitor (2, 5, 6), flowsint (2, 5), Xpose (2, 3; its verdict and orchestrator files are empty stubs).

## Which one to resemble

**Checky** (`0nlyDevs/checky-platform`, `apps/api/app/modules/crew.py :: run_check`). Its order suits our brief: gather facts with code, number them, let AI read them, let a critic attack the reading, compute confidence from evidence, then a person signs. It works with AI off. No licence file was found, so copy the design, not the code.

Two parts come from elsewhere:

- Planning: `Forkei/worldgraph` (see `stage-1.md`).
- Cyber response: `Vigil-SOC/vigil` for rules, `cwccie/sentinelforge` `src/sentinelforge/playbook/engine.py` for steps marked `requires_approval`. Stop at a waiting step; their loop carries on.

## Build order

1. Verdict rules: `lions-admin/truthshield-ai` `server/modules/assessments/rules.ts :: canAssignVerdict`. Two independent sources are needed for "verified", and each refusal gives a reason. This targets our false "Supported" results. Add our own rule: a denial from the body directly concerned blocks "Supported".
2. Merge copies before counting sources, then score with `checky` `apps/api/app/core/confidence.py :: compute`.
3. Live progress and safe failure: `Sentinel-Mind` `backend/app/orchestrator.py :: investigate`.
4. Final check on any AI output: `ai-reliability-copilot` `src/lib/agent/diagnosisValidation.ts :: checkDiagnosis`.

Avoid: judging a claim without showing the model any evidence (`spec-1V0.7` `investigation/verifier.py`), and containment with no approval step (`ai-soc-lab` `ai-service/agent/respond.py`).

## Hackathon projects from our notes

None confirmed. GitHub search found no match for Walter Wego, SAKSHI or CrisisAvert, and only a website repo for Panopsis that does not look related. TRACE X, Sentinel, TraceMind, SurfaceIQ and CrisisPulse each have several unrelated repos with the same name. A Devpost link or team name would settle it.
