import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const games = [
  'abc-vui', 'cam-xuc', 'dem-vat', 'dong-vat', 'ghep-chu-vui', 'gio-nao-roi',
  'hinh-vui', 'mau-sac', 'phep-tinh-nhanh', 'phuong-tien', 'rau-cu-qua',
  'so-sanh-nho', 'to-nho', 'trai-cay',
];

const tag = '  <script src="../shared/tts-bridge.js?v=2"></script>';
let ok = 0;

for (const g of games) {
  const fp = path.join(root, g, 'index.html');
  let html = fs.readFileSync(fp, 'utf8');
  if (html.includes('shared/tts-bridge.js')) {
    html = html.replace(/<script src="\.\.\/shared\/tts-bridge\.js[^"]*"><\/script>/g, tag.trim());
  } else {
    html = html.replace(/<\/head>/i, `${tag}\n</head>`);
  }
  fs.writeFileSync(fp, html, 'utf8');
  if (fs.readFileSync(fp, 'utf8').includes('shared/tts-bridge.js?v=2')) ok += 1;
}
console.log(`Injected tts-bridge.js?v=2 into ${ok}/${games.length} educational games.`);
if (ok !== games.length) process.exit(1);
