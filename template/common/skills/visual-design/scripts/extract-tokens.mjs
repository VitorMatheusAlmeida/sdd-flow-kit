#!/usr/bin/env node
// Legacy mode: reads the existing code statically and writes a draft DESIGN.md with only what repeats
// three or more times. Everything else goes under Known Gaps. Offline, no dependencies, no browser.
//
// Reads: CSS/SCSS/LESS (custom properties and literals), tailwind.config.*, Tailwind 4 @theme blocks,
//        JS/TS theme objects (React Native and CSS-in-JS).
// Usage: node extract-tokens.mjs [--src <dir>]... [--out DESIGN.md] [--force]
// Exit: 0 written · 1 refused (DESIGN.md exists, use --force) · 2 usage error
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deltaE, formatOklch, hexToOklch, parseColor, toHex } from './lib/color.mjs';
import { stringifyYaml } from './lib/design-md.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LICENSES = path.join(HERE, '../library/font-licenses.json');
const MIN_USES = 3;
const NEAR = 0.02;
const SKIP_DIRS = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'coverage', '.expo', 'android', 'ios', '.specify']);
const STYLE = /\.(css|scss|sass|less)$/i;
const CODE = /\.(js|jsx|ts|tsx|mjs|cjs)$/i;
const GENERIC = new Set(['sans-serif', 'serif', 'monospace', 'system-ui', 'inherit', 'initial', 'ui-sans-serif', 'ui-serif', 'ui-monospace', '-apple-system', 'blinkmacsystemfont', 'var']);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), out);
    } else if (STYLE.test(e.name) || CODE.test(e.name)) out.push(path.join(dir, e.name));
  }
  return out;
}

function nameFrom(prop) {
  return prop
    .replace(/^--/, '')
    .replace(/^(color|colors|clr|c)-/, '')
    .replace(/[^a-z0-9-]/gi, '-')
    .replace(/-+/g, '-')
    .toLowerCase();
}

