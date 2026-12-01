---
layout: default
title: Research API Key Configuration (Published Opinion Briefing)
permalink: /account
description: Optional local browser API key configuration for law-school judicial opinion briefing on kaso.law.
---

<div class="essay-prose">
  <span class="eyebrow">Law-School Case-Briefing Configuration · Zero User Accounts</span>
  <h1>Research API Key Configuration</h1>
  <p class="lead-dek">
    <code>kaso.law</code> has no user registration, no saved case workspaces, and no database of visitor inputs. Optional API credentials configured below are stored only as local browser cookies on this device to run agnostic law-school case briefs of <strong>published judicial opinions</strong> in the <a href="/brief">Opinion FIRAC Lab</a>.
  </p>
</div>

<div class="policy-banner">
  <p>
    <strong>Strict Academic Scope — Published Court Opinions Only:</strong> Never upload confidential discovery, non-public records, or personal dispute facts into any web tool <a class="cite-pill" href="/research/cases/ai-procedure-privacy-and-liability/gov.uscourts.cod.245077.65.0_2.pdf">cf. Morgan v. V2X D. Colo. 2026 · PDF</a>. All economic simulations on <code>kaso.law</code> (<a href="/econ/surface.html">Decision Surface</a>, <a href="/econ/play.html">Coase Sandbox</a>) run 100% locally in browser memory and require <strong>no API key</strong>. Never save API keys on a shared or library computer.
  </p>
</div>

<div class="scholarly-grid-2">
  <div class="form-card" style="margin-bottom:0">
    <h2 style="margin-top:0">Configure Local Browser API Keys</h2>
    <form id="settings-form">
      <div class="form-group">
        <label for="api-openai">OpenAI API Key (Optional browser override for <a href="/brief">Opinion FIRAC Lab</a>)</label>
        <input type="password" id="api-openai" placeholder="sk-..." autocomplete="off">
      </div>

      <div class="form-group">
        <label for="api-claude">Anthropic (Claude) API Key (Optional local study reference)</label>
        <input type="password" id="api-claude" placeholder="sk-ant-..." autocomplete="off">
      </div>

      <div class="form-group">
        <label for="api-gemini">Google Gemini API Key (Optional local study reference)</label>
        <input type="password" id="api-gemini" placeholder="AIza..." autocomplete="off">
      </div>

      <div class="btn-row">
        <button type="submit" class="btn">Save Key Locally (30 Days)</button>
        <button type="button" id="clear-data" class="btn btn-outline">Wipe All Local Keys</button>
      </div>
      <p id="save-status" style="display: none; color: var(--forest); font-family: var(--sans); font-weight: 600; margin-top: 14px; margin-bottom: 0;">
        ✓ API credentials saved to local browser cookies on this device.
      </p>
    </form>
  </div>

  <div class="scholarly-card">
    <div>
      <span class="card-kicker">Academic Research Guardrails</span>
      <h3>Scope of Law-School Study Utilities</h3>
      <ul class="bibliography-list">
        <li>
          <strong>1. Published Judicial Opinions Only:</strong> The <a href="/brief">Opinion FIRAC Lab</a> summarizes public slip opinions and reporter decisions (such as the 100 judicial opinions archived in <a href="/research/"><code>/research/</code></a>) into standard law-school FIRAC notes.
        </li>
        <li>
          <strong>2. Zero Fact-to-Law Evaluation:</strong> Nothing on <code>kaso.law</code> evaluates personal legal claims, selects statutes for a dispute, or drafts court filings.
        </li>
        <li>
          <strong>3. Empirical Hallucination Context:</strong> Even source-grounded models can misstate holdings <a class="cite-pill" href="/research/scholarship/Legal_RAG_Hallucinations.pdf">Magesh et al. 2025 · PDF</a>; all summaries are study aids rather than authoritative legal citations.
        </li>
      </ul>
    </div>
    <div>
      <a class="btn btn-sm btn-outline" href="/brief">Go to Opinion FIRAC Lab →</a>
    </div>
  </div>
</div>

<script>
document.addEventListener("DOMContentLoaded", function() {
  const form = document.getElementById('settings-form');
  const clearBtn = document.getElementById('clear-data');
  const statusMsg = document.getElementById('save-status');

  window.kasoCookies.erase('kaso_username');
  const existingOpenAi = window.kasoCookies.get('kaso_api_openai') || window.kasoCookies.get('kaso_key_openai');
  if (existingOpenAi) document.getElementById('api-openai').value = existingOpenAi;
  if (window.kasoCookies.get('kaso_api_claude')) document.getElementById('api-claude').value = window.kasoCookies.get('kaso_api_claude');
  if (window.kasoCookies.get('kaso_api_gemini')) document.getElementById('api-gemini').value = window.kasoCookies.get('kaso_api_gemini');

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    const openAiVal = document.getElementById('api-openai').value.trim();
    window.kasoCookies.set('kaso_api_openai', openAiVal, 30);
    window.kasoCookies.set('kaso_key_openai', openAiVal, 30);
    window.kasoCookies.set('kaso_api_claude', document.getElementById('api-claude').value.trim(), 30);
    window.kasoCookies.set('kaso_api_gemini', document.getElementById('api-gemini').value.trim(), 30);

    statusMsg.style.display = 'block';
    const dot = document.getElementById('vault-status-dot');
    const label = document.getElementById('vault-status-label');
    if (dot && label && (openAiVal || document.getElementById('api-claude').value.trim() || document.getElementById('api-gemini').value.trim())) {
      dot.classList.add('configured');
      label.textContent = 'API Key (Active)';
    }
    setTimeout(() => { statusMsg.style.display = 'none'; }, 3500);
  });

  clearBtn.addEventListener('click', function() {
    window.kasoCookies.erase('kaso_username');
    window.kasoCookies.erase('kaso_api_openai');
    window.kasoCookies.erase('kaso_key_openai');
    window.kasoCookies.erase('kaso_api_claude');
    window.kasoCookies.erase('kaso_api_gemini');
    form.reset();
    const dot = document.getElementById('vault-status-dot');
    const label = document.getElementById('vault-status-label');
    if (dot && label) {
      dot.classList.remove('configured');
      label.textContent = 'Research API Key';
    }
    alert('All locally stored API keys have been wiped from this browser.');
  });
});
</script>
