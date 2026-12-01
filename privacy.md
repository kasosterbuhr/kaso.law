---
layout: default
title: Sandbox Privacy Note, Academic Scope & Non-Representation Notice
permalink: /privacy
description: Stateless sandbox privacy architecture, zero personal-fact collection policy, and student academic non-representation disclosures for kaso.law.
---

<div class="essay-prose">
  <span class="eyebrow">Sandbox Governance, Privacy &amp; Non-Representation</span>
  <h1>Zero Data Collection &amp; Academic Scope Policy</h1>
  <p style="font-family:var(--sans); font-size:0.9rem; color:var(--muted);">
    <strong>Effective Date:</strong> April 11, 2026 · <strong>Updated:</strong> December 1, 2026
  </p>

  <p>
    <code>kaso.law</code> is an academic research prototype and law-and-economics simulation sandbox developed at <strong>Washburn University School of Law</strong> by <strong>Kas Osterbuhr</strong> (J.D. Candidate, not admitted to practice law), accompanying the Fall 2026 seminar paper <a href="/econ/papers/beyond-access-to-justice.pdf"><em>Beyond Access to Justice: Artificial Intelligence and the Evolving Economics of Pro Se Litigation</em></a>.
  </p>

  <h2>1. Not a Law Firm or Legal Service — No Attorney-Client Relationship</h2>
  <p>
    <code>kaso.law</code> is <strong>not a law firm, lawyer, legal-aid clinic, or document-preparation service</strong>. The creator is a law student and is not licensed to practice law in Kansas or any other jurisdiction. Accessing or interacting with <code>kaso.law</code> does not create an attorney-client relationship, confidential relationship, or privilege of any kind. Nothing on this site constitutes legal advice, evaluates personal legal claims, selects statutes or exemptions for a visitor, or prepares court filings.
  </p>

  <h2>2. Zero Case-Fact Collection &amp; Stateless Client-Side Architecture</h2>
  <p>
    Because uploading confidential litigation records or sensitive dispute facts into web tools creates discovery, waiver, and protective-order hazards <a class="cite-pill" href="/research/cases/ai-procedure-privacy-and-liability/gov.uscourts.cod.245077.65.0_2.pdf">Morgan v. V2X 2026 · PDF</a> <a class="cite-pill" href="/research/cases/ai-procedure-privacy-and-liability/In%20re%20Marriott%20Int%27l%2C%20Inc.pdf">In re Marriott 2020 · PDF</a>, <code>kaso.law</code> is architected to avoid soliciting or storing personal legal facts:
  </p>
  <ul>
    <li><strong>100% Client-Side Economic Simulations:</strong> All calculators and scenario simulations in <a href="/econ/surface.html"><code>/econ/surface.html</code></a>, <a href="/econ/play.html"><code>/econ/play.html</code></a>, and <a href="/econ/explorer.html"><code>/econ/explorer.html</code></a> operate strictly on preset, fictional numerical parameters in local browser memory. No user accounts, tracking cookies, analytics beacons, or server logs record simulation inputs. Browser storage holds only two non-personal boolean UI flags (<code>kaso_banner_minimized</code> and <code>kaso_sandbox_ack</code>) so visitors do not have to re-dismiss the top banner or re-check the sandbox acknowledgment on every page.</li>
    <li><strong>Published Judicial Opinions Only in the FIRAC Study Lab:</strong> The optional law-school <a href="/brief">Opinion FIRAC Study Lab</a> is strictly an academic case-briefing utility for summarizing published court opinions and reporter decisions. Visitors must never upload personal dispute documents or confidential records. If a researcher saves an optional provider API key in <a href="/account">Research API Key Configuration</a>, that key is stored solely in a local browser cookie on the user's own device and sent directly to the model provider (with <code>store: false</code> on OpenAI requests).</li>
  </ul>

  <h2>3. Verification Responsibility &amp; Official Public Resources</h2>
  <p>
    All quantitative outputs on <code>kaso.law</code> are illustrative normalized indices and theoretical comparative statics—never win-probability forecasts or case evaluations. Parties appearing in court remain bound by non-delegable verification duties under <a href="/research/rules-and-orders/USCS%20Fed%20Rules%20Civ%20Proc%20R%2011_%20Part%201%20of%204.Pdf">Fed. R. Civ. P. 11(b)</a>, <a href="/research/rules-and-orders/K.S.A.%20_%2060-211.Pdf">K.S.A. § 60-211(b)(2)</a>, <a href="/research/rules-and-orders/Standing%20Order%2026-01%20Use%20of%20AI.pdf">D. Kan. Standing Order No. 26-01</a>, and <a href="/research/rules-and-orders/2027PublicRulesMemo.pdf">10th Cir. R. 46.5</a>. For official forms or licensed legal assistance, consult external public institutions listed on <a href="/about">About &amp; Method</a>.
  </p>
</div>
