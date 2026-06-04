const FRACTION = { 0: 0.03, 1: 0.07, 2: 0.15, 3: 0.30, 4: 0.50 };
const CFG = { boxMax: 4, shakyTrap: 3, dailyCap: 8, missedStep: 2, flatGapDays: 4 };
const STAR_RANK = { '★★★': 3, '★★': 2, '★': 1, '': 0 };

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

// §3 scheduling. Returns { date, stale, final }.
function nextReview({ box, last_tested, exam_date, today }, cfg = CFG) {
  const lt = last_tested || today;
  const hasExam = !!(exam_date && /^\d{4}-\d{2}-\d{2}$/.test(exam_date));
  const rem = hasExam ? daysBetween(today, exam_date) : null;
  if (!hasExam || rem <= 0) {
    return { date: addDays(lt, cfg.flatGapDays), stale: hasExam && rem <= 0, final: false };
  }
  const frac = FRACTION[box] != null ? FRACTION[box] : FRACTION[cfg.boxMax];
  const interval = Math.max(1, Math.round(rem * frac));
  const cand = addDays(lt, interval);
  if (daysBetween(cand, exam_date) <= 0) {
    return { date: addDays(exam_date, -1), stale: false, final: true };
  }
  return { date: cand, stale: false, final: false };
}

// §3 box moves. Returns { box, shaky_run, lapses_delta, flags }.
function applyGrade({ box, score, confidence, shaky_run = 0 }, cfg = CFG) {
  let b = box, sr = shaky_run, dl = 0; const flags = [];
  if (score === 'mastered') {
    b = Math.min(cfg.boxMax, box + 1); sr = 0;
  } else if (score === 'missed') {
    sr = 0; dl = 1;
    if (confidence === 3) { b = 0; flags.push('weakest'); }
    else { b = Math.max(0, box - cfg.missedStep); }
  } else if (score === 'shaky') {
    sr = shaky_run + 1;
    if (sr >= cfg.shakyTrap) { b = Math.max(0, box - 1); sr = 0; dl = 1; flags.push('deep-drill'); }
  }
  return { box: b, shaky_run: sr, lapses_delta: dl, flags };
}

// §3 daily cap. Order: ★ desc, then box asc. Returns { session, overflow }.
function prioritise(dueRows, cap = CFG.dailyCap) {
  const sorted = [...dueRows].sort((x, y) => {
    const s = (STAR_RANK[y.star] || 0) - (STAR_RANK[x.star] || 0);
    return s !== 0 ? s : Number(x.box) - Number(y.box);
  });
  return { session: sorted.slice(0, cap), overflow: sorted.slice(cap) };
}

module.exports = { FRACTION, CFG, addDays, daysBetween, nextReview, applyGrade, prioritise };

if (require.main === module) {
  const [cmd, json] = process.argv.slice(2);
  const arg = json ? JSON.parse(json) : {};
  if (cmd === 'next') process.stdout.write(JSON.stringify(nextReview(arg)));
  else if (cmd === 'grade') process.stdout.write(JSON.stringify(applyGrade(arg)));
  else if (cmd === 'prioritise') process.stdout.write(JSON.stringify(prioritise(arg.rows, arg.cap)));
  else { process.stderr.write('usage: scheduler.js next|grade|prioritise <json>'); process.exit(1); }
}
