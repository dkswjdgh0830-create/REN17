// [임시] 화면 하단의 '처음으로'예요. 만드는 동안만 써요.
// 끄려면 아래를 false로 바꿔요.
const TEMP_ROUTE_SWITCH = true;

// 시작하는 곳이에요. 기본은 2(영상: 원테이크)예요.
// 만들면서 다른 구간부터 보고 싶으면 주소 뒤에 #1(소품), #2(영상), #3(질문 화면)을 붙여요.
function currentRoute() { return +location.hash.slice(1) || 2; }

function routeSwitch() {
  if (!TEMP_ROUTE_SWITCH) return;
  const b = document.createElement('button');
  b.textContent = '처음으로';
  b.style.cssText = 'position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:99;' +
    'background:none;border:0;padding:6px 8px;cursor:pointer;font:11px sans-serif;color:rgba(255,255,255,.4)'; // [임시] 사이트 폰트가 정해지면 바꿔요
  // 주소 뒤의 #을 지우고 새로 불러와서, 맨 처음(원테이크 영상)부터 시작해요.
  b.onclick = () => { history.replaceState(null, '', location.pathname); location.reload(); };
  document.body.append(b);
}
