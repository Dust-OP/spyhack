# Persistent agents

An agent gets a question and keeps working on it. It looks for evidence, forms hypotheses, judges possible solutions, and judges everything again when new evidence arrives. A person makes every decision.

The app we already had is the engine inside this loop. We added the loop around it and did not rebuild it.

## The loop

| Step | What happens | Code |
|---|---|---|
| 1. Discover | Writes new searches, aimed at the weakest point. Checks feeds and public APIs. | `think.ts`, `collect.ts` |
| 2. Collect | Reads up to 5 new pages. Grades each site. Keeps each text once. | `collect.ts`, the existing link reader |
| 3. Hypothesise | Our engines raise some. The AI can suggest more, each with a quote. | The existing detection and explanation engines, `think.ts` |
| 4. Evaluate | Rules give each hypothesis a verdict, and each solution a state. | The existing claim check |
| 5. Re-evaluate | Every hypothesis and solution is judged again, old ones too. Each change is saved with its reason. | `runtime.ts` |

The code is in `src/lib/agent`. The pools are tables in `db/schema.sql`: sources, evidence, hypotheses, readings, solutions, runs and changes.

## What the AI can and cannot do

It writes searches, reads reports, and suggests hypotheses and solutions. It never gives a verdict. Three checks stand between its answer and the result:

1. **Is the quote real?** The app throws out any quote that is not in the report.
2. **Does the quote show it?** A second AI question sees only the claim and the quote. In our trial it turned down "the attacker used CVE-2021-34527", because the quote only said that the fix was missing.
3. **Is the source good enough?** Our rules weigh graded sources, and count copies once.

Without an AI key, an agent still runs on written rules. They match words and do not understand meaning, so it finds less.

## What a person decides

- The app never carries out a step. It records what a person approved or rejected.
- Only a step that is ready can be approved. The database checks this, not only the page.
- If new evidence turns against an approved step, the approval is cancelled and the reason is saved.
- A step against one of the company's own addresses is put on hold, even if the AI suggested it.

## Three challenges, one loop

| Challenge | Agent | How to show it on its own |
|---|---|---|
| From Manchester with Love | Respond to an attack | Use the Northgate case. Run it twice: the company's records arrive in the second run, and the rumour about its backup server becomes "Contradicted". |
| No Time to Lie | Check if something is true | Type a claim. With no good evidence, it says "Not enough evidence" and does not guess. |
| Intelligence Evolved | Watch a topic | Ask which weaknesses are being used in attacks. It reads live sources and builds a list. |

## Built and planned

| Asked for | Status |
|---|---|
| Scheduled and manual runs | Built. The schedule checks every 15 minutes, which is the shortest our Vercel plan allows. **It starts only after a live deploy.** |
| Set an objective; activate, pause or stop | Built |
| AI models through API providers | Built for Vercel AI Gateway, Anthropic, and any service that uses OpenAI's format. **Tried only with Claude Code on a laptop, because we have no API key yet.** |
| Find evidence from websites and public APIs | Built: NCSC, CISA, the US vulnerability database, Wikipedia, Hacker News search, BBC, security news, two fact-checkers, and links people add |
| Lasting pools of sources, evidence, hypotheses and solutions | Built |
| Reuse the existing engines | Built |
| Judge again when evidence arrives | Built |
| History of what changed and why | Built |
| A person approves sensitive steps | Built |
| Users add their own AI key in the app | Planned. Keys are set on the server for now. |
| Full web search | Planned. It needs a paid search service. |
| Agents that share evidence with each other | Planned |
| Carrying out approved steps in real systems | Not planned for the demo |

## Known limits

- Site grades are our own starting list in `collect.ts`. A site that is not on it starts as F.
- AI answers can differ between runs. The verdict rules do not.
- Some news sites block tools. The agent then uses only their feed summary.
- Judging uses the newest 60 reports. Older ones are kept.

## Turn it on

1. Create the tables. This only adds new ones: `node --env-file=.env.local scripts/setup-db.mjs`
2. Set one AI provider in Vercel for Production. Leave this out to run on rules only.

| Provider | Settings |
|---|---|
| Vercel AI Gateway | `AI_GATEWAY_API_KEY`, optional `AI_GATEWAY_MODEL` |
| Anthropic | `ANTHROPIC_API_KEY`, optional `ANTHROPIC_MODEL` |
| OpenAI, OpenRouter, Ollama and others | `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`, optional `AI_NAME` |

3. Deploy. The schedule in `vercel.json` starts by itself.

`AI_RUNS_PER_DAY` caps AI runs for everyone together. The default is 100. A run asks the AI up to three questions.

People must log in to use agents, and each person sees only their own.

## Try it on a laptop

```bash
LOCAL_DB=.data AI_LOCAL=claude-code npm run dev
```

`LOCAL_DB` keeps agents in a private folder instead of the live database. `AI_LOCAL=claude-code` uses your own Claude Code login, and never works on the live site.
