// qjudge_test.mjs v1.0 — 판정 "생각 끔" 비교 시험(스킬 Rev1.1)
// 기존 판정(생각 켬)을 정답으로 삼아 통과 N·불합격 N을 뽑고(분수·기호 문장 우선), 같은 프롬프트로 생각을 끄고 다시 판정해 비교한다.
// 기준: 불합격을 놓치는 비율 5% 미만, 일치율 95% 이상. 결과는 qjudge_test.json.
// 사용: node voice_tools/qjudge_test.mjs [--n 100] [--think budget0|minimal|256]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), Q = join(HERE, '..', 'voiceq');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const N = Number(opt('--n', '100')), TH = opt('--think', 'budget0');
const THINK = TH === 'minimal' ? { thinkingLevel: 'minimal' } : TH === 'budget0' ? { thinkingBudget: 0 } : { thinkingBudget: Number(TH) };
const rd = f => JSON.parse(readFileSync(join(HERE, f), 'utf8'));
const T = rd('qvoice_texts.json'), ver = rd('qverified.json'), fails = rd('qverify_fail.json'), pend = rd('qpending.json').keys;
const hard = t => /분의|%|퍼센트|\(|대 |곱하기|나누기|\d\.\d/.test(t);
const pick = (ks, n) => { const a = ks.filter(k => hard(T[k])), b = ks.filter(k => !hard(T[k])); return [...a.slice(0, Math.round(n * 0.7)), ...b].slice(0, n); };
// 기존 판정이 있는 녹음만: 통과는 원문 판정(생각 켬) 통과분(qpending 중 qverified), 불합격은 qverify_fail
const passK = pick(pend.filter(k => ver[k] && T[k] && existsSync(join(Q, k + '.mp3'))), N);
const failK = pick(Object.keys(fails).filter(k => T[k] && existsSync(join(Q, k + '.mp3'))), N);
const ask = t => `원문: ${t}\n\n이 음성이 원문을 빠짐없이 그대로 읽었는지 판정해. 숫자 표기(3/세/삼, 1/한), 기호(%/퍼센트, 괄호), 띄어쓰기·문장부호 차이는 무시해. 숫자 값이 다르거나, 낱말이 빠지거나 더해졌거나, 끝이 잘렸거나, 다른 문장을 읽었으면 불합격. "통과" 또는 "불합격" 한 단어만 답해.`;
let tokIn = 0, tokOut = 0;
async function judge(k) {
  for (let t = 0; t < 4; t++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': 'proxy-injected' },
      body: JSON.stringify({ contents: [{ parts: [{ inlineData: { mimeType: 'audio/mp3', data: readFileSync(join(Q, k + '.mp3')).toString('base64') } }, { text: ask(T[k]) }] }], generationConfig: { temperature: 0, maxOutputTokens: TH === 'budget0' || TH === 'minimal' ? 8 : 300, thinkingConfig: THINK } }) });
    if (r.status === 402 || r.status === 403) { console.log('멈춤', r.status, (await r.text()).slice(0, 160)); process.exit(2); }
    if (!r.ok) { const e = await r.text(); if (t === 3) { console.log('실패', r.status, e.slice(0, 200)); return null; } await new Promise(s => setTimeout(s, 3000)); continue; }
    const j = await r.json(), u = j.usageMetadata || {};
    tokIn += u.promptTokenCount || 0; tokOut += (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
    const txt = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
    return /^통과/.test(txt) ? 'P' : /^불합격/.test(txt) ? 'F' : '?' + txt.slice(0, 10);
  }
}
const all = [...passK.map(k => [k, 'P']), ...failK.map(k => [k, 'F'])], out = [];
let i = 0;
await Promise.all(Array.from({ length: 10 }, async () => { while (i < all.length) { const [k, want] = all[i++]; out.push({ k, want, got: await judge(k), hard: hard(T[k]) }); } }));
const ok = out.filter(x => x.got === x.want).length, missF = out.filter(x => x.want === 'F' && x.got !== 'F').length, falseF = out.filter(x => x.want === 'P' && x.got !== 'P').length;
const res = { think: TH, n: out.length, agree: +(ok / out.length * 100).toFixed(1), missFail: +(missF / failK.length * 100).toFixed(1), falseFail: +(falseF / passK.length * 100).toFixed(1),
  hardAgree: +(out.filter(x => x.hard && x.got === x.want).length / out.filter(x => x.hard).length * 100).toFixed(1), tokIn, tokOut, perCall: { in: Math.round(tokIn / out.length), out: Math.round(tokOut / out.length) } };
console.log(JSON.stringify(res));
writeFileSync(join(HERE, `qjudge_test_${TH}.json`), JSON.stringify({ ...res, rows: out }, null, 0));
