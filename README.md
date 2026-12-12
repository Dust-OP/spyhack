# SpyHack 2026

One platform for three challenges. It turns reports into intelligence, checks whether claims are true, and uses both to decide how to respond to a cyber attack.

See [docs/DECISIONS.md](docs/DECISIONS.md) for what we agreed and what is still open.

**Live site:** https://spyhack-teal.vercel.app

| Page | Challenge | What it does |
|---|---|---|
| [/defence](https://spyhack-teal.vercel.app/defence) | Main: NCSC AI3 | Groups security alerts into incidents, ranks them, shows what is unknown and asks a person to approve each response |
| [/verify](https://spyhack-teal.vercel.app/verify) | No Time to Lie | Checks a claim against graded sources and counts repeated reports once |
| [/intel](https://spyhack-teal.vercel.app/intel) | Intelligence Evolved | Finds names, systems and links in reports, then drafts a sourced report |

## Demo

1. On `/intel`, show the six reports and the graph. A forum post blames `198.51.100.20`.
2. On `/verify`, check that claim. The asset register shows the address is the company's own backup server.
3. On `/defence`, open "Large transfer out of FILE-01". Blocking the backup server is on hold.
4. Turn off "Check reports before acting on them". The tool now offers to block the backups.

## How it works

- Detection, claim checking and report drafting use written rules, not an AI model. The code is in `src/lib`.
- The scoring weights and thresholds are our own choices.
- Northgate Logistics and all its data are made up. Addresses come from ranges reserved for documentation.
- Edits to reports stay in your browser.

## Run it

```bash
npm install
npm run dev
npm test
```

## Third-party work

Next.js, React, Tailwind CSS and React Flow (`@xyflow/react`), all MIT licensed. Technique names and IDs come from MITRE ATT&CK. Source grades follow the Admiralty system.
