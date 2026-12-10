---
layout: default
title: About the Research Prototype & Methodology
permalink: /about
description: Scholarly overview, economic methodology, author background, and public institutional references for kaso.law and "Beyond Access to Justice" (Washburn University School of Law, Fall 2026).
---

<div class="essay-prose">
  <span class="eyebrow">Research Agenda &amp; Methodological Overview</span>
  <h1>Artificial Intelligence and the Evolving Economics of <em>Pro Se</em> Litigation</h1>
  <p class="lead-dek">
    <code>kaso.law</code> is an academic research prototype and law-and-economics simulation sandbox accompanying the Fall 2026 Washburn University School of Law seminar paper, <a href="/econ/papers/beyond-access-to-justice.pdf"><em>Beyond Access to Justice: Artificial Intelligence and the Evolving Economics of Pro Se Litigation</em></a>. It models how generative AI alters transaction-cost gates, task readiness, settlement bargaining, and institutional externalities across civil dockets.
  </p>
</div>

<div class="policy-banner">
  <p>
    <strong>Non-Representation &amp; Substantiation Notice:</strong> <code>kaso.law</code> is built by a law student for scholarly research and classroom demonstration—it is <strong>not a law firm, lawyer, or legal-assistance portal</strong>, and nothing on this site applies legal rules to a visitor's personal facts. Every empirical statistic, statutory rule, and judicial holding cited here links directly to its archived primary PDF in <a href="/research/"><code>/research/</code></a> or <a href="/econ/"><code>/econ/papers/</code></a>.
  </p>
</div>

<div class="essay-prose">

## 1. The Pre-AI Baseline: Rationed Access and Repeat-Player Scale

Self-representation is not a marginal exception on American state civil dockets; it is the modal institutional posture. In the National Center for State Courts' multi-jurisdictional study of nearly one million non-domestic civil cases, at least one party proceeded without counsel in **76% of all cases**, while **75% of monetary judgments were below $5,200** <a class="cite-pill" href="/research/scholarship/Civil%20Justice%20Initiative_%20The%20Landscape%20of%20Civil%20Litigation%20in%20St.pdf">Hannaford-Agor et al. 2015 · PDF</a>. Nationally, the Legal Services Corporation reports that low-income Americans receive inadequate or no professional legal help for **92% of substantial civil legal problems** <a class="cite-pill" href="/research/scholarship/Justice%20Gap%20Full%20Report%202022.pdf">LSC 2022 · PDF</a>.

Gillian Hadfield's *The Price of Law* identifies the structural mechanism behind that equilibrium: commercial enterprises litigating complex corporate, regulatory, and property disputes bid up the price of scarce licensed legal labor until full-scope representation exceeds the expected value of ordinary household claims <a class="cite-pill" href="/research/scholarship/ARTICLE_%20THE%20PRICE%20OF%20LAW_%20HOW%20THE%20MARKET%20FOR%20LAWYERS%20DISTORTS%20THE%20JUSTICE%20SYSTEM_98%20Mich.%20L.%20Rev.%209.Pdf">Hadfield 2000 · PDF</a>. Under standard litigation economics, when upfront retainers and personal time costs surpass expected recovery, valid claims become negative-expected-value suits and unrepresented respondents face default or lopsided settlement pressure <a class="cite-pill" href="/research/scholarship/w0741.pdf">Shavell 1982 · PDF</a> <a class="cite-pill" href="/research/scholarship/5_Inter_Rev_Law_Econ_3.pdf">Rosenberg &amp; Shavell 1985 · PDF</a>. Institutional **repeat players** simultaneously amortize fixed legal investments across hundreds of filings against individual **one-shotters** <a class="cite-pill" href="/research/scholarship/why-the-haves-come-out-ahead-speculations-on-the-limits-of-legal-change.pdf">Galanter 1974 · PDF</a>, an asymmetry confirmed in randomized housing trials comparing full counsel against instructional aid alone <a class="cite-pill" href="/research/scholarship/ARTICLE_%20The%20Limits%20of%20Unbundled%20Legal%20Assistance_%20A%20Randomized%20Study%20in%20a%20Massachusetts%20District%20Co.Pdf">Greiner et al. 2013 · PDF</a>.

## 2. The Bilateral AI Shock: Increased Entry Without Automatic Outcome Gains

Empirical studies of post-2022 dockets document rapid generative AI uptake among unrepresented litigants—estimated at **8.5% of *pro se* state filings versus 1.0% of counsel filings** in calibrated distributional audits <a class="cite-pill" href="/research/scholarship/GenAI_Courts.pdf">Arifov et al. 2026 · PDF</a>—alongside a **36% to ~52%** surge in non-prisoner federal *pro se* civil filings <a class="cite-pill" href="/research/scholarship/2605.29493v1.pdf">Cohen-Sasson 2026 · PDF</a> <a class="cite-pill" href="/research/scholarship/Pro_Se_Automation.pdf">Shah &amp; Levy 2026 · PDF</a>. Yet early docket studies observe no corresponding improvement in unambiguous *pro se* win rates <a class="cite-pill" href="/research/scholarship/Pro_Se_Automation.pdf">Shah &amp; Levy 2026 · PDF</a>.

[*Beyond Access to Justice*](/econ/papers/beyond-access-to-justice.pdf) models that divergence through three analytical mechanisms demonstrated interactively on [`/econ/surface.html`](/econ/surface.html):

