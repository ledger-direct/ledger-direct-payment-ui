/**
 * The QR code of an expired request is blurred by the stylesheet alone, so it
 * is blurred without the script too. The template renders `[data-ld-qr-box]`
 * with the class `is-void` in `expired` and the server's code as an `<img>`
 * inside `[data-ld-qr]` (LD-0037); the script replaces it with an
 * `<svg>` and toggles the class. Both codes must be blurred, nothing else.
 *
 * There is no browser here, so the rules are read from the stylesheet's text
 * and matched against the ancestors of each element. The reader knows type,
 * class and attribute selectors with descendant and child combinators; a
 * selector it cannot read counts as not matching.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const STYLESHEETS = ['src/payment-page.css', 'dist/payment-page.css'];
const ROOT = new URL('../', import.meta.url);

function compound(text) {
  const parts = { tag: '*', classes: [], attrs: [] };
  const token = /(\*|[a-z][a-z0-9-]*)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/y;
  let at = 0;
  while (at < text.length) {
    token.lastIndex = at;
    const m = token.exec(text);
    if (!m) return null;
    if (m[1]) parts.tag = m[1];
    else if (m[2]) parts.classes.push(m[2]);
    else parts.attrs.push([m[3], m[4]]);
    at = token.lastIndex;
  }
  return parts;
}

function selector(text) {
  const steps = [];
  let combinator = ' ';
  for (const part of text.trim().split(/\s*(>)\s*|\s+/).filter(Boolean)) {
    if (part === '>') { combinator = '>'; continue; }
    const c = compound(part);
    if (!c) return null;
    steps.push({ combinator, compound: c });
    combinator = ' ';
  }
  return steps.length ? steps : null;
}

const fits = (c, el) => (c.tag === '*' || c.tag === el.tag)
  && c.classes.every((name) => el.classes.includes(name))
  && c.attrs.every(([name, value]) => name in el.attrs && (value === undefined || el.attrs[name] === value));

/** Does the selector match the last element of the chain (its ancestors first)? */
function matches(steps, chain, s = steps.length - 1, e = chain.length - 1) {
  if (!fits(steps[s].compound, chain[e])) return false;
  if (s === 0) return true;
  if (steps[s].combinator === '>') return e > 0 && matches(steps, chain, s - 1, e - 1);
  for (let up = e - 1; up >= 0; up--) {
    if (matches(steps, chain, s - 1, up)) return true;
  }
  return false;
}

async function blurRules(path) {
  const css = (await readFile(new URL(path, ROOT), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/(^|;)\s*filter\s*:[^;]*blur\(/.test(body)) continue;
    for (const text of selectors.split(',')) {
      const steps = selector(text);
      if (steps) rules.push(steps);
    }
  }
  return rules;
}

/** Blurred if the element or one of its ancestors is: a filter applies to everything inside. */
const blurred = (rules, chain) => chain.some((_, i) => rules.some((steps) => matches(steps, chain.slice(0, i + 1))));

const el = (tag, classes = [], attrs = {}) => ({ tag, classes, attrs });

/** The QR box as the plugins' templates render it, and the code the script draws into it. */
function qrBox(state) {
  const page = el('div', ['ld-page'], { 'data-ld-page': '', 'data-ld-state': state });
  const side = el('aside', ['ld-col', 'ld-col--side']);
  const details = el('details', ['ld-qr'], { 'data-ld-qr-details': '', open: '' });
  const box = el('div', state === 'expired' ? ['ld-qr-box', 'is-void'] : ['ld-qr-box'], { 'data-ld-qr-box': '' });
  const host = el('div', [], { 'data-ld-qr': '', 'data-ld-qr-label': 'QR code' });
  const inBox = [page, side, details, box];
  return {
    box: inBox,
    serverCode: [...inBox, host, el('img', [], { src: 'data:image/svg+xml;base64,', alt: 'QR code', width: '220', height: '220' })],
    scriptCode: [...inBox, host, el('svg', [], { role: 'img', 'aria-label': 'QR code' })],
    notice: [...inBox, el('div', ['ld-qr-void'], { 'data-ld-qr-void': '' })],
  };
}

for (const path of STYLESHEETS) {
  test(`${path}: an expired request's QR code is blurred, the server's image as the script's code`, async () => {
    const rules = await blurRules(path);
    const expired = qrBox('expired');
    assert.ok(blurred(rules, expired.serverCode), 'the server-rendered <img> in [data-ld-qr] is not blurred');
    assert.ok(blurred(rules, expired.scriptCode), 'the script\'s <svg> in [data-ld-qr] is not blurred');
  });

  test(`${path}: the notice over an expired code, the box and a valid code stay sharp`, async () => {
    const rules = await blurRules(path);
    const expired = qrBox('expired');
    assert.ok(!blurred(rules, expired.notice), 'the notice [data-ld-qr-void] is blurred');
    assert.ok(!blurred(rules, expired.box), 'the box [data-ld-qr-box] itself is blurred');
    const waiting = qrBox('waiting');
    assert.ok(!blurred(rules, waiting.serverCode), 'a waiting request\'s <img> is blurred');
    assert.ok(!blurred(rules, waiting.scriptCode), 'a waiting request\'s <svg> is blurred');
  });
}
