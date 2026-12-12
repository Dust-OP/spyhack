# Project decisions

Agreed on 12 December 2026. If you want to change one of these, comment on the pull request or open a new one that edits this file.

## The idea

We are building one platform, not three separate projects. The two side tracks are the platform's main abilities. The main track is the problem we solve with it.

The tracks are requirements for the demo, not sections of the website. Visitors see one product, with no track names.

| Track | Challenge | What it asks for | Its part in the platform |
|---|---|---|---|
| Main track | From Manchester with Love (NCSC problem AI3) | "How can AI strengthen threat detection, triage and incident response?" | The problem we use the platform to solve |
| Side track 1 | No Time to Lie | "Create a tool that could help decide if something is real or not and defeat disinformation." | Takes messy data, checks whether it is correct and finds where it came from |
| Side track 2 | Intelligence Evolved | "Create a tool that aids the different stages of the intelligence process." | Carries the work through the other intelligence stages, from planning to the report |

An earlier version of this file had the two side tracks the other way round.

## How the platform works

Checked on 12 December 2026.

| Stage | Track | What we have | What is missing |
|---|---|---|---|
| 1. Planning and direction | Side 2 | Each incident starts with a question. The app lists what is answered, what is open and what to find out next. | Plans for other kinds of case, such as a public rumour |
| 2. Intelligence collection | Side 2 | Paste a log. Paste many reports, give a web link, or drop in PDF, email, text, CSV or JSON files, with a preview first. | Scanned PDFs and email attachments |
| 3. Data processing | Side 2 | Finds addresses, computers, accounts, web domains, known weaknesses, people, places, dates and some organisations | Events and gang names. People and places are found by word rules, so some are wrong or missed. |
| 4. Information verification | Side 1 | Weighs graded sources for and against a claim. Finds copied reports and links them to the earliest one. | Understanding sentences, and spotting the same story told in different words. See "Known problems". |
| 5. Intelligence analysis | Side 2 | Links graph, alerts grouped into incidents, 551 Sigma rules. Compares four explanations for each incident by the evidence against them. | Links and patterns in text that the fixed rules cannot read |
| 6. Reporting and dissemination | Side 2 | Draft report with sources, and a STIX file for other tools | A short version for managers |
| 7. Cybersecurity application | Main | Ranked incidents with reasons and unknowns. Blocking an address is held if the report blaming it is wrong. A person approves each action. | An AI key on the live site. Without one, a person copies the prompt and pastes the answer. |

## Decisions

1. **One platform for all three tracks.** The main track uses the side-track abilities.
2. **One flow on one page.** A user picks an incident, then goes through Plan, What happened, What reports say, Is it true?, Best explanation and Response. This replaces the three separate pages. Old links go to the home page.

3. **AI can raise the alarm, but never switch it off.** This is our answer to the main track. If the AI shows proof, or is unsure, a person looks. If it says "harmless", the case stays open. Agreed because of two tests and the research, see [EVIDENCE.md](EVIDENCE.md).

## Example

This already works with our sample data:

1. A forum post says the attack on Northgate Logistics came from `198.51.100.20` and tells people to block it. A blog repeats the post.
2. The platform counts the post and the blog as one source, because the blog only repeats the post.
3. The company's asset register shows that the address is its own off-site backup server, so the claim is marked "Contradicted".
4. In the Response step, blocking that address is put on hold. Without the check, the platform would offer to block the company's backups.

## What is built

- A finished worked example shows one case through all seven stages. It is how we explain the main track without a live run.
- The six-step flow works with our sample data.
- If a person corrects how a report was read, the new result carries through to the Response step and the draft report.
- Copied reports are linked to the earliest one by comparing their wording. A person can overrule the link.
- If a kind of log is missing, confidence drops and the app says what it can no longer tell.
- If a log line says the activity was approved, only a report graded A or B can confirm it. The priority never drops because of it.
- Four explanations are compared for every incident: an outsider, someone inside, normal work, or faked logs. The one with the least evidence against it fits best. If two are close, the app says it is not settled and how to test them.
- The AI can watch a log by itself. Once a person turns it on, it reads each new line that no rule matched, and raises a case without being asked. It must quote a real line, and it never leads to an offer to cut off a computer.
- Any AI model can help: copy the prompt, paste its answer, and the app checks every quote against the report or log. A person approves each finding. It can never lower a priority.
- A person approves or rejects each response. The demo does not change any real system.
- Detection uses 551 open-source Sigma rules as well as our own. Fixes come from MITRE ATT&CK, and known weaknesses from CISA and EPSS.
- A case can be exported as STIX 2.1, the standard format for sharing threat information. We checked the file with the official validator, but have not imported it into another tool.
- The app itself uses written rules and has no AI model built in.

## How we build

Use existing open-source code, libraries and public services first, and write our own only for what is missing. Agreed on 12 December 2026. Pin exact versions, and avoid versions released in the last two weeks.

## Ask people to type as little as possible

The app works things out first, and a person corrects it only when needed. Evidence goes in through one box. Forms stay closed until someone asks to change something.

## Known problems

The app has no AI model built in, so on its own it matches words and does not understand meaning.

- **Different words for the same thing:** it does not know that "a blast" is an explosion. It answers "Says nothing about it" instead of guessing.
- **Rewritten copies:** it links copied reports by their wording, so it misses a story told again in new words.
- **Evidence counted twice:** if a report only describes the same logs, the comparison cannot tell, so it counts both.
- **Failed attempts only:** if a log shows password guessing that never worked, "An outsider broke in" can still rank first. The answer above it says that nothing serious was found.
- **Who did what:** it checks that the claim's words are in the sentence, not who did what to whom.

Our first version also gave wrong answers on three made-up stories. These are now fixed and covered by tests:

| Story | Before | Now |
|---|---|---|
| "Patient data was stolen", denied by the hospital | Supported | Contradicted |
| "There was an explosion", denied by the police | Not enough evidence | Contradicted |
| One post copied three times | Supported, 3 sources | Not enough evidence, 1 source |

## Proposed next steps, not agreed yet

**Let the app call an AI model itself.** Today a person copies the prompt and pastes the answer. The AI says whether each report supports or denies a claim, and must quote the sentence. The app rejects a quote that is not in the report. Our own rules still decide the verdict.

## Still to settle

- **How to add AI inside the app.** For the live demo, Claude Code does the AI part from a laptop. Letting users plug in their own API key comes later. See [PITCH.md](PITCH.md).
- **Judging criteria and what to submit.** We do not have these. If you do, please add them here.
- **Whether one project can enter all three challenges.** The event site says teams can take on challenges from both event tracks, but not whether one project can enter several.

The main track question comes from the [NCSC research problem book](https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response). The side track wording was given to us by the team.
