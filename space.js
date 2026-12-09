// 공간 탐색 구간이에요. startSpace(부모요소, { onEnd })로 열어요.
// onEnd(마지막 이미지)는 마지막 공간에 멈췄을 때 불려요. 나중에 다른 구간과 이어붙이는 자리예요.
function startSpace(parent, { onEnd } = {}) {
  const ENTRY = ['wet-sheet', 'overhead-ground', 'driftwood', 'left-behind', 'shoreline'];
  const STAGES = 4;    // [임시] 콜라주를 1단계로 세요. 그래서 고르는 횟수는 3번이에요.
  const WAIT = 5000;   // 스크롤하지 않으면 5초에 하나씩 나와요
  const FILL = 2600;   // [임시] 고른 이미지가 화면을 채우는 시간이에요
  const PAUSE = 1800;  // [임시] 채운 뒤 4개가 뜨기까지 기다리는 시간이에요
  const STEP = 700;    // [임시] 4개가 하나씩 뜨는 간격이에요
  const BASE = 'images/base.webp'; // 맨 처음 바탕에 깔리는 이미지예요
  // [임시] 창 크기예요(무대 너비에 대한 %). 순서는 매번 섞이고, 자리는 매번 새로 정해져요.
  const SIZES5 = [13, 19, 26, 35, 46];
  const SIZES4 = [12, 18, 25, 33];
  const OVERLAP = 0.2; // [임시] 창끼리 겹쳐도 되는 정도예요(작은 창 넓이의 비율)

  const NEAR = window.REN_NEAR || {}, IMAGES = window.REN_IMAGES || {};
  // 이미지가 없는 계열은 임시 색 블록 3개로 채워요
  const items = [...new Set([...Object.keys(NEAR), ...Object.keys(IMAGES)])].flatMap(fam =>
    (IMAGES[fam] && IMAGES[fam].length ? IMAGES[fam] : [null, null, null]).map(src => ({ fam, src })));

  // 계열별로 고른 횟수예요. 브라우저에 저장하고, 관객에게는 보여주지 않아요.
  const KEY = 'ren-space';
  let picks = {};
  try { picks = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}

  const seen = new Set(); // 이번 방문에서 화면에 뜬 이미지예요
  const root = document.createElement('div');
  root.className = 'ren-space';
  root.style.setProperty('--fill', FILL + 'ms');
  const dot = document.createElement('div');
  dot.className = 'ren-dot';
  const stage_ = document.createElement('div'); // 21:9 무대예요. 창은 모두 이 안에 떠요.
  stage_.className = 'ren-stage';
  stage_.style.backgroundImage = `url(${BASE})`;
  root.append(stage_, dot);
  parent.append(root);
  root.addEventListener('mousemove', e => { dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });

  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  // 자주 고른 계열일수록 앞에 올 확률이 높아요
  const weighted = (list, n) => list.map(x => [Math.random() ** (1 / (1 + (picks[x.fam] || 0))), x])
    .sort((p, q) => q[0] - p[0]).slice(0, n).map(p => p[1]);
  const fresh = fam => items.filter(x => x.fam === fam && !seen.has(x));

  // [임시] 연관 규칙: 같은 계열 2개 + 가까운 계열 2개. 한쪽이 모자라면 다른 쪽으로 채워요.
  // 같은 계열에 안 본 이미지가 없으면 빈 목록을 돌려줘요(거기서 멈춰요).
  function related(item) {
    const same = weighted(fresh(item.fam), 4);
    if (!same.length) return [];
    const near = weighted((NEAR[item.fam] || []).flatMap(fresh), 4);
    const out = [...same.slice(0, 2), ...near.slice(0, 2), ...same.slice(2), ...near.slice(2)].slice(0, 4);
    console.assert(new Set(out).size === out.length && out.every(x => !seen.has(x)), '겹치거나 이미 본 이미지가 섞였어요');
    return out;
  }

  let stage = 1, timer, wins = [], bg = null, queue = [], sizes = [], rects = [], pending = [], busy = false;

  // 창 자리를 매번 새로 정해요. 여러 번 던져보고, 이미 뜬 창과 가장 덜 겹치는 자리를 골라요.
  function place(w) {
    w *= 0.85 + Math.random() * 0.3;
    let best, bestOver = Infinity;
    for (let i = 0; i < 60 && bestOver > OVERLAP; i++) {
      const l = 1.5 + Math.random() * (97 - w), t = 2.5 + Math.random() * (95 - w);
      const over = Math.max(0, ...rects.map(r =>
        Math.max(0, Math.min(l + w, r.l + r.w) - Math.max(l, r.l)) *
        Math.max(0, Math.min(t + w, r.t + r.w) - Math.max(t, r.t)) / Math.min(w, r.w) ** 2));
      if (over < bestOver) { bestOver = over; best = { l, t, w }; }
    }
    rects.push(best);
    return best;
  }

  function win(item, size) {
    const { l, t, w } = place(size);
    const b = document.createElement('button');
    b.className = 'ren-win';
    b.setAttribute('aria-label', '공간');
    b.style.cssText = `left:${l}%;top:${t}%;width:${w}%;height:${w}%;` +
      `background:hsl(${250 + Math.random() * 30} 8% ${22 + Math.random() * 18}%)`; // [임시] 이미지가 없을 때 보이는 색 블록
    const show = () => b.classList.add('on');
    if (item.src) {
      const img = new Image();
      img.alt = ''; img.draggable = false; img.src = item.src;
      img.onerror = () => img.remove();
      b.append(img);
      img.decode().then(show, show);
    } else requestAnimationFrame(() => requestAnimationFrame(show));
    b.onclick = () => enter(item, b);
    stage_.append(b);
    seen.add(item);
    wins.push(b);
  }

  // 1단계: 콜라주. 입구 계열 5개에서 하나씩, 스크롤하거나 5초마다 하나씩 떠요.
  function next() {
    clearTimeout(timer);
    if (stage !== 1 || !queue.length) return;
    win(queue.shift(), sizes.pop());
    timer = setTimeout(next, WAIT);
  }
  let last = 0;
  const onScroll = () => { if (Date.now() - last > 600) { last = Date.now(); next(); } };
  root.addEventListener('wheel', onScroll, { passive: true });
  root.addEventListener('touchmove', onScroll, { passive: true });

  // 이미지를 고르면 그 공간으로 들어가요
  function enter(item, b) {
    if (busy) return;
    busy = true;
    clearTimeout(timer);
    pending.forEach(clearTimeout);
    stage++;
    picks[item.fam] = (picks[item.fam] || 0) + 1;
    try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch (e) {}
    wins.forEach(w => {
      w.disabled = true;
      if (w !== b) { w.classList.remove('on'); setTimeout(() => w.remove(), 2000); }
    });
    wins = [];
    b.classList.add('full');
    const old = bg;
    bg = b;
    setTimeout(() => {
      if (old) old.remove();
      const opts = stage < STAGES ? related(item) : [];
      if (!opts.length) { if (onEnd) onEnd(item); return; } // 마지막 공간에 멈춰요
      b.classList.add('dim');
      rects = [];
      const s = shuffle(SIZES4);
      // 창이 뜨자마자 바로 고를 수 있어요. 고르면 아직 안 뜬 창은 나오지 않아요.
      pending = opts.map((o, i) => setTimeout(() => win(o, s[i]), i * STEP));
      busy = false;
    }, FILL + PAUSE);
  }

  queue = weighted(ENTRY.map(f => weighted(fresh(f), 1)[0]).filter(Boolean), 5);
  sizes = shuffle(SIZES5);
  next();
}
