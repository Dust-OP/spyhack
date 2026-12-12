# Roadmap

What to build next, in order. Each item names the project to learn from. Details are in [references](references/README.md).

Keep two things apart, so the design can change without breaking anything:

- **Logic** goes in `src/lib`. It has no screen code, and has tests.
- **Screens** go in `src/components`. They show results and pass on what the user does.

## Done

- [x] Planning: a question for each incident, and what is still unknown
- [x] Collection: paste many reports, or drop in text files
- [x] Verification: denials, copied reports, and two sources or one strong one
- [x] Analysis: compare rival explanations
- [x] Collection: web links, PDFs and emails
- [x] Processing: people, places and dates
- [x] AI findings: paste an answer from any AI, and the app checks every quote

## Next: no AI key needed

| # | What | Stage | Learn from |
|---|---|---|---|
| 1 | Show how many sentences in the report have a source, and add a one-page version for managers | 6 | `maxgfr/ultrasearch`, `cti-expert` |
| 2 | Name the disinformation method, using the DISARM list | 4 | `luisassardo/disarm-tagger` |
| 3 | Show the sentence behind each link in the graph | 5 | `robert-mcdermott/ai-knowledge-graph` |
| 4 | Plans for other kinds of case, such as a public rumour | 1 | `Forkei/worldgraph` |
| 5 | Show how to undo each response | 7 | `atc-project/atc-react` |

## Next: needs an AI key

| # | What | Stage | Learn from |
|---|---|---|---|
| 6 | Run the AI findings step inside the app, instead of copy and paste | 4 | `albacolomer/Crosscheck`, `sjgant80-hub/kar-citelock` |
| 7 | AI explains an incident in plain words, with checked quotes | 7 | `Vigil-SOC/vigil`, `yurimo-del/soc-alert-triage` |
| 8 | Test the AI on attack, harmless and "cannot tell" cases | 7 | `Vigil-SOC/vigil` |

The main track asks how AI can help, so 6 and 7 move to the top as soon as there is a key.