1. **Task-Specific Complementarity (\(\gamma\)) and Reliability Friction:** Controlled trials show generative AI compresses baseline drafting gaps on bounded tasks <a class="cite-pill" href="/research/scholarship/ARTICLE_%20Lawyering%20in%20the%20Age%20of%20Artificial%20Intelligence_109%20Minn.%20L.%20Rev.%20147.Pdf">Choi et al. 2024 · PDF</a>, while degraded accuracy emerges outside the jagged technological frontier <a class="cite-pill" href="/research/scholarship/SSRN-id4573321.pdf">Dell'Acqua et al. 2023 · PDF</a>. Public LLMs hallucinate on **58% to 82%+** of verifiable legal queries <a class="cite-pill" href="/research/scholarship/Hallucinations_JLA.pdf">Dahl et al. 2024 · PDF</a>, and specialized legal RAG tools still err on **17% to 33%** of benchmark queries <a class="cite-pill" href="/research/scholarship/Legal_RAG_Hallucinations.pdf">Magesh et al. 2025 · PDF</a>—giving trained counsel higher *usable* AI (\(A\)) from identical software.
2. **Non-Delegable Verification Duties and Institutional Rules:** While federal and state courts construe *pro se* pleadings liberally as to form <a class="cite-pill" href="/research/cases/pro-se-pleading-standards/Erickson%20v.%20Pardus_551%20U.S.%2089.Pdf">Erickson v. Pardus 2007 · PDF</a> without acting as a party's advocate <a class="cite-pill" href="/research/cases/pro-se-pleading-standards/Hall%20v.%20Bellmon_935%20F.2d%201106.Pdf">Hall v. Bellmon 1991 · PDF</a>, signature rules bind represented and unrepresented filers alike under <a href="/research/rules-and-orders/USCS%20Fed%20Rules%20Civ%20Proc%20R%2011_%20Part%201%20of%204.Pdf">Fed. R. Civ. P. 11(b)</a>, <a href="/research/rules-and-orders/K.S.A.%20_%2060-211.Pdf">K.S.A. § 60-211(b)(2)</a>, <a href="/research/rules-and-orders/Standing%20Order%2026-01%20Use%20of%20AI.pdf">D. Kan. Standing Order No. 26-01</a>, and <a href="/research/rules-and-orders/2027PublicRulesMemo.pdf">10th Cir. R. 46.5</a> <a class="cite-pill" href="/research/cases/pro-se-ai-filings/lingle_v._subaru_of_wichita.pdf">Lingle 2026 · PDF</a> <a class="cite-pill" href="/research/cases/counsel-ai-sanctions/gov.uscourts.ksd.142916.218.0.pdf">Lexos Media 2026 · PDF</a>.
3. **Bilateral Cost Shocks and Institutional Asymmetries:** Opposing law firms deploy enterprise reasoning and retrieval systems <a class="cite-pill" href="/research/scholarship/AI-Powered%20Lawyering_%20AI%20Reasoning%20Models%20Retrieval%20Augmented%20Ge.pdf">Schwarcz et al. 2026 · PDF</a>, amortize fixed workflow investments across dockets, and operate under enterprise confidentiality agreements that satisfy discovery protective orders <a class="cite-pill" href="/research/cases/ai-procedure-privacy-and-liability/gov.uscourts.cod.245077.65.0_2.pdf">Morgan v. V2X 2026 · PDF</a>. Meanwhile, differences between state limited-scope drafting rules (<a href="/research/rules-and-orders/Kan.%20Sup.%20Ct.%20Rule%20115A.Pdf">Kan. Sup. Ct. R. 115A</a>) and federal appearance requirements (<a href="/research/rules-and-orders/D.%20Kan.%20R.%2083.5.8.Pdf">D. Kan. R. 83.5.8</a>) shape the price and availability of unbundled human review.

## 3. About the Author

**Kas Osterbuhr** is a J.D. Candidate at **Washburn University School of Law** (not admitted to practice law). *Beyond Access to Justice: Artificial Intelligence and the Evolving Economics of Pro Se Litigation* was written for Professor Lori McMillan's Fall 2026 *Law and Economics* seminar. All models, scenario datasets, and archival indices on `kaso.law` are student academic scholarship and simulation artifacts.

## 4. Official External Public Institutional Resources

Visitors seeking official court forms, procedural self-help information, or licensed legal aid should consult official public institutions directly (external links unaffiliated with `kaso.law`):

- **Kansas Judicial Council — Official Legal Forms (External Public Resource):** [https://kjc.ks.gov/legal-forms](https://kjc.ks.gov/legal-forms)
- **Kansas Legal Services — Nonlinear Nonprofit Civil Legal Aid (External Public Resource):** [https://www.kansaslegalservices.org/](https://www.kansaslegalservices.org/)
- **United States Courts — Federal Filing Without an Attorney (External Public Resource):** [https://www.uscourts.gov/forms-rules/forms/pro-se-forms](https://www.uscourts.gov/forms-rules/forms/pro-se-forms)
- **U.S. District Court for the District of Kansas — Self-Represented Information (External Public Resource):** [https://ksd.uscourts.gov/filing-without-attorney](https://ksd.uscourts.gov/filing-without-attorney)

<div class="btn-row">
  <a class="btn" href="/econ/surface.html">Open Capability &amp; Decision Surface</a>
  <a class="btn btn-outline" href="/tech-stack">Read Procedural Rules Case Study</a>
  <a class="btn btn-outline" href="/research/">Browse All 150 Archived PDFs</a>
</div>

</div>
