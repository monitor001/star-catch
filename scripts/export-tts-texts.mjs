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
}

// 6. gio-nao-roi
addPhrase('Đồng hồ đang chỉ mấy giờ?');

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

const items = [];
const manifest = {};
let idx = 1;
for (const [norm, text] of phraseMap.entries()) {
  const key = `sc-${String(idx).padStart(4, '0')}`;
  idx += 1;
  items.push({ key, text });
  manifest[norm] = key;
}

fs.mkdirSync(path.join(root, '.tmp-audio'), { recursive: true });
fs.mkdirSync(path.join(root, 'shared'), { recursive: true });
fs.writeFileSync(path.join(root, '.tmp-audio', 'tts-texts.json'), JSON.stringify(items, null, 2), 'utf-8');
fs.writeFileSync(path.join(root, 'shared', 'tts-manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8');
console.log(`Exported ${items.length} unique Star Catch Vietnamese phrases -> shared/tts-manifest.json`);
