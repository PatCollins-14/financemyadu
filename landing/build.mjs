// Builds landing/index.html from landing/index.src.html:
//  1. (retired) Get Pre-Qualified CTAs open the on-page GHL form modal; no LendingPad URL is injected
//  2. adds "(ARV)" after every "after renovation" / "after-renovation" in the page text
//     ("After-Renovation (ARV) HELOC", "after-renovation value (ARV)"), except inside elements marked
//     data-no-arv (the headline and tab title read exactly "After Renovation Value HELOC", Pat 2026-11-24)
//  2b. capitalizes every "Renovation" and "Remodel" (renovations, remodels, remodeled, remodeling too) in the
//     page text, the title, the description, image alt text and labels (Pat's rule, 2026-11-21)
//  2c. puts every section and card heading (h2, h3) in Title Case (Pat, 2026-11-24)
//  3. joins the last two words of every text block with a no-break space (no orphan words), except the
//     thank-you sentence which must stay exact
//  4. fails on: banned phrases (config/banned-phrases.json; dollar figures and percentages only inside
//     <article data-scenario>), any name of the program's source company, Pat's name outside the footer and
//     the advisor card, a missing "(ARV)", a lowercase renovation/remodel, a leftover {{...}}, any native
//     form or input (the GHL iframe is the only collector), leftover LendingPad links, leftover "loan advisor"
//     wording, a missing GHL embed placeholder, or a missing thank-you sentence
// Run: node landing/build.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
let html = fs.readFileSync(path.join(here, 'index.src.html'), 'utf8');

// Runs fn on the page's text only: never inside tags (attributes), scripts, styles or comments
function onText(h, fn) {
  return h.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>)/)
    .map((part, i) => (i % 2 ? part : fn(part))).join('');
}

// ---- 1. application link retired: CTAs open the pre-qualification modal ----
if (html.includes('{{APPLY_URL}}')) {
  console.error('BUILD FAILED\n - leftover {{APPLY_URL}} (CTAs should open the pre-qualification modal)');
  process.exit(1);
}

// ---- 2. (ARV) after every "after renovation" ----
const AFTER_RENO = /\b(after(?:-|&#8209;|‑|&nbsp;| )renovation)((?:\s|&nbsp;)+value)?(?!(?:\s|&nbsp;)*\(ARV\))(?!(?:\s|&nbsp;)+value(?:\s|&nbsp;)*\(ARV\))/gi;
const NO_ARV = /<(\w+)\b[^>]*\sdata-no-arv\b[^>]*>[\s\S]*?<\/\1>/g;
const keptAsIs = [];
html = html.replace(NO_ARV, m => { keptAsIs.push(m); return `\u0000NOARV${keptAsIs.length - 1}\u0000`; });
html = onText(html, t => t.replace(AFTER_RENO, (m, a, v) => `${a}${v || ''}&nbsp;(ARV)`));
html = html.replace(/\u0000NOARV(\d+)\u0000/g, (m, i) => keptAsIs[+i]);

// ---- 2b. "Renovation" and "Remodel" always capitalized (Pat's rule) ----
const RENO_WORDS = /\b(renovations?|remodel(?:s|ed|ing)?)\b/gi;
const capWord = w => w.charAt(0).toUpperCase() + w.slice(1);
html = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>)/).map((part, i) => i % 2
  ? part.replace(/\b(content|alt|aria-label|title)="([^"]*)"/g, (a, k, v) => k + '="' + v.replace(RENO_WORDS, capWord) + '"')
  : part.replace(RENO_WORDS, capWord)).join('');

