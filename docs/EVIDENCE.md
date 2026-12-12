# How we tested it

Tested on 12 December 2026. The results are also on the Evidence page of the app.

## Result

We tested on 107 recorded attacks that our team did not make, with the attackers' tool names hidden.

| | Attacks found | False alarms |
|---|---|---|
| Our rules | 43 of 107 (40%) | 0 of 61 |
| AI model alone | 61 of 107 (57%) | 0 of 61 |
| **Rules and AI together** | **65 of 107 (61%)** | **0 of 61** |

The AI found 22 attacks that the rules missed. The rules found 4 that the AI missed. Together they still missed 42.

**The AI test ran outside the app.** The app uses written rules today. The test is our reason for adding AI next.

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
