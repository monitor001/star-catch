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

const tag = '  <script src="../shared/tts-bridge.js?v=4"></script>';
let ok = 0;
let timerPatched = 0;

for (const g of games) {
  const fp = path.join(root, g, 'index.html');
  let html = fs.readFileSync(fp, 'utf8');
  if (html.includes('shared/tts-bridge.js')) {
    html = html.replace(/<script src="\.\.\/shared\/tts-bridge\.js[^"]*"><\/script>/g, tag.trim());
  } else {
    html = html.replace(/<\/head>/i, `${tag}\n</head>`);
  }
  const before = html;
  html = html.replace(/\b(nextRoundTimer|nextTimer|roundTimer)\s*=\s*setTimeout\s*\(/g, '$1 = (window.__starCatchAfterSpeech || setTimeout)(');
  html = html.replace(/\bclearTimeout\s*\(\s*(nextRoundTimer|nextTimer|roundTimer)\s*\)/g, '(window.__starCatchCancelSpeechTimer || clearTimeout)($1)');
  if (html !== before) timerPatched += 1;
  fs.writeFileSync(fp, html, 'utf8');
  if (fs.readFileSync(fp, 'utf8').includes('shared/tts-bridge.js?v=4')) ok += 1;
}
console.log(`Updated tts-bridge.js?v=4 in ${ok}/${games.length} games, speech-aware timers patched in ${timerPatched}/${games.length} games.`);
if (ok !== games.length) process.exit(1);
