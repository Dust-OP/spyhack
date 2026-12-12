# Project decisions

Agreed on 12 December 2026. If you want to change one of these, comment on the pull request or open a new one that edits this file.

## The idea

We are building one platform, not three separate projects. The two side tracks are the platform's main abilities. The main track is the problem we solve with it.

The tracks are requirements for the demo, not sections of the website. Visitors see one product, with no track names.

| Track | Challenge | What the demo must be able to do | Where it happens |
|---|---|---|---|
| Side track 1 | Intelligence Evolved | Turn raw information into useful intelligence | Step 2, and the draft report in step 4 |
| Side track 2 | No Time to Lie | Help tell whether information is true | Step 3 |
| Main track | NCSC AI3 | Decide which security incidents matter and which response is safe | The whole flow |

## Decisions

1. **One platform for all three tracks.** The main track uses the side-track abilities.
2. **One flow on one page.** A user picks an incident, then goes through What happened, What reports say, Is it true? and Response. This replaces the three separate pages. Old links go to the home page.

## Example

This already works with our sample data:

1. A forum post says the attack on Northgate Logistics came from `198.51.100.20` and tells people to block it. A blog repeats the post.
2. The platform counts the post and the blog as one source, because the blog only repeats the post.
3. The company's asset register shows that the address is its own off-site backup server, so the claim is marked "Contradicted".
4. In the Response step, blocking that address is put on hold. Without the check, the platform would offer to block the company's backups.

## What is built

- The four-step flow works with our sample data.
- If a person corrects how a report was read, the new result carries through to the Response step and the draft report.
- A person approves or rejects each response. The demo does not change any real system.
- Detection uses 551 open-source Sigma rules as well as our own. Fixes come from MITRE ATT&CK, and known weaknesses from CISA and EPSS.
- A case can be exported as STIX 2.1, the standard format for sharing threat information. We checked the file with the official validator, but have not imported it into another tool.
- Everything uses written rules. There is no AI model.

## Known problem

The app is not reliable on text outside our sample, because it matches names and fixed words and does not understand sentences. We tested two new made-up stories:

- **False bomb rumour:** it found no people or places, and answered "Not enough evidence" to all five claims.
- **Hospital ransomware attack:** it marked "Patient data was stolen" as "Supported", although the hospital's statement said the data was not accessed.

**Proposed fix, not agreed yet:** an AI model reads the reports and quotes the sentence it relies on. Our own rules still decide the verdict.

## Still to settle

- **Whether to add the AI model.** It may cost a little, and report text would go to an outside provider.
- **Full track briefs.** The side track requirements above are the short version confirmed by the team. We do not have the main track brief, the judging criteria or what to submit. If you have them, please add them here.
- **Whether one project can enter all three challenges.** The event site says teams can take on challenges from both event tracks, but not whether one project can enter several.
