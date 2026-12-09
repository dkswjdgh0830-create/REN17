// 소품 몽타주 구간이에요. startProps(부모요소, { flower, belongings, fabric })로 열어요.
// 파노라마 → 물건을 누르면 그 갈래의 빠른 몽타주 → 클릭하면 그 갈래의 함수가 불려요(다른 구간과 이어붙이는 자리예요).
function startProps(parent, next = {}) {
  const FAST = 300;    // 빠른 몽타주: 한 장이 머무는 시간이에요
  const HOLD = 10000;  // 고른 순간의 이미지를 보여주는 시간이에요. 그 뒤에 넘어가요.
  const OUT = 1600;    // [임시] 어두워지며 다음 구간으로 넘어가는 시간이에요
  const AUTO = 0.6;    // [임시] 기다릴 때 저절로 흐르는 속도예요(1초에 무대 너비의 %)
  const WHEEL = 0.5;   // [임시] 스크롤한 만큼 옆으로 가는 비율이에요
  const EASE = 0.05;   // [임시] 스크롤을 따라가는 느긋함이에요(작을수록 천천히 따라가요)
  const IDLE = 1500;   // [임시] 스크롤을 멈춘 뒤 다시 저절로 흐르기까지의 시간이에요
  const NEAR = 12;     // [임시] 커서가 이만큼(무대 너비의 %) 가까워지면 물건이 반응하기 시작해요
  const ASPECT = 2000 / 329; // 파노라마 이미지가 없을 때 쓰는 가로세로 비율이에요

  // 물건 자리예요. box는 파노라마 이미지에 대한 %예요: [왼쪽, 위, 너비, 높이]
  // 자리가 틀리면 이 숫자만 고치면 돼요.
  const SPOTS = [
    { branch: 'fabric',     folder: 'montage-fabric',     label: '구두', box: [7, 31, 21.8, 45] },
    { branch: 'belongings', folder: 'montage-belongings', label: '뿔',   box: [42, 42, 10, 32] },
    { branch: 'flower',     folder: 'montage-flower',     label: '식물', box: [61.3, 19, 28.7, 75] },
  ];
  const IMAGES = window.REN_IMAGES || {};
  const panoSrc = (IMAGES.panorama || [])[0]; // images/panorama/ 폴더의 첫 번째 이미지예요

  const root = document.createElement('div');
  root.className = 'ren-space';
  root.style.transition = `opacity ${OUT}ms ease`;
  const stage = document.createElement('div'); // 21:9 무대예요
  stage.className = 'ren-stage';
  const dot = document.createElement('div');
  dot.className = 'ren-dot';
  root.append(stage, dot);
  parent.append(root);

  let mouse = null;
  root.addEventListener('mousemove', e => {
    mouse = { x: e.clientX, y: e.clientY };
    dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
  });
  root.addEventListener('mouseleave', () => { mouse = null; });

  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const block = () => `hsl(${250 + Math.random() * 30} 8% ${22 + Math.random() * 18}%)`; // [임시] 색 블록

  // 빠른 몽타주용 이미지를 모두 무대에 겹쳐 올려두고(미리 불러와요), 한 장씩만 보여줘요.
  // 순서는 들어올 때마다 섞여요. 폴더가 비어 있으면 임시 색 블록 4개로 채워요.
  SPOTS.forEach(s => {
    s.shots = shuffle(IMAGES[s.folder] && IMAGES[s.folder].length ? IMAGES[s.folder] : [null, null, null, null]).map(src => {
      const el = src ? new Image() : document.createElement('div');
      el.className = 'ren-shot';
      if (src) { el.alt = ''; el.draggable = false; el.src = src; }
      else el.style.background = block();
      stage.append(el);
      return el;
    });
  });

  // 파노라마예요. 무대 높이에 맞추고, 가로로 길게 놓여요.
  const pano = document.createElement('div');
  pano.className = 'ren-pano';
  pano.style.aspectRatio = ASPECT;
  if (panoSrc) {
    const img = new Image();
    img.alt = ''; img.draggable = false; img.src = panoSrc;
    img.onload = () => { pano.style.aspectRatio = img.naturalWidth / img.naturalHeight; };
    pano.append(img);
  } else pano.style.background = `linear-gradient(90deg, ${block()}, ${block()}, ${block()})`; // [임시] 이미지가 없을 때
  // 물건 자리마다 보이지 않는 버튼을 올려요. 같은 이미지의 그 부분을 조금 밝게 겹쳐서, 커서가 가까워지면 드러나요.
  SPOTS.forEach(s => {
    const [l, t, w, h] = s.box;
    const b = s.el = document.createElement('button');
    b.className = 'ren-spot';
    b.setAttribute('aria-label', s.label);
    b.style.cssText = `left:${l}%;top:${t}%;width:${w}%;height:${h}%;` + (panoSrc
      ? `background-image:url("${panoSrc}");background-size:${10000 / w}% ${10000 / h}%;background-position:${l / (100 - w) * 100}% ${t / (100 - h) * 100}%`
      : `background:${block()}`);
    b.onclick = e => { e.stopPropagation(); montage(s); };
    b.onfocus = () => { target = b.offsetLeft + b.offsetWidth / 2 - stage.clientWidth / 2; lastWheel = performance.now(); };
    pano.append(b);
  });
  stage.append(pano);

  // 파노라마가 흐르는 방식: 세로 스크롤 → 옆으로, 기다리면 아주 천천히 저절로. 끝에 닿으면 멈춰요.
  let phase = 'pano', x = 0, target = 0, lastWheel = -1e9, lastT = performance.now(), raf;
  function frame(now) {
    const dt = Math.min(100, now - lastT), sw = stage.clientWidth;
    lastT = now;
    if (now - lastWheel > IDLE) target += AUTO / 100 * sw * dt / 1000;
    target = Math.min(Math.max(0, pano.offsetWidth - sw), Math.max(0, target));
    x += (target - x) * EASE;
    pano.style.transform = `translateX(${-x}px)`;
    SPOTS.forEach(s => {
      let g = s.el.matches(':focus-visible') ? 1 : 0;
      if (mouse) {
        const r = s.el.getBoundingClientRect();
        const d = Math.hypot(Math.max(r.left - mouse.x, 0, mouse.x - r.right), Math.max(r.top - mouse.y, 0, mouse.y - r.bottom));
        g = Math.max(g, 1 - d / (NEAR / 100 * sw));
      }
      g = Math.max(0, g);
      s.el.style.opacity = panoSrc ? g * g : Math.max(0.4, g);
      s.el.style.transform = `scale(${1 + 0.04 * g})`; // [임시] 살짝 부풀어요
    });
    raf = requestAnimationFrame(frame);
  }
  const push = d => { if (phase === 'pano') { target += d * WHEEL; lastWheel = performance.now(); } };
  root.addEventListener('wheel', e => push(e.deltaY + e.deltaX), { passive: true });
  let touchY = null;
  root.addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
  root.addEventListener('touchmove', e => { const y = e.touches[0].clientY; push((touchY - y) * 2); touchY = y; }, { passive: true });

  // 물건을 누르면 그 갈래의 빠른 몽타주가 화면 전체에서 돌아요.
  let picked = null, cur = null, n = 0, timer;
  function tick() {
    if (cur) cur.classList.remove('on');
    cur = picked.shots[n++ % picked.shots.length];
    cur.classList.add('on');
    timer = setTimeout(tick, FAST);
  }
  function montage(s) {
    if (phase !== 'pano') return;
    phase = 'fast';
    picked = s;
    cancelAnimationFrame(raf);
    pano.remove();
    stage.tabIndex = 0;
    stage.setAttribute('role', 'button');
    stage.setAttribute('aria-label', s.label);
    stage.focus({ preventScroll: true });
    tick();
  }
  // 빠른 몽타주에서 클릭하면 다음 구간으로 넘어가요.
  function leave() {
    if (phase !== 'fast') return;
    phase = 'done';
    clearTimeout(timer);
    setTimeout(() => {
      root.style.opacity = 0;
      setTimeout(() => { root.remove(); const go = next[picked.branch]; if (go) go(); }, OUT);
    }, HOLD);
  }
  root.addEventListener('click', leave);
  stage.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); leave(); } });

  raf = requestAnimationFrame(frame);
}
