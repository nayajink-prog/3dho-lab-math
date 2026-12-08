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
        const ms = Array.from({ length: Math.min(8, Math.floor((lim - 1) / k)) }, (_, i) => k * (i + 1));
        return { t: 'mul', q: `${k}의 [[배수]] 중에서 ${lim}보다 작은 가장 큰 수는?`, easy: `${k}, ${k * 2}, ${k * 3}…처럼 ${k}씩 커지는 수 중에서 ${lim}을 넘지 않는 가장 큰 수를 찾아요.`,
          inp: 'int', ans: { n: top, d: 1 }, rule: 'int', ansT: `${top}`, hint1: `${k}씩 계속 더해 보세요. ${lim}을 넘기 바로 전 수가 답이에요.`,
          steps: [{ fig: chipRows([{ lab: `${k}의 배수`, nums: ms.slice(-6) }]), say: `${k}의 배수는 ${k}씩 커져요.` }, { fig: chipRows([{ lab: `${k}의 배수`, nums: ms.slice(-6), hit: [top] }]), say: `${top} 다음은 ${top + k}인데 ${lim}보다 커요. 그래서 답은 ${top} 🎉` }] };
      }
      if (lv === 'mid') {
        const g = pick(R, [2, 3, 4, 5, 6]); let x, y; do { x = ri(R, 2, 6); y = ri(R, 2, 7); } while (x === y || gcd(x, y) !== 1);
        const a = g * x, b = g * y, da = divisors(a), db = divisors(b), common = da.filter(v => db.includes(v));
        return { t: 'gcd', q: `${a}과 ${b}의 [[최대공약수]]는?`, easy: `${a}도 나누고 ${b}도 나누는 수 중에서 가장 큰 수를 찾는 거예요.`,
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
      return { t: 'fDivF2', q: `{${a}/${b}} ÷ {${c}/${d}} = ?`, easy: `{${a}/${b}} 안에 {${c}/${d}}이 몇 번 들어가는지 묻는 거예요.`,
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
        steps: [{ fig: band([{ lab: '안경', p: Math.round(pct) }, { lab: '안 씀', p: 100 - Math.round(pct) }]), say: `${tot}명 중 ${part}명이에요.` }, { fig: board([`${part} ÷ ${tot} = ${F(part / tot)}`, `${F(part / tot)} × 100 = ${F(pct)}`]), say: `${part} ÷ ${tot} = ${F(part / tot)}. 100을 곱하면 ${F(pct)}. 답은 ${F(pct)}퍼센트 🎉` }] };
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
