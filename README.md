# kaso.law · AI *pro se*

**Open Legal Engineering, Litigation Decision Surfaces, and Hybrid Intelligence for Self-Represented Litigants**

Domain: **`kaso.law`** · Law & Economics Lab: **[`econ/`](econ/)** · FIRAC Builder: **[`brief.md`](brief.md)** · Classroom: **[`classroom.md`](classroom.md)**

---

## Overview

**kaso.law** is the public research, tooling, and workflow platform of the **AI *pro se*** initiative. It combines applied **Law & Economics research**, **interactive litigation decision surfaces**, and **local-first legal reasoning tools** designed to make the structure of legal analysis legible before and during high-stakes disputes.

Conventional "access to justice" initiatives frequently treat self-represented litigants as passive recipients of static forms or simplified brochures. **AI *pro se*** starts from a stronger structural premise: artificial intelligence is neither a drop-in replacement for licensed counsel nor a simple speed multiplier on legal text. Properly engineered, it operates as a **litigation decision surface**—reshaping information costs, procedural legibility, expected-value assessment, and bargaining asymmetries while preserving human judgment and clear Unauthorized Practice of Law (UPL) boundaries.

The platform is built intentionally without framework bloat or SaaS vendor lock-in: a fast, GitHub Pages-native static architecture paired with client-side Bring-Your-Own-Key (BYOK) execution and an optional Node.js service layer for verified citation resolution, audio synthesis, and multi-channel communications.

---

## Core Thesis: Beyond Access to Justice

Most costly mistakes in self-representation happen upstream of courtroom advocacy—when parties misjudge procedural posture, misunderstand the elements of a claim, misprice settlement bargaining zones, or drown in unstructured records.

**kaso.law** addresses that gap across three connected layers:

1. **Economic & Strategic Legibility (`econ/`):** Interactive Law & Economics models—anchored by *Beyond Access to Justice* and *pro se* decision-surface research—that let users explore how information costs, adoption dynamics, fee structures, and bargaining thresholds shape real dispute outcomes.
2. **Structured Doctrinal Reasoning (`brief.md`, `prompts.md`):** Rigorous analytical scaffolding (including retrieval-grounded FIRAC briefing and reusable procedural reasoning frameworks) that enforces disciplined legal structure rather than unconstrained chat output.
3. **Accessible Pedagogy & Multi-Modal Synthesis (`classroom.md`):** Open course packets, interactive legal-economic simulations (including *Coase Machine* classroom exercises), and automated audio/NotebookLM study pipelines that turn dense doctrinal material into approachable learning formats.

---

## Live Platform Surfaces

| Surface | Path | Capabilities |
| :--- | :--- | :--- |
| **Main Narrative & Portal** | [`index.md`](index.md) · [`why.md`](why.md) · [`about.md`](about.md) | Platform thesis, access-to-justice critique, and project context |
| **Law & Economics Lab** | [`econ/`](econ/) | *Beyond Access to Justice*, interactive *pro se* decision surfaces, bargaining/adoption experiments, and numerical model checks |
| **AI FIRAC Case Builder** | [`brief.md`](brief.md) | Structured FIRAC brief generation from uploaded judicial opinion PDFs or reporter citations, with Word/PDF export |
| **Reasoning Prompt Library** | [`prompts.md`](prompts.md) | Curated, reusable legal reasoning and procedural analysis frameworks |
| **Open Legal Classroom** | [`classroom.md`](classroom.md) | Browsable doctrinal packets, video lectures, interactive simulations, and AI-synthesized audio overviews |
| **Client-Side Vault** | [`account.md`](account.md) | Zero-database browser state for user preferences and local OpenAI, Gemini, and Anthropic API keys |
| **Architecture & Governance** | [`tech-stack.md`](tech-stack.md) · [`privacy.md`](privacy.md) | Zero-bloat engineering philosophy, data-handling disclosures, and inbound SMS/telephony opt-in policies |

---

## Architectural Principles

* **Local-First & Zero-Lock-In:** Core interfaces are authored in clean Markdown, semantic HTML (`_layouts/default.html`), custom CSS (`assets/css/main.css`), and dependency-free client-side JavaScript. No heavy frontend build chain, opaque state managers, or mandatory user databases.
* **Frictionless Public Access:** Public research, simulations, and educational modules load directly on desktop and mobile without paywalls, account gates, or intrusive human-verification walls.
* **Client-Owned Compute (BYOK) with Optional Server Fallback:** Users on trusted devices can supply their own provider keys locally in the browser (`OpenAI`, `Gemini`, `Claude`) so prompts and documents move directly between client and model provider. Where server-owned workflows are warranted, `server/app-server.js` provides a clean HTTP boundary.
* **Grounded Verification Over Raw Fluency:** Case-briefing and reporter-lookup pipelines prioritize primary-source PDF ingestion and verified citation resolution (`server/firac-server.js` / `server/app-server.js`) over ungrounded model recall.

