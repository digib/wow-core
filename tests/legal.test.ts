// legal.ts against recorded answers (tests/fixtures/legal/: Riigi Teataja's for one act, cut to two
// sections, and EUR-Lex's for one directive as adopted and consolidated), none calling the sites, with
// the sources of the places WOW.md lists (places.ts); and legal-check.ts on made-up texts, in a
// repository's commits and branch, and in the gate.
// legal-check: skip-file (its texts are made-up references, checked here)
/**
 * @userStory Story 10: What the team must follow is read from its source
 * @covers AC.10.1.1 AC.10.1.2 AC.10.1.3 AC.10.1.4 AC.10.1.5 AC.10.1.6 AC.10.1.7 AC.10.1.8 AC.10.1.9 AC.10.1.10
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { body, isSource, problems, references, type Text } from '../.agents/skills/legal/legal-check.ts';
import { main } from '../.agents/skills/legal/legal.ts';
import { every, places } from '../.agents/skills/legal/places.ts';
import { day, type Reading, readings, RECORD } from '../.wow/scripts/sources.ts';
import { copyTree, filled, git, groupless, node, run, scratch, wow } from './helpers.ts';

const GATE = '.agents/skills/legal/gate.ts';

const FIXTURES = join(wow, 'tests/fixtures/legal');
const API = 'https://www.riigiteataja.ee/public-api/api/v1';
const ANSWERS: Record<string, string> = {
  [`${API}/akt/lyhendid`]: 'ee-lyhendid.json',
  [`${API}/akt/130062026129?leiaKehtiv=true`]: 'ee-akt-130062026129.json',
  [`${API}/akt/163383/redaktsioonid`]: 'ee-redaktsioonid-163383.json',
  [`${API}/akt/130062026129/xml`]: 'ee-130062026129.xml',
  'https://publications.europa.eu/resource/celex/32006L0112': 'eu-32006L0112-eng.html',
  'https://publications.europa.eu/resource/celex/02006L0112-20250101': 'eu-02006L0112-20250101-eng.html',
};
const get = async (url: string) => {
  const file = ANSWERS[url];
  if (!file) throw new Error(`${url} isn't recorded`);
  return readFileSync(join(FIXTURES, file), 'utf8');
};

/** The places wow-core's own WOW.md lists, eu and ee, with their sources from places/ */
const PLACES = await places(wow);
/** What the check asks, as the hook does: every place's source found */
const SOURCES = await every();

/** legal.ts run on the recorded answers in a repository's root, on 8 December 2026, with wow's places'
 * sources, or the ones the root's WOW.md lists where `listed` */
async function reader(root: string | null, ...args: string[]) {
  const [out, err]: string[][] = [[], []];
  const listed = args[0] === '--listed';
  const status = await main(listed ? args.slice(1) : args, { get, root, now: '2026-12-08', ...(listed ? {} : { sources: PLACES.sources }), print: (l) => out.push(l), warn: (l) => err.push(l) });
  return { status, out: out.join('\n'), err: err.join('\n') };
}
const recorded = (root: string) => readings(readFileSync(join(root, RECORD), 'utf8'));

test('reads a section in force by its abbreviation, with the version, its days, its address and the later versions', async () => {
  const root = scratch();
  const r = await reader(root, 'ee', 'KMS', '10¹');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^# KMS: Käibemaksuseadus\nVersion 130062026129, in force 2026-10-01 to 2026-12-31$/m);
  assert.match(r.out, /^Note: a later version, 101122026002, comes into force 2027-01-01: read it with --on 2027-01-01$/m);
  assert.match(r.out, /^## KMS § 10¹\n<https:\/\/www\.riigiteataja\.ee\/akt\/130062026129#para10b1>$/m);
  assert.match(r.out, /^\(3\) Käesoleva paragrahvi lõigetes 1 ja 2/m);
  assert.match(r.out, /^ {2}3\) käesolevas lõikes nimetatud tingimustele vastava kauba ja teenuse käive kokku ei ületanud eelmisel kalendriaastal/m);
  assert.doesNotMatch(r.out, /RT I|avaldamineKuupaev|2021-02-23/, 'amendment notes left out');
  assert.equal(readFileSync(join(root, 'docs/sources/.gitattributes'), 'utf8'), 'read.jsonl merge=union linguist-generated=true\n');
  assert.deepEqual(recorded(root), [{ read: '2026-12-08', source: 'ee', act: 'KMS', section: 'para10b1', version: '130062026129', from: '2026-10-01', to: '2026-12-31', url: 'https://www.riigiteataja.ee/akt/130062026129#para10b1' }]);
});

