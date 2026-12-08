// enc_summary.mjs v1.0 — 보호자 안내 「📊 공부 현황」용 summary.json을 암호화해 guide-data.enc.json으로 만든다
// 사용: GUIDE_CODE=보호자코드 node tools/enc_summary.mjs summary.json [guide-data.enc.json]
//   - 코드는 환경변수로만 받는다(파일·저장소·로그에 남기지 않는다). 출력: {v:1, kdf:'PBKDF2-SHA256', iter:600000, salt, iv, ct} (base64)
//   - 키: PBKDF2-SHA256 60만 회 → AES-GCM 256. salt 16바이트·iv 12바이트는 매번 무작위
//   - guide.html이 같은 방식(WebCrypto)으로 푼다
// 평문 스키마: {updated, nick, progress, unit:{no,title,state}, streak, recent:[{date,kind,score,total,hints,photo}], weakTypes:[…], requests:[{date,who,text,status,ver}], hint, send?:{url,key}}
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const ITER = 600000;
const [, , inF, outF = 'guide-data.enc.json'] = process.argv;
// 코드 정규화: 대문자, 하이픈·띄어쓰기 없이(guide.html normCode와 같은 규칙)
const code = String(process.env.GUIDE_CODE || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
if (!inF || !code) { console.error('사용: GUIDE_CODE=… node tools/enc_summary.mjs summary.json [guide-data.enc.json]'); process.exit(1); }
if (code.length < 8) { console.error('보호자 코드는 8자 이상이어야 해요'); process.exit(1); }
const plain = JSON.stringify(JSON.parse(readFileSync(inF, 'utf8'))); // JSON 검사 겸 공백 제거
const b64 = u => Buffer.from(u).toString('base64');
const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain)));
writeFileSync(outF, JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) }) + '\n');
console.log(`암호화 완료 → ${outF} (평문 ${plain.length}자)`);