---

## Repository Structure

```text
kaso.law/
├── _config.yml                 # Global Jekyll / GitHub Pages configuration & model endpoints
├── CNAME                       # Custom domain binding (kaso.law)
├── index.md                    # Primary platform landing page & project thesis
├── why.md                      # Market failure analysis & access-to-justice framing
├── about.md                    # Founder background & institutional context
├── tech-stack.md               # Engineering philosophy & architectural overview
├── econ/                       # Law & Economics research ("Beyond Access to Justice") & decision simulators
├── brief.md                    # AI FIRAC Builder interface (PDF upload & citation lookup)
├── prompts.md                  # Structured legal reasoning prompt library
├── classroom.md                # Open coursework, reading packets, audio & simulation hub
├── account.md                  # Local browser profile & multi-provider API key storage
├── privacy.md                  # Privacy disclosures & inbound SMS / messaging compliance policy
├── robots.txt                  # Crawler directives (including public /policy path access)
├── _layouts/
│   └── default.html            # Shared site shell, navigation & state bootstrapping
├── assets/
│   ├── css/main.css            # Sitewide typography & responsive layout styling
│   ├── courses/                # Structured classroom packets, media & course manifests (see courses/README.md)
│   ├── downloads/              # Exportable templates (including BriefTemplate.txt)
│   └── images/                 # Diagrams, figures & visual assets
└── server/                     # Optional Node.js backend for privileged workflows (see server/README.md)
    ├── app-server.js           # Unified HTTP backend (briefing fallback, citation lookup, audio jobs)
    ├── google-audio.js         # Automated reading-packet podcast & NotebookLM workflow handler
    ├── firac-server.js         # Standalone legacy FIRAC microservice
    ├── .env.example            # Environment variable template (keys stay out of version control)
    └── package.json            # Backend runtime manifest
```

---

## Long-Term Roadmap

**kaso.law** is being developed as a multi-phase legal-engineering ecosystem:

### Phase I — Research, Pedagogical Synthesis & Decision Surfaces *(Active)*
* Publication of applied Law & Economics scholarship (*Beyond Access to Justice*) alongside interactive browser-based litigation decision maps and numerical model checks in `econ/`.
* Open access to structured legal reasoning prompts, retrieval-grounded FIRAC case briefing, and multi-modal classroom resources (including audio synthesis and interactive bargaining exercises).

### Phase II — Automated Procedural & Local-First Matter Tooling *(In Progress)*
* **Guided Document & Filing Assembly:** Evolving from modular reasoning prompts into structured, jurisdiction-aware drafting, timeline construction, and exhibit/record organization that runs locally in the browser without surrendering sensitive case files to third-party SaaS storage.
* **Multi-Channel Intake & Triage:** Extending procedural checklists, deadline awareness, and workflow routing across mobile web and compliant SMS/voice channels so self-represented parties are not tethered to a desktop workstation.
* **Expanded Expected-Value Simulators:** Deeper stage-gated litigation trees modeling discovery costs, settlement ranges, procedural bottlenecks, and asymmetric stakes.

### Phase III — Hybrid Intelligence & Scoped Attorney Review *(Horizon)*
* **The Prepared-Litigant Bridge:** Connecting self-organized parties—who arrive with structured facts, clean chronologies, modeled settlement expectations, and draft work product—with licensed attorneys for unbundled, high-leverage **final strategic review**.
* **UPL-Safe Interoperability Standards:** Demonstrating a durable middle ground between prohibitive full-scope retainers and unassisted self-representation—democratizing legal reasoning while keeping licensed human counsel in the loop where professional judgment matters most.

---

## Running Locally

### Static Frontend
Because the site is GitHub Pages-compatible with zero bundler dependencies, Markdown and layout changes can be previewed with standard Jekyll (`bundle exec jekyll serve`) or pushed directly to a preview branch.

### Optional Node Backend (`server/`)
For server-side PDF briefing fallback, verified reporter-citation resolution, or automated Google audio / NotebookLM packet generation:

```bash
cd server
cp .env.example .env
# Populate required provider credentials in server/.env
npm install
npm start
```

**Security Note:** Never commit live provider secrets to `_config.yml`—values in `_config.yml` are public to the browser. Keep site-owned credentials strictly inside `server/.env` and route privileged calls through `server_api_base_url`.

---

## Legal & Research Disclaimer

**kaso.law** and the **AI *pro se*** project provide legal information, academic Law & Economics models, educational resources, and user-directed workflow software. Nothing in this repository or on **kaso.law** constitutes legal advice, creates an attorney–client relationship, or substitutes for review by a licensed attorney in the relevant jurisdiction. All AI-assisted and model-generated outputs are draft analytical aids requiring independent human verification prior to any real-world filing or strategic decision.
