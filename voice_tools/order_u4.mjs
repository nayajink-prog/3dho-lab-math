// 아이 진도 단원(u4)을 맨 앞으로: u4 진단 글 → u4 문제 글·쉬운 말·힌트 → u4 그림 풀이 → 나머지 진단 글
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = vm.createContext({}); vm.runInContext(readFileSync('pages/gen.js', 'utf8') + ';globalThis.G=G;', ctx); const { G } = ctx;
const U = process.argv[2] || 'u4';
const diag = new Set(), q = new Set(), say = new Set();
for (const lv of ['easy', 'mid', 'hard']) for (let i = 0; i < 60000; i++) {
  const p = G.make(U, lv, (i * 2654435761) >>> 0);
  if (lv !== 'hard') diag.add(p.q);
  q.add(p.q); q.add(p.easy); q.add('힌트. ' + p.hint1); p.steps.forEach(s => say.add(s.say));
}
const rest = JSON.parse(readFileSync('voice_tools/diag_texts.json', 'utf8'));
const out = [...new Set([...diag, ...q, ...say, ...rest])];
writeFileSync('voice_tools/today_texts.json', JSON.stringify(out));
console.log(U, '진단', diag.size, '문제·쉬운말·힌트', q.size, '그림풀이', say.size, '전체', out.length);
