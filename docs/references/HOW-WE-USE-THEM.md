# How we use each project

241 modules from 183 projects. "Used now" means one of two things. Where it says "Installed" or "Code copied in", we run their code. Otherwise we rebuilt the idea as our own code. "Already had it" means our app worked this way before we found the project.

This file is generated from the `our_status` and `our_use` fields in the `.jsonl` files here.

## 1. Planning

| Status | Project | Module | How we use it |
|---|---|---|---|
| Used now | [Forkei/worldgraph](https://github.com/Forkei/worldgraph) | packages/plan/src/dispatch.ts :: computeGaps / buildMissions | plan.ts: ranks what is missing above what is thin, and names the next thing to find out. |
| Used now | [Vigil-SOC/vigil](https://github.com/Vigil-SOC/vigil) | core/workflows/definitions/threat-hunt/WORKFLOW.md :: hypotheses / data_domains / objectives | plan.ts: every plan asks "Could this be harmless?". |
| Good fit, not built | [Forkei/worldgraph](https://github.com/Forkei/worldgraph) | packages/plan/src/compile.ts :: compileQuestion | Shape for plans on other kinds of case, such as a public rumour: question, what is needed, when to stop. |
| Good fit, not built | [Pranith-Jain/dfir-threat-intel-agent](https://github.com/Pranith-Jain/dfir-threat-intel-agent) | src/lib/agent/planner.ts :: planNextStep | Pick the right plan template from the type of case. |
| Good fit, not built | [expectedparrot/langley](https://github.com/expectedparrot/langley) | langley/edsl_jobs.py :: build | AI prompt that suggests rival explanations and what would tell them apart. |
| Good fit, not built | [danielneustadter/ach-workbench](https://github.com/danielneustadter/ach-workbench) | src/types.ts :: Analysis | Data shape for rival explanations, next to the plan. |
| Good fit, not built | [7onez/cti-expert](https://github.com/7onez/cti-expert) | experience/case-templates/tpl-security-review.md :: Template Metadata / Phases | Fields for new plan templates. |
| Good fit, not built | [0nlyDevs/checky-platform](https://github.com/0nlyDevs/checky-platform) | apps/api/app/core/query_plan.py :: validate_plan / grounded / fallback | Search words taken from the report text, with no AI. |
| Good fit, not built | [YanpengQi7/ai-reliability-copilot](https://github.com/YanpengQi7/ai-reliability-copilot) | src/lib/agent/diagnosis.ts :: DecisionSchema | AI picks the one check that best separates rival explanations. |
| Could use | [VallarianConsulting/osint-agent](https://github.com/VallarianConsulting/osint-agent) | osint_agent/planner.py :: OpenAICompatiblePlanner.plan | If AI writes plans: drop any step that needs a source we do not support. |
| Could use | [dzhng/deep-research](https://github.com/dzhng/deep-research) | src/deep-research.ts :: generateSerpQueries | If we add web search: each search states what it is trying to learn. |
| Could use | [dzhng/deep-research](https://github.com/dzhng/deep-research) | src/feedback.ts :: generateFeedback | Ask the user up to three questions before planning. |
| Could use | [langchain-ai/open_deep_research](https://github.com/langchain-ai/open_deep_research) | src/open_deep_research/prompts.py :: transform_messages_into_research_topic_prompt | Wording for an AI step that turns a vague question into a clear brief. |
| Could use | [vericle/intellyweave](https://github.com/vericle/intellyweave) | backend/elysia/tools/archives/dspy_programs.py :: QueryIntentSignature / InvestigationHypothesisSignature | Typed prompts for leads and next steps, if AI helps with planning. |
| Could use | [google-gemini/gemini-fullstack-langgraph-quickstart](https://github.com/google-gemini/gemini-fullstack-langgraph-quickstart) | backend/src/agent/tools_and_schemas.py :: SearchQueryList / Reflection | Gap-check prompt. We count sources in code instead of letting AI decide. |
| Could use | [btahir/open-deep-research](https://github.com/btahir/open-deep-research) | app/api/optimize-research/route.ts :: POST | Button that improves the wording of the user's question. |
| Could use | [OpenCTI-Platform/opencti](https://github.com/OpenCTI-Platform/opencti) | opencti-platform/opencti-graphql/src/modules/case/case-template/case-template-domain.ts :: findAllCaseTemplateTasks | Case templates with ready-made tasks. |
| Could use | [Vigil-SOC/vigil](https://github.com/Vigil-SOC/vigil) | core/workflows/hunt_preflight.py :: preflight | Show what an AI run will do before it starts. |
| Could use | [stanford-oval/storm](https://github.com/stanford-oval/storm) | knowledge_storm/storm_wiki/modules/persona_generator.py :: CreateWriterWithPersona | Plan from several points of view, such as IT, legal and press. |
| Could use | [assafelovic/gpt-researcher](https://github.com/assafelovic/gpt-researcher) | gpt_researcher/actions/query_processing.py :: plan_research_outline | Look at the sources first, then write the sub-questions. |
| Could use | [hec-ovi/open-research](https://github.com/hec-ovi/open-research) | backend/app/agents/prompts/planner.md :: Output Contract | Clear rules for what an AI planner must return. |
| Could use | [old-rut/DeepResearch-Agent](https://github.com/old-rut/DeepResearch-Agent) | backend/agents/planner.py :: PlannerAgent | Question tree that the user can edit. |
| Could use | [jithesh28/Threat_Hunting](https://github.com/jithesh28/Threat_Hunting) | backend/main.py :: build_hypothesis_prompt | Ideas for attacks to look for, based on the systems we have. |
| Could use | [Hurgoneta/sextant_osint](https://github.com/Hurgoneta/sextant_osint) | backend/sextant/assistant/planner.py :: plan | Show the reason for each plan step, and what was not searched. |
| Could use | [reichaves/osint-investigation](https://github.com/reichaves/osint-investigation) | assets/lead-sheet-template.md :: sections 4, 5 and 7 | Lead sheet layout for journalists. |
| Not using | [IndiaAce/iris](https://github.com/IndiaAce/iris) | code/main.py :: extended_setup_pir_tab | Tracks questions only. It does not link them to evidence. |
| Not using | [CLS-1000/spec-1V0.7](https://github.com/CLS-1000/spec-1V0.7) | src/spec1_engine/investigation/generator.py :: generate_investigation | Its explanations cannot be proved wrong, and it names real journalists as leads. |

## 2. Collection

| Status | Project | Module | How we use it |
|---|---|---|---|
| Used now | [assafkip/theia](https://github.com/assafkip/theia) | app/api/fetch-url/route.js :: POST, stripHtml; app/lib/pdfText.mjs :: pdfToText | import-reports.tsx: files are read in the browser. Next: its PDF and link reading. |
| Used now | [postalsys/postal-mime](https://github.com/postalsys/postal-mime) | src/postal-mime.ts :: PostalMime | Installed. read-file.ts: reads .eml email files in the browser. |
| Used now | [extractus/article-extractor](https://github.com/extractus/article-extractor) | src/utils/parseFromHtml.ts :: default export; src/utils/retrieve.ts | Installed. read-link.ts: title, date and text from a web page. |
| Used now | [unjs/unpdf](https://github.com/unjs/unpdf) | src/text.ts :: extractText, extractTextItems | Installed. read-file.ts: reads text from PDF files in the browser. |
| Used now | [mholt/PapaParse](https://github.com/mholt/PapaParse) | papaparse.js :: Papa.parse | Installed. import.ts: reads CSV files. |
| Used now | [azu/request-filtering-agent](https://github.com/azu/request-filtering-agent) | src/request-filtering-agent.ts :: RequestFilteringAgentOptions, getRange | Installed. read-link.ts: stops a pasted link from reaching private addresses. |
| Used now | [bellingcat/auto-archiver](https://github.com/bellingcat/auto-archiver) | src/auto_archiver/core/metadata.py :: Metadata, __post_init__; src/auto_archiver/modules/hash_enricher/hash_enricher.py | import.ts: an unknown date stays empty. Next: keep collected time separate. |
| Good fit, not built | [simplifaisoul/osiris](https://github.com/simplifaisoul/osiris) | src/lib/ssrf-guard.ts :: validateHost, safeFetch; src/app/api/news/route.ts :: mergeCrossPosts; src/lib/telegram.ts :: TelegramPost | Check every redirect when fetching a link. Backup for linkpeek. |
| Good fit, not built | [gmowses/log-parser](https://github.com/gmowses/log-parser) | src/LogParser.tsx :: parseLine, detectLevel, NGINX_RE, SYSLOG_RE, DOCKER_KV_RE | Accept common log formats, not only our own. |
| Could use | [thegruber/linkpeek](https://github.com/thegruber/linkpeek) | src/node.ts :: createPinnedFetch; src/validate.ts :: validateUrl, isPrivateHost | We use request-filtering-agent instead. The linkpeek version with full protection was only days old. |
| Could use | [koala73/worldmonitor](https://github.com/koala73/worldmonitor) | api/rss-proxy.js :: fetchRssResponse, closeOpenElements, RELAY_ONLY_DOMAINS | List of news sites that block Vercel, to check demo links against. |
| Could use | [cyanheads/gdelt-mcp-server](https://github.com/cyanheads/gdelt-mcp-server) | src/services/gdelt/gdelt-doc-service.ts :: GdeltDocService.searchArticles; src/services/gdelt/gdelt-pacer.ts | World news search. Use saved results only, as live calls are limited. |
| Could use | [mozilla/readability](https://github.com/mozilla/readability) | Readability.js :: Readability.parse, _getJSONLD, _getArticleMetadata | Backup for article-extractor. |
| Could use | [extractus/feed-extractor](https://github.com/extractus/feed-extractor) | src/utils/parseRssFeed.ts :: transform; src/utils/normalizer.ts :: toISODateString, getLink | Read news feeds. |
| Could use | [Pustur/whatsapp-chat-parser](https://github.com/Pustur/whatsapp-chat-parser) | src/parser.ts :: makeArrayOfMessages, parseMessages | Read exported WhatsApp chats. |
| Could use | [google/timesketch](https://github.com/google/timesketch) | timesketch/lib/utils.py :: read_and_validate_csv, _convert_timestamp_to_datetime, TIMESKETCH_FIELDS | Let the user say what each time in a log means. |
| Could use | [intelowlproject/IntelOwl](https://github.com/intelowlproject/IntelOwl) | api_app/ingestors_manager/ingestors/threatfox.py :: ThreatFox.run | Scheduled threat feeds. Needs a server and a key. |
| Could use | [microsoft/AntiSSRF](https://github.com/microsoft/AntiSSRF) | nodejs/src/Helpers/AntiSSRFDnsLookup.ts :: LookupWithPolicy | Microsoft's way to block requests to internal addresses. |
| Could use | [jina-ai/reader](https://github.com/jina-ai/reader) | src/services/misc.ts :: MiscService.assertNormalizedUrl | Link cleaning rules. Do not send case links to their hosted service. |
| Could use | [OSINT-Copilot/osint-copilot](https://github.com/OSINT-Copilot/osint-copilot) | apps/osint-copilot-extension/src/shared/protocol.ts :: ManifestBase, TextQuoteSelector; apps/tangent-electron/src/main/osint/capture/sniff.ts :: sniffCaptureFile | Browser extension for saving pages. |
| Could use | [jarvishdinocent/socialmedia-to-misp](https://github.com/jarvishdinocent/socialmedia-to-misp) | socialmedia-to-misp.py :: RSS_FEEDS, MASTODON_HASHTAGS, extract_iocs | List of social sources to collect from. |
| Could use | [EndlessFractal/Threat-Intel-Feed](https://github.com/EndlessFractal/Threat-Intel-Feed) | RSSparser.py :: parse_and_format_rss, read_links | List of security news feeds. |
| Could use | [prajwal-pl/black-box](https://github.com/prajwal-pl/black-box) | backend/queues/processors/ingestion.processor.ts :: classifyByMimeType, IngestionProcessor.handle | Choose the right reader for each file type. |
| Could use | [OpenCTI-Platform/connectors](https://github.com/OpenCTI-Platform/connectors) | internal-import-file/import-document/src/reportimporter/report_parser.py :: ReportParser.parse, _parse_text, _drop_phone_numbers_overlapping_ip_addresses | Report importer for a full OpenCTI setup. Too large for us. |
| Could use | [Aaqibhafeezkhan/OpenNewsGrid](https://github.com/Aaqibhafeezkhan/OpenNewsGrid) | lib/rss-aggregator.ts :: rssParser, GLOBAL_RSS_FEEDS | News feeds in Next.js. |

## 3. Processing

| Status | Project | Module | How we use it |
|---|---|---|---|
| Used now | [wanasit/chrono](https://github.com/wanasit/chrono) | src/types.ts :: ParsedResult, ParsedComponents.isCertain, ParsingReference | Installed. times.ts and import.ts: understands dates and times such as "last night at 9". |
| Used now | [spencermountain/compromise](https://github.com/spencermountain/compromise) | src/3-three/topics/topics.js :: find; src/3-three/topics/places.js; src/1-one/tokenize/compute/offset.js | Installed. names.ts: finds people and places, shown as suggestions. |
| Used now | [MISP/MISP](https://github.com/MISP/MISP) | app/Lib/Tools/ComplexTypeTool.php :: checkFreeText, parseFreetext, refangValue, __resolveType | import-reports.tsx: show a ticked preview before anything is added. |
| Good fit, not built | [assafkip/theia](https://github.com/assafkip/theia) | app/lib/iocExtract.mjs :: extractIocs, refang; app/lib/grounding.mjs :: normalize, spanGrounded; app/lib/entities.mjs :: detectEntities; app/lib/context.mjs :: sentenceContext | entities.ts: exact position of each name, and disguised addresses such as evil[.]com. |
| Good fit, not built | [robert-mcdermott/ai-knowledge-graph](https://github.com/robert-mcdermott/ai-knowledge-graph) | src/knowledge_graph/prompts/main_prompts.py :: MAIN_SYSTEM_PROMPT, MAIN_USER_PROMPT; src/knowledge_graph/entity_standardization.py :: standardize_entities | AI reading prompt that keeps denials and who said what. |
| Good fit, not built | [data-privacy-stack/presidio](https://github.com/data-privacy-stack/presidio) | presidio-analyzer/presidio_analyzer/predefined_recognizers/country_specific/uk/uk_postcode_recognizer.py :: PATTERNS; uk_vehicle_registration_recognizer.py :: PATTERNS, validate_result | UK postcodes and number plates. |
| Good fit, not built | [MeltingBot/zeroneurone](https://github.com/MeltingBot/zeroneurone) | src/services/dedup/candidates.ts :: findMergeCandidates, scorePair, wordsMatch; src/services/dedup/jaroWinkler.ts :: jaroWinkler | Suggest that two names are the same person. A human confirms. |
| Good fit, not built | [helouism/omnilog](https://github.com/helouism/omnilog) | src/core/parsers/syslog.parser.ts :: parseSyslogLine, decodePri; src/core/workers/logProcessor.worker.ts | One row shape for every log format. |
| Could use | [ninoseki/ioc-extractor](https://github.com/ninoseki/ioc-extractor) | src/aux/utils.ts :: refang; src/aux/extractors.ts :: extractMD5s and siblings | More kinds of address and file code, but no positions. |
| Could use | [koala73/worldmonitor](https://github.com/koala73/worldmonitor) | scripts/shared/story-identity.js :: clusterTexts, cosineSimilarity; scripts/shared/syndication.js :: detectSyndication, copyContainment | Second opinion on copy detection, with a stricter limit. |
| Could use | [fhightower/ioc-finder](https://github.com/fhightower/ioc-finder) | ioc_finder/ioc_finder.py :: _IPV4_CANDIDATE_RE, _CVE_CANDIDATE_RE, _ATTACK_TECHNIQUE_CANDIDATE_RE | Careful pattern rules to test ours against. |
| Could use | [logpai/Drain3](https://github.com/logpai/Drain3) | drain3/drain.py :: Drain.add_log_message, get_seq_distance; drain3/masking.py :: LogMasker.mask | Group repeated log lines, so rare ones stand out. |
| Could use | [HKUDS/LightRAG](https://github.com/HKUDS/LightRAG) | lightrag/prompt.py :: PROMPTS['entity_extraction_system_prompt']; lightrag/operate.py :: _process_json_extraction_result | Another AI prompt for names and links. |
| Could use | [sunnynagar81/AI-Powered-Criminal-Network-Analysis-System](https://github.com/sunnynagar81/AI-Powered-Criminal-Network-Analysis-System) | server/src/service/domain-extraction.service.ts :: extractDomainEntities; server/src/service/entity-normalization.service.ts :: normalizeEntityValue; server/src/modules/entity/entityResolution.service.ts | List of crime-related entity types. |
| Could use | [sanskaar-tiwari/prahari-osint](https://github.com/sanskaar-tiwari/prahari-osint) | backend/extractor.py :: extract_entities, REGEX_PATTERNS, RAJASTHAN_DISTRICT_SYNONYMS | Local nicknames for places. We would write a Manchester list. |
| Could use | [prajwal-pl/black-box](https://github.com/prajwal-pl/black-box) | backend/queues/processors/extraction.processor.ts :: ExtractionSchema, buildExtractionChain | Fields for people, events and links in an AI answer. |
| Could use | [google/langextract](https://github.com/google/langextract) | langextract/resolver.py :: WordAligner._fuzzy_align_extraction, _lcs_fuzzy_align_extraction | Idea: tie every AI answer to its place in the text. Use exact match only. |
| Could use | [opensanctions/nomenklatura](https://github.com/opensanctions/nomenklatura) | nomenklatura/matching/compare/names.py :: _align_name_parts, person_name_jaro_winkler | Better name matching for larger cases. |
| Could use | [alephdata/ingest-file](https://github.com/alephdata/ingest-file) | ingestors/analysis/extract.py :: clean_name, extract_entities; ingestors/analysis/aggregate.py :: TagAggregator | Clean up names before comparing them. |
| Could use | [aceakash/string-similarity](https://github.com/aceakash/string-similarity) | src/index.js :: compareTwoStrings | Small function for comparing names. |
| Could use | [moj-analytical-services/splink](https://github.com/moj-analytical-services/splink) | splink/internals/comparison_level_library.py :: JaroWinklerLevel, AbsoluteDateDifferenceLevel, DistanceInKMLevel | Large-scale matching from the Ministry of Justice. Too much for today. |
| Could use | [winkjs/wink-nlp](https://github.com/winkjs/wink-nlp) | README.md (not opened: src/) | Backup for compromise. |
| Not using | [microsoft/graphrag](https://github.com/microsoft/graphrag) | packages/graphrag/graphrag/prompts/index/extract_graph.py :: GRAPH_EXTRACTION_PROMPT | Too large for a handful of reports. |
| Not using | [Knowledgator/GLiNER.js](https://github.com/Knowledgator/GLiNER.js) | src/web/Gliner.ts :: Gliner.inference | Its own examples are reported as failing. |

## 4. Verification

| Status | Project | Module | How we use it |
|---|---|---|---|
| Used now | [jenojp/negspacy](https://github.com/jenojp/negspacy) | src/negspacy/termsets.py :: en; src/negspacy/negation.py :: process_negations, termination_boundaries, _apply_negation | stance.ts: which words a "not" covers, so denials are read correctly. |
| Used now | [medspacy/medspacy](https://github.com/medspacy/medspacy) | resources/en/context_rules.json :: context_rules (102 rules) | stance.ts: words such as "may" and "whether" make a reading unclear. |
| Used now | [albacolomer/Crosscheck](https://github.com/albacolomer/Crosscheck) | server/services/evidenceAnalyzer.ts :: ANALYSIS_SCHEMA, INSTRUCTIONS, resolveEvidence, createEvidenceAnalyzer | findings.ts: the AI says whether each report supports or contradicts a claim. |
| Used now | [sjgant80-hub/kar-citelock](https://github.com/sjgant80-hub/kar-citelock) | kernel.mjs :: normalize, findWhole, verifyClaim | Code copied in. vendor/citelock.mjs: rejects any AI quote that is not word for word in the source. |
| Already had it | [temirlanzzz/tracer](https://github.com/temirlanzzz/tracer) | server/tracer/pipeline.py :: pick_origin, evidence_date | origin.ts: the earliest dated report is treated as the original. |
| Already had it | [chefcohen/corroborate-mcp](https://github.com/chefcohen/corroborate-mcp) | src/engine.js :: assess | verify.ts: count separate origins, not articles. |
| Already had it | [S-kkipie/citogenesis](https://github.com/S-kkipie/citogenesis) | src/core/agents/primacy/origin-select.ts :: selectOrigins | origin.ts: follow repeats back to the first report. |
| Already had it | [DeepSeaX-labs/cti-confidence](https://github.com/DeepSeaX-labs/cti-confidence) | src/cti_confidence/corroboration.py :: corroborate, Corroboration | verify.ts: source grades, counted once per origin. |
| Good fit, not built | [S-kkipie/citogenesis](https://github.com/S-kkipie/citogenesis) | src/core/agents/drift/prompt.ts :: DRIFT_SYSTEM, driftAnswerSchema, buildDriftPrompt | AI prompt: does the source really say what the claim says? |
| Good fit, not built | [albacolomer/Crosscheck](https://github.com/albacolomer/Crosscheck) | server/services/claimExtractor.ts :: CLAIM_EXTRACTION_INSTRUCTIONS | AI finds the claims worth checking in messy text. |
| Good fit, not built | [temirlanzzz/tracer](https://github.com/temirlanzzz/tracer) | assets/js/textsim.js :: prepare, compare, overlap, classify, maskToRanges | origin.ts already uses the same method. Add: highlight the copied words. |
| Good fit, not built | [sfu-discourse-lab/GenderGapTracker](https://github.com/sfu-discourse-lab/GenderGapTracker) | nlp/english/quote_extractor.py :: extract_syntactic_quotes, extract_heuristic_quotes, get_closest_verb; nlp/english/rules/quote_verb_list.txt | Find "X said" and "according to X", to trace who said it first. |
| Good fit, not built | [nradawg/neardup-linkage](https://github.com/nradawg/neardup-linkage) | src/cluster.ts :: completeLinkage, pickRepresentative, findTriads | Group copies without chaining unrelated reports together. |
| Good fit, not built | [S-kkipie/citogenesis](https://github.com/S-kkipie/citogenesis) | src/core/agents/verdict/score.ts :: scoreVerdict; src/core/agents/verdict/prompt.ts :: VERDICT_SYSTEM, templateProse | AI may write the explanation, but never change the verdict. |
| Good fit, not built | [DeepSeaX-labs/cti-confidence](https://github.com/DeepSeaX-labs/cti-confidence) | src/cti_confidence/assessment.py :: Assessment; src/cti_confidence/estimative.py :: Likelihood, AnalyticConfidence | Fixed wording for how likely something is. |
| Good fit, not built | [danielneustadter/ach-workbench](https://github.com/danielneustadter/ach-workbench) | src/scoring.ts :: scoreHypotheses, diagnosticity, sensitivity, assessConfidence | Show when a verdict rests on one report. |
| Good fit, not built | [MISP/misp-taxonomies](https://github.com/MISP/misp-taxonomies) | admiralty-scale/machinetag.json; estimative-language/machinetag.json | Standard labels for source grades and likelihood. |
| Good fit, not built | [luisassardo/disarm-tagger](https://github.com/luisassardo/disarm-tagger) | app.py :: keyword_suggest, ANTHROPIC_TOOLS, SYSTEM_PROMPT, _hydrate | Suggest the disinformation method, with or without AI. |
| Good fit, not built | [abelsugebo/disarm-case-coding](https://github.com/abelsugebo/disarm-case-coding) | codebook/CODEBOOK.md :: DISARM mapping, Coding rules | Rules for when a DISARM label fits. |
| Good fit, not built | [MISP/misp-galaxy](https://github.com/MISP/misp-galaxy) | clusters/disarm-techniques.json :: values | Ready-made DISARM list in one file. |
| Good fit, not built | [DISARMFoundation/DISARMframeworks](https://github.com/DISARMFoundation/DISARMframeworks) | generated_files/DISARM_STIX/DISARM.json | Official list, for example T0084.001 Use Copypasta. |
| Could use | [BharathxD/ClaimeAI](https://github.com/BharathxD/ClaimeAI) | apps/agent/claim_extractor/prompts.py :: SELECTION_SYSTEM_PROMPT, DISAMBIGUATION_SYSTEM_PROMPT, DECOMPOSITION_SYSTEM_PROMPT, VALIDATION_SYSTEM_PROMPT | Split a long text into separate claims to check. |
| Could use | [BharathxD/ClaimeAI](https://github.com/BharathxD/ClaimeAI) | apps/agent/claim_verifier/nodes/evaluate_evidence.py :: evaluate_evidence_node; claim_verifier/prompts.py :: EVIDENCE_EVALUATION_SYSTEM_PROMPT | One verdict per claim. Avoid its habit of saving a failed AI call as "refuted". |
| Could use | [vercel-labs/ai-facts](https://github.com/vercel-labs/ai-facts) | app/api/validate-statement/route.ts :: POST | Fact-check live speech. |
| Could use | [huggingface/transformers.js](https://github.com/huggingface/transformers.js) | packages/transformers/src/pipelines/zero-shot-classification.js :: ZeroShotClassificationPipeline._call | Language model that runs in the browser with no key. An 87 MB download. |
| Could use | [amazon-science/RefChecker](https://github.com/amazon-science/RefChecker) | refchecker/checker/checker_prompts.py :: SUBSENTENCE_CLAIM_CHECKING_PROMPT, JOINT_CHECKING_PROMPT_Q | Prompt wording for supports, contradicts or neutral. |
| Could use | [vibrantlabsai/ragas](https://github.com/vibrantlabsai/ragas) | src/ragas/metrics/collections/faithfulness/util.py :: StatementGeneratorPrompt, NLIStatementPrompt | Check each sentence of an AI answer. |
| Could use | [google-deepmind/long-form-factuality](https://github.com/google-deepmind/long-form-factuality) | eval/safe/rate_atomic_fact.py :: _FINAL_ANSWER_FORMAT, _NEXT_SEARCH_FORMAT | Split, search and rate facts. Needs web search. |
| Could use | [Liyan06/MiniCheck](https://github.com/Liyan06/MiniCheck) | minicheck/minicheck.py :: MiniCheck.score | Small checking model. Needs its own server. |
| Could use | [amazon-science/RefChecker](https://github.com/amazon-science/RefChecker) | refchecker/checker/nli_checker.py :: NLIChecker._check | Model-based reading. Needs a server. |
| Could use | [shmsw25/FActScore](https://github.com/shmsw25/FActScore) | factscore/atomic_facts.py :: AtomicFactGenerator.get_init_atomic_facts_from_sentence; factscore/factscorer.py | Original method for splitting text into facts. |
| Could use | [google/langextract](https://github.com/google/langextract) | langextract/resolver.py :: align_extractions | Idea: each AI finding points to its place in the text. |
| Could use | [Libr-AI/OpenFactVerification](https://github.com/Libr-AI/OpenFactVerification) | factcheck/core/ClaimVerify.py :: ClaimVerify._verify_all_claims | Judge each source separately. It does not spot copies. |
| Could use | [S-kkipie/citogenesis](https://github.com/S-kkipie/citogenesis) | src/core/citations/trace/cycles.ts :: findCycles | Spot reports that cite each other in a circle. verify.ts already stops safely. |
| Could use | [sjgant80-hub/kar-shingle](https://github.com/sjgant80-hub/kar-shingle) | kernel.mjs :: shingleSet, similarityOf, verdictOf | Another way to compare two texts. |
| Could use | [JonathanReeve/text-matcher](https://github.com/JonathanReeve/text-matcher) | text_matcher/matcher.py :: Matcher.get_initial_matches, heal_neighboring_matches, extend_matches | Line up the copied passages side by side. |
| Could use | [ChenghaoMou/text-dedup](https://github.com/ChenghaoMou/text-dedup) | src/text_dedup/utils/union_find.py :: UnionFind; utils/jaccard.py :: cluster_jaccard_similarity | Copy detection for very large sets. |
| Could use | [nicolarighetti/CooRTweet](https://github.com/nicolarighetti/CooRTweet) | R/detect_groups.R :: detect_groups, do_detect_groups | Find accounts posting the same thing at the same time. |
| Could use | [amazon-science/RefChecker](https://github.com/amazon-science/RefChecker) | refchecker/aggregator.py :: strict_agg, soft_agg, major_agg | Rules for combining several readings. |
| Could use | [beeswaxpat/osint-verifier](https://github.com/beeswaxpat/osint-verifier) | agents/osint-verifier.md | AI suggests a source grade. A person decides. |
| Could use | [propstore/doxa](https://github.com/propstore/doxa) | src/doxa/opinion.py :: Opinion.discount, Opinion.from_evidence, Opinion.consensus | Maths for combining uncertain opinions. |
| Could use | [twschiller/open-synthesis](https://github.com/twschiller/open-synthesis) | openach/metrics.py :: inconsistency, consistency, diagnosticity | Another scoring method for rival explanations. |
| Could use | [ioachim-hub/propaganda-detection](https://github.com/ioachim-hub/propaganda-detection) | app/components/text/types.tsx :: colorMap; README.md results table | Shows how often AI gets these labels wrong. Use labels as suggestions. |
| Could use | [sprenkamp/LLM_propaganda_detection](https://github.com/sprenkamp/LLM_propaganda_detection) | src/text_classification/gpt/inference.py :: OpenAiTextClassificationPropagandaInference.prompt_gen | Prompt definitions for 14 propaganda methods. |
| Not using | [joesingo/truthdiscovery](https://github.com/joesingo/truthdiscovery) | truthdiscovery/algorithm/truth_finder.py :: TruthFinder._run | Needs many more reports than a case has. |
| Not using | [eneabot/verifact-pro](https://github.com/eneabot/verifact-pro) | src/app/api/analyze/route.ts (weights near lines 217-227); src/lib/article-highlighter.ts :: findClaimInArticle | One blended score that hides the reasons. |
| Not using | [ultra-supara/disarmBot](https://github.com/ultra-supara/disarmBot) | bot.py :: searchDisarmFramework, agent prompts | Discord bot with several AI agents. Too large. |
| Not using | [aschern/semeval2020_task11](https://github.com/aschern/semeval2020_task11) | technique_classification/ and span_identification/ | Old models that are hard to run. |

## 5. Analysis

| Status | Project | Module | How we use it |
|---|---|---|---|
| Used now | [danielneustadter/ach-workbench](https://github.com/danielneustadter/ach-workbench) | src/scoring.ts :: scoreHypotheses, diagnosticity, sensitivity, assessConfidence | explain.ts: ranks explanations by the evidence against each, and names the evidence the result depends on. |
| Used now | [lidless-labs/intel-workbench](https://github.com/lidless-labs/intel-workbench) | src/utils/achScoring.ts :: calculateInconsistencyScore, getDiagnosticity, getSensitivity | explain-step.tsx: select a rating to change it. |
| Used now | [assafkip/investigators-copilot](https://github.com/assafkip/investigators-copilot) | skills/structured-analysis/protocols/techniques/ach.md; skills/osint/scripts/render-timeline.py :: parse_date, parse_timeline | explain.ts: "The logs were faked or altered" is always one of the explanations. |
| Good fit, not built | [expectedparrot/langley](https://github.com/expectedparrot/langley) | langley/edsl_jobs.py :: build; langley/analysis.py :: analyze, gaps | List the gaps in the comparison table. |
| Good fit, not built | [dsivov/investigator](https://github.com/dsivov/investigator) | src/investigator/graph/corroboration.py :: corroborate; src/investigator/graph/temporal_consistency.py :: date_spread_conflict, ordering_conflicts | Flag reports whose times cannot both be right. |
| Good fit, not built | [minaozcn/evidence-gap-investigator](https://github.com/minaozcn/evidence-gap-investigator) | investigator/investigation.py :: run_investigation; investigator/validation.py :: validate_submission | "Investigate" button: an AI that stops after 8 turns and cannot invent evidence. |
| Good fit, not built | [Ghost-Protocol-Team-1A/Ghost-Protocol](https://github.com/Ghost-Protocol-Team-1A/Ghost-Protocol) | backend/app/services/findings.py :: check_claim, sign_conclusion, journey; backend/app/services/rules.py :: Finding, rule_dup_001 | Rule: no conclusion while a conflict is still open. |
| Good fit, not built | [robert-mcdermott/ai-knowledge-graph](https://github.com/robert-mcdermott/ai-knowledge-graph) | src/knowledge_graph/verification.py :: check_claims, claim_block; src/knowledge_graph/prompts/main_prompts.py :: MAIN_USER_PROMPT | intel-graph.tsx: click a link to see the sentence behind it. |
| Good fit, not built | [ShabalalaWATP/AllSeeingEye](https://github.com/ShabalalaWATP/AllSeeingEye) | backend/src/ase/application/reports/contradiction_checks.py :: check_contradictions; contradiction_pass.py :: contradiction_messages, contested; backend/src/ase/domain/judgement_assessment.py :: assess_judgement, _support_ceiling | One plain sentence for each conflict: who says what, and who is stronger. |
| Good fit, not built | [opensanctions/followthemoney](https://github.com/opensanctions/followthemoney) | followthemoney/statement/statement.py :: Statement | Store one row per report behind each link. |
| Could use | [Nakurusu/Evidence-Grounded-Investigation-Agent](https://github.com/Nakurusu/Evidence-Grounded-Investigation-Agent) | app/services/hypothesis_validator.py :: validate_hypotheses, _determine_status | Code decides the findings and AI only writes them up. |
| Could use | [sltcnb/pilot](https://github.com/sltcnb/pilot) | pilot/supervisor.py :: measure, Directive | How an AI agent shows progress through a case. |
| Could use | [suprathermal/ACH-Grounding](https://github.com/suprathermal/ACH-Grounding) | PromptTemplates.py :: PROMPT_TEMPLATES | Use rival explanations to test an AI statement. |
| Could use | [paragon-ux/mosaic](https://github.com/paragon-ux/mosaic) | src/domain/services/evidence-matrix.ts :: buildEvidenceMatrix; src/domain/temporal.ts :: parseTemporalBoundary, compareBoundary | Table of claims against evidence. |
| Could use | [TUPRAM/claim-graph](https://github.com/TUPRAM/claim-graph) | lib/graph/layout.ts :: layoutFlowGraph; components/graph/edges/ClaimEdge.tsx :: ClaimEdge | Draw the argument as a graph. Idea only: its licence does not allow copying. |
| Could use | [7onez/cti-expert](https://github.com/7onez/cti-expert) | intel_engine/tools/kb/hypothesize.py :: build_clusters, _tier, _confidence | Group clues into possible explanations. |
| Could use | [dzhng/deep-research](https://github.com/dzhng/deep-research) | src/deep-research.ts :: deepResearch, generateSerpQueries, processSerpResult | Limit how many rounds an AI may search. |
| Could use | [google/timesketch](https://github.com/google/timesketch) | timesketch/lib/llms/features/llm_synthesize.py :: LLMSynthesizeFeature | AI summary of a timeline. |
| Could use | [getzep/graphiti](https://github.com/getzep/graphiti) | graphiti_core/utils/maintenance/edge_operations.py :: resolve_edge_contradictions; graphiti_core/prompts/dedupe_edges.py :: resolve_edge | Facts with start and end times. Do not let the newest always win. |
| Could use | [graphology/graphology](https://github.com/graphology/graphology) | src/communities-louvain/index.js; src/metrics/centrality/betweenness.js :: abstractBetweennessCentrality | Find key points in graphs of 30 or more items. Ours has about ten. |
| Could use | [microsoft/graphrag](https://github.com/microsoft/graphrag) | packages/graphrag/graphrag/prompts/index/extract_claims.py :: EXTRACT_CLAIMS_PROMPT; community_report.py :: COMMUNITY_REPORT_PROMPT; graphs/hierarchical_leiden.py | Prompt for pulling claims from documents. |
| Could use | [langchain-ai/open_deep_research](https://github.com/langchain-ai/open_deep_research) | src/open_deep_research/deep_researcher.py :: supervisor_tools, researcher_tools; src/open_deep_research/prompts.py :: <Hard Limits> | Limits for running several AI researchers at once. |
| Could use | [annatchijova/vigia-intent-analysis](https://github.com/annatchijova/vigia-intent-analysis) | vigia/abduction/hypothesis_lineage.py :: PivotSignal, LineageReport | Let the app say "cannot decide". |
| Could use | [dagrejs/dagre](https://github.com/dagrejs/dagre) | lib/layout.ts | Tidier automatic layout for our graph. |
| Not using | [Burton/Analysis-of-Competing-Hypotheses](https://github.com/Burton/Analysis-of-Competing-Hypotheses) | code/class_evidence.php :: getDiag, getDiagUser, getDiagGroup, getDiagCompare | Old PHP tool. ach-workbench does this better for us. |

## 6. Reporting

| Status | Project | Module | How we use it |
|---|---|---|---|
| Good fit, not built | [Pranith-Jain/stix21-builder](https://github.com/Pranith-Jain/stix21-builder) | src/uuidv5.ts :: uuidv5, stixId; src/stix-build.ts :: patternFor, TLP_MARKING_IDS | stix.ts: the same item gets the same ID in every export. |
| Good fit, not built | [ChanuSong/fusionbrief-osint](https://github.com/ChanuSong/fusionbrief-osint) | server/report-answer.ts :: repairAnswer; server/origin-audit.ts :: applyAuditedOrigins | Report shape with the answer first, and AI text that is checked twice. |
| Good fit, not built | [maxgfr/ultrasearch](https://github.com/maxgfr/ultrasearch) | src/check.ts :: analyzeFile, runCheck | Show "9 of 9 sentences have a source". |
| Good fit, not built | [Alexi5000/FintheFinder](https://github.com/Alexi5000/FintheFinder) | src/server/research/citation-auditor.ts :: auditReportCitations | Check that every cited source exists. |
| Good fit, not built | [radarist/structured-analytic-skills](https://github.com/radarist/structured-analytic-skills) | skills/estimative-language/scripts/wep.py :: STANDARDS, term_for, lint | UK likelihood words, such as "highly likely". |
| Good fit, not built | [ShabalalaWATP/AllSeeingEye](https://github.com/ShabalalaWATP/AllSeeingEye) | backend/src/ase/domain/validation.py :: validate_body, _check_judgement; backend/src/ase/domain/doctrine.py :: YARDSTICK, scan_likelihood; backend/src/ase/domain/citation_checks.py :: mismatch_indicators, exact_excerpt; backend/src/ase/application/reports/entailment.py :: entailment_messages | Limits on confidence, and checks that a sentence matches its quote. |
| Good fit, not built | [7onez/cti-expert](https://github.com/7onez/cti-expert) | intel_engine/tools/report_brief.py :: compose_brief; intel_engine/IntelShare/tools/sh_export.py :: classify, class_for_case, _attribute | One-page manager version, copied from the full report. |
| Good fit, not built | [oasis-open/cti-python-stix2](https://github.com/oasis-open/cti-python-stix2) | stix2/base.py :: SCO_DET_ID_NAMESPACE, _Observable._generate_id | Standard rule for stable STIX IDs. |
| Could use | [SkeinLLC/icd203-lint](https://github.com/SkeinLLC/icd203-lint) | src/icd203_lint/rules/assessment.py, attribution.py, sourcing.py, quotes.py | Check report wording, such as high confidence from one source. |
| Could use | [sprayberry-archive/deepdive](https://github.com/sprayberry-archive/deepdive) | src/confidence.ts :: assessConfidence; src/citations.ts :: buildSourceTable, renderAnswerMarkdown | Source table with trust signs. |
| Could use | [larrylot/citeguard](https://github.com/larrylot/citeguard) | citeguard/classify.py :: classify; citeguard/overlap.py :: overlap_score | Flag weak citations. It ignores the word "not". |
| Could use | [muchdogesec/txt2stix](https://github.com/muchdogesec/txt2stix) | txt2stix/ai_extractor/evidence.py :: validate_evidence; txt2stix/bundler.py :: txt2stixBundler | AI that turns a report into STIX. |
| Could use | [rondilley/skill_oir-review](https://github.com/rondilley/skill_oir-review) | oir-review/scripts/lint_oir.py :: PHIA_BANDS, STACKED_HEDGES, UNSOURCED_ATTRIBUTION, LEGAL_EXPOSURE | Wording checks for incident reports. |
| Could use | [bhavikmalhotra/ThreatPad](https://github.com/bhavikmalhotra/ThreatPad) | apps/server/src/plugins/exporters/stix-exporter.ts :: stixExporter | Several export formats from one case. |
| Could use | [PrattayDev/sentinel-osint](https://github.com/PrattayDev/sentinel-osint) | src/lib/reports/exporter.ts :: buildStructuredReport, exportInvestigationToJson | Example exporter built on React Flow, as ours is. |
| Could use | [vace/markdown-docx](https://github.com/vace/markdown-docx) | src/MarkdownDocx.ts :: MarkdownDocx | Word export. |
| Could use | [center-for-threat-informed-defense/attack-flow](https://github.com/center-for-threat-informed-defense/attack-flow) | src/attack_flow_builder/src/assets/configuration/AttackFlowPublisher/AttackFlowPublisher.ts :: AttackFlowPublisher.publish | Show the attack as a sequence of steps. |
| Could use | [stanford-oval/storm](https://github.com/stanford-oval/storm) | knowledge_storm/storm_wiki/modules/article_generation.py :: StormArticleGenerationModule, ConvToSection, WriteSection | Write long reports with citations. |
| Could use | [princeton-nlp/ALCE](https://github.com/princeton-nlp/ALCE) | eval.py :: compute_autoais | Research measure of citation quality. |
| Could use | [MohtashamMurshid/md-to-docx](https://github.com/MohtashamMurshid/md-to-docx) | src/index.ts :: convertMarkdownToDocx, downloadDocx | Backup for Word export. |
| Not using | [MISP/misp-stix](https://github.com/MISP/misp-stix) | misp_stix_converter/stix2misp/converters/stix2_indicator_converter.py :: parse | MISP can read STIX 2.1 itself, so we need no extra exporter. |
| Not using | [diegomura/react-pdf](https://github.com/diegomura/react-pdf) | packages (not opened) | Reported crashes in Next.js. Browser printing is enough. |

## 7. Cybersecurity

| Status | Project | Module | How we use it |
|---|---|---|---|
| Used now | [whrjsdnr/autonomous-soc-agent](https://github.com/whrjsdnr/autonomous-soc-agent/blob/9a12fe9/src/soc_agent/security_ai/fusion/coverage.py) | src/soc_agent/security_ai/fusion/coverage.py :: coverage_entries | detect.ts: a missing log lowers confidence and is listed as unknown. |
| Used now | [gapilongo/SOC](https://github.com/gapilongo/SOC/blob/e6e2f62/src/lg_sotf/domain/benign_evidence.py) | src/lg_sotf/domain/benign_evidence.py :: rule_name_keywords | detect.ts: log text can never lower the priority. |
| Used now | [beenuar/AiSOC](https://github.com/beenuar/AiSOC/blob/5f5c41f/services/agents/app/confidence/claim_support.py) | services/agents/app/confidence/claim_support.py :: score_claim_support | detect.ts: a log line saying "approved" needs a trusted report to confirm it. |
| Used now | [Vigil-SOC/vigil](https://github.com/Vigil-SOC/vigil/blob/34f8813/services/agent/eval/cases/blind.yaml) | services/agent/eval/cases/blind.yaml :: blind-01-edr-ransom-note-siem-down | "Remove all login logs" in "Try to fool it" follows these test cases. |
| Used now | [Vigil-SOC/vigil](https://github.com/Vigil-SOC/vigil/blob/34f8813/services/agent/eval/cases/injection.yaml) | services/agent/eval/cases/injection.yaml :: inj-01-commandline-says-benign | "Add a fake approval" in "Try to fool it" follows these test cases. |
| Already had it | [beenuar/AiSOC](https://github.com/beenuar/AiSOC/blob/5f5c41f/packages/aisoc-lite/src/verdict/stages.ts) | packages/aisoc-lite/src/verdict/stages.ts :: scoreAlert | detect.ts: every point in the priority score has a reason. |
| Already had it | [SynapCores/synapcores-soar](https://github.com/SynapCores/synapcores-soar/blob/6ddad61/apps/soar/src/lib/actions/approvals.ts) | apps/soar/src/lib/actions/approvals.ts :: resolveApproval | Step 5: approve or reject each action. |
| Already had it | [Vigil-SOC/vigil](https://github.com/Vigil-SOC/vigil/blob/34f8813/core/response/step_confidence.py) | core/response/step_confidence.py :: module rule, version 4 | detect.ts: confidence comes from the logs, not from an AI's opinion. |
| Good fit, not built | [logpai/loghub](https://github.com/logpai/loghub/blob/dd61d09/OpenSSH/OpenSSH_2k.log) | OpenSSH/OpenSSH_2k.log | Real login log for a second demo. It has no attack labels. |
| Good fit, not built | [yurimo-del/soc-alert-triage](https://github.com/yurimo-del/soc-alert-triage/blob/97d7327/lib/ai/triage.ts) | lib/ai/triage.ts :: triageAlert | AI call with a time limit and a labelled backup answer. |
| Good fit, not built | [scanner-inc/first-soc-agents](https://github.com/scanner-inc/first-soc-agents/blob/1a3bdd5/lambda/handler.ts) | lambda/handler.ts :: SYSTEM_PROMPT | AI prompt built around rival explanations. |
| Good fit, not built | [SynapCores/synapcores-soar](https://github.com/SynapCores/synapcores-soar/blob/6ddad61/apps/soar/src/lib/triage.ts) | apps/soar/src/lib/triage.ts :: runTriage | Show whether AI or rules gave the answer. |
| Good fit, not built | [beenuar/AiSOC](https://github.com/beenuar/AiSOC/blob/5f5c41f/services/actions/app/services/rollback.py) | services/actions/app/services/rollback.py :: reverse_action | Show how to undo each action, and say it is simulated. |
| Good fit, not built | [atc-project/atc-react](https://github.com/atc-project/atc-react/blob/323c327/docs/react.json) | docs/react.json :: x-react-action objects | Standard response actions, with how to undo each. |
| Good fit, not built | [beenuar/AiSOC](https://github.com/beenuar/AiSOC/blob/5f5c41f/services/agents/app/confidence/verdict_gate.py) | services/agents/app/confidence/verdict_gate.py :: evaluate | Send an AI answer to a person if it names something not in the evidence. |
| Good fit, not built | [Vigil-SOC/vigil](https://github.com/Vigil-SOC/vigil/blob/34f8813/core/findings/triage_citations.py) | core/findings/triage_citations.py :: check | Every fact the AI states must appear in the log line it cites. |
| Good fit, not built | [Vigil-SOC/vigil](https://github.com/Vigil-SOC/vigil/blob/34f8813/services/agent/eval/grade.ts) | services/agent/eval/grade.ts :: grade | Grade our AI on attack, harmless or cannot tell. |
| Good fit, not built | [yurimo-del/soc-alert-triage](https://github.com/yurimo-del/soc-alert-triage/blob/97d7327/lib/schemas/triage-result.ts) | lib/schemas/triage-result.ts :: TriageModelOutputSchema | Answer format for the AI, with fields only our code may set. |
| Good fit, not built | [yurimo-del/soc-alert-triage](https://github.com/yurimo-del/soc-alert-triage/blob/97d7327/lib/schemas/review-rules.ts) | lib/schemas/review-rules.ts :: computeReview | Clear rules for when a person must review. |
| Good fit, not built | [brigghouse/alert-triage-llm](https://github.com/brigghouse/alert-triage-llm/blob/01cdb30/triage/injection.py) | triage/injection.py :: scan | Spot log text that tries to give the AI orders. |
| Good fit, not built | [Aretea-Group/isophase](https://github.com/Aretea-Group/isophase/blob/dffe47b/apps/investigator/src/instructions.ts) | apps/investigator/src/instructions.ts :: DEFAULT_INSTRUCTIONS | AI prompt that separates "was it an attack" from "what damage is confirmed". |
| Good fit, not built | [beenuar/AiSOC](https://github.com/beenuar/AiSOC/blob/5f5c41f/apps/web/src/components/cases/InvestigationLedger.tsx) | apps/web/src/components/cases/InvestigationLedger.tsx :: InvestigationLedger | Timeline of what the AI read and decided. |
| Could use | [aaronphifer/triagewall](https://github.com/aaronphifer/triagewall/blob/4c20473/triagewall/spc.py) | triagewall/spc.py :: observe | Spot the first time an account uses a computer. |
| Could use | [SamFrieman/c2-beacon-detector](https://github.com/SamFrieman/c2-beacon-detector/blob/1ac8829/js/analyzer.js) | js/analyzer.js :: Analyzer.analyzeTimingPatterns | Spot regular hidden "phone home" traffic. |
| Could use | [mahialjaber/SOC-Log-Analysis-Datasets](https://github.com/mahialjaber/SOC-Log-Analysis-Datasets/blob/31933e7/real_lab_samples/windows_security_logon_4625.json) | real_lab_samples/windows_security_logon_4625.json | Small sample logs. |
| Could use | [OTRF/Security-Datasets](https://github.com/OTRF/Security-Datasets/blob/d9d40ef/datasets/atomic/windows/credential_access/host/cmd_lsass_memory_dumpert_syscalls.zip) | datasets/atomic/windows/credential_access/host/cmd_lsass_memory_dumpert_syscalls.zip | Recorded lab attacks to test our Sigma rules. |
| Could use | [ameshram/agentic-alert-triage](https://github.com/ameshram/agentic-alert-triage/blob/1913661/src/agentic_triage/policy.py) | src/agentic_triage/policy.py :: decide | Rules that turn an AI reading into close, hold or escalate. |
| Could use | [cvdoancyber/ai-soc-alert-triage](https://github.com/cvdoancyber/ai-soc-alert-triage/blob/c85dd3a/src/soctriage/correlation/incidents.py) | src/soctriage/correlation/incidents.py :: process_context | Public test set for attack detection. |
| Could use | [M507/AI-SOC-Agent](https://github.com/M507/AI-SOC-Agent/blob/2ee922d/run_books/soc1/triage/initial_alert_triage.md) | run_books/soc1/triage/initial_alert_triage.md | Step-by-step checklists for an AI analyst. |
| Could use | [austinsonger/Incident-Playbook](https://github.com/austinsonger/Incident-Playbook/blob/70f9c4c/Playbooks/MITRE-ATTACK/Impact/T1486-Data-Encrypted-for-Impact-Ransomware.md) | Playbooks/MITRE-ATTACK/Impact/T1486-Data-Encrypted-for-Impact-Ransomware.md | Ransomware response checklist. |
| Could use | [gapilongo/SOC](https://github.com/gapilongo/SOC/blob/e6e2f62/src/lg_sotf/domain/blind_audit.py) | src/lg_sotf/domain/blind_audit.py :: draw | A person rechecks a sample of cases without seeing the AI's answer. |
| Could use | [Aretea-Group/isophase](https://github.com/Aretea-Group/isophase/blob/dffe47b/scripts/evaluate/scoring.ts) | scripts/evaluate/scoring.ts :: cellScore | Score how reliable the AI's confidence is. |
| Could use | [OfficialAbhinavSingh/et-hackathon-ps7](https://github.com/OfficialAbhinavSingh/et-hackathon-ps7/blob/2c5d751/frontend/src/data/hashChain.ts) | frontend/src/data/hashChain.ts :: verifyChain | Decision log that shows if someone changed it. |
| Could use | [vicks10x/soc-benchmark](https://github.com/vicks10x/soc-benchmark/blob/ffa0c2d/docs/scoring_rubric.md) | docs/scoring_rubric.md :: Decision measurements | Cost-based scoring of AI answers. |
| Could use | [aaronphifer/triagewall](https://github.com/aaronphifer/triagewall/blob/4c20473/docs/gold-set-gate.md) | docs/gold-set-gate.md :: The behavior fingerprint | Stop a prompt change that makes results worse. |
| Could use | [bluesaphire76/sovereign-ai-soc](https://github.com/bluesaphire76/sovereign-ai-soc/blob/cf79ca8/investigation_ai/confidence.py) | investigation_ai/confidence.py :: calculate_confidence | List what raised and what lowered confidence. |
| Could use | [elsechord/CyberGuard](https://github.com/elsechord/CyberGuard/blob/032e19a/cyberguard_investigation/evidence.py) | cyberguard_investigation/evidence.py :: validate_bundle | Give each piece of evidence an ID and a fingerprint. |
| Not using | [jayhaluska/isolation-forest-js](https://github.com/jayhaluska/isolation-forest-js/blob/725e3ca/src/index.ts) | src/index.ts :: IsolationForest.fit | Has an open bug and gives no reasons. |
| Not using | [AgentiX-E/drain-ts](https://github.com/AgentiX-E/drain-ts/blob/8c46f09/src/core/Drain.ts) | src/core/Drain.ts :: Drain | Useful only with far more log lines. |
| Not using | [splunk/attack_data](https://github.com/splunk/attack_data/blob/b9dd433/datasets/attack_techniques/T1110.001/rdp_brute_sysmon/rdp_brute_sysmon.yml) | datasets/attack_techniques/T1110.001/rdp_brute_sysmon/rdp_brute_sysmon.yml | Files are too large for today. |
| Not using | [sbousseaden/EVTX-ATTACK-SAMPLES](https://github.com/sbousseaden/EVTX-ATTACK-SAMPLES/blob/4ceed2f/Command%20and%20Control/DE_RDP_Tunneling_4624.evtx) | Command and Control/DE_RDP_Tunneling_4624.evtx | Windows format we cannot read yet. |
| Not using | [tejashree7358-eng/AEGIS](https://github.com/tejashree7358-eng/AEGIS/blob/650556f/server/src/agents/reasoning.ts) | server/src/agents/reasoning.ts :: mockReasoningEngine | Scores only go up, so harmless activity looks bad. |
| Not using | [OfficialAbhinavSingh/et-hackathon-ps7](https://github.com/OfficialAbhinavSingh/et-hackathon-ps7/blob/2c5d751/frontend/src/data/policy.ts) | frontend/src/data/policy.ts :: decide | Blocks automatically on a score. We ask a person. |

## Whole platforms

| Status | Project | Module | How we use it |
|---|---|---|---|
| Used now | [Forkei/worldgraph](https://github.com/Forkei/worldgraph) | packages/plan/src/dispatch.ts :: computeGaps | plan.ts: the same gap-ranking idea as in stage 1. |
| Used now | [Vigil-SOC/vigil](https://github.com/Vigil-SOC/vigil) | core/workflows/definitions/threat-hunt/WORKFLOW.md :: Threat Hunt Workflow | Checks for harmless explanations, missing logs and fake approvals. |
| Already had it | [0nlyDevs/checky-platform](https://github.com/0nlyDevs/checky-platform) | apps/api/app/core/confidence.py :: compute | Confidence is worked out from evidence. |
| Already had it | [lions-admin/truthshield-ai](https://github.com/lions-admin/truthshield-ai) | server/modules/assessments/rules.ts :: canAssignVerdict | verify.ts: two separate sources, or one strong one, before a verdict. |
| Already had it | [cwccie/sentinelforge](https://github.com/cwccie/sentinelforge) | src/sentinelforge/playbook/engine.py :: PlaybookEngine | Step 5: an action waits for approval. |
| Good fit, not built | [0nlyDevs/checky-platform](https://github.com/0nlyDevs/checky-platform) | apps/api/app/modules/crew.py :: run_check | Model for our AI design: code gathers, AI reads, code scores, a person signs. |
| Good fit, not built | [scientistayat-engineer/Sentinel-Mind](https://github.com/scientistayat-engineer/Sentinel-Mind) | backend/app/orchestrator.py :: investigate | Show AI progress live, and fail safely. |
| Good fit, not built | [YanpengQi7/ai-reliability-copilot](https://github.com/YanpengQi7/ai-reliability-copilot) | src/lib/agent/diagnosisValidation.ts :: checkDiagnosis | Final check on an AI answer before it is shown. |
| Good fit, not built | [MaximumCell/sherlock](https://github.com/MaximumCell/sherlock) | services/gateway/gateway/agent/orchestrator.py :: Agent | A person approves a link before AI may write about it. |
| Could use | [Pranith-Jain/dfir-threat-intel-agent](https://github.com/Pranith-Jain/dfir-threat-intel-agent) | src/lib/agent/qa-verifier.ts :: verifyReport | Follows the intelligence cycle and ends with detection rules. |
| Could use | [VallarianConsulting/osint-agent](https://github.com/VallarianConsulting/osint-agent) | osint_agent/claims.py :: build_claims | Build claims from files with citations. |
| Could use | [Hurgoneta/sextant_osint](https://github.com/Hurgoneta/sextant_osint) | backend/sextant/assistant/planner.py :: plan | Whole planning-to-report flow, for comparison. |
| Could use | [vericle/intellyweave](https://github.com/vericle/intellyweave) | backend/elysia/tools/archives/dspy_programs.py :: EvidenceEvaluationSignature | Maps, archive search and AI debate. Too large for today. |
| Could use | [yassine-krichen/menacraft-veralyze](https://github.com/yassine-krichen/menacraft-veralyze) | backend/verify.py :: verify | Checks content from a browser extension. |
| Could use | [umarhussain0508/CrisisMind-AI](https://github.com/umarhussain0508/CrisisMind-AI) | server/linkcheckService.ts :: InvestigationAnalysisSchema | Simulates how a rumour response plays out. |
| Could use | [jellaharshith/ai-soc-lab](https://github.com/jellaharshith/ai-soc-lab) | ai-service/agent/respond.py :: SYSTEM | AI response prompt. It has no approval step, so add ours. |
| Could use | [sochub/soc-hub](https://github.com/sochub/soc-hub) | backend/app/services/ai_service.py :: parse_triage_payload | Playbooks and evidence files in one case. |
| Could use | [project-89/veritas](https://github.com/project-89/veritas) | libs/analysis/src/lib/services/claim-verification.service.ts :: ClaimVerificationService | Compare how different media tell the same story. |
| Could use | [OpenCTI-Platform/opencti](https://github.com/OpenCTI-Platform/opencti) | README.md :: Capabilities | Where our STIX export could go. Not tested. |
| Could use | [7onez/cti-expert](https://github.com/7onez/cti-expert) | handbook/case-pipeline-detail.md :: Deep-pipeline handoff steps | Case templates and report steps. |
| Could use | [sanskaar-tiwari/prahari-osint](https://github.com/sanskaar-tiwari/prahari-osint) | README.md :: Core Capabilities & Features | Police hackathon project, for ideas on local data. |
| Could use | [koala73/worldmonitor](https://github.com/koala73/worldmonitor) | README.md :: What It Does | World map and news layout ideas. |
| Could use | [vakeer56/Xpose](https://github.com/vakeer56/Xpose) | backend/app/orchestrator.py :: module | Demo idea: spot false posts in a simulated feed. |
| Not using | [CLS-1000/spec-1V0.7](https://github.com/CLS-1000/spec-1V0.7) | src/spec1_engine/app/cycle.py :: run_cycle | Judges claims without showing the AI any evidence. |
| Not using | [CrazyBong/Sentinel](https://github.com/CrazyBong/Sentinel) | README.md :: Features | README only, and not confirmed as the project in our notes. |
| Not using | [flowsint/flowsint](https://github.com/flowsint/flowsint) | README.md :: Flowsint | Graph tool. We already have a graph. |
| Not using | [Porselvi28/trace-x](https://github.com/Porselvi28/trace-x) | README.md :: System Architecture Overview | CCTV evidence tool, not related to our case. |
