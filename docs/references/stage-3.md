# Stage 3: data processing

24 projects, 23 read in code. Nothing was run. Our version is `src/lib/entities.ts`: six patterns, no positions, no people, places, dates or gangs, and it misses disguised addresses such as `hxxps://evil[.]com`.

## Best approach for our app

Two layers with one rule: nothing is shown unless its exact words are in the report.

- **Layer 1, no key, always on:** patterns and name lists that return positions in the original text.
- **Layer 2, AI, when a key exists:** returns claims with a quote. Our code, not the AI, checks the quote.

Shared result: `{ type, value, quote, start, end, reportId, method: pattern|list|language|ai, status: suggested|confirmed|rejected }`, where `quote === text.slice(start, end)`.

## Build steps, in order

1. **Positions and refanging.** Port `assafkip/theia`, `app/lib/iocExtract.mjs :: extractIocs, refang`, and `context.mjs :: sentenceContext`. It matches on the original text, so highlighting is exact. Needs a top-level domain list. Keep our own host and account patterns. (S)
2. **Quote check.** Port theia `grounding.mjs :: normalize, spanGrounded`. Change one rule: it treats an empty quote as proven, so reject empty quotes. (S)
3. **UK details.** Copy postcode and number plate patterns, with their nearby words, from `data-privacy-stack/presidio`, `country_specific/uk/`. Add UK phones. Accept old-style plates only beside a word such as "car" or "reg". (S)
4. **People, places, organisations without AI.** `spencermountain/compromise`: `.people()`, `.places()`, `.organizations()`. Add a short list of known gangs, hospitals and Manchester areas with nicknames, matched as in theia `entities.mjs :: detectEntities`. Show results as suggestions. (S)
5. **Times.** `wanasit/chrono`: `chrono.en.GB.parse(text, { instant: report.publishedAt })`. Keep the original words, and mark parts where `isCertain` is false as "assumed". With no report date, do not convert "yesterday". (S)
6. **Same person or thing.** Port `MeltingBot/zeroneurone`, `src/services/dedup/candidates.ts` and `jaroWinkler.ts`. It gives possible, likely or very likely, with reasons, and a person clicks to merge. Replace its French phone and plate rules: it would read 0161 as a French number. (S-M)
7. **AI reading.** Use the prompt from `robert-mcdermott/ai-knowledge-graph`, `prompts/main_prompts.py`: numbered passages, keep negation, who said it, date, and polarity (positive, negative, uncertain). Add a required `quote`. Run step 2 on every answer, drop failures, and show how many were dropped. This targets our failure where a hospital's denial counted as support. (M)
8. **Logs.** One row shape for all formats, from `helouism/omnilog`, `src/core/parsers/`. Group repeats by masking numbers and addresses, then counting (idea: `logpai/Drain3`, `masking.py`). (S)

Same-copy detection: `koala73/worldmonitor`, `syndication.js`, shares 3-word runs and needs 0.85, with at least 12 words beyond the headline. Our trial used 0.5. Suggest "same copy" at 0.85 and "possible copy, please check" from 0.5. Write our own code (AGPL-3.0).

## Runner-up

`ninoseki/ioc-extractor` for step 1: more indicator types and quick to install, but it returns plain lists with no positions, so it cannot show evidence.

## Avoid

- `Knowledgator/GLiNER.js` today. It could find "gang" or "weapon" without a key, but open issues 21 and 22 report the examples failing.
- Fuzzy quote matching (`google/langextract`): it accepts altered quotes. Exact match after tidying spaces and quote marks only.
- AI confidence numbers (`prajwal-pl/black-box`, `microsoft/graphrag`): nothing supports them.
- Guessed values: `sanskaar-tiwari/prahari-osint` defaults to a city when none is found; black-box asks the AI to approximate dates.
- Automatic merging of people on name alone.

## Gaps

- No no-key tool here finds relationships or events well. Without a key, "in the same sentence" is the honest limit; label it that way, not as a relationship.
- No UK gang or Manchester place list was found. We must write a short one.
- No accuracy was measured. Test on 5 to 10 made-up reports, including denials, before the demo.
