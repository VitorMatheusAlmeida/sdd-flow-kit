// Token-level evaluation of library/clusters.json against a parsed DESIGN.md, and purpose lines.
// A purpose line is a list item in "Do's and Don'ts", "Surface Variants" or "Direction" that names a
// code in backticks and gives a reason of at least 20 characters, for example:
//   - Do keep the warm paper background (`cluster:warm-paper-serif`): the shop sells letterpress stationery.
import { hexToOklch, hueIn } from './color.mjs';
import { resolveRef } from './design-md.mjs';

const ROLE_NAMES = {
  background: ['background', 'canvas', 'paper', 'page', 'surface', 'base'],
  text: ['text', 'ink', 'on-background', 'on-surface', 'foreground', 'body'],
  primary: ['primary'],
  accent: ['accent', 'secondary', 'tertiary', 'highlight', 'primary'],
};
const PURPOSE_SECTIONS = ["Do's and Don'ts", 'Surface Variants', 'Direction'];

export function purposeLines(doc) {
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

export function colorOfRole(data, role) {
  const colors = data.colors ?? {};
  for (const name of ROLE_NAMES[role] ?? [role]) {
    const value = resolveRef(data, colors[name]);
    if (typeof value === 'string') return { name, value };
  }
  return null;
}

function inRange(hex, { l, c, h }) {
  const o = hexToOklch(hex);
  if (!o) return false;
  return o.l >= l[0] && o.l <= l[1] && o.c >= c[0] && o.c <= c[1] && (o.c < 0.02 && h[0] === 0 && h[1] === 360 ? true : hueIn(o.h, h));
}

export function genericOf(stack) {
  const parts = String(stack ?? '').split(',').map((p) => p.trim().replace(/^["']|["']$/g, '').toLowerCase());
  if (parts.some((p) => p === 'monospace' || p === 'ui-monospace')) return 'monospace';
  if (parts.some((p) => p === 'sans-serif' || p === 'ui-sans-serif' || p === 'system-ui')) return 'sans-serif';
  if (parts.some((p) => p === 'serif' || p === 'ui-serif')) return 'serif';
  return null;
}

export function firstFamily(stack) {
  return String(stack ?? '').split(',')[0].trim().replace(/^["']|["']$/g, '');
}

export function px(value, base = 16) {
  if (typeof value === 'number') return value;
  const m = String(value ?? '').trim().match(/^(-?[\d.]+)(px|rem|em)?$/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return m[2] === 'rem' || m[2] === 'em' ? n * base : n;
}

function typeTokens(data) {
  return Object.entries(data.typography ?? {}).filter(([, t]) => t && typeof t === 'object');
}

function allLeaves(node) {
  if (node === null || typeof node !== 'object') return [node];
  return Object.values(node).flatMap(allLeaves);
}

const TOKEN_CHECKS = {
  colorRange(data, s) {
    const c = colorOfRole(data, s.role);
    return Boolean(c && inRange(c.value, s));
  },
  colorRangeAny(data, s) {
    return s.roles.some((role) => {
      const c = colorOfRole(data, role);
      return c && s.ranges.some((r) => inRange(c.value, r));
    });
  },
  fontGeneric(data, s) {
    return typeTokens(data).some(([name, t]) => s.roles.some((r) => name.toLowerCase().startsWith(r)) && genericOf(resolveRef(data, t.fontFamily)) === s.generic);
  },
  fontGenericSmall(data, s) {
    return typeTokens(data).some(([, t]) => genericOf(resolveRef(data, t.fontFamily)) === s.generic && (px(t.fontSize) ?? 99) <= s.maxSizePx);
  },
  fontFamilyIn(data, s) {
    const wanted = s.families.map((f) => f.toLowerCase());
    return typeTokens(data).some(([, t]) => wanted.includes(firstFamily(resolveRef(data, t.fontFamily)).toLowerCase()));
  },
  letterSpacingMin(data, s) {
    return typeTokens(data).some(([, t]) => {
      const size = px(t.fontSize) ?? 16;
      const raw = String(t.letterSpacing ?? '').trim();
      const em = raw.endsWith('em') ? parseFloat(raw) : raw.endsWith('px') ? parseFloat(raw) / size : NaN;
      return size <= s.maxSizePx && em >= s.minEm;
    });
  },
  radiusMax(data, s) {
    const values = Object.values(data.rounded ?? {}).map((v) => px(resolveRef(data, v))).filter((v) => v !== null && v < 999);
    return values.length > 0 && values.every((v) => v <= s.max);
  },
  radiusUniform(data, s) {
    const comps = Object.values(data.components ?? {}).map((c) => px(resolveRef(data, c?.rounded))).filter((v) => v !== null);
    if (comps.length >= 3) return new Set(comps).size === 1 && comps[0] >= s.minPx;
    const scale = Object.values(data.rounded ?? {}).map((v) => px(resolveRef(data, v))).filter((v) => v !== null && v > 0 && v < 999);
    return scale.length > 0 && new Set(scale).size === 1 && scale[0] >= s.minPx;
  },
  valueMatches(data, s) {
    const re = new RegExp(s.pattern, 'i');
    const source = s.group === 'any' ? data : data[s.group] ?? {};
    return allLeaves(source).some((v) => typeof v === 'string' && re.test(v));
  },
};

/** Returns [{ cluster, matched: [traitId], minTraits }] for clusters at or above minTraits on token signals. */
export function matchClusters(data, catalog) {
  const out = [];
  for (const cluster of catalog?.clusters ?? []) {
    const matched = cluster.traits.filter((t) => t.token && TOKEN_CHECKS[t.token.kind]?.(data, t.token)).map((t) => t.id);
    if (matched.length >= cluster.minTraits) out.push({ cluster: cluster.id, name: cluster.name, matched, minTraits: cluster.minTraits });
  }
  return out;
}
