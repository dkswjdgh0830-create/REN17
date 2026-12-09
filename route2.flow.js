// 2차 경로(행위 영상 루트)의 흐름 규칙이에요. 작가가 직접 고쳐요.
// 각 단계에서 click(렌을 클릭), scroll(아래로 스크롤), ended(끝까지 봄)가 어디로 가는지 적어요.
// fade는 넘어갈 때 검정으로 어두워졌다 밝아지는 시간(ms)이에요. 0이면 끊김 없이 바로 이어져요.
window.REN_ROUTE2 = {
  start: 'onetake',
  fade: 1000,          // 따로 적지 않은 전환의 기본 페이드예요
  scrollThreshold: 40, // [임시] 이만큼 스크롤(또는 스와이프)해야 넘어가요. 클수록 덜 예민해요.
  missingHold: 2000,   // [임시] 영상 파일이 없을 때 검은 화면에 머무는 시간이에요

  steps: {
    // [A] 원테이크
    onetake: {
      src: 'media/act/onetake/onetake.mp4',
      // 렌 클릭 영역이에요(화면에 대한 %). x, y는 영역의 가운데, w, h는 크기예요.
      hotspot: { x: 60, y: 40, w: 16, h: 40 }, // [임시] 크기는 임시예요
      click:  { to: 'hands',    fade: 800 },   // 🔴 렌을 클릭 → 손 클로즈업
      scroll: { to: 'side',     fade: 800 },   // 🔵 아래로 스크롤 → 측면
      ended:  { to: 'overhead', fade: 0 },     // 🟢 끝까지 봄 → 위에서 내려다봄 (끝 프레임에서 바로 이어져요)
    },
    // [C1~C3] 끝나면 이어지는 영상(spliced)으로 가요.
    hands:    { src: 'media/act/hands/hands.mp4',       ended: { to: 'spliced' } },
    overhead: { src: 'media/act/overhead/overhead.mp4', ended: { to: 'spliced' } },
    side:     { src: 'media/act/side/side.mp4',         ended: { to: 'spliced' } },
    // 이어지는 영상. 끝나면 이 구간을 닫고 질문 화면(렌의 이미지)으로 넘어가요.
    spliced:  { src: 'media/act/spliced/spliced.mp4',   ended: { exit: 'ask' } },
  },
};
