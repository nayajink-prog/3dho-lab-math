const C='3dhomath-v202701030100';
const FILES=['./','./index.html','./changelog.js','./gen.js','./app.js','./course.js','./prog.js','./errnotes.js','./errlog.js','./report.js','./ui.js','./week.js','./upd.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./voice/index.json','./voiceq/index.json','./guide.html','./guide.webmanifest','./lab.css','./admin.html','./admin.webmanifest'];
// GitHub Pages는 Cache-Control max-age=600을 붙인다 → 설치 때는 HTTP 캐시를 건너뛰고(reload) 새로 받는다
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('3dhomath-v')&&k!==C).map(k=>caches.delete(k)))));self.clients.claim();});
// 화면 이동(HTML)·changelog.js·guide-data.enc.json·report.enc.json은 브라우저 HTTP 캐시의 옛 파일을 쓰지 않게 no-cache(서버에 확인)로 받는다. 나머지는 네트워크 우선 그대로
const FRESH=r=>r.mode==='navigate'||/\.html$|\.css$|\/changelog\.js$|\/guide-data\.enc\.json$|\/report\.enc\.json$|\/strategy\.enc\.json$/.test(new URL(r.url).pathname);
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  // 화면 이동 요청은 RequestInit을 붙여 새로 만들 수 없어 주소로 다시 요청한다
  const go=FRESH(e.request)&&e.request.cache!=='no-store'?fetch(u.href,{cache:'no-cache',credentials:'same-origin'}):fetch(e.request);
  e.respondWith(go.then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting();});
