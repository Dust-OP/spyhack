# SpyHack 2026

One platform for three challenges. It turns reports into intelligence, checks whether claims are true, and uses both to decide how to respond to a cyber attack.

See [docs/DECISIONS.md](docs/DECISIONS.md) for what we agreed and what is still open.

**Live site:** https://spyhack-teal.vercel.app

## What it does

Pick a security incident and work through four steps:

1. **What happened:** alerts grouped into one incident, with its priority and what is still unknown.
2. **What reports say:** the names, systems and links found in reports about it.
3. **Is it true?** Claims checked against graded sources. Repeated reports count once.
4. **Response:** a person approves or rejects each option. A draft report with sources is ready to download.

## Demo

1. Open "Large transfer out of FILE-01". On step 2, a forum post blames `198.51.100.20`.
2. On step 3, that claim is contradicted. The asset register shows the address is the company's own backup server.
3. On step 4, blocking the backup server is on hold.
4. Turn off "Check reports before acting on them". The app now offers to block the backups.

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
