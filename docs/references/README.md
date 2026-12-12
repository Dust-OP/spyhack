# Reference collection

Open-source projects that already do parts of what we are building, sorted by the seven stages of our workflow. Use it to choose an approach before writing code.

Collected on 12 December 2026: 241 entries. Every project and file was confirmed to exist on GitHub. For entries marked `code-read`, a research agent opened the code file. None of the projects were run.

## What to use for each stage

| Stage | Entries | Approach we chose | Main reference | Status |
|---|---|---|---|---|
| 1. Planning | 27 | Ready-made plan per incident type. Code works out what is still missing. | `Forkei/worldgraph` | Built, without AI |
| 2. Collection | 25 | Paste many reports or drop files in the browser. Links later. | `assafkip/theia` | Paste and text files built. Links, PDF and email to do. |
| 3. Processing | 24 | Patterns and name lists first. AI may add more, but must quote the report. | `assafkip/theia`, `robert-mcdermott/ai-knowledge-graph` | Patterns only |
| 4. Verification | 48 | Read what a denial covers, link copies, and ask for two sources or one strong one. | `jenojp/negspacy`, `temirlanzzz/tracer` | Built, without AI |
| 5. Analysis | 25 | Compare rival explanations by the evidence against each. | `danielneustadter/ach-workbench` | Built, without AI |
| 6. Reporting | 22 | Answer the question first, and check that every sentence has a source. | `maxgfr/ultrasearch`, `ShabalalaWATP/AllSeeingEye` | Basic report |
| 7. Cybersecurity | 43 | AI explains and suggests, code checks it, a person decides. | `Vigil-SOC/vigil`, `yurimo-del/soc-alert-triage` | Built, without AI |

The whole platform should most resemble `0nlyDevs/checky-platform`. See [platforms.md](platforms.md) for 27 entries on complete projects.

## How to use it

1. Read `stage-N.md` for the stage you are working on. It has the build steps, what to avoid and known gaps.
2. Open the named file at the recorded commit and read it before copying the idea.
3. `stage-N.jsonl` has every entry, one per line. The useful fields are `module`, `approach`, `use_when`, `avoid_when`, `fit` and `effort`.
4. [HOW-WE-USE-THEM.md](HOW-WE-USE-THEM.md) lists every module with where it goes in our app and whether it is built.

For example, to list small pieces of work for stage 2:

```bash
jq -r 'select(.effort=="S") | [.repo, .module, .use_when] | @tsv' docs/references/stage-2.jsonl
```

## Before you rely on it

- Many of the closest matches have almost no stars or user reports. A good fit on paper is not proof that it works.
- We confirmed none of the hackathon winners named in our earlier notes.
- `licence` is recorded for each entry. Credit anything we copy in the main README, and check the event's rules on reused code.

## Adding to it

Add a line to the right `stage-N.jsonl` with the same fields. Only write `code-read` if you opened the file.
