# CyberSight 2026

One platform for three challenges. It turns reports into intelligence, checks whether claims are true, and uses both to decide how to respond to a cyber attack.

See [docs/DECISIONS.md](docs/DECISIONS.md) for what we agreed and what is still open, and [docs/ROADMAP.md](docs/ROADMAP.md) for what we build next.

**Live site:** https://spyhack-teal.vercel.app

## What it does

**Add evidence in one box.** Paste a web link, a report or log lines, or drop in files (PDF, email, text, CSV, JSON or log). The app works out what each one is and updates every incident. One button takes it back. Select "Use your own case instead" to clear the made-up one.

It reads Linux login logs (sshd) and Windows events saved as JSON, as well as our own log format. Disguised addresses in threat reports, such as `203[.]0[.]113[.]9`, are read as plain ones.

**Then open an incident.** It has three tabs:

1. **Answer:** what the evidence points to, which responses a person can approve or reject, and what to find out next. It also shows known weaknesses and long-term fixes.
2. **Evidence,** in four parts that each show their result in one line:
   - **What happened:** alerts grouped into one incident, with its priority and what is still unknown.
   - **What reports say:** the names, systems and links found in reports about it.
   - **Is it true?** Claims checked against graded sources. Repeated reports count once. You can also paste findings from any AI model. The app rejects any quote that is not in the report or log, and a person approves the rest.
   - **Best explanation:** rival explanations compared by the evidence against each one.
3. **Report:** the full report or one page for managers, with a count of statements that name a source. It can also be downloaded as STIX.

Everything the app works out can be changed by a person: select "Change" on a report, or open the ratings.

## See one case from start to finish

Open **Worked example** in the side menu. It shows a finished case in seven stages: plan, collect, process, check, analyse, report and respond. Each stage says what goes in, what comes out and whether the app, an AI or a person did the work. Nothing needs to run live.

Its results come from the same code as the app. The AI's answers are saved in `src/data/worked-case.json`. If the AI prompt changes, a test fails until they are asked for again.

## Demo

1. Open "Large transfer out of FILE-01". On **Answer**, blocking the backup server is on hold.
2. On **Evidence**, open "Is it true?". A forum post blames `198.51.100.20`, and that claim is contradicted. The asset register shows the address is the company's own backup server.
3. Back on **Answer**, turn off "Check reports before acting on them". The app now says an outsider broke in, and offers to block the backups. One false report changed the conclusion.
4. Turn the check back on. Open the most urgent incident, then **Evidence**, "What happened", and find "Try to fool it". Add a fake approval to the log: the priority stays at 100. Remove the login logs: confidence drops and the app says what it can no longer tell. On **Answer**, "How did they get in?" is open again.

## Our answer to the main track

**AI can raise the alarm, but never switch it off. When it is unsure, a person checks.**

Open **How AI helps** in the side menu to watch 294 real log samples being sorted, step by step. On those samples, attacks that reached a person rose from 66 of 147 with rules only to 136. Normal cases sent to a person rose from 3 of 147 to 5. We fixed the rule in Git before running that test.

To use it, open **Incidents**, go to "What the rules passed over" and turn on "Let the AI watch this log". From then on the AI reads each new log line that no rule matched, and raises a case by itself. A person still decides what to do about it.

This needs an AI on the server. On a laptop with Claude Code, run `AI_LOCAL=claude-code npm run dev`. On the live site, set one of the keys in `src/lib/agent/providers.ts`; people must then log in to use it. Without an AI, you can copy the prompt and paste the answer.

## Does it work?

On 107 recorded attacks that our team did not make, with tool names hidden, our rules found 43. With an AI model reading the same logs, the total rose to 65. Neither raised a false alarm on 61 normal samples. The AI test ran outside the app. That was our first test, and the second is described above. See [docs/EVIDENCE.md](docs/EVIDENCE.md) for the method and limits of both.

## How it works

- Detection, claim checking and report drafting use written rules, not an AI model. AI findings are optional, and can never lower a priority. The code is in `src/lib`.
- Windows commands and cleared logs are checked against real Sigma rules. Our own rules cover logins, file changes and data transfers.
- If a log line does not say which folder a program ran from, we assume the usual Windows folder.
- Linux logs leave out the year and time zone. We use the latest year that is not in the future, and treat times as UTC.
- The scoring weights and thresholds are our own choices.
- Northgate Logistics and all its data are made up. Addresses come from ranges reserved for documentation.
- Edits to reports stay in your browser, and files are read there too. A web link is opened by our server.

