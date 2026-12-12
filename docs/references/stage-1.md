# Stage 1: planning and direction

27 entries from 24 repos in `stage-1.jsonl`, all code-read. Code was read, not run. Two are templates rather than code (cti-expert, reichaves).

## Best approach for our app

Build a plan from a fixed template for each incident type, keep it as typed data, and let code work out what is still missing as reports arrive. AI may suggest wording later, but the plan must work without it: our app has no AI package or key today.

Why: a plan made only of search terms (most research agents) does not say what would answer the question. `Forkei/worldgraph` does: it records what is needed, when to stop and when to give up, then turns gaps into ranked tasks with plain code. It is TypeScript and MIT licensed.

Suggested plan shape (our design, combining the sources below):

- `question`: one sentence
- `hypotheses[]`: 3 or 4 rival explanations, always including "harmless or mistaken"
- `needs[]`: `{ id, question, why, sourceType, priority, supports[], weakens[] }`
- `stopRule`: two independent sources on each main need, no open contradiction
- `killRule`: when to report "cannot be established"
- `status`: draft, then approved by a person

## Build steps, in order

1. Types. Adapt `CompiledQuestion` from `Forkei/worldgraph` `packages/plan/src/compile.ts`. Replace its predicates with our source types: official statement, server log, staff report, partner report, social post.
2. Templates. Write three by hand: public threat rumour, data breach claim, network intrusion. Field ideas: `7onez/cti-expert` `experience/case-templates/tpl-security-review.md`. Picking by type follows `planNextStep` in `Pranith-Jain/dfir-threat-intel-agent` `src/lib/agent/planner.ts`.
3. Harmless explanation. Add it to every plan in code, as `Vigil-SOC/vigil` does in `core/workflows/definitions/threat-hunt/WORKFLOW.md`.
4. Search terms. Port `grounded()` and `fallback()` from `0nlyDevs/checky-platform` `apps/api/app/core/query_plan.py`. They work without AI and reject words that are not in the source text. Always add a fixed task: "Has the organisation named confirmed or denied this?"
5. Gap list. Port the subject-only part of `computeGaps` and `buildMissions` from `Forkei/worldgraph` `packages/plan/src/dispatch.ts`. No report means "missing"; fewer than two independent sources means "needs a second source". Sort by priority times 1.4 for missing or 1.0 for thin.
6. Screen. Show each step with its reason, then "not searched, and why", then an Approve button. Step shape: `Hurgoneta/sextant_osint` `backend/sextant/assistant/planner.py :: plan`.
7. Optional AI, only if a key is available. Use the prompt from `expectedparrot/langley` `langley/edsl_jobs.py :: build` for rival hypotheses and what would separate them. Keep the template plan as the fallback and drop any source type we do not support, as `VallarianConsulting/osint-agent` `osint_agent/planner.py` does with tools.

Steps 1 to 6 need no new package. Build them first.

## Runner-up

`YanpengQi7/ai-reliability-copilot` `src/lib/agent/diagnosis.ts :: DecisionSchema`: keeps up to five rival causes with supporting, refuting and missing evidence, then picks the one check that best separates them. Better once reports exist, but it needs AI and has no licence file.

If we only want sub-questions: the prompt and output format in `hec-ovi/open-research` `backend/app/agents/prompts/planner.md`.

## Avoid

- Search terms only: `dzhng/deep-research`, `btahir/open-deep-research`, `assafelovic/gpt-researcher`. Open issue dzhng #47 also says it keeps processing pages it has already seen.
- Dropping the reasons: the `hec-ovi/open-research` planner asks for rationale, keywords and priority, then keeps only the ID and question.
- Hypotheses that cannot be proved wrong, and naming real journalists as "leads": `CLS-1000/spec-1V0.7` `investigation/generator.py`.
- Letting the model decide that evidence is "sufficient" (`google-gemini/gemini-fullstack-langgraph-quickstart`). Count sources instead.
- Full agent frameworks (LangGraph, DSPy) today.

## Gaps

- Found no maintained open-source code that links formal intelligence requirements to evidence and shows when each is met. `IndiaAce/iris` only tracks them and opens Jira tickets.
- Templates for UK public-safety rumours were not found; we must write our own.
- Most of the best matches have 0 to 2 stars and no reported issues, so quality is judged from reading the code only.
- Deer-flow, MISP and TheHive were looked at by name or file list only, so they are not entries.