// ---- 2c. Title Case for every h2 and h3 ----
// Capitalize each word; short articles, conjunctions and prepositions stay lowercase unless they come first.
// Acronyms (ADU, HELOC, ARV) and entities (&nbsp;, &#8209;) are left alone; hyphenated words get both parts capitalized.
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'off', 'on', 'or', 'per', 'the', 'to', 'up', 'via', 'vs', 'vs.']);
function titleCase(text, state) {
  return text.replace(/&#?\w+;|[A-Za-z][A-Za-z'’.]*(?:(?:-|&#8209;)[A-Za-z][A-Za-z'’]*)*/g, word => {
    if (word.startsWith('&')) return word;
    const first = state.first; state.first = false;
    return word.split(/(-|&#8209;)/).map((part, i) => {
      if (i % 2) return part;
      if (!first && i === 0 && SMALL.has(part.toLowerCase())) return part.toLowerCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    }).join('');
  });
}
html = html.replace(/(<h([23])\b[^>]*>)([\s\S]*?)(<\/h\2>)/g, (m, open, lvl, inner, close) => {
  const state = { first: true };
  const segs = inner.split(/(<[^>]+>)/).map((p, i) => (i % 2 ? p : titleCase(p, state)));
  // the last word is always capitalized ("What It Pays For")
  for (let i = segs.length - 1; i >= 0; i -= 1) {
    if (i % 2 || !/[A-Za-z]/.test(segs[i].replace(/&#?\w+;/g, ''))) continue;
    segs[i] = segs[i].replace(/\b([a-z]+)(?=(?:[^A-Za-z&]|&#?\w+;)*$)/, w => w.charAt(0).toUpperCase() + w.slice(1));
    break;
  }
  return open + segs.join('') + close;
});

// ---- 3. no orphan words ----
const THANKS = "You're all set — your next steps are on the way. We just emailed you 3 steps: 1) start your application, 2) authorize your credit pull, 3) upload your documents and ADU plans. Check your inbox, and your spam or promotions folder, if you don't see it in a few minutes.";
const thanksBlock = html.match(/<div class="prequal-thanks"[\s\S]*?<\/div>/);
if (thanksBlock) html = html.replace(thanksBlock[0], '\u0000THANKS\u0000');
const parts = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/);
const TAGS = 'h1|h2|h3|h4|p|li|button|summary|figcaption|blockquote|dt|dd|a|span|small|div|em|strong|b';
// A "word" may contain numeric entities such as &#8209; (no-break hyphen), but never &nbsp;
const WORD = '(?:[^\\s<>&;]|&#\\d+;)+';
const lastTwo = new RegExp('(' + WORD + ') (' + WORD + ')(</(?:' + TAGS + ')>)', 'g');
for (let i = 0; i < parts.length; i += 2) parts[i] = parts[i].replace(lastTwo, '$1&nbsp;$2$3');
html = parts.join('').replace('\u0000THANKS\u0000', thanksBlock ? thanksBlock[0] : '');

// ---- 4. checks ----
const textOf = h => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&middot;/g, '·').replace(/&amp;/g, '&').replace(/&#8209;/g, '-').replace(/&#?\w+;/g, ' ').replace(/\s+/g, ' ');
// Dollar figures and percentages are allowed only inside the labeled hypothetical examples (<article data-scenario>)
const scenarioFree = html.replace(/<article[^>]*data-scenario[^>]*>[\s\S]*?<\/article>/g, ' ');
const SCENARIO_ONLY = ['dollar-amount', 'percent'];
const banned = JSON.parse(read('config/banned-phrases.json'));
let body = textOf(html), bodyNoScenario = textOf(scenarioFree);
for (const ok of banned.allowedExact) { body = body.split(ok).join(' '); bodyNoScenario = bodyNoScenario.split(ok).join(' '); }
const problems = [];
for (const p of banned.patterns) {
  const hay = SCENARIO_ONLY.includes(p.id) ? bodyNoScenario : body;
  const m = hay.match(new RegExp(p.re, 'i'));
  if (m) problems.push(`${p.id}: "${m[0]}"`);
}
// Every trace of the company behind the program deck, checked in the whole file (markup, scripts, file names)
const SOURCE_NAMES = /reno\s*-?fi|quorum|qfcu|federal credit union|powered by|partners\.\w+\.org/i;
const hit = html.match(SOURCE_NAMES);
if (hit) problems.push(`source company name: "${hit[0]}"`);
// Pat's name only in the footer (licensing lines) and the advisor card; everywhere else the page says "your Loan Officer"
const noFooter = html.replace(/<footer[\s\S]*?<\/footer>/, ' ').replace(/<section[^>]*aria-labelledby="advisor-title"[\s\S]*?<\/section>/, ' ').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ');
const pat = noFooter.match(/[^<>"]{0,40}\b(Pat|Collins)\b[^<>"]{0,40}/);
if (pat) problems.push(`Pat's name outside the footer: "${pat[0].trim()}"`);
// Every "after renovation" in the text carries (ARV)
const missingArv = textOf(html.replace(NO_ARV, ' ')).match(/after[- ]renovation(?! value \(ARV\))(?! \(ARV\))[^.]{0,20}/i);
if (missingArv) problems.push(`"after renovation" without (ARV): "${missingArv[0]}"`);
// Every renovation / remodel word is capitalized (page text, title and description)
const lowerReno = (textOf(html) + ' ' + (html.match(/<title[^>]*>[^<]*|content="[^"]*"|alt="[^"]*"|aria-label="[^"]*"/g) || []).join(' ')).match(/\b(renovations?|remodel(?:s|ed|ing)?)\b/);
if (lowerReno) problems.push(`lowercase "${lowerReno[0]}" (Pat's rule: Renovation / Remodel)`);
if (/\[PAT:|DRAFT/i.test(textOf(html))) problems.push('visible placeholder or DRAFT text');
if (/\{\{\w+\}\}/.test(html)) problems.push('leftover template field: ' + html.match(/\{\{\w+\}\}/)[0]);
// This site's own markup collects nothing. The GHL iframe (pasted later) is the only collector.
if (/<form[\s>]|<input[\s>]|<textarea[\s>]|<select[\s>]/i.test(html)) problems.push('a native form or input is on the page (the GHL embed is the only collector)');
if (/lendingpad\.com/i.test(html)) problems.push('a LendingPad application link is still on the page');
if (/loan advisor|mortgage loan originator/i.test(html)) problems.push('leftover advisor or Mortgage Loan Originator wording (use Loan Officer)');
const visibleNoInternal = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ');
if (/\badvis[eo]r\b/i.test(visibleNoInternal)) problems.push('visible "advisor" or "adviser" wording remains (use Loan Officer)');
if (!html.includes('<!-- GHL_FORM_EMBED -->')) problems.push('missing GHL embed marker comment');
const htmlNoComments = html.replace(/<!--[\s\S]*?-->/g, ' ');
if (!/api\.leadconnectorhq\.com\/widget\/form\/cY9CLa5BeXGJlShKDidn/.test(htmlNoComments)) problems.push('missing the GoHighLevel pre-qualification iframe');
const embedScripts = htmlNoComments.match(/link\.msgsndr\.com\/js\/form_embed\.js/g) || [];
if (embedScripts.length !== 1) problems.push('form_embed.js should load exactly once (found ' + embedScripts.length + ')');
if (/Form coming(?:&nbsp;|\s)soon/.test(htmlNoComments)) problems.push('the "Form coming soon" stand-in is still on the page');
const thanksPlain = textOf((html.match(/<div class="prequal-thanks"[\s\S]*?<\/div>/) || [''])[0]).replace(/\s+/g, ' ').trim();
if (thanksPlain !== THANKS) problems.push('thank-you sentence is missing or was altered');
const ctaCount = (html.match(/data-open-prequal/g) || []).length;
if (ctaCount < 6) problems.push('expected every Get Pre-Qualified CTA to open the modal (found ' + ctaCount + ')');
if (problems.length) { console.error('BUILD FAILED\n - ' + problems.join('\n - ')); process.exit(1); }

fs.writeFileSync(path.join(here, 'index.html'), html);
console.log('landing/index.html written,', Math.round(html.length / 1024), 'KB; checks passed');
