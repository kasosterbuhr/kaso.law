---
layout: default
title: Law-School Study Prompts & Frontier Methodology
description: Source-anchored classroom study prompts and empirical jagged-frontier methodology accompanying kaso.law academic research.
---

<style>
  .prompt-hub {
    --ink: #16181d;
    --muted: #5a606d;
    --line: #dcd7cc;
    --panel: #ffffff;
    --panel-soft: #f2efe8;
    --accent: #7c1d26;
    --accent-dark: #5c131a;
    --accent-soft: #f7edee;
    display: grid;
    gap: 22px;
  }

  .prompt-hub p {
    margin: 0;
  }

  .prompt-hero {
    background: var(--panel);
    border: 1px solid var(--line);
    border-top: 3px solid var(--ink);
    padding: 26px 28px;
  }

  .prompt-kicker {
    display: block;
    font-family: var(--sans);
    color: var(--accent);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-bottom: 6px;
  }

  .prompt-hero h1 {
    margin: 6px 0 10px;
  }

  .prompt-lead {
    color: #2d323c;
    max-width: 72ch;
    font-size: 1.1rem;
    line-height: 1.6;
  }

  .prompt-asset-link {
    display: inline-flex;
    align-items: center;
    margin-top: 14px;
    color: var(--accent);
    font-family: var(--sans);
    font-size: 0.9rem;
    font-weight: 600;
    text-decoration: none;
  }

  .prompt-asset-link:hover,
  .prompt-asset-link:focus-visible {
    text-decoration: underline;
  }

  .prompt-actions {
    position: sticky;
    top: 96px;
    z-index: 20;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 12px 16px;
    background: var(--panel);
    border: 1px solid var(--ink);
    box-shadow: 0 4px 16px rgba(22, 24, 29, 0.06);
    font-family: var(--sans);
  }

  .prompt-action,
  .prompt-download {
    appearance: none;
    border-radius: 4px;
    padding: 8px 14px;
    font-family: var(--sans);
    font-size: 0.88rem;
    font-weight: 600;
    cursor: pointer;
    text-decoration: none;
    transition: background-color 0.15s ease, border-color 0.15s ease;
  }

  .prompt-action {
    background: var(--accent);
    border: 1px solid var(--accent);
    color: #ffffff !important;
  }

  .prompt-action:hover,
  .prompt-action:focus-visible {
    background: var(--accent-dark);
    border-color: var(--accent-dark);
  }

  .prompt-download {
    background: var(--panel-soft);
    color: var(--ink) !important;
    border: 1px solid var(--ink);
  }

  .prompt-download:hover {
    border-color: var(--accent);
    color: var(--accent) !important;
  }

  .prompt-status {
    min-height: 1.3rem;
    color: var(--accent);
    font-family: var(--sans);
    font-size: 0.9rem;
    font-weight: 600;
  }

  .prompt-modal[hidden] {
    display: none;
  }

  .prompt-modal {
    position: fixed;
    inset: 0;
    z-index: 1100;
    display: grid;
    place-items: center;
    padding: 24px;
  }

  .prompt-modal-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(22, 24, 29, 0.5);
  }

  .prompt-modal-panel {
    position: relative;
    width: min(760px, 100%);
    display: grid;
    gap: 16px;
    background: #ffffff;
    border: 1px solid var(--ink);
    border-radius: 4px;
    padding: 24px;
    box-shadow: 0 20px 44px rgba(22, 24, 29, 0.22);
    font-family: var(--sans);
  }

  .prompt-modal-panel h2 {
    margin: 0;
    color: var(--ink);
  }

  .prompt-modal-panel p {
    color: var(--muted);
    font-size: 0.94rem;
  }

  .prompt-choice-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 12px;
  }

  .prompt-secondary.prompt-choice {
    display: grid;
    gap: 8px;
    width: 100%;
    min-height: 120px;
    padding: 14px 16px;
    justify-items: start;
    align-content: start;
    text-align: left;
    border-radius: 4px;
  }

  .prompt-choice-title {
    color: var(--ink);
    font-family: var(--serif);
    font-size: 1.05rem;
    font-weight: 600;
    line-height: 1.25;
    white-space: normal;
  }

  .prompt-choice-summary {
    color: var(--muted);
    font-size: 0.88rem;
    font-weight: 400;
    line-height: 1.45;
  }

  .prompt-choice:hover,
  .prompt-choice:focus-visible {
    background: var(--accent-soft);
    border-color: var(--accent);
  }

  .prompt-modal-actions {
    display: flex;
    justify-content: flex-end;
  }

  .prompt-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 16px;
  }

  .prompt-card {
    background: var(--panel);
    border: 1px solid var(--line);
    padding: 20px 22px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .prompt-card h2 {
    margin: 0 0 8px;
    padding-bottom: 0;
    border-bottom: none;
    color: var(--ink);
    font-size: 1.22rem;
  }

  .prompt-tag {
    display: inline-block;
    margin-bottom: 8px;
    font-family: var(--sans);
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.07em;
  }

  .prompt-card p {
    color: var(--muted);
    font-size: 0.96rem;
    line-height: 1.54;
  }

  .prompt-card-footer {
    margin-top: 16px;
  }

  .prompt-secondary {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: var(--panel-soft);
    color: var(--ink) !important;
    border: 1px solid var(--ink);
    border-radius: 4px;
    padding: 7px 13px;
    font-family: var(--sans);
    font-size: 0.86rem;
    font-weight: 600;
    cursor: pointer;
    text-decoration: none !important;
  }

  .prompt-secondary:hover {
    border-color: var(--accent);
    color: var(--accent) !important;
  }

  .prompt-previews {
    display: grid;
    gap: 16px;
  }

  .prompt-preview {
    background: var(--panel);
    border: 1px solid var(--line);
    overflow: hidden;
  }

  .prompt-preview-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 12px;
    align-items: center;
    padding: 14px 18px;
    background: var(--panel-soft);
    border-bottom: 1px solid var(--line);
  }

  .prompt-preview-header h3 {
    margin: 0;
    color: var(--ink);
    font-size: 1.08rem;
  }

  .prompt-preview pre {
    margin: 0;
    padding: 18px;
    background: transparent;
    color: var(--ink);
    font-family: var(--mono);
    font-size: 0.84rem;
    line-height: 1.58;
    white-space: pre-wrap;
    word-break: normal;
  }

  .prompt-steps {
    background: var(--panel);
    border: 1px solid var(--line);
    border-left: 4px solid var(--accent);
    padding: 20px 24px;
  }

  .prompt-steps h2 {
    margin-top: 0;
    border-bottom: none;
    padding-bottom: 0;
  }

  .prompt-steps ol {
    margin: 10px 0 0;
    padding-left: 20px;
  }

  .prompt-steps li + li {
    margin-top: 8px;
  }

  @media (max-width: 640px) {
    .prompt-hero,
    .prompt-card,
    .prompt-steps {
      padding: 18px;
    }

    .prompt-actions {
      position: static;
    }

    .prompt-action,
    .prompt-download,
    .prompt-secondary {
      width: 100%;
      justify-content: center;
      text-align: center;
    }

    .prompt-choice-grid {
      grid-template-columns: 1fr;
    }

    .prompt-secondary.prompt-choice {
      justify-content: stretch;
      justify-items: start;
      text-align: left;
    }
  }
