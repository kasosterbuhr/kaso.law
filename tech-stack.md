---
layout: default
title: Open Legal Architecture, Data Privacy & Verification Protocol
permalink: /tech-stack
description: Why KasO Law uses static open-source architecture, client-side BYOK API keys, primary PDF grounding, and mandatory human verification.
---

<div class="essay-prose">
  <span class="eyebrow">Methodology &amp; System Design</span>
  <h1>Open Legal Architecture, Discovery Hygiene &amp; Verification</h1>
  <p class="lead-dek">
    Every architectural choice on KasO Law—static GitHub Pages hosting, zero server-side telemetry, client-side API key storage, and PDF-first retrieval grounding—is dictated by concrete evidentiary, confidentiality, and sanction risks documented in federal and state case law.
  </p>
</div>

<div class="scholarly-grid-2">
  <div class="scholarly-card">
    <div>
      <span class="card-kicker">1 · Protective Orders &amp; AI Confidentiality</span>
      <h3>Why Client-Side BYOK Beats Consumer Chatbots</h3>
      <p>
        In <a href="/research/cases/ai-procedure-privacy-and-liability/gov.uscourts.cod.245077.65.0_2.pdf"><em>Morgan v. V2X, Inc.</em>, No. 25-cv-01991 (D. Colo. Mar. 30, 2026) [PDF]</a>, the court amended a stipulated protective order to bar a <em>pro se</em> plaintiff from uploading confidential discovery into mainstream consumer AI platforms (standard ChatGPT, Claude, Gemini) because consumer tiers retain inputs or lack enterprise confidentiality controls—while simultaneously protecting the litigant's own private AI work-product prompts from wholesale disclosure. Similarly, in <a href="/research/cases/counsel-ai-sanctions/State%20v.%20Coleman.pdf"><em>State v. Coleman</em>, 2026-Ohio-965 [PDF]</a>, appellate discipline scrutinized uploading sensitive client records into public generative tools.
      </p>
      <p>
        KasO Law runs as a 100% static client-side site. Your API keys live only in your local browser (<a href="/account">Key Vault</a>), and requests from the <a href="/brief">FIRAC Lab</a> call the OpenAI API directly from your device with <code>store: false</code>—never passing through a third-party SaaS database <a class="cite-pill" href="/research/cases/ai-procedure-privacy-and-liability/In%20re%20Marriott%20Int%27l%2C%20Inc.pdf">cf. In re Marriott 2020 · PDF</a>.
      </p>
    </div>
  </div>

  <div class="scholarly-card">
    <div>
      <span class="card-kicker">2 · Hallucination Empirics &amp; Source Grounding</span>
      <h3>Why Raw LLM Memory Cannot Be Trusted for Citations</h3>
      <p>
        Empirical audits by Stanford's RegLab establish that ungrounded general-purpose LLMs hallucinate on <strong>58% to 82%+</strong> of verifiable legal queries and fail to recognize their own errors <a class="cite-pill" href="/research/scholarship/Hallucinations_JLA.pdf">Dahl et al. 2024 · PDF</a>. Even specialized commercial legal RAG systems still produce hallucinated or unsupported propositions in <strong>17% to 33%</strong> of benchmark tests <a class="cite-pill" href="/research/scholarship/Legal_RAG_Hallucinations.pdf">Magesh et al. 2025 · PDF</a>, even as reasoning models and RAG substantially improve drafting quality when paired with primary source documents <a class="cite-pill" href="/research/scholarship/AI-Powered%20Lawyering_%20AI%20Reasoning%20Models%20Retrieval%20Augmented%20Ge.pdf">Schwarcz et al. 2026 · PDF</a>.
      </p>
      <p>
        Accordingly, our workflows separate <strong>source-supplied synthesis</strong> (feeding an uploaded slip-opinion PDF directly into the context window) from open-ended citation generation—and enforce our repository-wide <a href="/research/"><strong>No PDF, No Cite</strong></a> rule.
      </p>
    </div>
  </div>
</div>

<div class="essay-prose">

## 3. Mandatory Pre-Filing Verification Protocol for *Pro Se* Litigants &amp; Counsel

Federal and state courts across the Tenth Circuit and nationwide have converged on an unmistakable rule: signing a court filing certifies personal, human verification of every cited case, quotation, and statutory proposition—whether the signer is retained patent counsel <a class="cite-pill" href="/research/cases/counsel-ai-sanctions/gov.uscourts.ksd.142916.218.0.pdf">Lexos Media D. Kan. 2026 · PDF</a> <a class="cite-pill" href="/research/cases/counsel-ai-sanctions/Wadsworth%20v.%20Walmart%20Inc.pdf">Wadsworth D. Wyo. 2025 · PDF</a> or an unrepresented litigant <a class="cite-pill" href="/research/cases/pro-se-ai-filings/lingle_v._subaru_of_wichita.pdf">Lingle Kan. App. 2026 · PDF</a> <a class="cite-pill" href="/research/cases/pro-se-ai-filings/Sifuentes%20v.%20Cap.%20One.pdf">Sifuentes 10th Cir. 2026 · PDF</a>.

