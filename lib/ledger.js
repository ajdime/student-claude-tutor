const COLUMNS = ['topic', 'box', 'last_tested', 'next_review', 'last_score',
  'confidence', 'shaky_run', 'lapses', 'first_seen', 'star', 'weak_point', 'page'];
const SCORES = ['mastered', 'shaky', 'missed'];
const STARS = ['★', '★★', '★★★', ''];
const SENTINEL = String.fromCharCode(0);
const isISO = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  const fm = {};
  if (m) for (const line of m[1].split('\n')) {
    const mm = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (mm) fm[mm[1]] = mm[2].trim();
  }
  return fm;
}

// Split a markdown table row on |, but protect | inside [[wikilink|alias]].
function splitRow(line) {
  const masked = line.replace(/\[\[(.*?)\]\]/g, m => m.replace(/\|/g, SENTINEL));
  return masked.split('|').slice(1, -1).map(c => c.split(SENTINEL).join('|').trim());
}

function parseLedger(text) {
  const frontmatter = parseFrontmatter(text);
  const lines = text.split('\n').filter(l => l.trim().startsWith('|'));
  if (lines.length < 2) return { frontmatter, headers: [], rows: [] };
  const headers = splitRow(lines[0]);
  const rows = [];
  for (let i = 2; i < lines.length; i++) {            // line 1 is the |---| separator
    const cells = splitRow(lines[i]);
    if (cells.length !== headers.length) { rows.push({ __malformed: true, raw: lines[i] }); continue; }
    const row = {}; headers.forEach((h, j) => row[h] = cells[j]); rows.push(row);
  }
  return { frontmatter, headers, rows };
}

function validateLedger(parsed, today) {
  const issues = [];
  const missing = COLUMNS.filter(h => !parsed.headers.includes(h));
  if (missing.length) issues.push(`ledger missing columns: ${missing.join(', ')}`);
  const ed = parsed.frontmatter.exam_date;
  if (ed && isISO(ed) && ed <= today) issues.push(`exam_date ${ed} is stale (on/before ${today})`);
  parsed.rows.forEach((r, i) => {
    const id = r.topic || `row ${i + 1}`;
    if (r.__malformed) { issues.push(`${id}: malformed row (column count)`); return; }
    const box = Number(r.box);
    if (!Number.isInteger(box) || box < 0 || box > 4) issues.push(`${id}: box "${r.box}" out of 0–4`);
    if (![1, 2, 3].includes(Number(r.confidence))) issues.push(`${id}: confidence "${r.confidence}" not 1–3`);
    if (!SCORES.includes(r.last_score)) issues.push(`${id}: last_score "${r.last_score}" invalid`);
    for (const f of ['last_tested', 'next_review', 'first_seen'])
      if (!isISO(r[f])) issues.push(`${id}: ${f} "${r[f]}" not ISO date`);
    for (const f of ['shaky_run', 'lapses']) {
      const v = Number(r[f]);
      if (!Number.isInteger(v) || v < 0) issues.push(`${id}: ${f} "${r[f]}" not a non-negative integer`);
    }
    if (!STARS.includes(r.star)) issues.push(`${id}: star "${r.star}" invalid`);
  });
  return issues;
}

function dueRows(parsed, today) {
  return parsed.rows.filter(r => !r.__malformed && isISO(r.next_review) && r.next_review <= today);
}

function renderLedger(frontmatter, rows) {
  const fm = `---\nsubject: ${frontmatter.subject || ''}\n` +
    `exam_date: ${frontmatter.exam_date || ''}\nupdated: ${frontmatter.updated || ''}\n---\n`;
  const head = '| ' + COLUMNS.join(' | ') + ' |';
  const sep = '|' + COLUMNS.map(() => '---').join('|') + '|';
  const body = rows.filter(r => !r.__malformed)
    .map(r => '| ' + COLUMNS.map(h => (r[h] != null ? r[h] : '')).join(' | ') + ' |').join('\n');
  return `${fm}\n${head}\n${sep}\n${body}\n`;
}

function upsertRow(parsed, row) {
  const i = parsed.rows.findIndex(r => !r.__malformed && r.topic === row.topic);
  if (i >= 0) parsed.rows[i] = { ...parsed.rows[i], ...row };
  else parsed.rows.push(row);
  return parsed;
}

module.exports = { COLUMNS, parseLedger, validateLedger, dueRows, renderLedger, upsertRow };

if (require.main === module) {
  const fs = require('fs');
  const [cmd, path, today] = process.argv.slice(2);
  const parsed = parseLedger(fs.readFileSync(path, 'utf8'));
  if (cmd === 'due') process.stdout.write(JSON.stringify(dueRows(parsed, today)));
  else if (cmd === 'validate') process.stdout.write(JSON.stringify(validateLedger(parsed, today)));
  else { process.stderr.write('usage: ledger.js due|validate <path> <today>'); process.exit(1); }
}
