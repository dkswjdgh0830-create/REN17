// images/<계열이름>/ 폴더를 읽어서 data/images.js를 만들어요.
// 이미지를 넣거나 뺀 뒤에 `node build-images.js`를 한 번 실행해요.
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'images'), out = {};
for (const fam of fs.readdirSync(dir)) {
  if (!fs.statSync(path.join(dir, fam)).isDirectory()) continue;
  out[fam] = fs.readdirSync(path.join(dir, fam))
    .filter(f => /\.(png|jpe?g|webp|avif)$/i.test(f))
    .map(f => `images/${fam}/${f}`);
}
fs.writeFileSync(path.join(__dirname, 'data/images.js'),
  '// 자동으로 만들어진 파일이에요. 직접 고치지 마세요.\nwindow.REN_IMAGES = ' + JSON.stringify(out, null, 1) + ';\n');
console.log(Object.entries(out).map(([f, l]) => `${f} ${l.length}`).join('\n'));
