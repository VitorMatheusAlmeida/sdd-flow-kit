// DESIGN.md reader and writer for the kit profile (YAML subset + sections). No dependencies.
// This file has a byte-identical twin in another skill of the kit (each skill installs alone, so neither
// imports the other). The kit repository test tests/design-md-contract.test.mjs fails when they diverge.
//
//   const doc = parseDesignMd(text);
//   doc.data          → merged tokens (frontmatter + inline ```yaml blocks outside kit sections)
//   doc.comments      → Map('colors.primary' → 'oklch(0.38 0.06 160)')
//   doc.sections      → [{ title, line, body }]
//   doc.direction     → object from the ```yaml block of "## Direction" (or null)
//   doc.variants      → array from the ```yaml block of "## Surface Variants" (or [])
//   doc.errors        → [{ rule, line, message }] (yaml-subset, duplicate-key, duplicate-section)
//   resolveRef(doc.data, '{colors.primary}') → '#1f4d3a' | undefined
// Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: provenance.json; license text: THIRD_PARTY_NOTICES.md of the kit.

export const CANONICAL_SECTIONS = [
  'Overview',
  'Colors',
  'Typography',
  'Layout',
  'Elevation & Depth',
  'Shapes',
  'Motion & Micro-interaction',
  'Voice & Content Strategy',
  'Components',
  "Do's and Don'ts",
];
export const KIT_SECTIONS = ['Direction', 'Surface Variants', 'Known Gaps'];

const REF = /^\{([a-z][\w-]*(?:\.[\w-]+)+)\}$/i;

class SubsetError extends Error {
  constructor(line, message) {
    super(message);
    this.line = line;
  }
}

function stripComment(raw) {
  let quote = null;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '#' && (i === 0 || /\s/.test(raw[i - 1]))) return { text: raw.slice(0, i).trimEnd(), comment: raw.slice(i + 1).trim() };
  }
  return { text: raw.trimEnd(), comment: null };
}

