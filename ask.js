// 질문 화면이에요. startAsk(부모요소, { who, where })로 열어요.
// 렌의 이미지가 떠 있고, 클릭하면 관객이 물을 수 있는 질문 두 개가 인물 양옆에 떠요.
// 질문을 고르면 그 질문의 함수가 불려요(다른 구간과 이어붙이는 자리예요).
// 한참 클릭이 없으면 렌이 오히려 질문을 하고, 거기서 끝나요.
function startAsk(parent, next = {}) {
  const IMAGE = 'images/ren/ren.png';
  const WAIT = 30000; // 이 시간 동안 클릭이 없으면 렌이 질문해요
  const OUT = 1600;   // [임시] 어두워지며 다음 구간으로 넘어가는 시간이에요
  const QUESTIONS = [
    { key: 'who',   text: 'Who are you?',        side: 'left' },
    { key: 'where', text: 'Where do you exist?', side: 'right' },
  ];
  // 렌의 질문이에요. 한 토막씩 따로 제시돼요. 앞 토막은 사라지고 다음 토막만 보여요. 마지막 토막은 남아요.
  const REN = ['So, you have no questions about me.', 'Then,', 'who am I?'];
  const REN_FIRST = 2500; // [임시] 이미지가 어두워지기 시작하고 첫 토막이 뜨기까지의 시간이에요
  const REN_GAP = 5000;   // 토막과 토막 사이의 시간이에요

  const root = document.createElement('div');
  root.className = 'ren-space';
  root.style.transition = `opacity ${OUT}ms ease`;
  const stage = document.createElement('div'); // 21:9 무대예요
  stage.className = 'ren-stage ren-ask';
  stage.tabIndex = 0;
  const img = document.createElement('div');
  img.className = 'ren-ask-img';
  img.style.backgroundImage = `url("${IMAGE}")`;
  const line = document.createElement('p'); // 렌의 질문이에요
  line.className = 'ren-line';
  line.setAttribute('aria-live', 'polite');
  const dot = document.createElement('div');
  dot.className = 'ren-dot';
  stage.append(img, line);
  root.append(stage, dot);
  parent.append(root);
  root.addEventListener('mousemove', e => { dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });

  // phase: 'wait'(아직 클릭 없음) → 'asked'(질문 두 개가 뜸) → 'done'(고름) / 'end'(렌이 질문하고 끝)
  let phase = 'wait';

  QUESTIONS.forEach(q => {
    const b = document.createElement('button');
    b.className = 'ren-q ' + q.side;
    b.textContent = q.text;
    b.onclick = e => {
      e.stopPropagation();
      if (phase !== 'asked') return;
      phase = 'done';
      root.style.opacity = 0;
      setTimeout(() => { root.remove(); if (next[q.key]) next[q.key](); }, OUT);
    };
    stage.append(b);
  });

  const timer = setTimeout(() => {
    if (phase !== 'wait') return;
    phase = 'end';
    const parts = REN.map(text => {
      const s = document.createElement('span');
      s.textContent = text;
      line.append(s);
      return s;
    });
    parts.forEach((s, i) => setTimeout(() => {
      if (i) parts[i - 1].classList.remove('on');
      s.classList.add('on');
    }, REN_FIRST + i * REN_GAP));
    root.classList.add('ended');
  }, WAIT);

  function ask() {
    if (phase !== 'wait') return;
    phase = 'asked';
    clearTimeout(timer);
    root.classList.add('asked');
  }
  root.addEventListener('click', ask);
  stage.addEventListener('keydown', e => {
    if (e.target === stage && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ask(); }
  });
}
