# Pitch notes

Agreed on 12 December 2026. Judging is about 3 minutes per team, from 18:00.

## The 3 minutes

The main point: **AI finds more attacks, our checks stop it causing harm, and a person decides.**

| Time | Show | Say |
|---|---|---|
| 0:00 | Overview page | "A security team gets too many alerts and not enough facts. The NCSC asks how AI can help. It also warns that bad AI support can give people false confidence. A quick wrong decision can do as much damage as the attacker." |
| 0:25 | "Large transfer out of FILE-01", then "What reports say" | "Northgate Logistics is under attack. A forum post says this address is the attacker and tells us to block it. A blog says the same." |
| 0:45 | "Is it true?" | "Our platform sees that the blog only repeats the post, so that is one weak source. The company's own records show that the address is its backup server." |
| 1:05 | "Response". Turn off "Check reports before acting on them", then turn it back on. | "Without the check, we would be offered a button that cuts off our own backups in the middle of an attack. With the check, that action is on hold." |
| 1:30 | The most urgent incident, "What happened", "Try to fool it" | "Attackers also lie in the logs. We add a fake approval, and the priority stays the same. We remove the login logs, and the app says what it can no longer tell." |
| 1:55 | Evidence page | "Does it work on attacks we did not write? We tested 107 recorded ones and hid the attackers' tool names. Our rules found 43. With an AI model reading the same logs, that rose to 65. There were no false alarms on 61 normal samples." |
| 2:25 | "What this does not prove" | "The AI also called 20 real attacks harmless. So it can raise an alarm, but it can never close a case. It must quote the log, our code checks the quote, and a person decides." |
| 2:45 | Stay on this page | "The AI test ran outside the app. Building it in is our next step. Thank you." |

### With the "Add AI findings" box

Use this version only if pull request 21 is merged and on the live site. Keep 0:00 to 1:30 the same, then:

| Time | Show | Say |
|---|---|---|
| 1:30 | Still on "Large transfer out of FILE-01". Go back to "Is it true?" and paste the AI's answer, with one word already changed in a report quote. | "We can ask any AI model for help. It must quote its evidence. We changed one word in this answer, and the app rejects that finding because the quote is not in the report. A person decides on the rest." |
| 2:00 | The most urgent incident, "What happened", "Try to fool it" | "Attackers also lie in the logs. We add a fake approval, and the priority stays the same." |
| 2:10 | Evidence page | "We tested this idea on 107 recorded attacks and hid the attackers' tool names. Our rules found 43. With an AI model reading the same logs, that rose to 65. There were no false alarms on 61 normal samples." |
| 2:35 | "What this does not prove" | "The AI also called 20 real attacks harmless. So in our app, an AI answer can never lower a priority or close a case." |
| 2:50 | Stay on this page | "Today a person copies the AI's answer in. Next, the app will ask the AI itself. Thank you." |

**Before you go on stage**
1. On "Is it true?", press "Copy the prompt" and give it to the AI. It took about 10 seconds in our test.
2. In the answer, change one word in a quote from a **report**. A changed log quote is only removed, so the finding is not rejected.
3. Keep the changed answer ready to paste. Tell the judges that you changed the word. The AI did not make it up.

## Questions judges may ask

| Question | Answer |
|---|---|
| Where is the AI? | "The app's own detection uses rules. We tested AI first, to see if it was worth adding. It found 22 attacks that our rules missed." |
| Did you pick easy examples? | "No. We used every Windows computer recording in the set that shows which programs started. We also hid the tool names, which lowered our own score from 78 to 65." |
| Why not use only the AI? | "It missed 4 attacks that the rules found, and it called 20 attacks harmless. Rules also give the same answer every time." |
| Can an attacker trick the AI? | "We added a fake approval note to every log. The results changed about as much as when we asked the same question twice. That is one trick, so we do not claim it is safe from all of them." |
| What did you miss? | "42 of 107. Many left little trace in the list of started programs, so we would add more kinds of log next." |
| Would it work in a real company? | "We do not know yet. These are lab recordings. The next test is with real analysts." |

The full method and limits are in [EVIDENCE.md](EVIDENCE.md).

## How we use AI

The platform works with the AI model the user chooses. In the live demo, Claude Code does that job from the presenter's laptop. Later, each organisation would plug in its own API key.

The AI only suggests. Our rules check its evidence, and a person makes the final decision.

## What to say

> "Our platform works with the AI model you choose. In the demo, Claude Code does that job: it reads the reports and suggests links, and it must quote its evidence. Our platform checks that each quote is real, and a person makes the final decision.
>
> Next, organisations will be able to plug in their own API key, held in a trusted key storage service and not by us."

**Do not say this until the "Add AI findings" box is on the live site.** It is built in pull request 21.

## Live demo of the AI part

| Step | What happens | Ready? |
|---|---|---|
| 1 | Press "Copy the prompt" on "Is it true?" | Built in pull request 21 |
| 2 | Claude Code reads it and suggests links, each with a quote | Tried with Claude Sonnet 5.5 on two incidents. Every quote was real. |
| 3 | Paste its answer into the "Add AI findings" box | Built in pull request 21 |
| 4 | The app rejects a finding if its quote is not in the report | Built in pull request 21 |
| 5 | A person approves or turns down what is left | Built in pull request 21 |

Step 4 is the one to slow down on. It shows that we do not blindly trust the AI.

Use only our made-up case. Record a backup video in case the Wi-Fi fails.

## What we must not claim

- **That the app asks the AI by itself.** A person copies the prompt out and pastes the answer in.
- **That the app found 65 attacks.** The app's rules found 43. The total of 65 includes the AI test, which ran outside the app.
- **That the quote check caught the AI making things up.** Every quote in our test was real.
- **That users can plug in their own key today.** It is planned, not built. Say "next".
- **That the key storage is "certified",** unless we can name the service and its certificate. AWS Secrets Manager and HashiCorp Vault are two to check.
- **That storing the key safely keeps the reports private.** The report text still goes to the AI company.

If a judge asks about privacy:

> "Each organisation chooses a provider it trusts. For very sensitive work, we would want to support a model running on their own computers."

## To do before 18:00

- [x] Build the "Add AI findings" box, with the quote check and approve buttons
- [ ] Merge pull requests 20 and 21, and update the live site
- [ ] Practise the Claude Code step with the sample case
- [ ] Practise the 3 minutes twice with a timer
- [ ] Record the backup video
- [ ] Ask the organisers if one link can be used for all three challenges