</style>

<div class="prompt-hub">
  <section class="prompt-hero">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px">
      <span class="prompt-kicker" style="margin-bottom:0">Law-School Classroom Study · Jagged-Frontier Methodology</span>
      <span class="sim-badge">SIMULATION / FICTIONAL DATA ONLY</span>
    </div>
    <h1>Law-School Study Prompts &amp; Source-Anchoring Protocols</h1>
    <p class="prompt-lead">
      Controlled experiments demonstrate that structured AI prompts raise speed and compress baseline variance when tasks stay anchored to supplied academic readings <a class="cite-pill" href="/research/scholarship/ARTICLE_%20Lawyering%20in%20the%20Age%20of%20Artificial%20Intelligence_109%20Minn.%20L.%20Rev.%20147.Pdf">Choi et al. 2024 · PDF</a>, whereas open-ended legal queries cross the jagged frontier into hallucination <a class="cite-pill" href="/research/scholarship/SSRN-id4573321.pdf">Dell'Acqua et al. 2023 · PDF</a> <a class="cite-pill" href="/research/scholarship/Hallucinations_JLA.pdf">Dahl et al. 2024 · PDF</a>. All templates below are strictly for law-school course readings and published opinions—not real-world dispute advice or court filings.
    </p>
    <a class="prompt-asset-link" href="/assets/library/prompt-library.json" target="_blank" rel="noreferrer">
      Inspect Machine-Readable Prompt Specification (<code>prompt-library.json</code>) ↗
    </a>
  </section>

  <section class="prompt-actions" aria-label="Quick prompt actions">
    <button class="prompt-action" type="button" data-copy-key="firac">Copy FIRAC</button>
    <button class="prompt-action" type="button" data-copy-key="nlm">Copy NLM</button>
    <button class="prompt-action" type="button" data-copy-key="voice">DRQ MyVoice</button>
    <button class="prompt-action" type="button" data-copy-key="justiceDetail">Justice-detail</button>
    <button class="prompt-action" type="button" data-copy-key="evidenceExpert">Evidence Expert</button>
    <a class="prompt-action" href="/brief">AI FIRAC</a>
    <a class="prompt-download" href="/assets/downloads/BriefTemplate.txt" download>Download Brief Template</a>
  </section>

  <div class="prompt-status" id="prompt-status" aria-live="polite"></div>

  <div class="prompt-modal" id="firac-subject-modal" hidden>
    <div class="prompt-modal-backdrop" data-dismiss-modal="true"></div>
    <div class="prompt-modal-panel" role="dialog" aria-modal="true" aria-labelledby="firac-subject-title">
      <div>
        <h2 id="firac-subject-title">Choose a FIRAC class</h2>
        <p>
          Pick the course once, and the copied FIRAC prompt will drop in the right class language automatically.
        </p>
      </div>
      <div class="prompt-choice-grid" id="firac-subject-options"></div>
      <div class="prompt-modal-actions">
        <button class="prompt-secondary" type="button" data-dismiss-modal="true">Cancel</button>
      </div>
    </div>
  </div>

  <div class="prompt-modal" id="nlm-focus-modal" hidden>
    <div class="prompt-modal-backdrop" data-dismiss-modal="true"></div>
    <div class="prompt-modal-panel" role="dialog" aria-modal="true" aria-labelledby="nlm-focus-title">
      <div>
        <h2 id="nlm-focus-title">Choose a doctrinal focus</h2>
        <p>
          Pick the doctrinal lens you want before copying, so the NotebookLM prompt is ready to paste without editing.
        </p>
      </div>
      <div class="prompt-choice-grid" id="nlm-focus-options"></div>
      <div class="prompt-modal-actions">
        <button class="prompt-secondary" type="button" data-dismiss-modal="true">Cancel</button>
      </div>
    </div>
  </div>

  <div class="prompt-modal" id="voice-style-modal" hidden>
    <div class="prompt-modal-backdrop" data-dismiss-modal="true"></div>
    <div class="prompt-modal-panel" role="dialog" aria-modal="true" aria-labelledby="voice-style-title">
      <div>
        <h2 id="voice-style-title">Choose a DRQ style</h2>
        <p>
          Pick the prompt style you want before copying, so your directed-question workflow is already shaped for the class moment you are in.
        </p>
      </div>
      <div class="prompt-choice-grid" id="voice-style-options"></div>
      <div class="prompt-modal-actions">
        <button class="prompt-secondary" type="button" data-dismiss-modal="true">Cancel</button>
      </div>
    </div>
  </div>

  <section class="prompt-grid">
    <article class="prompt-card">
      <span class="prompt-tag">FIRAC</span>
      <h2>Brief One Opinion</h2>
      <p>
        Use this when you want one clean case brief from a single uploaded opinion, with no embedded citations and a format that pastes cleanly into Word.
      </p>
      <div class="prompt-card-footer">
        <button class="prompt-secondary" type="button" data-copy-key="firac">Copy Prompt</button>
      </div>
    </article>

    <article class="prompt-card">
      <span class="prompt-tag">NotebookLM</span>
      <h2>Generic NLM</h2>
      <p>
        Use this when you drop in a whole reading packet and want a start-to-finish doctrinal walkthrough that follows the casebook's order and surfaces facts, doctrine, and classroom nuance.
      </p>
      <div class="prompt-card-footer">
        <button class="prompt-secondary" type="button" data-copy-key="nlm">Copy Prompt</button>
      </div>
    </article>

    <article class="prompt-card">
      <span class="prompt-tag">Directed Qs</span>
      <h2>Your Voice</h2>
      <p>
        Use this when you need answers to directed reading questions in a casual but intelligent tone that sounds like you, while still grounding the response in the assigned rules and materials.
      </p>
      <div class="prompt-card-footer">
        <button class="prompt-secondary" type="button" data-copy-key="voice">Copy Prompt</button>
      </div>
    </article>

    <article class="prompt-card">
      <span class="prompt-tag">Justice Detail</span>
      <h2>Justice-by-Justice Colloquy</h2>
      <p>
        Use this when you want a compact justice-by-justice read on one assigned case, with the key colloquy heavily emphasized and the output trimmed for fast class-prep review.
      </p>
      <div class="prompt-card-footer">
        <button class="prompt-secondary" type="button" data-copy-key="justiceDetail">Copy Prompt</button>
      </div>
    </article>

    <article class="prompt-card">
      <span class="prompt-tag">Evidence Hypo</span>
      <h2>Evidence Course Hypothetical</h2>
      <p>
        Academic classroom template for analyzing an assigned law-school Evidence casebook hypothetical under the Federal Rules of Evidence and Advisory Committee Notes.
      </p>
      <div class="prompt-card-footer">
        <button class="prompt-secondary" type="button" data-copy-key="evidenceExpert">Copy Prompt</button>
      </div>
    </article>

    <article class="prompt-card">
      <span class="prompt-tag">Opinion Study</span>
      <h2>Opinion FIRAC Study Lab</h2>
      <p>
        Summarize a published judicial opinion PDF or public reporter citation into a standard law-school FIRAC study brief using the interactive lab.
      </p>
      <div class="prompt-card-footer">
        <a class="prompt-secondary" href="/brief">Open Lab</a>
      </div>
    </article>
  </section>

  <section class="prompt-previews">
    <article class="prompt-preview">
      <div class="prompt-preview-header">
        <h3>FIRAC This Opinion</h3>
        <button class="prompt-secondary" type="button" data-copy-key="firac">Copy Prompt</button>
      </div>
      <pre id="preview-firac"></pre>
    </article>

    <article class="prompt-preview">
      <div class="prompt-preview-header">
        <h3>NLM Generic</h3>
        <button class="prompt-secondary" type="button" data-copy-key="nlm">Copy Prompt</button>
      </div>
      <pre id="preview-nlm"></pre>
    </article>

    <article class="prompt-preview">
      <div class="prompt-preview-header">
        <h3>Answer Directed Questions In My Voice</h3>
        <button class="prompt-secondary" type="button" data-copy-key="voice">Copy Prompt</button>
      </div>
      <pre id="preview-voice"></pre>
    </article>

    <article class="prompt-preview">
      <div class="prompt-preview-header">
        <h3>Justice-detail for 44 Liquormart</h3>
        <button class="prompt-secondary" type="button" data-copy-key="justiceDetail">Copy Prompt</button>
      </div>
      <pre id="preview-justiceDetail"></pre>
    </article>

    <article class="prompt-preview">
      <div class="prompt-preview-header">
        <h3>Evidence Class Analysis</h3>
        <button class="prompt-secondary" type="button" data-copy-key="evidenceExpert">Copy Prompt</button>
      </div>
      <pre id="preview-evidenceExpert"></pre>
    </article>
  </section>

  <section class="prompt-steps">
    <h2>How To Use It</h2>
    <ol>
      <li>Drop your opinion, textbook pages, or reading packet into the AI tool you want to use.</li>
      <li>Click the matching button on this page to copy the prompt.</li>
      <li>Paste it into your chat window and run it as-is or lightly customize the bracketed placeholders.</li>
      <li>Download the brief template when you want the fuller case-brief structure on hand outside the page.</li>
    </ol>
  </section>