function scalar(value, line) {
  const v = value.trim();
  if (v === '') return null;
  if (v.startsWith('"') || v.startsWith("'")) {
    const q = v[0];
    if (!v.endsWith(q) || v.length < 2) throw new SubsetError(line, 'unterminated quoted string');
    const inner = v.slice(1, -1);
    return q === '"' ? inner.replace(/\\"/g, '"').replace(/\\\\/g, '\\') : inner.replace(/''/g, "'");
  }
  if (/^[&*!]/.test(v)) throw new SubsetError(line, 'anchors, aliases and tags are outside the YAML subset');
  if (/^[|>][+-]?\d*$/.test(v)) throw new SubsetError(line, 'multi-line scalars are outside the YAML subset');
  if (/^[[{]/.test(v)) throw new SubsetError(line, 'flow collections ([] or {}) are outside the YAML subset');
  if (v === 'true' || v === 'false') return v === 'true';
  if (v === 'null' || v === '~') return null;
  if (/^-?\d+(?:\.\d+)?$/.test(v)) return Number(v);
  return v;
}

function tokenize(text, firstLine) {
  const lines = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = firstLine + i;
    if (/^\s*$/.test(raw) || /^\s*#/.test(raw)) return;
    if (/^\t| \t/.test(raw.match(/^\s*/)[0])) throw new SubsetError(line, 'tabs are not allowed in indentation');
    const indent = raw.match(/^ */)[0].length;
    const { text: body, comment } = stripComment(raw.slice(indent));
    lines.push({ indent, body, comment, line });
  });
  return lines;
}

/** Parses the kit YAML subset. Returns { data, comments, errors }. */
export function parseYaml(text, { firstLine = 1, prefix = '' } = {}) {
  const comments = new Map();
  const errors = [];
  let lines;
  try {
    lines = tokenize(text, firstLine);
  } catch (e) {
    return { data: {}, comments, errors: [{ rule: 'yaml-subset', line: e.line, message: e.message }] };
  }
  let pos = 0;

  function parseBlock(indent, path) {
    if (pos >= lines.length) return null;
    return lines[pos].body.startsWith('- ') || lines[pos].body === '-' ? parseList(indent, path) : parseMap(indent, path);
  }

  function parseMap(indent, path, into = {}) {
    while (pos < lines.length && lines[pos].indent === indent && !lines[pos].body.startsWith('-')) {
      const { body, comment, line } = lines[pos];
      const m = body.match(/^("[^"]+"|'[^']+'|[^:]+?):(?:\s+(.*))?$/);
      if (!m) throw new SubsetError(line, `expected "key: value", got "${body}"`);
      const key = m[1].replace(/^["']|["']$/g, '');
      const keyPath = path ? `${path}.${key}` : key;
      if (Object.prototype.hasOwnProperty.call(into, key)) errors.push({ rule: 'duplicate-key', line, message: `key "${prefix}${keyPath}" appears twice` });
      if (comment) comments.set(keyPath, comment);
      pos += 1;
      if (m[2] !== undefined && m[2] !== '') {
        into[key] = scalar(m[2], line);
      } else if (pos < lines.length && lines[pos].indent > indent) {
        into[key] = parseBlock(lines[pos].indent, keyPath);
      } else if (pos < lines.length && lines[pos].indent === indent && lines[pos].body.startsWith('-')) {
        into[key] = parseList(indent, keyPath);
      } else {
        into[key] = null;
      }
    }
    if (pos < lines.length && lines[pos].indent > indent) throw new SubsetError(lines[pos].line, 'unexpected indentation');
    return into;
  }

  function parseList(indent, path) {
    const out = [];
    while (pos < lines.length && lines[pos].indent === indent && (lines[pos].body.startsWith('- ') || lines[pos].body === '-')) {
      const { body, line, comment } = lines[pos];
      const rest = body.slice(1).trimStart();
      const itemPath = `${path}.${out.length}`;
      if (comment) comments.set(itemPath, comment);
      if (/^("[^"]+"|'[^']+'|[\w-]+):(\s|$)/.test(rest)) {
        // List item that is a flat map: first key on the dash line, the rest indented under it.
        const childIndent = indent + (body.length - rest.length);
        lines[pos] = { indent: childIndent, body: rest, comment, line };
        out.push(parseMap(childIndent, itemPath));
      } else if (rest === '') {
        pos += 1;
        out.push(pos < lines.length && lines[pos].indent > indent ? parseBlock(lines[pos].indent, itemPath) : null);
      } else {
        out.push(scalar(rest, line));
        pos += 1;
      }
    }
    return out;
  }

  let data = {};
  try {
    if (lines.length) {
      if (lines[0].indent !== 0) throw new SubsetError(lines[0].line, 'top level must not be indented');
      data = parseBlock(0, '') ?? {};
      if (pos < lines.length) throw new SubsetError(lines[pos].line, 'unexpected content after the top-level block');
    }
  } catch (e) {
    if (!(e instanceof SubsetError)) throw e;
    errors.push({ rule: 'yaml-subset', line: e.line, message: e.message });
  }
  return { data, comments, errors };
}

function splitFrontmatter(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  const m = normalized.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { front: null, body: normalized, bodyLine: 1 };
  return { front: m[1], body: normalized.slice(m[0].length), bodyLine: m[0].split('\n').length };
}

function readSections(body, bodyLine) {
  const sections = [];
  let fence = false;
  let current = null;
  body.split('\n').forEach((raw, i) => {
    const line = bodyLine + i;
    if (/^\s*(```|~~~)/.test(raw)) fence = !fence;
    const h = !fence && raw.match(/^##\s+(.+?)\s*#*\s*$/);
    if (h) {
      current = { title: h[1].trim(), line, lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push({ raw, line });
    }
  });
  return sections.map((s) => ({ title: s.title, line: s.line, body: s.lines.map((l) => l.raw).join('\n'), lines: s.lines }));
}

function yamlBlocks(section) {
  const blocks = [];
  let open = null;
  for (const { raw, line } of section.lines) {
    if (!open && /^\s*```ya?ml\s*$/.test(raw)) open = { first: line + 1, rows: [] };
    else if (open && /^\s*```\s*$/.test(raw)) {
      blocks.push({ text: open.rows.join('\n'), firstLine: open.first });
      open = null;
    } else if (open) open.rows.push(raw);
  }
  return blocks;
}

/** Parses a DESIGN.md text into tokens, sections, direction, variants and structural errors. */
export function parseDesignMd(text) {
  const { front, body, bodyLine } = splitFrontmatter(text);
  const errors = [];
  const comments = new Map();
  const front_ = front === null ? { data: {}, comments: new Map(), errors: [] } : parseYaml(front, { firstLine: 2 });
  errors.push(...front_.errors);
  front_.comments.forEach((v, k) => comments.set(k, v));
  const data = { ...front_.data };
  const sections = readSections(body, bodyLine);

  const seen = new Map();
  for (const s of sections) {
    if (seen.has(s.title)) errors.push({ rule: 'duplicate-section', line: s.line, message: `section "${s.title}" appears twice (first at line ${seen.get(s.title)})` });
    else seen.set(s.title, s.line);
  }

  let direction = null;
  let variants = [];
  for (const s of sections) {
    for (const block of yamlBlocks(s)) {
      const parsed = parseYaml(block.text, { firstLine: block.firstLine });
      errors.push(...parsed.errors);
      if (s.title === 'Direction') direction = parsed.data;
      else if (s.title === 'Surface Variants') variants = Array.isArray(parsed.data) ? parsed.data : parsed.data?.variants ?? [];
      else {
        for (const [key, value] of Object.entries(parsed.data)) {
          if (Object.prototype.hasOwnProperty.call(data, key)) errors.push({ rule: 'duplicate-key', line: block.firstLine, message: `top-level key "${key}" is defined more than once in the document` });
          else data[key] = value;
        }
        parsed.comments.forEach((v, k) => comments.set(k, v));
      }
    }
  }
  return { data, comments, sections, direction, variants, errors, hasFrontmatter: front !== null };
}

/** Resolves "{group.token}" (or "{group.token.prop}") against the data; returns undefined when broken. */
export function resolveRef(data, value, depth = 0) {
  if (typeof value !== 'string') return value;
  const m = value.match(REF);
  if (!m) return value;
  if (depth > 8) return undefined;
  let node = data;
  for (const part of m[1].split('.')) {
    if (node === null || typeof node !== 'object' || !(part in node)) return undefined;
    node = node[part];
  }
  return resolveRef(data, node, depth + 1);
}

export function isRef(value) {
  return typeof value === 'string' && REF.test(value);
}

/** Every leaf as [path, value]. */
export function leaves(node, path = '') {
  if (node === null || typeof node !== 'object') return [[path, node]];
  return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}

function quote(value) {
  if (typeof value !== 'string') return String(value);
  if (value === '' || /^[\s]|[\s]$|[:#{}[\],&*!|>'"%@`]|^-|^(true|false|null|~)$|^-?\d+(\.\d+)?$/.test(value)) return JSON.stringify(value);
  return value;
}

/** Serializes data back to the YAML subset, keeping trailing comments by path. */
export function stringifyYaml(data, comments = new Map(), indent = 0, path = '') {
  const pad = ' '.repeat(indent);
  const out = [];
  const note = (p) => (comments.get(p) ? ` # ${comments.get(p)}` : '');
  if (Array.isArray(data)) {
    data.forEach((item, i) => {
      const p = `${path}.${i}`;
      if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
        const inner = stringifyYaml(item, comments, indent + 2, p).split('\n');
        out.push(`${pad}- ${inner[0].trimStart()}`, ...inner.slice(1));
      } else out.push(`${pad}- ${quote(item)}${note(p)}`);
    });
    return out.join('\n');
  }
  for (const [key, value] of Object.entries(data)) {
    const p = path ? `${path}.${key}` : key;
    if (value !== null && typeof value === 'object') {
      if (Array.isArray(value) && value.length === 0) {
        out.push(`${pad}${key}: []`.replace(': []', ':') + note(p));
        continue;
      }
      out.push(`${pad}${key}:${note(p)}`);
      out.push(stringifyYaml(value, comments, indent + 2, p));
    } else out.push(`${pad}${key}: ${value === null ? '' : quote(value)}`.trimEnd() + note(p));
  }
  return out.join('\n');
}

/** Finds the section with this title. */
export function section(doc, title) {
  return doc.sections.find((s) => s.title === title) ?? null;
}
