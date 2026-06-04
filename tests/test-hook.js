const assert = require('assert');
const { evaluate } = require('../hooks/enforce-vault.js');

const V = '/repo/vault';
let n = 0, pass = 0;
function check(name, got, wantBlock) {
  n++;
  try { assert.strictEqual(got.block, wantBlock, `${name}: expected block=${wantBlock}, got ${got.block} (${got.message||''})`); pass++; }
  catch (e) { console.error('FAIL', e.message); }
}

// 1. non-vault write ignored
check('docs write ignored',
  evaluate({tool_name:'Write', tool_input:{file_path:`C:/x/docs/a.md`, content:'x'}}, ()=>false), false);
// 2a. edit existing resources -> block
check('edit resources blocked',
  evaluate({tool_name:'Edit', tool_input:{file_path:`${V}/resources/evidence/rubrics/r.pdf`, new_string:'x'}}, ()=>true), true);
// 2b. write NEW resources -> allow
check('write new resources allowed',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/resources/evidence/rubrics/r.md`, content:'x'}}, ()=>false), false);
// 2c. overwrite existing resources -> block
check('overwrite resources blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/resources/evidence/rubrics/r.md`, content:'x'}}, ()=>true), true);
// 3. write into _raw -> block
check('write into _raw blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/_raw/note.md`, content:'x'}}, ()=>false), true);
// 4a. valid manifest -> allow
check('valid manifest allowed',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/.manifest.json`,
    content: JSON.stringify({version:1, sources:{abc:{hash:'sha256:1', track:'transient', destination_path:'_archive/2026-05/x.md', ingested_at:'2026-05-31'}}})}}, ()=>true), false);
// 4b. manifest bad track -> block
check('manifest bad track blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/.manifest.json`,
    content: JSON.stringify({version:1, sources:{abc:{hash:'x', track:'wrong', destination_path:'p', ingested_at:'t'}}})}}, ()=>true), true);
// 4c. manifest missing field -> block
check('manifest missing field blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/.manifest.json`,
    content: JSON.stringify({version:1, sources:{abc:{hash:'x', track:'transient'}}})}}, ()=>true), true);
// 5. unknown vault zone -> block
check('unknown vault zone blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/notes/x.md`, content:'x'}}, ()=>false), true);
// library write allowed
check('library write allowed',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/library/evidence/hearsay.md`, content:'x'}}, ()=>false), false);
// history write allowed
check('history write allowed',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/history/evidence/ledger.md`, content:'x'}}, ()=>true), false);

console.log(`${pass}/${n} passed`);
process.exit(pass === n ? 0 : 1);
