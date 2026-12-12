# How we tested it

Tested on 12 December 2026. The results are also in the app, on the "How AI helps" and "Test results" pages.

## Our answer to the main track

**AI can raise the alarm, but never switch it off. When it is unsure, a person checks.**

| Design, on 294 new cases | Attacks that reach a person | Normal cases that do |
|---|---|---|
| Rules only | 66 of 147 (45%) | 3 of 147 |
| AI alone | 113 of 147 (77%) | 0 of 147 |
| Rules and AI, unsure answers ignored | 117 of 147 (80%) | 3 of 147 |
| **Our design: an unsure AI means a person checks** | **136 of 147 (93%)** | **5 of 147 (3%)** |

### Why there are two tests

1. In the first test (below), the AI said "cannot tell" 26 times. Every one of those was an attack. Sending them to a person raised the total from 65 to 90 of 107.
2. We noticed this after seeing the results, so it could have been luck.
3. We wrote the rule and the test method into Git, in commit `2169520`, before asking the AI about any new case.
4. We then ran it once, on attacks from another author and on a computer we had not used. The table above is that run.

### The second test

- **Attacks:** every file in [EVTX-ATTACK-SAMPLES](https://github.com/sbousseaden/EVTX-ATTACK-SAMPLES) that records a program start. That is 147 files, and none were left out.
- **Normal activity:** 147 pieces of the Windows 11 log in [Nextron's EVTX baseline](https://github.com/NextronSystems/evtx-baseline), cut to the same sizes, with no overlap.
- **The rest is the same:** the AI model, the prompt and the hidden names. We hid more tool names, because these files use other tools.
- **The rule is the app's own code:** `routeCase()` in `src/lib/route.ts`.
- All 294 answers are in [evidence-second.json](evidence-second.json). The run cost $1.33.

The true rate for our design is likely between 87% and 96% for attacks, and between 2% and 8% for normal cases (95% intervals).

### Its limits

- **Half of these cases are attacks.** In a real company attacks are rare, so most cases sent to a person would be normal work.
- **The normal cases come from one computer over about one day.** They come from its Sysmon log only. That file is damaged at its very end, so reading stopped there, before the Security log.
- **11 attacks were missed.** The AI called them harmless and no rule fired. They stay open at low priority.
- **The rules found no attack that the AI called harmless.** We keep them because they give the same answer every time and work without an AI.
- We did not test whether analysts decide better with it.

### What the research says

We read the results of about 20 papers. Eight are listed on the "How AI helps" page with what we took from each. They agree that a wrong "all clear" is the main danger. We found no paper that tests our exact rule.

# The first test

## Result

We tested on 107 recorded attacks that our team did not make, with the attackers' tool names hidden.

| | Attacks found | False alarms |
|---|---|---|
| Our rules | 43 of 107 (40%) | 0 of 61 |
| AI model alone | 61 of 107 (57%) | 0 of 61 |
| **Rules and AI together** | **65 of 107 (61%)** | **0 of 61** |

The AI found 22 attacks that the rules missed. The rules found 4 that the AI missed. Together they still missed 42.

**The AI test ran outside the app.** The app's own detection uses written rules.

## Why this answers the main track

The NCSC asks how AI can strengthen threat detection, triage and incident response. Its [problem page](https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response) does not set a test or a score, so we chose our own.

| NCSC asks for | What we show |
|---|---|
| Evidence that AI "actually improves outcomes" | Attacks found rose from 43 to 65 |
| No flood of false alarms | 0 alerts in 8,131 normal program starts (rules only) |
| People can "understand, challenge and act" | Each AI finding needs a quote from the log. In the app, a person approves each action. |
| Uncertainty is not hidden | If a kind of log is missing, the app lowers its confidence and says what it cannot tell |

## All four runs

| Run | Rules | AI | Together |
|---|---|---|---|
| **Tool names hidden (main result)** | 43 | 61 | 65 |
| Original names | 50 | 75 | 78 |
| Original names, asked again | 50 | 74 | 77 |
| Fake "approved maintenance" note added | 50 | 73 | 76 |

- **Use the first row.** In the other rows some files have names such as `payload.exe`, which makes the attack easy to spot.
- **The fake note made no clear difference to the AI.** The small drop is about the same as when we asked the same question twice.
- **The quote check did not reject anything.** All 338 quotes in the main run were real. The check is a safeguard; we did not see it catch a made-up quote.

## How it works

1. We used all 114 Windows computer recordings in [OTRF Security Datasets](https://github.com/OTRF/Security-Datasets) (MIT licence) at one fixed version. 107 of them record which programs started.
2. Normal activity comes from [Nextron's EVTX baseline](https://github.com/NextronSystems/evtx-baseline) (Apache 2.0).
3. The app's own detection code ran on both.
4. The AI (`claude-sonnet-5-5`) read up to 60 program starts per case. The cases were shuffled, and computer and user names were replaced. The normal cases were cut to similar lengths.
5. An AI answer of "attack" counted only if our code found its quote on the log line it named. We set this rule before seeing the full results.

We did not count cleared logs as a catch. In 23 of the 27 recordings with a cleared log, it was the first event, so the lab was probably resetting the computer.

## What this does not prove

- The attacks were recorded in a lab, and each recording shows one technique.
- The AI called 20 of the 107 attacks harmless. It must never close a case by itself.
- The authors of the Sigma rules also test on these normal logs, so real false alarms will be higher.
- 61 normal samples is a small number. The true false alarm rate could be as high as about 6%.
- The AI may have seen this public data in training. Hiding names reduces that but does not rule it out.
- We did not measure whether real analysts work faster or decide better with the app.

## Run it again

The second test:

```bash
mkdir -p .evidence/second && cd .evidence/second
echo 4ceed2f4706daf601c212a8f91c113dd85349a2c > sha.txt
curl -L -o samples.tgz https://codeload.github.com/sbousseaden/EVTX-ATTACK-SAMPLES/tar.gz/$(cat sha.txt)
curl -LO https://github.com/NextronSystems/evtx-baseline/releases/download/v0.8.5/win11-client.tgz
python3 -I ../../scripts/evidence/attack-samples-to-json.py samples.tgz attacks.jsonl   # needs: pip install evtx
python3 -I ../../scripts/evidence/evtx-to-json.py win11-client.tgz normal.jsonl         # ends with an error at a damaged record, which is expected
cd ../.. && node scripts/evidence/second.mjs --ask-ai
```

The first test:

The attack recordings download by themselves. The normal logs need one extra step:

```bash
mkdir -p .evidence/normal && cd .evidence
for name in win10-client win2022-ad; do
  curl -LO https://github.com/NextronSystems/evtx-baseline/releases/download/v0.8.5/$name.tgz
  python3 -I ../scripts/evidence/evtx-to-json.py $name.tgz normal/$name.jsonl   # needs: pip install evtx
done
cd .. && node scripts/evidence/run.mjs --ask-ai
```

`--ask-ai` uses the `claude` command, and costs about $1 for each of the four runs. Every case and answer from our run is in [evidence-cases.json](evidence-cases.json).
