// gen_seo_pages.js — generate 16 static SEO type pages for TypeQuest from data.js
const fs = require('fs');
const path = require('path');

const BASE = __dirname;
const src = fs.readFileSync(path.join(BASE, 'data.js'), 'utf8');
const m = src.match(/const TYPES\s*=\s*(\{[\s\S]*?\n\});/);
if (!m) { console.error('TYPES not found'); process.exit(1); }
const TYPES = eval('(' + m[1] + ')');

// human-readable long-tail keywords per type (for SEO title/description)
function seoTitle(code, p) {
  return `${code} — ${p.name} | TypeQuest Personality Type`;
}
function seoDesc(code, p) {
  return `${code} (${p.name}): ${p.tagline} Discover strengths, weaknesses, ideal careers, and relationships. Free 30-question personality test.`;
}

const outDir = path.join(BASE, 'types');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

function page(code, p) {
  const strengths = p.strengths.map(s => `<li>${esc(s)}</li>`).join('');
  const weaknesses = p.weaknesses.map(s => `<li>${esc(s)}</li>`).join('');
  const careers = p.careers.map(s => `<li>${esc(s)}</li>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(seoTitle(code, p))}</title>
<meta name="description" content="${esc(seoDesc(code, p))}">
<link rel="canonical" href="https://mbti.879879.xyz/types/${code}.html">
<meta property="og:title" content="${esc(code)} — ${esc(p.name)}">
<meta property="og:description" content="${esc(p.tagline)}">
<meta property="og:type" content="website">
<style>
*{box-sizing:border-box}body{margin:0;background:#0e1430;color:#e8e6f5;font-family:Georgia,'Times New Roman',serif;line-height:1.7}
.wrap{max-width:760px;margin:0 auto;padding:24px 20px 60px}
a{color:#d9b86f}h1{font-size:34px;margin:6px 0;color:#fff}h1 small{font-size:17px;color:#d9b86f;display:block;font-weight:400}
.tag{color:#a8a6c8;font-style:italic;margin:0 0 18px}
.card{background:rgba(255,255,255,.05);border:1px solid rgba(217,184,111,.25);border-radius:14px;padding:18px 22px;margin:14px 0}
.card h2{font-size:19px;color:#d9b86f;margin:0 0 10px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
ul{padding-left:20px;margin:0}li{margin:5px 0;font-family:system-ui,sans-serif;font-size:14px}
.cta{display:inline-block;background:#d9b86f;color:#0e1430;text-decoration:none;border-radius:30px;padding:12px 28px;font-weight:bold;margin:18px 0;font-family:system-ui,sans-serif}
.cta.ghost{background:transparent;color:#d9b86f;border:1px solid #d9b86f}
.nav{font-family:system-ui,sans-serif;font-size:13px;margin-bottom:20px}
.rel{font-family:system-ui,sans-serif;font-size:14px}
.rel a{display:inline-block;margin:4px 12px 4px 0}
@media(max-width:600px){.grid{grid-template-columns:1fr}h1{font-size:27px}}
</style>
</head>
<body><div class="wrap">
<div class="nav"><a href="/">← TypeQuest home</a> · <a href="/#types">All 16 types</a></div>
<h1>${code}<small>${esc(p.name)}</small></h1>
<p class="tag">${esc(p.tagline)}</p>

<div class="card"><h2>Strengths</h2><ul>${strengths}</ul></div>
<div class="card"><h2>Weaknesses</h2><ul>${weaknesses}</ul></div>
<div class="grid">
  <div class="card"><h2>Ideal careers</h2><ul>${careers}</ul></div>
  <div class="card"><h2>In relationships</h2><p style="font-family:system-ui,sans-serif;font-size:14px">${esc(p.relationship)}</p></div>
</div>

<a class="cta" href="/#quiz">Find your type — free test →</a><br>
<a class="cta ghost" href="/types.html">Browse all 16 types</a>

<div class="card rel"><h2>Other personality types</h2>
${Object.keys(TYPES).filter(k => k !== code).map(k => `<a href="${k}.html">${k}</a>`).join('')}
</div>
</div></body></html>`;
}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

let n = 0;
for (const code of Object.keys(TYPES)) {
  fs.writeFileSync(path.join(outDir, code + '.html'), page(code, TYPES[code]), 'utf8');
  n++;
}
// index for types
const indexHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>All 16 Personality Types | TypeQuest</title>
<meta name="description" content="Explore all 16 MBTI-inspired personality types — strengths, weaknesses, careers and relationships.">
<link rel="canonical" href="https://mbti.879879.xyz/types.html"></head>
<body style="background:#0e1430;color:#e8e6f5;font-family:system-ui,sans-serif;padding:30px;max-width:760px;margin:auto">
<h1>All 16 Personality Types</h1>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">
${Object.keys(TYPES).map(k=>`<a style="color:#d9b86f;padding:12px;border:1px solid rgba(217,184,111,.25);border-radius:10px;text-decoration:none" href="types/${k}.html">${k} — ${esc(TYPES[k].name)}</a>`).join('')}
</div></body></html>`;
fs.writeFileSync(path.join(BASE, 'types.html'), indexHtml, 'utf8');

console.log('generated', n, 'type pages + types.html');
