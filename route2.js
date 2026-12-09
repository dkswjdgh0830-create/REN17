// 2차 경로(행위 영상 루트)예요. startRoute2(부모요소, { onExit })로 열어요.
// 흐름 규칙에 exit가 있으면 이 구간을 닫고 onExit(이름)을 불러요. 다른 구간과 이어붙이는 자리예요.
// 흐름 규칙은 route2.flow.js에 있어요. 무대(.ren-space, .ren-stage)와 커서 점은 space.css의 것을 같이 써요.
function startRoute2(parent, { onExit } = {}) {
  const F = window.REN_ROUTE2;

  const root = document.createElement('div');
  root.className = 'ren-space';
  const stage = document.createElement('div'); // 21:9 무대예요
  stage.className = 'ren-stage';
  stage.style.background = '#000';
  const dot = document.createElement('div');
  dot.className = 'ren-dot';
  root.append(stage, dot);
  parent.append(root);
  root.addEventListener('mousemove', e => { dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });

  let cur = null, busy = false, unlocked = false, holdTimer;

  // 영상을 모두 무대에 겹쳐 올려두고(미리 불러와요), 지금 단계의 영상만 보여줘요. 플레이어 UI는 없어요.
  const videos = {};
  Object.entries(F.steps).forEach(([id, step]) => {
    const v = videos[id] = document.createElement('video');
    v.className = 'ren-video';
    v.preload = 'auto';
    v.playsInline = true;
    v.muted = true;
    v.disablePictureInPicture = true;
    v.tabIndex = -1;
    v.addEventListener('ended', () => { if (id === cur) go('ended'); });
    // 파일이 없으면 에러를 띄우지 않고, 검은 화면에 잠시 머문 뒤 끝까지 본 것처럼 넘어가요.
    v.addEventListener('error', () => { v.dataset.missing = '1'; if (id === cur) hold(); });
    v.src = step.src;
    stage.append(v);
  });

  // 렌 클릭 영역이에요. 보이지 않아요.
  const hot = document.createElement('button');
  hot.className = 'ren-hot';
  hot.setAttribute('aria-label', '렌');
  hot.onclick = () => go('click');
  stage.append(hot);

  function hold() {
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => go('ended'), F.missingHold);
  }

  // 소리: 처음에는 음소거로 재생하고, 관객의 첫 클릭이나 첫 스크롤에서 풀어요.
  // 브라우저가 아직 소리를 허락하지 않으면(스크롤만으로는 안 풀리는 브라우저가 있어요) 음소거로 계속 재생해요.
  function play(v) {
    v.muted = !unlocked;
    const p = v.play();
    if (p) p.catch(() => { v.muted = true; v.play().catch(() => {}); });
  }
  function unlock() {
    if (unlocked) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    unlocked = true;
    const v = videos[cur];
    if (!v || v.dataset.missing) return;
    const wasPlaying = !v.paused;
    v.muted = false;
    if (wasPlaying && v.paused) { unlocked = false; v.muted = true; v.play().catch(() => {}); }
  }

  // [임시] 소리 크기 조절이에요. 화면 오른쪽 아래의 작은 막대예요. 고른 크기는 브라우저에 저장돼요.
  // 무대 밖(root의 형제)에 둬서, 막대를 만지는 것은 클릭·스크롤 판정에 들어가지 않아요.
  const VOL_KEY = 'ren-volume';
  let volume = 1;
  try { const s = parseFloat(localStorage.getItem(VOL_KEY)); if (s >= 0 && s <= 1) volume = s; } catch (e) {}
  const setVolume = () => Object.values(videos).forEach(v => { v.volume = volume; });
  setVolume();
  const vol = document.createElement('input');
  vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.01; vol.value = volume;
  vol.className = 'ren-volume';
  vol.setAttribute('aria-label', '소리 크기');
  vol.oninput = () => {
    volume = +vol.value;
    setVolume();
    try { localStorage.setItem(VOL_KEY, volume); } catch (e) {}
    unlock();
  };
  parent.append(vol);

  function show(id) {
    const step = F.steps[id], v = videos[id], old = videos[cur];
    cur = id;
    clearTimeout(holdTimer);
    const h = step.click && step.hotspot;
    hot.style.display = h ? '' : 'none';
    if (h) hot.style.cssText = `left:${h.x}%;top:${h.y}%;width:${h.w}%;height:${h.h}%`;
    // 새 영상이 실제로 재생되기 시작할 때 화면을 바꿔요. 그래야 끝 프레임에서 끊김 없이 이어져요.
    const swap = () => {
      if (cur !== id) return;
      Object.values(videos).forEach(x => x.classList.toggle('on', x === v));
      if (old && old !== v) old.pause();
    };
    if (v.dataset.missing) { swap(); hold(); return; }
    try { v.currentTime = 0; } catch (e) {}
    v.addEventListener('playing', swap, { once: true });
    play(v);
  }

  // kind: 'click' | 'scroll' | 'ended'. 전환 중에는 입력을 막아요.
  function go(kind) {
    const rule = cur && F.steps[cur][kind];
    if (busy || !rule || !(rule.exit || F.steps[rule.to])) return;
    busy = true;
    clearTimeout(holdTimer);
    const fade = rule.fade == null ? F.fade : rule.fade;
    if (rule.exit) { // 이 구간을 닫고 다음 구간으로 넘어가요
      stage.style.transition = `opacity ${fade}ms ease`;
      stage.style.opacity = 0;
      setTimeout(() => {
        Object.values(videos).forEach(v => v.pause());
        root.remove(); vol.remove();
        if (onExit) onExit(rule.exit);
      }, fade);
      return;
    }
    if (!fade) { stage.style.transition = ''; show(rule.to); busy = false; return; }
    stage.style.transition = `opacity ${fade}ms ease`;
    stage.style.opacity = 0;
    setTimeout(() => {
      show(rule.to);
      stage.style.opacity = 1;
      setTimeout(() => { busy = false; }, fade);
    }, fade);
  }

  // 클릭: 소리를 풀어요. (렌 클릭 영역은 위의 hot 버튼이 따로 받아요)
  root.addEventListener('click', unlock, true);
  // 스크롤: 아래 방향 휠이 임계값을 넘으면 한 번 넘어가요.
  let acc = 0, accTimer;
  root.addEventListener('wheel', e => {
    unlock();
    if (e.deltaY <= 0) return;
    acc += e.deltaY;
    clearTimeout(accTimer);
    accTimer = setTimeout(() => { acc = 0; }, 300);
    if (acc >= F.scrollThreshold) { acc = 0; go('scroll'); }
  }, { passive: true });
  // 터치: 위로 쓸어올리면(아래로 스크롤) 넘어가요.
  let touchY = null;
  root.addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
  root.addEventListener('touchend', e => {
    unlock();
    if (touchY != null && touchY - e.changedTouches[0].clientY >= F.scrollThreshold) go('scroll');
    touchY = null;
  }, { passive: true });

  show(F.start);
}