</div>

<script>
  document.addEventListener("DOMContentLoaded", async function () {
    const promptLibraryUrl = "/assets/library/prompt-library.json";

    const status = document.getElementById("prompt-status");
    const firacModal = document.getElementById("firac-subject-modal");
    const firacSubjectOptions = document.getElementById("firac-subject-options");
    const nlmModal = document.getElementById("nlm-focus-modal");
    const nlmFocusOptions = document.getElementById("nlm-focus-options");
    const voiceModal = document.getElementById("voice-style-modal");
    const voiceStyleOptions = document.getElementById("voice-style-options");
    const previewIds = {
      firac: "preview-firac",
      nlm: "preview-nlm",
      voice: "preview-voice",
      justiceDetail: "preview-justiceDetail",
      evidenceExpert: "preview-evidenceExpert",
    };
    const prompts = {
      firac: "",
      nlm: "",
      voice: "",
      justiceDetail: "",
      evidenceExpert: "",
    };
    let activeFiracButton = null;
    let activeNlmButton = null;
    let activeVoiceButton = null;
    let firacSubjects = [];
    let nlmFocuses = [];
    let voiceStyles = [];
    let firacBasePrompt = "";
    let nlmBasePrompt = "";

    function assertString(value) {
      return typeof value === "string" ? value : "";
    }

    async function loadPromptLibrary() {
      const response = await fetch(promptLibraryUrl, {
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Prompt library request failed.");
      }

      return response.json();
    }

    function buildFiracPrompt(subject) {
      return firacBasePrompt
        .replace("__COURSE_NAME__", subject.label)
        .replace("__COURSE_FOCUS__", subject.focus);
    }

    function buildNlmPrompt(focus) {
      return nlmBasePrompt.replace("__DOCTRINAL_FOCUS__", focus.focus);
    }

    function setFiracPreview(subject) {
      prompts.firac = buildFiracPrompt(subject);
      const target = document.getElementById(previewIds.firac);
      if (target) {
        target.textContent = prompts.firac;
      }
    }

    function setNlmPreview(focus) {
      prompts.nlm = buildNlmPrompt(focus);
      const target = document.getElementById(previewIds.nlm);
      if (target) {
        target.textContent = prompts.nlm;
      }
    }

    function setVoicePreview(style) {
      prompts.voice = style && style.prompt ? style.prompt : "";
      const target = document.getElementById(previewIds.voice);
      if (target) {
        target.textContent = prompts.voice;
      }
    }

    function openFiracModal(button) {
      activeFiracButton = button;

      if (firacModal) {
        firacModal.hidden = false;
      }

      if (status) {
        status.textContent = "Choose a class for the FIRAC prompt.";
      }
    }

    function closeFiracModal() {
      if (firacModal) {
        firacModal.hidden = true;
      }

      activeFiracButton = null;
    }

    function openNlmModal(button) {
      activeNlmButton = button;

      if (nlmModal) {
        nlmModal.hidden = false;
      }

      if (status) {
        status.textContent = "Choose a doctrinal focus for the NotebookLM prompt.";
      }
    }

    function closeNlmModal() {
      if (nlmModal) {
        nlmModal.hidden = true;
      }

      activeNlmButton = null;
    }

    function openVoiceModal(button) {
      activeVoiceButton = button;

      if (voiceModal) {
        voiceModal.hidden = false;
      }

      if (status) {
        status.textContent = "Choose a DRQ prompt style.";
      }
    }

    function closeVoiceModal() {
      if (voiceModal) {
        voiceModal.hidden = true;
      }

      activeVoiceButton = null;
    }

    async function copyPromptText(prompt, button, statusLabel) {
      if (!prompt) {
        return;
      }

      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(prompt);
        } else {
          const helper = document.createElement("textarea");
          helper.value = prompt;
          helper.setAttribute("readonly", "");
          helper.style.position = "absolute";
          helper.style.left = "-9999px";
          document.body.appendChild(helper);
          helper.select();
          document.execCommand("copy");
          document.body.removeChild(helper);
        }

        if (status) {
          status.textContent = statusLabel + " copied to clipboard.";
        }

        const originalText = button.textContent;
        button.textContent = "Copied";
        window.setTimeout(function () {
          button.textContent = originalText;
        }, 1400);
      } catch (error) {
        if (status) {
          status.textContent = "Clipboard copy failed in this browser. You can still copy from the prompt preview below.";
        }
      }
    }

    async function copyPrompt(key, button) {
      if (key === "firac") {
        if (!firacSubjects.length) {
          if (status) {
            status.textContent = "The shared prompt library is not available right now.";
          }
          return;
        }
        openFiracModal(button);
        return;
      }

      if (key === "nlm") {
        if (!nlmFocuses.length) {
          if (status) {
            status.textContent = "The shared prompt library is not available right now.";
          }
          return;
        }
        openNlmModal(button);
        return;
      }

      if (key === "voice") {
        if (!voiceStyles.length) {
          if (status) {
            status.textContent = "The shared prompt library is not available right now.";
          }
          return;
        }
        openVoiceModal(button);
        return;
      }

      await copyPromptText(prompts[key], button, button.textContent.replace("Copy ", ""));
    }

    function buildChoiceOption(title, summary) {
      return (
        '<span class="prompt-choice-title">' +
        title +
        '</span><span class="prompt-choice-summary">' +
        summary +
        "</span>"
      );
    }

    try {
      if (status) {
        status.textContent = "Loading shared prompt library...";
      }

      const library = await loadPromptLibrary();
      const courses = Array.isArray(library.courses) ? library.courses : [];
      const generalFocus = library.notebooklm && library.notebooklm.generalFocus ? library.notebooklm.generalFocus : null;
      const voiceLibrary = library.voice || {};
      const voiceStyleList = Array.isArray(voiceLibrary.styles) ? voiceLibrary.styles : [];
      const defaultVoiceStyleId = assertString(voiceLibrary.defaultStyleId);

      firacBasePrompt = assertString(library.firac && library.firac.basePrompt);
      nlmBasePrompt = assertString(library.notebooklm && library.notebooklm.basePrompt);
      prompts.justiceDetail = assertString(library.justiceDetail && library.justiceDetail.prompt);
      prompts.evidenceExpert = assertString(library.evidenceExpert && library.evidenceExpert.prompt);

      firacSubjects = courses.map((course) => ({
        id: course.id,
        label: course.label,
        summary: course.firacSummary,
        focus: course.firacFocus,
      }));

      nlmFocuses = [];
      if (generalFocus) {
        nlmFocuses.push({
          id: generalFocus.id,
          label: generalFocus.label,
          summary: generalFocus.summary,
          focus: generalFocus.focus,
        });
      }
      courses.forEach((course) => {
        nlmFocuses.push({
          id: course.id,
          label: course.label,
          summary: course.nlmSummary,
          focus: course.nlmFocus,
        });
      });

      voiceStyles = voiceStyleList
        .map((style) => ({
          id: style.id,
          label: style.label,
          summary: style.summary,
          prompt: assertString(style.prompt),
        }))
        .filter((style) => style.id && style.label && style.summary && style.prompt);

      if (!firacBasePrompt || !nlmBasePrompt || !prompts.justiceDetail || !prompts.evidenceExpert || !firacSubjects.length || !nlmFocuses.length || !voiceStyles.length) {
        throw new Error("Prompt library is missing required content.");
      }

      setFiracPreview(firacSubjects[0]);
      setNlmPreview(nlmFocuses[0]);
      setVoicePreview(
        voiceStyles.find((style) => style.id === defaultVoiceStyleId) || voiceStyles[0]
      );

      Object.entries(previewIds).forEach(([key, id]) => {
        if (key === "firac" || key === "nlm") {
          return;
        }

        const target = document.getElementById(id);
        if (target) {
          target.textContent = prompts[key];
        }
      });

      if (firacSubjectOptions) {
        firacSubjects.forEach((subject) => {
          const option = document.createElement("button");
          option.type = "button";
          option.className = "prompt-secondary prompt-choice";
          option.innerHTML = buildChoiceOption(subject.label, subject.summary);
          option.addEventListener("click", async function () {
            const sourceButton = activeFiracButton || option;
            setFiracPreview(subject);
            closeFiracModal();
            await copyPromptText(buildFiracPrompt(subject), sourceButton, subject.label + " FIRAC");
          });
          firacSubjectOptions.appendChild(option);
        });
      }

      if (nlmFocusOptions) {
        nlmFocuses.forEach((focus) => {
          const option = document.createElement("button");
          option.type = "button";
          option.className = "prompt-secondary prompt-choice";
          option.innerHTML = buildChoiceOption(focus.label, focus.summary);
          option.addEventListener("click", async function () {
            const sourceButton = activeNlmButton || option;
            setNlmPreview(focus);
            closeNlmModal();
            await copyPromptText(buildNlmPrompt(focus), sourceButton, focus.label + " NLM");
          });
          nlmFocusOptions.appendChild(option);
        });
      }

      if (voiceStyleOptions) {
        voiceStyles.forEach((style) => {
          const option = document.createElement("button");
          option.type = "button";
          option.className = "prompt-secondary prompt-choice";
          option.innerHTML = buildChoiceOption(style.label, style.summary);
          option.addEventListener("click", async function () {
            const sourceButton = activeVoiceButton || option;
            setVoicePreview(style);
            closeVoiceModal();
            await copyPromptText(style.prompt, sourceButton, style.label);
          });
          voiceStyleOptions.appendChild(option);
        });
      }

      if (status) {
        status.textContent = "Choose a prompt to copy.";
      }
    } catch (error) {
      if (status) {
        status.textContent = "The shared prompt library could not be loaded.";
      }
    }

    document.querySelectorAll("[data-dismiss-modal]").forEach((button) => {
      button.addEventListener("click", function () {
        closeFiracModal();
        closeNlmModal();
        closeVoiceModal();
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && firacModal && !firacModal.hidden) {
        closeFiracModal();
      }

      if (event.key === "Escape" && nlmModal && !nlmModal.hidden) {
        closeNlmModal();
      }

      if (event.key === "Escape" && voiceModal && !voiceModal.hidden) {
        closeVoiceModal();
      }
    });

    document.querySelectorAll("[data-copy-key]").forEach((button) => {
      button.addEventListener("click", function () {
        copyPrompt(button.getAttribute("data-copy-key"), button);
      });
    });
  });
</script>
