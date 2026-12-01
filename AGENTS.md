# `kaso.law` Agent & Contributor Compliance Guardrails (`AGENTS.md`)

This file establishes mandatory architectural, ethical, and branding rules for all AI coding agents (including Google Antigravity, OpenAI Codex, Claude Code, and Cursor) and human contributors working in the `kaso.law` repository.

---

## 1. Identity, Author Status & Brand Formatting (STRICT)

1. **Strictly Lowercase Brand (`kaso.law`):**
   - Always write the site name and domain in **all lowercase**: `kaso.law`.
   - **NEVER** use camelCase, PascalCase, title case, or all-caps variants (`KasO`, `Kaso`, `KasO Law`, `Kaso Law`, `KASO.LAW`), and never apply `text-transform: uppercase` to the `kaso.law` brand wordmark in CSS.
   - Write the human author's name normally as **Kas Osterbuhr**.
2. **Non-Attorney / Law Student Attribution:**
   - The creator of `kaso.law` is **Kas Osterbuhr, J.D. Candidate at Washburn University School of Law (not admitted to practice law)**.
   - Because `.law` is a restricted top-level domain commonly associated with licensed practitioners, **every route and standalone HTML page** must include the top **Academic Research Prototype Banner** stating that `kaso.law` is NOT a law firm, lawyer, or legal service, and that nothing on the site is legal advice, document preparation, or a substitute for a licensed attorney. Visitors may dismiss the full banner manually (`Minimize ×`) or allow it to auto-minimize after 30 seconds into a persistent top-menu pill (`Academic Prototype · Non-Attorney ▾`) controlled by [`assets/js/compliance-ui.js`](./assets/js/compliance-ui.js) (`kaso_banner_minimized`).
   - Never misidentify the author's institution (always attribute to **Washburn University School of Law**, accompanying the Fall 2026 seminar paper *"Beyond Access to Justice: Artificial Intelligence and the Evolving Economics of Pro Se Litigation"*).

---

## 2. Strict Non-UPL Doctrinal Boundary (Information & Simulation ONLY)

Courts hold that disclaimers alone **do not cure** the Unauthorized Practice of Law (UPL) when software applies legal rules to a visitor's personal facts, narrows statutory options from personal inputs, assigns legal claims or exemptions, or generates court pleadings.

### Prohibited Features (NEVER ADD)
- **No Personal Fact Intake:** Never add open-ended textareas, chat boxes, questionnaires, or intake forms asking visitors to describe their own real-world dispute, case, or legal problem.
- **No Pleading, Motion, or Demand-Letter Generation:** Never add tools, prompts, or API pipelines that draft complaints, answers, motions, discovery requests, affidavits, or settlement demands for real disputes.
- **No Fact-to-Law Claim or Statute Selection:** Never build branching wizards or LLM flows that recommend causes of action, defenses, exemptions, venues, filing deadlines, or damage demands for a specific user's situation.
- **No Confidential Client File Uploads:** Never solicit uploads of personal dispute records, contracts, medical/financial documents, or evidentiary exhibits.
- **No Legal-Service / "Holding Out" Copy:** Never use first-person service phrasing (*"our legal team,"* *"we help pro se litigants,"* *"prepare your filing,"* *"evaluate your case,"* *"tools for your lawsuit"*). Use third-person academic and economic-modeling language (*"modeled litigant,"* *"focal party,"* *"fictional scenario,"* *"illustrative normalized index"*).

---

## 3. Permitted Surfaces & Required Safeguards

### A. Law-and-Economics Simulations (`/econ/`)
- All calculators and interactive trees (`/econ/surface.html`, `/econ/play.html`, `/econ/explorer.html`) must remain **100% client-side** in browser memory for all simulation calculations (zero network transmission and zero storage of simulation inputs or dispute details; only non-personal boolean UI flags `kaso_banner_minimized` and `kaso_sandbox_ack` may be stored locally via [`assets/js/compliance-ui.js`](./assets/js/compliance-ui.js) so a visitor only needs to acknowledge the notice once across routes).
- Inputs must be restricted to **locked fictional scenarios**, numeric sliders, dropdowns, and preset parameter toggles grounded in the formal models from *Beyond Access to Justice*:
  - Capability Surface: `C(H, A) = αH + [β + γH](2A − A²)` (explicitly labeled *"Illustrative normalized index — not a win probability or case evaluation"*).
  - Decision Surface Explorer across liquid budget `B` and usable AI `A`.
  - Settlement Range Simulator: `Range = K_P + K_D − (q_P − q_D)J`.
- Every interactive demo must remain gated behind the shared **Research Sandbox Mode** acknowledgment (`kaso_sandbox_ack`) and display hardcoded `SIMULATION / FICTIONAL DATA ONLY` badges.

### B. Static Educational Explainers & Public Archive (`/`, `/about`, `/why`, `/tech-stack`, `/research/`)
- Procedural and doctrinal discussions (e.g., `Fed. R. Civ. P. 11(b)`, `K.S.A. § 60-211(b)(2)`, `D. Kan. Standing Order No. 26-01`, `10th Cir. R. 46.5`, `Kan. Sup. Ct. R. 115A` vs. `D. Kan. R. 83.5.8`) must present **identical, static educational analysis** to all visitors.
- External self-help links must point **only to official public institutions** (e.g., Kansas Judicial Council, Kansas Legal Services, U.S. Courts, District of Kansas) clearly labeled as external public resources.
- Maintain the **"No PDF, No Cite"** verification rule: cite only authorities archived in `/research/` or `/econ/papers/`.

### C. Agnostic Law-School Case Study Utilities (`/brief`, `/prompts`, `/classroom`, `/account`, `server/`)
- `/brief` and `server/` (`app-server.js`, `firac-server.js`, `google-audio.js`) exist **solely** for agnostic law-school FIRAC briefing of **published judicial opinions** (official slip opinions, reporter citations, casebook readings) and classroom packet audio/study workflows.
- Do **not** decommission `server/` or break `/brief`, `/account`, `/prompts`, or `/classroom`, and do **not** expand them beyond published judicial opinions and classroom hypotheticals.
- `/account` (`account.md`) is strictly an optional, client-side browser cookie vault for LLM provider API keys (`kaso_api_key_*`) used on `/brief`; never add user registration, server-side user accounts, or saved case workspaces.

---

## 4. Pre-Commit Verification Checklist

Before completing any change to `kaso.law`, run:
1. **Model Unit Tests:** `node --test econ/surface-model.test.mjs`
2. **Server Syntax Check:** `node --check server/app-server.js`
3. **Brand & Attribution Grep:** Confirm zero occurrences of `KasO`, `Kaso` (except inside `Kas Osterbuhr` or lowercase identifiers), `KASO.LAW`, or `University of Kansas` author misattributions, and verify that the Global Top Academic Banner remains intact across `_layouts/default.html` and all standalone HTML pages (`/econ/*.html`, `/research/index.html`).
