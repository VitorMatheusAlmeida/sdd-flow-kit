// Design rules of the screen scan: pure functions, no I/O, no network.
//   designFindings(facts, designMd | null, clusters) → [{ code, class, blocking, wcag?, evidence, fix, waived?, reason? }]
// facts: the object of collectDesignFacts() in screen-probe.js, for one route × width.
// designMd: the text of the project's DESIGN.md, or null when the project has none.
// clusters: the parsed lib/design-clusters.json.
//
// Classes: access (WCAG or kit floor), truth, function, style. Without DESIGN.md only access, truth and
// function rules run, plus `no-design-contract`. A style finding whose code has a purpose line in
// DESIGN.md (Do's and Don'ts, Surface Variants or Direction) is reported as waived with the reason,
// never dropped; on routes of a declared Surface Variant, style findings carry the variant's reason.
// Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: provenance.json of the design skill; license text: THIRD_PARTY_NOTICES.md of the kit.
import { contrastRatio, deltaE, parseColor, rgbToOklch } from './design-color.mjs';
import { parseDesignMd } from './design-md.mjs';

const PURPOSE_SECTIONS = ["Do's and Don'ts", 'Surface Variants', 'Direction'];
const COLOR_TOLERANCE = 0.02;
const TOUCH_WIDTH = 768;
const DESKTOP_WIDTH = 1280;

const finding = (code, cls, blocking, evidence, fix, extra = {}) => ({ code, class: cls, blocking, evidence, fix, ...extra });

