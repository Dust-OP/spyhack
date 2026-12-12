# Pitch notes

Agreed on 12 December 2026. Judging is about 3 minutes per team, from 18:00.

## How we use AI

The platform works with the AI model the user chooses. In the live demo, Claude Code does that job from the presenter's laptop. Later, each organisation would plug in its own API key.

The AI only suggests. Our rules check its evidence, and a person makes the final decision.

## What to say

> "Our platform works with the AI model you choose. In the demo, Claude Code does that job: it reads the reports and suggests links, and it must quote its evidence. Our platform checks that each quote is real, and a person makes the final decision.
>
> Next, organisations will be able to plug in their own API key, held in a trusted key storage service and not by us."

**Do not say this until the "Add AI findings" box below is built.** Until then, the platform cannot check the AI's quotes.

## Live demo of the AI part

| Step | What happens | Ready? |
|---|---|---|
| 1 | Download the case from our app | Yes |
| 2 | Claude Code reads it and suggests links, each with a quote | Not tried yet |
| 3 | Load its findings into the app with an "Add AI findings" box | Not built |
| 4 | The app rejects any quote that is not in the reports | Not built |
| 5 | A person approves or rejects what is left | Not built |

Step 4 is the one to slow down on. It shows that we do not blindly trust the AI.

Use only our made-up case. Record a backup video in case the Wi-Fi fails.

## What we must not claim

- **That users can plug in their own key today.** It is planned, not built. Say "next".
- **That the key storage is "certified",** unless we can name the service and its certificate. AWS Secrets Manager and HashiCorp Vault are two to check.
- **That storing the key safely keeps the reports private.** The report text still goes to the AI company.

If a judge asks about privacy:

> "Each organisation chooses a provider it trusts. For very sensitive work, we would want to support a model running on their own computers."

## To do before 18:00

- [ ] Build the "Add AI findings" box, with the quote check and approve buttons
- [ ] Practise the Claude Code step with the sample case
- [ ] Record the backup video
- [ ] Ask the organisers if one link can be used for all three challenges
