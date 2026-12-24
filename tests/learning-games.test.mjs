import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const games = [
  { dir: 'do-luong', levels: 3, expected: 10 },
  { dir: 'quy-luat', levels: 3, expected: 10 },
  { dir: 'tien-mua-sam', levels: 3, expected: 10 },
  { dir: 'thi-nghiem', levels: 1, expected: 12 },
];

function loadConfig(game) {
  const html = fs.readFileSync(path.join(root, game.dir, 'index.html'), 'utf8');
  const match = html.match(/<script>\s*window\.LEARNING_QUIZ = ([\s\S]*?)<\/script>/);
  assert.ok(match, `Không tìm thấy cấu hình câu hỏi: ${game.dir}`);
  const sandbox = { window: {} };
  vm.runInNewContext(`window.LEARNING_QUIZ = ${match[1]}`, sandbox, { timeout: 2000 });
  assert.ok(sandbox.window.LEARNING_QUIZ, `Cấu hình không hợp lệ: ${game.dir}`);
  return { html, config: sandbox.window.LEARNING_QUIZ };
}

for (const game of games) {
  const { html, config } = loadConfig(game);
  assert.equal(config.levels, game.levels, `Số cấp không đúng: ${game.dir}`);
  assert.ok(config.bestKey, `Thiếu bestKey: ${game.dir}`);
  assert.equal(typeof config.makeQuestion, 'function', `Thiếu makeQuestion: ${game.dir}`);
  assert.ok(html.includes('../shared/learning-quiz.js'), `Thiếu bộ khung dùng chung: ${game.dir}`);
  assert.ok(html.includes('../shared/learning-quiz.css'), `Thiếu CSS dùng chung: ${game.dir}`);

  for (let level = 1; level <= config.levels; level += 1) {
    const seen = new Set();
    for (let attempt = 0; attempt < 300; attempt += 1) {
      const q = config.makeQuestion(level, { lastPrompt: '' });
      assert.ok(q, `Không tạo được câu hỏi: ${game.dir}`);
      assert.ok(q.prompt, `Thiếu câu hỏi: ${game.dir}`);
      assert.ok(q.ans !== undefined && q.ans !== null && String(q.ans).trim(), `Thiếu đáp án: ${game.dir}`);
      assert.ok(q.explain && q.explain.length > 10, `Thiếu giải thích: ${game.dir}`);
      assert.equal(q.options.length, 4, `Phải có 4 lựa chọn: ${game.dir}`);
      assert.equal(new Set(q.options.map(String)).size, 4, `Lựa chọn bị trùng: ${game.dir}`);
      assert.ok(q.options.map(String).includes(String(q.ans)), `Đáp án không nằm trong lựa chọn: ${game.dir}`);
      if (game.dir === 'thi-nghiem') {
        assert.ok(q.home && q.home.length > 20, `Thí nghiệm thiếu hướng dẫn ở nhà: ${q.prompt}`);
      }
      seen.add(q.prompt);
    }
    assert.ok(seen.size >= 8, `${game.dir} cấp ${level} cần ít nhất 8 câu khác nhau, hiện có ${seen.size}`);
  }
}

const hub = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.equal((hub.match(/<a class="card" data-group="primary"/g) || []).length, 7, 'Nhóm tiểu học phải có 7 game');
assert.equal((hub.match(/<a class="card" data-group=/g) || []).length, 26, 'Tổng số game phải là 26');
assert.ok(hub.includes('href="./do-luong/"'));
assert.ok(hub.includes('href="./quy-luat/"'));
assert.ok(hub.includes('href="./tien-mua-sam/"'));
assert.ok(hub.includes('href="./thi-nghiem/"'));
assert.ok(hub.includes('Luyện trí tuệ &amp; Khám phá (5–11 tuổi)'));

console.log('✓ Toán & Khám phá: 4 game, 26 game trong hub, câu hỏi/đáp án/giải thích hợp lệ.');
