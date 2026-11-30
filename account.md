---
layout: default
title: Client-Side API Key Vault & Local Data Governance
permalink: /account
description: Configure local browser-stored API keys for KasO Law tools with zero server-side storage.
---

<div class="essay-prose">
  <span class="eyebrow">Local-First Credentials &amp; Work-Product Hygiene</span>
  <h1>Client-Side API Key Vault</h1>
  <p class="lead-dek">
    KasO Law has no user accounts, no backend database, and no server-side logging of your legal research. Credentials configured below are stored strictly as local cookies inside this browser and transmitted directly from your device to the model provider.
  </p>
</div>

<div class="policy-banner">
  <p>
    <strong>Why Local BYOK Matters for <em>Pro Se</em> Litigants:</strong> Courts enforce protective orders prohibiting parties from pasting confidential discovery into free consumer chatbot tiers that train on user inputs <a class="cite-pill" href="/research/cases/ai-procedure-privacy-and-liability/gov.uscourts.cod.245077.65.0_2.pdf">Morgan v. V2X D. Colo. 2026 · PDF</a> <a class="cite-pill" href="/research/cases/counsel-ai-sanctions/State%20v.%20Coleman.pdf">State v. Coleman 2026 · PDF</a>. Direct API requests sent via our <a href="/brief">FIRAC Lab</a> pass <code>store: false</code> using your own API account. Never save keys on a shared public or library computer.
  </p>
</div>

<div class="scholarly-grid-2">
  <div class="form-card" style="margin-bottom:0">
    <h2 style="margin-top:0">Configure Local Session &amp; API Keys</h2>
    <form id="settings-form">
      <div class="form-group">
        <label for="user-name">Local Researcher / Litigant Label (Optional)</label>
        <input type="text" id="user-name" placeholder="e.g., J. Doe (stored locally only)">
      </div>

      <div class="form-group">
        <label for="api-openai">OpenAI API Key (Powers the <a href="/brief">Source-Grounded FIRAC Lab</a>)</label>
        <input type="password" id="api-openai" placeholder="sk-...">
      </div>

      <div class="form-group">
        <label for="api-claude">Anthropic (Claude) API Key (Local Reference Vault)</label>
        <input type="password" id="api-claude" placeholder="sk-ant-...">
      </div>

      <div class="form-group">
        <label for="api-gemini">Google Gemini API Key (Local Reference Vault)</label>
        <input type="password" id="api-gemini" placeholder="AIza...">
      </div>

      <div class="btn-row">
        <button type="submit" class="btn">Save Locally (30 Days)</button>
        <button type="button" id="clear-data" class="btn btn-outline">Wipe All Local Keys</button>
      </div>
      <p id="save-status" style="display: none; color: var(--forest); font-family: var(--sans); font-weight: 600; margin-top: 14px; margin-bottom: 0;">
        ✓ Credentials saved to local browser cookies on this device.
      </p>
    </form>
  </div>

  <div class="scholarly-card">
    <div>
      <span class="card-kicker">Security &amp; Verification Checklist</span>
      <h3>Before Running AI on Your Case File</h3>
      <ul class="bibliography-list">
        <li>
          <strong>1. Check Protective Orders First:</strong> Even when using direct API keys, confirm whether any stipulated protective order in your case restricts uploading opposing-party confidential documents to external AI endpoints <a class="cite-pill" href="/research/cases/ai-procedure-privacy-and-liability/gov.uscourts.cod.245077.65.0_2.pdf">Morgan v. V2X · PDF</a>.
        </li>
        <li>
          <strong>2. Ground Prompts in Primary PDFs:</strong> Upload the actual slip opinion or rule PDF into the <a href="/brief">FIRAC Lab</a> rather than asking a model to recall citations from memory <a class="cite-pill" href="/research/scholarship/Hallucinations_JLA.pdf">Dahl et al. 2024 · PDF</a>.
        </li>
        <li>
          <strong>3. Verify Every Citation Independently:</strong> Under <a href="/research/rules-and-orders/USCS%20Fed%20Rules%20Civ%20Proc%20R%2011_%20Part%201%20of%204.Pdf">Fed. R. Civ. P. 11</a>, <a href="/research/rules-and-orders/K.S.A.%20_%2060-211.Pdf">K.S.A. § 60-211</a>, and <a href="/research/rules-and-orders/Standing%20Order%2026-01%20Use%20of%20AI.pdf">D. Kan. Standing Order 26-01</a>, you remain personally responsible for every citation and quotation in any paper you sign.
        </li>
      </ul>
    </div>
    <div>
      <a class="btn btn-sm btn-outline" href="/brief">Go to FIRAC Lab →</a>
    </div>
  </div>
</div>

<script>
document.addEventListener("DOMContentLoaded", function() {
  const form = document.getElementById('settings-form');
  const clearBtn = document.getElementById('clear-data');
  const statusMsg = document.getElementById('save-status');

  const existingOpenAi = window.kasoCookies.get('kaso_api_openai') || window.kasoCookies.get('kaso_key_openai');
  if (window.kasoCookies.get('kaso_username')) document.getElementById('user-name').value = window.kasoCookies.get('kaso_username');
  if (existingOpenAi) document.getElementById('api-openai').value = existingOpenAi;
  if (window.kasoCookies.get('kaso_api_claude')) document.getElementById('api-claude').value = window.kasoCookies.get('kaso_api_claude');
  if (window.kasoCookies.get('kaso_api_gemini')) document.getElementById('api-gemini').value = window.kasoCookies.get('kaso_api_gemini');

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    const openAiVal = document.getElementById('api-openai').value.trim();
    window.kasoCookies.set('kaso_username', document.getElementById('user-name').value.trim(), 30);
    window.kasoCookies.set('kaso_api_openai', openAiVal, 30);
    window.kasoCookies.set('kaso_key_openai', openAiVal, 30);
    window.kasoCookies.set('kaso_api_claude', document.getElementById('api-claude').value.trim(), 30);
    window.kasoCookies.set('kaso_api_gemini', document.getElementById('api-gemini').value.trim(), 30);

    statusMsg.style.display = 'block';
    const dot = document.getElementById('vault-status-dot');
    const label = document.getElementById('vault-status-label');
    if (dot && label && (openAiVal || document.getElementById('api-claude').value.trim() || document.getElementById('api-gemini').value.trim())) {
      dot.classList.add('configured');
      label.textContent = 'Key Vault (Active)';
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
      label.textContent = 'Local Key Vault';
    }
    alert('All locally stored credentials have been wiped from this browser.');
  });
});
</script>