test('a subsection or a point by any way of writing it, an abbreviation in any case; each recorded once a day', async () => {
  const root = scratch();
  for (const asked of ['§ 10¹ lg 3 p 3', '10^1lg3p3', 'para10b1lg3p3']) {
    const r = await reader(root, 'ee', 'kms', asked);
    assert.equal(r.status, 0, r.err);
    assert.match(r.out, /^## KMS § 10¹ lg 3 p 3\n<.*#para10b1lg3p3>\n\n {2}3\) käesolevas lõikes/m, asked);
  }
  assert.equal(recorded(root).length, 1);
});

test('--on reads the version in force that day; a day before every version is refused', async () => {
  const root = scratch();
  const r = await reader(root, 'ee', 'KMS', '44lg1', '--on', '2026-11-01');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^Version 130062026129/m);
  assert.match(r.out, /200 000 eurot/);
  const before = await reader(root, 'ee', 'KMS', '44', '--on', '2020-01-01');
  assert.equal(before.status, 1);
  assert.match(before.err, /KMS had no version in force on 2020-01-01/);
  assert.equal((await reader(root, 'ee', 'KMS', '44', '--on', '1.1.2027')).status, 2);
});

test('an act or a section it lacks is named; what was found is still printed and recorded', async () => {
  const root = scratch();
  assert.equal((await reader(root, 'ee', 'KMS', '10(')).status, 1, 'a section that is no id is refused, not thrown');
  const act = await reader(root, 'ee', 'XYZ', '1');
  assert.equal(act.status, 1);
  assert.match(act.err, /Riigi Teataja has no act abbreviated XYZ/);
  const section = await reader(root, 'ee', 'KMS', '44', '999');
  assert.equal(section.status, 1);
  assert.match(section.err, /KMS version 130062026129 has no section 999 \(para999\)/);
  assert.deepEqual(recorded(root).map((r) => r.section), ['para44']);
});

