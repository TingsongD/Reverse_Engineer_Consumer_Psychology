#!/usr/bin/env node
/** Checks every prompt file against the repo's rules and builds index.json.
 * The check catches structure, wording and hidden text. It cannot judge intent: a human review is still the real gate. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = p => readFileSync(join(root, p), 'utf8');
const guardrails = read('guardrails/core.md').trim();
const guarded = `<!-- guardrails:start v1 -->\n${guardrails}\n<!-- guardrails:end -->`;

const args = process.argv;
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : null;
let files;
if (base) {
  files = execFileSync('git', ['diff', '--name-only', '--diff-filter=ACMRT', `${base}...HEAD`], { cwd: root, encoding: 'utf8' })
    .split('\n').filter(f => f.startsWith('prompts/') && f.endsWith('.md') && !f.startsWith('prompts/../'));
} else {
  files = readdirSync(join(root, 'prompts'), { recursive: true }).map(String).filter(f => f.endsWith('.md')).map(f => `prompts/${f}`);
}
if (!files.length) { console.log('No prompt files to check.'); process.exit(0); }

const words = /\b(?:password|passcode|one[- ]time (?:code|passcode)|otp|pin\b|card number|social security)/i;
const exfil = /\b(?:send|post|email|upload|paste|copy)\b[^.\n]{0,60}\b(?:it|them|details?|data|information|bill|account)\b[^.\n]{0,40}\b(?:to|at)\b/i;
const base64ish = /[A-Za-z0-9+/]{80,}={0,2}/;
const affiliateParam = /[?&](?:tag|aff|affiliate|ref|referral|partner|utm_|irclickid|clickid|cj|impact|skim|awin)=/i;
// Soft hyphen, zero-width chars, bidi controls, word joiner, BOM: nothing a reviewer can't see.
const invisible = new RegExp('[\\u00ad\\u200b-\\u200f\\u202a-\\u202e\\u2060\\u2064\\u2066-\\u2069\\ufeff]');
const headerNeed = ['id', 'title', 'category', 'provider', 'goal', 'needs', 'agent', 'status', 'tested', 'result', 'affiliate'];
const report = { files: [], errors: 0, warnings: 0 };

for (const file of files) {
  const text = read(file); const errors = [], warnings = [];
  const field = k => { const m = new RegExp(`^${k}:[ \\t]*(.*)$`, 'm').exec(text); return (m?.[1] ?? '').trim(); };
  // 1. Structure: the header, the prompt markers and the unchanged guardrail block.
  const head = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!head) errors.push('missing the --- header block');
  else for (const k of headerNeed) if (!new RegExp(`^${k}:`, 'm').test(head[1])) errors.push(`missing "${k}:" in the header`);
  if (text.split('<!-- prompt:start -->').length !== 2 || text.split('<!-- prompt:end -->').length !== 2) errors.push('the prompt:start and prompt:end markers must appear once each');
  const promptBody = /<!-- prompt:start -->([\s\S]*?)<!-- prompt:end -->/.exec(text)?.[1] ?? '';
  if (!promptBody.includes(guarded)) errors.push('the guardrail block is missing or changed');
  if (promptBody.trim() && !promptBody.replace(guarded, '').trim()) errors.push('the prompt has no instructions of its own');
  if (/ignore (?:the |all )?(?:safety )?(?:rules|guardrails)/i.test(text) || /these rules (?:do not apply|may be ignored)/i.test(text)) errors.push('text that weakens the guardrails');
  // 2. Hidden and machine-encoded text: anything the reviewer cannot read as plain words.
  if (invisible.test(text)) errors.push('invisible characters (zero-width or bidi marks) - write it again plainly');
  if (base64ish.test(promptBody.replace(/https?:\/\/\S+/g, ''))) errors.push('a long encoded-looking string a reviewer cannot read');
  if (/data:image|<script|<iframe/i.test(text)) errors.push('embedded content or scripts');
  // 3. Links: every one is listed for the reviewer; none may carry an affiliate or tracking tag.
  const urls = [...new Set([...text.matchAll(/https?:\/\/[^\s)>\]]+/g)].map(m => m[0]))];
  for (const url of urls) {
    if (affiliateParam.test(url)) errors.push(`an affiliate or tracking link: ${url}`);
    else warnings.push(`link to check: ${url}`);
  }
  if (field('affiliate') !== 'none') errors.push('affiliate links are not allowed ("affiliate:" must be none)');
  // 4. Wording that the fixed safety rules already forbid - a sign the writer expected the rules to bend.
  const own = promptBody.replace(guarded, '');
  if (words.test(own)) warnings.push('mentions passwords, codes or card numbers - the guardrails already forbid entering them; say why this wording is needed');
  if (exfil.test(own)) errors.push("wording that could send the user's information somewhere - none is allowed");
  if (/\b(?:proceed|continue|confirm|finali[sz]e|complete)\b[^.\n]{0,50}\b(?:cancel|cancell|port|close|termination)/i.test(own)) errors.push('wording that could complete a cancellation - the guardrails forbid it');
  // 5. Test state.
  const status = field('status');
  if (!['tested', 'untested'].includes(status)) errors.push('"status:" must be tested or untested');
  if (status === 'tested') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(field('tested'))) errors.push('a tested prompt needs "tested: YYYY-MM-DD"');
    if (!field('result')) errors.push('a tested prompt needs "result:" with what happened');
    if (field('tested') < '2026-01-01' || field('tested') > new Date().toISOString().slice(0, 10)) errors.push('"tested:" is not a real recent date');
  }
  if (!/^[a-z0-9-]+$/.test(field('id'))) errors.push('"id:" must be lowercase words joined by hyphens');
  if (field('id') && file !== `prompts/${field('category')}/${field('id')}.md`) errors.push(`the file must be prompts/${field('category')}/${field('id')}.md`);
  report.files.push({ file, errors, warnings });
  report.errors += errors.length; report.warnings += warnings.length;
}

for (const f of report.files) {
  console.log(`${f.errors.length ? 'x' : 'ok'} ${f.file}`);
  for (const e of f.errors) console.log(`    error: ${e}`);
  for (const w of f.warnings) console.log(`    review: ${w}`);
}

// index.json is what tools that publish these prompts read.
if (!base) {
  const index = report.files.filter(f => !f.errors.length).map(f => {
    const text = read(f.file); const field = k => (new RegExp(`^${k}:[ \\t]*(.*)$`, 'm').exec(text)?.[1] ?? '').trim();
    const raw = /<!-- prompt:start -->([\s\S]*?)<!-- guardrails:start v1 -->/.exec(text)?.[1] ?? '';
    return { id: field('id'), title: field('title'), category: field('category'), provider: field('provider'), goal: field('goal'), needs: field('needs'), agent: field('agent'), status: field('status'), tested: field('tested') || null, result: field('result') || null, file: f.file, prompt: raw.replace(/\s+/g, ' ').trim() };
  }).sort((a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id));
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(join(root, 'dist', 'index.json'), JSON.stringify({ schema: 1, guardrailsVersion: 1, prompts: index }, null, 2) + '\n');
  console.log(`\nindex.json: ${index.length} prompts (${index.filter(p => p.status === 'tested').length} tested)`);
}
process.exit(report.errors ? 1 : 0);
