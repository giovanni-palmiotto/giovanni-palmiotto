/**
 * Deterministic generator for Giovanni Palmiotto's GitHub Profile assets.
 * Renders 2x Retina transparent-corner PNG modules via headless Microsoft Edge
 * and writes adaptive dark/light SVG headers and action buttons.
 *
 * Usage: node tools/build_profile.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const BG_DIR = path.join(ASSETS, 'backgrounds');

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const BROWSER = EDGE_CANDIDATES.find((p) => fs.existsSync(p));
if (!BROWSER) {
  throw new Error('Could not find Microsoft Edge or Chrome executable.');
}

const FONT_LINKS = `
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
`;

const BASE_CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    background: transparent !important;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    overflow: hidden;
  }
  .mono {
    font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  :root {
    --surface: #11161F;
    --surface-sub: #0C121B;
    --surface-quiet: #0E131B;
    --border: #242C38;
    --border-subtle: rgba(255, 255, 255, 0.06);
    --text-primary: #F8FAFC;
    --text-secondary: #94A3B8;
    --text-muted: #64748B;
    --teal: #14B8A6;
    --teal-soft: #2DD4BF;
    --teal-bright: #5EEAD4;
    --blue: #3B82F6;
    --blue-soft: #60A5FA;
    --live: #10B981;
  }

  /* Unified Cinema Low-Key Dark-Slate & Blue-Hour Color Grade */
  .photo-graded {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    z-index: 0;
    pointer-events: none;
  }
  .photo-grade-tint {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(11, 20, 34, 0.24) 0%, rgba(11, 20, 34, 0.34) 100%);
    mix-blend-mode: multiply;
    z-index: 0;
    pointer-events: none;
  }
`;

function photoUri(filename) {
  const buf = fs.readFileSync(path.join(BG_DIR, filename));
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

function renderModule(tmpDir, profileDir, outName, width, height, htmlBody, extraCss = '') {
  const htmlPath = path.join(tmpDir, `${outName}.html`);
  const outPath = path.join(ASSETS, `${outName}.png`);
  const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
${FONT_LINKS}
<style>
  html, body { width: ${width}px; height: ${height}px; }
  ${BASE_CSS}
  ${extraCss}
</style>
</head>
<body>
${htmlBody}
</body>
</html>`;

  fs.writeFileSync(htmlPath, doc, 'utf8');
  execFileSync(
    BROWSER,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${profileDir}`,
      '--force-device-scale-factor=2',
      '--default-background-color=00000000',
      '--hide-scrollbars',
      '--virtual-time-budget=6000',
      `--window-size=${width},${height}`,
      `--screenshot=${outPath}`,
      pathToFileURL(htmlPath).href,
    ],
    { stdio: 'pipe' }
  );
  console.log(`Rendered ${outName}.png (${width * 2}x${height * 2})`);
}

function writeSectionHeaderSvg(name, title, meta, showTealSquare = false) {
  for (const mode of ['dark', 'light']) {
    const titleColor = mode === 'dark' ? '#E2E8F0' : '#0F172A';
    const metaColor = mode === 'dark' ? '#64748B' : '#475569';
    const lineColor = mode === 'dark' ? '#21262D' : '#D8DEE4';
    const sqColor = mode === 'dark' ? '#7FAEE9' : '#4570A8';
    const sq = showTealSquare
      ? `<rect x="0" y="9" width="7" height="7" rx="1.5" fill="${sqColor}"/><text x="15" y="16" fill="${titleColor}" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="12" font-weight="700" letter-spacing="1.2">${title}</text>`
      : `<text x="0" y="16" fill="${titleColor}" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="12" font-weight="700" letter-spacing="1.2">${title}</text>`;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="832" height="28" viewBox="0 0 832 28" role="img" aria-label="${title}">
  <title>${title}</title>
  ${sq}
${meta ? `  <text x="832" y="16" text-anchor="end" fill="${metaColor}" font-family="JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">${meta}</text>
` : ''}  <line x1="0" y1="27" x2="832" y2="27" stroke="${lineColor}" stroke-width="1"/>
</svg>\n`;
    fs.writeFileSync(path.join(ASSETS, `${name}-${mode}.svg`), svg, 'utf8');
  }
}