## Pages

- **Log in:** an emailed code, Google once its key is added, or straight into the demo without an account. See [docs/LOGIN.md](docs/LOGIN.md).
- **Overview:** what needs a person, what is on hold, and every incident by priority.
- **How AI helps:** our answer to the main track, with an animation, four designs compared, and the research behind it.
- **Worked example:** one finished case, from the first question to the response.
- **Incidents:** the answer, the evidence and the report for one incident.
- **Reports:** everything we have been told, with a grade for each source.

## Run it

```bash
npm install
npm run dev
npm test
```

## Open-source data we build on

Small copies are kept in `src/data`, so the demo works offline. To refresh them, run `node scripts/update-sources.mjs`.

| Source | What we use | Terms |
|---|---|---|
| [Sigma](https://github.com/SigmaHQ/sigma) | 551 high and critical Windows detection rules, with their authors | [Detection Rule License 1.1](https://github.com/SigmaHQ/Detection-Rule-License) |
| [MITRE ATT&CK](https://attack.mitre.org) | Technique names and recommended fixes | [Terms of use](https://attack.mitre.org/resources/legal-and-branding/terms-of-use/) |
| [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) | Weaknesses known to be used in attacks | Public domain (CC0) |
| [DISARM](https://github.com/DISARMFoundation/DISARMframeworks) | Names of three disinformation methods | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [EPSS](https://www.first.org/epss/) | Chance that a weakness will be attacked in the next 30 days | Free to use, credit FIRST |

© The MITRE Corporation. ATT&CK data is reproduced and distributed with the permission of The MITRE Corporation.

## Open-source code we use

| Project | What it does here | Licence |
|---|---|---|
| [unpdf](https://github.com/unjs/unpdf) | Reads PDF files | MIT |
| [postal-mime](https://github.com/postalsys/postal-mime) | Reads emails | MIT-0 |
| [Papa Parse](https://github.com/mholt/PapaParse) | Reads CSV files | MIT |
| [article-extractor](https://github.com/extractus/article-extractor) | Finds the article in a web page | MIT |
| [request-filtering-agent](https://github.com/azu/request-filtering-agent) | Stops a pasted link from reaching private networks | MIT |
| [chrono](https://github.com/wanasit/chrono) | Understands dates such as "last night at 9" | MIT |
| [compromise](https://github.com/spencermountain/compromise) | Finds people and places | MIT |
| [ioc-extractor](https://github.com/ninoseki/ioc-extractor) | Reads disguised addresses and finds web domains | MIT |
| [log-parser](https://github.com/gmowses/log-parser) | Patterns that recognise common log formats. Adapted in `src/lib/log-formats.ts`. | MIT |
| [kar-citelock](https://github.com/sjgant80-hub/kar-citelock) | Checks that an AI's quote is really in the source. Copied into `src/lib/vendor`. | MIT |

The check that every statement in a report names a source follows the rule used in [ultrasearch](https://github.com/maxgfr/ultrasearch) (MIT).

## What is ours

The incident grouping and ranking, the claim check, the link between a failed claim and a held response, the Sigma rule engine in `src/lib/sigma.ts`, the STIX export and the interface.

## Other third-party work

Next.js, React, Tailwind CSS and React Flow (`@xyflow/react`), all MIT licensed. The STIX export follows the [OASIS STIX 2.1](https://docs.oasis-open.org/cti/stix/v2.1/stix-v2.1.html) standard. Source grades follow the Admiralty system. The way we read denials follows the NegEx method, as used by [negspacy](https://github.com/jenojp/negspacy). The missing-log and fake-approval checks were inspired by [autonomous-soc-agent](https://github.com/whrjsdnr/autonomous-soc-agent) and [AiSOC](https://github.com/beenuar/AiSOC); the code is ours. The list of open questions takes the idea of ranking what is missing from [worldgraph](https://github.com/Forkei/worldgraph). Comparing explanations uses Analysis of Competing Hypotheses, a method by Richards Heuer, and its scoring follows [ach-workbench](https://github.com/danielneustadter/ach-workbench) (MIT).

The sidebar, cards, table and login layout are adapted from [next-shadcn-admin-dashboard](https://github.com/arhamkhnz/next-shadcn-admin-dashboard) by Mohammed Arham Khan, which uses shadcn/ui. Both are MIT licensed. The licence is in `src/components/ui-kit/LICENSE`.
