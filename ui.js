/* ui.js v1.0 (2026-12-14) — 3개 앱(아이 index.html·보호자 guide.html·관리 admin.html) 공통 화면 규칙
   ① 손가락 확대·축소와 더블탭 확대 막기: viewport meta(maximum-scale=1, user-scalable=no) + CSS touch-action(각 앱 CSS) + iOS gesture 이벤트 막기
      → 확대해도 상단 헤더·메뉴가 제자리에 그대로 있게
   ② 대신 앱 안 「글자 크기」(작게·보통·크게) — 이 기기에 저장(앱마다 따로), 화면 전체 배율(--fz)로 적용
   <head>에서 가장 먼저 불러 깜빡임 없이 배율을 적용한다. */
(function (root) {
  const SIZES = { s: 0.9, m: 1, l: 1.15 }, NAMES = { s: '작게', m: '보통', l: '크게' };
  const key = () => (/admin\.html/.test(location.pathname) ? 'adm' : /guide\.html/.test(location.pathname) ? 'g3' : 'm3dho') + '-fz';
  const get = () => { try { const v = localStorage.getItem(key()); return SIZES[v] ? v : 'm'; } catch (e) { return 'm'; } };
  function apply(v) { v = SIZES[v] ? v : get(); document.documentElement.style.setProperty('--fz', String(SIZES[v])); document.documentElement.dataset.fz = v; }
  function set(v) { if (!SIZES[v]) return; try { localStorage.setItem(key(), v); } catch (e) { } apply(v); }
  // 설정 화면용 3단 버튼(class·스타일은 각 앱 것을 씀). onPick: 고른 뒤 다시 그리기
  function html(cls) { const cur = get(); return `<div class="${cls || 'seg'}" role="group" aria-label="글자 크기">${Object.keys(SIZES).map(k => `<button type="button" data-fz="${k}" aria-pressed="${k === cur}">${NAMES[k]}</button>`).join('')}</div>`; }
  function wire(rootEl, onPick) { (rootEl || document).querySelectorAll('[data-fz]').forEach(b => b.onclick = () => { set(b.dataset.fz); (rootEl || document).querySelectorAll('[data-fz]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (onPick) onPick(b.dataset.fz); }); }
  apply();
  // iOS 사파리는 viewport meta의 확대 막기를 무시 → 두 손가락 확대(제스처) 이벤트를 막는다
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  // 두 손가락 터치로 확대(안드로이드 크롬 등)도 막기
  document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  root.UI = { get, set, apply, html, wire, SIZES, NAMES };
})(window);