function writeButtonSvg(filename, width, label, bg, border, textColor, arrowColor) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="34" viewBox="0 0 ${width} 34" role="img" aria-label="${label}">
  <title>${label}</title>
  <rect x="0.5" y="0.5" width="${width - 1}" height="33" rx="7" fill="${bg}" stroke="${border}"/>
  <text x="${width / 2}" y="21" text-anchor="middle" fill="${textColor}" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="12.5" font-weight="600">${label} <tspan fill="${arrowColor}">↗</tspan></text>
</svg>\n`;
  fs.writeFileSync(path.join(ASSETS, filename), svg, 'utf8');
}

function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-profile-'));
  const profileDir = path.join(tmpDir, 'edge-profile');
  fs.mkdirSync(profileDir, { recursive: true });

  try {
    // 1. Executive Header Card (832 x 187)
    renderModule(
      tmpDir,
      profileDir,
      'header-executive',
      832,
      187,
      `<div class="exec-header">
        <div class="exec-top-accent"></div>
        <div class="exec-left">
          <div class="exec-eyebrow mono">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 8.5H4.2L5.8 5.5L7.8 12.5L9.8 3.5L11.4 8.5H14.5"/></svg>
            HEALTHCARE SOFTWARE · DATA ENGINEERING · APPLIED AI
          </div>
          <h1 class="exec-name">Giovanni Palmiotto</h1>
          <div class="exec-role">Senior Full Stack .NET Developer &amp; Data Engineer</div>
          <p class="exec-summary">
            15+ years building healthcare systems, from practice management and EMR platforms to data warehouses and integrations. Driven by an ethos of harnessing data and AI for the greater good, applying AI where it reduces the administrative burden on clinicians and keeps every clinical decision under their control.
          </p>
        </div>
        <div class="exec-right">
          <div class="cred-row">
            <div class="cred-label mono">EXPERIENCE</div>
            <div class="cred-val">15+ years in healthcare software</div>
          </div>
          <div class="cred-row">
            <div class="cred-label mono">ETHOS</div>
            <div class="cred-val teal">Data and AI for the greater good</div>
          </div>
          <div class="cred-row">
            <div class="cred-label mono">LOCATION</div>
            <div class="cred-val">Montréal, QC, Canada</div>
          </div>
        </div>
      </div>`,
      `
      .exec-header {
        position: relative;
        width: 832px;
        height: 187px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 10px;
        overflow: hidden;
        display: flex;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
      }
      .exec-top-accent {
        position: absolute;
        top: 0; left: 0; right: 0; height: 2px;
        background: linear-gradient(90deg, var(--teal) 0%, var(--blue) 60%, transparent 100%);
      }
      .exec-left {
        width: 65%;
        padding: 20.5px 26px 13px 26px;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
      }
      .exec-eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.1em;
        color: var(--teal-soft);
        text-transform: uppercase;
        margin-bottom: 6px;
      }
      .exec-name {
        font-size: 27px;
        font-weight: 700;
        letter-spacing: -0.025em;
        color: var(--text-primary);
        line-height: 1.15;
      }
      .exec-role {
        font-size: 13.5px;
        font-weight: 500;
        color: var(--blue-soft);
        margin-top: 3px;
      }
      .exec-summary {
        font-size: 12.6px;
        line-height: 1.52;
        color: var(--text-secondary);
        margin-top: 9px;
      }
      .exec-right {
        width: 35%;
        background: var(--surface-sub);
        border-left: 1px solid #202733;
        padding: 20.5px 22px 13px;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
      }
      .cred-row { padding: 13.6px 0; }
      .cred-row:first-child { padding-top: 0; }
      .cred-row:last-child { padding-bottom: 0; }
      .cred-row + .cred-row { border-top: 1px solid rgba(255, 255, 255, 0.055); }
      .cred-label {
        font-size: 9.5px;
        letter-spacing: 0.11em;
        color: var(--text-muted);
        text-transform: uppercase;
        margin-bottom: 3px;
      }
      .cred-val {
        font-size: 13px;
        font-weight: 600;
        color: var(--text-primary);
      }
      .cred-val.teal { color: #CCFBF1; }
      `
    );

    // 2. Flagship ClinicFlow-AI Card (832 x 252), in the app's own colors: blue primary, violet for AI
    renderModule(
      tmpDir,
      profileDir,
      'card-clinicflow',
      832,
      252,
      `<article class="flagship-card">
        <img class="photo-graded" style="filter: contrast(1.06) saturate(0.84) brightness(0.76); object-position: center center;" src="${photoUri('clinicflow.jpg')}" alt="">
        <div class="photo-grade-tint"></div>
        <div class="flagship-scrim"></div>
        <div class="flagship-left">
          <div>
            <div class="flagship-top">
              <div class="flagship-cat-wrap">
                <div class="flagship-icon-box">
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 8.5H4.3L6 5.2L8 12.8L10 3.2L11.6 8.5H14.5"/></svg>
                </div>
                <span class="flagship-cat mono">PRACTICE MANAGEMENT · EMR · APPLIED AI</span>
              </div>
              <span class="badge-live"><span class="dot-live"></span>Live demo</span>
            </div>
            <h2 class="flagship-title">ClinicFlow-AI</h2>
            <p class="flagship-desc">
              Bilingual practice management and EMR platform, independently architected and developed. Spans scheduling, charting, billing, and analytics, with a patient portal and 15+ AI features that assist clinicians and remain subject to their approval.
            </p>
            <div class="flagship-chips mono">
              <span class="flagship-chip">C#</span>
              <span class="flagship-chip">.NET</span>
              <span class="flagship-chip">Blazor</span>
              <span class="flagship-chip">EF Core</span>
              <span class="flagship-chip">SQL Server</span>
              <span class="flagship-chip ai">Applied AI</span>
            </div>
          </div>
          <div class="flagship-footer mono">
            <span class="flagship-foot-note">Demonstration site, fictitious records</span>
            <span class="flagship-dest">clinicflow-ai.dev ↗</span>
          </div>
        </div>
        <div class="flagship-right">
          <div class="cap-head">
            <span class="cap-title mono">KEY CAPABILITIES</span>
            <svg width="64" height="14" viewBox="0 0 64 14" fill="none">
              <path d="M0 8H18L22 4L26 11L31 1.5L35 12.5L39 8H64" stroke="#7FAEE9" stroke-opacity="0.6" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="cap-list">
            <div class="cap-item">
              <div class="cap-item-title"><span class="cap-dot"></span>Ask Annalisa</div>
              <div class="cap-item-desc">AI assistant for plain-language questions on clinic data</div>
            </div>
            <div class="cap-item">
              <div class="cap-item-title"><span class="cap-dot"></span>Medical Imaging AI</div>
              <div class="cap-item-desc">DICOM viewing, chest X-ray analysis &amp; AI-drafted reports</div>
            </div>
            <div class="cap-item">
              <div class="cap-item-title"><span class="cap-dot"></span>AI Clinical Documentation</div>
              <div class="cap-item-desc">Live dictation transcribed into structured SOAP notes</div>
            </div>
            <div class="cap-item">
              <div class="cap-item-title"><span class="cap-dot"></span>Clinical Decision Support</div>
              <div class="cap-item-desc">Drug and allergy screening with ICD-10-CA coding</div>
            </div>
          </div>
        </div>
      </article>`,
      `
      .flagship-card {
        position: relative;
        width: 832px;
        height: 252px;
        background: #111622;
        border: 1px solid rgba(98, 149, 212, 0.48);
        border-radius: 12px;
        overflow: hidden;
        display: flex;
        box-shadow: inset 0 1px 0 rgba(127, 174, 233, 0.22);
      }
      .flagship-scrim {
        position: absolute;
        inset: 0;
        background: linear-gradient(105deg, rgba(10, 17, 26, 0.90) 0%, rgba(10, 17, 26, 0.52) 45%, rgba(10, 17, 26, 0.22) 100%);
        z-index: 1;
      }
      .flagship-left {
        position: relative;
        z-index: 2;
        width: 56%;
        padding: 13.5px 24px 12px 24px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .flagship-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }
      .flagship-cat-wrap { display: flex; align-items: center; gap: 9px; }
      .flagship-icon-box {
        width: 28px; height: 28px; border-radius: 7px;
        background: rgba(98, 149, 212, 0.16);
        border: 1px solid rgba(127, 174, 233, 0.36);
        display: flex; align-items: center; justify-content: center;
        color: #7FAEE9;
      }
      .flagship-cat {
        font-size: 10.5px; font-weight: 600; letter-spacing: 0.09em;
        color: #7FAEE9; text-transform: uppercase;
      }
      .badge-live {
        display: inline-flex; align-items: center; gap: 5px;
        font-size: 10.5px; font-weight: 500; color: var(--live);
        background: rgba(10, 17, 26, 0.72);
        border: 1px solid rgba(16, 185, 129, 0.32);
        padding: 2px 8px; border-radius: 99px;
      }
      .dot-live { width: 5px; height: 5px; border-radius: 50%; background: var(--live); }
      .flagship-title {
        font-size: 24px; font-weight: 700; letter-spacing: -0.025em;
        color: var(--text-primary); line-height: 1.15;
      }
      .flagship-desc {
        margin-top: 7px; font-size: 12.8px; line-height: 1.52; color: #CBD5E1;
      }
      .flagship-chips { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 6px; }
      .flagship-chip {
        font-size: 10.5px; color: #E2E8F0;
        background: rgba(10, 17, 26, 0.65);
        border: 1px solid rgba(255, 255, 255, 0.11);
        padding: 3px 8px; border-radius: 5px;
      }
      .flagship-chip.ai {
        color: #D5C2FB;
        background: rgba(170, 141, 222, 0.14);
        border-color: rgba(190, 165, 238, 0.32);
      }
      .flagship-footer {
        margin-top: 12px; padding-top: 11px;
        border-top: 1px solid rgba(127, 174, 233, 0.18);
        display: flex; align-items: center; justify-content: space-between;
      }
      .flagship-foot-note { font-size: 10.5px; color: #94A3B8; }
      .flagship-dest { font-size: 12px; font-weight: 600; color: #A7CAF8; }
      .flagship-right {
        position: relative; z-index: 2; width: 44%;
        background: rgba(8, 13, 21, 0.66);
        backdrop-filter: blur(4px);
        border-left: 1px solid rgba(127, 174, 233, 0.18);
        padding: 20px 20px 10.5px;
        display: flex; flex-direction: column; justify-content: space-between;
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
      }
      .cap-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
      .cap-title {
        font-size: 10px; font-weight: 600; letter-spacing: 0.12em;
        color: #BEA5EE; text-transform: uppercase;
      }
      .cap-item { padding: 9.6px 0; }
      .cap-item:first-child { padding-top: 2px; }
      .cap-item:last-child { padding-bottom: 0; }
      .cap-item + .cap-item { border-top: 1px solid rgba(255, 255, 255, 0.06); }
      .cap-item-title {
        font-size: 12px; font-weight: 600; color: var(--text-primary);
        display: flex; align-items: center; gap: 6px;
      }
      .cap-dot { width: 4px; height: 4px; border-radius: 50%; background: #BEA5EE; }
      .cap-item-desc {
        font-size: 11.3px; line-height: 1.38; color: var(--text-secondary);
        margin-top: 2px; padding-left: 10px;
      }
      `
    );

    // 3. 3-Up Live Web App Cards (269 x 224) — Uniform Cinema Color Grade!
    const liveCards = [
      {
        out: 'card-montreal',
        w: 269,
        photo: 'montreal.jpg',
        filter: 'contrast(1.10) saturate(0.74) brightness(0.84)',
        pos: 'center 52%',
        cat: 'GEOSPATIAL · 3D',
        title: 'Montréal Live',
        desc: 'Interactive 3D map of Montréal presenting live roadwork, public transit, BIXI, outage, and skating data.',
        stack: 'TypeScript · three.js · GIS',
        dest: 'montreallive.mkultradev.app',
        icon: '<path d="M8 1.5L14 4.8V11.2L8 14.5L2 11.2V4.8L8 1.5Z"/><path d="M8 8L14 4.8M8 8V14.5M8 8L2 4.8"/>',
      },
      {
        out: 'card-patinlibre',
        w: 269,
        photo: 'patinlibre.jpg',
        filter: 'contrast(1.10) saturate(0.62) brightness(0.66)',
        pos: 'center 38%',
        cat: 'CIVIC DATA',
        title: 'Patin Libre MTL',
        desc: 'Bilingual web application consolidating municipal free skating schedules for indoor arenas across Montréal.',
        stack: 'C# · .NET · FR / EN',
        dest: 'patinlibremtl.mkultradev.app',
        icon: '<rect x="2" y="3" width="12" height="11" rx="2"/><path d="M5 1.5V4M11 1.5V4M2 7H14"/>',
      },
      {
        out: 'card-nicoblocks',
        w: 270,
        photo: 'nicoblocks.jpg',
        filter: 'contrast(1.12) saturate(0.72) brightness(0.64)',
        pos: 'center 42%',
        cat: '3D GAME',
        title: 'NicoBlocks',
        desc: 'Browser-based 3D engineering game for children, featuring working cranes, circuits, and engineering challenges.',
        stack: 'TypeScript · three.js · WebGL',
        dest: 'nicoblocks.mkultradev.app',
        icon: '<rect x="2.5" y="7" width="11" height="6.5" rx="1"/><path d="M5 7V4.5H7.5V7M8.5 7V4.5H11V7"/>',
      },
    ];

    for (const c of liveCards) {
      renderModule(
        tmpDir,
        profileDir,
        c.out,
        c.w,
        224,
        `<article class="card-3up">
          <img class="photo-graded" style="filter: ${c.filter}; object-position: ${c.pos};" src="${photoUri(c.photo)}" alt="">
          <div class="photo-grade-tint"></div>
          <div class="card-3up-scrim"></div>
          <div class="card-fg">
            <div class="proj-top">
              <div class="proj-cat-wrap">
                <div class="proj-icon-sm">
                  <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${c.icon}</svg>
                </div>
                <span class="proj-cat mono">${c.cat}</span>
              </div>
              <span class="badge-live"><span class="dot-live"></span>Live</span>
            </div>
            <h3 class="card-3up-title">${c.title}</h3>
            <p class="card-3up-desc">${c.desc}</p>
          </div>
          <div class="card-3up-bottom mono card-fg">
            <span class="card-3up-stack">${c.stack}</span>
            <div class="card-3up-footer">
              <span class="card-3up-dest">${c.dest} <span class="dest-arrow-blue">↗</span></span>
            </div>
          </div>
        </article>`,
        `
        .card-3up {
          position: relative;
          overflow: hidden;
          width: ${c.w}px;
          height: 224px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 14px 16px 12px 16px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
        }
        .card-3up-scrim {
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, rgba(11, 16, 24, 0.14) 0%, rgba(11, 16, 24, 0.50) 35%, rgba(11, 16, 24, 0.92) 56%, rgba(11, 16, 24, 0.98) 100%);
          z-index: 1;
        }
        .card-fg { position: relative; z-index: 2; }
        .proj-top {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 26px;
        }
        .proj-cat-wrap {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 3px 8px 3px 4px; border-radius: 99px;
          background: rgba(11, 16, 24, 0.72);
          backdrop-filter: blur(6px);
          border: 1px solid rgba(255, 255, 255, 0.09);
        }
        .proj-icon-sm {
          width: 18px; height: 18px; border-radius: 50%;
          background: rgba(59, 130, 246, 0.14);
          border: 1px solid rgba(59, 130, 246, 0.28);
          display: flex; align-items: center; justify-content: center;
          color: var(--blue-soft);
        }
        .proj-cat {
          font-size: 9px; letter-spacing: 0.07em; color: #CBD5E1;
          text-transform: uppercase; font-weight: 500;
        }
        .badge-live {
          display: inline-flex; align-items: center; gap: 5px;
          font-size: 10.5px; font-weight: 500; color: var(--live);
          background: rgba(11, 16, 24, 0.74);
          backdrop-filter: blur(6px);
          border: 1px solid rgba(16, 185, 129, 0.34);
          padding: 2px 8px; border-radius: 99px;
        }
        .dot-live { width: 5px; height: 5px; border-radius: 50%; background: var(--live); }
        .card-3up-title {
          font-size: 16.5px; font-weight: 600; letter-spacing: -0.015em;
          color: var(--text-primary); line-height: 1.2;
        }
        .card-3up-desc {
          margin-top: 5px; font-size: 11.8px; line-height: 1.44; color: #CBD5E1;
        }
        .card-3up-bottom { display: flex; flex-direction: column; gap: 7px; }
        .card-3up-stack { font-size: 10px; color: #7E8B9B; }
        .card-3up-footer {
          padding-top: 9px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          display: flex; align-items: center; justify-content: space-between;
        }
        .card-3up-dest { font-size: 10.5px; font-weight: 500; color: #F1F5F9; }
        .dest-arrow-blue { color: var(--blue-soft); }
        `
      );
    }

    // 4. In-Development Project Card (832 x 150)
    const privateCards = [
      {
        out: 'card-tether',
        photo: 'tether.jpg',
        // Flip horizontally so the matte black notebook & pen sit on the RIGHT side while text sits cleanly on the left
        imgStyle: 'filter: contrast(1.12) saturate(0.65) brightness(0.62); transform: scaleX(-1); object-position: left center;',
        cat: 'ADHD · NOTES &amp; TASKS',
        title: 'Tether',
        desc: 'Note and task application designed for individuals with ADHD, capturing thoughts, appointments, reminders, and next steps.',
        stack: 'C# · Blazor · .NET MAUI',
        icon: '<path d="M3 4.5H13M3 8H10M3 11.5H8"/><circle cx="12.5" cy="11.5" r="1.5"/>',
      },
    ];

    for (const c of privateCards) {
      renderModule(
        tmpDir,
        profileDir,
        c.out,
        832,
        150,
        `<article class="card-private">
          <img class="photo-graded" style="${c.imgStyle}" src="${photoUri(c.photo)}" alt="">
          <div class="photo-grade-tint"></div>
          <div class="card-priv-scrim"></div>
          <div class="card-fg">
            <div class="proj-top">
              <div class="proj-cat-wrap">
                <div class="proj-icon-quiet">
                  <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${c.icon}</svg>
                </div>
                <span class="proj-cat mono">${c.cat}</span>
              </div>
              <span class="badge-private">In development</span>
            </div>
            <h3 class="card-priv-title">${c.title}</h3>
            <p class="card-priv-desc">${c.desc}</p>
          </div>
          <div class="card-priv-footer mono card-fg">
            <span>${c.stack}</span>
          </div>
        </article>`,
        `
        .card-private {
          position: relative;
          overflow: hidden;
          width: 832px;
          height: 150px;
          background: var(--surface-quiet);
          border: 1px solid #232B38;
          border-radius: 10px;
          padding: 13.5px 18px 12px 18px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        }
        .card-priv-scrim {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(180deg, rgba(11, 15, 22, 0) 56%, rgba(11, 15, 22, 0.80) 100%),
            linear-gradient(90deg, rgba(11, 15, 22, 0.96) 0%, rgba(11, 15, 22, 0.88) 46%, rgba(11, 15, 22, 0.22) 100%);
          z-index: 1;
        }
        .card-fg { position: relative; z-index: 2; }
        .proj-top {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 10px;
        }
        .proj-cat-wrap {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 3px 8px 3px 4px; border-radius: 99px;
          background: rgba(11, 15, 22, 0.76);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }
        .proj-icon-quiet {
          width: 18px; height: 18px; border-radius: 50%;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.08);
          display: flex; align-items: center; justify-content: center;
          color: var(--text-secondary);
        }
        .proj-cat {
          font-size: 9px; letter-spacing: 0.07em; color: #CBD5E1;
          text-transform: uppercase; font-weight: 500;
        }
        .badge-private {
          font-size: 10px; font-weight: 500; color: #94A3B8;
          background: rgba(11, 15, 22, 0.76);
          border: 1px solid rgba(100, 116, 139, 0.26);
          padding: 2px 8px; border-radius: 99px;
        }
        .card-priv-title {
          font-size: 16px; font-weight: 600; letter-spacing: -0.015em;
          color: #F1F5F9; line-height: 1.2;
        }
        .card-priv-desc {
          margin-top: 5px; font-size: 12px; line-height: 1.44;
          color: #94A3B8; max-width: 430px;
        }
        .card-priv-footer {
          padding-top: 9px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          display: flex; align-items: center; justify-content: space-between;
          font-size: 10.5px; color: #94A3B8;
        }
        `
      );
    }

    // 5. Core Competencies & Stack Matrix (832 x 144)
    renderModule(
      tmpDir,
      profileDir,
      'stack-matrix',
      832,
      144,
      `<div class="stack-matrix">
        <div class="stack-col">
          <div class="stack-col-head teal mono">HEALTHCARE &amp; DATA</div>
          <div class="stack-pills mono">
            <span class="stack-pill">C#</span>
            <span class="stack-pill">.NET</span>
            <span class="stack-pill">SQL Server</span>
            <span class="stack-pill">EF Core</span>
            <span class="stack-pill">SSIS</span>
            <span class="stack-pill">ETL</span>
            <span class="stack-pill">Data Warehousing</span>
          </div>
          <p class="stack-note">Practice management and EMR platforms, data warehouses, and ETL integrations.</p>
        </div>
        <div class="stack-col">
          <div class="stack-col-head teal mono">APPLIED AI</div>
          <div class="stack-pills mono">
            <span class="stack-pill">LLM Integration</span>
            <span class="stack-pill">AI Scribe</span>
            <span class="stack-pill">Decision Support</span>
            <span class="stack-pill">Medical Imaging</span>
          </div>
          <p class="stack-note">AI applied for the greater good, assisting clinicians and subject to their approval.</p>
        </div>
        <div class="stack-col">
          <div class="stack-col-head blue mono">WEB, 3D &amp; DESKTOP</div>
          <div class="stack-pills mono">
            <span class="stack-pill">Blazor</span>
            <span class="stack-pill">TypeScript</span>
            <span class="stack-pill">three.js</span>
            <span class="stack-pill">WPF</span>
            <span class="stack-pill">.NET MAUI</span>
          </div>
          <p class="stack-note">Bilingual web applications, real-time 3D visualization, and Windows desktop software.</p>
        </div>
      </div>`,
      `
      .stack-matrix {
        width: 832px;
        height: 144px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 10px;
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
      }
      .stack-col {
        padding: 20.5px 18px 13px;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
      }
      .stack-col + .stack-col { border-left: 1px solid rgba(255, 255, 255, 0.06); }
      .stack-col-head {
        font-size: 10px; font-weight: 600; letter-spacing: 0.08em;
        text-transform: uppercase; margin-bottom: 8.7px;
      }
      .stack-col-head.teal { color: var(--teal-soft); }
      .stack-col-head.blue { color: var(--blue-soft); }
      .stack-pills { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 9px; }
      .stack-pill {
        font-size: 10.5px; color: #E2E8F0;
        background: rgba(255, 255, 255, 0.035);
        border: 1px solid rgba(255, 255, 255, 0.08);
        padding: 3px 7px; border-radius: 5px;
      }
      .stack-note { font-size: 11px; line-height: 1.44; color: var(--text-muted); }
      `
    );

    // 6. Adaptive Dark/Light Section Headers & Clickable Action Button SVGs
    writeSectionHeaderSvg('sec-flagship', 'FEATURED PROJECT', '', true);
    writeSectionHeaderSvg('sec-projects', 'ADDITIONAL PROJECTS', '', false);
    writeSectionHeaderSvg('sec-stack', 'CORE COMPETENCIES &amp; STACK', '', false);

    writeButtonSvg('btn-linkedin.svg', 112, 'LinkedIn', '#F8FAFC', '#E2E8F0', '#0B0F17', '#0B0F17');
    writeButtonSvg('btn-email.svg', 238, 'giovanni.palmiotto@outlook.com', '#11161F', '#2D3644', '#CBD5E1', '#60A5FA');

    console.log('All profile assets generated cleanly.');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
