// 실행: node tests/run-tests.js
const runAll = require('./test-cases.js');

const results = runAll();
let currentGroup = '';
for (const r of results) {
  if (r.group !== currentGroup) {
    currentGroup = r.group;
    console.log(`\n[${currentGroup}]`);
  }
  console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : `\n        → ${r.message}`}`);
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n총 ${results.length}개 중 ${results.length - failed}개 통과, ${failed}개 실패`);
process.exit(failed ? 1 : 0);
