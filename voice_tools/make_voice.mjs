// 앱의 고정 문장을 성우 음성(Gemini TTS)으로 미리 만들어 pages/voice/<키>.mp3 로 저장
// 사용: node voice_tools/make_voice.mjs [--voice Kira] [--tempo 1.1] [--list] [--force]
//  - 화면 글 그대로 읽으면 어색하므로 narration.json(키→말하듯 고친 원고, 숫자는 한글)을 우선 읽는다
//  - 원고·목소리·빠르기가 바뀐 문장만 다시 만든다(voice_texts.json에 기록)
//  - 이미 있는 파일은 건너뜀(--force면 다시 만듦). 말투 지시문은 넣지 않음(지시문을 읽는 사고 방지).
//  - 키 파일: %USERPROFILE%\.secrets\gemini_api_key.txt (화면·로그에 출력하지 않음)
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import vm from 'node:vm';

import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const PAGES = (existsSync(join(HERE, '..', 'pages')) ? join(HERE, '..', 'pages') : join(HERE, '..')) /* 저장소에서는 루트 */, OUT = join(PAGES, 'voice');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const VOICE = opt('--voice', 'Kira'), TEMPO = Number(opt('--tempo', '1.1')), MODEL = opt('--model', 'gemini-3.8-flash-tts');

// gen.js(G)와 app.js의 고정 문장 목록을 읽는다
const ctx = vm.createContext({ console });
vm.runInContext(readFileSync(join(PAGES, 'gen.js'), 'utf8') + ';globalThis.G=G;', ctx);
const app = readFileSync(join(PAGES, 'app.js'), 'utf8');
const block = (start) => { const i = app.indexOf(start); const j = app.indexOf('\n];', i); return app.slice(i, j + 3); };
const fnSrc = name => { const i = app.indexOf(`function ${name}(`); const j = app.indexOf('\n}', i); return app.slice(i, j + 2); };
vm.runInContext(`const H = s => s; const P = () => null; ${block('const DAD = [')} ${block('const TOUR = [')} ${fnSrc('demoSteps')}
 globalThis.X = { DAD, TOUR, demo: demoSteps() };`, ctx);
const { G, X } = ctx;
const T = new Set();
const add = s => { if (s && s.length > 4) T.add(G.speech(s).replace(/\s+/g, ' ').trim()); };
X.DAD.forEach(d => add(d.title + '. ' + d.lines.join(' ')));
X.TOUR.forEach(s => { add(s.say); add(s.ok); add(s.no); });
X.demo.forEach(s => add(s.say));
for (const [w, g] of Object.entries(G.GLOSS)) { add(`${w}. ${g.easy}`); add(`${w}. ${g.easy} 예를 들면, ${g.ex}`); }
G.UNITS.forEach(u => add(u.intro));
// app.js 안의 speak('…') / pass('…') / msg 후보 같은 고정 문자열
for (const m of app.matchAll(/(?:speak|pass)\('([^'$`]+)'/g)) add(m[1]);
['정답! 최고예요 🎉', '맞았어요! 👍', '와, 정확해요 ✨', '정답! 힌트를 보고 해냈어요 👍'].forEach(add);

const key = t => G.hash(t.replace(/\s+/g, ' ').trim()).toString(36);
const list = [...T];
if (args.includes('--list')) { list.forEach(t => console.log(key(t), t)); console.log(`문장 ${list.length}개`); process.exit(0); }

const apiKey = readFileSync(join(homedir(), '.secrets', 'gemini_api_key.txt'), 'utf8').trim().replace(/^['"]|['"]$/g, '');
const ff = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return 'ffmpeg'; } catch { return join(process.env.LOCALAPPDATA, 'Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe'); } })();
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAR = existsSync(join(HERE, 'narration.json')) ? JSON.parse(readFileSync(join(HERE, 'narration.json'), 'utf8')) : {};
const OLD = existsSync(join(HERE, 'voice_texts.json')) ? JSON.parse(readFileSync(join(HERE, 'voice_texts.json'), 'utf8')).made || {} : {};
const idx = {}, texts = {}, made_ = {};
let made = 0;
for (const t of list) {
  const k = key(t), mp3 = join(OUT, k + '.mp3');
  texts[k] = t;
  const say = NAR[k] || t, sig = `${VOICE}|${TEMPO}|${say}`;
  if (!NAR[k]) console.log(`  원고 없음(화면 글 그대로 읽음) ${k}: ${t.slice(0, 30)}`);
  if (existsSync(mp3) && OLD[k] === sig && !args.includes('--force')) { idx[k] = 1; made_[k] = sig; continue; }
  for (let tryN = 0; ; tryN++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ parts: [{ text: say }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } } }) });
    if (r.status === 429 && tryN < 6) { console.log(`  한도 대기 60초… (${k})`); await sleep(60000); continue; }
    if (!r.ok) { console.log(`실패 ${r.status} ${k}: ${(await r.text()).slice(0, 160)}`); break; }
    const j = await r.json(), p = j.candidates?.[0]?.content?.parts?.find(x => x.inlineData);
    if (!p) { console.log(`음성 없음 ${k}`); break; }
    const mime = p.inlineData.mimeType || '', src = join(OUT, k + '.src'), buf = Buffer.from(p.inlineData.data, 'base64');
    writeFileSync(src, buf);
    const inA = /wav/i.test(mime) ? ['-i', src] : ['-f', 's16le', '-ar', /rate=(\d+)/.exec(mime)?.[1] || '24000', '-ac', '1', '-i', src];
    execFileSync(ff, ['-y', '-loglevel', 'error', ...inA, '-af', `silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse${TEMPO !== 1 ? `,atempo=${TEMPO}` : ''},apad=pad_dur=0.15`,
      '-ac', '1', '-ar', '48000', '-b:a', '64k', mp3]);
    unlinkSync(src); idx[k] = 1; made_[k] = sig; made++;
    console.log(`만듦 ${k}: ${t.slice(0, 40)}`);
    await sleep(6500);
    break;
  }
}
writeFileSync(join(OUT, 'index.json'), JSON.stringify(idx));
writeFileSync(join(HERE, 'voice_texts.json'), JSON.stringify({ voice: VOICE, model: MODEL, tempo: TEMPO, texts, made: made_ }, null, 1));
console.log(`끝: 새로 ${made}개, 전체 ${Object.keys(idx).length}/${list.length}개 (목소리 ${VOICE})`);
