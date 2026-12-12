# Pitch notes

Agreed on 12 December 2026. Judging is about 3 minutes per team, from 18:00.

## The 3 minutes

The main point: **AI can raise the alarm, but never switch it off. When it is unsure, a person checks.**

This script follows the three-tab incident page from pull request 25.

| Time | Do | Say |
|---|---|---|
| 0:00 | Overview | "Security teams get too many alerts and not enough facts. The NCSC asks how AI can help. It also warns that bad AI support can give people false confidence." |
| 0:20 | Incidents, "Large transfer out of FILE-01" | "Northgate Logistics is under attack. A forum post blames this address and says to block it. A blog says the same. Our app puts that block on hold." |
| 0:40 | Turn off "Check reports before acting on them" | "Watch what happens if we do not check the reports. The app now says an outsider breaking in fits best, and it offers the block. But that address is our own backup server. One fake post would cut off our backups during an attack." |
| 1:00 | Turn it back on. Evidence tab, "Is it true?" | "With the check on, the blog counts as a copy of the post. The company's own records show who owns the address." |
| 1:15 | Scroll to "Add AI findings", press "Paste an answer" and paste | "We can ask any AI model for help, but it must quote its evidence. We changed one word in this answer. The app rejects that finding, because the quote is not in the report. A person decides on the rest." |
| 1:40 | "Mass file change on FILE-01", Evidence tab, "Add a fake approval to the log" | "Attackers also lie in the logs. This note says the attack was approved maintenance. The priority stays at 100." |
| 1:55 | "How AI helps", step 1, then press Next | "Does it work? Here are 294 real log samples. Half hide an attack. Our rules send 69 to a person. The AI adds 51, and it must quote its proof." |
| 2:10 | Next, to step 4 | "This is our main idea. When the AI says 'I cannot tell', we do not ignore it. A person checks." |
| 2:20 | Next, twice, to step 6 | "Now the truth. With rules only, 66 of 147 attacks reached a person. With our design, 136 did, and only 5 normal cases. The AI called 11 attacks harmless, but nothing was closed, so they can still be found." |
| 2:45 | Incidents, with the AI watch already on. Press "Add a real attack our rules miss" | "And it runs by itself. This is a real attack that our rules miss. Nobody asks the AI: it reads the line, shows its proof and calls a person. Thank you." |

**If you run late,** skip the 1:40 row. **If pasting fails,** skip the 1:15 row and carry on.

### Before you go on stage

0. Run the demo on the laptop with `AI_LOCAL=claude-code npm run dev`, because the live site has no AI key. Turn on "Let the AI watch this log" and wait for "Watching". The new case took 4 to 5 seconds in our tests.
1. Use a private browser window. Reports that someone added earlier stay in a normal window, even after a reload, and can change the answers.
2. Open "Large transfer out of FILE-01", Evidence tab, "Is it true?". Press "Copy the prompt" and give it to the AI. This took about 10 to 15 seconds in our tests.
3. In the answer, change one word in a quote from a **report**. A changed log quote is only removed, so the finding is not rejected.
4. Copy the changed answer so it is ready to paste, then reload the app.
5. Tell the judges that you changed the word. The AI did not make it up.

## Questions judges may ask

| Question | Answer |
|---|---|
| Did you choose the rule to fit the data? | "We found it in our first test, so it could have been luck. We saved the rule in Git first, then tested it once on 294 new cases." |
| What about false alarms in a real company? | "Half of our test cases are attacks. In real life attacks are rare, so most cases a person checks would be normal. We would measure that next, with real logs." |
| Do you still need the rules? | "In the second test, the AI flagged or doubted every attack the rules found. We keep the rules because they give the same answer every time, and work if the AI is down." |
| Where is the AI? | "The app's own detection uses rules. We tested AI first, to see if it was worth adding. It found 22 attacks that our rules missed." |
| Did you pick easy examples? | "No. We used every Windows computer recording in the set that shows which programs started. We also hid the tool names, which lowered our own score from 78 to 65." |
| Why not use only the AI? | "It missed 4 attacks that the rules found, and it called 20 attacks harmless. Rules also give the same answer every time." |
| Can an attacker trick the AI? | "We added a fake approval note to every log. The results changed about as much as when we asked the same question twice. That is one trick, so we do not claim it is safe from all of them." |
| What did you miss in the first test? | "42 of 107. Many left little trace in the list of started programs, so we would add more kinds of log next." |
| Would it work in a real company? | "We do not know yet. These are lab recordings. The next test is with real analysts." |

The full method and limits are in [EVIDENCE.md](EVIDENCE.md).

## How we use AI

The platform works with the AI model the user chooses. In the live demo, Claude Code does that job from the presenter's laptop. Later, each organisation would plug in its own API key.

The AI only suggests. Our rules check its evidence, and a person makes the final decision.

## What to say

> "Our platform works with the AI model you choose. In the demo, Claude Code does that job: it reads the reports and suggests links, and it must quote its evidence. Our platform checks that each quote is real, and a person makes the final decision.
>
> Next, organisations will be able to plug in their own API key, held in a trusted key storage service and not by us."

**Do not say this until the "Add AI findings" box is on the live site.** It is merged in pull request 21.

## Live demo of the AI part

| Step | What happens | Ready? |
|---|---|---|
| 1 | Press "Copy the prompt" on "Is it true?" | Yes |
| 2 | Claude Code reads it and suggests links, each with a quote | Tried with Claude Sonnet 5.5 on two incidents. Every quote was real. |
| 3 | Paste its answer into the "Add AI findings" box | Yes |
| 4 | The app rejects a finding if its quote is not in the report | Yes |
| 5 | A person approves or turns down what is left | Yes |

Step 4 is the one to slow down on. It shows that we do not blindly trust the AI.

Use only our made-up case. Record a backup video in case the Wi-Fi fails.

## What we must not claim

- **That the live site asks the AI by itself.** It does on the laptop. The live site needs an AI key first.
- **That the app catches 93% of attacks in real life.** It is 136 of 147 lab recordings.
- **That the app found 65 attacks.** The app's rules found 43. The total of 65 includes the AI test, which ran outside the app.
- **That the quote check caught the AI making things up.** Every quote in our test was real.
- **That users can plug in their own key today.** It is planned, not built. Say "next".
- **That the key storage is "certified",** unless we can name the service and its certificate. AWS Secrets Manager and HashiCorp Vault are two to check.
- **That storing the key safely keeps the reports private.** The report text still goes to the AI company.

If a judge asks about privacy:

> "Each organisation chooses a provider it trusts. For very sensitive work, we would want to support a model running on their own computers."

## To do before 18:00

- [x] Build the "Add AI findings" box, with the quote check and approve buttons
- [ ] Merge pull request 20, and update the live site
- [ ] Practise the Claude Code step with the sample case
- [ ] Practise the 3 minutes twice with a timer
- [ ] Record the backup video
- [ ] Ask the organisers if one link can be used for all three challenges
