import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

export const RULE_ID = /\b(?:CC|BM|FM|MM)-\d{2,3}(?:\.\d+)?\b/g;

export async function files(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await files(full));
    else out.push(full);
  }
  return out.sort();
}

export function frontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  return Object.fromEntries(match[1].split('\n').map(line => line.match(/^([a-z][\w-]*):\s*(.+)$/)).filter(Boolean).map(m => [m[1], m[2].trim()]));
}

export function markdownLinks(text) {
  return [...text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)].map(match => match[1]).filter(link => !/^(?:https?:|#|mailto:)/.test(link) && /(?:\.md(?:#.*)?$|\/)/.test(link));
}

export async function fixtureExpectation(dir) {
  return JSON.parse(await readFile(path.join(dir, 'expect.json'), 'utf8'));
}

export function findings(text, rules) {
  return rules.filter(rule => new RegExp(rule.pattern, rule.flags ?? 'i').test(text)).map(rule => rule.id).sort();
}
