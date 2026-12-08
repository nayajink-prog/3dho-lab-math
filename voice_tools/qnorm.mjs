// qnorm.mjs v1.0 — 새 성우 녹음(qpending.json 키)의 평균 음량을 기존 녹음 평균에 맞춘다(로컬, API 없음)
// 기존 PC 녹음 평균 -18.3dB, 배치 묶음 회수분 약 -20.9dB, 한 문장씩 약 -17.3dB로 달라서 맞춘다.
// 사용: node voice_tools/qnorm.mjs [--target -18.3] [--jobs 8]
// 처리한 키는 qnormed.json에 남겨 다시 처리하지 않는다(두 번 처리하면 음질만 나빠짐).
import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url)), Q = join(HERE, '..', 'voiceq');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const TARGET = Number(opt('--target', '-18.3')), JOBS = Number(opt('--jobs', '8'));
const keys = JSON.parse(readFileSync(join(HERE, 'qpending.json'), 'utf8')).keys;
const nf = join(HERE, 'qnormed.json'), done = existsSync(nf) ? JSON.parse(readFileSync(nf, 'utf8')) : {};
const todo = keys.filter(k => !done[k] && existsSync(join(Q, k + '.mp3')));
console.log(`음량 맞출 녹음 ${todo.length}개 (목표 평균 ${TARGET}dB)`);
let i = 0, n = 0;
async function one(k) {
  const f = join(Q, k + '.mp3'), tmp = join(Q, `_n_${k}.mp3`);
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-i', f, '-af', 'volumedetect', '-f', 'null', '-']);
  const mean = Number((/mean_volume: ([-\d.]+)/.exec(stderr) || [])[1]);
  if (!Number.isFinite(mean)) return;
  const gain = TARGET - mean;
  if (Math.abs(gain) >= 0.5) { // 0.5dB 미만은 그대로(다시 인코딩하지 않음)
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.97`, '-ac', '1', '-ar', '24000', '-b:a', '40k', tmp]);
    renameSync(tmp, f);
  }
  done[k] = Math.round(gain * 10) / 10;
  if (++n % 500 === 0) { writeFileSync(nf, JSON.stringify(done)); console.log(`  ${n}/${todo.length}`); }
}
await Promise.all(Array.from({ length: JOBS }, async () => { while (i < todo.length) await one(todo[i++]); }));
writeFileSync(nf, JSON.stringify(done));
console.log(`끝: ${n}개 처리`);