Before placing any citation or quotation into a pleading, motion, or brief under <a href="/research/rules-and-orders/USCS%20Fed%20Rules%20Civ%20Proc%20R%2011_%20Part%201%20of%204.Pdf">Fed. R. Civ. P. 11</a>, <a href="/research/rules-and-orders/K.S.A.%20_%2060-211.Pdf">K.S.A. § 60-211</a>, <a href="/research/rules-and-orders/Standing%20Order%2026-01%20Use%20of%20AI.pdf">D. Kan. Standing Order 26-01</a>, or the <a href="/research/rules-and-orders/2027PublicRulesMemo.pdf">2027 Tenth Circuit Rules</a>:

1. **Retrieve the Actual Opinion PDF First:** Locate the opinion on Google Scholar Case Law, CourtListener / RECAP, official state appellate slip-opinion portals, or a courthouse law library terminal. Never rely on an AI model's assurance that it "double-checked" a citation <a class="cite-pill" href="/research/cases/pro-se-ai-filings/Paulk%20v.%20Larva%20Labs%2C%20LLC.pdf">Paulk S.D. Fla. 2026 · PDF</a>.
2. **Verify Caption, Reporter Volume/Page &amp; Holding:** Confirm that the case caption matches the reporter citation—AI models frequently splice a nonexistent caption onto a real reporter volume and page <a class="cite-pill" href="/research/cases/pro-se-ai-filings/Thorogood%20v.%20MSPB.pdf">Thorogood Fed. Cir. 2026 · PDF</a>—and read the full paragraphs surrounding the rule to ensure the court actually held what you claim rather than summarizing a rejected party argument <a class="cite-pill" href="/research/cases/pro-se-ai-filings/Weir%20v.%20Darden%20Rests.pdf">Weir 10th Cir. 2026 · PDF</a>.
3. **Check Every Quotation Character-for-Character:** Fabricated quotations attributed to real cases trigger appellate admonitions and Rule 11 orders even when the underlying case exists <a class="cite-pill" href="/research/cases/pro-se-ai-filings/Jarvis%20v.%20Cnty.%20of%20Teton%20Wyoming.pdf">Jarvis 10th Cir. 2026 · PDF</a> <a class="cite-pill" href="/research/cases/pro-se-ai-filings/Jones%20v.%20Kankakee%20Cnty.%20Sheriff%27s%20Dep%27t.pdf">Jones 7th Cir. 2026 · PDF</a>.
4. **Comply with Local AI Certification &amp; Limited-Scope Disclosure Rules:** Check whether the forum requires an AI certification (such as Johnson County, Kansas District Court's local rule enforced in <a href="/research/cases/pro-se-ai-filings/Smitka%20v.%20Cutler.pdf"><em>Smitka v. Cutler</em> [PDF]</a> or judicial chambers rules as in <a href="/research/cases/counsel-ai-sanctions/Hill%20v.%20State%20ex%20rel.%20Okla.%20Med.%20Marijuana%20Auth.pdf"><em>Hill v. OMMA</em> [PDF]</a>), and ensure any limited-scope attorney drafting bears the mandatory legend under <a href="/research/rules-and-orders/Kan.%20Sup.%20Ct.%20Rule%20115A.Pdf">Kan. Sup. Ct. R. 115A(e)</a> or <a href="/research/rules-and-orders/D.%20Kan.%20R.%2083.5.8.Pdf">D. Kan. R. 83.5.8</a>.

## 4. Technical Stack Summary

<div class="academic-table-wrap">
  <table class="academic-table">
    <thead>
      <tr>
        <th>Layer</th>
        <th>Implementation</th>
        <th>Auditable Repository Path</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Static Publishing</strong></td>
        <td>Jekyll + Static ES Modules on GitHub Pages over HTTPS; zero server-side user database</td>
        <td><a href="https://github.com/kasosterbuhr/kaso.law" target="_blank" rel="noopener"><code>kasosterbuhr/kaso.law</code></a></td>
      </tr>
      <tr>
        <td><strong>Primary Authority Corpus</strong></td>
        <td>138 PDFs organized into 7 topical directories + machine-readable JSON catalog</td>
        <td><a href="/research/"><code>/research/</code></a> · <a href="/research/catalog.json"><code>catalog.json</code></a></td>
      </tr>
      <tr>
        <td><strong>Quantitative Models</strong></td>
        <td>Dependency-free ES modules + SVG plots + Node unit test suite (<code>node --test</code>)</td>
        <td><a href="/econ/surface.html"><code>/econ/surface.html</code></a> · <a href="/econ/play.html"><code>/econ/play.html</code></a></td>
      </tr>
      <tr>
        <td><strong>Client-Side BYOK Lab</strong></td>
        <td>Browser-only cookie vault + direct OpenAI Responses API calls with <code>store: false</code></td>
        <td><a href="/account"><code>/account</code></a> · <a href="/brief"><code>/brief</code></a></td>
      </tr>
    </tbody>
  </table>
</div>

</div>
