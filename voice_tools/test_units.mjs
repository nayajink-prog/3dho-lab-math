import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const load = f => { const c = vm.createContext({}); vm.runInContext(readFileSync(f, 'utf8') + ';globalThis.G=G;', c); return c.G; };
const G = load('pages/gen.js'), O = load('voice_tools/gen_backup_1208.js');
// 1) 기존 녹음 키가 그대로인지
const T = JSON.parse(readFileSync('voice_tools/qvoice_texts.json', 'utf8')); let changed = 0;
const k = (g, t) => g.hash(g.speech(t).replace(/\s+/g, ' ').trim()).toString(36);
for (const t of Object.values(T)) if (k(G, t) !== k(O, t)) { changed++; if (changed < 4) console.log('바뀜', t); }
console.log('기존 문장 키 변경:', changed, '/', Object.keys(T).length);
// 2) 새 단원 생성 검사
const bad = [], cnt = {};
for (const u of G.UNITS) for (const lv of ['easy', 'mid', 'hard']) for (let i = 0; i < 3000; i++) {
  const seed = (i * 2654435761) >>> 0; let p;
  try { p = G.make(u.id, lv, seed); } catch (e) { bad.push([u.id, lv, i, 'ERR ' + e.message]); continue; }
  const all = JSON.stringify([p.q, p.easy, p.ansT, p.hint1, p.choices, p.steps.map(s => s.say)]);
  if (/undefined|NaN|Infinity/.test(all)) bad.push([u.id, lv, i, 'TXT ' + all.slice(0, 200)]);
  if (!p.steps.length || p.steps.some(s => !s.fig || !s.say)) bad.push([u.id, lv, i, 'STEP']);
  if (/NaN|undefined/.test(p.steps.map(s => s.fig).join('') + (p.qfig || ''))) bad.push([u.id, lv, i, 'FIG']);
  let v;
  if (p.inp === 'choice') { v = { c: p.ans.c }; if (!(p.ans.c >= 0 && p.ans.c < p.choices.length)) bad.push([u.id, lv, i, 'CHOICE']); if (new Set(p.choices).size !== p.choices.length) bad.push([u.id, lv, i, 'DUPCH ' + p.choices]); }
  else if (p.inp === 'int' || p.inp === 'dec') v = { x: String(+(p.ans.n / p.ans.d).toFixed(6)) };
  else if (p.rule === 'mixed') { const w = Math.floor(p.ans.n / p.ans.d), g = G.gcd(p.ans.n % p.ans.d, p.ans.d); v = { w, n: (p.ans.n % p.ans.d) / g, d: p.ans.d / g }; }
  else if (p.rule === 'reduced') { const g = G.gcd(p.ans.n, p.ans.d); v = { n: p.ans.n / g, d: p.ans.d / g }; }
  else v = { n: p.ans.n, d: p.ans.d };
  if (p.ans.d <= 0 || p.ans.n < 0) bad.push([u.id, lv, i, 'ANS ' + JSON.stringify(p.ans)]);
  if (!G.check(p, v).ok) bad.push([u.id, lv, i, 'CHECK ' + JSON.stringify(v) + ' ' + p.q]);
  cnt[u.id + lv] = (cnt[u.id + lv] || new Set()).add(p.q);
}
console.log('문제 종류 수:', Object.fromEntries(Object.entries(cnt).map(([k, s]) => [k, s.size])));
console.log('문제 있음:', bad.length); bad.slice(0, 15).forEach(b => console.log(b.join(' | ')));
// 3) 예시
for (const u of G.UNITS.slice(6)) for (const lv of ['easy', 'mid', 'hard']) { const p = G.make(u.id, lv, 12345); console.log(u.id, lv, '|', G.speech(p.q), '| 답', p.ansT); }
