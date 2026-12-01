# KasO Law (`kaso.law`) — Empirical *Pro Se* Law & Economics

Open-access legal scholarship, primary case law & empirical research archive, interactive Law & Economics simulations, and verification-first *pro se* briefing infrastructure.

## Methodological Standard: “No PDF, No Cite”

Every empirical statistic, formal economic theorem, court rule, standing order, and judicial opinion cited anywhere on `kaso.law` links directly to an archived primary PDF inside [`research/`](./research/) or [`econ/papers/`](./econ/papers/).

## Repository Structure

```text
├── _config.yml                # Jekyll site configuration
├── _layouts/default.html      # Unified scholarly masthead, navigation & local BYOK cookie vault
├── assets/
│   ├── css/main.css           # Law-review design system (Source Serif 4, Source Sans 3, IBM Plex Mono)
│   ├── downloads/             # BriefTemplate.txt & downloadable worksheets
│   ├── library/               # Shared structured reasoning prompts (prompt-library.json)
│   └── courses/               # Dynamic seminar packets for /classroom
├── research/                  # Primary Authority & Empirical Scholarship Archive (136 PDFs + catalog)
│   ├── index.html             # Interactive topic/posture/jurisdiction search & browser (/research/)
│   ├── empirical-data/        # Official Fed SHED, DOJ BJS, and AOUSC Judicial Business PDFs
│   ├── catalog.json           # Machine-readable metadata & citation index (135 authorities, 142 PDFs)
│   ├── scholarship/           # Empirical legal studies, Law & Economics & AI benchmarks
│   ├── rules-and-orders/      # FRCP, 2027 10th Cir. Rules, D. Kan. SO 26-01, K.S.A. 60-211, Kan. R. 115A
│   └── cases/
│       ├── pro-se-ai-filings/               # Pro se AI filings, hallucinations & verification duties
│       ├── counsel-ai-sanctions/            # Licensed counsel AI Rule 11 sanctions & fee rulings
│       ├── ai-procedure-privacy-and-liability/ # Protective orders, work product, privacy & AI agents
│       ├── ghostwriting-unbundled-and-upl/  # Limited-scope representation, ghostwriting & UPL
│       └── pro-se-pleading-standards/       # Liberal construction & pleading boundaries
├── econ/                      # Law & Economics Working Papers & Interactive Models
│   ├── index.html             # Overview & entry points (/econ/)
│   ├── surface.html           # Interactive Litigation Decision Surface (/econ/surface.html)
│   ├── play.html              # The Coase Engine — 100 civil dispute scenarios (/econ/play.html)
│   ├── explorer.html          # Full Decision-Tree & Sensitivity Explorer (/econ/explorer.html)
│   ├── surface-model.mjs      # Pure mathematical model (tested via surface-model.test.mjs)
│   └── papers/                # Anchor working papers (beyond-access-to-justice.pdf, the-equations.pdf)
├── index.md                   # Academic portal & empirical pro se overview (/)
├── about.md                   # Thesis, Empirical Agenda & Institutional Critique (/about)
├── tech-stack.md              # Open Legal Architecture, Discovery Hygiene & Verification (/tech-stack)
├── brief.md                   # Source-Grounded FIRAC Lab (/brief)
├── prompts.md                 # Structured Legal Reasoning Protocols (/prompts)
├── classroom.md               # Open Legal Curriculum & Seminar Modules (/classroom)
├── account.md                 # Client-Side API Key Vault (/account)
└── privacy.md                 # Privacy Policy, Local Data Governance & A2P SMS Terms (/privacy)
```

## Running Model Tests

```bash
node --test econ/surface-model.test.mjs
```
