const assert = require('assert');
const L = require('../lib/ledger.js');
let n = 0, pass = 0;
function check(name, got, want) {
  n++;
  try { assert.deepStrictEqual(got, want); pass++; }
  catch (e) { console.error('FAIL', name, '\n ', e.message); }
}

const SAMPLE = `---
subject: evidence
exam_date: 2026-06-15
updated: 2026-05-31
---

| topic | box | last_tested | next_review | last_score | confidence | shaky_run | lapses | first_seen | star | weak_point | page |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Hearsay | 2 | 2026-05-29 | 2026-06-02 | shaky | 2 | 1 | 0 | 2026-05-20 | ★★★ | s59 | [[hearsay|Hearsay rule]] |
| Relevance | 0 | 2026-05-30 | 2026-05-30 | missed | 1 | 0 | 1 | 2026-05-25 | ★★ |  | [[relevance]] |
`;

const parsed = L.parseLedger(SAMPLE);
check('frontmatter', parsed.frontmatter, { subject: 'evidence', exam_date: '2026-06-15', updated: '2026-05-31' });
check('row count', parsed.rows.length, 2);
// aliased wikilink with internal | must NOT break columns
check('aliased page cell', parsed.rows[0].page, '[[hearsay|Hearsay rule]]');
check('row field', parsed.rows[0].box, '2');

// dueRows: next_review <= today
check('dueRows', L.dueRows(parsed, '2026-05-31').map(r => r.topic), ['Relevance']);

// validate clean
check('validate clean', L.validateLedger(parsed, '2026-05-31'), []);

// validate catches bad box + stale exam + bad score
const bad = L.parseLedger(`---
subject: x
exam_date: 2026-05-01
updated: 2026-05-31
---

| topic | box | last_tested | next_review | last_score | confidence | shaky_run | lapses | first_seen | star | weak_point | page |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bad | 9 | 2026-05-29 | 2026-06-02 | great | 5 | 0 | 0 | 2026-05-20 | ★ |  |  |
`);
const issues = L.validateLedger(bad, '2026-05-31');
check('validate stale exam', issues.some(s => s.includes('stale')), true);
check('validate bad box', issues.some(s => s.includes('box')), true);
check('validate bad score', issues.some(s => s.includes('last_score')), true);
check('validate bad confidence', issues.some(s => s.includes('confidence')), true);

// upsertRow + renderLedger round-trips through parseLedger
let p2 = L.upsertRow(parsed, { topic: 'Hearsay', box: '3', last_score: 'mastered' });
const rendered = L.renderLedger(p2.frontmatter, p2.rows);
const reparsed = L.parseLedger(rendered);
check('upsert updated box', reparsed.rows.find(r => r.topic === 'Hearsay').box, '3');
check('upsert preserved page', reparsed.rows.find(r => r.topic === 'Hearsay').page, '[[hearsay|Hearsay rule]]');
check('render row count', reparsed.rows.length, 2);

console.log(`${pass}/${n} passed`);
process.exit(pass === n ? 0 : 1);
