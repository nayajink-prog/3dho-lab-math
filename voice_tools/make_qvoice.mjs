// 문제 읽기(문제 글·쉬운 말·힌트·그림 풀이 단계)를 성우 음성으로 미리 만든다 → pages/voiceq/<키>.mp3, pages/voiceq/index.json
// 문제는 숫자가 바뀌지만 gen.js가 만들 수 있는 읽기 문장은 유한하다(분수 6단원 약 3,900개). 그래서 통문장으로 녹음한다.
// 하루 한도(모델당 100회)를 아끼려고 한 번에 여러 문장을 읽힌 뒤 쉼(무음)으로 잘라 낸다.
//  - 잘린 개수가 문장 수와 다르면 그 묶음은 버리고 다음에 더 작은 묶음으로 다시 한다.
//  - 이미 있는 문장은 건너뛴다. make_voice.mjs(고정 문장, pages/voice)와 따로 돈다.
// 사용: node voice_tools/make_qvoice.mjs [--units u1,u2] [--batches 5] [--size 12] [--out 폴더] [--list] [--batch [--job 10]]
//  --partial: 경계 수가 맞는 묶음에서 길이가 맞는 문장만 살림(나머지는 qredo.json → 한 문장씩 다시)
//  --recut: 보관해 둔 버린 소리(qfail/)를 요청 없이 다시 잘라 봄
//  --batch --resume: 전에 맡긴 배치 결과만 받아 옴(새로 맡기지 않음)
//  --batch: Batch API로 한꺼번에 맡긴다(일반 요청의 하루 한도와 따로, 요금 절반, 몇 분~24시간)
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync, readdirSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGES = (existsSync(join(HERE, '..', 'pages')) ? join(HERE, '..', 'pages') : join(HERE, '..')) /* 저장소에서는 루트 */;
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = opt('--out', join(PAGES, 'voiceq'));
const VOICE = 'Kira', TEMPO = 1.1, MODEL = 'gemini-3.8-flash-tts';
const SIZE = Number(opt('--size', '12')), MAXB = Number(opt('--batches', '999'));
const UNITS = opt('--units', '').split(',').filter(Boolean);

const ctx = vm.createContext({});
vm.runInContext(readFileSync(join(PAGES, 'gen.js'), 'utf8') + ';globalThis.G=G;', ctx);
const { G } = ctx;
const norm = t => t.replace(/\s+/g, ' ').trim();
const key = t => G.hash(norm(t)).toString(36);

