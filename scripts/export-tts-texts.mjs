import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function normalizeKey(text) {
  return String(text || '')
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, ' ')
    .replace(/["“”'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function cleanTextForTts(text) {
  return String(text || '')
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, ' ')
    .replace(/["“”'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractConstArray(html, varName) {
  const re = new RegExp(`(?:const|var|let)\\s+${varName}\\s*=\\s*(\\[[\\s\\S]*?\\]);`);
  const m = html.match(re);
  if (!m) return [];
  try {
    return vm.runInNewContext(m[1], {});
  } catch {
    return [];
  }
}

const phraseMap = new Map(); // normalized -> cleanText
function addPhrase(raw) {
  const clean = cleanTextForTts(raw);
  const norm = normalizeKey(raw);
  if (!norm || norm.length < 2) return;
  if (!phraseMap.has(norm)) phraseMap.set(norm, clean);
}

const readGame = (slug) => fs.readFileSync(path.join(root, slug, 'index.html'), 'utf8');

// 1. abc-vui
{
  const h = readGame('abc-vui');
  for (const it of extractConstArray(h, 'ALL_LETTERS')) {
    if (it.ch) addPhrase(`Bé tìm chữ ${it.ch} nhé!`);
  }
  for (const s of extractConstArray(h, 'PRAISES')) addPhrase(s);
  for (const s of extractConstArray(h, 'GENTLE')) addPhrase(s);
}

// 2. cam-xuc
{
  const h = readGame('cam-xuc');
  for (const e of extractConstArray(h, 'EMOTIONS')) {
    if (e.question) addPhrase(e.question);
    if (e.praiseSpeech) addPhrase(e.praiseSpeech);
    if (e.praise) addPhrase(e.praise);
  }
}

// 3. dem-vat
{
  const h = readGame('dem-vat');
  for (const it of extractConstArray(h, 'ITEMS')) {
    if (it.name) {
      addPhrase(`Có mấy ${it.name}?`);
      for (let n = 1; n <= 5; n += 1) addPhrase(`Giỏi lắm! Có ${n} ${it.name}.`);
    }
  }
  for (const s of extractConstArray(h, 'PRAISES')) addPhrase(s);
  for (const s of extractConstArray(h, 'GENTLE')) addPhrase(s);
}

// 4. dong-vat
{
  const h = readGame('dong-vat');
  for (const a of extractConstArray(h, 'ANIMALS')) {
    if (a.name) addPhrase(`Đúng rồi! Đó là ${a.name}.`);
    if (Array.isArray(a.hints)) a.hints.forEach(addPhrase);
    if (a.hint) addPhrase(a.hint);
  }
  for (const s of extractConstArray(h, 'PRAISES')) addPhrase(s);
  for (const s of extractConstArray(h, 'GENTLE')) addPhrase(s);
}

// 5. ghep-chu-vui
{
  const h = readGame('ghep-chu-vui');
  for (const w of extractConstArray(h, 'WORDS')) {
    if (w.hint) {
      addPhrase(`Bé hãy ghép từ nhé! Gợi ý: ${w.hint}`);
      addPhrase(`Gợi ý: ${w.hint}`);
    }
    if (w.read) addPhrase(`Đúng rồi! Đây là ${w.read}! Bé giỏi quá!`);
  }
  for (let s = 10; s <= 100; s += 10) {
    addPhrase(`Hoàn thành rồi! Bé được ${s} điểm! Bé giỏi quá!`);
  }
}

// 6. gio-nao-roi
{
  addPhrase('Đồng hồ đang chỉ mấy giờ?');
  const fmtNice = (h, m) => {
    if (m === 0) return `${h} giờ đúng`;
    if (m === 30) return `${h} giờ rưỡi`;
    return `${h} giờ ${String(m).padStart(2, '0')} phút`;
  };
  for (let h = 1; h <= 12; h += 1) {
    for (const m of [0, 15, 30, 45]) {
      const ans = fmtNice(h, m);
      addPhrase(`Đúng rồi! Bây giờ là ${ans}!`);
      addPhrase(`Chưa đúng rồi. Đáp án là ${ans}.`);
    }
  }
  addPhrase('Bé lên cấp 2!');
  addPhrase('Bé lên cấp 3!');
}

// 7. hinh-vui
{
  const h = readGame('hinh-vui');
  for (const sh of extractConstArray(h, 'SHAPES')) {
    if (sh.name) addPhrase(`Bé hãy chọn hình ${sh.name} nhé!`);
    if (sh.label) addPhrase(`Đúng rồi! Đây là ${sh.label}.`);
  }
  for (const s of extractConstArray(h, 'PRAISES')) addPhrase(s);
  for (const s of extractConstArray(h, 'GENTLE')) addPhrase(s);
}

// 8. mau-sac
{
  const h = readGame('mau-sac');
  for (const c of extractConstArray(h, 'COLORS')) {
    if (c.name) {
      addPhrase(`Bé hãy chọn màu ${c.name} nhé!`);
      addPhrase(`Cái nào có màu ${c.name}?`);
    }
  }
  for (const arrName of ['THINGS', 'NATURE', 'VEHICLES', 'CLOTHES']) {
    for (const it of extractConstArray(h, arrName)) {
      if (it.askName) addPhrase(`${it.askName} màu gì?`);
    }
  }
  for (const s of extractConstArray(h, 'PRAISES')) addPhrase(s);
}

// 9. phuong-tien
{
  const h = readGame('phuong-tien');
  for (const q of extractConstArray(h, 'QUESTIONS')) {
    if (q.speech) addPhrase(q.speech);
  }
  for (const s of extractConstArray(h, 'PRAISES')) addPhrase(typeof s === 'string' ? s : s.speech || s.text);
  for (const s of extractConstArray(h, 'ENCOURAGE')) addPhrase(typeof s === 'string' ? s : s.speech || s.text);
}

// 10. rau-cu-qua
{
  const h = readGame('rau-cu-qua');
  for (const it of extractConstArray(h, 'ITEMS')) {
    if (it.question) addPhrase(it.question);
  }
  for (const s of extractConstArray(h, 'PRAISES')) addPhrase(typeof s === 'string' ? s : s.speech || s.text);
  for (const s of extractConstArray(h, 'GENTLE_TRIES')) addPhrase(typeof s === 'string' ? s : s.speech || s.text);
}

// 11. so-sanh-nho
{
  addPhrase('Bé tìm số lớn nhất nhé!');
  addPhrase('Bé tìm số nhỏ nhất nhé!');
  const h = readGame('so-sanh-nho');
  for (const m of h.matchAll(/speech:\s*'([^']+)'/g)) addPhrase(m[1]);
}

// 12. to-nho
{
  const h = readGame('to-nho');
  ['Hình nào to hơn?', 'Hình nào nhỏ hơn?', 'Hình nào to nhất?', 'Hình nào nhỏ nhất?', 'Giỏi quá! Bé chọn đúng rồi.'].forEach(addPhrase);
  for (const s of extractConstArray(h, 'PRAISES')) addPhrase(s);
  for (const s of extractConstArray(h, 'GENTLE')) addPhrase(s);
}

// 13. trai-cay
{
  const h = readGame('trai-cay');
  for (const f of extractConstArray(h, 'FRUITS')) {
    if (f.name) addPhrase(`Đúng rồi! Đó là ${f.name}.`);
    if (Array.isArray(f.riddles)) f.riddles.forEach(addPhrase);
    if (f.riddle) addPhrase(f.riddle);
  }
  for (const s of extractConstArray(h, 'PRAISES')) addPhrase(s);
  for (const s of extractConstArray(h, 'GENTLE')) addPhrase(s);
}

// 14. phep-tinh-nhanh (câu tĩnh lên cấp & lời khen; phép tính động dùng Capacitor TTS fallback)
{
  [
    'Tuyệt vời! Bé lên cấp 2!',
    'Tuyệt vời! Bé lên cấp 3!',
    'Tuyệt vời! Bé lên cấp 4!',
    'Giỏi lắm!',
    'Tuyệt vời!',
  ].forEach(addPhrase);
}

const manifestPath = path.join(root, 'shared', 'tts-manifest.json');
let existingManifest = {};
try {
  if (fs.existsSync(manifestPath)) {
    existingManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) || {};
  }
} catch {
  existingManifest = {};
}

let maxIdx = 0;
for (const k of Object.values(existingManifest)) {
  const m = /^sc-(\d+)$/.exec(String(k));
  if (m) maxIdx = Math.max(maxIdx, Number(m[1]));
}

const items = [];
const manifest = { ...existingManifest };
const added = [];

for (const [norm, text] of phraseMap.entries()) {
  let key = existingManifest[norm];
  if (!key) {
    maxIdx += 1;
    key = `sc-${String(maxIdx).padStart(4, '0')}`;
    manifest[norm] = key;
    added.push({ key, text });
  }
  items.push({ key, text });
}
items.sort((a, b) => a.key.localeCompare(b.key));

fs.mkdirSync(path.join(root, '.tmp-audio'), { recursive: true });
fs.mkdirSync(path.join(root, 'shared'), { recursive: true });
fs.writeFileSync(path.join(root, '.tmp-audio', 'tts-texts.json'), JSON.stringify(items, null, 2), 'utf-8');
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
console.log(`Exported ${items.length} unique Star Catch Vietnamese phrases (${added.length} new) -> shared/tts-manifest.json`);
