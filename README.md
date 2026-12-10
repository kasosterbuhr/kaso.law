# `kaso.law` — Academic Research Prototype & Law-and-Economics Simulation Sandbox

> **ACADEMIC RESEARCH PROTOTYPE — NOT A LAW FIRM OR LEGAL SERVICE.** `kaso.law` is a student law-and-economics research sandbox developed at Washburn University School of Law by Kas Osterbuhr (J.D. Candidate, not admitted to practice law). Nothing on this site is legal advice, document preparation, or a substitute for a licensed attorney.

`kaso.law` is the interactive research companion and primary-source PDF archive accompanying the Fall 2026 Washburn University School of Law seminar paper:

- **Kas Osterbuhr**, *"Beyond Access to Justice: Artificial Intelligence and the Evolving Economics of Pro Se Litigation"* (Fall 2026) — [`econ/papers/beyond-access-to-justice.pdf`](./econ/papers/beyond-access-to-justice.pdf)
- **Mathematical Supplement:** [`econ/papers/the-equations.pdf`](./econ/papers/the-equations.pdf)

---

## Core Research & Compliance Principles

1. **Information & Economic Simulation Only (Zero Fact-to-Law Application):**
   - All interactive models in [`econ/`](./econ/) operate **100% client-side in browser memory** on locked fictional scenarios and normalized economic parameters (`SIMULATION / FICTIONAL DATA ONLY`).
   - Zero routes solicit real-world personal dispute facts, select statutes or legal claims for visitors, or generate court pleadings.
2. **“No PDF, No Cite” Primary-Source Standard:**
   - Every empirical dataset, formal law-and-economics paper, procedural rule, standing order, and judicial opinion cited on `kaso.law` links directly to an archived PDF in [`research/`](./research/) or [`econ/papers/`](./econ/papers/).
3. **Published-Opinion Study Utilities:**
   - [`brief.md`](./brief.md) (`/brief`), [`prompts.md`](./prompts.md) (`/prompts`), [`classroom.md`](./classroom.md) (`/classroom`), and [`server/`](./server/) provide agnostic law-school FIRAC case-briefing and syllabus packet utilities strictly scoped to **published judicial opinions** and classroom hypotheticals.
4. **Strictly Lowercase Brand:**
   - The project domain and identifier is always written in all lowercase as `kaso.law` (see [`AGENTS.md`](./AGENTS.md)).

---

## Repository Structure

```text
├── AGENTS.md                  # Mandatory non-UPL, privacy & lowercase kaso.law guardrails
├── _config.yml                # Jekyll configuration & optional /brief provider defaults
├── _layouts/default.html      # Sticky Academic Prototype Banner, lowercase kaso.law header & footer
├── assets/
│   ├── css/main.css           # Euromode Swiss-editorial + obsidian instrument design system
│   ├── data/cases-120.json    # Canonical 120-case empirical legal pyramid (#001 non-starters → #120 SCOTUS)
│   ├── js/case-corpus.mjs     # ES module & window.KASO_CASES loader for the 120-case corpus
│   ├── js/compliance-ui.js    # Shared dismissible banner + one-time sandbox acknowledgment controller
│   ├── downloads/             # Law-school FIRAC BriefTemplate.txt
│   ├── library/               # Agnostic case-briefing & classroom study prompts (prompt-library.json)
│   └── courses/               # Seminar reading packets for /classroom
├── econ/                      # Law-and-Economics Working Papers & Stateless Simulation Sandbox
│   ├── index.html             # Research overview & model hub (/econ/)
│   ├── surface.html           # 3D Volumetric Hypercube, Capability Surface & Settlement Simulator (/econ/surface.html)
│   ├── volume-3d.mjs          # Hardware-accelerated WebGL2 sampler3D raymarcher + 2D tomographic slicer
│   ├── surface-model.mjs      # Heuristic + 400-trial Monte Carlo volumetric math & formal equations
│   ├── surface-model.test.mjs # Node unit test suite for formal & volumetric equations
│   ├── play.html              # Coase Bargaining Sandbox — 120-case empirical pyramid (/econ/play.html)
│   ├── explorer.html          # Subgame Bargaining & Social-Welfare Tree (/econ/explorer.html)
│   ├── coase-bridge.js        # Stateless URL-query handoff across surface.html, play.html & explorer.html
│   └── papers/                # Anchor working papers (beyond-access-to-justice.pdf, the-equations.pdf)
├── research/                  # Primary Authority & Empirical Scholarship Archive (150 PDFs)
│   ├── index.html             # Filterable catalog of judicial opinions, rules & datasets (/research/)
│   ├── catalog.json           # Machine-readable citation & PDF index
│   ├── empirical-data/        # Federal Reserve SHED, DOJ BJS & AOUSC Judicial Business tables
│   ├── scholarship/           # Law & Economics classics and empirical AI-in-courts studies
│   ├── rules-and-orders/      # FRCP 11, K.S.A. § 60-211, D. Kan. SO 26-01, 10th Cir. R. 46.5, Kan. R. 115A
│   └── cases/                 # Categorized judicial opinions on Rule 11, AI citations, UPL & pleading standards
├── server/                    # Optional Node backend for published-opinion FIRAC briefing & classroom audio
├── index.md                   # Research prototype overview, institutional case studies & public resource links (/)
├── about.md                   # Seminar paper abstract, formal thesis & author background (/about)
├── why.md                     # Institutional economics of self-represented litigation (/why)
├── tech-stack.md              # Verification architecture & discovery/confidentiality case studies (/tech-stack)
├── brief.md                   # Published Judicial Opinion FIRAC Study Lab (/brief)
├── prompts.md                 # Law-school case briefing & exam hypothetical study prompts (/prompts)
├── classroom.md               # Law-school seminar syllabus & reading packet browser (/classroom)
├── account.md                 # Optional local browser API-key settings for /brief (/account)
└── privacy.md                 # Zero Case-Fact Collection & Sandbox Privacy Notice (/privacy)
```

---

## Verification, Index Rebuild & Testing

Rebuild the global search database whenever PDFs, site pages, or corpus scenarios are added or edited:

```bash
node scripts/build-search-index.mjs
```

Run the formal & volumetric model unit tests with Node.js (v18+):

```bash
node --test econ/surface-model.test.mjs
```

See [`AGENTS.md`](./AGENTS.md) before modifying copy, interactive controls, or server endpoints.
