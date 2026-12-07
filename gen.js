/* 3Dho LAB 수학 — 문제 생성기와 그림 (분수 6단원)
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
      .replace(/[🎉🍫🍕🍞✨👍💡🔍✂️➕➖🟰]/gu, '')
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

  /* ---------- 단원 ---------- */
  const UNITS = [
    { id: 'u1', no: 1, title: '분수의 뜻과 크기 비교', icon: '🍫', intro: '똑같이 나눈 조각 중 몇 조각인지 나타낸 수가 [[분수]]예요.' },
    { id: 'u2', no: 2, title: '약분과 기약분수', icon: '🍫', intro: '칠한 양은 그대로 두고, 조각을 크게 다시 묶어요. 이걸 [[약분]]이라고 해요.' },
    { id: 'u3', no: 3, title: '통분', icon: '🍕', intro: '두 분수의 조각 크기를 똑같이 맞춰요. 이걸 [[통분]]이라고 해요.' },
    { id: 'u4', no: 4, title: '분모가 다른 덧셈·뺄셈', icon: '🍕', intro: '조각 크기를 똑같이 맞추면 더하고 뺄 수 있어요.' },
    { id: 'u5', no: 5, title: '대분수와 가분수', icon: '🍞', intro: '통째 막대 몇 개와 남은 조각으로 나타내요.' },
    { id: 'u6', no: 6, title: '소수와 분수', icon: '🍫', intro: '막대를 10조각으로 부러뜨리면 한 조각이 0.1이에요.' }
  ];
  const LATER = ['약수와 배수', '분수의 곱셈', '분수의 나눗셈', '소수의 곱셈·나눗셈', '각도와 삼각형·사각형', '넓이 (직사각형·삼각형·원)', '부피와 겉넓이', '비와 비율', '비례식과 비례배분', '그래프 (띠·원그래프)'];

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
      return { t: 'reduce', q: `{${a}/${b}}을 [[약분]]해서 [[기약분수]]로 나타내면?`, easy: `${b}조각 중 ${a}조각을, 조각을 크게 묶어서 더 간단한 분수로 바꿔 보자는 뜻이에요.`,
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
      return { t: 'lcd', q: `{${a}/${b}}과 {${c}/${d}}을 [[통분]]할 때, 가장 작은 [[공통분모]]는 얼마일까요?`, easy: `${b}조각짜리 막대와 ${d}조각짜리 막대를, 둘 다 똑같은 조각 수로 자르려면 가장 적게 몇 조각으로 자르면 될까?`,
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
      return { t: op === '+' ? 'add' : 'sub', q: `{${a}/${b}} ${sym} {${c}/${d}} = ?`, easy: op === '+' ? `막대 과자 {${a}/${b}}만큼이랑 {${c}/${d}}만큼을 합치면 얼마가 될까?` : `막대 과자 {${a}/${b}}만큼 있는데 {${c}/${d}}만큼 먹으면 얼마가 남을까?`,
        inp: 'mixed', ans: { n: N, d: L }, rule: 'any', ansT, hint1: sameD ? `조각 크기가 같으니 위 숫자끼리만 ${op === '+' ? '더해요' : '빼요'}. 아래 숫자는 그대로!` : `먼저 [[통분]]해서 조각 크기를 똑같이 맞춰요. 공통분모는 ${L}이에요.`, steps };
    },
    u5(R, lv) {
      const toImp = lv === 'easy' ? R() < 0.6 : R() < 0.5;
      const w = lv === 'hard' ? ri(R, 2, 3) : ri(R, 1, 2), d = ri(R, 2, lv === 'easy' ? 5 : 8), n = ri(R, 1, d - 1), N = w * d + n;
      const rows = []; for (let i = 0; i < w; i++) rows.push({ n: d, f: 'a'.repeat(d), lab: i === 0 ? `${w}개` : '' }); rows.push({ n: d, f: fill(d, n, 'b'), lab: [n, d] });
      if (toImp) return { t: 'toImp', q: `[[대분수]] {${w} ${n}/${d}}을 [[가분수]]로 나타내면?`, easy: `통째 막대 ${w}개와 {${n}/${d}}만큼이 있어요. 전부 ${d}조각짜리로 자르면 모두 몇 조각인지 세어 보자는 뜻이에요.`,
        inp: 'frac', ans: { n: N, d }, rule: 'improper', ansT: `{${N}/${d}}`, hint1: `통째 막대 1개는 ${d}조각이에요. 통째 ${w}개는 몇 조각일까요?`,
        steps: [{ fig: bars(rows), say: `{${w} ${n}/${d}}은 통째 막대 ${w}개와 ${d}조각 중 ${n}조각이에요.` }, { fig: bars(rows.map(r => ({ ...r, lab: '' }))), say: `통째 막대 하나는 ${d}조각. ${w}개면 ${w}×${d} = ${w * d}조각이에요.` }, { fig: bars(rows.map(r => ({ ...r, lab: '' }))), say: `남은 ${n}조각까지 더하면 ${w * d} + ${n} = ${N}조각. 그래서 {${N}/${d}} 🎉` }] };
      return { t: 'toMix', q: `[[가분수]] {${N}/${d}}을 [[대분수]]로 나타내면?`, easy: `${d}조각짜리 막대 조각이 ${N}개 있어요. ${d}조각씩 모아서 통째 막대가 몇 개 되고 몇 조각이 남는지 보자는 뜻이에요.`,
        inp: 'mixed', ans: { n: N, d }, rule: 'mixed', ansT: `{${w} ${n}/${d}}`, hint1: `${N}조각을 ${d}조각씩 묶어 봐요. ${N} ÷ ${d}의 몫이 통째 막대 수예요.`,
        steps: [{ fig: bars(rows.map(r => ({ ...r, lab: '' }))), say: `${d}조각짜리 조각이 모두 ${N}개 있어요.` }, { fig: bars(rows), say: `${d}조각씩 묶으면 통째 막대 ${w}개, 남는 조각은 ${n}개예요.` }, { fig: bars(rows), say: `통째 ${w}개와 {${n}/${d}} → {${w} ${n}/${d}} 🎉` }] };
    },
    u6(R, lv) {
      if (lv === 'easy') {
        const x = ri(R, 1, 9);
        if (R() < 0.5) return { t: 'd2f', q: `소수 0.${x}을 [[분수]]로 나타내면?`, easy: `막대 과자를 10조각으로 부러뜨린 것 중 ${x}조각이 0.${x}이에요. 분수로 써 보자는 뜻이에요.`, inp: 'frac', ans: { n: x, d: 10 }, rule: 'any', ansT: `{${x}/10}`, hint1: `0.1은 10조각 중 1조각이에요. 0.${x}은 10조각 중 몇 조각일까요?`,
          steps: [{ fig: bars([{ n: 10, f: 'a', lab: '0.1' }]), say: `막대를 10조각으로 부러뜨리면 한 조각이 0.1이에요.` }, { fig: bars([{ n: 10, f: fill(10, x), lab: `0.${x}` }]), say: `0.${x}은 그런 조각 ${x}개예요.` }, { fig: bars([{ n: 10, f: fill(10, x), lab: [x, 10] }]), say: `10조각 중 ${x}조각 → {${x}/10} 🎉` }] };
        return { t: 'f2d', q: `{${x}/10}을 [[소수]]로 나타내면?`, easy: `10조각 중 ${x}조각을 점(.)이 있는 수로 써 보자는 뜻이에요.`, inp: 'dec', ans: { n: x, d: 10 }, rule: 'dec', ansT: `0.${x}`, hint1: `10조각 중 1조각이 0.1이에요.`,
          steps: [{ fig: bars([{ n: 10, f: fill(10, x), lab: [x, 10] }]), say: `10조각 중 ${x}조각이에요.` }, { fig: bars([{ n: 10, f: fill(10, x), lab: `0.${x}` }]), say: `한 조각이 0.1이니까 ${x}조각은 0.${x} 🎉` }] };
      }
      if (lv === 'mid') {
        const d = pick(R, [2, 5]), n = coprimeUnder(R, d), m = 10 / d, x = n * m;
        return { t: 'f2d', q: `{${n}/${d}}을 [[소수]]로 나타내면?`, easy: `${d}조각 중 ${n}조각을, 10조각짜리 막대로 바꾸면 소수로 쓸 수 있어요.`, inp: 'dec', ans: { n: x, d: 10 }, rule: 'dec', ansT: `0.${x}`, hint1: `아래 숫자 ${d}를 10으로 만들려면 몇을 곱해야 할까요?`,
          steps: [{ fig: bars([{ n: d, f: fill(d, n), lab: [n, d] }]), say: `${d}조각 중 ${n}조각이에요.` }, { fig: bars([{ n: d, f: fill(d, n), lab: [n, d] }, { n: 10, f: fill(10, x), lab: [x, 10] }]), say: `한 조각을 ${m}조각으로 자르면 10조각 중 ${x}조각 → {${x}/10}` }, { fig: bars([{ n: 10, f: fill(10, x), lab: `0.${x}` }]), say: `10조각 중 ${x}조각은 0.${x} 🎉` }] };
      }
      const opt = pick(R, [[1, 4], [3, 4], [1, 20], [3, 20], [1, 25], [2, 25], [7, 20], [9, 25]]);
      const [n, d] = opt, k = n * 100 / d, s = (k / 100).toFixed(2);
      if (R() < 0.5) return { t: 'd2f', q: `소수 ${s}을 [[분수]]로 나타내면?`, easy: `초콜릿 판 100칸 중 ${k}칸이 ${s}이에요. 분수로 써 보자는 뜻이에요.`, inp: 'frac', ans: { n: k, d: 100 }, rule: 'any', ansT: `{${k}/100} = {${n}/${d}}`, hint1: `0.01은 100칸 중 1칸이에요. ${s}은 100칸 중 몇 칸일까요?`,
        steps: [{ fig: grid(k, `100칸 중 ${k}칸`), say: `초콜릿 판 100칸 중 1칸이 0.01이에요. ${s}은 ${k}칸이에요.` }, { fig: grid(k, `${k}칸 = 100분의 ${k}`), say: `100칸 중 ${k}칸 → {${k}/100}. [[약분]]하면 {${n}/${d}} 🎉` }] };
      return { t: 'f2d', q: `{${n}/${d}}을 [[소수]]로 나타내면?`, easy: `아래 숫자를 100으로 바꾸면 초콜릿 판 100칸 중 몇 칸인지 알 수 있어요.`, inp: 'dec', ans: { n: k, d: 100 }, rule: 'dec', ansT: s, hint1: `아래 숫자 ${d}에 몇을 곱하면 100이 될까요? 위에도 똑같이 곱해요.`,
        steps: [{ fig: grid(0, '100칸짜리 초콜릿 판'), say: `{${n}/${d}}의 아래 숫자를 100으로 만들어 볼게요. ${d}×${100 / d} = 100` }, { fig: grid(k, `100칸 중 ${k}칸`), say: `위에도 ${100 / d}를 곱하면 {${k}/100}. 초콜릿 판 100칸 중 ${k}칸이에요.` }, { fig: grid(k, s), say: `100칸 중 ${k}칸은 ${s} 🎉` }] };
    }
  };

  function make(unit, lv, seed) {
    const R = rng(seed);
    const p = GEN[unit](R, lv);
    p.u = unit; p.lv = lv; p.seed = seed;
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
    if (p.rule === 'reduced' && gcd(r.nn, r.dd) !== 1) return { ok: false, form: `값은 맞았어요! 그런데 아직 더 묶을 수 있어요. 끝까지 [[약분]]해 볼까요?` };
    if (p.rule === 'improper' && (r.w > 0)) return { ok: false, form: `값은 맞았어요! 통째 막대 칸은 비우고, 조각을 모두 세어서 [[가분수]]로 써 볼까요?` };
    if (p.rule === 'mixed' && !(r.w > 0 && r.nn < r.dd && r.nn > 0)) return { ok: false, form: `값은 맞았어요! 통째 막대 개수를 왼쪽 칸에 쓰는 [[대분수]]로 써 볼까요?` };
    if (p.rule === 'dec' && p.inp === 'dec' && !r.dec && r.n % r.d !== 0) return { ok: false };
    let note = '';
    if (p.rule === 'any' && r.nn !== undefined) {
      if (gcd(r.nn, r.dd) > 1 && r.nn > 0) note = '정답! [[약분]]해서 더 간단히 쓸 수도 있어요.';
      else if (!r.w && r.nn > r.dd) note = '정답! [[대분수]]로도 쓸 수 있어요.';
    }
    return { ok: true, note };
  }

  return { rng, hash, gcd, lcm, html, speech, bars, pizzas, grid, multiples, UNITS, LATER, GLOSS, make, check };
})();
