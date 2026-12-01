---
layout: default
title: Institutional Case Studies — Verification Rules, Limited Scope & Sandbox Architecture
permalink: /tech-stack
description: Uniform academic case studies on Rule 11 verification duties, state vs. federal limited-scope rules, AI protective orders, and kaso.law prototype architecture.
---

<div class="essay-prose">
  <span class="eyebrow">Static Institutional Case Studies &amp; Prototype Design</span>
  <h1>Verification Duties, Limited-Scope Traceability &amp; Research Architecture</h1>
  <p class="lead-dek">
    This page presents static, uniform institutional analysis from <a href="/econ/papers/beyond-access-to-justice.pdf"><em>Beyond Access to Justice</em> (Fall 2026)</a> examining how federal, Tenth Circuit, and Kansas procedural rules allocate AI verification costs, regulate limited-scope counsel, and govern discovery confidentiality—alongside the technical design of <code>kaso.law</code>.
  </p>
</div>

<div class="policy-banner">
  <p>
    <strong>Educational Scope Notice:</strong> The procedural discussions below present identical, static scholarly analysis to all readers as institutional case studies—not legal advice, procedural instructions for a specific dispute, or a substitute for consulting controlling court rules and licensed counsel.
  </p>
</div>

<div class="scholarly-grid-2">
  <div class="scholarly-card">
    <div>
      <span class="card-kicker">Case Study 1 · Signature &amp; Verification Rules</span>
      <h3>Internalizing Hallucination Costs Under Rule 11 and K.S.A. § 60-211</h3>
      <p>
        Empirical benchmarks report that ungrounded public language models hallucinate on <strong>58% to 82%+</strong> of verifiable case-law queries <a class="cite-pill" href="/research/scholarship/Hallucinations_JLA.pdf">Dahl et al. 2024 · PDF</a>, while commercial legal RAG systems still produce unsupported propositions in <strong>17% to 33%</strong> of test queries <a class="cite-pill" href="/research/scholarship/Legal_RAG_Hallucinations.pdf">Magesh et al. 2025 · PDF</a>.
      </p>
      <p>
        Procedural law pushes verification costs back onto the signer through <a href="/research/rules-and-orders/USCS%20Fed%20Rules%20Civ%20Proc%20R%2011_%20Part%201%20of%204.Pdf">Fed. R. Civ. P. 11(b)</a>, <a href="/research/rules-and-orders/K.S.A.%20_%2060-211.Pdf">K.S.A. § 60-211(b)(2)</a>, <a href="/research/rules-and-orders/Standing%20Order%2026-01%20Use%20of%20AI.pdf">D. Kan. Standing Order No. 26-01</a>, and <a href="/research/rules-and-orders/2027PublicRulesMemo.pdf">10th Cir. R. 46.5(B)(4)</a> (tool-neutral human verification certification effective Jan. 1, 2027). Courts enforce these duties symmetrically against self-represented appellants (<a href="/research/cases/pro-se-ai-filings/lingle_v._subaru_of_wichita.pdf"><em>Lingle v. Subaru of Wichita</em>, Kan. Ct. App. 2026 [PDF]</a>; <a href="/research/cases/pro-se-ai-filings/Sifuentes%20v.%20Cap.%20One.pdf"><em>Sifuentes</em>, 10th Cir. 2026 [PDF]</a>) and retained counsel (<a href="/research/cases/counsel-ai-sanctions/gov.uscourts.ksd.142916.218.0.pdf"><em>Lexos Media IP v. Overstock.com</em>, D. Kan. 2026 [PDF]</a>; <a href="/research/cases/counsel-ai-sanctions/Wadsworth%20v.%20Walmart%20Inc.pdf"><em>Wadsworth</em>, D. Wyo. 2025 [PDF]</a>).
      </p>
    </div>
  </div>

  <div class="scholarly-card">
    <div>
      <span class="card-kicker">Case Study 2 · Unbundled Counsel &amp; Traceability</span>
      <h3>Kan. Sup. Ct. R. 115A vs. D. Kan. Local Rule 83.5.8</h3>
      <p>
        In principal-agent and transaction-cost terms, discrete flat-fee review allows an individual to purchase professional legal judgment at high-threshold bottlenecks—represented as the <em>Limited-Scope Review</em> region on the <a href="/econ/surface.html">Decision Surface</a>.
      </p>
      <p>
        Kansas state and federal courts illustrate an institutional trade-off between transaction cost and traceability. <a href="/research/rules-and-orders/Kan.%20Sup.%20Ct.%20Rule%20115A.Pdf">Kan. Sup. Ct. R. 115A(a)–(c) [PDF]</a> authorizes limited-scope representation with informed consent and permits an attorney to help prepare a state-court filing without entering an appearance so long as the paper notes <em>“Prepared with assistance of a Kansas licensed attorney.”</em> By contrast, <a href="/research/rules-and-orders/D.%20Kan.%20R.%2083.5.8.Pdf">D. Kan. R. 83.5.8 [PDF]</a> excludes Rule 115A(c), requiring any attorney who prepares a federal filing in the District of Kansas to sign and appear—reflecting historical federal ghostwriting concerns in <a href="/research/cases/ghostwriting-unbundled-and-upl/Johnson%20v.%20Board%20of%20County%20Comm%27rs.pdf"><em>Johnson</em> (10th Cir. 1996) [PDF]</a> and <a href="/research/cases/ghostwriting-unbundled-and-upl/Wesley%20v.%20Don%20Stein%20Buick%2C%20Inc.pdf"><em>Wesley</em> (D. Kan. 1997) [PDF]</a> while potentially raising the minimum price of federal limited-scope review.
      </p>
    </div>
  </div>