// 읽기 문장 모으기: 단원 순서대로, 문제 글·쉬운 말·힌트를 먼저, 그림 풀이 단계는 뒤에
const seen = new Set(), list = [];
const add = t => { t = norm(G.speech(t)); if (t.length > 2 && !seen.has(t)) { seen.add(t); list.push(t); } };
for (const u of G.UNITS) {
  if (UNITS.length && !UNITS.includes(u.id)) continue;
  const first = [], later = [];
  for (const lv of ['easy', 'mid', 'hard']) for (let i = 0; i < 60000; i++) {
    const p = G.make(u.id, lv, (i * 2654435761) >>> 0);
    // u16 보통·어려움 문제 글은 그래프 비율 조합이 끝없이 늘어나 녹음하지 않는다(기기 음성)
    // 문제 글(p.q)은 녹음하지 않는다(12/21 차장님: 문제 글 읽어 주기 기본 끔). 녹음 = 쉬운 말 + 힌트 + 그림 풀이 단계
    first.push(p.easy, '힌트. ' + p.hint1); p.steps.forEach(s => later.push(s.say));
  }
  first.forEach(add); later.forEach(add);
}
// 답 형식 안내(check의 form)도 넣는다
for (const m of readFileSync(join(PAGES, 'gen.js'), 'utf8').matchAll(/form: `([^`$]+)`/g)) add(m[1]);
// --texts 파일(JSON 배열, 읽기 문장)을 주면 그 문장만 만든다(샘플용). --any면 문제 밖 문장(고정 문장 fixed_texts.json)도 허용
// (파일에 적힌 순서대로 만든다: 진도에 맞춰 급한 문장부터)
if (opt('--texts')) { const want = [...new Set(JSON.parse(readFileSync(opt('--texts'), 'utf8')).map(norm))].filter(t => seen.has(t) || args.includes('--any')); list.splice(0, list.length, ...want); }

mkdirSync(OUT, { recursive: true });
const idxF = join(OUT, 'index.json');
const idx = existsSync(idxF) ? JSON.parse(readFileSync(idxF, 'utf8')) : {};
// 만들어 놓고 검수를 기다리는 녹음(qpending)은 이미 돈을 낸 것이라 다시 만들지 않는다. 불합격만 다시(2027-01-02)
const rdj = (f, d) => existsSync(join(HERE, f)) ? JSON.parse(readFileSync(join(HERE, f), 'utf8')) : d, failed = rdj('qverify_fail.json', {}), rest = new Set(rdj('qpending.json', { keys: [] }).keys.filter(k => !failed[k]));
const has = t => existsSync(join(OUT, key(t) + '.mp3')), wait = list.filter(t => !idx[key(t)] && has(t) && rest.has(key(t))).length;
const todo = list.filter(t => !has(t) || (!idx[key(t)] && !rest.has(key(t))));
if (wait) console.log(`검수를 기다리는 녹음 ${wait}개는 건너뜀 → python voice_tools/qfree.py 로 무료 검수`);
console.log(`읽기 문장 ${list.length}개, 남은 것 ${todo.length}개`);
if (args.includes('--list')) { todo.slice(0, 40).forEach(t => console.log(key(t), t)); process.exit(0); }
// 승인받은 상한(--max=원) 안에서만 새로 맡긴다. 단가 2027년: 출력 100만 토큰당 $18, Batch $9. 환율 1,500원, 부가세·다시 만들기 10%씩. 6.4글자/초는 기존 녹음 실측
if (!args.includes('--recut') && !args.includes('--resume')) {
  const cap = Number((args.find(a => a.startsWith('--max=')) || '').slice(6)) || 0, sec = todo.reduce((a, t) => a + t.length, 0) / 6.4, won = Math.ceil(sec * 25 / 1e6 * (args.includes('--batch') ? 9 : 18) * 1500 * 1.1 * 1.1);
  console.log(`예상 약 ${won.toLocaleString()}원${args.includes('--batch') ? ' (Batch)' : ' (일반 요청, --batch면 절반)'}`);
  if (!cap || won > cap) { console.log(cap ? '상한을 넘어 맡기지 않음' : '아직 맡기지 않음. 금액을 승인받은 뒤 --max=원 을 붙여 다시 실행'); process.exit(0); }
}

const apiKey = readFileSync(join(homedir(), '.secrets', 'gemini_api_key.txt'), 'utf8').trim().replace(/^['"]|['"]$/g, '');
const ff = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return 'ffmpeg'; } catch { return join(process.env.LOCALAPPDATA, 'Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe'); } })();
const sleep = ms => new Promise(r => setTimeout(r, ms));

// 묶음: 문장 SIZE개 또는 900자까지
const batches = [];
for (let i = 0, cur = []; i < todo.length; i++) {
  cur.push(todo[i]);
  if (cur.length >= SIZE || cur.join('').length > 900 || i === todo.length - 1) { batches.push(cur); cur = []; }
}

async function tts(text) {
  for (let tryN = 0; ; tryN++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } } }) });
    if (r.status === 429) { const b = await r.text(); if (/per.?day|PerDay/i.test(b) || tryN >= 3) { console.log('하루 한도에 걸림. 내일 이어서 돌리면 됩니다.'); return 'DAY'; } console.log('  한도 대기 60초…'); await sleep(60000); continue; }
    if (!r.ok) { console.log(`실패 ${r.status}: ${(await r.text()).slice(0, 160)}`); return null; }
    const j = await r.json(), p = j.candidates?.[0]?.content?.parts?.find(x => x.inlineData);
    return p ? p.inlineData : null;
  }
}

let ok = 0, bad = 0, n = 0, tokIn = 0, tokOut = 0, partial = 0; const PARTIAL = args.includes('--partial'); // usageMetadata 합계(비용 계산용)
const tally = u => { if (u) { tokIn += u.promptTokenCount || 0; tokOut += u.candidatesTokenCount || 0; } };
// 문장마다 줄을 비워 두면 문장 사이에 긴 쉼이 생긴다
// 괄호는 문장 안에 긴 쉼을 만들어 잘못 잘리므로 읽을 때만 쉼표로 바꾼다
const readText = b => b.map(t => t.replace(/\(([^)]*)\)/g, ', $1,').replace(/,\s*([.?!]|$)/g, '$1')).join('\n\n');
// 받은 소리(d)를 쉼으로 잘라 문장별 mp3로 저장. 잘림이 어긋나면 반으로 나눠 batches 맨 앞에 다시 넣고 false
function cut(b, d, tag = '') {
  const raw = join(OUT, `_raw${tag}.pcm`), wav = join(OUT, `_raw${tag}.wav`);
  writeFileSync(raw, Buffer.from(d.data, 'base64'));
  const rate = /rate=(\d+)/.exec(d.mimeType || '')?.[1] || '24000';
  // 요즘 응답은 audio/wav(헤더 포함)로 온다 → 헤더까지 소리로 읽지 않게 wav로 받는다
  execFileSync(ff, ['-y', '-loglevel', 'error', ...(/wav/i.test(d.mimeType || '') ? [] : ['-f', 's16le', '-ar', rate, '-ac', '1']), '-i', raw, '-ac', '1', wav]);
  // 쉼 찾기: 0.45초 넘는 무음을 문장 경계 후보로
  const sd = spawnSync(ff, ['-hide_banner', '-i', wav, '-af', 'silencedetect=noise=-38dB:d=0.45', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const sil = [...sd.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map(m => [+m[1], +m[2]]);
  const total = +(/Duration: (\d+):(\d+):([\d.]+)/.exec(sd) || []).slice(1).reduce((a, x, i) => a + x * [3600, 60, 1][i], 0);
  // 경계 고르기: 쉼 후보 중에서 문장별 예상 길이(음절 수 비례)에 가장 잘 맞는 (문장 수-1)개를 고른다(동적 계획법).
  // 예전 방식(가장 긴 쉼)은 문장 안의 긴 쉼을 경계로 잘못 골라 20문장 묶음의 65%를 버렸다.
  const syl0 = t => (t.match(/[가-힣]/g) || []).length + (t.match(/\d/g) || []).length * 1.2;
  const cand = sil.filter(([s, e]) => s > 0.2 && e < total - 0.2), K = b.length - 1;
  let inner = [];
  if (K > 0 && cand.length >= K) {
    const sp = total - cand.reduce((a, [s, e]) => a + (e - s), 0), unit = sp / b.reduce((a, t) => a + syl0(t), 0);
    const ex = b.map(t => Math.max(0.3, syl0(t) * unit));
    const c = (from, to, i) => { const L = Math.max(0.05, to - from); return Math.log(L / ex[i]) ** 2; };
    const M = cand.length, dp = Array.from({ length: K }, () => new Array(M).fill(Infinity)), bk = Array.from({ length: K }, () => new Array(M).fill(-1));
    for (let m = 0; m < M; m++) dp[0][m] = c(0, cand[m][0], 0);
    for (let j = 1; j < K; j++) for (let m = j; m < M; m++) for (let q = j - 1; q < m; q++) { const v = dp[j - 1][q] + c(cand[q][1], cand[m][0], j); if (v < dp[j][m]) { dp[j][m] = v; bk[j][m] = q; } }
    let best = Infinity, bm = -1; for (let m = K - 1; m < M; m++) { const v = dp[K - 1][m] + c(cand[m][1], total, K); if (v < best) { best = v; bm = m; } }
    for (let j = K - 1, m = bm; j >= 0; m = bk[j][m], j--) inner.unshift(cand[m]);
  } else inner = cand.slice(0, K);
  const cuts = [0, ...inner.map(([s, e]) => (s + e) / 2), total];
  // 확인: 쉼 개수가 모자라거나, 글자 수와 길이 비율이 크게 어긋나면 버린다
  // 조각마다 실제 말소리 길이(앞뒤 쉼 제외)
  const lens = b.map((t, i) => (i < inner.length ? inner[i][0] : total) - (i && inner[i - 1] ? inner[i - 1][1] : 0));
  // 소리 나는 음절 수(한글 + 숫자 자리)로 예상 길이를 잡고, 한 조각이라도 예상의 0.6~1.6배를 벗어나면 버린다(두 문장이 붙거나 한 문장이 쪼개진 경우)
  const syl = t => (t.match(/[가-힣]/g) || []).length + (t.match(/\d/g) || []).length * 1.2;
  const per = (total - inner.reduce((a, [s, e]) => a + (e - s), 0)) / b.reduce((a, t) => a + syl(t), 0);
  const rate2 = lens.map((L, i) => L / (syl(b[i]) * per));
  let fail = b.length > 1 && (inner.length !== b.length - 1 || rate2.some(x => x < 0.6 || x > 1.6));
  // 부분 회수(--partial): 경계 수는 맞는데 일부만 어긋나면, 자기 길이비 0.75~1.3이고 양옆도 0.6~1.6인 문장만 살린다.
  // 나머지 문장만 다시 만들면 된다(돈 낸 소리를 최대한 쓴다). 숫자·글자 검수는 받아쓰기에서 한 번 더 한다.
  let keep = null;
  if (fail && PARTIAL && inner.length === b.length - 1) {
    const okR = i => i < 0 || i >= b.length || (rate2[i] >= 0.6 && rate2[i] <= 1.6);
    keep = b.map((t, i) => rate2[i] >= 0.75 && rate2[i] <= 1.3 && okR(i - 1) && okR(i + 1));
    if (keep.some(Boolean)) fail = false; else keep = null;
  }
  if (fail) { console.log(`  묶음 버림(쉼 ${inner.length}/${b.length - 1}, 길이비 ${rate2.map(x => x.toFixed(1)).join(' ')})`); bad++; unlinkSync(raw);
    // 버린 소리도 이미 돈을 낸 것이라 지우지 않고 보관(voice_tools/qfail/, 커밋 안 함) → --recut로 다시 자르기 시험
    { const fd = join(HERE, 'qfail'); mkdirSync(fd, { recursive: true }); const h = key(b.join('|')); writeFileSync(join(fd, h + '.json'), JSON.stringify(b)); try { execFileSync(ff, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'flac', join(fd, h + '.flac')]); } catch { } unlinkSync(wav); }
    // 버린 묶음은 반으로 나눠 맨 앞에 다시 넣는다(한 문장이면 자를 필요가 없어 실패하지 않음)
    if (b.length > 1) batches.unshift(b.slice(0, b.length >> 1), b.slice(b.length >> 1));
    return false; }
  if (keep) { // 버린 문장은 qfail에 원본 소리와 함께 남기고, 다시 만들 목록(qredo.json)에 적는다
    const fd = join(HERE, 'qfail'); mkdirSync(fd, { recursive: true }); const h = key(b.join('|'));
    writeFileSync(join(fd, h + '.json'), JSON.stringify(b)); try { execFileSync(ff, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'flac', join(fd, h + '.flac')]); } catch { }
    const rf = join(HERE, 'qredo.json'), redo = existsSync(rf) ? JSON.parse(readFileSync(rf, 'utf8')) : [];
    b.forEach((t, i) => { if (!keep[i] && !redo.includes(t)) redo.push(t); }); writeFileSync(rf, JSON.stringify(redo, null, 0));
    console.log(`  부분 회수: ${keep.filter(Boolean).length}/${b.length}`); partial += keep.filter(x => !x).length;
  }
  b.forEach((t, i) => {
    if (keep && !keep[i]) return;
    const k = key(t), mp3 = join(OUT, k + '.mp3');
    execFileSync(ff, ['-y', '-loglevel', 'error', '-ss', cuts[i].toFixed(3), '-to', cuts[i + 1].toFixed(3), '-i', wav, '-af',
      `silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,atempo=${TEMPO},apad=pad_dur=0.15`,
      '-ac', '1', '-ar', '24000', '-b:a', '40k', mp3]);
    idx[k] = 1; ok++;
  });
  unlinkSync(raw); unlinkSync(wav);
  writeFileSync(idxF, JSON.stringify(idx));
  return true;
}

if (args.includes('--recut')) {
  // 보관해 둔 버린 소리(qfail/)를 다시 잘라 본다. 요청 없음. 성공하면 보관 파일을 지운다.
  const fd = join(HERE, 'qfail');
  for (const f of existsSync(fd) ? readdirSync(fd).filter(x => x.endsWith('.json')) : []) {
    const b = JSON.parse(readFileSync(join(fd, f), 'utf8')), fl = join(fd, f.replace('.json', '.flac'));
    if (!existsSync(fl) || b.every(t => idx[key(t)])) continue;
    const tmp = join(OUT, '_recut.wav'); execFileSync(ff, ['-y', '-loglevel', 'error', '-i', fl, tmp]);
    const before = bad;
    if (cut(b, { data: readFileSync(tmp).toString('base64'), mimeType: 'audio/wav' }, '_rc')) { if (b.every(t => idx[key(t)])) { unlinkSync(join(fd, f)); unlinkSync(fl); } console.log(`다시 자름: ${b.filter(t => idx[key(t)]).length}/${b.length}문장 (누적 ${ok})`); }
    else { bad = before; batches.splice(0, 2); } // 다시 실패하면 그대로 둔다(cut이 새로 보관한 사본과 반쪽 재시도는 무시)
    try { unlinkSync(tmp); } catch { }
  }
  batches.splice(0);
} else if (args.includes('--batch')) {
  // Batch API: 묶음을 한꺼번에 맡기고(일반 요청의 하루 한도와 따로, 요금 절반) 끝나면 받아서 똑같이 자른다.
  // 버린 묶음은 반으로 나뉘어 다음 차례(round)에 다시 맡긴다.
  const JOB = Number(opt('--job', '10')); // 배치 작업 하나에 넣는 묶음 수(응답 크기 때문에 작게)
  const API = 'https://generativelanguage.googleapis.com/v1beta/';
  const H = { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey };
  const req = b => ({ contents: [{ parts: [{ text: readText(b) }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } } });
  const jf = join(HERE, 'qbatch_jobs.json'); // 맡긴 작업 기록(중간에 끊겨도 다시 받을 수 있게)
  // --resume: 전에 맡긴 배치 작업(qbatch_jobs.json)의 결과만 받아 와 자른다(다시 맡기지 않아 요금이 안 든다). 받은 작업은 done 표시.
  if (args.includes('--resume') && existsSync(jf)) {
    const old = JSON.parse(readFileSync(jf, 'utf8'));
    for (const job of old) {
      if (job.done) continue;
      if (job.bs.every(b => b.every(t => idx[key(t)]))) { job.done = true; continue; }
      const r = await fetch(`${API}${job.name}`, { headers: H });
      if (!r.ok) { console.log(`  ${job.name} 조회 실패 ${r.status}: ${(await r.text()).slice(0, 120)}`); if (r.status === 403) break; continue; }
      const d = await r.json(), st = d.metadata?.state || '';
      if (!/SUCCEEDED/.test(st)) { console.log(`  ${job.name} ${st}`); if (/FAILED|CANCELLED|EXPIRED/.test(st)) job.done = true; continue; }
      (d.response?.inlinedResponses?.inlinedResponses || []).forEach((x, j) => {
        const b = job.bs[x.metadata?.key != null ? +x.metadata.key : j];
        if (b.every(t => idx[key(t)])) return;
        tally(x.response?.usageMetadata);
        const p = x.response?.candidates?.[0]?.content?.parts?.find(y => y.inlineData);
        if (!p) return;
        n++; if (cut(b, p.inlineData, '_' + j)) console.log(`묶음 ${n}: ${b.length}문장 만듦 (누적 ${ok})`);
      });
      job.done = true; writeFileSync(jf, JSON.stringify(old));
    }
    writeFileSync(jf, JSON.stringify(old));
    console.log(`이어받기 끝: ${ok}문장. 남은 문장은 --resume 없이 다시 실행하면 새로 맡긴다`);
    batches.splice(0); // 이번 실행은 받아오기만
  }
  for (let round = 1; batches.length && round <= 6; round++) {
    const cur = batches.splice(0), jobs = [];
    for (let i = 0; i < cur.length; i += JOB) {
      const bs = cur.slice(i, i + JOB);
      for (let t = 0; ; t++) {
        const r = await fetch(`${API}models/${MODEL}:batchGenerateContent`, { method: 'POST', headers: H, body: JSON.stringify({ batch: { display_name: `qvoice-r${round}-${i / JOB}`, input_config: { requests: { requests: bs.map((b, j) => ({ request: req(b), metadata: { key: String(j) } })) } } } }) });
        if (r.ok) { jobs.push({ name: (await r.json()).name, bs }); break; }
        const txt = await r.text(); console.log(`  배치 맡기기 실패 ${r.status}: ${txt.slice(0, 160)}`);
        if (t >= 4) { batches.push(...bs); break; } await sleep(30000);
      }
    }
    writeFileSync(jf, JSON.stringify(jobs.map(j => ({ name: j.name, bs: j.bs })), null, 0));
    console.log(`차례 ${round}: 묶음 ${cur.length}개(${cur.flat().length}문장)를 배치 작업 ${jobs.length}개로 맡김`);
    for (const job of jobs) {
      let d;
      for (;;) {
        const r = await fetch(`${API}${job.name}`, { headers: H });
        if (r.ok) { d = await r.json(); const st = d.metadata?.state || ''; if (/SUCCEEDED|FAILED|CANCELLED|EXPIRED/.test(st)) break; }
        await sleep(20000);
      }
      const st = d.metadata?.state, res = d.response?.inlinedResponses?.inlinedResponses || [];
      if (!/SUCCEEDED/.test(st)) { console.log(`  ${job.name} ${st} → 다음 차례에 다시`); batches.push(...job.bs); continue; }
      res.forEach((x, j) => {
        const b = job.bs[x.metadata?.key != null ? +x.metadata.key : j];
        tally(x.response?.usageMetadata);
        const p = x.response?.candidates?.[0]?.content?.parts?.find(y => y.inlineData);
        if (!p) { console.log(`  응답 없음: ${JSON.stringify(x.error || {}).slice(0, 120)}`); bad++; batches.push(b); return; }
        n++; if (cut(b, p.inlineData, '_' + j)) console.log(`묶음 ${n}: ${b.length}문장 만듦 (누적 ${ok})`);
      });
    }
  }
  if (batches.length) console.log(`남은 묶음 ${batches.length}개(${batches.flat().length}문장)는 다음 실행 때 다시`);
} else
while (batches.length) {
  const b = batches.shift();
  if (n++ >= MAXB) break;
  const d = await tts(readText(b));
  if (d === 'DAY') break;
  if (!d) { bad++; continue; }
  if (cut(b, d)) console.log(`묶음 ${n}: ${b.length}문장 만듦 (누적 ${ok})`);
  await sleep(6500);
}
writeFileSync(idxF, JSON.stringify(idx));
{ const tf = join(HERE, 'qvoice_texts.json'), prev = existsSync(tf) ? JSON.parse(readFileSync(tf, 'utf8')) : {}; // 덮어쓰지 않고 합친다(검수용 원문표)
  writeFileSync(tf, JSON.stringify({ ...prev, ...Object.fromEntries(list.map(t => [key(t), t])) }, null, 0)); }
console.log(`끝: 이번에 ${ok}문장, 버린 묶음 ${bad}개, 전체 ${Object.keys(idx).length}/${list.length}, 받은 응답 토큰 입력 ${tokIn} 출력 ${tokOut}`);
