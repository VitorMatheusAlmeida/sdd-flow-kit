#!/usr/bin/env node
// Renders an offline HTML specimen of a DESIGN.md so a direction is approved by eye, not by reading tokens.
// Fonts load only from the local paths listed in the Typography section; a missing file is an error.
//
// Usage: node render-specimen.mjs [DESIGN.md] [--out specimen.html]
// Exit: 0 written · 1 missing font files · 2 usage error
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio, parseColor } from './lib/color.mjs';
import { firstFamily } from './lib/clusters.mjs';
import { parseDesignMd, resolveRef, section } from './lib/design-md.mjs';

const INTERACTIVE = /button|link|input|select|field|textarea|checkbox|radio|switch|toggle|tab|chip|menu/i;
const STATES = ['default', 'hover', 'focus', 'active', 'disabled', 'error', 'loading'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cssValue = (v) => String(v ?? '').replace(/[;{}<>]/g, '');

function fontFaces(doc, designFile, outFile) {
  const typo = section(doc, 'Typography');
  const faces = [];
  const missing = [];
  for (const { raw } of typo?.lines ?? []) {
    const fam = raw.match(/^\s*[-*]\s+(.+?)\s+—\s+license:/i)?.[1];
    const files = raw.match(/files:\s*`?([^\s`]+)`?/i)?.[1];
    if (!fam || !files) continue;
    const abs = path.resolve(path.dirname(designFile), files);
    if (!fs.existsSync(abs)) {
      missing.push(`${fam}: ${files}`);
      continue;
    }
    const list = fs.statSync(abs).isDirectory() ? fs.readdirSync(abs).filter((f) => /\.(woff2?|ttf|otf)$/i.test(f)).map((f) => path.join(abs, f)) : [abs];
    if (list.length === 0) missing.push(`${fam}: ${files} (no font file inside)`);
    for (const file of list) {
      const weight = file.match(/(\d{3})/)?.[1] ?? '400';
      const style = /italic/i.test(file) ? 'italic' : 'normal';
      const rel = path.relative(path.dirname(outFile), file).split(path.sep).join('/');
      const format = { '.woff2': 'woff2', '.woff': 'woff', '.ttf': 'truetype', '.otf': 'opentype' }[path.extname(file).toLowerCase()];
      faces.push(`@font-face{font-family:"${cssValue(fam)}";src:url("${rel}") format("${format}");font-weight:${weight};font-style:${style};font-display:swap}`);
    }
  }
  return { faces, missing };
}

function typeCss(data, t) {
  if (!t || typeof t !== 'object') return '';
  const r = (v) => cssValue(resolveRef(data, v));
  return [
    t.fontFamily && `font-family:${r(t.fontFamily)}`,
    t.fontSize && `font-size:${r(t.fontSize)}`,
    t.fontWeight && `font-weight:${r(t.fontWeight)}`,
    t.lineHeight && `line-height:${r(t.lineHeight)}`,
    t.letterSpacing && `letter-spacing:${r(t.letterSpacing)}`,
  ].filter(Boolean).join(';');
}

function componentCss(data, c) {
  const r = (v) => resolveRef(data, v);
  const typo = r(c.typography);
  return [
    c.backgroundColor && `background:${cssValue(r(c.backgroundColor))}`,
    c.textColor && `color:${cssValue(r(c.textColor))}`,
    c.borderColor && `border:1px solid ${cssValue(r(c.borderColor))}`,
    c.rounded && `border-radius:${cssValue(r(c.rounded))}`,
    c.padding && `padding:${cssValue(r(c.padding))}`,
    typeof typo === 'object' ? typeCss(data, typo) : '',
  ].filter(Boolean).join(';');
}

export function renderSpecimen(designFile, outFile) {
  const doc = parseDesignMd(fs.readFileSync(designFile, 'utf8'));
  const data = doc.data;
  const { faces, missing } = fontFaces(doc, designFile, outFile);
  if (missing.length) return { ok: false, missing };
  const colors = data.colors ?? {};
  const bg = resolveRef(data, colors.background ?? colors.surface) ?? '#ffffff';
  const fg = resolveRef(data, colors.text ?? colors['on-background'] ?? colors.foreground) ?? '#111111';
  // By token name; without a body token, the smallest size — never the display face of the first token.
  const styles = Object.entries(data.typography ?? {});
  const size = ([, t]) => parseFloat(resolveRef(data, t?.fontSize)) || Infinity;
  const body = (styles.find(([name]) => /^(body|text)/i.test(name)) ?? [...styles].sort((a, b) => size(a) - size(b))[0])?.[1];
  const ring = resolveRef(data, colors.ring ?? colors.primary) ?? fg;

  const swatches = Object.entries(colors).map(([name, v]) => {
    const hex = resolveRef(data, v);
    if (!parseColor(hex)) return '';
    const onName = name.startsWith('on-') ? null : `on-${name}`;
    const on = onName && resolveRef(data, colors[onName]);
    const pair = on && parseColor(on) ? `<small>${esc(onName)} ${contrastRatio(on, hex)}:1</small>` : '';
    return `<figure class="sw"><div style="background:${cssValue(hex)};color:${cssValue(on || fg)}">Aa</div><figcaption><b>${esc(name)}</b><code>${esc(hex)}</code>${doc.comments.get(`colors.${name}`) ? `<code>${esc(doc.comments.get(`colors.${name}`))}</code>` : ''}<small>vs background ${contrastRatio(hex, bg)}:1</small>${pair}</figcaption></figure>`;
  }).join('');

  const scale = Object.entries(data.typography ?? {}).map(([name, t]) => `<div class="type"><code>${esc(name)} · ${esc(firstFamily(resolveRef(data, t?.fontFamily)))} · ${esc(resolveRef(data, t?.fontSize) ?? '')}</code><p style="${typeCss(data, t)};max-width:65ch">${esc(data.description ?? 'Each line of reading text should hold between forty-five and seventy-five characters.')}</p></div>`).join('');

  const components = Object.entries(data.components ?? {}).map(([name, c]) => {
    const css = componentCss(data, c ?? {});
    // Only controls have states; a title or a surface is shown once.
    const states = INTERACTIVE.test(name) ? STATES : ['default'];
    const cells = states.map((s) => `<button type="button" class="c s-${s}" style="${css}" ${s === 'disabled' ? 'disabled' : ''} ${s === 'loading' ? 'aria-busy="true"' : ''} ${s === 'error' ? 'aria-invalid="true"' : ''}>${esc(s)}</button>`).join('');
    return `<div class="comp"><code>${esc(name)}</code><div class="states">${cells}</div></div>`;
  }).join('');

  const motion = Object.entries(data.motion ?? {}).map(([name, m]) => `<div class="mo"><code>${esc(name)} · ${esc(m?.duration)} · ${esc(m?.timingFunction)}</code><div class="track"><span class="dot" style="transition:transform ${cssValue(m?.duration)} ${cssValue(m?.timingFunction)}"></span></div></div>`).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(data.name ?? 'DESIGN.md')} — specimen</title>
<style>
${faces.join('\n')}
:root{color-scheme:light}
body{margin:0;background:${cssValue(bg)};color:${cssValue(fg)};${typeCss(data, body)}}
main{max-width:72rem;margin:0 auto;padding:2rem 1.25rem 4rem}
h2{font-size:1rem;margin:3rem 0 1rem;letter-spacing:0}
code{font-family:ui-monospace,monospace;font-size:.8rem;opacity:.8;display:block}
small{display:block;font-size:.75rem}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(10rem,1fr));gap:1rem}
.sw div{height:5rem;display:grid;place-items:center;font-size:1.5rem;border:1px solid rgba(127,127,127,.3)}
.sw{margin:0}
.sw figcaption{padding:.5rem 0;overflow-wrap:anywhere}
.type{margin:0 0 1.5rem}
.states{display:flex;flex-wrap:wrap;gap:.75rem;margin:.5rem 0 1.5rem}
.c{cursor:pointer;min-height:44px;min-width:44px}
.c.s-hover{filter:brightness(1.08)}
.c.s-active{transform:scale(.97)}
.c.s-focus,.c:focus-visible{outline:2px solid ${cssValue(ring)};outline-offset:2px}
.c.s-error{box-shadow:0 0 0 2px #b42318}
.c[disabled]{opacity:.45;cursor:not-allowed}
.c[aria-busy="true"]{opacity:.75}
.track{position:relative;height:2.5rem;border:1px solid rgba(127,127,127,.3);margin:.5rem 0 1rem}
.dot{position:absolute;left:.25rem;top:.25rem;width:2rem;height:2rem;border-radius:50%;background:${cssValue(ring)}}
body.play .dot{transform:translateX(calc(min(60rem,80vw) - 3rem))}
body.reduce .dot{transition:none!important}
@media (prefers-reduced-motion: reduce){.dot{transition:none!important}}
</style>
</head>
<body>
<main>
<h1>${esc(data.name ?? 'DESIGN.md')}</h1>
<p>${esc(data.description ?? '')}</p>
<h2>Colors</h2><div class="grid">${swatches}</div>
<h2>Typography</h2>${scale}
<h2>Components in every state</h2>${components || '<p>No component tokens.</p>'}
<h2>Motion</h2>
<p><button type="button" id="play">Play</button> <label><input type="checkbox" id="reduce"> Reduced motion</label></p>
${motion || '<p>No motion tokens.</p>'}
</main>
<script>
document.getElementById('play').addEventListener('click',function(){document.body.classList.toggle('play')});
document.getElementById('reduce').addEventListener('change',function(e){document.body.classList.toggle('reduce',e.target.checked)});
</script>
</body>
</html>
`;
  fs.writeFileSync(outFile, html);
  return { ok: true, outFile };
}

function main(argv) {
  const args = argv.slice(2);
  const oi = args.indexOf('--out');
  const out = oi === -1 ? 'specimen.html' : args[oi + 1];
  const file = args.filter((a, i) => !a.startsWith('--') && (oi === -1 || i !== oi + 1))[0] ?? 'DESIGN.md';
  if (!fs.existsSync(file)) {
    console.error(`DESIGN.md not found: ${file}\nUsage: node render-specimen.mjs [DESIGN.md] [--out specimen.html]`);
    return 2;
  }
  const result = renderSpecimen(file, out);
  if (!result.ok) {
    console.error(`Font files declared in Typography do not exist:\n  ${result.missing.join('\n  ')}\nAdd the files to the project (self-hosted) or fix the paths.`);
    return 1;
  }
  console.log(`Specimen written: ${out}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv);
