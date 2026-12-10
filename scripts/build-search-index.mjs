#!/usr/bin/env node
/**
 * scripts/build-search-index.mjs
 * Zero-dependency full-text indexer for kaso.law:
 *   - All HTML & Markdown site routes
 *   - All 150 local PDFs (including PDF 1.5 /ObjStm object streams, /FlateDecode, and /ToUnicode CMaps)
 *   - All 120 canonical empirical-pyramid dispute archetypes (assets/data/cases-120.json)
 *
 * Run periodically whenever PDFs, HTML pages, or case scenarios are added/updated:
 *   node scripts/build-search-index.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const OUT_FILE = path.join(ROOT, 'assets', 'data', 'search-index.json');
const MAX_PDF_TEXT_CHARS = 12000;
const MAX_PAGE_TEXT_CHARS = 16000;

function walkFiles(dir, exts, out = []) {
  for (const ent of fs.readdirSync(dir, {withFileTypes: true})) {
    if (['.git', '_site', 'node_modules', '.jekyll-cache', 'scratch'].includes(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(full, exts, out);
    else if (exts.has(path.extname(ent.name).toLowerCase())) out.push(full);
  }
  return out;
}

function cleanText(str) {
  return String(str || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\uFFFD]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodePdfLiteral(raw) {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const nxt = raw[++i];
    if (nxt === undefined) break;
    if (nxt === 'n') out += '\n';
    else if (nxt === 'r') out += '\r';
    else if (nxt === 't') out += '\t';
    else if (nxt === 'b' || nxt === 'f') out += ' ';
    else if (nxt === '(' || nxt === ')' || nxt === '\\') out += nxt;
    else if (/[0-7]/.test(nxt)) {
      let oct = nxt;
      if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) oct += raw[++i];
      if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) oct += raw[++i];
      const code = parseInt(oct, 8);
      if (code >= 32) out += String.fromCharCode(code);
    } else if (nxt === '\r' && raw[i + 1] === '\n') {
      i++;
    } else if (nxt !== '\n' && nxt !== '\r') {
      out += nxt;
    }
  }
  return out;
}

function parseToUnicodeCMap(src) {
  const map = new Map();
  let hexLen = 2;

  const bfCharRe = /beginbfchar([\s\S]*?)endbfchar/g;
  let cm;
  while ((cm = bfCharRe.exec(src))) {
    for (const p of cm[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      hexLen = p[1].length;
      const code = parseInt(p[1], 16);
      let s = '';
      for (let i = 0; i < p[2].length; i += 4) {
        const cp = parseInt(p[2].slice(i, i + 4), 16);
        if (cp >= 32) s += String.fromCodePoint(cp);
      }
      map.set(code, s);
    }
  }

  const bfRangeRe = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((cm = bfRangeRe.exec(src))) {
    const body = cm[1];
    // Form 1: <lo> <hi> <dst>
    for (const r of body.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      hexLen = r[1].length;
      const a = parseInt(r[1], 16), b = parseInt(r[2], 16);
      const dstHex = r[3];
      if (dstHex.length <= 4) {
        const dst = parseInt(dstHex, 16);
        for (let c = a; c <= b && (c - a) < 512; c++) {
          const cp = dst + (c - a);
          if (cp >= 32 && cp <= 0x10FFFF && !(cp >= 0xD800 && cp <= 0xDFFF)) {
            map.set(c, String.fromCodePoint(cp));
          }
        }
      } else {
        let baseStr = '';
        for (let i = 0; i + 4 <= dstHex.length; i += 4) {
          const cp = parseInt(dstHex.slice(i, i + 4), 16);
          if (cp >= 32 && !(cp >= 0xD800 && cp <= 0xDFFF)) baseStr += String.fromCodePoint(cp);
        }
        if (baseStr) map.set(a, baseStr);
      }
    }
    // Form 2: <lo> <hi> [<d1> <d2> ...]
    for (const r of body.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([^\]]+)\]/g)) {
      hexLen = r[1].length;
      const a = parseInt(r[1], 16), b = parseInt(r[2], 16);
      const items = [...r[3].matchAll(/<([0-9A-Fa-f]+)>/g)].map(x => x[1]);
      for (let k = 0; k < items.length && (a + k) <= b; k++) {
        let s = '';
        for (let i = 0; i + 4 <= items[k].length; i += 4) {
          const cp = parseInt(items[k].slice(i, i + 4), 16);
          if (cp >= 32 && !(cp >= 0xD800 && cp <= 0xDFFF)) s += String.fromCodePoint(cp);
        }
        if (s) map.set(a + k, s);
      }
    }
  }

  return {map, hexLen};
}

function extractPdfText(filePath) {
  const raw = fs.readFileSync(filePath).toString('latin1');
  const objs = new Map();
  const objRe = /(\d+)\s+\d+\s+obj\b([\s\S]*?)endobj/g;
  let m;

  while ((m = objRe.exec(raw))) {
    const id = Number(m[1]);
    const body = m[2];
    let stream = null;
    const sm = body.match(/stream(?:\r\n|\r|\n)([\s\S]*?)(?:\r\n|\r|\n)?endstream/);
    const dict = sm ? body.slice(0, sm.index) : body;
    if (sm) {
      if (/\/FlateDecode/.test(dict)) {
        try {
          stream = zlib.inflateSync(Buffer.from(sm[1], 'latin1')).toString('latin1');
        } catch {
          try {
            stream = zlib.inflateRawSync(Buffer.from(sm[1], 'latin1')).toString('latin1');
          } catch {
            stream = null;
          }
        }
      } else if (!/\/DCTDecode|\/JPXDecode|\/JBIG2Decode|\/CCITTFaxDecode/.test(dict)) {
        stream = sm[1];
      }
    }
    objs.set(id, {dict, stream});
  }

  // Unpack PDF 1.5 compressed /ObjStm streams
  for (const o of [...objs.values()]) {
    if (!/\/Type\s*\/ObjStm\b/.test(o.dict) || !o.stream) continue;
    const nMatch = o.dict.match(/\/N\s+(\d+)/);
    const firstMatch = o.dict.match(/\/First\s+(\d+)/);
    if (!nMatch || !firstMatch) continue;
    const n = Number(nMatch[1]);
    const first = Number(firstMatch[1]);
    const header = o.stream.slice(0, first).trim().split(/\s+/);
    const data = o.stream.slice(first);
    for (let i = 0; i < n && (i * 2 + 1) < header.length; i++) {
      const subId = Number(header[i * 2]);
      const off = Number(header[i * 2 + 1]);
      const nextOff = (i + 1 < n && ((i + 1) * 2 + 1) < header.length) ? Number(header[(i + 1) * 2 + 1]) : data.length;
      if (!objs.has(subId)) {
        objs.set(subId, {dict: data.slice(off, nextOff), stream: null});
      }
    }
  }

  // Map font objects -> ToUnicode CMap
  const fontCMaps = new Map();
  for (const [id, o] of objs) {
    const tu = o.dict.match(/\/ToUnicode\s+(\d+)\s+\d+\s+R/);
    if (tu) {
      const target = objs.get(Number(tu[1]));
      if (target && target.stream) {
        fontCMaps.set(id, parseToUnicodeCMap(target.stream));
      }
    }
  }

  const resolveFontsFromResources = (resDict, depth = 0) => {
    const fMap = new Map();
    if (!resDict || depth > 2) return fMap;
    let resolvedRes = resDict;
    const resRef = resDict.match(/\/Resources\s+(\d+)\s+\d+\s+R/);
    if (resRef && objs.get(Number(resRef[1]))) {
      resolvedRes = objs.get(Number(resRef[1])).dict;
    }
    let fontBlock = null;
    const directFont = resolvedRes.match(/\/Font\s*<<([\s\S]*?)>>/);
    if (directFont) fontBlock = directFont[1];
    else {
      const fontRef = resolvedRes.match(/\/Font\s+(\d+)\s+\d+\s+R/);
      if (fontRef && objs.get(Number(fontRef[1]))) fontBlock = objs.get(Number(fontRef[1])).dict;
    }
    if (fontBlock) {
      for (const fm of fontBlock.matchAll(/\/([A-Za-z0-9_.+-]+)\s+(\d+)\s+\d+\s+R/g)) {
        const cm = fontCMaps.get(Number(fm[2]));
        if (cm) fMap.set(fm[1], cm);
      }
    }
    return fMap;
  };

  let extracted = '';
  const parseContentStream = (streamStr, fMap) => {
    if (!streamStr) return;
    let curFont = null;
    for (const bt of streamStr.matchAll(/BT\b([\s\S]*?)ET\b/g)) {
      const blk = bt[1];
      const tokRe = /\/([A-Za-z0-9_.+-]+)\s+[\d.-]+\s+Tf|<([0-9A-Fa-f]+)>|\(((?:\\.|[^\\)])*)\)/g;
      let tm;
      while ((tm = tokRe.exec(blk))) {
        if (tm[1]) {
          curFont = fMap.get(tm[1]) || null;
        } else if (tm[2] !== undefined) {
          const hx = tm[2];
          if (curFont && curFont.map.size) {
            const step = curFont.hexLen || 2;
            for (let i = 0; i < hx.length; i += step) {
              const code = parseInt(hx.slice(i, i + step), 16);
              extracted += curFont.map.get(code) ?? ' ';
            }
          } else {
            for (let i = 0; i < hx.length; i += 2) {
              const code = parseInt(hx.slice(i, i + 2), 16);
              if (code >= 32 && code < 127) extracted += String.fromCharCode(code);
            }
          }
        } else if (tm[3] !== undefined) {
          extracted += decodePdfLiteral(tm[3]);
        }
      }
      extracted += ' ';
      if (extracted.length > MAX_PDF_TEXT_CHARS * 1.4) break;
    }
  };

  let pageCount = 0;
  for (const o of objs.values()) {
    if (!/\/Type\s*\/Page\b(?!s)/.test(o.dict)) continue;
    pageCount++;
    const fMap = resolveFontsFromResources(o.dict);
    const cRefs = [];
    const arr = o.dict.match(/\/Contents\s*\[([\s\S]*?)\]/);
    if (arr) {
      for (const r of arr[1].matchAll(/(\d+)\s+\d+\s+R/g)) cRefs.push(Number(r[1]));
    } else {
      const sr = o.dict.match(/\/Contents\s+(\d+)\s+\d+\s+R/);
      if (sr) cRefs.push(Number(sr[1]));
    }
    for (const cid of cRefs) {
      const cObj = objs.get(cid);
      if (cObj && cObj.stream) parseContentStream(cObj.stream, fMap);
      if (extracted.length > MAX_PDF_TEXT_CHARS * 1.4) break;
    }
    if (extracted.length > MAX_PDF_TEXT_CHARS * 1.4) break;
  }

  // Fallback for PDFs whose streams weren't linked directly from /Page dicts
  if (extracted.trim().length < 80) {
    const emptyFontMap = new Map();
    for (const o of objs.values()) {
      if (o.stream && /\bBT\b/.test(o.stream) && /\bET\b/.test(o.stream)) {
        parseContentStream(o.stream, emptyFontMap);
        if (extracted.length > MAX_PDF_TEXT_CHARS * 1.4) break;
      }
    }
  }

  return {
    pages: pageCount,
    text: cleanText(extracted).slice(0, MAX_PDF_TEXT_CHARS)
  };
}

function stripMarkup(raw) {
  return cleanText(
    raw
      .replace(/^---[\s\S]*?---/, ' ')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/\{\%[\s\S]*?\%\}/g, ' ')
      .replace(/\{\{[\s\S]*?\}\}/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#8212;|&mdash;/g, '—')
  ).slice(0, MAX_PAGE_TEXT_CHARS);
}

// 1. Load catalog metadata for matching
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'research', 'catalog.json'), 'utf8'));
const catalogByUrl = new Map();
for (const item of catalog.items) {
  if (item.pdf_url) catalogByUrl.set(item.pdf_url.toLowerCase(), item);
  for (const alt of item.alt_pdfs || []) {
    catalogByUrl.set(String(alt).toLowerCase(), item);
  }
}

const ANCHOR_PAPER_META = {
  '/econ/papers/beyond-access-to-justice.pdf': {
    title: 'Beyond Access to Justice: Artificial Intelligence and the Evolving Economics of Pro Se Litigation',
    citation: 'Kas Osterbuhr · Washburn University School of Law Seminar Paper (Fall 2026)',
    category: 'Anchor Seminar Paper',
    year: 2026,
    summary: 'Full seminar paper modeling capability surfaces C(H,A), transaction-cost retainers, Priest-Klein settlement intervals, verification friction, and repeat-player AI asymmetry.',
    tags: ['seminar-paper', 'osterbuhr', 'capability-surface', 'decision-surface', 'coase', 'rule-115a']
  },
  '/econ/papers/the-equations.pdf': {
    title: 'The Equations in Plain English (Mathematical Supplement)',
    citation: 'Kas Osterbuhr · Mathematical Supplement to Beyond Access to Justice (Fall 2026)',
    category: 'Anchor Seminar Paper',
    year: 2026,
    summary: 'Step-by-step formal derivations of C(H,A), Tullock vs. difference contest weights, Rule 11 verification penalties, and settlement bargaining overlap.',
    tags: ['equations', 'supplement', 'capability-surface', 'tullock', 'priest-klein']
  }
};

// 2. Index all 150 PDFs
const pdfFiles = walkFiles(ROOT, new Set(['.pdf'])).sort();
const docs = [];
let pdfWithBody = 0;

for (let i = 0; i < pdfFiles.length; i++) {
  const full = pdfFiles[i];
  const rel = '/' + path.relative(ROOT, full).replace(/\\/g, '/');
  const encodedUrl = rel.split('/').map((seg, idx) => idx === 0 ? '' : encodeURIComponent(seg)).join('/');
  const cat = catalogByUrl.get(encodedUrl.toLowerCase()) || catalogByUrl.get(rel.toLowerCase()) || null;
  const anchor = ANCHOR_PAPER_META[rel.toLowerCase()] || null;
  const ext = extractPdfText(full);
  if (ext.text.length > 60) pdfWithBody++;

  const baseName = path.basename(full, '.pdf').replace(/_/g, ' ');
  docs.push({
    id: `pdf-${i + 1}`,
    type: 'pdf',
    title: anchor?.title || cat?.title || baseName,
    citation: anchor?.citation || cat?.citation || rel,
    category: anchor?.category || cat?.category_title || 'Archived PDF',
    year: anchor?.year || cat?.year || null,
    url: encodedUrl,
    summary: anchor?.summary || cat?.summary || '',
    tags: [...new Set([...(anchor?.tags || []), ...(cat?.tags || []), cat?.jurisdiction || ''].filter(Boolean))],
    text: ext.text
  });
}

// 3. Index all HTML & Markdown site pages (skipping redirect stubs / internal docs)
const PAGE_DEFS = [
  {file: 'index.md', url: '/', title: 'kaso.law — Academic Research Prototype & 120-Case Pyramid Overview', category: 'Site Page'},
  {file: 'about.md', url: '/about', title: 'About the Research Prototype & Methodology', category: 'Methodology'},
  {file: 'tech-stack.md', url: '/tech-stack', title: 'Verification Duties, Rule 115A vs. D. Kan. R. 83.5.8 & Prototype Architecture', category: 'Institutional Case Study'},
  {file: 'privacy.md', url: '/privacy', title: 'Zero Case-Fact Collection & Sandbox Privacy Policy', category: 'Governance'},
  {file: 'brief.md', url: '/brief', title: 'Published Judicial Opinion FIRAC Study Lab', category: 'Law School Lab'},
  {file: 'prompts.md', url: '/prompts', title: 'Law-School Case Briefing & Classroom Study Prompts', category: 'Law School Lab'},
  {file: 'classroom.md', url: '/classroom', title: 'Seminar Syllabus & Classroom Reading Packets', category: 'Law School Lab'},
  {file: 'account.md', url: '/account', title: 'Local Browser API Key Settings for FIRAC Opinion Lab', category: 'Settings'},
  {file: 'ABA/index.md', url: '/ABA/', title: 'What the ABA Accreditation Decision Actually Means', category: 'Current Legal Education Analysis'},
  {file: 'econ/index.html', url: '/econ/', title: 'Law & Economics Working Papers & Simulation Hub', category: 'Economics Hub'},
  {file: 'econ/surface.html', url: '/econ/surface.html', title: '3D Volumetric Decision Surface, Capability Surface & Settlement Simulator', category: '3D Simulation Lab'},
  {file: 'econ/play.html', url: '/econ/play.html', title: 'Coase Bargaining & AI Literacy Sandbox (120 Archetypes)', category: 'Coase Sandbox'},
  {file: 'econ/explorer.html', url: '/econ/explorer.html', title: 'Subgame Bargaining & Social-Welfare Tree', category: 'Decision Tree'},
  {file: 'research/index.html', url: '/research/', title: 'Primary Authority & Empirical Research Archive (150 PDFs)', category: 'Archive Catalog'}
];

let pageCount = 0;
for (const p of PAGE_DEFS) {
  const full = path.join(ROOT, p.file);
  if (!fs.existsSync(full)) continue;
  const raw = fs.readFileSync(full, 'utf8');
  docs.push({
    id: `page-${++pageCount}`,
    type: 'page',
    title: p.title,
    citation: p.url,
    category: p.category,
    year: 2026,
    url: p.url,
    summary: '',
    tags: ['kaso.law', p.category.toLowerCase()],
    text: stripMarkup(raw)
  });
}

// 4. Index all 120 Canonical Empirical-Pyramid Dispute Scenarios
const corpusJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'data', 'cases-120.json'), 'utf8'));
for (const c of corpusJson.cases || []) {
  const tierMeta = corpusJson.tiers?.[c.tier];
  docs.push({
    id: `case-${c.id}`,
    type: 'case',
    title: `${c.code} · ${c.title}`,
    citation: `${tierMeta?.short || c.tier} · ${c.docket} · $${c.stakes.toLocaleString('en-US')} stakes / $${c.lawyer.toLocaleString('en-US')} retainer`,
    category: c.category,
    year: 2026,
    url: `/econ/play.html?case=${c.id}`,
    altUrl: `/econ/surface.html?case=${c.id}`,
    summary: c.description,
    tags: [c.code.toLowerCase(), c.tier, c.category.toLowerCase(), c.docket.toLowerCase(), c.side],
    text: `${c.code} ${c.title} ${c.description} ${c.category} ${c.docket} ${c.aiTask} stakes $${c.stakes} lawyer $${c.lawyer}`
  });
}

const payload = {
  generated: new Date().toISOString().slice(0, 10),
  counts: {
    total: docs.length,
    pdfs: pdfFiles.length,
    pdfsWithExtractedText: pdfWithBody,
    pages: pageCount,
    cases: (corpusJson.cases || []).length
  },
  docs
};

fs.mkdirSync(path.dirname(OUT_FILE), {recursive: true});
fs.writeFileSync(OUT_FILE, JSON.stringify(payload));
const kb = Math.round(fs.statSync(OUT_FILE).size / 1024);
console.log(
  `Indexed ${payload.counts.pages} pages, ${payload.counts.pdfs} PDFs (${pdfWithBody} with extracted full text), ` +
  `and ${payload.counts.cases} corpus cases -> ${path.relative(ROOT, OUT_FILE)} (${kb} KB)`
);