function purposeLines(doc) {
  const out = new Map();
  for (const s of doc.sections.filter((x) => PURPOSE_SECTIONS.includes(x.title))) {
    for (const { raw } of s.lines) {
      if (!/^\s*[-*]\s+/.test(raw)) continue;
      for (const m of raw.matchAll(/`([a-z][\w:-]*)`/gi)) {
        const reason = raw.replace(/`[^`]*`/g, '').replace(/^\s*[-*]\s+/, '').replace(/[():—–-]/g, ' ').replace(/\s+/g, ' ').trim();
        if (reason.length >= 20) out.set(m[1], reason);
      }
    }
  }
  return out;
}

function globToRegExp(glob) {
  const body = glob.split('/').map((part) => (part === '**' ? '.*' : part.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*'))).join('/');
  return new RegExp(`^${body.replace(/\/\.\*$/, '(/.*)?')}$`);
}

function variantOf(doc, route) {
  const path = String(route ?? '').split('?')[0] || '/';
  return (doc.variants ?? []).find((v) => (v?.routes ?? []).some((g) => globToRegExp(String(g)).test(path))) ?? null;
}

const pxOf = (value) => {
  const m = String(value ?? '').trim().match(/^(-?\d*\.?\d+)(px|rem|em)?$/);
  if (!m) return null;
  return Number(m[1]) * (m[2] === 'rem' || m[2] === 'em' ? 16 : 1);
};
const msOf = (value) => {
  const m = String(value ?? '').trim().match(/^(\d*\.?\d+)(ms|s)$/);
  return m ? Number(m[1]) * (m[2] === 's' ? 1000 : 1) : null;
};
const normEasing = (v) => String(v ?? '').replace(/\s+/g, '').replace(/(\d)\.0+(?=[,)])/g, '$1').replace(/0\.(\d)/g, '.$1').toLowerCase();
const firstFamily = (stack) => String(stack ?? '').split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase();
const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'cursive', 'fantasy', '-apple-system', 'blinkmacsystemfont']);

function tokens(doc) {
  const d = doc.data ?? {};
  const colors = Object.values(d.colors ?? {}).filter((v) => typeof v === 'string' && parseColor(v));
  const typography = Object.values(d.typography ?? {}).filter((t) => t && typeof t === 'object');
  const families = new Set(typography.map((t) => firstFamily(t.fontFamily)).filter(Boolean));
  const sizes = typography.map((t) => pxOf(t.fontSize)).filter((n) => n !== null);
  const radii = Object.values(d.rounded ?? {}).map(pxOf).filter((n) => n !== null);
  const motion = Object.values(d.motion ?? {}).filter((m) => m && typeof m === 'object');
  return {
    colors,
    families,
    sizes,
    radii,
    durations: motion.map((m) => msOf(m.duration)).filter((n) => n !== null),
    easings: new Set(motion.map((m) => normEasing(m.timingFunction)).filter(Boolean)),
  };
}

// --- access, truth and function rules (run with or without DESIGN.md) -----------------------------

function accessRules(f) {
  const out = [];
  for (const c of f.lowContrast ?? []) {
    out.push(finding('contrast', 'access', true, `${c.selector}: ${c.ratio}:1 at ${c.size}px`, 'raise the text or control color to 4.5:1 (3:1 for large text and controls)', { wcag: '1.4.3 / 1.4.11 AA' }));
  }
  for (const x of f.focus ?? []) {
    if (!x.visible) out.push(finding('focus-invisible', 'access', true, `${x.selector}: focus changes nothing visible`, 'add a :focus-visible outline of at least 2 px', { wcag: '2.4.7 AA' }));
    else if (x.contrast !== undefined && x.contrast < 3) out.push(finding('focus-contrast', 'access', true, `${x.selector}: indicator ${x.contrast}:1 against adjacent colors`, 'use an indicator color with 3:1 against the colors next to it', { wcag: '1.4.11 AA' }));
    else if (x.width !== undefined && x.width < 2) out.push(finding('focus-thin', 'access', false, `${x.selector}: indicator ${x.width}px`, 'thicken the focus indicator to 2 px', { wcag: '2.4.13 AAA (advisory)' }));
    if (x.obscured) out.push(finding('focus-covered', 'access', true, `${x.selector}: hidden by a fixed element when focused`, 'add scroll-padding or move the fixed element', { wcag: '2.4.11 AA' }));
  }
  for (const m of f.media ?? []) {
    if (m.autoplay && (m.loop || (m.durationS ?? 0) > 5) && !m.pauseControl) {
      out.push(finding('media-no-pause', 'access', true, `${m.kind} autoplays ${m.loop ? 'in a loop' : `for ${m.durationS}s`} without its own pause`, 'add a visible pause control next to the media', { wcag: '2.2.2 A' }));
    }
  }
  const mo = f.motion ?? {};
  if ((mo.keyframes > 0 || mo.running > 0 || mo.scrollLinked > 0) && !mo.reducedMotionRules) {
    out.push(finding('motion-no-reduced', 'access', true, `${mo.keyframes ?? 0} keyframes, ${mo.running ?? 0} running, ${mo.scrollLinked ?? 0} scroll-linked and no prefers-reduced-motion rule`, 'add a prefers-reduced-motion: reduce alternative', { wcag: 'kit rule (2.3.3 is AAA)' }));
  }
  if (f.hiddenText > 0) out.push(finding('content-hidden', 'function', true, `${f.hiddenText} text blocks still at opacity 0 after load and scroll`, 'render text visible by default and animate only when the script runs'));
  const t = f.targets ?? {};
  if (t.under24?.length) out.push(finding('small-target', 'access', true, `${t.under24.length} targets under 24 px: ${t.under24.slice(0, 3).join(', ')}`, 'grow the target or its spacing to 24 px', { wcag: '2.5.8 AA' }));
  if (f.width < TOUCH_WIDTH && t.under44?.length) out.push(finding('small-target', 'access', false, `${t.under44.length} targets under 44 px on a touch width`, 'grow touch targets to 44 px', { wcag: '2.5.5 AAA (advisory)' }));
  if (f.width < TOUCH_WIDTH && f.inputsUnder16 > 0) out.push(finding('input-under-16', 'access', false, `${f.inputsUnder16} form fields under 16 px`, 'use 16 px or more in form fields on touch widths'));
  if (f.iconControlsWithoutName > 0) out.push(finding('icon-no-name', 'access', true, `${f.iconControlsWithoutName} icon-only controls without an accessible name`, 'add aria-label or visible text', { wcag: '4.1.2 A' }));
  return out;
}

// --- style rules (need DESIGN.md) ------------------------------------------------------------------

function styleRules(f, doc) {
  const out = [];
  const tk = tokens(doc);
  const used = Object.entries(f.fonts?.used ?? {}).filter(([family, share]) => share >= 0.02 && !GENERIC.has(family.toLowerCase()));
  const extraFonts = used.filter(([family]) => !tk.families.has(family.toLowerCase())).map(([family]) => family);
  if (tk.families.size && extraFonts.length) out.push(finding('design-font', 'style', false, `families outside typography: ${extraFonts.join(', ')}`, 'use a declared family or declare it in DESIGN.md with its license'));

  if (tk.colors.length) {
    const outside = (hex) => !tk.colors.some((c) => deltaE(c, hex) <= COLOR_TOLERANCE);
    const bg = Object.entries(f.colors?.background ?? {}).filter(([hex, share]) => share >= 0.01 && outside(hex)).map(([hex]) => hex);
    const text = Object.entries(f.colors?.text ?? {}).filter(([hex, n]) => n >= 3 && outside(hex)).map(([hex]) => hex);
    if (bg.length || text.length) out.push(finding('design-color', 'style', true, `colors outside the palette: ${[...bg, ...text].slice(0, 6).join(', ')}`, 'use a color token or add the color to colors with its role'));
  }
  if (tk.radii.length) {
    const extra = Object.entries(f.radii ?? {}).filter(([r, n]) => n >= 2 && !String(r).includes('%')).map(([r]) => r).filter((r) => {
      const v = pxOf(r);
      return v !== null && v > 0 && v < 900 && !tk.radii.some((x) => Math.abs(x - v) <= 0.5);
    });
    if (extra.length) out.push(finding('design-radius', 'style', false, `radii outside rounded: ${extra.join(', ')}`, 'use a rounded token'));
  }
  if (tk.sizes.length) {
    const extra = Object.entries(f.type?.sizes ?? {}).filter(([, n]) => n >= 3).map(([s]) => s).filter((s) => {
      const v = pxOf(s);
      return v !== null && !tk.sizes.some((x) => Math.abs(x - v) <= 0.5);
    });
    if (extra.length) out.push(finding('design-size', 'style', false, `font sizes outside typography: ${extra.join(', ')}`, 'use a typography token'));
  }
  if (tk.durations.length || tk.easings.size) {
    const durations = Object.keys(f.motion?.durations ?? {}).filter((d) => {
      const v = msOf(d);
      return v !== null && v > 17 && !tk.durations.some((x) => Math.abs(x - v) <= 1);
    });
    const easings = Object.keys(f.motion?.easings ?? {}).filter((e) => !['linear', 'ease'].includes(normEasing(e)) && !tk.easings.has(normEasing(e)));
    if (durations.length || easings.length) out.push(finding('design-motion', 'style', false, `motion outside DESIGN.md: ${[...durations, ...easings].slice(0, 6).join(', ')}`, 'use a motion token or declare it'));
  }
  const cpl = f.type?.body?.charsPerLine;
  if (cpl && f.width >= TOUCH_WIDTH) {
    const [lo, hi] = doc.direction?.mode === 'read' ? [60, 75] : [45, 75];
    if (cpl < lo || cpl > hi) out.push(finding('measure', 'style', false, `body ${cpl} characters per line (expected ${lo}–${hi})`, 'set max-width in ch on the text column'));
  }
  const drift = boldnessDrift({ ...f, brandArea: f.brandArea ?? brandArea(f, doc) }, doc.direction?.boldness);
  if (drift) out.push(drift);
  return out;
}

/**
 * Levels each of the four signals of the boldness scale is compatible with. Level 5 has a free size
 * ratio; missing hero media is weak evidence (a drawn product counts as a composed visual), so it only
 * excludes level 5. Drift = most signals exclude the declared level.
 */
export function boldnessSignals(f) {
  const ratio = f.type?.h1?.size && f.type?.body?.size ? f.type.h1.size / f.type.body.size : null;
  const area = f.brandArea ?? null;
  const mo = f.motion ?? {};
  return {
    ratio: ratio === null ? null : ratio <= 2.5 ? [1, 5] : ratio <= 3.5 ? [2, 5] : ratio <= 6 ? [3, 4, 5] : [5],
    brandArea: area === null ? null : area < 0.03 ? [1, 2] : area < 0.15 ? [2, 3] : area < 0.35 ? [3, 4] : area < 0.6 ? [3, 4, 5] : [4, 5],
    heroMedia: { none: [1, 2, 3, 4], image: [2, 3, 4, 5], video: [4, 5], canvas: [5] }[f.heroMedia] ?? null,
    motion: mo.scrollLinked > 0 ? [4, 5] : mo.running > 0 || mo.keyframes > 0 ? [2, 3, 4, 5] : [1, 2],
  };
}

function boldnessDrift(f, declared) {
  if (!declared || f.width < DESKTOP_WIDTH) return null;
  const signals = Object.entries(boldnessSignals(f)).filter(([, levels]) => levels);
  const off = signals.filter(([, levels]) => !levels.includes(declared));
  if (signals.length < 3 || off.length * 2 <= signals.length) return null;
  return finding('boldness-drift', 'style', false, `Direction says ${declared}; ${off.map(([k, levels]) => `${k} reads ${levels.join('/')}`).join(', ')}`, 'bring the screen back to the declared level or record the new level in Direction');
}

/** Share of the page painted with a saturated (chroma ≥ 0.05) background that is one of the color tokens: committed fields and drenched pages count, neutral grounds do not. */
export function brandArea(f, doc) {
  const brand = Object.values(doc.data?.colors ?? {}).filter((v) => typeof v === 'string' && parseColor(v));
  if (!brand.length) return null;
  return Object.entries(f.colors?.background ?? {})
    .filter(([hex]) => (oklchOf(hex)?.c ?? 0) >= 0.05 && brand.some((b) => deltaE(b, hex) <= 0.06))
    .reduce((a, [, share]) => a + share, 0);
}

// --- clusters (facts signals) ----------------------------------------------------------------------

const inRange = ({ l, c, h }, r) => l >= r.l[0] && l <= r.l[1] && c >= r.c[0] && c <= r.c[1] && (c < 0.01 || (h >= r.h[0] && h <= r.h[1]));
const oklchOf = (hex) => {
  const rgb = parseColor(hex);
  return rgb ? rgbToOklch(rgb) : null;
};
function dominant(map) {
  const top = Object.entries(map ?? {}).sort((a, b) => b[1] - a[1])[0];
  return top ? oklchOf(top[0]) : null;
}
function shareOf(f, ranges) {
  const bg = Object.entries(f.colors?.background ?? {});
  const text = Object.entries(f.colors?.text ?? {});
  const total = text.reduce((a, [, n]) => a + n, 0) || 1;
  const hit = (hex) => {
    const o = oklchOf(hex);
    return o && ranges.some((r) => inRange(o, r));
  };
  return Math.max(bg.filter(([hex]) => hit(hex)).reduce((a, [, s]) => a + s, 0), text.filter(([hex]) => hit(hex)).reduce((a, [, n]) => a + n, 0) / total);
}

export function traitMatches(f, s) {
  switch (s?.kind) {
    case 'dominantBackground': { const o = dominant(f.colors?.background); return !!o && inRange(o, s); }
    case 'dominantText': { const o = dominant(f.colors?.text); return !!o && inRange(o, s); }
    case 'h1Generic': return f.type?.h1?.generic === s.generic;
    case 'colorPresent': return shareOf(f, [s]) >= s.minShare;
    case 'colorPresentAny': return shareOf(f, s.ranges) >= s.minShare;
    case 'countAtLeast': return (f.signals?.[s.field] ?? 0) >= s.min;
    case 'radiusMax': {
      const radii = Object.entries(f.radii ?? {}).filter(([r]) => !String(r).includes('%')).map(([r]) => pxOf(r)).filter((v) => v !== null);
      return radii.length > 0 && Math.max(...radii) <= s.max;
    }
    case 'radiusUniform': {
      const entries = Object.entries(f.radii ?? {}).filter(([r]) => (pxOf(r) ?? 0) > 0);
      const total = entries.reduce((a, [, n]) => a + n, 0);
      const [top, n] = entries.sort((a, b) => b[1] - a[1])[0] ?? [];
      return total > 0 && (pxOf(top) ?? 0) >= s.minPx && n / total >= s.minShare;
    }
    case 'shadowShare': {
      const re = new RegExp(s.pattern);
      return Object.entries(f.shadows ?? {}).filter(([v]) => re.test(v)).reduce((a, [, n]) => a + n, 0) >= s.minCount;
    }
    case 'familyIn': {
      const wanted = new Set(s.families.map((x) => x.toLowerCase()));
      return Object.entries(f.fonts?.used ?? {}).filter(([fam]) => wanted.has(fam.toLowerCase())).reduce((a, [, share]) => a + share, 0) >= s.minShare;
    }
    case 'centeredHeroWithoutMedia': return !!f.signals?.centeredHero && (f.heroMedia ?? 'none') === 'none';
    default: return false;
  }
}

export function clusterHits(f, clusters) {
  const out = [];
  for (const k of clusters?.clusters ?? []) {
    const traits = k.traits.filter((t) => traitMatches(f, t.facts)).map((t) => t.id);
    if (traits.length >= k.minTraits) out.push({ id: k.id, traits });
  }
  return out;
}

// --- entry point -----------------------------------------------------------------------------------

export function designFindings(facts, designMd, clusters) {
  const out = accessRules(facts);
  if (designMd === null || designMd === undefined) {
    out.push(finding('no-design-contract', '—', false, 'DESIGN.md not found at the project root', 'create DESIGN.md with the design skill configured in walkthrough.designSkill'));
    return out;
  }
  const doc = parseDesignMd(designMd);
  const style = styleRules(facts, doc);
  for (const hit of clusterHits(facts, clusters)) {
    style.push(finding(`cluster:${hit.id}`, 'style', false, `traits ${hit.traits.join(', ')} on one screen`, 'tie the pattern to the brief with a reason in DESIGN.md, or change it'));
  }
  const reasons = purposeLines(doc);
  const variant = variantOf(doc, facts.route);
  for (const f of style) {
    const reason = reasons.get(f.code) ?? (variant ? `${variant.surface}: ${variant.reason}` : null);
    if (reason) Object.assign(f, { waived: true, blocking: false, reason });
  }
  return [...out, ...style];
}

/** One line in the spec 002 finding format: location | rule ID | evidence | impact | minimum fix | validation. */
export function formatDesignFinding(f, location) {
  const impact = f.waived ? `waived: ${f.reason}` : `${f.class}${f.wcag ? ` (${f.wcag})` : ''}${f.blocking ? ', blocking' : ''}`;
  return `${location} | ${f.code} | ${f.evidence} | ${impact} | ${f.fix} | node scan-screens.mjs`;
}
