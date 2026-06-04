const assert = require('assert');
const S = require('../lib/scheduler.js');
let n = 0, pass = 0;
function check(name, got, want) {
  n++;
  try { assert.deepStrictEqual(got, want); pass++; }
  catch (e) { console.error('FAIL', name, '\n ', e.message); }
}

// --- date helpers ---
check('addDays', S.addDays('2026-06-01', 5), '2026-06-06');
check('daysBetween', S.daysBetween('2026-06-01', '2026-06-15'), 14);

// --- nextReview: normal exam-anchored, fraction of REMAINING time ---
// 30 days to exam, box 3 (0.30) -> 9 days
check('nextReview box3 mid', S.nextReview({box:3, last_tested:'2026-05-16', exam_date:'2026-06-15', today:'2026-05-16'}),
  {date:'2026-05-25', stale:false, final:false});
// box 0 (0.03) of 30 -> round(0.9)=1 -> floor 1 day
check('nextReview box0 floor', S.nextReview({box:0, last_tested:'2026-05-16', exam_date:'2026-06-15', today:'2026-05-16'}),
  {date:'2026-05-17', stale:false, final:false});

// --- nextReview: candidate on/after exam -> final pre-exam pass (exam-eve) ---
check('nextReview final pass', S.nextReview({box:4, last_tested:'2026-06-14', exam_date:'2026-06-15', today:'2026-06-14'}),
  {date:'2026-06-14', stale:false, final:true});

// --- nextReview: no exam date -> flat gap (4) ---
check('nextReview no exam', S.nextReview({box:2, last_tested:'2026-05-16', exam_date:'', today:'2026-05-16'}),
  {date:'2026-05-20', stale:false, final:false});

// --- nextReview: stale exam date (<= today) -> flat gap + stale flag ---
check('nextReview stale', S.nextReview({box:2, last_tested:'2026-06-20', exam_date:'2026-06-15', today:'2026-06-20'}),
  {date:'2026-06-24', stale:true, final:false});

// --- applyGrade ---
check('grade mastered', S.applyGrade({box:2, score:'mastered', confidence:3, shaky_run:0}),
  {box:3, shaky_run:0, lapses_delta:0, flags:[]});
check('grade missed normal', S.applyGrade({box:3, score:'missed', confidence:2, shaky_run:0}),
  {box:1, shaky_run:0, lapses_delta:1, flags:[]});
check('grade felt-sure-wrong', S.applyGrade({box:3, score:'missed', confidence:3, shaky_run:0}),
  {box:0, shaky_run:0, lapses_delta:1, flags:['weakest']});
check('grade shaky stays', S.applyGrade({box:2, score:'shaky', confidence:2, shaky_run:0}),
  {box:2, shaky_run:1, lapses_delta:0, flags:[]});
check('grade shaky-trap', S.applyGrade({box:2, score:'shaky', confidence:2, shaky_run:2}),
  {box:1, shaky_run:0, lapses_delta:1, flags:['deep-drill']});
check('grade missed floors at 0', S.applyGrade({box:1, score:'missed', confidence:1, shaky_run:0}),
  {box:0, shaky_run:0, lapses_delta:1, flags:[]});

// --- prioritise: ★ desc then box asc, cap applied ---
const due = [
  {topic:'A', star:'★', box:0}, {topic:'B', star:'★★★', box:3},
  {topic:'C', star:'★★★', box:1}, {topic:'D', star:'★★', box:0},
];
check('prioritise', S.prioritise(due, 2),
  {session:[{topic:'C', star:'★★★', box:1}, {topic:'B', star:'★★★', box:3}],
   overflow:[{topic:'D', star:'★★', box:0}, {topic:'A', star:'★', box:0}]});

console.log(`${pass}/${n} passed`);
process.exit(pass === n ? 0 : 1);
