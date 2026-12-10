/* 3Dho 업데이트 카드 v1.0 (2026-12-10) — 아이 앱(app.js)·보호자(guide.html)·관리(admin.html) 공통
   ┌ 🔄 새 버전이 준비되었어요            ✕
   │ 업데이트하면 새 기능이 적용돼요.
   │ ▾ 최근 업데이트 내용 보기 (지금 버전 다음 ~ 최신, 아이 앱은 kid:true만)
   │ [업데이트] [나중에]
   [나중에]·✕ = 이번 실행에서만 숨김(sessionStorage). 앱을 다시 열면 또 뜬다. */
(function (root) {
  'use strict';
  const CSS = `.updc{background:#e8f1fd;color:#0d2b5c;border:1.5px solid #9cc0ef;border-radius:14px;padding:12px 14px;margin:0 0 12px;font-size:15px;line-height:1.5;text-align:left}
.updc .uh{display:flex;align-items:center;gap:8px}.updc .uh b{flex:1;font-size:16px;font-weight:800}
.updc .ux{background:none;border:0;color:#0d2b5c;font-size:18px;line-height:1;padding:4px 6px;cursor:pointer;min-height:0}
.updc p{margin:4px 0 6px;color:#24416b}
.updc details{margin:0 0 10px}.updc summary{cursor:pointer;font-weight:700;color:#1f4f99;list-style:none}.updc summary::-webkit-details-marker{display:none}
.updc details[open] summary .ar{display:inline-block;transform:rotate(180deg)}
.updc ul{margin:6px 0 0;padding-left:18px;max-height:40vh;overflow:auto}.updc li{margin:0 0 6px}.updc li .uv{font-size:12px;color:#4a6390}
.updc .uf{display:block;width:100%;margin:6px 0 0;background:#fff;border:1.5px solid #9cc0ef;color:#0d2b5c;border-radius:10px;padding:8px;font:inherit;font-weight:700;cursor:pointer;min-height:40px}
.updc .ub{display:flex;gap:8px}.updc .ub button{flex:1;border-radius:10px;padding:10px 12px;font:inherit;font-weight:800;cursor:pointer;min-height:0}
.updc .ub .up{background:#1f66d1;border:1.5px solid #1f66d1;color:#fff}.updc .ub .lt{background:#fff;border:1.5px solid #9cc0ef;color:#0d2b5c}`;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function style() { if (document.getElementById('updcss')) return; const s = document.createElement('style'); s.id = 'updcss'; s.textContent = CSS; document.head.appendChild(s); }
  // 서버 changelog.js(새로 받음) → 배열
  const parse = t => { try { return new Function(t + ';return typeof CHANGELOG!=="undefined"?CHANGELOG:null;')(); } catch (e) { return null; } };
  async function fetchList() { try { const r = await fetch('changelog.js', { cache: 'no-store' }); return r.ok ? parse(await r.text()) : null; } catch (e) { return null; } }
  // 지금 버전 다음부터 최신까지(아이 앱은 kid만)
  function pending(list, cur, kidOnly) { if (!Array.isArray(list)) return []; let i = list.findIndex(c => c.v === cur); if (i < 0) i = list.length; return list.slice(0, i).filter(c => !kidOnly || c.kid); }
  const later = v => { try { return sessionStorage.getItem('upd-later') === v; } catch (e) { return false; } };
  const setLater = v => { try { sessionStorage.setItem('upd-later', v); } catch (e) { } };
  // 카드 HTML. fmt: 항목 글을 그릴 함수(아이 앱은 분수 표기 G.html)
  function cardHtml(items, fmt) {
    style(); fmt = fmt || esc;
    return `<div class="updc" id="updCard" role="status"><div class="uh"><span>🔄</span><b>새 버전이 준비되었어요</b><button type="button" class="ux" id="updX" aria-label="닫기">✕</button></div>
<p>업데이트하면 새 기능이 적용돼요.</p>${items.length ? `<details><summary><span class="ar">▾</span> 최근 업데이트 내용 보기</summary><ul>${items.map(c => `<li><span class="uv">${esc(c.d)} · ${esc(c.v)}</span><br>${c.t.map(fmt).join('<br>')}</li>`).join('')}</ul><button type="button" class="uf" onclick="this.closest('details').open=false">접기 ▴</button></details>` : ''}
<div class="ub"><button type="button" class="up" id="updGo">업데이트</button><button type="button" class="lt" id="updLater">나중에</button></div></div>`;
  }
  function bind(root, onUpdate, v) {
    const c = (root || document).querySelector('#updCard'); if (!c) return;
    const hide = () => { setLater(v); c.remove(); };
    c.querySelector('#updX').onclick = hide; c.querySelector('#updLater').onclick = hide;
    c.querySelector('#updGo').onclick = () => { c.querySelector('#updGo').disabled = true; onUpdate(); };
  }
  // 서비스 워커를 새로 받아 바로 쓰고 새로고침(아이 앱 doUpdate와 같은 동작)
  async function apply() {
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) { try { await reg.update(); } catch (e) { } const w = reg.installing || reg.waiting;
        if (w) { try { w.postMessage('skip'); } catch (e) { } await new Promise(r => { const t = setTimeout(r, 3000); navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); r(); }, { once: true }); }); } }
    } catch (e) { }
    location.reload();
  }
  // 보호자·관리 앱: 로드 1.5초 뒤 + 화면이 다시 보일 때 확인 → mount 맨 위에 카드
  function auto(o) {
    let shown = '';
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      const list = await fetchList(); if (!list || !list[0] || list[0].v === o.cur || later(list[0].v)) return;
      const v = list[0].v; if (shown === v && document.getElementById('updCard')) return;
      const old = document.getElementById('updCard'); if (old) old.remove();
      const m = typeof o.mount === 'function' ? o.mount() : o.mount; if (!m) return;
      m.insertAdjacentHTML('afterbegin', cardHtml(pending(list, o.cur, !!o.kid)));
      bind(m, o.onUpdate || apply, v); shown = v;
    };
    setTimeout(check, 1500);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  }
  root.UPD = { fetchList, pending, later, setLater, cardHtml, bind, apply, auto };
})(window);