function collect(files) {
  const colors = [];
  const families = new Map();
  const sizes = new Map();
  const radii = new Map();
  let shadows = 0;
  const bump = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const lines = text.split(/\r?\n/);
    for (const line of lines) {
      const prop = line.match(/^\s*(--[\w-]+)\s*:/)?.[1] ?? line.match(/^\s*['"]?([a-zA-Z][\w-]*)['"]?\s*:/)?.[1] ?? null;
      for (const m of line.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|oklch\([^)]*\)/gi)) {
        const c = parseColor(m[0]);
        if (c && c.a > 0.5) colors.push({ hex: toHex(c), name: prop && !/^(color|background|border|fill|stroke)$/i.test(prop) ? nameFrom(prop) : null });
      }
      const fam = line.match(/(?:font-family|fontFamily|--font-[\w-]+)\s*:\s*([^;,\n}]+)/i)?.[1];
      if (fam) {
        const first = fam.split(',')[0].trim().replace(/^['"`]|['"`,]+$/g, '').trim();
        if (first && !GENERIC.has(first.toLowerCase()) && !first.startsWith('var(') && !first.startsWith('$')) bump(families, first);
      }
      const size = line.match(/(?:font-size|fontSize|--text-[\w-]+)\s*:\s*['"]?([\d.]+)(px|rem)?/i);
      if (size) bump(sizes, size[2] === 'rem' ? `${parseFloat(size[1]) * 16}px` : `${parseFloat(size[1])}px`);
      const radius = line.match(/(?:border-radius|borderRadius|--radius[\w-]*)\s*:\s*['"]?([\d.]+)(px|rem)?/i);
      if (radius) bump(radii, radius[2] === 'rem' ? `${parseFloat(radius[1]) * 16}px` : `${parseFloat(radius[1])}px`);
      if (/box-shadow|boxShadow|shadowColor|--shadow/i.test(line)) shadows += 1;
    }
  }
  return { colors, families, sizes, radii, shadows };
}

function groupColors(colors) {
  const groups = [];
  for (const c of colors) {
    const g = groups.find((x) => deltaE(x.members[0].hex, c.hex) <= NEAR);
    if (g) g.members.push(c);
    else groups.push({ members: [c] });
  }
  return groups
    .map((g) => {
      const counts = new Map();
      for (const m of g.members) counts.set(m.hex, (counts.get(m.hex) ?? 0) + 1);
      const hex = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
      const names = new Map();
      for (const m of g.members) if (m.name) names.set(m.name, (names.get(m.name) ?? 0) + 1);
      const name = [...names.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      return { hex, uses: g.members.length, name, variants: [...counts.keys()].filter((h) => h !== hex) };
    })
    .sort((a, b) => b.uses - a.uses);
}

function licenseOf(family) {
  if (!fs.existsSync(LICENSES)) return null;
  const data = JSON.parse(fs.readFileSync(LICENSES, 'utf8'));
  const list = data.families ?? data;
  return list.find((f) => f.family?.toLowerCase() === family.toLowerCase())?.license ?? null;
}

/** Builds the draft DESIGN.md text for the given source directories. */
export function extractTokens(srcDirs, { name = path.basename(process.cwd()) } = {}) {
  const files = srcDirs.flatMap((d) => walk(d));
  const found = collect(files);
  const gaps = [];
  const comments = new Map();

  const groups = groupColors(found.colors);
  const colors = {};
  const usedNames = new Set();
  let n = 1;
  for (const g of groups) {
    if (g.uses < MIN_USES) {
      gaps.push(`Color ${g.hex} used ${g.uses} time(s) — below the threshold, not a token yet.`);
      continue;
    }
    let key = g.name && !usedNames.has(g.name) ? g.name : `color-${n++}`;
    usedNames.add(key);
    colors[key] = g.hex;
    comments.set(`colors.${key}`, `${formatOklch(hexToOklch(g.hex))} · used ${g.uses}×${g.variants.length ? ` · merged ${g.variants.join(', ')}` : ''}`);
  }
  if (!colors.primary) {
    const saturated = Object.entries(colors).find(([, hex]) => hexToOklch(hex).c >= 0.05);
    if (saturated) {
      const [key, hex] = saturated;
      delete colors[key];
      colors.primary = hex;
      comments.set('colors.primary', `${comments.get(`colors.${key}`)} · inferred as primary (most used saturated color) — confirm`);
      gaps.push(`The primary role was inferred from "${key}"; confirm it.`);
    } else gaps.push('No saturated color repeats; the primary role is undecided.');
  }

  const typography = {};
  const families = [...found.families.entries()].sort((a, b) => b[1] - a[1]);
  const size = [...found.sizes.entries()].sort((a, b) => b[1] - a[1]).find(([, c]) => c >= MIN_USES)?.[0];
  families.forEach(([family, uses], i) => {
    if (uses < MIN_USES) {
      gaps.push(`Font family "${family}" used ${uses} time(s) — below the threshold.`);
      return;
    }
    const key = i === 0 ? 'body-md' : `face-${i + 1}`;
    typography[key] = { fontFamily: family, ...(size && i === 0 ? { fontSize: size } : {}) };
    comments.set(`typography.${key}`, `used ${uses}×`);
  });
  for (const [s, c] of found.sizes) if (c < MIN_USES) gaps.push(`Font size ${s} used ${c} time(s).`);

  const rounded = {};
  [...found.radii.entries()].filter(([, c]) => c >= MIN_USES).sort((a, b) => parseFloat(a[0]) - parseFloat(b[0])).forEach(([value, uses], i) => {
    const key = ['sm', 'md', 'lg', 'xl', '2xl'][i] ?? `r${i + 1}`;
    rounded[key] = value;
    comments.set(`rounded.${key}`, `used ${uses}×`);
  });
  for (const [r, c] of found.radii) if (c < MIN_USES) gaps.push(`Radius ${r} used ${c} time(s).`);
  if (found.shadows) gaps.push(`${found.shadows} shadow declaration(s) found; the depth strategy is undecided.`);
  gaps.push('Spacing scale, motion, components, Direction and Voice are undecided.');

  const front = { version: 'alpha', name, description: 'Extracted from the existing code; confirm every token before marking it normative.', status: 'draft' };
  if (Object.keys(colors).length) front.colors = colors;
  if (Object.keys(typography).length) front.typography = typography;
  if (Object.keys(rounded).length) front.rounded = rounded;

  const typeLines = Object.values(typography).map((t) => {
    const license = licenseOf(t.fontFamily) ?? 'UNKNOWN';
    return `- ${t.fontFamily} — license: ${license} — files: unknown — weights: unknown`;
  });

  return `---
${stringifyYaml(front, comments)}
---

## Overview

Draft extracted from ${files.length} file(s). It documents what exists; it decides nothing. Confirm each token, then choose refinement or redesign.

## Colors

Tokens below were used three or more times. Names come from the code; roles are not confirmed.

## Typography

${typeLines.join('\n') || 'No family repeats three times.'}

## Layout

Undecided.

## Elevation & Depth

Undecided.

## Shapes

Radius values that repeat three or more times.

## Motion & Micro-interaction

Undecided.

## Voice & Content Strategy

Undecided.

## Components

Undecided.

## Do's and Don'ts

Undecided.

## Known Gaps

${gaps.map((g) => `- ${g}`).join('\n')}
`;
}

function main(argv) {
  const args = argv.slice(2);
  const src = [];
  args.forEach((a, i) => a === '--src' && src.push(args[i + 1]));
  const oi = args.indexOf('--out');
  const out = oi === -1 ? 'DESIGN.md' : args[oi + 1];
  if (args.includes('--src') && src.some((s) => !s || !fs.existsSync(s))) {
    console.error('Usage: node extract-tokens.mjs [--src <dir>]... [--out DESIGN.md] [--force]');
    return 2;
  }
  if (fs.existsSync(out) && !args.includes('--force')) {
    console.error(`${out} already exists; it is never overwritten without --force.`);
    return 1;
  }
  fs.writeFileSync(out, extractTokens(src.length ? src : ['.']));
  console.log(`Draft written: ${out} (status: draft). Confirm it before any redesign.`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv);
