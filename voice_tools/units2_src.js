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
    if (extra) { b += `<line x1="${cx}" y1="${cy}" x2="${cx - 100}" y2="${cy}" class="ln"/><text x="${cx - 50}" y="${cy - 14}" text-anchor="middle" class="lb">${extra}</text>`; }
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
    return svg(175, '직육면체 그림', `<polygon points="${x},${y} ${x + w},${y} ${x + w + dx},${y + dy} ${x + dx},${y + dy}" class="cb" style="stroke:#5b3a1e;stroke-width:1.4"/><polygon points="${x + w},${y} ${x + w + dx},${y + dy} ${x + w + dx},${y + dy + h} ${x + w},${y + h}" class="ce" style="stroke:#5b3a1e;stroke-width:1.4"/><rect x="${x}" y="${y}" width="${w}" height="${h}" class="ca"/>
      <text x="${x + w / 2}" y="${y + h + 22}" text-anchor="middle" class="lb">${aT}</text><text x="${x + w + dx / 2 + 14}" y="${y + h + dy / 2 + 16}" text-anchor="start" class="lb">${bT}</text><text x="${x - 8}" y="${y + h / 2 + 6}" text-anchor="end" class="lb">${cT}</text>`);
  }
  // 띠그래프 parts [{lab, p}] (합 100)
  function band(parts, totalT) {
    let x = 20, b = '';
    parts.forEach((q, i) => { const w = 300 * q.p / 100; b += `<rect x="${x.toFixed(1)}" y="12" width="${w.toFixed(1)}" height="44" class="${['ca', 'cb', 'ce', 'cx'][i % 4]}"/><text x="${(x + w / 2).toFixed(1)}" y="32" text-anchor="middle" class="num" style="font-size:13px">${q.lab}</text><text x="${(x + w / 2).toFixed(1)}" y="50" text-anchor="middle" class="num" style="font-size:13px">${q.p}%</text>`; x += w; });
    if (totalT) b += `<text x="170" y="82" text-anchor="middle" class="lb" style="font-size:15px">${totalT}</text>`;
    return svg(totalT ? 92 : 66, '띠그래프', b);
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
