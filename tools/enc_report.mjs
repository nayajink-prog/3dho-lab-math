// enc_report.mjs v1.0 — 학습 계획 보고서 HTML을 보호자·관리자 코드로 각각 암호화해 report.enc.json으로 만든다
// 사용: GUIDE_CODE=… ADMIN_CODE=… node tools/enc_report.mjs <보고서.html> <Rev> [report.enc.json]
//   - 코드는 환경변수로만 받는다(저장소·로그에 남기지 않는다)
//   - 출력: {v:2, rev, g:{kdf,iter,salt,iv,ct}, a:{…}}  g=보호자 코드, a=관리자 코드. 방식은 enc_summary.mjs와 같음(PBKDF2-SHA256 60만 회 → AES-GCM 256)
//   - 평문: {rev, title, updated, html}  html은 보고서 전체(스크립트 없음). 앱은 iframe srcdoc(sandbox)로 보여 준다
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
const ITER = 600000;
const [, , inF, rev, outF = 'report.enc.json'] = process.argv;
const norm = s => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
const g = norm(process.env.GUIDE_CODE), a = norm(process.env.ADMIN_CODE);
if (!inF || !rev || g.length < 8 || a.length < 8) { console.error('사용: GUIDE_CODE=… ADMIN_CODE=… node tools/enc_report.mjs report.html Rev1.1'); process.exit(1); }
const html = readFileSync(inF, 'utf8');
const title = (html.match(/<title>([^<]*)<\/title>/) || [, '학습 계획 보고서'])[1];
const d = new Date(), updated = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plain = new TextEncoder().encode(JSON.stringify({ rev, title, updated, html }));
const b64 = u => Buffer.from(u).toString('base64');
async function env(code) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  return { kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}
writeFileSync(outF, JSON.stringify({ v: 2, rev, g: await env(g), a: await env(a) }) + '\n');
console.log(`암호화 완료 → ${outF} (${rev}, 평문 ${plain.length}바이트)`);
