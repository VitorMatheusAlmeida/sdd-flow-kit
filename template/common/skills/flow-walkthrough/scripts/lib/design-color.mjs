// Color math without dependencies: sRGB ↔ OKLab ↔ OKLCH, ΔE in OKLab, WCAG 2.2 contrast.
// OKLab matrices: Björn Ottosson, "A perceptual color space for image processing" (public domain).
// This file has a byte-identical twin in another skill of the kit (each skill installs alone, so neither
// imports the other). The kit repository test tests/design-md-contract.test.mjs fails when they diverge.

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** Parses #rgb, #rrggbb, #rrggbbaa, rgb()/rgba() and oklch() into { r, g, b, a } with channels 0–1. */
export function parseColor(input) {
  if (typeof input !== 'string') return null;
  const v = input.trim().toLowerCase();
  let m = v.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (m) {
    let hex = m[1];
    if (hex.length <= 4) hex = [...hex].map((c) => c + c).join('');
    const n = (i) => parseInt(hex.slice(i, i + 2), 16) / 255;
    return { r: n(0), g: n(2), b: n(4), a: hex.length === 8 ? n(6) : 1 };
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
  if (m) {
    const alpha = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { r: +m[1] / 255, g: +m[2] / 255, b: +m[3] / 255, a: alpha };
  }
  m = v.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*([\d.]+%?))?\s*\)$/);
  if (m) {
    const l = m[2] ? +m[1] / 100 : +m[1];
    const rgb = oklchToRgb({ l, c: +m[3], h: +m[4] });
    return { ...rgb, a: m[5] === undefined ? 1 : m[5].endsWith('%') ? parseFloat(m[5]) / 100 : parseFloat(m[5]) };
  }
  return null;
}

export function isHex(value) {
  return typeof value === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim());
}

export function toHex({ r, g, b }) {
  return `#${[r, g, b].map((c) => Math.round(clamp01(c) * 255).toString(16).padStart(2, '0')).join('')}`;
}

export function rgbToOklab({ r, g, b }) {
  const [lr, lg, lb] = [r, g, b].map(toLinear);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

function oklabToLinear({ L, a, b }) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

export function rgbToOklch(rgb) {
  const { L, a, b } = rgbToOklab(rgb);
  const c = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c, h: c < 1e-4 ? 0 : h };
}

/** OKLCH → sRGB, reducing chroma until the color fits the sRGB gamut. */
export function oklchToRgb({ l, c, h }) {
  const rad = (h * Math.PI) / 180;
  let chroma = c;
  for (let i = 0; i < 40; i += 1) {
    const lin = oklabToLinear({ L: l, a: chroma * Math.cos(rad), b: chroma * Math.sin(rad) });
    if ([lin.r, lin.g, lin.b].every((x) => x >= -1e-6 && x <= 1 + 1e-6) || chroma <= 0) {
      return { r: clamp01(toGamma(clamp01(lin.r))), g: clamp01(toGamma(clamp01(lin.g))), b: clamp01(toGamma(clamp01(lin.b))) };
    }
    chroma *= 0.92;
  }
  return { r: l, g: l, b: l };
}

export function hexToOklch(hex) {
  const rgb = parseColor(hex);
  return rgb ? rgbToOklch(rgb) : null;
}

export function formatOklch({ l, c, h }) {
  return `oklch(${l.toFixed(2)} ${c.toFixed(3)} ${Math.round(h)})`;
}

/** Euclidean distance in OKLab (0 = identical; ~0.02 just noticeable; 0.08 clearly different). */
export function deltaE(x, y) {
  const a = rgbToOklab(typeof x === 'string' ? parseColor(x) : x);
  const b = rgbToOklab(typeof y === 'string' ? parseColor(y) : y);
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

/** WCAG 2.2 relative luminance. */
export function luminance(color) {
  const { r, g, b } = typeof color === 'string' ? parseColor(color) : color;
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function over(fg, bg) {
  if (fg.a >= 1) return fg;
  return { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 };
}

/** WCAG 2.2 contrast ratio (1–21), rounded to two decimals. Translucent foregrounds are composited on the background. */
export function contrastRatio(fg, bg) {
  const b = typeof bg === 'string' ? parseColor(bg) : bg;
  const f = over(typeof fg === 'string' ? parseColor(fg) : fg, b);
  const [hi, lo] = [luminance(f), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/** WCAG 2.2 AA: 4.5:1 for text, 3:1 for large text (≥ 24 px, or ≥ 18.66 px bold) and non-text (1.4.11). */
export function meetsAA(fg, bg, { large = false, nonText = false } = {}) {
  return contrastRatio(fg, bg) >= (large || nonText ? 3 : 4.5);
}

/** Small deterministic PRNG (mulberry32). */
export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Samples a color inside a hue band, deterministic for the seed. Returns { hex, oklch, l, c, h }. */
export function sampleInBand(hueBand, seed, { lightness = [0.42, 0.62], chroma = [0.09, 0.18] } = {}) {
  const rand = prng(seed);
  const [h0, h1] = hueBand;
  const span = (((h1 - h0) % 360) + 360) % 360 || 360;
  const h = (h0 + rand() * span) % 360;
  const l = lightness[0] + rand() * (lightness[1] - lightness[0]);
  const c = chroma[0] + rand() * (chroma[1] - chroma[0]);
  const hex = toHex(oklchToRgb({ l, c, h }));
  const back = hexToOklch(hex);
  return { hex, oklch: formatOklch(back), ...back };
}

/** True when the hue h (degrees) falls inside [from, to], wrapping at 360. */
export function hueIn(h, [from, to]) {
  return from <= to ? h >= from && h <= to : h >= from || h <= to;
}
