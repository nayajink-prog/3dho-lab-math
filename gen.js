/* 3Dho LAB 수학 — 문제 생성기와 그림 (1부 분수 6단원 + 2부 10단원)
   글 토큰: {n/d} 분수, {w n/d} 대분수, [[낱말]] 사전 링크 */
const G = (() => {
  const rng = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
  const coprimeUnder = (R, d) => { let n; do { n = ri(R, 1, d - 1); } while (gcd(n, d) !== 1); return n; };

  /* ---------- 글 토큰 → HTML / 읽기용 ---------- */
  const frH = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
  // 숫자 뒤 조사 맞추기: 6을, 2를, 1/3(3분의 1)이 …
  const BAT = '0136789'.split('').filter(c => c !== '9'); // 받침 있는 끝자리: 0 1 3 6 7 8
  function josa(t) {
    return String(t).replace(/(\{(?:\d+ )?(\d+)\/\d+\}|(\d+(?:\.\d+)?))(이에요|예요|으로|로|을|를|이|가|은|는|과|와)(?![가-힣])|(\{(?:\d+ )?(\d+)\/\d+\}|(\d+(?:\.\d+)?))(이에요|예요)/g,
      (m, tok, fn, num, p, tok2, fn2, num2, p2) => {
        tok = tok || tok2; p = p || p2; const last = String(fn || num || fn2 || num2).slice(-1);
        const b = BAT.includes(last), r = '178'.includes(last);
        const pair = { '이에요': ['이에요', '예요'], '예요': ['이에요', '예요'], '으로': ['으로', '로'], '로': ['으로', '로'], '을': ['을', '를'], '를': ['을', '를'], '이': ['이', '가'], '가': ['이', '가'], '은': ['은', '는'], '는': ['은', '는'], '과': ['과', '와'], '와': ['과', '와'] }[p];
        const use = (p === '으로' || p === '로') ? (b && !r ? pair[0] : pair[1]) : (b ? pair[0] : pair[1]);
        return tok + use;
      });
  }
  // 단어 끝소리에 맞는 조사: josaOf('크기 비교(분모가 같을 때)', '을') → '…때)를'. 괄호·기호는 건너뛰고 마지막 한글/숫자로 판단
  function josaOf(w, p) { const t = String(w).replace(/[\s)\]」』'"·.,!?]+$/g, ''), ch = t.slice(-1), code = ch.charCodeAt(0);
    let bat; if (code >= 0xac00 && code <= 0xd7a3) bat = (code - 0xac00) % 28 !== 0; else if (/\d/.test(ch)) bat = BAT.includes(ch); else bat = false;
    const pair = { '을': ['을', '를'], '이': ['이', '가'], '은': ['은', '는'], '과': ['과', '와'], '으로': ['으로', '로'] }[p] || [p, p];
    return w + (bat ? pair[0] : pair[1]); }
  function html(t) {
    return josa(t)
      .replace(/\{(\d+) (\d+)\/(\d+)\}/g, (_, w, n, d) => `<span class="mx">${w}${frH(n, d)}</span>`)
      .replace(/\{(\d+)\/(\d+)\}/g, (_, n, d) => frH(n, d))
      .replace(/\[\[([^\]]+)\]\]/g, (_, w) => `<span class="w" data-w="${w}">${w}</span>`);
  }
  function speech(t) {
    return josa(t)
      .replace(/\{(\d+) (\d+)\/(\d+)\}/g, (_, w, n, d) => `${w}${BAT.includes(w.slice(-1)) ? '과' : '와'} ${d}분의 ${n}`)
      .replace(/\{(\d+)\/(\d+)\}/g, (_, n, d) => `${d}분의 ${n}`)
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s*→\s*/g, ', ').replace(/[「」📖]/gu, '')
      .replace(/[🎉🍫🍕🍞✨👍💡🔍✂️➕➖🟰🏅📷]/gu, '').replace(/\(\s*\)/g, '')
      .replace(/%\(퍼센트\)/g, '퍼센트').replace(/\s*=로/g, ' 등호로').replace(/cm³/g, '세제곱센티미터').replace(/cm²/g, '제곱센티미터').replace(/cm/g, '센티미터').replace(/°/g, '도').replace(/%/g, '퍼센트').replace(/□/g, '네모').replace(/(\d|네모)\s*:\s*(?=\d|네모)/g, '$1 대 ')
      .replace(/×/g, ' 곱하기 ').replace(/÷/g, ' 나누기 ').replace(/(\S)\s*=\s*/g, (_, c) => c + (/[0-9]/.test(c) ? (BAT.includes(c) ? '은 ' : '는 ') : /[가-힣]/.test(c) && (c.charCodeAt(0) - 0xAC00) % 28 ? '은 ' : '는 ')).replace(/\+/g, ' 더하기 ').replace(/−/g, ' 빼기 ')
      .replace(/\s+/g, ' ').trim();
  }

  /* ---------- 그림 ---------- */
  // rows: [{n: 조각 수, f: 'aaab..' 칸별 색(a 주황 b 초록 x 먹은 칸 공백=빈칸), lab: [n,d] | 문자열}]
  function bars(rows, o = {}) {
    const W = 250, X = 78, H = 30, GAP = 14;
    const h = rows.length * (H + GAP) + GAP;
    let s = `<svg viewBox="0 0 340 ${h}" class="fig" role="img" aria-label="막대 과자 그림">`;
    rows.forEach((r, i) => {
      const y = GAP + i * (H + GAP), cell = W / r.n;
      s += `<rect x="${X - 2}" y="${y - 2}" width="${W + 4}" height="${H + 4}" rx="9" class="stick"/>`;
      for (let k = 0; k < r.n; k++) {
        const c = (r.f || '')[k] || 'e';
        s += `<rect x="${(X + k * cell).toFixed(2)}" y="${y}" width="${cell.toFixed(2)}" height="${H}" rx="${r.n <= 12 ? 4 : 1}" class="c${c === ' ' ? 'e' : c}"/>`;
        if (c === 'x') s += `<line x1="${(X + k * cell + 4).toFixed(1)}" y1="${y + 4}" x2="${(X + (k + 1) * cell - 4).toFixed(1)}" y2="${y + H - 4}" class="cut"/>`;
      }
      if (r.lab) s += lab(r.lab, X - 14, y + H / 2);
    });
    return s + '</svg>';
  }
  function lab(l, x, cy) {
    if (Array.isArray(l) && l.length === 2) return `<g class="lb"><text x="${x}" y="${cy - 3}" text-anchor="end">${l[0]}</text><line x1="${x - 24}" x2="${x + 2}" y1="${cy + 1}" y2="${cy + 1}"/><text x="${x}" y="${cy + 18}" text-anchor="end">${l[1]}</text></g>`;
    if (Array.isArray(l) && l.length === 3) return `<g class="lb"><text x="${x - 30}" y="${cy + 8}" text-anchor="end" class="big">${l[0]}</text><text x="${x}" y="${cy - 3}" text-anchor="end">${l[1]}</text><line x1="${x - 24}" x2="${x + 2}" y1="${cy + 1}" y2="${cy + 1}"/><text x="${x}" y="${cy + 18}" text-anchor="end">${l[2]}</text></g>`;
    return `<text x="${x}" y="${cy + 7}" text-anchor="end" class="lb big">${l}</text>`;
  }
  const fill = (n, k, c = 'a') => c.repeat(k) + ' '.repeat(Math.max(0, n - k));
  // 피자: [{d, k, lab}]
  function pizzas(list) {
    const R = 52, w = 340, cw = w / list.length;
    let s = `<svg viewBox="0 0 340 150" class="fig" role="img" aria-label="피자 그림">`;
    list.forEach((p, i) => {
      const cx = cw * i + cw / 2, cy = 66;
      s += `<circle cx="${cx}" cy="${cy}" r="${R + 5}" class="crust"/>`;
      for (let k = 0; k < p.d; k++) {
        const a0 = -Math.PI / 2 + k * 2 * Math.PI / p.d, a1 = a0 + 2 * Math.PI / p.d;
        const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0), x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
        const large = p.d === 1 ? 1 : 0;
        const path = p.d === 1 ? `M${cx - R},${cy}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0` : `M${cx},${cy}L${x0.toFixed(1)},${y0.toFixed(1)}A${R},${R} 0 ${large},1 ${x1.toFixed(1)},${y1.toFixed(1)}Z`;
        s += `<path d="${path}" class="${k < p.k ? (p.c ? 'c' + p.c : 'ca') : 'ce'} slice"/>`;
      }
      if (p.lab) s += `<text x="${cx}" y="${cy + R + 28}" text-anchor="middle" class="lb big">${p.lab}</text>`;
    });
    return s + '</svg>';
  }
  // 초콜릿 판 10×10
  function grid(k, labTxt) {
    let s = `<svg viewBox="0 0 340 250" class="fig" role="img" aria-label="초콜릿 판 100칸">`;
    const S = 21, X0 = 65, Y0 = 8;
    for (let i = 0; i < 100; i++) {
      const r = Math.floor(i / 10), c = i % 10;
      s += `<rect x="${X0 + c * S}" y="${Y0 + r * S}" width="${S - 2}" height="${S - 2}" rx="3" class="${i < k ? 'ca' : 'ce'}"/>`;
    }
    if (labTxt) s += `<text x="170" y="244" text-anchor="middle" class="lb">${labTxt}</text>`;
    return s + '</svg>';
  }
  // 배수 줄 (통분 그림)
  function multiples(b, d, L) {
    const row = (n, y, cls) => { let s = `<text x="44" y="${y + 18}" text-anchor="end" class="lb">${n}의 배수</text>`; for (let i = 1; i <= 6; i++) { const v = n * i, hit = v === L; s += `<rect x="${52 + (i - 1) * 47}" y="${y}" width="42" height="28" rx="8" class="${hit ? 'hit' : 'chip'}"/><text x="${73 + (i - 1) * 47}" y="${y + 20}" text-anchor="middle" class="num ${hit ? 'hitT' : ''}">${v}</text>`; } return s; };
    return `<svg viewBox="0 0 340 90" class="fig" role="img" aria-label="배수 표">${row(b, 8)}${row(d, 50)}</svg>`;
  }

  /* ---------- 2부 그림 ---------- */
  const F = x => String(+(+x).toFixed(6)); // 소수 끝 0 정리
  const svg = (h, label, body) => `<svg viewBox="0 0 340 ${h}" class="fig" role="img" aria-label="${label}">${body}</svg>`;
  // 구슬 r줄 × c개
  function dots(r, c, labTxt, colorK) {
    const S = Math.min(26, 300 / c, 120 / r), w = c * S, x0 = (340 - w) / 2;
    let b = '';
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) b += `<circle cx="${(x0 + j * S + S / 2).toFixed(1)}" cy="${(6 + i * S + S / 2).toFixed(1)}" r="${(S * 0.38).toFixed(1)}" class="${colorK && i * c + j >= colorK ? 'ce' : 'ca'}"/>`;
    if (labTxt) b += `<text x="170" y="${r * S + 30}" text-anchor="middle" class="lb">${labTxt}</text>`;
    return svg(r * S + (labTxt ? 40 : 14), '구슬 그림', b);
  }
  // 숫자 칩 줄: rows [{lab, nums, hit:[...]}]
  function chipRows(rows) {
    let b = '';
    rows.forEach((r, k) => {
      const y = 8 + k * 42, n = r.nums.length, wv = Math.min(42, 250 / n);
      b += `<text x="64" y="${y + 19}" text-anchor="end" class="lb" style="font-size:14px">${r.lab}</text>`;
      r.nums.forEach((v, i) => { const hit = (r.hit || []).includes(v); b += `<rect x="${(72 + i * (wv + 3)).toFixed(1)}" y="${y}" width="${wv.toFixed(1)}" height="28" rx="8" class="${hit ? 'hit' : 'chip'}"/><text x="${(72 + i * (wv + 3) + wv / 2).toFixed(1)}" y="${y + 20}" text-anchor="middle" class="num ${hit ? 'hitT' : ''}" style="font-size:${wv < 30 ? 12 : 15}px">${v}</text>`; });
    });
    return svg(rows.length * 42 + 10, '숫자 표', b);
  }
  // 칠판: 계산 줄
  function board(lines) {
    let b = `<rect x="4" y="4" width="332" height="${lines.length * 30 + 14}" rx="12" class="chip"/>`;
    lines.forEach((l, i) => { b += `<text x="170" y="${30 + i * 30}" text-anchor="middle" class="num" style="font-size:18px">${l}</text>`; });
    return svg(lines.length * 30 + 22, '계산 그림', b);
  }
  // 넓이 모델: 가로 d1칸 중 n1칸(초록), 세로 d2칸 중 n2칸 → 겹친 칸 주황
  function areaModel(n1, d1, n2, d2) {
    const W = 220, H = 140, X = 60, Y = 8, cw = W / d1, ch = H / d2;
    let b = '';
    for (let i = 0; i < d2; i++) for (let j = 0; j < d1; j++) b += `<rect x="${(X + j * cw).toFixed(1)}" y="${(Y + i * ch).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" class="${j < n1 && i < n2 ? 'ca' : j < n1 ? 'cb' : 'ce'}"/>`;
    return svg(H + 16, '넓이 그림', b);
  }
  // 각: deg 도 (lab: 표시 글)
  function angleFig(deg, labTxt, extra) {
    const cx = 120, cy = 120, L = 150, a = deg * Math.PI / 180;
    const x2 = cx + L * Math.cos(-a), y2 = cy + L * Math.sin(-a);
    let b = `<line x1="${cx}" y1="${cy}" x2="${cx + L}" y2="${cy}" class="ln"/><line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="ln"/>`;
    const r = 36, ax = cx + r * Math.cos(-a), ay = cy + r * Math.sin(-a);
    b += `<path d="M${cx + r},${cy}A${r},${r} 0 ${deg > 180 ? 1 : 0},0 ${ax.toFixed(1)},${ay.toFixed(1)}" class="ln" style="stroke:var(--a);stroke-width:3"/>`;
    const m = a / 2; b += `<text x="${(cx + 62 * Math.cos(-m)).toFixed(1)}" y="${(cy + 62 * Math.sin(-m) + 6).toFixed(1)}" text-anchor="middle" class="lb">${labTxt}</text>`;
    if (extra) { const m2 = (a + Math.PI) / 2; b += `<line x1="${cx}" y1="${cy}" x2="${cx - 110}" y2="${cy}" class="ln"/><text x="${(cx + 58 * Math.cos(-m2)).toFixed(1)}" y="${(cy + 58 * Math.sin(-m2) + 6).toFixed(1)}" text-anchor="middle" class="lb">${extra}</text>`; }
    return svg(140, '각도 그림', b);
  }
  // 다각형: 꼭짓점 좌표와 각 글
  function poly(pts, labs) {
    let b = `<polygon points="${pts.map(p => p.join(',')).join(' ')}" class="bx"/>`;
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    pts.forEach((p, i) => { if (!labs[i]) return; const dx = cx - p[0], dy = cy - p[1], d = Math.hypot(dx, dy) || 1; b += `<text x="${(p[0] + dx / d * 30).toFixed(1)}" y="${(p[1] + dy / d * 30 + 6).toFixed(1)}" text-anchor="middle" class="lb" style="font-size:15px">${labs[i]}</text>`; });
    return svg(180, '도형 그림', b);
  }
  const TRI = [[40, 165], [300, 165], [130, 20]], QUAD = [[40, 160], [290, 165], [250, 25], [70, 40]];
  // 직사각형·평행사변형·삼각형·사다리꼴 (글: 가로, 세로)
  function shapeFig(kind, wT, hT) {
    let b = '';
    if (kind === 'rect') b = `<rect x="70" y="20" width="200" height="110" class="bx"/>`;
    if (kind === 'par') b = `<polygon points="70,130 230,130 280,20 120,20" class="bx"/><line x1="120" y1="20" x2="120" y2="130" class="ln" style="stroke-dasharray:5 4"/>`;
    if (kind === 'tri') b = `<polygon points="60,130 280,130 150,20" class="bx"/><line x1="150" y1="20" x2="150" y2="130" class="ln" style="stroke-dasharray:5 4"/>`;
    if (kind === 'trap') b = `<polygon points="50,130 290,130 220,20 110,20" class="bx"/><line x1="110" y1="20" x2="110" y2="130" class="ln" style="stroke-dasharray:5 4"/>`;
    b += `<text x="170" y="155" text-anchor="middle" class="lb">${wT}</text>`;
    if (hT) b += `<text x="${kind === 'rect' ? 290 : kind === 'tri' ? 160 : kind === 'trap' ? 120 : 130}" y="82" text-anchor="start" class="lb">${hT}</text>`;
    if (kind === 'trap') b += `<text x="165" y="12" text-anchor="middle" class="lb" style="font-size:15px">${arguments[3] || ''}</text>`;
    return svg(165, '도형 그림', b);
  }
  function circleFig(rT, shade) {
    return svg(170, '원 그림', `<circle cx="170" cy="82" r="72" class="${shade ? 'ca' : 'bx'}" style="stroke:var(--ink);stroke-width:2"/><line x1="170" y1="82" x2="242" y2="82" class="ln"/><circle cx="170" cy="82" r="3" style="fill:var(--ink)"/><text x="206" y="74" text-anchor="middle" class="lb">${rT}</text>`);
  }
  // 직육면체 (가로 a, 세로 b(깊이), 높이 c 글)
  function boxFig(aT, bT, cT, cube) {
    const x = 70, y = 60, w = cube ? 120 : 170, h = cube ? 120 / 1.25 : 80, dx = 55, dy = -40;
    return svg(cube ? 188 : 175, '직육면체 그림', `<polygon points="${x},${y} ${x + w},${y} ${x + w + dx},${y + dy} ${x + dx},${y + dy}" class="cb" style="stroke:#5b3a1e;stroke-width:1.4"/><polygon points="${x + w},${y} ${x + w + dx},${y + dy} ${x + w + dx},${y + dy + h} ${x + w},${y + h}" class="ce" style="stroke:#5b3a1e;stroke-width:1.4"/><rect x="${x}" y="${y}" width="${w}" height="${h}" class="ca"/>
      <text x="${x + w / 2}" y="${y + h + 22}" text-anchor="middle" class="lb">${aT}</text><text x="${x + w + dx / 2 + 14}" y="${y + h + dy / 2 + 16}" text-anchor="start" class="lb">${bT}</text><text x="${x - 8}" y="${y + h / 2 + 6}" text-anchor="end" class="lb">${cT}</text>`);
  }
  // 띠그래프 parts [{lab, p}] (합 100)
  function band(parts, totalT) {
    // 칸이 좁으면(44px 미만) 글자를 띠 위로 빼서 겹치지 않게 한다
    const Y = 30; let x = 20, b = '', top = 0;
    parts.forEach((q, i) => {
      const w = 300 * q.p / 100, mid = x + w / 2;
      b += `<rect x="${x.toFixed(1)}" y="${Y}" width="${w.toFixed(1)}" height="44" class="${['ca', 'cb', 'ce', 'cx'][i % 4]}"/>`;
      if (w >= 44) b += `<text x="${mid.toFixed(1)}" y="${Y + 20}" text-anchor="middle" class="num" style="font-size:13px">${q.lab}</text><text x="${mid.toFixed(1)}" y="${Y + 38}" text-anchor="middle" class="num" style="font-size:13px">${q.p}%</text>`;
      else { const tx = Math.min(Math.max(mid, 20 + 30), 320 - 30) + (top % 2 ? 0 : 0); b += `<line x1="${mid.toFixed(1)}" y1="${Y}" x2="${tx.toFixed(1)}" y2="${Y - 8}" class="ln" style="stroke-width:1.2"/><text x="${tx.toFixed(1)}" y="${Y - 12}" text-anchor="middle" class="num" style="font-size:13px">${q.lab} ${q.p}%</text>`; top++; }
      x += w;
    });
    if (totalT) b += `<text x="170" y="${Y + 66}" text-anchor="middle" class="lb" style="font-size:15px">${totalT}</text>`;
    return svg(totalT ? Y + 76 : Y + 50, '띠그래프', b);
  }
  function pie(parts) {
    let a0 = -Math.PI / 2, b = '';
    const cx = 120, cy = 80, R = 70;
    parts.forEach((q, i) => {
      const a1 = a0 + 2 * Math.PI * q.p / 100, large = q.p > 50 ? 1 : 0;
      b += `<path d="M${cx},${cy}L${(cx + R * Math.cos(a0)).toFixed(1)},${(cy + R * Math.sin(a0)).toFixed(1)}A${R},${R} 0 ${large},1 ${(cx + R * Math.cos(a1)).toFixed(1)},${(cy + R * Math.sin(a1)).toFixed(1)}Z" class="${['ca', 'cb', 'ce', 'cx'][i % 4]} slice"/>`;
      b += `<rect x="210" y="${20 + i * 30}" width="16" height="16" class="${['ca', 'cb', 'ce', 'cx'][i % 4]}"/><text x="232" y="${33 + i * 30}" class="num" style="font-size:14px">${q.lab} ${q.p}%</text>`;
      a0 = a1;
    });
    return svg(160, '원그래프', b);
  }
  // 두 색 구슬 한 줄 (a개 주황, b개 초록)
  function twoChips(a, b2, la, lb2) {
    const n = a + b2, S = Math.min(30, 300 / n); let b = '';
    for (let i = 0; i < n; i++) b += `<circle cx="${(20 + i * S + S / 2).toFixed(1)}" cy="24" r="${(S * 0.4).toFixed(1)}" class="${i < a ? 'ca' : 'cb'}"/>`;
    b += `<text x="20" y="66" class="lb" style="font-size:15px">${la} ${a}</text><text x="320" y="66" text-anchor="end" class="lb" style="font-size:15px">${lb2} ${b2}</text>`;
    return svg(76, '구슬 그림', b);
  }
  const divisors = n => { const r = []; for (let i = 1; i <= n; i++) if (n % i === 0) r.push(i); return r; };
  const pairsOf = n => divisors(n).filter(i => i * i <= n).map(i => [i, n / i]);
  const jo = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? a : b);

  /* ---------- 단원 ---------- */
  const UNITS = [
    { id: 'u1', no: 1, title: '분수의 뜻과 크기 비교', icon: '🍫', intro: '똑같이 나눈 조각 중 몇 조각인지 나타낸 수가 [[분수]]예요.' },
    { id: 'u2', no: 2, title: '약분과 기약분수', icon: '🍫', intro: '칠한 양은 그대로 두고, 조각을 크게 다시 묶어요. 이걸 [[약분]]이라고 해요.' },
    { id: 'u3', no: 3, title: '통분', icon: '🍕', intro: '두 분수의 조각 크기를 똑같이 맞춰요. 이걸 [[통분]]이라고 해요.' },
    { id: 'u4', no: 4, title: '분모가 다른 덧셈·뺄셈', icon: '🍕', intro: '조각 크기를 똑같이 맞추면 더하고 뺄 수 있어요.' },
    { id: 'u5', no: 5, title: '대분수와 가분수', icon: '🍞', intro: '통째 막대 몇 개와 남은 조각으로 나타내요.' },
    { id: 'u6', no: 6, title: '소수와 분수', icon: '🍫', intro: '막대를 10조각으로 부러뜨리면 한 조각이 0.1이에요.' },
    { id: 'u7', no: 7, part: 2, title: '약수와 배수', icon: '🔢', intro: '어떤 수를 나누어떨어지게 하는 수가 [[약수]], 어떤 수를 1배, 2배, 3배 한 수가 [[배수]]예요.' },
    { id: 'u8', no: 8, part: 2, title: '분수의 곱셈', icon: '✖️', intro: '분수에 수를 곱하면 그만큼 여러 번 더한 것과 같아요. 분수끼리 곱하면 「~의 ~만큼」이에요.' },
    { id: 'u9', no: 9, part: 2, title: '분수의 나눗셈', icon: '➗', intro: '똑같이 나누어 주거나, 안에 몇 번 들어가는지 알아보는 계산이에요.' },
    { id: 'u10', no: 10, part: 2, title: '소수의 곱셈·나눗셈', icon: '🔟', intro: '점이 없는 수처럼 계산하고, 마지막에 점의 자리를 맞춰요.' },
    { id: 'u11', no: 11, part: 2, title: '각도와 삼각형·사각형', icon: '📐', intro: '삼각형 세 각을 더하면 180°, 사각형 네 각을 더하면 360°예요.' },
    { id: 'u12', no: 12, part: 2, title: '넓이 (직사각형·삼각형·원)', icon: '⬛', intro: '넓이는 1cm짜리 작은 네모가 몇 개 들어가는지예요.' },
    { id: 'u13', no: 13, part: 2, title: '부피와 겉넓이', icon: '📦', intro: '부피는 쌓기나무가 몇 개 들어가는지, 겉넓이는 겉면 6개의 넓이를 모두 더한 거예요.' },
    { id: 'u14', no: 14, part: 2, title: '비와 비율', icon: '⚖️', intro: '두 양을 「몇 대 몇」으로 견주는 것이 [[비]], 기준량에 대한 크기가 [[비율]]이에요.' },
    { id: 'u15', no: 15, part: 2, title: '비례식과 비례배분', icon: '🍬', intro: '비율이 같은 두 비를 =로 이은 식이 비례식이에요. 전체를 비로 나누는 것이 비례배분이에요.' },
    { id: 'u16', no: 16, part: 2, title: '그래프 (띠·원그래프)', icon: '📊', intro: '전체를 100%로 놓고 띠나 원을 나눠서 그린 그래프예요.' }
  ];
  const LATER = [];

  /* ---------- 낱말 사전 ---------- */
  const GLOSS = {
    '분수': { easy: '똑같이 나눈 것 중 몇 개인지 나타낸 수예요.', ex: '막대 과자를 4조각으로 나눠서 3조각 먹으면 {3/4}', fig: () => bars([{ n: 4, f: 'aaa', lab: [3, 4] }]) },
    '분모': { easy: '분수의 아래 숫자. 전체를 몇 조각으로 나눴는지예요.', ex: '{3/4}에서 4 → 4조각으로 나눴어요', fig: () => bars([{ n: 4, f: '', lab: ['?', 4] }]) },
    '분자': { easy: '분수의 위 숫자. 그중 몇 조각인지예요.', ex: '{3/4}에서 3 → 3조각이에요', fig: () => bars([{ n: 4, f: 'aaa', lab: [3, '?'] }]) },
    '약분': { easy: '칠한 양은 그대로, 조각을 크게 다시 묶는 거예요. 위와 아래를 같은 수로 나눠요.', ex: '{6/8} → 2조각씩 묶으면 {3/4}', fig: () => bars([{ n: 8, f: 'aaaaaa', lab: [6, 8] }, { n: 4, f: 'aaa', lab: [3, 4] }]) },
    '기약분수': { easy: '더 이상 묶을 수 없는, 가장 간단한 분수예요.', ex: '{3/4}은 3과 4를 똑같이 나눌 수가 없어서 기약분수', fig: () => bars([{ n: 4, f: 'aaa', lab: [3, 4] }]) },
    '통분': { easy: '두 분수의 조각 크기를 똑같이 맞추는 거예요.', ex: '{1/2}과 {1/3} → 둘 다 6조각으로 자르면 {3/6}, {2/6}', fig: () => bars([{ n: 6, f: 'aaa', lab: [3, 6] }, { n: 6, f: 'bb', lab: [2, 6] }]) },
    '공통분모': { easy: '통분해서 똑같아진 아래 숫자예요.', ex: '{1/2}과 {1/3}의 공통분모 → 6', fig: () => multiples(2, 3, 6) },
    '배수': { easy: '어떤 수를 1번, 2번, 3번… 더한 수예요.', ex: '3의 배수 → 3, 6, 9, 12…', fig: () => multiples(3, 4, 12) },
    '대분수': { easy: '통째 막대 몇 개와 남은 조각을 같이 쓴 분수예요.', ex: '통째 1개 + {1/3} = {1 1/3}', fig: () => bars([{ n: 3, f: 'aaa', lab: '1' }, { n: 3, f: 'a', lab: [1, 3] }]) },
    '가분수': { easy: '위 숫자가 아래 숫자와 같거나 더 큰 분수예요. 조각을 모두 세어서 써요.', ex: '{4/3} → 3조각짜리 막대에서 4조각', fig: () => bars([{ n: 3, f: 'aaa' }, { n: 3, f: 'a' }]) },
    '진분수': { easy: '위 숫자가 아래 숫자보다 작은 분수예요. 1보다 작아요.', ex: '{2/3}', fig: () => bars([{ n: 3, f: 'aa', lab: [2, 3] }]) },
    '소수': { easy: '0.1, 0.25처럼 점(.)을 찍어서 1보다 작은 양을 나타낸 수예요.', ex: '막대를 10조각으로 부러뜨린 한 조각 = 0.1', fig: () => bars([{ n: 10, f: 'aaa', lab: '0.3' }]) },
    '약수': { easy: '어떤 수를 나누었을 때 나누어떨어지게 하는 수예요.', ex: '6의 약수 → 1, 2, 3, 6', fig: () => chipRows([{ lab: '6의 약수', nums: [1, 2, 3, 6] }]) },
    '최대공약수': { easy: '두 수의 약수 중에서 둘 다에 있는 가장 큰 수예요.', ex: '12와 18 → 6', fig: () => chipRows([{ lab: '12의 약수', nums: [1, 2, 3, 4, 6, 12], hit: [6] }, { lab: '18의 약수', nums: [1, 2, 3, 6, 9, 18], hit: [6] }]) },
    '이등변삼각형': { easy: '두 변의 길이가 같은 삼각형이에요. 아래 두 각의 크기도 같아요.', ex: '꼭대기 각 40° → 아래 두 각은 70°씩', fig: () => poly([[60, 165], [280, 165], [170, 20]], ['70°', '70°', '40°']) },
    '비': { easy: '두 수를 「몇 대 몇」으로 견주어 나타낸 거예요. 순서가 중요해요.', ex: '빨강 3개, 파랑 5개 → 3 : 5', fig: () => twoChips(3, 5, '빨강', '파랑') },
    '비율': { easy: '기준량에 대한 비교하는 양의 크기예요. 앞의 수 ÷ 뒤의 수.', ex: '3 : 5 → {3/5} = 0.6', fig: () => board(['3 : 5', '3 ÷ 5 = 0.6']) },
    '백분율': { easy: '기준량을 100으로 볼 때의 비율이에요. %(퍼센트)를 붙여요.', ex: '0.25 → 25%', fig: () => grid(25, '100칸 중 25칸 = 25%') },
    '최소공배수': { easy: '두 수의 배수 중에서 처음으로 같아지는 가장 작은 수예요.', ex: '2와 3 → 6', fig: () => multiples(2, 3, 6) }
  };

  /* ---------- 문제 생성 ---------- */
  // 문제: {u,t,lv,q,easy,inp:'int'|'frac'|'mixed'|'dec'|'choice', ans:{n,d}|{c}, rule, ansT, hint1, steps:[{fig,say}], mini}
  const GEN = {
    u1(R, lv) {
      const t = lv === 'easy' ? pick(R, ['meaning', 'same']) : lv === 'mid' ? pick(R, ['unit', 'same']) : 'diff';
      if (t === 'meaning') {
        const d = ri(R, 3, 8), n = ri(R, 1, d - 1);
        return { t, q: `막대 과자를 똑같이 ${d}조각으로 나눈 것 중 ${n}조각을 먹었어요. 먹은 양을 [[분수]]로 쓰면?`, easy: `막대 과자 ${d}조각 중에 ${n}조각 먹었어. 그걸 숫자 두 개(위·아래)로 써 보자는 뜻이에요.`,
          inp: 'frac', ans: { n, d }, rule: 'any', ansT: `{${n}/${d}}`, hint1: `아래([[분모]])에는 전체 조각 수, 위([[분자]])에는 먹은 조각 수를 써요.`,
          steps: [{ fig: bars([{ n: d }]), say: `막대 과자를 똑같이 ${d}조각으로 나눴어요.` }, { fig: bars([{ n: d, f: fill(d, n) }]), say: `그중 ${n}조각을 먹었어요.` }, { fig: bars([{ n: d, f: fill(d, n), lab: [n, d] }]), say: `아래는 전체 ${d}조각, 위는 먹은 ${n}조각. 그래서 {${n}/${d}}이에요 🎉` }] };
      }
      if (t === 'same') {
        const d = ri(R, 4, 10); let a = ri(R, 1, d - 1), b; do { b = ri(R, 1, d - 1); } while (b === a);
        const c = a > b ? 0 : 1;
        return { t, q: `{${a}/${d}}과 {${b}/${d}} 중 어느 쪽이 더 클까요?`, easy: `둘 다 ${d}조각으로 나눈 막대예요. 칠한 조각이 더 많은 쪽을 고르면 돼요.`,
          inp: 'choice', choices: [`{${a}/${d}}이 커요`, `{${b}/${d}}이 커요`, '똑같아요'], ans: { c }, ansT: `{${Math.max(a, b)}/${d}}이 커요`, hint1: `아래 숫자가 같으면 조각 크기가 같아요. 위 숫자(조각 수)만 비교해요.`,
          steps: [{ fig: bars([{ n: d, f: fill(d, a), lab: [a, d] }]), say: `{${a}/${d}}은 ${d}조각 중 ${a}조각이에요.` }, { fig: bars([{ n: d, f: fill(d, a), lab: [a, d] }, { n: d, f: fill(d, b, 'b'), lab: [b, d] }]), say: `{${b}/${d}}은 ${d}조각 중 ${b}조각. 조각 크기가 똑같죠?` }, { fig: bars([{ n: d, f: fill(d, a), lab: [a, d] }, { n: d, f: fill(d, b, 'b'), lab: [b, d] }]), say: `조각이 더 많은 {${Math.max(a, b)}/${d}}이 더 커요 🎉` }] };
      }
      if (t === 'unit') {
        let a = ri(R, 2, 8), b; do { b = ri(R, 2, 8); } while (b === a);
        const c = a < b ? 0 : 1;
        return { t, q: `{1/${a}}과 {1/${b}} 중 어느 쪽이 더 클까요?`, easy: `피자 한 판을 ${a}조각으로 자른 한 조각이랑, ${b}조각으로 자른 한 조각 중에 어느 쪽이 더 큰 조각일까?`,
          inp: 'choice', choices: [`{1/${a}}이 커요`, `{1/${b}}이 커요`, '똑같아요'], ans: { c }, ansT: `{1/${Math.min(a, b)}}이 커요`, hint1: `피자를 많이 자를수록 한 조각은 어떻게 될까요?`,
          steps: [{ fig: pizzas([{ d: a, k: 1, lab: `${a}조각 중 1` }]), say: `{1/${a}}은 피자를 ${a}조각으로 자른 한 조각이에요.` }, { fig: pizzas([{ d: a, k: 1, lab: `${a}조각 중 1` }, { d: b, k: 1, c: 'b', lab: `${b}조각 중 1` }]), say: `{1/${b}}은 ${b}조각으로 자른 한 조각이에요.` }, { fig: pizzas([{ d: a, k: 1, lab: `${a}조각 중 1` }, { d: b, k: 1, c: 'b', lab: `${b}조각 중 1` }]), say: `많이 자를수록 조각이 작아져요. 그래서 {1/${Math.min(a, b)}}이 더 커요 🎉` }] };
      }
      // diff: 분모가 다른 두 분수 비교
      const pairs = [[2, 3], [3, 4], [2, 5], [4, 6], [3, 5], [2, 4], [4, 5], [3, 6]];
      const [b, d] = pick(R, pairs); const L = lcm(b, d);
      let a = coprimeUnder(R, b), c2 = ri(R, 1, d - 1);
      const A = a * L / b, C = c2 * L / d; const ci = A > C ? 0 : A < C ? 1 : 2;
      return { t, q: `{${a}/${b}}과 {${c2}/${d}} 중 어느 쪽이 더 클까요?`, easy: `조각 크기가 다른 두 막대예요. 조각 크기를 똑같이 맞춘 다음 비교해 보자는 뜻이에요.`,
        inp: 'choice', choices: [`{${a}/${b}}이 커요`, `{${c2}/${d}}이 커요`, '똑같아요'], ans: { c: ci }, ansT: ci === 2 ? '똑같아요' : ci === 0 ? `{${a}/${b}}이 커요` : `{${c2}/${d}}이 커요`, hint1: `먼저 [[통분]]해서 두 분수의 조각 크기를 똑같이 맞춰요.`,
        steps: [{ fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }, { n: d, f: fill(d, c2, 'b'), lab: [c2, d] }]), say: `조각 크기가 달라서 바로 비교하기 어려워요.` }, { fig: bars([{ n: L, f: fill(L, A), lab: [A, L] }, { n: L, f: fill(L, C, 'b'), lab: [C, L] }]), say: `둘 다 ${L}조각으로 자르면 {${A}/${L}}과 {${C}/${L}}이 돼요.` }, { fig: bars([{ n: L, f: fill(L, A), lab: [A, L] }, { n: L, f: fill(L, C, 'b'), lab: [C, L] }]), say: ci === 2 ? `칠한 조각 수가 같아요. 둘은 똑같아요 🎉` : `${Math.max(A, C)}조각이 더 많으니 ${ci === 0 ? `{${a}/${b}}` : `{${c2}/${d}}`}이 더 커요 🎉` }] };
    },
    u2(R, lv) {
      const k = lv === 'easy' ? pick(R, [2, 2, 3]) : lv === 'mid' ? pick(R, [2, 3, 4]) : pick(R, [3, 4, 5, 6]);
      let y, x; do { y = ri(R, 2, lv === 'easy' ? 5 : lv === 'mid' ? 6 : 8); x = coprimeUnder(R, y); } while (k * y > 24);
      const a = x * k, b = y * k;
      return { t: 'reduce', v: { a, b, k, x, y }, q: `{${a}/${b}}을 [[약분]]해서 [[기약분수]]로 나타내면?`, easy: `${b}조각 중 ${a}조각을, 조각을 크게 묶어서 더 간단한 분수로 바꿔 보자는 뜻이에요.`,
        inp: 'frac', ans: { n: x, d: y }, rule: 'reduced', ansT: `{${x}/${y}}`, hint1: `${a}와 ${b}를 둘 다 나누어떨어지게 하는 수를 찾아요. ${a % 2 === 0 && b % 2 === 0 ? '둘 다 짝수니까 2로 먼저 나눠 볼까요?' : '3이나 5로 나눠 볼까요?'}`,
        steps: [{ fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }]), say: `막대 ${b}조각 중 ${a}조각을 칠했어요.` }, { fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }, { n: y, f: fill(y, x), lab: [x, y] }]), say: `${k}조각씩 한 묶음으로 묶으면, ${b}조각은 ${y}묶음, 칠한 ${a}조각은 ${x}묶음이 돼요.` }, { fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }, { n: y, f: fill(y, x), lab: [x, y] }]), say: `위와 아래를 모두 ${k}로 나눴어요. 칠한 길이는 똑같죠? {${a}/${b}} = {${x}/${y}}` }, { fig: bars([{ n: y, f: fill(y, x), lab: [x, y] }]), say: `${x}와 ${y}는 더 묶을 수 없어요. 그래서 {${x}/${y}}이 [[기약분수]]예요 🎉` }] };
    },
    u3(R, lv) {
      const sets = { easy: [[2, 4], [3, 6], [2, 6], [4, 8], [5, 10], [3, 9]], mid: [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]], hard: [[4, 6], [6, 8], [6, 9], [4, 10], [8, 12], [6, 10]] };
      const useFill = lv === 'easy' ? true : lv === 'mid' ? R() < 0.4 : R() < 0.3;
      const [b, d] = pick(R, sets[lv]); const L = lcm(b, d);
      if (useFill) {
        const a = coprimeUnder(R, b), m = L / b;
        return { t: 'fill', q: `{${a}/${b}}을 [[분모]]가 ${L}인 분수로 바꾸면 [[분자]]는 얼마일까요?`, easy: `${b}조각 중 ${a}조각을, ${L}조각짜리 막대로 바꾸면 몇 조각이 될지 묻는 거예요.`,
          inp: 'int', ans: { n: a * m, d: 1 }, rule: 'int', ansT: `${a * m}  ({${a}/${b}} = {${a * m}/${L}})`, hint1: `${b}에 몇을 곱하면 ${L}이 될까요? 위 숫자에도 똑같이 곱해요.`,
          steps: [{ fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }]), say: `${b}조각 중 ${a}조각이에요.` }, { fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }, { n: L, f: fill(L, a * m), lab: [a * m, L] }]), say: `한 조각을 ${m}조각으로 더 자르면, 전체는 ${b}×${m} = ${L}조각이 돼요.` }, { fig: bars([{ n: L, f: fill(L, a * m), lab: [a * m, L] }]), say: `칠한 조각도 ${a}×${m} = ${a * m}조각! 그래서 답은 ${a * m}이에요 🎉` }] };
      }
      const a = coprimeUnder(R, b), c = coprimeUnder(R, d);
      return { t: 'lcd', v: { a, b, c, d, L }, q: `{${a}/${b}}과 {${c}/${d}}을 [[통분]]할 때, 가장 작은 [[공통분모]]는 얼마일까요?`, easy: `${b}조각짜리 막대와 ${d}조각짜리 막대를, 둘 다 똑같은 조각 수로 자르려면 가장 적게 몇 조각으로 자르면 될까?`,
        inp: 'int', ans: { n: L, d: 1 }, rule: 'int', ansT: `${L}`, hint1: `${b}의 [[배수]]와 ${d}의 [[배수]]를 차례로 써 보고, 처음 같아지는 수를 찾아요.`,
        steps: [{ fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }, { n: d, f: fill(d, c, 'b'), lab: [c, d] }]), say: `조각 크기가 달라요. 똑같이 맞춰 볼게요.` }, { fig: multiples(b, d, L), say: `${b}의 배수와 ${d}의 배수를 써 보면, 처음 같아지는 수는 ${L}이에요.` }, { fig: bars([{ n: L, f: fill(L, a * L / b), lab: [a * L / b, L] }, { n: L, f: fill(L, c * L / d, 'b'), lab: [c * L / d, L] }]), say: `둘 다 ${L}조각으로 자르면 조각 크기가 같아져요. 가장 작은 공통분모는 ${L} 🎉` }] };
    },
    u4(R, lv) {
      let b, d, a, c, op = R() < (lv === 'easy' ? 0.3 : 0.4) ? '-' : '+';
      if (lv === 'easy') { b = d = ri(R, 4, 9); a = ri(R, 1, b - 1); c = ri(R, 1, b - 1); }
      else if (lv === 'mid') { b = pick(R, [2, 3, 4]); d = b * pick(R, [2, 3]); a = coprimeUnder(R, b); c = ri(R, 1, d - 1); }
      else { [b, d] = pick(R, [[2, 3], [3, 4], [2, 5], [4, 6], [3, 5], [6, 8]]); a = coprimeUnder(R, b); c = coprimeUnder(R, d); }
      const L = lcm(b, d), A = a * L / b, C = c * L / d;
      if (op === '-' && A <= C) { if (A === C) op = '+'; else { [a, b, c, d] = [c, d, a, b]; } }
      const A2 = a * L / b, C2 = c * L / d; const N = op === '+' ? A2 + C2 : A2 - C2;
      const g = gcd(N, L), rn = N / g, rd = L / g;
      const ansT = rn >= rd && rd > 1 ? `{${rn}/${rd}} = {${Math.floor(rn / rd)} ${rn % rd}/${rd}}` : rd === 1 ? `${rn}` : `{${rn}/${rd}}`;
      const sym = op === '+' ? '+' : '−';
      const sameD = b === d;
      const steps = [];
      steps.push({ fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }, { n: d, f: fill(d, c, 'b'), lab: [c, d] }]), say: sameD ? `두 분수의 조각 크기가 같아요.` : `조각 크기가 달라서 바로 ${op === '+' ? '더할' : '뺄'} 수 없어요.` });
      if (!sameD) steps.push({ fig: bars([{ n: L, f: fill(L, A2), lab: [A2, L] }, { n: L, f: fill(L, C2, 'b'), lab: [C2, L] }]), say: `둘 다 ${L}조각으로 잘라요([[통분]]). {${a}/${b}} = {${A2}/${L}}, {${c}/${d}} = {${C2}/${L}}` });
      if (op === '+') {
        const rows = N <= L ? [{ n: L, f: 'a'.repeat(A2) + 'b'.repeat(C2), lab: [N, L] }] : [{ n: L, f: ('a'.repeat(A2) + 'b'.repeat(C2)).slice(0, L) }, { n: L, f: ('a'.repeat(A2) + 'b'.repeat(C2)).slice(L) }];
        steps.push({ fig: bars(rows), say: `같은 크기 조각끼리 모으면 ${A2} + ${C2} = ${N}조각. {${N}/${L}}이에요.${N > L ? ' 막대 하나를 넘었어요!' : ''}` });
      } else {
        steps.push({ fig: bars([{ n: L, f: 'a'.repeat(N) + 'x'.repeat(C2), lab: [N, L] }]), say: `${A2}조각에서 ${C2}조각을 먹으면(✂️) ${A2} − ${C2} = ${N}조각이 남아요. {${N}/${L}}` });
      }
      if (rd === 1) steps.push({ fig: bars(Array.from({ length: rn }, () => ({ n: L, f: 'a'.repeat(L) })).slice(0, 3)), say: `{${N}/${L}}은 막대 ${rn}개 전체! 답은 ${rn} 🎉` });
      else if (g > 1 || (rn >= rd && rd > 1)) steps.push({ fig: bars([{ n: rd, f: fill(rd, Math.min(rn, rd)), lab: rn > rd ? '' : [rn, rd] }].concat(rn > rd ? [{ n: rd, f: fill(rd, rn - rd) }] : [])), say: `${g > 1 ? `[[약분]]하면 {${rn}/${rd}}. ` : ''}${rn >= rd && rd > 1 ? `통째 막대 ${Math.floor(rn / rd)}개와 {${rn % rd}/${rd}} → {${Math.floor(rn / rd)} ${rn % rd}/${rd}}` : ''} 🎉` });
      else steps[steps.length - 1].say += ' 🎉';
      return { t: op === '+' ? 'add' : 'sub', v: { F1: `{${a}/${b}}`, F2: `{${c}/${d}}`, le1: N <= L }, q: `{${a}/${b}} ${sym} {${c}/${d}} = ?`, easy: op === '+' ? `막대 과자 {${a}/${b}}만큼이랑 {${c}/${d}}만큼을 합치면 얼마가 될까?` : `막대 과자 {${a}/${b}}만큼 있는데 {${c}/${d}}만큼 먹으면 얼마가 남을까?`,
        inp: 'mixed', ans: { n: N, d: L }, rule: 'any', ansT, hint1: sameD ? `조각 크기가 같으니 위 숫자끼리만 ${op === '+' ? '더해요' : '빼요'}. 아래 숫자는 그대로!` : `먼저 [[통분]]해서 조각 크기를 똑같이 맞춰요. 공통분모는 ${L}이에요.`, steps };
    },
    u5(R, lv) {
      const toImp = lv === 'easy' ? R() < 0.6 : R() < 0.5;
      const w = lv === 'hard' ? ri(R, 2, 3) : ri(R, 1, 2), d = ri(R, 2, lv === 'easy' ? 5 : 8), n = ri(R, 1, d - 1), N = w * d + n;
      const rows = []; for (let i = 0; i < w; i++) rows.push({ n: d, f: 'a'.repeat(d), lab: i === 0 ? `${w}개` : '' }); rows.push({ n: d, f: fill(d, n, 'b'), lab: [n, d] });
      if (toImp) return { t: 'toImp', v: { M: `{${w} ${n}/${d}}` }, q: `[[대분수]] {${w} ${n}/${d}}을 [[가분수]]로 나타내면?`, easy: `통째 막대 ${w}개와 {${n}/${d}}만큼이 있어요. 전부 ${d}조각짜리로 자르면 모두 몇 조각인지 세어 보자는 뜻이에요.`,
        inp: 'frac', ans: { n: N, d }, rule: 'improper', ansT: gcd(N, d) > 1 ? `{${N}/${d}} = {${N / gcd(N, d)}/${d / gcd(N, d)}}` : `{${N}/${d}}`, hint1: `통째 막대 1개는 ${d}조각이에요. 통째 ${w}개는 몇 조각일까요?`,
        steps: [{ fig: bars(rows), say: `{${w} ${n}/${d}}은 통째 막대 ${w}개와 ${d}조각 중 ${n}조각이에요.` }, { fig: bars(rows.map(r => ({ ...r, lab: '' }))), say: `통째 막대 하나는 ${d}조각. ${w}개면 ${w}×${d} = ${w * d}조각이에요.` }, { fig: bars(rows.map(r => ({ ...r, lab: '' }))), say: `남은 ${n}조각까지 더하면 ${w * d} + ${n} = ${N}조각. 그래서 {${N}/${d}} 🎉` }] };
      return { t: 'toMix', v: { I: `{${N}/${d}}` }, q: `[[가분수]] {${N}/${d}}을 [[대분수]]로 나타내면?`, easy: `${d}조각짜리 막대 조각이 ${N}개 있어요. ${d}조각씩 모아서 통째 막대가 몇 개 되고 몇 조각이 남는지 보자는 뜻이에요.`,
        inp: 'mixed', ans: { n: N, d }, rule: 'mixed', ansT: gcd(n, d) > 1 ? `{${w} ${n}/${d}} = {${w} ${n / gcd(n, d)}/${d / gcd(n, d)}}` : `{${w} ${n}/${d}}`, hint1: `${N}조각을 ${d}조각씩 묶어 봐요. ${N} ÷ ${d}의 몫이 통째 막대 수예요.`,
        steps: [{ fig: bars(rows.map(r => ({ ...r, lab: '' }))), say: `${d}조각짜리 조각이 모두 ${N}개 있어요.` }, { fig: bars(rows), say: `${d}조각씩 묶으면 통째 막대 ${w}개, 남는 조각은 ${n}개예요.` }, { fig: bars(rows), say: `통째 ${w}개와 {${n}/${d}} → {${w} ${n}/${d}} 🎉` }] };
    },
    u6(R, lv) {
      if (lv === 'easy') {
        const x = ri(R, 1, 9);
        if (R() < 0.5) return { t: 'd2f', v: { S: `0.${x}` }, q: `소수 0.${x}을 [[분수]]로 나타내면?`, easy: `막대 과자를 10조각으로 부러뜨린 것 중 ${x}조각이 0.${x}이에요. 분수로 써 보자는 뜻이에요.`, inp: 'frac', ans: { n: x, d: 10 }, rule: 'any', ansT: `{${x}/10}`, hint1: `0.1은 10조각 중 1조각이에요. 0.${x}은 10조각 중 몇 조각일까요?`,
          steps: [{ fig: bars([{ n: 10, f: 'a', lab: '0.1' }]), say: `막대를 10조각으로 부러뜨리면 한 조각이 0.1이에요.` }, { fig: bars([{ n: 10, f: fill(10, x), lab: `0.${x}` }]), say: `0.${x}은 그런 조각 ${x}개예요.` }, { fig: bars([{ n: 10, f: fill(10, x), lab: [x, 10] }]), say: `10조각 중 ${x}조각 → {${x}/10} 🎉` }] };
        return { t: 'f2d', v: { F: `{${x}/10}` }, q: `{${x}/10}을 [[소수]]로 나타내면?`, easy: `10조각 중 ${x}조각을 점(.)이 있는 수로 써 보자는 뜻이에요.`, inp: 'dec', ans: { n: x, d: 10 }, rule: 'dec', ansT: `0.${x}`, hint1: `10조각 중 1조각이 0.1이에요.`,
          steps: [{ fig: bars([{ n: 10, f: fill(10, x), lab: [x, 10] }]), say: `10조각 중 ${x}조각이에요.` }, { fig: bars([{ n: 10, f: fill(10, x), lab: `0.${x}` }]), say: `한 조각이 0.1이니까 ${x}조각은 0.${x} 🎉` }] };
      }
      if (lv === 'mid') {
        const d = pick(R, [2, 5]), n = coprimeUnder(R, d), m = 10 / d, x = n * m;
        return { t: 'f2d', v: { F: `{${n}/${d}}` }, q: `{${n}/${d}}을 [[소수]]로 나타내면?`, easy: `${d}조각 중 ${n}조각을, 10조각짜리 막대로 바꾸면 소수로 쓸 수 있어요.`, inp: 'dec', ans: { n: x, d: 10 }, rule: 'dec', ansT: `0.${x}`, hint1: `아래 숫자 ${d}를 10으로 만들려면 몇을 곱해야 할까요?`,
          steps: [{ fig: bars([{ n: d, f: fill(d, n), lab: [n, d] }]), say: `${d}조각 중 ${n}조각이에요.` }, { fig: bars([{ n: d, f: fill(d, n), lab: [n, d] }, { n: 10, f: fill(10, x), lab: [x, 10] }]), say: `한 조각을 ${m}조각으로 자르면 10조각 중 ${x}조각 → {${x}/10}` }, { fig: bars([{ n: 10, f: fill(10, x), lab: `0.${x}` }]), say: `10조각 중 ${x}조각은 0.${x} 🎉` }] };
      }
      const opt = pick(R, [[1, 4], [3, 4], [1, 20], [3, 20], [1, 25], [2, 25], [7, 20], [9, 25]]);
      const [n, d] = opt, k = n * 100 / d, s = (k / 100).toFixed(2);
      if (R() < 0.5) return { t: 'd2f', v: { S: s }, q: `소수 ${s}을 [[분수]]로 나타내면?`, easy: `초콜릿 판 100칸 중 ${k}칸이 ${s}이에요. 분수로 써 보자는 뜻이에요.`, inp: 'frac', ans: { n: k, d: 100 }, rule: 'any', ansT: `{${k}/100} = {${n}/${d}}`, hint1: `0.01은 100칸 중 1칸이에요. ${s}은 100칸 중 몇 칸일까요?`,
        steps: [{ fig: grid(k, `100칸 중 ${k}칸`), say: `초콜릿 판 100칸 중 1칸이 0.01이에요. ${s}은 ${k}칸이에요.` }, { fig: grid(k, `${k}칸 = 100분의 ${k}`), say: `100칸 중 ${k}칸 → {${k}/100}. [[약분]]하면 {${n}/${d}} 🎉` }] };
      return { t: 'f2d', v: { F: `{${n}/${d}}` }, q: `{${n}/${d}}을 [[소수]]로 나타내면?`, easy: `아래 숫자를 100으로 바꾸면 초콜릿 판 100칸 중 몇 칸인지 알 수 있어요.`, inp: 'dec', ans: { n: k, d: 100 }, rule: 'dec', ansT: s, hint1: `아래 숫자 ${d}에 몇을 곱하면 100이 될까요? 위에도 똑같이 곱해요.`,
        steps: [{ fig: grid(0, '100칸짜리 초콜릿 판'), say: `{${n}/${d}}의 아래 숫자를 100으로 만들어 볼게요. ${d}×${100 / d} = 100` }, { fig: grid(k, `100칸 중 ${k}칸`), say: `위에도 ${100 / d}를 곱하면 {${k}/100}. 초콜릿 판 100칸 중 ${k}칸이에요.` }, { fig: grid(k, s), say: `100칸 중 ${k}칸은 ${s} 🎉` }] };
    },
    u7(R, lv) { // 약수와 배수
      if (lv === 'easy') {
        if (R() < 0.5) {
          const n = pick(R, [12, 16, 18, 20, 24, 30, 36]), ds = divisors(n);
          let x; do { x = ri(R, 2, n - 1); } while (ds.includes(x));
          const opts = ds.filter(v => v > 1 && v < n).sort(() => R() - 0.5), shown = opts.slice(0, 2);
          const ch = [...shown, x].sort((a, b) => a - b), c = ch.indexOf(x);
          return { t: 'notDiv', q: `다음 중 ${n}의 [[약수]]가 아닌 것은?`, easy: `${n}을 나누었을 때 딱 나누어떨어지지 않는 수를 찾는 거예요.`,
            inp: 'choice', choices: ch.map(String), ans: { c }, ansT: `${x}`, hint1: `하나씩 ${n} ÷ (그 수)를 해 봐요. 나머지가 생기면 약수가 아니에요.`,
            steps: [{ fig: chipRows([{ lab: `${n}의 약수`, nums: ds }]), say: `${n}의 약수는 ${ds.join(', ')}이에요.` }, { fig: chipRows([{ lab: `${n}의 약수`, nums: ds, hit: shown }]), say: `${n} ÷ ${x}는 나누어떨어지지 않아요. 그래서 ${x}는 약수가 아니에요 🎉` }] };
        }
        const k = ri(R, 3, 9), lim = ri(R, 25, 60), top = Math.floor((lim - 1) / k) * k;
        const ms = []; for (let v = k; v <= top + k; v += k) ms.push(v);
        return { t: 'mul', q: `${k}의 [[배수]] 중에서 ${lim}보다 작은 가장 큰 수는?`, easy: `${k}, ${k * 2}, ${k * 3}…처럼 ${k}씩 커지는 수 중에서 ${lim}을 넘지 않는 가장 큰 수를 찾아요.`,
          inp: 'int', ans: { n: top, d: 1 }, rule: 'int', ansT: `${top}`, hint1: `${k}씩 계속 더해 보세요. ${lim}을 넘기 바로 전 수가 답이에요.`,
          steps: [{ fig: chipRows([{ lab: `${k}의 배수`, nums: ms.slice(-7) }]), say: `${k}의 배수는 ${k}씩 커져요.` }, { fig: chipRows([{ lab: `${k}의 배수`, nums: ms.slice(-7), hit: [top] }]), say: `${top} 다음은 ${top + k}인데 ${lim}보다 커요. 그래서 답은 ${top} 🎉` }] };
      }
      if (lv === 'mid') {
        const g = pick(R, [2, 3, 4, 5, 6]); let x, y; do { x = ri(R, 2, 6); y = ri(R, 2, 7); } while (x === y || gcd(x, y) !== 1);
        const a = g * x, b = g * y, da = divisors(a), db = divisors(b), common = da.filter(v => db.includes(v));
        return { t: 'gcd', v: { a, b, g }, q: `${a}과 ${b}의 [[최대공약수]]는?`, easy: `${a}도 나누고 ${b}도 나누는 수 중에서 가장 큰 수를 찾는 거예요.`,
          inp: 'int', ans: { n: g, d: 1 }, rule: 'int', ansT: `${g}`, hint1: `${a}의 약수와 ${b}의 약수를 모두 써 보고, 둘 다에 있는 수 중 가장 큰 수를 골라요.`,
          steps: [{ fig: chipRows([{ lab: `${a}의 약수`, nums: da }, { lab: `${b}의 약수`, nums: db }]), say: `${a}의 약수와 ${b}의 약수를 써 봤어요.` }, { fig: chipRows([{ lab: `${a}의 약수`, nums: da, hit: common }, { lab: `${b}의 약수`, nums: db, hit: common }]), say: `둘 다에 있는 수(공약수)는 ${common.join(', ')}. 그중 가장 큰 ${g}가 최대공약수예요 🎉` }] };
      }
      const [a, b] = pick(R, [[4, 6], [6, 8], [6, 9], [8, 12], [10, 15], [4, 10], [6, 10], [9, 12], [12, 18]]), L = lcm(a, b);
      const ma = Array.from({ length: Math.min(6, L / a + 1) }, (_, i) => a * (i + 1)), mb = Array.from({ length: Math.min(6, L / b + 1) }, (_, i) => b * (i + 1));
      if (R() < 0.5) return { t: 'bus', q: `버스 두 대가 오전 8시에 같이 출발했어요. 한 대는 ${a}분마다, 다른 한 대는 ${b}분마다 출발해요. 다음에 두 버스가 같이 출발하는 것은 몇 분 뒤일까요?`, easy: `${a}분, ${a * 2}분…과 ${b}분, ${b * 2}분… 중에서 처음 같아지는 때를 찾는 거예요.`,
        inp: 'int', ans: { n: L, d: 1 }, rule: 'int', ansT: `${L}분 뒤`, hint1: `${a}의 배수와 ${b}의 배수를 차례로 써 보고 처음 같아지는 수([[최소공배수]])를 찾아요.`,
        steps: [{ fig: chipRows([{ lab: `${a}분마다`, nums: ma }, { lab: `${b}분마다`, nums: mb }]), say: `두 버스가 출발하는 시각을 분으로 써 봤어요.` }, { fig: chipRows([{ lab: `${a}분마다`, nums: ma, hit: [L] }, { lab: `${b}분마다`, nums: mb, hit: [L] }]), say: `처음 같아지는 수는 ${L}. 그래서 ${L}분 뒤에 같이 출발해요 🎉` }] };
      return { t: 'lcm', q: `${a}과 ${b}의 [[최소공배수]]는?`, easy: `${a}의 배수와 ${b}의 배수 중에서 처음으로 같아지는 가장 작은 수를 찾는 거예요.`,
        inp: 'int', ans: { n: L, d: 1 }, rule: 'int', ansT: `${L}`, hint1: `${a}의 배수와 ${b}의 배수를 차례로 써 봐요.`,
        steps: [{ fig: chipRows([{ lab: `${a}의 배수`, nums: ma }, { lab: `${b}의 배수`, nums: mb }]), say: `${a}의 배수와 ${b}의 배수를 써 봤어요.` }, { fig: chipRows([{ lab: `${a}의 배수`, nums: ma, hit: [L] }, { lab: `${b}의 배수`, nums: mb, hit: [L] }]), say: `처음 같아지는 수는 ${L}. 최소공배수는 ${L}이에요 🎉` }] };
    },
    u8(R, lv) { // 분수의 곱셈
      if (lv === 'easy') {
        const b = ri(R, 3, 8), a = coprimeUnder(R, b), k = ri(R, 2, 4), N = a * k, g = gcd(N, b), rn = N / g, rd = b / g;
        const ansT = rd === 1 ? `${rn}` : rn > rd ? `{${N}/${b}} = {${Math.floor(rn / rd)} ${rn % rd}/${rd}}` : `{${rn}/${rd}}`;
        return { t: 'fxk', q: `{${a}/${b}} × ${k} = ?`, easy: `{${a}/${b}}만큼을 ${k}번 더하면 얼마인지 묻는 거예요.`,
          inp: 'mixed', ans: { n: N, d: b }, rule: 'any', ansT, hint1: `분모는 그대로 두고 분자에만 ${k}를 곱해요.`,
          steps: [{ fig: bars(Array.from({ length: Math.min(k, 3) }, () => ({ n: b, f: fill(b, a), lab: [a, b] }))), say: `{${a}/${b}}이 ${k}개 있어요.` }, { fig: board([`{${a}/${b}} × ${k}`.replace(/\{(\d+)\/(\d+)\}/, '$1/$2'), `= ${a}×${k} / ${b}`, `= ${N}/${b}`]), say: `조각 크기(분모)는 그대로, 조각 수만 ${a} × ${k} = ${N}개. {${N}/${b}}${rd === 1 ? ` = ${rn}` : g > 1 ? ` = {${rn}/${rd}}` : ''}${rn > rd && rd > 1 ? `, 대분수로 {${Math.floor(rn / rd)} ${rn % rd}/${rd}}` : ''} 🎉` }] };
      }
      if (lv === 'mid') {
        const b = pick(R, [2, 3, 4, 5]), a = coprimeUnder(R, b), k = b * ri(R, 2, 4), ans = k / b * a;
        return { t: 'kxf', q: `${k}의 {${a}/${b}}은 얼마일까요? (${k} × {${a}/${b}})`, easy: `${k}개를 똑같이 ${b}묶음으로 나눈 것 중 ${a}묶음이 몇 개인지 묻는 거예요.`,
          inp: 'int', ans: { n: ans, d: 1 }, rule: 'int', ansT: `${ans}`, hint1: `먼저 ${k}를 ${b}묶음으로 나누면 한 묶음에 몇 개일까요?`,
          steps: [{ fig: dots(b, k / b), say: `${k}개를 ${b}줄로 똑같이 나누면 한 줄에 ${k / b}개예요.` }, { fig: dots(b, k / b, '', a * k / b), say: `그중 ${a}줄이면 ${k / b} × ${a} = ${ans}개. 답은 ${ans} 🎉` }] };
      }
      const b = ri(R, 2, 5), d = ri(R, 2, 5), a = coprimeUnder(R, b), c = coprimeUnder(R, d), N = a * c, D = b * d, g = gcd(N, D);
      return { t: 'fxf', q: `{${a}/${b}} × {${c}/${d}} = ?`, easy: `{${a}/${b}}의 {${c}/${d}}만큼은 얼마인지 묻는 거예요.`,
        inp: 'frac', ans: { n: N, d: D }, rule: 'any', ansT: g > 1 ? `{${N}/${D}} = {${N / g}/${D / g}}` : `{${N}/${D}}`, hint1: `분자는 분자끼리, 분모는 분모끼리 곱해요.`,
        steps: [{ fig: areaModel(a, b, d, d), say: `네모를 세로로 ${b}칸 나눠 ${a}칸을 칠하면 {${a}/${b}}이에요.` }, { fig: areaModel(a, b, c, d), say: `이번엔 가로로 ${d}칸 나눠 그중 ${c}칸만 남겨요. 겹친 칸이 답이에요.` }, { fig: areaModel(a, b, c, d), say: `전체 ${D}칸 중 겹친 칸은 ${N}칸. {${N}/${D}}${g > 1 ? ` = {${N / g}/${D / g}}` : ''} 🎉` }] };
    },
    u9(R, lv) { // 분수의 나눗셈
      if (lv === 'easy') {
        const k = ri(R, 2, 6), a = ri(R, 1, k - 1) || 1;
        return { t: 'nDivN', q: `막대 과자 ${a}개를 ${k}명이 똑같이 나누어 먹으면 한 명이 먹는 양은? (${a} ÷ ${k})`, easy: `${a}개를 ${k}명에게 똑같이 나눠 주면 한 명은 막대 몇 분의 몇만큼 먹는지 묻는 거예요.`,
          inp: 'frac', ans: { n: a, d: k }, rule: 'any', ansT: `{${a}/${k}}`, hint1: `막대 하나를 ${k}조각으로 자르면 한 명이 한 막대에서 {1/${k}}씩 가져가요.`,
          steps: [{ fig: bars(Array.from({ length: Math.min(a, 3) }, () => ({ n: k }))), say: `막대 ${a}개를 각각 ${k}조각으로 잘라요.` }, { fig: bars(Array.from({ length: Math.min(a, 3) }, () => ({ n: k, f: 'a' }))), say: `한 명은 막대마다 한 조각씩, 모두 ${a}조각. {1/${k}}이 ${a}개 → {${a}/${k}} 🎉` }] };
      }
      if (lv === 'mid') {
        const b = ri(R, 3, 9), k = ri(R, 2, 4); const even = R() < 0.5; const a = even ? k * ri(R, 1, Math.max(1, Math.floor((b - 1) / k))) : coprimeUnder(R, b);
        const N = even && a % k === 0 ? a / k : a, D = even && a % k === 0 ? b : b * k;
        return { t: 'fDivN', q: `{${a}/${b}} ÷ ${k} = ?`, easy: `{${a}/${b}}만큼을 ${k}명이 똑같이 나누면 한 명은 얼마인지 묻는 거예요.`,
          inp: 'frac', ans: { n: N, d: D }, rule: 'any', ansT: `{${N}/${D}}`, hint1: even && a % k === 0 ? `분자 ${a}를 ${k}로 나누어떨어지니 분자만 나눠요.` : `÷ ${k}는 × {1/${k}}과 같아요. 분모에 ${k}를 곱해요.`,
          steps: [{ fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }]), say: `{${a}/${b}}이에요.` }, even && a % k === 0
            ? { fig: bars([{ n: b, f: fill(b, a / k), lab: [a / k, b] }]), say: `${a}조각을 ${k}명이 나누면 한 명에 ${a / k}조각. {${N}/${D}} 🎉` }
            : { fig: board([`${a}/${b} ÷ ${k}`, `= ${a}/${b} × 1/${k}`, `= ${a}/${b * k}`]), say: `한 조각을 다시 ${k}조각으로 자른다고 생각해요. {${a}/${b}} × {1/${k}} = {${N}/${D}} 🎉` }] };
      }
      const same = R() < 0.5;
      if (same) {
        const d = ri(R, 5, 12); let c = ri(R, 1, 4), a; do { a = c * ri(R, 2, 4); } while (a >= d * 2 || a === c);
        const q = a / c;
        return { t: 'fDivF', q: `{${a}/${d}} ÷ {${c}/${d}} = ?`, easy: `{${a}/${d}} 안에 {${c}/${d}}이 몇 번 들어가는지 묻는 거예요.`,
          inp: 'mixed', ans: { n: a, d: c }, rule: 'any', ansT: `${q}`, hint1: `분모가 같으면 분자끼리 나누면 돼요. ${a} ÷ ${c}`,
          steps: [{ fig: bars([{ n: d, f: fill(d, Math.min(a, d)), lab: a <= d ? [a, d] : '' }].concat(a > d ? [{ n: d, f: fill(d, a - d) }] : [])), say: `{${a}/${d}}은 {1/${d}}짜리 조각 ${a}개예요.` }, { fig: board([`${a}/${d} ÷ ${c}/${d}`, `= ${a} ÷ ${c}`, `= ${q}`]), say: `${c}조각씩 묶으면 ${q}묶음. 답은 ${q} 🎉` }] };
      }
      const b = pick(R, [2, 3, 4, 5]), d = pick(R, [2, 3, 4, 6].filter(x => x !== b)), a = coprimeUnder(R, b), c = coprimeUnder(R, d);
      const N = a * d, D = b * c, g = gcd(N, D), rn = N / g, rd = D / g;
      const ansT = rd === 1 ? `${rn}` : rn > rd ? `{${rn}/${rd}} = {${Math.floor(rn / rd)} ${rn % rd}/${rd}}` : `{${rn}/${rd}}`;
      return { t: 'fDivF2', v: { a, b, c, d }, q: `{${a}/${b}} ÷ {${c}/${d}} = ?`, easy: `{${a}/${b}} 안에 {${c}/${d}}이 몇 번 들어가는지 묻는 거예요.`,
        inp: 'mixed', ans: { n: N, d: D }, rule: 'any', ansT, hint1: `나누는 분수를 뒤집어서 곱해요. {${a}/${b}} × {${d}/${c}}`,
        steps: [{ fig: board([`${a}/${b} ÷ ${c}/${d}`, `= ${a}/${b} × ${d}/${c}`, `= ${N}/${D}`]), say: `÷ {${c}/${d}}은 × {${d}/${c}}과 같아요. 뒤집어서 곱하면 {${N}/${D}}이에요.` }, { fig: board([`${N}/${D}`, rd === 1 ? `= ${rn}` : g > 1 ? `= ${rn}/${rd}` : '', rn > rd && rd > 1 ? `= ${Math.floor(rn / rd)}와 ${rn % rd}/${rd}` : ''].filter(Boolean)), say: `${g > 1 ? `[[약분]]하면 ` : ''}답은 ${ansT} 🎉` }] };
    },
    u10(R, lv) { // 소수의 곱셈·나눗셈
      if (lv === 'easy') {
        const x = ri(R, 1, 9), k = ri(R, 2, 9), ans = x * k / 10;
        return { t: 'dxk', q: `0.${x} × ${k} = ?`, easy: `0.${x}을 ${k}번 더하면 얼마인지 묻는 거예요.`,
          inp: 'dec', ans: { n: x * k, d: 10 }, rule: 'dec', ansT: F(ans), hint1: `0.${x}은 0.1이 ${x}개예요. 0.1이 모두 몇 개가 될까요?`,
          steps: [{ fig: bars([{ n: 10, f: fill(10, x), lab: `0.${x}` }]), say: `0.${x}은 0.1짜리 조각 ${x}개예요.` }, { fig: board([`0.${x} × ${k}`, `→ 0.1이 ${x}×${k} = ${x * k}개`, `= ${F(ans)}`]), say: `${k}번이면 0.1이 ${x * k}개. 그래서 ${F(ans)} 🎉` }] };
      }
      if (lv === 'mid') {
        const a = ri(R, 11, 49), b = ri(R, 2, 9), A = a / 10, B = b / 10, P = a * b;
        return { t: 'dxd', q: `${F(A)} × ${F(B)} = ?`, easy: `소수끼리 곱하는 문제예요. 먼저 점이 없는 수처럼 곱하고, 점 자리를 맞춰요.`,
          inp: 'dec', ans: { n: P, d: 100 }, rule: 'dec', ansT: F(P / 100), hint1: `${a} × ${b}를 먼저 계산하고, 소수점 아래 자리 수를 더한 만큼(1 + 1 = 2자리) 점을 찍어요.`,
          steps: [{ fig: board([`${a} × ${b} = ${P}`]), say: `점을 빼고 ${a} × ${b} = ${P}를 먼저 계산해요.` }, { fig: board([`${F(A)} × ${F(B)}`, `소수점 아래 1자리 + 1자리 = 2자리`, `= ${F(P / 100)}`]), say: `소수점 아래가 모두 2자리라서 ${P}에서 점을 두 칸 옮겨요. ${F(P / 100)} 🎉` }] };
      }
      if (R() < 0.5) {
        const k = ri(R, 2, 6), q = ri(R, 11, 39), A = q * k / 10;
        return { t: 'dDivk', q: `${F(A)} ÷ ${k} = ?`, easy: `${F(A)}을 ${k}로 똑같이 나누면 얼마인지 묻는 거예요.`,
          inp: 'dec', ans: { n: q, d: 10 }, rule: 'dec', ansT: F(q / 10), hint1: `${F(A)}은 0.1이 ${q * k}개예요. ${q * k} ÷ ${k}를 해 봐요.`,
          steps: [{ fig: board([`${F(A)} = 0.1 × ${q * k}`]), say: `${F(A)}은 0.1이 ${q * k}개예요.` }, { fig: board([`${q * k} ÷ ${k} = ${q}`, `→ 0.1이 ${q}개 = ${F(q / 10)}`]), say: `${q * k} ÷ ${k} = ${q}. 0.1이 ${q}개니까 ${F(q / 10)} 🎉` }] };
      }
      const b = ri(R, 2, 9), q = ri(R, 2, 9), a = b * q;
      return { t: 'dDivd', q: `${F(a / 10)} ÷ ${F(b / 10)} = ?`, easy: `${F(a / 10)} 안에 ${F(b / 10)}이 몇 번 들어가는지 묻는 거예요.`,
        inp: 'int', ans: { n: q, d: 1 }, rule: 'int', ansT: `${q}`, hint1: `두 수에 똑같이 10을 곱하면 ${a} ÷ ${b}와 같아요.`,
        steps: [{ fig: board([`${F(a / 10)} ÷ ${F(b / 10)}`, `= ${a} ÷ ${b}  (둘 다 ×10)`]), say: `나누는 수와 나뉘는 수에 똑같이 10을 곱해도 몫은 같아요.` }, { fig: board([`${a} ÷ ${b} = ${q}`]), say: `${a} ÷ ${b} = ${q}. 답은 ${q} 🎉` }] };
    },
    u11(R, lv) { // 각도와 삼각형·사각형
      if (lv === 'easy') {
        const A = ri(R, 4, 11) * 5, B = ri(R, 4, 12) * 5, C = 180 - A - B;
        return { t: 'tri', q: `삼각형의 두 각이 ${A}°와 ${B}°예요. 나머지 한 각은 몇 도일까요?`, easy: `삼각형 세 각을 모두 더하면 180°예요. 모르는 각을 찾는 거예요.`,
          inp: 'int', ans: { n: C, d: 1 }, rule: 'int', ansT: `${C}°`, hint1: `삼각형의 세 각의 합은 180°예요. 180에서 두 각을 빼요.`,
          steps: [{ fig: poly(TRI, [`${A}°`, `${B}°`, '?']), say: `삼각형의 두 각이 ${A}도, ${B}도예요.` }, { fig: board([`세 각의 합 = 180°`, `180 − ${A} − ${B} = ${C}`]), say: `삼각형 세 각의 합은 180도. 180 − ${A} − ${B} = ${C}. 답은 ${C}도 🎉` }] };
      }
      if (lv === 'mid') {
        const A = ri(R, 14, 22) * 5, B = ri(R, 14, 22) * 5, C = ri(R, 14, 22) * 5, D = 360 - A - B - C;
        return { t: 'quad', q: `사각형의 세 각이 ${A}°, ${B}°, ${C}°예요. 나머지 한 각은 몇 도일까요?`, easy: `사각형 네 각을 모두 더하면 360°예요. 모르는 각을 찾는 거예요.`,
          inp: 'int', ans: { n: D, d: 1 }, rule: 'int', ansT: `${D}°`, hint1: `사각형은 삼각형 2개로 나눌 수 있어요. 그래서 네 각의 합은 180 × 2 = 360°예요.`,
          steps: [{ fig: poly(QUAD, [`${A}°`, `${B}°`, `${C}°`, '?']), say: `사각형의 세 각을 알아요.` }, { fig: board([`네 각의 합 = 360°`, `360 − ${A} − ${B} − ${C} = ${D}`]), say: `사각형 네 각의 합은 360도. 360 − ${A} − ${B} − ${C} = ${D}. 답은 ${D}도 🎉` }] };
      }
      if (R() < 0.5) {
        const x = ri(R, 5, 16) * 10, y = 180 - x;
        return { t: 'line', q: `곧은 선 위에서 한쪽 각이 ${x}°예요. 옆에 붙은 다른 쪽 각은 몇 도일까요?`, easy: `곧은 선(직선)을 반으로 접힌 각처럼 보면 180°예요. 두 각을 더하면 180°가 돼요.`,
          inp: 'int', ans: { n: y, d: 1 }, rule: 'int', ansT: `${y}°`, hint1: `직선이 이루는 각은 180°예요.`,
          steps: [{ fig: angleFig(x, `${x}°`, '?'), say: `곧은 선 위에 두 각이 붙어 있어요.` }, { fig: board([`180 − ${x} = ${y}`]), say: `직선은 180도. 180 − ${x} = ${y}. 답은 ${y}도 🎉` }] };
      }
      const top = ri(R, 4, 14) * 10, base = (180 - top) / 2;
      return { t: 'iso', q: `[[이등변삼각형]]에서 꼭대기 각이 ${top}°예요. 아래 두 각 중 한 각은 몇 도일까요?`, easy: `두 변의 길이가 같은 삼각형은 아래 두 각의 크기도 같아요.`,
        inp: 'int', ans: { n: base, d: 1 }, rule: 'int', ansT: `${base}°`, hint1: `180에서 꼭대기 각을 빼고, 남은 각을 똑같이 둘로 나눠요.`,
        steps: [{ fig: poly([[60, 165], [280, 165], [170, 20]], ['?', '?', `${top}°`]), say: `이등변삼각형은 아래 두 각이 같아요.` }, { fig: board([`180 − ${top} = ${180 - top}`, `${180 - top} ÷ 2 = ${base}`]), say: `180 − ${top} = ${180 - top}. 둘로 나누면 ${base}. 답은 ${base}도 🎉` }] };
    },
    u12(R, lv) { // 넓이
      if (lv === 'easy') {
        const w = ri(R, 3, 12), h = ri(R, 2, 9);
        return { t: 'rect', q: `가로 ${w}cm, 세로 ${h}cm인 직사각형의 넓이는 몇 cm²일까요?`, easy: `1cm짜리 작은 네모가 몇 개 들어가는지 세는 거예요.`,
          inp: 'int', ans: { n: w * h, d: 1 }, rule: 'int', ansT: `${w * h}cm²`, hint1: `직사각형 넓이 = 가로 × 세로`,
          steps: [{ fig: dots(h, w, `한 줄에 ${w}개씩 ${h}줄`), say: `작은 네모가 한 줄에 ${w}개씩 ${h}줄 있어요.` }, { fig: board([`${w} × ${h} = ${w * h}`]), say: `${w} × ${h} = ${w * h}. 넓이는 ${w * h}제곱센티미터 🎉` }] };
      }
      if (lv === 'mid') {
        const b = ri(R, 2, 9) * 2, h = ri(R, 3, 12), par = R() < 0.4, A = par ? b * h : b * h / 2;
        return { t: par ? 'par' : 'tri', q: `밑변 ${b}cm, 높이 ${h}cm인 ${par ? '평행사변형' : '삼각형'}의 넓이는 몇 cm²일까요?`, easy: par ? `평행사변형을 잘라 옮기면 직사각형이 돼요.` : `삼각형 두 개를 붙이면 평행사변형이 돼요. 그래서 반만 하면 돼요.`,
          inp: 'int', ans: { n: A, d: 1 }, rule: 'int', ansT: `${A}cm²`, hint1: par ? `평행사변형 넓이 = 밑변 × 높이` : `삼각형 넓이 = 밑변 × 높이 ÷ 2`,
          steps: [{ fig: shapeFig(par ? 'par' : 'tri', `밑변 ${b}cm`, `높이 ${h}cm`), say: `밑변은 ${b}, 높이는 ${h}예요. 높이는 밑변과 직각인 점선이에요.` }, { fig: board([par ? `${b} × ${h} = ${A}` : `${b} × ${h} ÷ 2 = ${A}`]), say: `${par ? `${b} × ${h}` : `${b} × ${h} ÷ 2`} = ${A}. 넓이는 ${A}제곱센티미터 🎉` }] };
      }
      if (R() < 0.5) {
        const r = ri(R, 2, 10), A100 = r * r * 314;
        return { t: 'circle', q: `반지름이 ${r}cm인 원의 넓이는 몇 cm²일까요? (원주율은 3.14)`, easy: `원 안을 채운 크기를 구하는 거예요. 반지름 × 반지름 × 3.14로 구해요.`,
          inp: 'dec', ans: { n: A100, d: 100 }, rule: 'any', ansT: `${F(A100 / 100)}cm²`, hint1: `원의 넓이 = 반지름 × 반지름 × 3.14`,
          steps: [{ fig: circleFig(`${r}cm`, true), say: `반지름이 ${r}인 원이에요.` }, { fig: board([`${r} × ${r} × 3.14`, `= ${r * r} × 3.14`, `= ${F(A100 / 100)}`]), say: `${r} × ${r} = ${r * r}. 거기에 3.14를 곱하면 ${F(A100 / 100)}. 답은 ${F(A100 / 100)}제곱센티미터 🎉` }] };
      }
      const a = ri(R, 2, 8), b = a + ri(R, 2, 6), h = ri(R, 1, 5) * 2, A = (a + b) * h / 2;
      return { t: 'trap', q: `윗변 ${a}cm, 아랫변 ${b}cm, 높이 ${h}cm인 사다리꼴의 넓이는 몇 cm²일까요?`, easy: `똑같은 사다리꼴 두 개를 거꾸로 붙이면 평행사변형이 돼요.`,
        inp: 'int', ans: { n: A, d: 1 }, rule: 'int', ansT: `${A}cm²`, hint1: `사다리꼴 넓이 = (윗변 + 아랫변) × 높이 ÷ 2`,
        steps: [{ fig: shapeFig('trap', `아랫변 ${b}cm`, `높이 ${h}cm`, `윗변 ${a}cm`), say: `윗변 ${a}, 아랫변 ${b}, 높이 ${h}예요.` }, { fig: board([`(${a} + ${b}) × ${h} ÷ 2`, `= ${a + b} × ${h} ÷ 2 = ${A}`]), say: `(${a} + ${b}) × ${h} ÷ 2 = ${A}. 답은 ${A}제곱센티미터 🎉` }] };
    },
    u13(R, lv) { // 부피와 겉넓이
      if (lv === 'easy') {
        const a = ri(R, 2, 8), b = ri(R, 2, 6), c = ri(R, 2, 6), V = a * b * c;
        return { t: 'vol', q: `가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm인 직육면체의 부피는 몇 cm³일까요?`, easy: `1cm짜리 쌓기나무가 몇 개 들어가는지 세는 거예요.`,
          inp: 'int', ans: { n: V, d: 1 }, rule: 'int', ansT: `${V}cm³`, hint1: `직육면체 부피 = 가로 × 세로 × 높이`,
          steps: [{ fig: boxFig(`${a}cm`, `${b}cm`, `${c}cm`), say: `바닥 한 층에 쌓기나무가 ${a} × ${b} = ${a * b}개 들어가요.` }, { fig: board([`${a} × ${b} × ${c} = ${V}`]), say: `그게 ${c}층이니까 ${a * b} × ${c} = ${V}. 부피는 ${V}세제곱센티미터 🎉` }] };
      }
      if (lv === 'mid') {
        const s = ri(R, 2, 9), vol = R() < 0.5, A = vol ? s * s * s : 6 * s * s;
        return { t: vol ? 'cubeV' : 'cubeS', q: `한 모서리가 ${s}cm인 정육면체의 ${vol ? '부피는 몇 cm³' : '겉넓이는 몇 cm²'}일까요?`, easy: vol ? `가로, 세로, 높이가 모두 ${s}인 상자의 부피예요.` : `정육면체는 똑같은 정사각형 면이 6개예요. 6개 면의 넓이를 모두 더해요.`,
          inp: 'int', ans: { n: A, d: 1 }, rule: 'int', ansT: vol ? `${A}cm³` : `${A}cm²`, hint1: vol ? `정육면체 부피 = 한 모서리 × 한 모서리 × 한 모서리` : `정육면체 겉넓이 = 한 면의 넓이 × 6`,
          steps: [{ fig: boxFig(`${s}cm`, `${s}cm`, `${s}cm`, true), say: `모든 모서리가 ${s}인 정육면체예요.` }, { fig: board([vol ? `${s} × ${s} × ${s} = ${A}` : `${s} × ${s} × 6 = ${A}`]), say: vol ? `${s} × ${s} × ${s} = ${A}. 답은 ${A}세제곱센티미터 🎉` : `한 면은 ${s} × ${s} = ${s * s}. 면이 6개니까 ${s * s} × 6 = ${A}. 답은 ${A}제곱센티미터 🎉` }] };
      }
      const a = ri(R, 2, 8), b = ri(R, 2, 6), c = ri(R, 2, 6), S = 2 * (a * b + b * c + c * a);
      return { t: 'surf', q: `가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm인 직육면체의 겉넓이는 몇 cm²일까요?`, easy: `상자 겉을 포장지로 쌀 때 필요한 넓이예요. 면 6개의 넓이를 모두 더해요.`,
        inp: 'int', ans: { n: S, d: 1 }, rule: 'int', ansT: `${S}cm²`, hint1: `마주 보는 면은 넓이가 같아요. (가로×세로 + 세로×높이 + 높이×가로) × 2`,
        steps: [{ fig: boxFig(`${a}cm`, `${b}cm`, `${c}cm`), say: `서로 다른 면은 3가지, 각각 2개씩 있어요.` }, { fig: board([`${a}×${b} = ${a * b},  ${b}×${c} = ${b * c},  ${c}×${a} = ${c * a}`, `(${a * b} + ${b * c} + ${c * a}) × 2 = ${S}`]), say: `세 면의 넓이를 더하면 ${a * b + b * c + c * a}. 두 배 하면 ${S}. 답은 ${S}제곱센티미터 🎉` }] };
    },
    u14(R, lv) { // 비와 비율
      if (lv === 'easy') {
        let a = ri(R, 2, 7), b; do { b = ri(R, 2, 7); } while (b === a);
        const ch = [`${a} : ${b}`, `${b} : ${a}`, `${a} : ${a + b}`], c = 0, ord = [0, 1, 2].sort(() => R() - 0.5);
        return { t: 'ratio', q: `빨간 구슬 ${a}개, 파란 구슬 ${b}개가 있어요. 빨간 구슬 수와 파란 구슬 수의 [[비]]는?`, easy: `빨간 구슬 수를 앞에, 파란 구슬 수를 뒤에 써서 두 수를 견주는 거예요.`,
          inp: 'choice', choices: ord.map(i => ch[i]), ans: { c: ord.indexOf(c) }, ansT: ch[0], hint1: `「빨간 구슬 수와 파란 구슬 수의 비」는 빨간 구슬 수 : 파란 구슬 수예요. 순서가 중요해요.`,
          steps: [{ fig: twoChips(a, b, '빨강', '파랑'), say: `빨간 구슬 ${a}개, 파란 구슬 ${b}개예요.` }, { fig: board([`빨강 : 파랑 = ${a} : ${b}`]), say: `먼저 말한 빨강을 앞에 써요. ${a} : ${b} 🎉` }] };
      }
      if (lv === 'mid') {
        const b = pick(R, [2, 4, 5, 10]), a = coprimeUnder(R, b) ;
        const dec = (a / b);
        return { t: 'rate', q: `${a} : ${b}의 [[비율]]을 소수로 나타내면?`, easy: `비율은 앞의 수(비교하는 양)를 뒤의 수(기준량)로 나눈 값이에요.`,
          inp: 'dec', ans: { n: a * 100 / b, d: 100 }, rule: 'dec', ansT: F(dec), hint1: `비율 = 비교하는 양 ÷ 기준량 = ${a} ÷ ${b}`,
          steps: [{ fig: twoChips(a, Math.max(0, b - a), '비교하는 양', '나머지'), say: `기준량 ${b}에 대해 비교하는 양은 ${a}예요.` }, { fig: board([`${a} ÷ ${b} = ${a}/${b} = ${F(dec)}`]), say: `${a} ÷ ${b} = {${a}/${b}} = ${F(dec)} 🎉` }] };
      }
      const tot = pick(R, [20, 25, 40, 50]), part = ri(R, 1, tot - 1), pct = part * 100 / tot;
      return { t: 'pct', q: `반 친구 ${tot}명 중 ${part}명이 안경을 써요. 안경을 쓴 친구는 몇 %일까요?`, easy: `전체를 100으로 봤을 때 몇에 해당하는지 묻는 거예요.`,
        inp: 'dec', ans: { n: pct * 100, d: 100 }, rule: 'any', ansT: `${F(pct)}%`, hint1: `비율에 100을 곱하면 [[백분율]]이에요. ${part} ÷ ${tot} × 100`,
        steps: [{ fig: band([{ lab: '안경', p: F(pct) }, { lab: '안 씀', p: F(100 - pct) }]), say: `${tot}명 중 ${part}명이에요.` }, { fig: board([`${part} ÷ ${tot} = ${F(part / tot)}`, `${F(part / tot)} × 100 = ${F(pct)}`]), say: `${part} ÷ ${tot} = ${F(part / tot)}. 100을 곱하면 ${F(pct)}. 답은 ${F(pct)}퍼센트 🎉` }] };
    },
    u15(R, lv) { // 비례식과 비례배분
      if (lv === 'easy') {
        const a = ri(R, 1, 6), b = ri(R, 2, 9), k = ri(R, 2, 5);
        return { t: 'eq', q: `${a} : ${b} = ${a * k} : □ 에서 □에 알맞은 수는?`, easy: `비의 앞과 뒤에 똑같은 수를 곱해도 비율은 같아요.`,
          inp: 'int', ans: { n: b * k, d: 1 }, rule: 'int', ansT: `${b * k}`, hint1: `${a}에 몇을 곱해서 ${a * k}가 됐을까요? 뒤에도 똑같이 곱해요.`,
          steps: [{ fig: board([`${a} : ${b} = ${a * k} : □`, `${a} × ${k} = ${a * k}`]), say: `앞의 수 ${a}에 ${k}를 곱하면 ${a * k}예요.` }, { fig: board([`${b} × ${k} = ${b * k}`]), say: `뒤의 수에도 ${k}를 곱하면 ${b * k}. 답은 ${b * k} 🎉` }] };
      }
      if (lv === 'mid') {
        const a = ri(R, 2, 6), b = ri(R, 2, 9), k = ri(R, 2, 4), x = b;
        return { t: 'prop', q: `${a} : □ = ${a * k} : ${b * k} 에서 □에 알맞은 수는?`, easy: `비례식에서 바깥쪽 두 수의 곱과 안쪽 두 수의 곱은 같아요.`,
          inp: 'int', ans: { n: x, d: 1 }, rule: 'int', ansT: `${x}`, hint1: `바깥쪽 곱 ${a} × ${b * k} = 안쪽 곱 □ × ${a * k}`,
          steps: [{ fig: board([`${a} : □ = ${a * k} : ${b * k}`, `${a} × ${b * k} = □ × ${a * k}`]), say: `바깥쪽(${a}와 ${b * k})의 곱과 안쪽(□와 ${a * k})의 곱이 같아요.` }, { fig: board([`${a * b * k} = □ × ${a * k}`, `□ = ${a * b * k} ÷ ${a * k} = ${x}`]), say: `${a * b * k} ÷ ${a * k} = ${x}. 답은 ${x} 🎉` }] };
      }
      const a = ri(R, 1, 4), b0 = ri(R, 2, 5), b = b0 === a ? b0 + 1 : b0, k = ri(R, 2, 8), T = (a + b) * k, small = Math.min(a, b) * k, big = Math.max(a, b) * k, askBig = R() < 0.5;
      const ans = askBig ? big : small;
      return { t: 'share', q: `사탕 ${T}개를 형과 동생이 ${Math.max(a, b)} : ${Math.min(a, b)}로 나누어 가지려고 해요. ${askBig ? '형' : '동생'}은 몇 개를 가질까요?`, easy: `전체를 ${Math.max(a, b) + Math.min(a, b)}묶음으로 나눠서 형이 ${Math.max(a, b)}묶음, 동생이 ${Math.min(a, b)}묶음 가지는 거예요.`,
        inp: 'int', ans: { n: ans, d: 1 }, rule: 'int', ansT: `${ans}개`, hint1: `${T} × {${askBig ? Math.max(a, b) : Math.min(a, b)}/${a + b}}을 계산해요.`,
        steps: [{ fig: bars([{ n: a + b, f: 'a'.repeat(Math.max(a, b)) + 'b'.repeat(Math.min(a, b)) }]), say: `전체를 ${a + b}묶음으로 나눠요. 한 묶음은 ${T} ÷ ${a + b} = ${k}개예요.` }, { fig: board([`${k} × ${askBig ? Math.max(a, b) : Math.min(a, b)} = ${ans}`]), say: `${askBig ? '형' : '동생'}은 ${askBig ? Math.max(a, b) : Math.min(a, b)}묶음이니까 ${ans}개 🎉` }] };
    },
    u16(R, lv) { // 그래프 (띠·원그래프)
      const LAB = ['사과', '포도', '귤', '배'], sets = [[40, 25, 20, 15], [35, 30, 20, 15], [45, 25, 20, 10], [30, 30, 25, 15], [50, 20, 20, 10], [40, 30, 20, 10]];
      const ps = pick(R, sets), order = [0, 1, 2, 3].sort(() => R() - 0.5), parts = order.map((o, i) => ({ lab: LAB[i], p: ps[o] }));
      const desc = parts.map(q => `${q.lab} ${q.p}%`).join(', ');
      if (lv === 'easy') {
        const mx = parts.reduce((m, q) => q.p > m.p ? q : m), ties = parts.filter(q => q.p === mx.p).length;
        if (ties > 1) return GEN.u16(R, lv);
        return { t: 'max', q: `좋아하는 과일을 조사한 띠그래프예요. (${desc}) 가장 많은 학생이 좋아하는 과일은?`, qfig: band(parts), easy: `띠에서 가장 긴 칸을 찾는 거예요.`,
          inp: 'choice', choices: parts.map(q => q.lab), ans: { c: parts.indexOf(mx) }, ansT: mx.lab, hint1: `백분율(%)이 가장 큰 칸이 가장 많은 거예요.`,
          steps: [{ fig: band(parts), say: `띠그래프는 전체를 100%로 놓고 길이로 나눠 그린 그래프예요.` }, { fig: band(parts), say: `가장 긴 칸은 ${mx.lab} ${mx.p}%예요. 답은 ${mx.lab} 🎉` }] };
      }
      if (lv === 'mid') {
        const tot = pick(R, [20, 40, 60, 80, 100, 200]), q = pick(R, parts), n = tot * q.p / 100;
        if (n !== Math.round(n)) return GEN.u16(R, lv);
        return { t: 'count', q: `학생 ${tot}명에게 좋아하는 과일을 물어 원그래프로 나타냈어요. (${desc}) ${jo(q.lab, '을', '를')} 좋아하는 학생은 몇 명일까요?`, qfig: pie(parts), easy: `${tot}명의 ${q.p}%가 몇 명인지 구하는 거예요.`,
          inp: 'int', ans: { n, d: 1 }, rule: 'int', ansT: `${n}명`, hint1: `전체 × 백분율 ÷ 100 → ${tot} × ${q.p} ÷ 100`,
          steps: [{ fig: pie(parts), say: `${q.lab}는 전체의 ${q.p}%예요.` }, { fig: board([`${tot} × ${q.p} ÷ 100 = ${n}`]), say: `${tot} × ${q.p} ÷ 100 = ${n}. 답은 ${n}명 🎉` }] };
      }
      const L = pick(R, [10, 20, 40]), q = pick(R, parts), len = L * q.p / 100;
      return { t: 'len', q: `전체 길이가 ${L}cm인 띠그래프예요. (${desc}) ${q.lab} 칸의 길이는 몇 cm일까요?`, qfig: band(parts, `전체 ${L}cm`), easy: `띠 전체 ${L}cm가 100%예요. ${q.p}%는 몇 cm인지 구해요.`,
        inp: 'dec', ans: { n: Math.round(len * 100), d: 100 }, rule: 'any', ansT: `${F(len)}cm`, hint1: `${L} × ${q.p} ÷ 100`,
        steps: [{ fig: band(parts, `전체 ${L}cm`), say: `띠 전체 ${L}가 100%예요.` }, { fig: board([`${L} × ${q.p} ÷ 100 = ${F(len)}`]), say: `${L} × ${q.p} ÷ 100 = ${F(len)}. 답은 ${F(len)}센티미터 🎉` }] };
    }
  };


  /* ---------- 서술형(오늘의 문제 1개): 5칸 틀 ① 구하는 것 ② 식 ③ 계산 ④ 답(단위) ⑤ 이유 ----------
     앱은 ④ 답만 입력해서 채점(값이 맞으면 정답). 단계(stage): 1 예시 보고 따라 쓰기 / 2 ②·④ 채워 줌 / 3 다섯 칸 모두 */
  const fr = (n, d) => `{${n}/${d}}`, frT = (n, d) => `${n}/${d}`; // 화면용 / 칠판(그림)용
  const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };
  const fracAns = (n, d) => { const [a, b] = red(n, d); return b === 1 ? `${a}` : a > b ? `{${Math.floor(a / b)} ${a % b}/${b}}` : fr(a, b); };
  const ESSAY = {
    u1(R) { const d = pick(R, [4, 5, 6, 8]), n = ri(R, 1, d - 1);
      return { q: `피자를 똑같이 ${d}조각으로 나누어 ${n}조각을 먹었어요. 먹은 피자는 전체의 얼마인지 [[분수]]로 나타내는 풀이 과정을 쓰고 답을 구하세요.`,
        ask: '먹은 피자는 전체의 얼마', cond: [`똑같이 ${d}조각으로 나누어`, `${n}조각을 먹었어요`],
        inp: 'frac', ans: { n, d }, rule: 'any', unit: '', expr: `전체 ${d}조각 중 ${n}조각 → ${fr(n, d)}`, calc: `똑같이 나눈 ${d}조각이 분모, 먹은 ${n}조각이 분자 → ${fr(n, d)}`, ansTxt: fr(n, d), why: '똑같이 나눈 조각 수를 분모, 먹은 조각 수를 분자에 썼어요.' }; },
    u2(R) { const b = pick(R, [6, 8, 10, 12]), g0 = pick(R, [2, 2, 3]), a = g0 * ri(R, 1, Math.max(1, Math.floor((b - 1) / g0))); const A = Math.min(a, b - 1), [x, y] = red(A, b), g = A / x;
      return { q: `초콜릿 ${b}칸 중 ${A}칸을 먹었어요. 먹은 양을 [[기약분수]]로 나타내는 풀이 과정을 쓰고 답을 구하세요.`,
        ask: '먹은 양', cond: [`${b}칸 중 ${A}칸`], inp: 'frac', ans: { n: x, d: y }, rule: 'reduced', unit: '', expr: fr(A, b), calc: g > 1 ? `분자·분모를 ${g}로 나누면 ${fr(A, b)} = ${fr(x, y)}` : `${fr(A, b)}는 더 약분되지 않아요`, ansTxt: fr(x, y), why: '분모와 분자를 최대공약수로 나누어 약분했어요.' }; },
    u3(R) { const b = pick(R, [2, 3, 4]), d = pick(R, [3, 5, 6].filter(x => x !== b)), L = lcm(b, d), a = ri(R, 1, b - 1), c = ri(R, 1, d - 1);
      return { q: `우유 ${fr(a, b)} L와 주스 ${fr(c, d)} L의 양을 비교하려고 [[통분]]해요. 가장 작은 [[공통분모]]는 얼마인지 풀이 과정을 쓰고 답을 구하세요.`,
        ask: '가장 작은 [[공통분모]]', cond: [`우유 ${fr(a, b)} L`, `주스 ${fr(c, d)} L`], inp: 'int', ans: { n: L, d: 1 }, rule: 'int', unit: '', expr: `${b}와 ${d}의 최소공배수`, calc: `${b}의 배수: ${[1, 2, 3, 4].map(k => b * k).join(', ')}… / ${d}의 배수: ${[1, 2, 3].map(k => d * k).join(', ')}… → ${L}`, ansTxt: `${L}`, why: '두 분모의 최소공배수가 가장 작은 공통분모라서요.' }; },
    u4(R) { const sub = R() < 0.6, b = pick(R, [3, 4, 5]), d = pick(R, [2, 3, 4, 5, 6].filter(x => x !== b)), L = lcm(b, d);
      const a = ri(R, 1, b - 1), c = ri(R, 1, d - 1), A = a * L / b, C = c * L / d, minus = sub && A > C, N = minus ? A - C : A + C; // 빼면 0 이하가 되면 덧셈 문제로
      return minus ? { q: `우유가 ${fr(a, b)} L 있었는데 ${fr(c, d)} L를 마셨어요. 남은 우유는 몇 L인지 풀이 과정을 쓰고 답을 구하세요.`, ask: '남은 우유는 몇 L', cond: [`${fr(a, b)} L 있었는데`, `${fr(c, d)} L를 마셨어요`],
          inp: 'mixed', ans: { n: N, d: L }, rule: 'any', unit: 'L', expr: `${fr(a, b)} − ${fr(c, d)}`, calc: `분모 ${b}와 ${d}의 최소공배수 ${L}로 통분하면 ${fr(A, L)} − ${fr(C, L)} = ${fr(N, L)}`, ansTxt: fracAns(N, L), why: '마신 만큼 빼야 남은 양이 나오니까 뺄셈을 했고, 분모가 달라서 통분했어요.' }
        : { q: `물통에 물 ${fr(a, b)} L를 넣고 ${fr(c, d)} L를 더 넣었어요. 물통의 물은 모두 몇 L인지 풀이 과정을 쓰고 답을 구하세요.`, ask: '물통의 물은 모두 몇 L', cond: [`물 ${fr(a, b)} L를 넣고`, `${fr(c, d)} L를 더 넣었어요`],
          inp: 'mixed', ans: { n: N, d: L }, rule: 'any', unit: 'L', expr: `${fr(a, b)} + ${fr(c, d)}`, calc: `분모 ${b}와 ${d}의 최소공배수 ${L}로 통분하면 ${fr(A, L)} + ${fr(C, L)} = ${fr(N, L)}`, ansTxt: fracAns(N, L), why: '더 넣은 만큼 합해야 모두의 양이 나오니까 덧셈을 했고, 분모가 달라서 통분했어요.' }; },
    u5(R) { const w = ri(R, 1, 3), d = pick(R, [3, 4, 5]), n = ri(R, 1, d - 1), N = w * d + n;
      return { q: `끈 {${w} ${n}/${d}} m를 ${fr(1, d)} m씩 자르면 모두 몇 도막이 되는지 풀이 과정을 쓰고 답을 구하세요.`, ask: '모두 몇 도막', cond: [`끈 {${w} ${n}/${d}} m`, `${fr(1, d)} m씩 자르면`],
        inp: 'int', ans: { n: N, d: 1 }, rule: 'int', unit: '도막', expr: `{${w} ${n}/${d}} = ${fr(N, d)}`, calc: `${w} × ${d} + ${n} = ${N} → ${fr(1, d)}이 ${N}개`, ansTxt: `${N}`, why: '대분수를 가분수로 바꾸면 1/' + d + '이 몇 개인지 알 수 있어서요.' }; },
    u6(R) { const x = ri(R, 1, 9);
      return { q: `물병에 물이 0.${x} L 있어요. 물의 양을 [[분수]]로 나타내는 풀이 과정을 쓰고 답을 구하세요.`, ask: '물의 양을 [[분수]]로', cond: [`0.${x} L`], inp: 'frac', ans: { n: x, d: 10 }, rule: 'any', unit: 'L', expr: `0.${x} = ${fr(x, 10)}`, calc: `0.1이 ${x}개 → ${fr(x, 10)}`, ansTxt: fracAns(x, 10), why: '소수 첫째 자리는 10분의 몇이라서요.' }; },
    u7(R) { const [a, b] = pick(R, [[4, 6], [6, 9], [6, 8], [10, 15], [8, 12]]), L = lcm(a, b);
      return { q: `버스 두 대가 오전 8시에 같이 출발했어요. 한 대는 ${a}분마다, 다른 한 대는 ${b}분마다 출발해요. 다음에 두 버스가 같이 출발하는 것은 몇 분 뒤인지 풀이 과정을 쓰고 답을 구하세요.`, ask: '다음에 두 버스가 같이 출발하는 것은 몇 분 뒤', cond: [`${a}분마다`, `${b}분마다`, '오전 8시에 같이 출발'],
        inp: 'int', ans: { n: L, d: 1 }, rule: 'int', unit: '분 뒤', expr: `${a}와 ${b}의 최소공배수`, calc: `${a}의 배수 ${[1, 2, 3, 4].map(k => a * k).join(', ')}… / ${b}의 배수 ${[1, 2, 3].map(k => b * k).join(', ')}… → ${L}`, ansTxt: `${L}`, why: '두 버스가 함께 출발하는 때는 두 간격의 공배수 중 가장 작은 수라서요.' }; },
    u8(R) { const b = pick(R, [3, 4, 5]), a = ri(R, 1, b - 1), k = ri(R, 2, 5), N = a * k;
      return { q: `하루에 ${fr(a, b)}시간씩 ${k}일 동안 책을 읽었어요. 모두 몇 시간 읽었는지 풀이 과정을 쓰고 답을 구하세요.`, ask: '모두 몇 시간', cond: [`하루에 ${fr(a, b)}시간씩`, `${k}일 동안`], inp: 'mixed', ans: { n: N, d: b }, rule: 'any', unit: '시간', expr: `${fr(a, b)} × ${k}`, calc: `분자에만 곱해요: ${fr(a * k, b)}`, ansTxt: fracAns(N, b), why: '같은 양이 여러 번 있으니까 곱셈을 했어요.' }; },
    u9(R) { const b = pick(R, [2, 3, 4, 5]), a = ri(R, 1, b - 1), k = ri(R, 2, 4);
      return { q: `밀가루 ${fr(a, b)} kg을 ${k}봉지에 똑같이 나누어 담았어요. 한 봉지에 몇 kg씩 담았는지 풀이 과정을 쓰고 답을 구하세요.`, ask: '한 봉지에 몇 kg씩', cond: [`밀가루 ${fr(a, b)} kg`, `${k}봉지에 똑같이 나누어`], inp: 'frac', ans: { n: a, d: b * k }, rule: 'any', unit: 'kg', expr: `${fr(a, b)} ÷ ${k}`, calc: `${fr(a, b)} × ${fr(1, k)} = ${fr(a, b * k)}`, ansTxt: fracAns(a, b * k), why: '똑같이 나누니까 나눗셈을 했고, ÷' + k + '는 ×1/' + k + '과 같아요.' }; },
    u10(R) { const x = ri(R, 2, 9), k = ri(R, 2, 6), P = x * k;
      return { q: `주스를 한 컵에 0.${x} L씩 ${k}컵 마셨어요. 모두 몇 L 마셨는지 풀이 과정을 쓰고 답을 구하세요.`, ask: '모두 몇 L', cond: [`한 컵에 0.${x} L씩`, `${k}컵`], inp: 'dec', ans: { n: P, d: 10 }, rule: 'any', unit: 'L', expr: `0.${x} × ${k}`, calc: `${x} × ${k} = ${P} → 0.1이 ${P}개 = ${F(P / 10)}`, ansTxt: F(P / 10), why: '같은 양을 여러 번 마셨으니까 곱셈을 했어요.' }; },
    u11(R) { const A = ri(R, 4, 9) * 10, B = ri(R, 3, 7) * 10, C = 180 - A - B;
      return { q: `삼각형 모양 깃발의 두 각이 ${A}°와 ${B}°예요. 나머지 한 각은 몇 도인지 풀이 과정을 쓰고 답을 구하세요.`, ask: '나머지 한 각은 몇 도', cond: [`두 각이 ${A}°와 ${B}°`, '삼각형'], inp: 'int', ans: { n: C, d: 1 }, rule: 'int', unit: '°', expr: `180 − ${A} − ${B}`, calc: `180 − ${A} = ${180 - A}, ${180 - A} − ${B} = ${C}`, ansTxt: `${C}`, why: '삼각형 세 각의 합은 180°라서 두 각을 뺐어요.' }; },
    u12(R) { const w = ri(R, 4, 12), h = ri(R, 3, 9);
      return { q: `가로 ${w} m, 세로 ${h} m인 직사각형 모양 텃밭이 있어요. 텃밭의 넓이는 몇 m²인지 풀이 과정을 쓰고 답을 구하세요.`, ask: '텃밭의 넓이는 몇 m²', cond: [`가로 ${w} m`, `세로 ${h} m`, '직사각형'], inp: 'int', ans: { n: w * h, d: 1 }, rule: 'int', unit: 'm²', expr: `${w} × ${h}`, calc: `${w} × ${h} = ${w * h}`, ansTxt: `${w * h}`, why: '직사각형 넓이는 가로 × 세로라서요.' }; },
    u13(R) { const a = ri(R, 2, 6), b = ri(R, 2, 5), c = ri(R, 2, 5);
      return { q: `가로 ${a} cm, 세로 ${b} cm, 높이 ${c} cm인 상자의 부피는 몇 cm³인지 풀이 과정을 쓰고 답을 구하세요.`, ask: '상자의 부피는 몇 cm³', cond: [`가로 ${a} cm`, `세로 ${b} cm`, `높이 ${c} cm`], inp: 'int', ans: { n: a * b * c, d: 1 }, rule: 'int', unit: 'cm³', expr: `${a} × ${b} × ${c}`, calc: `${a} × ${b} = ${a * b}, ${a * b} × ${c} = ${a * b * c}`, ansTxt: `${a * b * c}`, why: '직육면체 부피는 가로 × 세로 × 높이라서요.' }; },
    u14(R) { const N = pick(R, [20, 25, 50]), k = ri(R, 1, N === 50 ? 20 : 10), P = k * 100 / N;
      return { q: `우리 반 ${N}명 중 ${k}명이 안경을 써요. 안경을 쓴 친구는 전체의 몇 %인지 풀이 과정을 쓰고 답을 구하세요.`, ask: '안경을 쓴 친구는 전체의 몇 %', cond: [`${N}명 중 ${k}명`], inp: 'int', ans: { n: P, d: 1 }, rule: 'int', unit: '%', expr: `${k} ÷ ${N} × 100`, calc: `${fr(k, N)} = ${fr(P, 100)} → ${P}%`, ansTxt: `${P}`, why: '전체에 대한 비율에 100을 곱하면 백분율이라서요.' }; },
    u15(R) { const [a, b] = pick(R, [[2, 1], [3, 2], [3, 1], [4, 1], [2, 3]]), T = (a + b) * ri(R, 2, 5), X = T * a / (a + b);
      return { q: `사탕 ${T}개를 형과 동생이 ${a} : ${b}로 나누어 가지려고 해요. 형은 몇 개를 가지는지 풀이 과정을 쓰고 답을 구하세요.`, ask: '형은 몇 개', cond: [`사탕 ${T}개`, `${a} : ${b}`], inp: 'int', ans: { n: X, d: 1 }, rule: 'int', unit: '개', expr: `${T} × ${fr(a, a + b)}`, calc: `${T} ÷ ${a + b} = ${T / (a + b)}, ${T / (a + b)} × ${a} = ${X}`, ansTxt: `${X}`, why: '전체를 ' + (a + b) + '묶음으로 나누어 형 몫 ' + a + '묶음을 구했어요.' }; },
    u16(R) { const N = pick(R, [20, 40, 50, 60]), p = pick(R, [10, 20, 25, 30]), X = N * p / 100;
      return { q: `학생 ${N}명에게 좋아하는 과일을 물었더니 귤이 ${p}%였어요. 귤을 좋아하는 학생은 몇 명인지 풀이 과정을 쓰고 답을 구하세요.`, ask: '귤을 좋아하는 학생은 몇 명', cond: [`학생 ${N}명`, `귤이 ${p}%`], inp: 'int', ans: { n: X, d: 1 }, rule: 'int', unit: '명', expr: `${N} × ${p} ÷ 100`, calc: `${N} × ${p} = ${N * p}, ${N * p} ÷ 100 = ${X}`, ansTxt: `${X}`, why: '전체 학생 수에 백분율만큼을 곱했어요.' }; }
  };
  const flat = t => String(t).replace(/\{(\d+) (\d+)\/(\d+)\}/g, '$1과 $2/$3').replace(/\{(\d+)\/(\d+)\}/g, '$1/$2').replace(/\[\[|\]\]/g, '');
  function essay(unit, seed, stage) {
    const R = rng((seed ^ 0x5e55a7) >>> 0), e = ESSAY[unit] ? ESSAY[unit](R) : ESSAY.u4(R);
    ['q', 'expr', 'calc', 'why', 'ask'].forEach(k => { e[k] = josa(e[k]); }); e.cond = e.cond.map(josa);
    const ansT = e.ansTxt + (e.unit ? ' ' + e.unit : '');
    return { t: 'essay', q: e.q, easy: `① 무엇을 구하는지 → ② 식 → ③ 계산 → ④ 답과 단위 → ⑤ 왜 그렇게 했는지, 차례로 종이에 써요.`, inp: e.inp, ans: e.ans, rule: e.rule, ansT,
      hint1: `구하는 것: ${e.ask}. 식을 먼저 세워 봐요: ${e.expr}`, steps: [{ fig: board([flat(e.expr), ...flat(e.calc).replace(/^.*(?:하면|→) /, '').split(/, (?=\d)/).slice(0, 2)].map(l => l.length > 26 ? l.slice(0, 25) + '…' : l)), say: `식은 ${e.expr}. ${e.calc}. 답은 ${ansT} 🎉` }],
      es: { stage: stage || 3, ask: e.ask, expr: e.expr, calc: e.calc, ans: ansT, why: e.why, unit: e.unit }, askQ: e.ask, cond: e.cond };
  }

  /* ---------- 생각 문제(끝낸 단원에서 하루 1개): 자동 채점 부분(고르기·답) + 이유는 종이에 쓰고 앱에 옮겨 쓰기 → 모범 답안 보고 ○/△ ----------
     auto: 'choice' 고르기 / 'ans' 답 입력 / null 자동 채점 없음 */
  const shuffle = (R, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const THINK = {
    u1(R) { const [a, b] = pick(R, [[3, 4], [2, 5], [3, 5], [4, 6], [2, 3], [5, 8]]);
      return { q: `동생이 "${b}가 ${a}보다 크니까 ${fr(1, b)}이 ${fr(1, a)}보다 커"라고 했어요. 맞는 말일까요? 틀렸다면 까닭을 써 보세요.`,
        inp: 'choice', choices: ['맞아요', '틀렸어요'], ans: { c: 1 }, ansT: '틀렸어요', model: `틀렸어요. 많이 나눌수록 한 조각은 작아져요. 그래서 ${fr(1, a)}이 더 커요.`, fig: bars([{ n: a, f: fill(a, 1), lab: [1, a] }, { n: b, f: fill(b, 1, 'b'), lab: [1, b] }]) }; },
    u2(R) { const [x, y] = pick(R, [[2, 3], [3, 4], [1, 2], [2, 5], [3, 5]]), g = pick(R, [2, 3, 4, 6]), a = x * g, b = y * g;
      return { q: `${fr(a, b)}을 약분하면 ${fr(x, y)}이 돼요. 두 분수의 크기가 같은 까닭은? ① 분자와 분모를 같은 수로 나눠서 ② 분자만 작아져서 ③ 분모만 작아져서. 고른 뒤 내 말(또는 그림)로 한 번 더 써 보세요.`,
        inp: 'choice', choices: ['① 분자와 분모를 같은 수로 나눠서', '② 분자만 작아져서', '③ 분모만 작아져서'], ans: { c: 0 }, ansT: '① 분자와 분모를 같은 수로 나눠서', model: `${b}조각 중 ${a}조각을 ${g}조각씩 묶으면 ${y}묶음 중 ${x}묶음이에요. 묶기만 했으니 양은 그대로예요.`, fig: bars([{ n: b, f: fill(b, a), lab: [a, b] }, { n: y, f: fill(y, x), lab: [x, y] }]) }; },
    u3(R) { let a, b, c, d; do { b = pick(R, [2, 3, 4, 5]); d = pick(R, [3, 4, 5, 6].filter(v => v !== b)); a = ri(R, 1, b - 1); c = ri(R, 1, d - 1); } while (a * d === c * b);
      const L = lcm(b, d), A = a * L / b, C = c * L / d, milk = A > C;
      return { q: `우유 ${fr(a, b)} L와 주스 ${fr(c, d)} L 중 어느 쪽이 많은지 알려고 해요. 바로 비교하기 어려운 까닭과, 어떻게 하면 비교할 수 있는지 써 보세요.`,
        inp: 'choice', choices: ['우유가 많아요', '주스가 많아요'], ans: { c: milk ? 0 : 1 }, ansT: milk ? '우유가 많아요' : '주스가 많아요', model: `조각 크기(분모)가 달라서 조각 수만으로는 비교할 수 없어요. 분모를 ${L}로 맞추면 ${fr(A, L)}와 ${fr(C, L)}라서 ${milk ? '우유' : '주스'}가 더 많아요.`, fig: bars([{ n: L, f: fill(L, A), lab: [A, L] }, { n: L, f: fill(L, C, 'b'), lab: [C, L] }]) }; },
    u4(R) { const [a, b, c, d] = pick(R, [[1, 2, 1, 3], [1, 2, 1, 4], [1, 3, 1, 4], [2, 3, 1, 4], [1, 2, 2, 5], [1, 4, 1, 6]]), L = lcm(b, d), A = a * L / b, C = c * L / d, N = A + C;
      return { q: `민지는 ${fr(a, b)} + ${fr(c, d)} = ${fr(a + c, b + d)}라고 풀었어요. 어디가 틀렸는지 쓰고 바르게 고쳐 보세요.`,
        inp: 'mixed', ans: { n: N, d: L }, rule: 'any', ansT: fracAns(N, L), model: `분모끼리 더하면 안 돼요. ${L}로 통분하면 ${fr(A, L)} + ${fr(C, L)} = ${fr(N, L)}이에요.`, fig: bars([{ n: L, f: 'a'.repeat(A) + 'b'.repeat(C), lab: [N, L] }]) }; },
    u5(R) { const w = ri(R, 1, 3), d = pick(R, [3, 4, 5]), n = ri(R, 1, d - 1), N = w * d + n;
      return { q: `${fr(N, d)}과 {${w} ${n}/${d}}은 같은 수예요. 왜 같은지 막대 그림이나 말로 설명해 보세요.`, inp: 'none', ansT: '', model: `${d}조각이 모이면 막대 1개예요. ${N}조각은 막대 ${w}개를 채우고 ${n}조각이 남아요.`,
        fig: bars([...Array(w)].map(() => ({ n: d, f: 'a'.repeat(d) })).concat([{ n: d, f: fill(d, n, 'b'), lab: [n, d] }])) }; },
    u6(R) { const [t, h] = pick(R, [[3, 25], [4, 38], [6, 52], [2, 15], [3, 35], [4, 47], [6, 68]]), big = t * 10 > h;
      return { q: `0.${t}과 0.${h} 중 어느 쪽이 클까요? 친구는 "${h}가 ${t}보다 크니까 0.${h}"라고 해요. 친구처럼 비교해도 되는지 까닭도 써 보세요.`, inp: 'choice', choices: [`0.${t}`, `0.${h}`], ans: { c: big ? 0 : 1 }, ansT: big ? `0.${t}` : `0.${h}`,
        model: `0.${t}은 0.${t}0과 같아요. 100칸 중 ${t}0칸과 ${h}칸을 비교하면 ${big ? `0.${t}` : `0.${h}`} 쪽이 더 커요. 소수점 뒤 자리 수를 맞춘 다음 비교해야 해요.`, fig: board([`0.${t} = 0.${t}0`, `${t}0칸 ${big ? '>' : '<'} ${h}칸`]) }; },
    u7(R) { const [a, b] = pick(R, [[8, 11], [12, 13], [16, 17], [18, 19], [20, 23]]), da = divisors(a);
      return { q: `친구가 "큰 수일수록 약수도 많아"라고 했어요. ${a}와 ${b}의 약수를 모두 써 보고, 맞는 말인지 까닭을 써 보세요.`, inp: 'choice', choices: ['맞아요', '틀렸어요'], ans: { c: 1 }, ansT: '틀렸어요',
        model: `틀렸어요. ${a}의 약수는 ${da.join(', ')}으로 ${da.length}개인데, 더 큰 ${b}의 약수는 1, ${b}뿐이에요.`, fig: board([`${a}: ${da.join(', ')}`, `${b}: 1, ${b}`]) }; },
    u8(R) { const b = pick(R, [3, 4, 5]), a = ri(R, 1, b - 1), big = R() < 0.35, [c, d] = big ? pick(R, [[5, 4], [3, 2], [4, 3]]) : pick(R, [[4, 5], [2, 3], [3, 4], [1, 2]]);
      return { q: `계산하지 말고 답해요. ${fr(a, b)} × ${fr(c, d)}는 ${fr(a, b)}보다 클까요, 작을까요? 그 까닭은?`, inp: 'choice', choices: ['커요', '작아요'], ans: { c: big ? 0 : 1 }, ansT: big ? '커요' : '작아요',
        model: big ? `커요. 1보다 큰 수를 곱하면 ${fr(a, b)}보다 더 많이 가지는 거니까요.` : `작아요. 1보다 작은 수를 곱하면 ${fr(a, b)}의 일부만 가지는 거니까요.`, fig: board([`${a}/${b} × ${c}/${d}`, big ? `${c}/${d} > 1` : `${c}/${d} < 1`]) }; },
    u9(R) { if (R() < 0.5) { const b = pick(R, [3, 4, 5]), a = ri(R, 1, b - 1), k = ri(R, 2, 4), opts = [`${fr(a, b)} × ${k}`, `${fr(a, b)} ÷ ${k}`, `${k} ÷ ${fr(a, b)}`], sh = shuffle(R, [0, 1, 2]), circ = ['①', '②', '③'];
        const choices = sh.map((o, i) => `${circ[i]} ${opts[o]}`), c = sh.indexOf(1);
        return { q: `밀가루 ${fr(a, b)} kg을 ${k}봉지에 똑같이 나눠 담아요. 한 봉지의 양을 구하는 식은? ${choices.join(' ')}`, inp: 'choice', choices, ans: { c }, ansT: choices[c], model: `${choices[c]} — 똑같이 나눠 담으니까 ${k}로 나눠요.`, fig: board([`${a}/${b} ÷ ${k}`]) }; }
      const k = ri(R, 2, 5), m = pick(R, [2, 3, 4]);
      return { q: `${k} ÷ ${fr(1, m)} = ${k * m}이에요. 나눴는데 왜 더 커졌을까요? ${fr(1, m)} L 컵으로 물 ${k} L를 퍼 담는 이야기로 설명해 보세요.`, inp: 'none', ansT: '', model: `÷${fr(1, m)}은 '${fr(1, m)}이 몇 번 들어가나'를 묻는 거예요. 1 L에 ${m}컵이니 ${k} L에는 ${k * m}컵이에요.`, fig: board([`1 L = ${m}컵`, `${k} L = ${k} × ${m} = ${k * m}컵`]) }; }
  };
  THINK.u10 = R => { const a = ri(R, 3, 9), big = R() < 0.4, b = big ? pick(R, [12, 15, 11]) : ri(R, 2, 9), A = F(a / 10), B = F(b / 10);
    return { q: `계산하지 말고 답해요. ${A} × ${B}의 답은 ${A}보다 클까요, 작을까요? 그 까닭은?`, inp: 'choice', choices: ['커요', '작아요'], ans: { c: big ? 0 : 1 }, ansT: big ? '커요' : '작아요',
      model: big ? `커요. 1보다 큰 수를 곱하면 처음 수보다 커져요.` : `작아요. 1보다 작은 수를 곱하면 처음 수의 일부만 가지는 거예요.`, fig: board([`${A} × ${B}`, `${B} ${big ? '>' : '<'} 1`]) }; };
  /* 틀린 풀이 찾기: 생각 문제와 같은 자리에 반쯤 번갈아 나온다. 줄 3개 중 처음 틀린 줄 고르기 + 까닭. at: 처음 틀린 줄(0~2), 넷 중 하나쯤은 틀린 곳 없음
     숫자·정답은 모두 여기서 계산한다. [풀 것, 맞는 줄 3개, 틀린 줄 3개, at, 틀린 까닭, 맞는 까닭] */
  const ERR = {
    u2(R) { const [x, y] = pick(R, [[2, 3], [3, 4], [3, 5], [2, 5]]), g = pick(R, [2, 3]), a = x * g, b = y * g;
      return [`${fr(a, b)}을 약분하기`, [`둘 다 ${g}로 나눌 수 있어요.`, `${a} ÷ ${g} = ${x}, ${b} ÷ ${g} = ${y}`, `답은 ${fr(x, y)}`], [`둘 다 ${g}로 나눌 수 있어요.`, `${a} − ${g} = ${a - g}, ${b} − ${g} = ${b - g}`, `답은 ${fr(a - g, b - g)}`], 1, `약분은 위와 아래를 같은 수로 나누는 거예요. 빼면 크기가 달라져요. 바른 답은 ${fr(x, y)}이에요.`, `위와 아래를 같은 수 ${g}로 나눴으니 크기가 그대로예요.`]; },
    u3(R) { const [b, d] = pick(R, [[4, 6], [3, 4], [2, 5], [6, 9]]), L = lcm(b, d), a = pick(R, [1, b - 1]), m = L / b;
      return [`${fr(a, b)}을 분모가 ${L}인 분수로 바꾸기`, [`${b} × ${m} = ${L}`, `${a} × ${m} = ${a * m}`, `답은 ${fr(a * m, L)}`], [`${b} × ${m} = ${L}`, `위 숫자 ${a}는 그대로 둬요.`, `답은 ${fr(a, L)}`], 1, `아래에 ${m}을 곱했으면 위에도 ${m}을 곱해야 크기가 같아요. 바른 답은 ${fr(a * m, L)}이에요.`, `위와 아래에 같은 수 ${m}을 곱했으니 크기가 그대로예요.`]; },
    u5(R) { const w = ri(R, 2, 4), d = pick(R, [3, 4, 5]), n = ri(R, 1, d - 1);
      return [`{${w} ${n}/${d}}을 가분수로 바꾸기`, [`막대 1개는 ${d}조각, 막대 ${w}개는 ${w * d}조각`, `${w * d} + ${n} = ${w * d + n}`, `답은 ${fr(w * d + n, d)}`], [`막대 1개는 ${d}조각, 막대 ${w}개는 ${w + d}조각`, `${w + d} + ${n} = ${w + d + n}`, `답은 ${fr(w + d + n, d)}`], 0, `막대 ${w}개는 ${w} × ${d} = ${w * d}조각이에요. 더하면 안 돼요. 바른 답은 ${fr(w * d + n, d)}이에요.`, `통째 막대를 모두 조각으로 바꾼 다음 남은 ${n}조각을 더했어요.`]; },
    u6(R) { const [n, d] = pick(R, [[1, 4], [3, 4], [1, 20], [7, 20], [2, 25]]), m = 100 / d;
      return [`${fr(n, d)}을 소수로 바꾸기`, [`${d} × ${m} = 100`, `${n} × ${m} = ${n * m}, 그래서 ${fr(n * m, 100)}`, `답은 ${F(n * m / 100)}`], [`${d} × ${m} = 100`, `${n} × ${m} = ${n * m}, 그래서 ${fr(n * m, 100)}`, `답은 ${F(n * m / 10)}`], 2, `${fr(n * m, 100)}은 100칸 중 ${n * m}칸이라 1보다 작아요. 바른 답은 ${F(n * m / 100)}이에요.`, `위와 아래에 같은 수를 곱해서 100칸짜리로 바꿨어요.`]; },
    u7(R) { const [a, b] = pick(R, [[12, 18], [8, 12], [16, 24], [18, 24], [20, 30]]), c = divisors(gcd(a, b)), g = c[c.length - 1], z = c[c.length - 2];
      return [`${a}와 ${b}의 최대공약수 구하기`, [`${a}의 약수: ${divisors(a).join(', ')}`, `${b}의 약수: ${divisors(b).join(', ')}`, `둘 다에 있는 가장 큰 수는 ${g}`], [`${a}의 약수: ${divisors(a).join(', ')}`, `${b}의 약수: ${divisors(b).join(', ')}`, `둘 다에 있는 가장 큰 수는 ${z}`], 2, `둘 다에 있는 수는 ${c.join(', ')}이에요. 가장 큰 수는 ${g}예요.`, `약수를 모두 쓰고 둘 다에 있는 수 중 가장 큰 수를 골랐어요.`]; },
    u9(R) { const b = pick(R, [4, 5, 7]), a = pick(R, [1, 3]), k = 2;
      return [`우유 ${fr(a, b)} L를 ${k}명이 똑같이 나눌 때 한 명의 양 구하기`, [`식은 ${fr(a, b)} ÷ ${k}`, `${fr(a, b)} × ${fr(1, k)}로 바꿔요.`, `답은 ${fr(a, b * k)} L`], [`식은 ${fr(a, b)} × ${k}`, `위 숫자에 ${k}를 곱해요.`, `답은 ${fr(a * k, b)} L`], 0, `똑같이 나누는 거니까 ${k}로 나눠야 해요. 곱하면 처음보다 많아져요. 바른 답은 ${fr(a, b * k)} L예요.`, `똑같이 나누는 상황이라 나눗셈식이 맞고, ÷ ${k}는 × ${fr(1, k)}과 같아요.`]; },
    u10(R) { let a, b; do { a = ri(R, 2, 9); b = ri(R, 2, 9); } while (a * b < 10 || a * b % 10 === 0); const P = a * b;
      return [`0.${a} × 0.${b} 계산하기`, [`${a} × ${b} = ${P}`, `소수점 아래는 1자리 + 1자리 = 2자리`, `답은 ${F(P / 100)}`], [`${a} × ${b} = ${P}`, `소수점 아래는 1자리`, `답은 ${F(P / 10)}`], 1, `두 수 모두 소수점 아래가 1자리라서 답은 2자리예요. 바른 답은 ${F(P / 100)}이에요.`, `소수점 아래 자리 수를 더해서 2자리로 찍었어요.`]; }
  };
  const errOf = (R, unit) => { const [what, ok, bad, at, why, okWhy] = ERR[unit](R), fine = R() < 0.25, L = fine ? ok : bad, c = fine ? 3 : at, CH = ['①', '②', '③', '틀린 곳이 없어요'], tx = s => s.replace(/\{(\d+)\/(\d+)\}/g, '$1/$2');
    return { q: `누군가의 풀이예요. ${what}. 처음으로 틀린 줄을 골라요.`, inp: 'choice', choices: [...L.map((s, i) => `${CH[i]} ${s}`), CH[3]], ans: { c }, ansT: fine ? CH[3] : `${CH[c]} ${L[c]}`, model: fine ? `틀린 곳이 없어요. ${okWhy}` : `${CH[c]}이 틀렸어요. ${why}`, more: L.map((s, i) => `${CH[i]} ${s}`).join(' '), say: '바르게 풀면 이렇게 돼요. 누군가의 풀이와 한 줄씩 견줘 봐요.', fig: board(ok.map((s, i) => `${CH[i]} ${tx(s)}`)) }; };
  const THINK_UNITS = Object.keys(THINK);
  /* ---------- 🎯 집중 연습(겨울방학) 문제: 진도 문제(GEN)와 따로. item = {u:'u12', lv:'ccd', seed} 처럼 lv에 유형 코드 ----------
     원(u12): cpi 원주율 뜻 · ccd 지름→원주 · ccr 반지름→원주 · cdc 원주→지름 · cad 지름→넓이 · car 반지름→넓이 · cra 넓이→반지름
     비례(u15): rsh 생활 비례배분 · rmap 비례식 활용(레시피·축척) · rrev 비례배분 거꾸로
     나눗셈: u9 dnf 자연수÷분수 · u9 dff 분모가 다른 분수÷분수 · u10 drd 소수÷소수 몫 반올림 */
  const FOC = {
    u12: {
      cpi(R) { const d = pick(R, [2, 4, 5, 10, 20]), C = d * 314;
        if (R() < 0.5) return { t: 'cpi', q: `지름이 ${d}cm인 원의 둘레(원주)를 재었더니 ${F(C / 100)}cm였어요. 원주 ÷ 지름은 얼마일까요?`, easy: `원의 둘레가 지름의 몇 배인지 구하는 거예요.`,
          inp: 'dec', ans: { n: 314, d: 100 }, rule: 'any', ansT: '3.14', hint1: `${F(C / 100)} ÷ ${d}를 계산해요.`,
          steps: [{ fig: circleFig(`지름 ${d}cm`), say: `지름이 ${d}, 둘레가 ${F(C / 100)}인 원이에요.` }, { fig: board([`${F(C / 100)} ÷ ${d} = 3.14`, '원주 ÷ 지름 = 원주율']), say: `${F(C / 100)} ÷ ${d} = 3.14. 이 값을 원주율이라고 해요. 원은 크기가 달라도 늘 약 3.14예요 🎉` }] };
        const choices = ['약 2배', '약 3.14배', '약 4배'];
        return { t: 'cpi', q: `원의 크기가 달라도 원주(둘레)는 지름의 약 몇 배일까요?`, easy: `원주 ÷ 지름을 원주율이라고 해요.`, inp: 'choice', choices, ans: { c: 1 }, ansT: '약 3.14배', hint1: `지름 1cm짜리 원을 한 바퀴 굴리면 약 3.14cm를 가요.`,
          steps: [{ fig: circleFig('지름'), say: `지름의 길이를 실로 재서 원 둘레에 감아 보면 3번 하고 조금 더 감겨요.` }, { fig: board(['원주 ÷ 지름 = 약 3.14', '= 원주율']), say: `그래서 원주는 지름의 약 3.14배예요 🎉` }] }; },
      ccd(R) { const d = ri(R, 2, 20), C = d * 314;
        return { t: 'ccd', q: `지름이 ${d}cm인 원의 원주는 몇 cm일까요? (원주율 3.14)`, easy: `원의 둘레 길이를 구해요. 원주 = 지름 × 3.14예요.`, inp: 'dec', ans: { n: C, d: 100 }, rule: 'any', ansT: `${F(C / 100)}cm`, hint1: `원주 = 지름 × 3.14 → ${d} × 3.14`,
          steps: [{ fig: circleFig(`지름 ${d}cm`), say: `지름이 ${d}인 원이에요.` }, { fig: board([`${d} × 3.14 = ${F(C / 100)}`]), say: `${d} × 3.14 = ${F(C / 100)}. 원주는 ${F(C / 100)}cm 🎉` }] }; },
      ccr(R) { const r = ri(R, 2, 12), C = r * 2 * 314;
        return { t: 'ccr', q: `반지름이 ${r}cm인 원의 원주는 몇 cm일까요? (원주율 3.14)`, easy: `반지름을 2배 하면 지름이에요. 원주 = 지름 × 3.14예요.`, inp: 'dec', ans: { n: C, d: 100 }, rule: 'any', ansT: `${F(C / 100)}cm`, hint1: `먼저 지름 = ${r} × 2 = ${r * 2}. 그다음 × 3.14`,
          steps: [{ fig: circleFig(`${r}cm`), say: `반지름이 ${r}이니 지름은 ${r} × 2 = ${r * 2}예요. ×2를 빠뜨리지 않아요!` }, { fig: board([`${r} × 2 × 3.14`, `= ${r * 2} × 3.14`, `= ${F(C / 100)}`]), say: `${r * 2} × 3.14 = ${F(C / 100)}. 원주는 ${F(C / 100)}cm 🎉` }] }; },
      cdc(R) { const d = ri(R, 2, 20), C = d * 314;
        return { t: 'cdc', q: `원주가 ${F(C / 100)}cm인 원의 지름은 몇 cm일까요? (원주율 3.14)`, easy: `원주 = 지름 × 3.14를 거꾸로 써서 지름을 찾아요.`, inp: 'dec', ans: { n: d, d: 1 }, rule: 'any', ansT: `${d}cm`, hint1: `지름 = 원주 ÷ 3.14 → ${F(C / 100)} ÷ 3.14`,
          steps: [{ fig: board([`지름 × 3.14 = ${F(C / 100)}`]), say: `지름에 3.14를 곱해서 ${F(C / 100)}가 됐어요.` }, { fig: board([`지름 = ${F(C / 100)} ÷ 3.14 = ${d}`]), say: `거꾸로 3.14로 나누면 ${d}. 지름은 ${d}cm 🎉` }] }; },
      cad(R) { const r = ri(R, 2, 10), d = r * 2, A = r * r * 314;
        return { t: 'cad', q: `지름이 ${d}cm인 원의 넓이는 몇 cm²일까요? (원주율 3.14)`, easy: `넓이는 반지름으로 구해요. 지름을 반으로 나누면 반지름이에요.`, inp: 'dec', ans: { n: A, d: 100 }, rule: 'any', ansT: `${F(A / 100)}cm²`, hint1: `반지름 = ${d} ÷ 2 = ${r}. 넓이 = 반지름 × 반지름 × 3.14`,
          steps: [{ fig: circleFig(`지름 ${d}cm`, true), say: `지름이 ${d}이니 반지름은 ${r}이에요.` }, { fig: board([`${r} × ${r} × 3.14`, `= ${r * r} × 3.14`, `= ${F(A / 100)}`]), say: `${r} × ${r} × 3.14 = ${F(A / 100)}. 넓이는 ${F(A / 100)}cm² 🎉` }] }; },
      car(R) { const r = ri(R, 2, 10), A = r * r * 314;
        return { t: 'car', q: `반지름이 ${r}cm인 원의 넓이는 몇 cm²일까요? (원주율 3.14)`, easy: `원 안을 채운 크기를 구해요. 반지름 × 반지름 × 3.14예요.`, inp: 'dec', ans: { n: A, d: 100 }, rule: 'any', ansT: `${F(A / 100)}cm²`, hint1: `원의 넓이 = 반지름 × 반지름 × 3.14`,
          steps: [{ fig: circleFig(`${r}cm`, true), say: `반지름이 ${r}인 원이에요.` }, { fig: board([`${r} × ${r} × 3.14`, `= ${r * r} × 3.14`, `= ${F(A / 100)}`]), say: `${r} × ${r} = ${r * r}. 거기에 3.14를 곱하면 ${F(A / 100)} 🎉` }] }; },
      cra(R) { const r = ri(R, 2, 10), A = r * r * 314;
        return { t: 'cra', q: `넓이가 ${F(A / 100)}cm²인 원의 반지름은 몇 cm일까요? (원주율 3.14)`, easy: `반지름 × 반지름 × 3.14 = ${F(A / 100)}이 되는 반지름을 찾아요.`, inp: 'int', ans: { n: r, d: 1 }, rule: 'int', ansT: `${r}cm`, hint1: `${F(A / 100)} ÷ 3.14 = ${r * r}. 같은 수를 두 번 곱해서 ${r * r}이 되는 수는?`,
          steps: [{ fig: board([`반지름 × 반지름 × 3.14 = ${F(A / 100)}`, `반지름 × 반지름 = ${r * r}`]), say: `3.14로 나누면 반지름 × 반지름 = ${r * r}이에요.` }, { fig: board([`${r} × ${r} = ${r * r}`]), say: `${r} × ${r} = ${r * r}. 반지름은 ${r}cm 🎉` }] }; }
    },
    u15: {
      rsh(R) { const ctx = pick(R, [['용돈', '원', 1000], ['끈', 'cm', 10], ['쿠키', '개', 1], ['물', 'mL', 50]]), [a, b] = pick(R, [[2, 3], [3, 5], [1, 4], [3, 4], [2, 5], [4, 5]]), k = ri(R, 2, 9) * ctx[2], T = (a + b) * k, first = R() < 0.5, ans = (first ? a : b) * k;
        return { t: 'rsh', q: `${ctx[0]} ${T}${ctx[1]}를 언니와 나 둘이 ${a} : ${b}로 나누어 가져요. ${first ? '언니' : '내'}가 가지는 ${ctx[0]}은 몇 ${ctx[1]}일까요?`, easy: `전체를 ${a + b}묶음으로 나눠서 언니가 ${a}묶음, 내가 ${b}묶음 가져요.`,
          inp: 'int', ans: { n: ans, d: 1 }, rule: 'int', ansT: `${ans}${ctx[1]}`, hint1: `한 묶음 = ${T} ÷ ${a + b}. 그다음 × ${first ? a : b}`,
          steps: [{ fig: bars([{ n: a + b, f: 'a'.repeat(a) + 'b'.repeat(b) }]), say: `전체를 ${a + b}묶음으로 나누면 한 묶음은 ${T} ÷ ${a + b} = ${k}예요.` }, { fig: board([`${T} × ${a + b === 0 ? 1 : ''}${first ? a : b}/${a + b}`, `= ${k} × ${first ? a : b} = ${ans}`]), say: `${first ? '언니' : '나'}는 ${first ? a : b}묶음이니까 ${ans}${ctx[1]} 🎉` }] }; },
      rmap(R) { if (R() < 0.5) { const [a, b] = pick(R, [[4, 1], [5, 2], [3, 1], [2, 1], [5, 3]]), u = pick(R, [50, 100, 20]), k = ri(R, 2, 5), A = a * u, B = b * u, ans = B * k;
          return { t: 'rmap', q: `쿠키를 만들 때 밀가루 ${A}g에 설탕 ${B}g을 넣어요. 밀가루를 ${A * k}g 넣으면 설탕은 몇 g 넣어야 할까요?`, easy: `밀가루와 설탕의 비 ${A} : ${B}를 똑같이 유지해요. 비례식 ${A} : ${B} = ${A * k} : □`,
            inp: 'int', ans: { n: ans, d: 1 }, rule: 'int', ansT: `${ans}g`, hint1: `${A} : ${B} = ${A * k} : □. 외항의 곱 = 내항의 곱 → ${A} × □ = ${B} × ${A * k}`,
            steps: [{ fig: board([`${A} : ${B} = ${A * k} : □`]), say: `밀가루가 ${k}배가 됐어요.` }, { fig: board([`${A} × □ = ${B} × ${A * k}`, `□ = ${B * A * k} ÷ ${A} = ${ans}`]), say: `바깥 곱과 안쪽 곱이 같아요. □ = ${ans}. 설탕 ${ans}g 🎉` }] }; }
        const s = pick(R, [1000, 5000, 10000, 20000]), cm = ri(R, 2, 9), real = s * cm / 100, km = real / 1000;
        const ansN = Math.round(real * 100), ansT = real >= 1000 ? `${F(km)}km` : `${F(real)}m`;
        return { t: 'rmap', q: `축척이 1 : ${s}인 지도에서 ${cm}cm는 실제로 몇 m일까요?`, easy: `지도의 1cm가 실제로는 ${s}cm라는 뜻이에요. 비례식 1 : ${s} = ${cm} : □`,
          inp: 'dec', ans: { n: ansN, d: 100 }, rule: 'any', ansT: `${F(real)}m`, hint1: `${cm} × ${s} = ${cm * s}cm. 100cm = 1m이니 ÷ 100`,
          steps: [{ fig: board([`1 : ${s} = ${cm} : □`, `□ = ${cm} × ${s} = ${cm * s}cm`]), say: `지도 ${cm}cm는 실제로 ${cm * s}cm예요.` }, { fig: board([`${cm * s}cm = ${F(real)}m`]), say: `100으로 나누면 ${F(real)}m${real >= 1000 ? ` (= ${ansT})` : ''} 🎉` }] }; },
      rrev(R) { const [a, b] = pick(R, [[2, 3], [3, 2], [3, 5], [1, 3], [4, 3], [2, 5]]), k = ri(R, 2, 9), A = a * k, T = (a + b) * k;
        return { t: 'rrev', q: `구슬을 형과 동생이 ${a} : ${b}로 나누었더니 형이 ${A}개를 가졌어요. 구슬은 모두 몇 개였을까요?`, easy: `형의 ${a}묶음이 ${A}개예요. 한 묶음이 몇 개인지 먼저 구해요.`,
          inp: 'int', ans: { n: T, d: 1 }, rule: 'int', ansT: `${T}개`, hint1: `한 묶음 = ${A} ÷ ${a} = ${k}. 전체는 ${a + b}묶음`,
          steps: [{ fig: bars([{ n: a + b, f: 'a'.repeat(a) + 'b'.repeat(b) }]), say: `형 ${a}묶음이 ${A}개 → 한 묶음은 ${k}개예요.` }, { fig: board([`${k} × ${a + b} = ${T}`]), say: `전체 ${a + b}묶음이니 ${T}개 🎉` }] }; }
    },
    u9: {
      dnf(R) { const k = ri(R, 2, 9), b = pick(R, [2, 3, 4, 5, 6]), a = pick(R, [1, 1, 2, 3].filter(x => x < b && gcd(x, b) === 1)), N = k * b, D = a, g = gcd(N, D), rn = N / g, rd = D / g;
        return { t: 'dnf', q: `${k} ÷ ${fr(a, b)} = ?`, easy: `${k} 안에 ${fr(a, b)}이 몇 번 들어가는지 묻는 거예요.`, inp: 'mixed', ans: { n: N, d: D }, rule: 'any', ansT: rd === 1 ? `${rn}` : fracAns(rn, rd), hint1: `나누는 분수를 뒤집어 곱해요. ${k} × ${fr(b, a)}`,
          steps: [{ fig: board([`${k} ÷ ${a}/${b}`, `= ${k} × ${b}/${a}`]), say: `÷ ${fr(a, b)}은 × ${fr(b, a)}과 같아요.` }, { fig: board([`= ${N}/${D}`, rd === 1 ? `= ${rn}` : `= ${rn}/${rd}`]), say: `${k} × ${b} = ${N}, 분모는 ${a}. 답은 ${rd === 1 ? rn : fr(rn, rd)} 🎉` }] }; },
      dff(R) { for (let i = 0; i < 20; i++) { const p = GEN.u9(R, 'hard'); if (p.t === 'fDivF2') { p.t = 'dff'; return p; } } return GEN.u9(R, 'hard'); }
    },
    u10: {
      drd(R) { let a, b, q; do { a = ri(R, 11, 99); b = ri(R, 3, 9); q = a / b; } while (Number.isInteger(q * 100));
        const place = R() < 0.6 ? 1 : 2, m = 10 ** place, ans = Math.round(q * m), word = place === 1 ? '소수 첫째' : '소수 둘째';
        return { t: 'drd', q: `${F(a / 10)} ÷ ${F(b / 10)}의 몫을 반올림하여 ${word} 자리까지 나타내면?`, easy: `나눗셈을 한 자리 더 해서, 그 자리 숫자로 반올림해요.`, inp: 'dec', ans: { n: ans, d: m }, rule: 'any', ansT: F(ans / m), hint1: `${F(a / 10)} ÷ ${F(b / 10)} = ${a} ÷ ${b} = ${q.toFixed(place + 1)}… → ${word} 자리 아래 숫자를 보고 반올림`,
          steps: [{ fig: board([`${F(a / 10)} ÷ ${F(b / 10)}`, `= ${a} ÷ ${b}`, `= ${q.toFixed(place + 2)}…`]), say: `두 수에 10을 곱해도 몫은 같아요. ${a} ÷ ${b} = ${q.toFixed(place + 2)}…` }, { fig: board([`${q.toFixed(place + 1)} → ${F(ans / m)}`]), say: `${word} 자리 바로 아래 숫자가 ${String(q.toFixed(place + 1)).slice(-1)}${+String(q.toFixed(place + 1)).slice(-1) >= 5 ? '라서 올려요' : '라서 버려요'}. 답은 ${F(ans / m)} 🎉` }] }; }
    }
  };
  // 집중 연습 설명 쓰기(생각 문제 칸 그대로, th: 2)
  const THINK_F = {
    u12(R) { if (R() < 0.5) { const r = ri(R, 2, 9);
        return { q: `반지름이 ${r}cm인 원의 넓이를 구하는 방법을 순서대로 한두 문장으로 써 보세요.`, inp: 'none', ansT: '', model: `원을 잘게 잘라 붙이면 가로는 원주의 반(반지름 × 3.14), 세로는 반지름인 직사각형이 돼요. 그래서 넓이는 반지름 × 반지름 × 3.14 = ${r} × ${r} × 3.14 = ${F(r * r * 3.14)}cm²예요.`, fig: circleFig(`${r}cm`, true) }; }
      const d = ri(R, 2, 12);
      return { q: `지름이 ${d}cm인 원의 원주를 구하는 방법과 그렇게 구하는 까닭을 한두 문장으로 써 보세요.`, inp: 'none', ansT: '', model: `원주는 늘 지름의 약 3.14배(원주율)예요. 그래서 원주 = 지름 × 3.14 = ${d} × 3.14 = ${F(d * 3.14)}cm예요.`, fig: circleFig(`지름 ${d}cm`) }; },
    u15(R) { const [a, b] = pick(R, [[2, 3], [3, 5], [1, 4]]), k = ri(R, 2, 6), T = (a + b) * k;
      return { q: `${T}을 ${a} : ${b}로 비례배분하는 방법을 한두 문장으로 써 보세요.`, inp: 'none', ansT: '', model: `전체를 ${a} + ${b} = ${a + b}묶음으로 나누면 한 묶음은 ${T} ÷ ${a + b} = ${k}예요. 그래서 ${k} × ${a} = ${a * k}, ${k} × ${b} = ${b * k}로 나눠요.`, fig: bars([{ n: a + b, f: 'a'.repeat(a) + 'b'.repeat(b) }]) }; },
    u10(R) { const a = ri(R, 11, 49), b = pick(R, [3, 7, 9]);
      return { q: `${F(a / 10)} ÷ ${F(b / 10)}의 몫을 반올림하여 소수 첫째 자리까지 나타내는 방법을 한두 문장으로 써 보세요.`, inp: 'none', ansT: '', model: `몫을 소수 둘째 자리까지 구해요(${(a / b).toFixed(2)}…). 둘째 자리 숫자가 5 이상이면 올리고 4 이하면 버려서 ${(Math.round(a / b * 10) / 10).toFixed(1)}이 돼요.`, fig: board([`${a} ÷ ${b} = ${(a / b).toFixed(2)}…`]) }; },
    u9(R) { const k = ri(R, 2, 5), m = pick(R, [2, 3, 4]);
      return { q: `${k} ÷ ${fr(1, m)} = ${k * m}이에요. 나눴는데 왜 더 커졌는지 한두 문장으로 써 보세요.`, inp: 'none', ansT: '', model: `÷${fr(1, m)}은 '${fr(1, m)}이 몇 번 들어가나'를 묻는 거예요. 1에 ${m}번 들어가니 ${k}에는 ${k * m}번 들어가요.`, fig: board([`1 = ${fr(1, m)} × ${m}`]) }; }
  };

  function think(unit, seed, th) {
    const R = rng((seed ^ 0x7a1c3) >>> 0), e = th === 1 && ERR[unit] && rng((seed ^ 0x5e21d) >>> 0)() < 0.5 ? errOf(R, unit) : (th === 2 && THINK_F[unit] ? THINK_F : THINK)[unit](R);
    e.q = josa(e.q); e.model = josa(e.model); // 숫자 뒤 조사(6이/4가)를 글 자체에서 바로잡음(기록·보호자 화면도 같은 글)
    return { t: 'think', q: e.q, easy: '답만 쓰는 게 아니라, 왜 그런지 내 말로 써 보는 문제예요. 종이에 먼저 쓰고 앱 칸에 옮겨 써요.', inp: e.inp, choices: e.choices, ans: e.ans, rule: e.rule || 'any', ansT: e.ansT,
      hint1: '그림으로 그려 보거나, 쉬운 숫자로 바꿔서 생각해 봐요.', steps: [{ fig: e.fig, say: e.say || e.model }], th: { model: e.model, ...(e.more ? { more: e.more } : {}), auto: e.inp === 'choice' ? 'choice' : e.inp === 'none' ? null : 'ans' } };
  }
  /* ---------- 문장제: 구하는 것(askQ)·조건(cond) 구간. 앱은 정답 확인 뒤에 색으로 표시, 연습지는 "구하는 것" 칸 ---------- */
  const WORD = { 'u1.meaning': 1, 'u7.bus': 1, 'u9.nDivN': 1, 'u11.tri': 1, 'u11.quad': 1, 'u11.line': 1, 'u11.iso': 1, 'u12.rect': 1, 'u12.par': 1, 'u12.tri': 1, 'u12.circle': 1, 'u12.trap': 1, 'u13.vol': 1, 'u13.cubeV': 1, 'u13.cubeS': 1, 'u13.surf': 1, 'u14.ratio': 1, 'u14.pct': 1, 'u15.share': 1, 'u16.max': 1, 'u16.count': 1, 'u16.len': 1 };
  function wordMark(p) {
    if (!WORD[`${p.u}.${p.t}`]) return;
    const q = p.q;
    let ask = '';
    const m1 = q.match(/[^\s.)]*의 (?:넓이|부피|겉넓이)는[^?]*\?/), m2 = q.match(/한 명이 먹는 양은\?/);
    if (m1) ask = m1[0]; else if (m2) ask = m2[0];
    else { const ms = q.match(/[^.?)]*\?/g); ask = ms ? ms[ms.length - 1].trim() : ''; }
    const before = ask ? q.slice(0, q.lastIndexOf(ask)) : q;
    const cond = [...new Set((before.match(/\([^)]*%[^)]*\)|(?:똑같이 )?\d+(?:\.\d+)?\s?(?:°|cm|개|명|%|분마다|조각으로|조각을|시에)|\d+ : \d+|[^\s,]*(?:삼각형|사각형|평행사변형|사다리꼴|직사각형|정육면체|직육면체|원)(?=의|에서|이|에)/g) || []))].filter(Boolean);
    p.askQ = ask; p.cond = cond;
  }
  // 문제 글에 표시: 구하는 것(⟪⟫) → <mark class="qa">, 조건(⟨⟩) → <mark class="qc">
  function marked(p) {
    let q = p.q;
    if (p.askQ && q.includes(p.askQ)) q = q.replace(p.askQ, '⟪' + p.askQ + '⟫');
    (p.cond || []).forEach(c => { const i = q.indexOf(c); if (i >= 0 && !/⟪[^⟫]*$/.test(q.slice(0, i))) q = q.slice(0, i) + '⟨' + c + '⟩' + q.slice(i + c.length); });
    return html(q).replace(/⟪/g, '<mark class="qa">').replace(/⟫/g, '</mark>').replace(/⟨/g, '<mark class="qc">').replace(/⟩/g, '</mark>');
  }
  // 답 형식 안내(문제 아래 작은 글씨)
  function fmtOf(p) {
    if (p.th) return p.inp === 'choice' ? '고른 뒤 까닭을 써요' : p.inp === 'none' ? '말이나 그림으로 설명해요' : '바르게 고친 답을 쓰고 까닭을 써요';
    if (p.inp === 'choice') return '알맞은 것을 골라요';
    if (p.rule === 'reduced') return '기약분수로 답해요';
    if (p.rule === 'improper') return '가분수로 답해요';
    if (p.rule === 'mixed') return '대분수로 답해요';
    if (p.inp === 'dec') return p.rule === 'dec' ? '소수로 답해요' : '수로 답해요 · 소수도 돼요';
    if (p.inp === 'int') return '자연수로 답해요';
    return p.inp === 'mixed' ? '분수로 답해요 · 대분수나 자연수도 돼요' : '분수로 답해요';
  }
  /* ---------- 문장 틀 (12/21~, 같은 틀에 숫자만 바뀌어 틀을 외우는 것을 막기) ----------
     숫자·정답·힌트·그림 풀이는 생성기가 그대로 만들고, 문제 글(q)만 생활 장면 틀 중에서 고른다.
     원래 문장도 후보 0번으로 남긴다. 틀은 문제 씨앗과 다른 난수로 골라 기존 문제의 숫자는 바뀌지 않는다.
     $F1·$F2(분수), $M(대분수), $I(가분수), $S(소수), $F(분수) 자리에 생성기 값(p.v)이 들어간다. c: 그 틀을 쓸 수 있는 조건 */
  const TPL = {
    u4: {
      add: [
        '물통에 물이 $F1 L 있어요. $F2 L를 더 부으면 모두 몇 L일까요?',
        '아침에 $F1 km, 저녁에 $F2 km를 달렸어요. 모두 몇 km일까요?',
        '밀가루 $F1 kg과 설탕 $F2 kg을 섞었어요. 모두 몇 kg일까요?',
        '리본 $F1 m와 $F2 m를 겹치지 않게 이었어요. 모두 몇 m일까요?',
        '피자를 $F1판 먹고 $F2판을 더 먹었어요. 모두 몇 판을 먹었을까요?',
        { s: '용돈의 $F1로 책을, $F2로 간식을 샀어요. 쓴 돈은 용돈의 얼마일까요?', c: v => v.le1 },
        { s: '숙제를 어제 전체의 $F1, 오늘 $F2만큼 했어요. 모두 전체의 얼마일까요?', c: v => v.le1 }],
      sub: [
        '주스 $F1 L 중에서 $F2 L를 마셨어요. 남은 주스는 몇 L일까요?',
        '끈 $F1 m에서 $F2 m를 잘라 썼어요. 남은 끈은 몇 m일까요?',
        '공원까지 $F1 km예요. $F2 km를 걸었다면 몇 km 남았을까요?',
        '쌀 $F1 kg 중에서 $F2 kg으로 밥을 했어요. 남은 쌀은 몇 kg일까요?',
        '우유 $F1 L 중 $F2 L를 컵에 따랐어요. 남은 우유는 몇 L일까요?',
        '운동장 트랙 $F1 km 중 $F2 km를 걸었어요. 몇 km 남았을까요?'] },
    u5: {
      toImp: [
        '리본이 $M m 있어요. 이 길이를 [[가분수]]로 나타내면 몇 m일까요?',
        '물을 $M L 마셨어요. 마신 양을 [[가분수]]로 나타내면?',
        '케이크가 $M개 남았어요. 남은 케이크를 [[가분수]]로 나타내면?',
        '요리에 밀가루가 $M컵 필요해요. [[가분수]]로 나타내면 몇 컵일까요?'],
      toMix: [
        '피자가 $I판만큼 있어요. [[대분수]]로 나타내면 몇 판일까요?',
        '우유 $I L를 [[대분수]]로 나타내면 몇 L일까요?',
        '끈 $I m를 [[대분수]]로 바꾸어 쓰면 몇 m일까요?',
        '자전거 기록이 $I km로 나왔어요. [[대분수]]로 바꾸면 몇 km일까요?'] },
    u6: {
      d2f: [
        '주스 $S L를 [[분수]]로 나타내면 몇 L일까요?',
        '끈 $S m를 [[분수]]로 나타내면 몇 m일까요?',
        '설탕 $S kg을 [[분수]]로 쓰면 몇 kg일까요?',
        '달리기에서 $S km를 뛰었어요. 뛴 거리를 [[분수]]로 나타내면?'],
      f2d: [
        '물 $F L를 [[소수]]로 나타내면 몇 L일까요?',
        '리본 $F m를 [[소수]]로 쓰면 몇 m일까요?',
        '밀가루 $F kg을 [[소수]]로 나타내면 몇 kg일까요?',
        '$F km를 걸었어요. 걸은 거리를 [[소수]]로 쓰면 몇 km일까요?'] }
  };
  function tplApply(p, unit, seed, force) {
    const L = TPL[unit] && TPL[unit][p.t]; if (!L || !p.v) return p;
    const ok = L.filter(x => typeof x === 'string' || !x.c || x.c(p.v));
    const k = force != null ? force : Math.floor(rng((seed ^ 0x7a11c3) >>> 0)() * (ok.length + 1)); // 0 = 원래 문장
    p.tpl = k; if (!k || !ok[k - 1]) return p;
    p.q = (typeof ok[k - 1] === 'string' ? ok[k - 1] : ok[k - 1].s).replace(/\$(F1|F2|M|I|S|F)/g, (_, n) => p.v[n]);
    return p;
  }
  function make(unit, lv, seed, es, th) {
    if (th && (th === 2 ? THINK_F[unit] : THINK[unit])) { const e = think(unit, seed, th); e.u = unit; e.lv = lv; e.seed = seed; return e; }
    if (es) { const e = essay(unit, seed, es); e.u = unit; e.lv = lv; e.seed = seed; return e; }
    const R = rng(seed);
    const p = FOC[unit] && FOC[unit][lv] ? FOC[unit][lv](R) : GEN[unit](R, lv);
    p.u = unit; p.lv = lv; p.seed = seed;
    if (!(FOC[unit] && FOC[unit][lv])) tplApply(p, unit, seed);
    wordMark(p);
    return p;
  }

  /* ---------- 채점 ---------- */
  // v: {w,n,d} | {x:'0.25'} | {c}
  function toRat(p, v) {
    if (p.inp === 'choice') return null;
    if (p.inp === 'dec' || p.inp === 'int') {
      const s = String(v.x || '').trim(); if (!/^\d*\.?\d+$|^\d+\.?$/.test(s)) return null;
      const [i, f = ''] = s.split('.'); const d = 10 ** f.length; return { n: Number(i || 0) * d + Number(f || 0), d, dec: f.length > 0 };
    }
    const w = Number(v.w || 0), n = Number(v.n), d = Number(v.d);
    if ((v.n === '' || v.n == null) && (v.d === '' || v.d == null) && w > 0) return { n: w, d: 1, w, nn: 0, dd: 1 };
    if (!d || isNaN(n) || isNaN(d) || v.n === '' || v.d === '') return null;
    return { n: w * d + n, d, w, nn: n, dd: d };
  }
  function check(p, v) {
    if (p.inp === 'choice') return { ok: v.c === p.ans.c };
    const r = toRat(p, v); if (!r) return { ok: false, empty: true };
    const same = r.n * p.ans.d === p.ans.n * r.d;
    if (!same) return { ok: false };
    // 문제가 형식(기약분수·가분수·대분수)을 정한 경우만 형식까지 본다. 값은 맞지만 형식이 다르면 오답 + 부드러운 안내(near)
    // 문제가 형식(기약분수·가분수·대분수)을 정했는데 값만 맞은 경우: 정답(혼자 맞힘)으로 치고 형식만 안내(fixed)
    if (p.rule === 'reduced' && gcd(r.nn, r.dd) !== 1) return { ok: true, fixed: true, note: `이 문제는 끝까지 [[약분]]해서 [[기약분수]]로 써요.` };
    if (p.rule === 'improper' && (r.w > 0)) return { ok: true, fixed: true, note: `이 문제는 [[가분수]]로 써요. 통째 막대 칸은 비우고 조각을 모두 세어요.` };
    if (p.rule === 'mixed' && !(r.w > 0 && r.nn < r.dd && r.nn > 0)) return { ok: true, fixed: true, note: `이 문제는 [[대분수]]로 써요. 통째 막대 개수를 왼쪽 칸에 써요.` };
    if (p.rule === 'dec' && p.inp === 'dec' && !r.dec && r.n % r.d !== 0) return { ok: false };
    // 형식을 정하지 않은 문제: 값이 같으면 모두 정답(약분 안 한 분수, 대분수↔가분수). 점수는 그대로, 더 간단한 꼴만 한 줄 안내
    let note = '', fixed = false;
    if (r.nn !== undefined && r.nn > 0) {
      const g = gcd(r.nn, r.dd), W = r.w || 0, n2 = r.nn / g, d2 = r.dd / g;
      if (g > 1) { fixed = true; note = `[[약분]]하면 ${W ? `{${W} ${n2}/${d2}}` : n2 % d2 === 0 ? n2 / d2 : `{${n2}/${d2}}`}이에요.`; }
      else if (!W && r.nn > r.dd) note = `[[대분수]]로 쓰면 ${r.nn % r.dd ? `{${Math.floor(r.nn / r.dd)} ${r.nn % r.dd}/${r.dd}}` : r.nn / r.dd}이에요.`;
    }
    return { ok: true, note, fixed };
  }

  return { TPL, tplApply, rng, hash, gcd, lcm, html, speech, bars, pizzas, grid, multiples, UNITS, LATER, GLOSS, make, check, fmtOf, marked, josaOf, THINK_UNITS, FOCUS_TYPES: Object.fromEntries(Object.entries(FOC).map(([u, o]) => [u, Object.keys(o)])), THINK_F_UNITS: Object.keys(THINK_F) };
})();