</div>

<div class="essay-prose">

## Case Study 3: Discovery Protective Orders and Enterprise AI Asymmetry

In <a href="/research/cases/ai-procedure-privacy-and-liability/gov.uscourts.cod.245077.65.0_2.pdf"><em>Morgan v. V2X, Inc.</em>, No. 25-cv-01991 (D. Colo. Mar. 30, 2026) [PDF]</a>, a federal magistrate judge protected a *pro se* plaintiff's AI-assisted litigation preparation as work product, while restricting uploads of confidential discovery materials to AI platforms governed by qualifying contractual non-retention terms—alongside parallel disciplinary scrutiny of public AI uploads in <a href="/research/cases/counsel-ai-sanctions/State%20v.%20Coleman.pdf"><em>State v. Coleman</em>, 2026-Ohio-965 [PDF]</a>. In economic terms, neutral data-governance rules can inadvertently widen repeat-player advantage when institutional litigants hold enterprise AI contracts while household litigants rely on consumer-tier tools <a class="cite-pill" href="/econ/papers/beyond-access-to-justice.pdf">Osterbuhr 2026, Part IV.D · PDF</a>.

## Prototype Architecture Summary

To eliminate UPL exposure and confidential data hazards on a `.law` domain, `kaso.law` enforces strict architectural separation:

<div class="academic-table-wrap">
  <table class="academic-table">
    <thead>
      <tr>
        <th>Prototype Layer</th>
        <th>Compliance &amp; Technical Design</th>
        <th>Auditable Repository Path</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Stateless Economic Sandboxes</strong></td>
        <td>100% client-side ES modules and preset fictional scenarios; zero user fact intake, zero cookies, and zero external API calls</td>
        <td><a href="/econ/surface.html"><code>/econ/surface.html</code></a> · <a href="/econ/play.html"><code>/econ/play.html</code></a> · <a href="/econ/explorer.html"><code>/econ/explorer.html</code></a></td>
      </tr>
      <tr>
        <td><strong>Primary Authority Corpus</strong></td>
        <td>142 archived PDFs across 8 topical directories enforcing the repository-wide <em>No PDF, No Cite</em> verification rule</td>
        <td><a href="/research/"><code>/research/</code></a> · <a href="/research/catalog.json"><code>catalog.json</code></a></td>
      </tr>
      <tr>
        <td><strong>Law-School Opinion Study</strong></td>
        <td>Agnostic judicial-opinion FIRAC summarizer strictly scoped to published court opinions and classroom packets</td>
        <td><a href="/brief"><code>/brief</code></a> · <a href="/prompts"><code>/prompts</code></a> · <a href="/classroom"><code>/classroom</code></a></td>
      </tr>
      <tr>
        <td><strong>Automated Verification</strong></td>
        <td>Dependency-free mathematical model verified against paper tables via Node's built-in test runner (<code>node --test</code>)</td>
        <td><a href="https://github.com/kasosterbuhr/kaso.law/blob/main/econ/surface-model.test.mjs" target="_blank" rel="noopener"><code>econ/surface-model.test.mjs</code> ↗</a></td>
      </tr>
    </tbody>
  </table>
</div>

</div>
