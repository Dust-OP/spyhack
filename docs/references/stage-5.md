# Stage 5: intelligence analysis

25 entries in `stage-5.jsonl`; 24 code-read (often only the named functions), 1 readme-only. Nothing was run.

## Best approach for our app

Put the question and competing explanations first, and let code do the judging. Our graph shows which names appear together; it does not show why we believe something. Add a small "Competing explanations" table (reports down, explanations across) scored by code. Use AI, if a key arrives, only to suggest explanations and fill cells. It must quote a report each time.

This works without an API key, reuses our A-F grades, and answers the brief's "analysis" stage in a way a judge can check.

## Build steps, in order

1. **Scoring (S).** Copy `danielneustadter/ach-workbench` `src/scoring.ts` (MIT): `scoreHypotheses`, `diagnosticity`, `sensitivity`. Rank by evidence AGAINST each explanation. Count each origin once, using our existing `repeats` grouping. Do not show its percentages: its own comments say they are not calibrated.
2. **Cells (S).** Click to cycle C / I / N / NA, as in `lidless-labs/intel-workbench` `src/utils/achScoring.ts` `cycleRating`. Prefill from our `checkClaim` stances. Always include one "this report is false or planted" explanation (`assafkip/investigators-copilot`, `ach.md`).
3. **Contradictions and gaps (S).** For each claim with both sides, print one sentence naming both sides, their grades and which is stronger. Pattern: `ShabalalaWATP/AllSeeingEye` `contradiction_checks.py` `check_contradictions` (no licence, so rewrite). List unrated cells as gaps, as in `expectedparrot/langley` `analysis.py` `gaps`.
4. **"What would change our mind" (S).** Show the reports whose removal changes the leader (`sensitivity`), then the next check to make.
5. **Evidence on edges (S).** Clicking a graph edge lists the report ids and the exact sentence. We already store report ids on links; add the sentence. One row per report, as in `opensanctions/followthemoney` `Statement`.
6. **Timeline conflicts (S).** Keep every reported time for an event and flag those that cannot agree: `dsivov/investigator` `temporal_consistency.py`, with minutes instead of its 30 days. Our report only finds times written "At HH:MM" and sorts them as text, so an incident that crosses midnight sorts wrongly.
7. **Only with an API key (M): one bounded "Investigate" button.** Port `minaozcn/evidence-gap-investigator` `run_investigation` and `validate_submission`: at most 8 turns and 20 tool calls, last turn can only submit, one repair, and every cited id must be one the agent was given. Tools: read report, search reports, find copies, read alerts.

If time is short, do 1, 2, 3 and 5.

## Runner-up

`Ghost-Protocol-Team-1A/Ghost-Protocol` `findings.py` (`check_claim`, `sign_conclusion`, `journey`). Closest whole product to ours. Take two rules: no conclusion while a conflict is open, and each question gets exactly one answer. No licence file.

For the graph as an argument (question, claims for and against, evidence, gaps): the idea in `TUPRAM/claim-graph` `lib/graph/layout.ts`, built for React Flow. Its licence is evaluation only, so do not copy code.

## Avoid

- Another graph library, or community detection (`graphology`, Leiden in `graphrag`). Our case has about ten nodes, so groups add nothing. `graphology` betweenness is worth it at 30 or more.
- Newest fact wins (`getzep/graphiti`): a later rumour would replace a true report. Open issues also report unrelated facts retiring each other.
- Letting the model mark a claim true or false from one document (`microsoft/graphrag` claim prompt).
- Scores where support cancels contradiction (`intel-workbench`): many copies could hide one strong denial.
- `dzhng/deep-research` as it stands: findings lose their source.

## Gaps

- No project found combines ACH, copy detection and graph evidence in TypeScript.
- Most close matches have 0 to 20 stars and no issues, so there is no user feedback on them.
- Hackathon winners: none confirmed. Ghost-Protocol is a team project; no award was checked.
- Our text rules miss "stolen" (see RESULT.md), so prefilled cells will be wrong until stage 4 is fixed.
