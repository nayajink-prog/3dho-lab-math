/* report.js v1.0 (2026-12-11) — 학습 계획 보고서(report.enc.json) 보기. 보호자 앱(guide.html)·관리 앱(admin.html) 공통
   파일 형식 {v:2, rev, g:{kdf,iter,salt,iv,ct}, a:{…}}  g = 보호자 코드, a = 관리자 코드 (PBKDF2-SHA256 60만 회 → AES-GCM 256, tools/enc_report.mjs)
   평문 {rev, title, updated, html}. html은 스크립트 없는 문서라 <iframe sandbox srcdoc>(allow-scripts 없음)로만 보여 준다.
   실패(파일 없음·해독 실패)하면 null → 앱은 버튼을 숨기고 오류를 기록(onErr). 코드는 저장소·로그에 남기지 않는다. */
(function (root) {
  const ub = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const norm = c => String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  const cache = {}; // file → {which, code, data}
  async function open(which, code, onErr, file) {
    file = file || 'report.enc.json';
    code = norm(code); if (!code) return null;
    const c0 = cache[file]; if (c0 && c0.which === which && c0.code === code) return c0.data;
    let f;
    try { const r = await fetch(file, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); f = await r.json(); }
    catch (e) { if (onErr && navigator.onLine) onErr('학습 계획 보고서 받기 실패: ' + (e && e.message ? e.message : e)); return null; }
    const env = f && f.v === 2 && f[which];
    if (!env) { if (onErr) onErr('학습 계획 보고서 형식 오류: ' + (f ? 'v' + f.v + ' ' + which + ' 없음' : '빈 파일')); return null; }
    try {
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: ub(env.salt), iterations: env.iter || 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub(env.iv) }, key, ub(env.ct))));
      if (!d || typeof d.html !== 'string') throw new Error('내용 없음');
      d.rev = d.rev || f.rev || '';
      cache[file] = { which, code, data: d }; return d;
    } catch (e) { if (onErr) onErr('학습 계획 보고서 해독 실패(' + which + '): ' + (e && e.name === 'OperationError' ? '코드 불일치' : e && e.message ? e.message : e)); return null; }
  }
  // 보기: iframe에 sandbox(빈 값 = 스크립트·폼·팝업 모두 막음) + srcdoc
  // box(div) 안에 iframe을 처음 볼 때 만든다(빈 sandbox 프레임을 미리 두지 않음)
  function show(box, d) { if (!box || !d) return; let frame = box.tagName === 'IFRAME' ? box : box.querySelector('iframe');
    if (!frame) { frame = document.createElement('iframe'); frame.className = 'rptf'; frame.title = d.title || '학습 계획 보고서'; frame.setAttribute('sandbox', ''); box.appendChild(frame); }
    frame.setAttribute('sandbox', ''); if (frame.dataset.rev !== d.rev + '|' + d.updated) { frame.dataset.rev = d.rev + '|' + d.updated; frame.srcdoc = d.html; } }
  root.RPT = { open, show, norm };
})(window);