test('--find prints each line holding the words under its section, and records nothing', async () => {
  const root = scratch();
  const r = await reader(root, 'ee', 'KMS', '--find', 'KASSAPÕHISE');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^## § 44 <https:\/\/www\.riigiteataja\.ee\/akt\/130062026129#para44>\n§ 44\. Kassapõhise käibemaksuarvestuse erikord$/m);
  assert.doesNotMatch(r.out, /## § 10¹/);
  assert.throws(() => readFileSync(join(root, RECORD)));
});

test('an EU article by CELEX: consolidated with its day, as adopted with a note, a number that is no CELEX refused', async () => {
  const root = scratch();
  const r = await reader(root, 'eu', '02006L0112-20250101', 'Article 14');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^# 02006L0112-20250101: COUNCIL DIRECTIVE 2006\/112\/EC of 28 November 2006 on the common system of value added tax\nVersion 02006L0112-20250101, in force 2025-01-01$/m);
  assert.match(r.out, /^## 02006L0112-20250101 Art\. 14\n<https:\/\/eur-lex\.europa\.eu\/legal-content\/EN\/TXT\/\?uri=CELEX:02006L0112-20250101#art_14>\n\nArticle 14\n1\. ‘Supply of goods’ shall mean/m);
  assert.doesNotMatch(r.out, /▼|onclick/);
  const adopted = await reader(root, 'eu', '32006L0112', '2');
  assert.equal(adopted.status, 0, adopted.err);
  assert.match(adopted.out, /^Note: 32006L0112 is the act as adopted: the text in force is its latest consolidated version, 02006L0112-<YYYYMMDD>/m);
  assert.match(adopted.out, /^1\. The following transactions shall be subject to VAT:\n\(a\) the supply of goods/m);
  assert.deepEqual(recorded(root).map((r) => [r.section, r.version, r.from]), [['art_14', '02006L0112-20250101', '2025-01-01'], ['art_2', '32006L0112', undefined]]);
  assert.equal((await reader(root, 'eu', '2006/112', '2')).status, 1);
});

test("an EU act in any of the EU's 24 official languages, asked of the Publications Office by its code; another refused", async () => {
  const asked: string[] = [];
  const spy = async (url: string, headers: Record<string, string> = {}) => { asked.push(headers['accept-language']); return get(url); };
  const eu = PLACES.sources.eu;
  const codes = { bg: 'bul', cs: 'ces', da: 'dan', de: 'deu', el: 'ell', en: 'eng', es: 'spa', et: 'est', fi: 'fin', fr: 'fra', ga: 'gle', hr: 'hrv', hu: 'hun', it: 'ita', lt: 'lit', lv: 'lav', mt: 'mlt', nl: 'nld', pl: 'pol', pt: 'por', ro: 'ron', sk: 'slk', sl: 'slv', sv: 'swe' };
  for (const lang of Object.keys(codes)) {
    const act = await eu.open('32006L0112', { lang }, spy);
    assert.match(act.section('art_2')!.url, new RegExp(`/legal-content/${lang.toUpperCase()}/TXT/`));
  }
  assert.deepEqual(asked, Object.values(codes));
  await assert.rejects(eu.open('32006L0112', { lang: 'no' }, spy), /--lang takes one of bg, cs, .*, sv, not no/);
});

test("the places a repository reads are the ones its WOW.md lists; another is refused, naming those it reads ", async () => {
  assert.deepEqual(Object.keys(PLACES.sources).sort(), ['ee', 'eu'], "wow-core's WOW.md lists both, and places/ holds their sources");
  const root = scratch();
  writeFileSync(join(root, 'WOW.md'), '---\nplaces: [ee, lv]\n---\n');
  const read = await reader(root, '--listed', 'ee', 'KMS', '44');
  assert.equal(read.status, 0, read.err);
  const eu = await reader(root, '--listed', 'eu', '32006L0112', '2');
  assert.equal(eu.status, 2);
  assert.match(eu.err, /eu isn't a place this repository reads: it reads ee, the places WOW.md lists under places:; lv listed, with no <code>-legal skill to read it/);
  const none = scratch();
  const usage = await reader(none, '--listed', 'ee', 'KMS', '44');
  assert.equal(usage.status, 2);
  assert.match(usage.err, /it reads none/);
  const broken = scratch();
  writeFileSync(join(broken, 'WOW.md'), '---\nplaces: [ee\n---\n');
  assert.deepEqual(await places(broken), { sources: {}, missing: [] }, "a WOW.md that doesn't parse lists nothing, never throws");
});

test("a reading is recorded on its place's day, whatever the machine's zone, and the reader says which", async () => {
  assert.equal(PLACES.sources.ee.zone, 'Europe/Tallinn');
  assert.equal(PLACES.sources.eu.zone, 'Europe/Brussels');
  // 23:30 in London is 01:30 the next day in Tallinn and 00:30 in Brussels; 22:30 is 23:30 in Brussels
  assert.equal(day(new Date('2026-12-07T23:30:00Z'), 'Europe/Tallinn'), '2026-12-08');
  assert.equal(day(new Date('2026-12-07T22:30:00Z'), 'Europe/Tallinn'), '2026-12-08');
  assert.equal(day(new Date('2026-12-07T22:30:00Z'), 'Europe/Brussels'), '2026-12-07');
  const r = await reader(scratch(), 'ee', 'KMS', '44');
  assert.match(r.err, /Recorded in docs\/sources\/read\.jsonl as read on 2026-12-08, the day its source row gives/);
});

test('outside a repository, nothing is recorded and it says so', async () => {
  const r = await reader(null, 'ee', 'KMS', '44');
  assert.equal(r.status, 0, r.err);
  assert.match(r.err, /Not in a repository: nothing recorded/);
});

const READ: Reading[] = [{ read: '2026-12-08', source: 'ee', act: 'KMS', section: 'para10b1lg6', version: '130062026129', url: 'https://www.riigiteataja.ee/akt/130062026129#para10b1lg6' }];
const SOURCE = '| KMS | § 10¹ lg 6 | 130062026129 | 2026-12-08 | <https://www.riigiteataja.ee/akt/130062026129#para10b1lg6> | read |';
/** The check with wow's places' sources */
const check = (t: Text, read: Reading[]) => problems(t, read, SOURCES);
const text = (lines: string[], more: Partial<Text> = {}): Text => ({ name: 'notes.md', lines, markdown: true, added: null, linked: () => undefined, skippable: true, ...more });

test('a reference is a section sign with a number, or an article on a line naming an EU act', () => {
  assert.deepEqual(references('KMS § 10¹ lg 6 and § 44, § 20^22, § 7b2'), ['10b1', '44', '20b22', '7b2']);
  assert.deepEqual(references('GDPR Art. 6(1)(f) and Article 9 of Regulation (EU) 2016/679'), ['art6', 'art9']);
  assert.deepEqual(references('GDPR Art 6, Articles 5 and 7 of Regulation 2016/679, §§ 3–5'), ['3', '4', '5', 'art6', 'art5', 'art7']);
  assert.deepEqual(references('Article 3 of the contract'), [], 'no act named');
  assert.deepEqual(references('See https://example.test/blog/2024/12/article-3 for Article 3'), [], "an address's numbers name no act");
  assert.deepEqual(references('Section 5 of the story'), []);
  assert.deepEqual(references('GDPR Articles 44–49, §§ 3-5'), ['3', '4', '5', 'art44', 'art45', 'art46', 'art47', 'art48', 'art49'], 'a range is every section in it');
  assert.deepEqual(references('// AvTS § 43⁶, 130062026010, read 2026-12-28: https://www.riigiteataja.ee/akt/130062026010#para43b6'), ['43b6'], "a version's id or a day after a comma is no section");
  assert.deepEqual(references('KMS § 5 - 2026-12-28'), ['5']);
  assert.ok(isSource(SOURCE));
  assert.ok(!isSource('KMS § 10¹ <https://www.riigiteataja.ee/akt/130062026129#para10b1>'), 'no day, no mark');
});

test('a reference needs its source beside it, in its file or in a file it links to', () => {
  assert.match(check(text(['A seller abroad pays from the first sale over the threshold (KMS § 10¹ lg 6).']), READ).join('\n'),
    /^notes\.md:1: § 10\^1 has no source: beside it, or in a source row of this file or one it links to/);
  assert.deepEqual(check(text(['The threshold (KMS § 10¹ lg 6).', '', '## Sources', '', SOURCE]), READ), []);
  assert.deepEqual(check(text(['The threshold (KMS § 10¹ lg 6), as [the sources](law/vat.md) say.'], { linked: (t) => (t === 'law/vat.md' ? [SOURCE] : undefined) }), READ), []);
  assert.deepEqual(check(text(['"vat": "KMS § 10¹ lg 6 järgi"'], { name: 'messages/et.json', markdown: false, linked: (t) => (t === 'docs/legal/sources.md' ? [SOURCE] : undefined) }), READ), [], 'docs/legal/sources.md counts for every file');
  assert.deepEqual(check(text(['KMS § 10¹ lg 6, version 130062026129, carried over from an analysis of 2026-11-27, https://www.riigiteataja.ee/akt/130062026129#para10b1lg6']), []), [], 'carried over needs no reading');
});

test('a source marked read needs a reading of that section, in that version, that day', () => {
  assert.deepEqual(check(text([SOURCE]), READ), []);
  assert.match(check(text([SOURCE.replace('2026-12-08', '2026-12-07')]), READ)[0], /§ 10\^1 is marked read, but docs\/sources\/read\.jsonl has no reading of it in version 130062026129 on 2026-12-07/);
  assert.match(check(text([SOURCE.replaceAll('130062026129', '101122026002')]), READ)[0], /in version 101122026002/);
  assert.match(check(text([SOURCE.replace('§ 10¹', '§ 11')]), READ)[0], /§ 11 is marked read/);
  const range = '| GDPR | Art. 44–46 | 02016R0679-20160504 | 2026-12-28 | <https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02016R0679-20160504#art_44> | read |';
  const gdpr = (n: number): Reading => ({ read: '2026-12-28', source: 'eu', act: '02016R0679-20160504', section: `art_${n}`, version: '02016R0679-20160504', url: '' });
  assert.deepEqual(check(text(['Transfers follow GDPR Art. 45.', range]), [44, 45, 46].map(gdpr)), [], 'a range in a source sources each section in it');
  assert.match(check(text([range]), [44, 46].map(gdpr)).join('\n'), /Art\. 45 is marked read/, 'each section of a range is read');
  assert.deepEqual(check(text(['KMS § 10 p 3, read 2026-12-08: https://www.riigiteataja.ee/akt/130062026129#para10p3']), [{ ...READ[0], section: 'para10p3' }]), [], 'a point with no subsection is its section');
  assert.match(check(text(['KMS § 10¹ read 2026-12-08 at https://example.test/kms']), READ)[0], /names no version: link the version read \(riigiteataja\.ee\/akt\/<version>#<section>, or CELEX:<number>\), or mark it carried over/);
});

test("only added lines count; code in Markdown is an example; a file holding the marker isn't read", () => {
  assert.deepEqual(check(text(['Old: KMS § 10¹.', 'New line.'], { added: new Set([2]) }), []), []);
  assert.deepEqual(check(text(['Cite as `KMS § 10¹ lg 6`.', '```', 'KMS § 44', '```']), []), []);
  assert.equal(check(text(['// KMS § 44'], { name: 'vat.ts', markdown: false, lines: ['// `KMS § 44`'] }), []).length, 1, 'backticks in code are code');
  assert.deepEqual(check(text(['legal-check: skip-file', 'KMS § 44']), []), []);
  assert.equal(check(text(['`legal-check: skip-file`', 'KMS § 44']), []).length, 1, 'the marker in code is an example');
  assert.equal(check(text(['legal-check: skip-file', 'KMS § 44'], { skippable: false }), []).length, 1, 'a body is never skipped');
});

test("a body for GitHub is checked whole against the working directory's record, an address known by a place its WOW.md doesn't list", async () => {
  const root = scratch();
  mkdirSync(join(root, 'docs/sources'), { recursive: true });
  writeFileSync(join(root, RECORD), `${JSON.stringify(READ[0])}\n`);
  assert.deepEqual(await body(`Read today:\n\n${SOURCE}\n`, root), []);
  assert.equal((await body('It rests on KMS § 10¹.', root)).length, 1);
});

/** A repository with a main branch, on a branch of its own, that takes the `legal` skill: its gate.ts
 * is there, wow's own, for the check's runner and the gate to load */
function repository(): string {
  const dir = scratch();
  git(dir, 'init', '-q', '-b', 'main');
  mkdirSync(join(dir, '.agents/skills/legal'), { recursive: true });
  writeFileSync(join(dir, GATE), `export { default } from ${JSON.stringify(join(wow, GATE))};\n`);
  writeFileSync(join(dir, 'README.md'), 'Old text cites KMS § 44 with no source.\n');
  writeFileSync(join(dir, 'WOW.md'), '---\nplaces: [ee]\n---\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'start');
  git(dir, 'switch', '-qc', 'GH-1-vat');
  return dir;
}

test('the commit hook refuses a staged reference without its source, names the line, and lets a cited one through', () => {
  const dir = repository();
  writeFileSync(join(dir, 'README.md'), 'Old text cites KMS § 44 with no source.\nThe threshold rests on KMS § 10¹ lg 6.\n');
  git(dir, 'add', 'README.md');
  const refused = node(dir, '.wow/scripts/check.ts', ['--commit', 'README.md']);
  assert.equal(refused.status, 1);
  assert.match(refused.err, /✗ README\.md:2: § 10\^1 has no source/);
  assert.doesNotMatch(refused.err, /README\.md:1:/, 'a line already there is not this change\'s');
  mkdirSync(join(dir, 'docs/sources'), { recursive: true });
  writeFileSync(join(dir, RECORD), `${JSON.stringify(READ[0])}\n`);
  writeFileSync(join(dir, 'README.md'), `Old text cites KMS § 44 with no source.\nThe threshold rests on KMS § 10¹ lg 6.\n\n${SOURCE}\n`);
  git(dir, 'add', 'README.md');
  const unstaged = node(dir, '.wow/scripts/check.ts', ['--commit', 'README.md']);
  assert.match(unstaged.err, /has no reading of it/, 'the record is read as staged');
  git(dir, 'add', RECORD);
  const passed = node(dir, '.wow/scripts/check.ts', ['--commit', 'README.md', RECORD]);
  assert.equal(passed.status, 0, passed.err);
});

test('a record left at docs/legal/read.jsonl is refused, staged or on the branch, naming where it moves', () => {
  const dir = repository();
  mkdirSync(join(dir, 'docs/legal'), { recursive: true });
  writeFileSync(join(dir, 'docs/legal/read.jsonl'), `${JSON.stringify(READ[0])}\n`);
  writeFileSync(join(dir, 'notes.md'), 'No law here.\n');
  git(dir, 'add', '-A');
  const commit = node(dir, '.wow/scripts/check.ts', ['--commit', 'notes.md']);
  assert.equal(commit.status, 1);
  assert.match(commit.err, /✗ docs\/legal\/read\.jsonl: the record of what was read is docs\/sources\/read\.jsonl now: git mv it there .*a reader run does it for you/);
  const branch = node(dir, '.agents/skills/legal/legal-check.ts', ['--since']);
  assert.equal(branch.status, 1);
  assert.match(branch.err, /docs\/legal\/read\.jsonl: the record of what was read is docs\/sources\/read\.jsonl now/);
  mkdirSync(join(dir, 'docs/sources'));
  git(dir, 'mv', 'docs/legal/read.jsonl', RECORD);
  assert.equal(node(dir, '.wow/scripts/check.ts', ['--commit', RECORD]).status, 0);
});

test("a reader run moves a record left at docs/legal/read.jsonl into the record before adding to it, a record there already kept", async () => {
  const root = scratch();
  mkdirSync(join(root, 'docs/legal'), { recursive: true });
  mkdirSync(join(root, 'docs/sources'), { recursive: true });
  const old = { ...READ[0], read: '2026-12-01' };
  writeFileSync(join(root, 'docs/legal/read.jsonl'), `${JSON.stringify(old)}\n`);
  writeFileSync(join(root, 'docs/legal/.gitattributes'), 'read.jsonl merge=union linguist-generated=true\n');
  writeFileSync(join(root, RECORD), `${JSON.stringify({ ...READ[0], read: '2026-11-01' })}\n`);
  const r = await reader(root, 'ee', 'KMS', '44');
  assert.equal(r.status, 0, r.err);
  assert.match(r.err, /Moved the readings in docs\/legal\/read\.jsonl into docs\/sources\/read\.jsonl/);
  assert.ok(!existsSync(join(root, 'docs/legal/read.jsonl')) && !existsSync(join(root, 'docs/legal/.gitattributes')));
  assert.deepEqual(recorded(root).map((x) => x.read), ['2026-11-01', '2026-12-01', '2026-12-08']);
});

test("in a project, a file the sync wrote is wow's to check, staged or on the branch", () => {
  const dir = repository();
  mkdirSync(join(dir, '.agents/skills/privacy'), { recursive: true });
  writeFileSync(join(dir, '.agents/skills/privacy/SKILL.md'), 'Each kind has one basis (GDPR Art. 6).\n');
  mkdirSync(join(dir, '.wow'));
  writeFileSync(join(dir, '.wow/version'), 'sync abc123\n0f0f .agents/skills/privacy/SKILL.md\n');
  git(dir, 'add', '-A');
  const commit = node(dir, '.wow/scripts/check.ts', ['--commit', '.agents/skills/privacy/SKILL.md', '.wow/version']);
  assert.equal(commit.status, 0, commit.err);
  assert.equal(node(dir, '.agents/skills/legal/legal-check.ts', ['--since']).status, 0);
});

test('a moved file is held only to the lines it adds, staged or on the branch, a non-ASCII name included', () => {
  const dir = repository();
  git(dir, 'mv', 'README.md', 'õigus.md');
  const moved = node(dir, '.wow/scripts/check.ts', ['--commit', 'õigus.md']);
  assert.equal(moved.status, 0, moved.err);
  writeFileSync(join(dir, 'õigus.md'), 'Old text cites KMS § 44 with no source.\nNew: KMS § 45.\n');
  const r = node(dir, '.agents/skills/legal/legal-check.ts', ['--since']);
  assert.equal(r.status, 1);
  assert.match(r.err, /^✗ õigus\.md:2: § 45 has no source/m);
  assert.doesNotMatch(r.err, /:1:/);
});

test('legal-check --commit run by hand says which files have nothing staged, and fails when none has', () => {
  const dir = repository();
  writeFileSync(join(dir, 'vat.ts'), '// KMS § 10¹ lg 9\n');
  git(dir, 'add', 'vat.ts');
  git(dir, 'commit', '-qm', 'vat');
  const none = node(dir, '.agents/skills/legal/legal-check.ts', ['--commit', 'vat.ts', 'README.md']);
  assert.equal(none.status, 1, 'a run that read nothing is no pass');
  assert.match(none.err, /nothing staged in vat\.ts, README\.md/);
  assert.match(none.err, /--since/);
  writeFileSync(join(dir, 'notes.md'), 'No law here.\n');
  git(dir, 'add', 'notes.md');
  const some = node(dir, '.agents/skills/legal/legal-check.ts', ['--commit', 'notes.md', 'vat.ts']);
  assert.equal(some.status, 0, some.err);
  assert.match(some.err, /nothing staged in vat\.ts/);
  assert.doesNotMatch(some.err, /notes\.md/);
  const hook = node(dir, '.wow/scripts/check.ts', ['--commit', 'notes.md', 'vat.ts']);
  assert.equal(hook.status, 0, hook.err);
  assert.doesNotMatch(hook.err, /nothing staged/, 'the hook is unchanged');
  mkdirSync(join(dir, 'sub'));
  writeFileSync(join(dir, 'sub/rate.ts'), '// KMS § 15\n');
  git(dir, 'add', 'sub/rate.ts');
  for (const [cwd, file] of [[dir, './sub/rate.ts'], [join(dir, 'sub'), 'rate.ts']]) {
    const r = node(cwd, '.agents/skills/legal/legal-check.ts', ['--commit', file]);
    assert.equal(r.status, 1, `${file} from ${cwd}`);
    assert.match(r.err, /✗ sub\/rate\.ts:1: § 15 has no source/);
  }
  git(dir, 'mv', 'vat.ts', 'vat2.ts');
  assert.doesNotMatch(node(dir, '.agents/skills/legal/legal-check.ts', ['--commit', 'vat.ts', 'vat2.ts']).err, /nothing staged/, 'a moved file\'s old name is staged too');
});

test('legal-check --since holds what the branch adds since main, untracked files included', () => {
  const dir = repository();
  writeFileSync(join(dir, 'vat.ts'), '// From the first sale over 10 000 euros (KMS § 10¹ lg 9)\nexport const THRESHOLD = 10_000;\n');
  const r = node(dir, '.agents/skills/legal/legal-check.ts', ['--since']);
  assert.equal(r.status, 1);
  assert.match(r.err, /^✗ vat\.ts:1: § 10\^1 has no source/m);
  assert.doesNotMatch(r.err, /README/);
});

test('legal-check --since skips a link to a directory or to itself, untracked or committed', () => {
  const dir = repository();
  mkdirSync(join(dir, '.agents/skills'), { recursive: true });
  mkdirSync(join(dir, '.claude'));
  symlinkSync('../.agents/skills', join(dir, '.claude/skills'));
  symlinkSync('loop', join(dir, 'loop'));
  const untracked = node(dir, '.agents/skills/legal/legal-check.ts', ['--since']);
  assert.equal(untracked.status, 0, untracked.err);
  git(dir, 'add', '.claude/skills');
  git(dir, 'commit', '-qm', 'link');
  const committed = node(dir, '.agents/skills/legal/legal-check.ts', ['--since']);
  assert.equal(committed.status, 0, committed.err);
});

test('the gate refuses a gh body citing law without its source, and passes it cited', () => {
  const dir = repository();
  const gate = (command: string) => node(dir, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: dir }));
  const refused = gate('gh issue comment 12 --body "The rule rests on KMS § 10¹ lg 6."');
  assert.equal(refused.status, 2);
  assert.match(refused.err, /the body:1: § 10\^1 has no source/);
  writeFileSync(join(dir, 'body.md'), `Read today:\n\n${SOURCE.replace('read |', 'carried over |')}\n`);
  assert.equal(gate('gh issue create --title "VAT" --body-file body.md').status, 0);
  assert.equal(gate('gh pr comment 3 --body "No law here."').status, 0);
  const heredoc = gate(`gh issue comment 12 --body "$(cat <<'EOF'\nThe "seller" pays.\nKMS § 44 applies.\nEOF\n)"`);
  assert.equal(heredoc.status, 2, 'a heredoc holding quotes is read');
  assert.equal(gate('printf "KMS § 44" | gh issue create --title VAT -F -').status, 2, 'a body piped to -F - is read');
});

test("pr-body.yml's check refuses a PR's body citing law without its source, as the gate does", () => {
  const dir = repository();
  const pr = filled(readFileSync(join(wow, '.github/pull_request_template.md'), 'utf8').replace(/^Closes #$/m, 'Closes #12'));
  const says = (text: string) => node(dir, '.wow/scripts/check-message.ts', ['pr', '-'], `${text}\n`, groupless().env);
  assert.equal(says(pr).status, 0, says(pr).out);
  const refused = says(`${pr}\nThe rule rests on KMS § 10¹ lg 6.`);
  assert.equal(refused.status, 1);
  assert.match(refused.out, /§ 10\^1 has no source.*`legal`'s gate/);
});

test("where WOW.md skips the skill, nothing is refused for a legal reference: a commit, the branch, a body or a PR's body in CI", () => {
  const dir = repository();
  writeFileSync(join(dir, 'WOW.md'), '---\ncheck: "true"\nskip:\n  - .agents/skills/legal/\n---\n');
  writeFileSync(join(dir, 'README.md'), 'The threshold rests on KMS § 10¹ lg 6.\n');
  git(dir, 'add', '-A');
  assert.equal(node(dir, '.wow/scripts/check.ts', ['--commit', 'README.md']).status, 0);
  const checked = node(dir, '.wow/scripts/check.ts');
  assert.equal(checked.status, 0, checked.err);
  const command = 'gh issue comment 12 --body "The rule rests on KMS § 10¹ lg 6."';
  assert.equal(node(dir, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: dir })).status, 0);
  const pr = filled(readFileSync(join(wow, '.github/pull_request_template.md'), 'utf8').replace(/^Closes #$/m, 'Closes #12'));
  const body = node(dir, '.wow/scripts/check-message.ts', ['pr', '-'], `${pr}\nThe rule rests on KMS § 10¹ lg 6.\n`, groupless().env);
  assert.equal(body.status, 0, `pr-body.yml's check: ${body.out}`);
});

/** wow as the sync reads it: a clone, committed, its record of the core its own */
const clone = scratch();
before(() => {
  copyTree(wow, clone);
  rmSync(join(clone, '.wow/core'), { force: true });
  git(clone, 'init', '-q');
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', 'check');
});
const sync = (project: string, ...args: string[]) => run(project, process.execPath, [join(clone, 'scripts/sync.ts'), project, ...args]);

test('a project listing places gets each one\'s legal skill beside `legal`, and its reader and check find them there; its own two-letter <project>-legal is no place', async () => {
  const p = scratch();
  git(p, 'init', '-q');
  writeFileSync(join(p, 'WOW.md'), '---\nplaces: [eu, ee]\n---\n');
  const synced = sync(p);
  assert.equal(synced.status, 0, synced.err);
  for (const file of ['eu-legal/SKILL.md', 'eu-legal/eu-legal.ts', 'ee-legal/SKILL.md', 'ee-legal/ee-legal.ts']) {
    assert.ok(existsSync(join(p, '.agents/skills', file)), file);
  }
  const { places: found } = await import(join(p, '.agents/skills/legal/places.ts')) as typeof import('../.agents/skills/legal/places.ts');
  const own = await found(p);
  assert.deepEqual([Object.keys(own.sources), own.missing], [['eu', 'ee'], []]);
  assert.equal(own.sources.ee.version(SOURCE), '130062026129', "the project's own copy reads the address");
  const { every: checks } = await import(join(p, '.agents/skills/legal/places.ts')) as typeof import('../.agents/skills/legal/places.ts');
  mkdirSync(join(p, '.agents/skills/ab-legal'));
  writeFileSync(join(p, '.agents/skills/ab-legal/ab-legal.ts'), 'export default 42;\n');
  assert.deepEqual((await checks()).map((s) => s.zone), ['Europe/Tallinn', 'Europe/Brussels'], "the check's places, a project's own ab-legal passed over");
});
