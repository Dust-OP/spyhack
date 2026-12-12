# Stage 6: reporting and dissemination

22 entries in `stage-6.jsonl`; 21 code-read (often only the named functions), 1 readme-only. Nothing was run.

## Best approach for our app

Build the report as data first, check it with code, then make every format from the same data. Our `report.ts` is already built by code, so each sentence can be traced. What is missing: the original question and a direct answer, separate likelihood and confidence, a visible "every sentence has a source" check, and a short version for managers.

Use UK wording (PHIA yardstick) because the reader is NCSC.

## Build steps, in order

1. **Report object (S).** `{question, answer, judgements[], facts[], gaps[], sources[]}`; each item is `{text, reportIds, kind: "fact" | "assessment"}`. Shape from `ChanuSong/fusionbrief-osint` `server/report-answer.ts`. Answer first.
2. **Citation check (S).** About 40 lines: every sentence has an id, every id exists, every quote is found word for word in its report. Sources: `maxgfr/ultrasearch` `src/check.ts` (`analyzeFile`, MIT) and `Alexi5000/FintheFinder` `citation-auditor.ts`. Show "9 of 9 sentences have a source" and name any that fail.
3. **Mismatch warnings (S).** Flag a sentence whose names, numbers, times or "not" differ from its quote: `ShabalalaWATP/AllSeeingEye` `citation_checks.py` `mismatch_indicators` (no licence, so rewrite).
4. **Likelihood and confidence (S).** A person picks the likelihood from the seven PHIA terms; code caps confidence. Table: `radarist/structured-analytic-skills` `wep.py` `STANDARDS`. Cap, from AllSeeingEye `_support_ceiling`: high needs two separate strong confirmed sources; moderate needs one strong or two moderate; otherwise low. Keep the two in separate sentences. Never turn our evidence weight into a likelihood.
5. **Two readers (S).** Manager page: answer, limits, what to do. Copy sentences from the full report; do not rewrite them, so the two cannot disagree (`7onez/cti-expert` `report_brief.py`). The full version keeps grades, sources and timeline.
6. **PDF (S).** A print stylesheet and `window.print()`. No package.
7. **STIX ids (S).** `stix.ts` uses random ids, so each export creates duplicates. Port `uuidv5` from `Pranith-Jain/stix21-builder` (MIT). For addresses, domains and accounts use the standard namespace in `oasis-open/cti-python-stix2` `stix2/base.py`.
8. **Only with an API key (M).** The model writes at most four paragraphs from checked claims, then a second call marks each one supported or not (`fusionbrief-osint` `repairAnswer`; prompt wording in AllSeeingEye `entailment.py`). If either check fails, show the code-built report.

If time is short, do 1, 2, 4, 5 and 6.

## Runner-up

`SkeinLLC/icd203-lint` (MIT): simple wording rules, such as a judgement without confidence, or high confidence from one source. Easy to port, but uses US terms.

Word export: `vace/markdown-docx` or `MohtashamMurshid/md-to-docx`. Both take our Markdown. Open issue #33 on the first says `&amp;` appears literally. Add only if asked.

## Avoid

- `@react-pdf/renderer` today: open issues report a crash in the Next.js App Router when used through another package (#3285) and font files missing after bundling (#3570).
- A separate MISP exporter. MISP's own `misp-stix` reads STIX 2.1 and turns indicators into detection values, so keep exporting only supported claims as indicators. Importing our file was not tested.
- Token overlap as proof (`larrylot/citeguard`): it ignores the word "not".
- Asking the model how confident it is.
- Word lists that mix US and UK terms ("very likely" is not a PHIA term).

## Gaps

- No TypeScript version of the PHIA rules found, so port the table by hand. Checked today on GOV.UK ("Explaining uncertainty in UK intelligence assessment"): remote chance >0-5%, highly unlikely 10-20%, unlikely 25-35%, realistic possibility 40-<50%, likely or probable 55-75%, highly likely 80-90%, almost certain 95-<100%. Confidence is a separate High, Moderate or Low.
- AllSeeingEye and fusionbrief-osint are the strongest matches but have no licence file: use the ideas, write our own code.
- No good open example of three or more reader versions; two is enough.
- PHIA bands have deliberate gaps, so a percentage does not always map to a term.
