# ClauseLens

**Spot hidden traps in contracts before you sign.**

ClauseLens is a private contract reviewer for renters, interns, and freelancers. It shows where risky wording appears, explains why it matters, and suggests language you can take into a negotiation. There is no account, API key, or document upload to a server.

**Built for [HackOdisha 6.0](https://hackodisha-6.devfolio.co/)** · 36-hour open-theme hackathon by Webwiz, NIT Rourkela

**[Live demo · GitHub Pages](https://zq051031.github.io/hackodisha-2026/)** · **[Demo video script](DEMO_SCRIPT.md)** · **[Local setup](#local-setup--commands)**

The live link is the configured Pages destination. If it returns 404, use the local setup below; the repository must have GitHub Actions selected as its Pages source and a successful deployment.

## Problem Statement

Ordinary agreements hide consequential obligations in dense text: a lease renews unless you give 60 days’ notice, an internship claims work you make on your own time, or a client has 90 days to pay an invoice. People often spot these traps only after signing. Searching for keywords misses the context, and uploading an unsigned contract to an online service can expose confidential terms.

ClauseLens makes a first pass practical: **see the exact words, understand the consequence, and decide what to ask for** without sharing the agreement.

## Solution & Features

| Feature | What you can do |
| --- | --- |
| **Review a document** | Paste text or drop a PDF, DOCX, TXT, or Markdown file. Start with any of three sample agreements if you don't have a document handy. |
| **Find and verify risks** | Inspect 18 rule families covering IP, work restrictions, renewal and exit, payments, liability, disputes, privacy, and work conditions. Filter by severity or category. Click a highlighted passage to open its finding, or click a finding title to jump back to the passage. |
| **See the key terms** | View a 0–100 risk score, A–F grade, severity counts, and category breakdown. Scan extracted currencies, durations, percentages, governing law, and jurisdiction separately. |
| **Negotiate with context** | Read the explanation, copy a suggested redline, and check findings to build an editable negotiation email. Nothing is sent automatically. |
| **Compare revisions** | Paste or import both versions and see an actual line diff alongside the score change and resolved, introduced, and persisting findings. The lease example shows how a revised draft can fix several problems while adding a new arbitration term. |
| **Keep or remove a review** | Reopen or delete reports saved in this browser. Export the active report as Markdown or JSON. Light and dark themes are available. |

### Try it in one minute

1. Under **Analyze**, open **Software Engineering Internship Offer Letter**.
2. Select **Broad IP assignment** to see the exact wording that caught the rule. Check it and **Unpaid overtime or mandatory extra hours**, then open **Negotiation Email**.
3. Switch to **Compare Versions** and click **Load Sample Comparison (Lease v1 → v2)**. Compare the resolved deposit and renewal terms with the newly introduced arbitration requirement.

## Screenshots

| Start a review | Read the evidence |
| --- | --- |
| ![ClauseLens landing page with local file upload, paste form, and three sample agreements](docs/screenshots/01-home.png) | ![Internship offer review with risk score, key terms, and clickable highlighted findings](docs/screenshots/02-analysis.png) |

| Draft a negotiation email | Compare two versions |
| --- | --- |
| ![Editable negotiation email generated from selected internship findings](docs/screenshots/03-negotiation.png) | ![Lease comparison with risk-score delta, finding changes, and red and green line edits](docs/screenshots/04-compare.png) |

## Architecture & Tech Stack

```text
Paste / sample / file
        │
        ▼
Extract text locally → Segment clauses → Match rules and extract key terms
                                             │
                                             ▼
                  Highlighted evidence ← Analysis report → Email / exports / history

Original + revised text → Analyze each → Compare findings + compute line-level LCS
```

- **Interface:** React, TypeScript, Tailwind CSS v4 and custom CSS, with Lucide icons. Vite builds a static site for GitHub Pages.
- **File extraction:** PDF.js reads selectable PDF text in a locally bundled worker. JSZip opens DOCX files and the browser parses `word/document.xml`. TXT and Markdown are read directly.
- **Risk rules:** The engine segments the text, reports exact start/end character offsets for each match, and produces deterministic severity and category counts. The heuristic score weights findings by severity and discounts repeated matches from the same rule. It is an indicator, not a probability.
- **Version comparison:** A line-level longest common subsequence (LCS) identifies additions, deletions, and unchanged lines. The engine compares findings separately so a change in wording is not automatically a change in risk.
- **Testing and hosting:** Vitest and Testing Library exercise all rule families, offsets, comparison, file parsing, exports, and UI flows. The Pages workflow runs typecheck, tests, and a production build before publishing.

## Local Setup & Commands

Use Node.js **22.24.0** (the version used by the deployment workflow) and npm.

```bash
git clone https://github.com/ZQ051031/hackodisha-2026.git
cd hackodisha-2026
npm install
npm run dev
```

Open the local URL printed by Vite.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the local development server. |
| `npm run typecheck` | Check TypeScript types without emitting files. |
| `npm test` | Run the engine and interface tests. |
| `npm run build` | Generate the static app in `dist/`. |
| `npm run preview` | Serve the built app for a local production preview. |

For GitHub Pages, select **Settings → Pages → Build and deployment → Source → GitHub Actions**, then push to `main` or run **Deploy to GitHub Pages** from the Actions tab.

## Privacy Guarantee

Document text, finding generation, comparisons, and email drafting run in the browser. The hosted site serves the app and its assets; it **does not receive your documents**. There is no backend, analytics integration, or external AI API. Reports are saved to this browser’s local storage for convenience; that storage is not encrypted by ClauseLens. Delete reviews in **History** or clear site data when using a shared device. Downloads and copied text leave the app only when you request them.

## Legal Disclaimer

ClauseLens is a reading aid, not legal advice. It flags patterns in the text provided; it can miss risky wording or flag a clause that is reasonable in context. It does not determine enforceability, account for every jurisdiction, or tell you whether to sign. A high grade is not proof that a contract is safe. Review the full document and seek qualified advice for significant decisions. Image-only PDFs require OCR before analysis; password-protected PDFs must be opened and their text supplied separately. The included agreements are fictional examples, not legal templates.
