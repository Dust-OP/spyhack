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

## Next: no AI key needed

| # | What | Stage | Learn from |
|---|---|---|---|
| 1 | Show how many sentences in the report have a source, and add a one-page version for managers | 6 | `maxgfr/ultrasearch`, `cti-expert` |
| 2 | Add reports from a web link, PDF or email | 2 | `thegruber/linkpeek`, `unjs/unpdf`, `postalsys/postal-mime` |
| 3 | Find people, places and times such as "last night at 9" | 3 | `spencermountain/compromise`, `wanasit/chrono` |
| 4 | Name the disinformation method, using the DISARM list | 4 | `luisassardo/disarm-tagger` |
| 5 | Show the sentence behind each link in the graph | 5 | `robert-mcdermott/ai-knowledge-graph` |
| 6 | Plans for other kinds of case, such as a public rumour | 1 | `Forkei/worldgraph` |
| 7 | Show how to undo each response | 7 | `atc-project/atc-react` |

## Next: needs an AI key

| # | What | Stage | Learn from |
|---|---|---|---|
| 8 | AI reads each report and quotes the sentence. Code rejects a quote that is not in the report, and still decides the verdict. | 4 | `albacolomer/Crosscheck`, `sjgant80-hub/kar-citelock` |
| 9 | AI explains an incident and cites log lines. Code checks every fact. | 7 | `Vigil-SOC/vigil`, `yurimo-del/soc-alert-triage` |
| 10 | Test the AI on attack, harmless and "cannot tell" cases | 7 | `Vigil-SOC/vigil` |

The main track asks how AI can help, so 8 and 9 move to the top as soon as there is a key.
