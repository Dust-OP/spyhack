# Project decisions

Agreed on 12 December 2026. If you want to change one of these, comment on the pull request or open a new one that edits this file.

## The idea

We are building one platform, not three separate projects. The two side tracks are the platform's main abilities. The main track is the problem we solve with it.

| Track | Challenge | Its part in the platform | Page |
|---|---|---|---|
| Side track 1 | Intelligence Evolved | Turns raw reports into names, systems, links and a sourced report | `/intel` |
| Side track 2 | No Time to Lie | Checks whether a claim in those reports is true | `/verify` |
| Main track | NCSC AI3 | Uses both to decide which security incidents matter and which response is safe | `/defence` |

## Decisions

1. **One platform for all three tracks.** The main track entry must use the side-track tools, not sit next to them.
2. **Each side track must still meet its own requirements.** `/intel` and `/verify` keep their own pages so each can be judged separately.

## Example

This already works with our sample data:

1. A forum post says the attack on Northgate Logistics came from `198.51.100.20` and tells people to block it. A blog repeats the post.
2. The platform counts the post and the blog as one source, because the blog only repeats the post.
3. The company's asset register shows that the address is its own off-site backup server, so the claim is marked "Contradicted".
4. On `/defence`, blocking that address is put on hold. Without the check, the platform would offer to block the company's backups.

## What is built

- All three pages work and share one set of reports.
- `/defence` runs the claim check before it suggests blocking an address.
- A person approves or rejects each response. The demo does not change any real system.
- Everything uses written rules. There is no AI model.

## Proposed next step

This is a suggestion and has not been built. Make the incident the centre of the app, so a user can:

1. Open an incident.
2. See the related reports and graph.
3. Check the claims in those reports.
4. Approve, reject or hold the response.

At the moment `/defence` shows the result of a check, but has no link to the reports, graph or claim behind it. The home page also still describes three separate tools.

## Still to settle

- **Official requirements.** The track briefs are not in this repo, so we have not confirmed that we meet them. If you have them, please add them to the pull request.
- **Whether we need an AI model.** This depends on what the main track brief asks for.
