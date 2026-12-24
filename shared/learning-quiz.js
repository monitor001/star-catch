// Bộ khung dùng chung cho 4 game học tập 6–11 tuổi:
// Đo lường, Quy luật, Tiền & Mua sắm, Thí nghiệm tại nhà.
// Mỗi game khai báo window.LEARNING_QUIZ trước khi nạp file này.
(function () {
  'use strict';

  var cfg = window.LEARNING_QUIZ;
  if (!cfg || typeof cfg.makeQuestion !== 'function') return;

  var scoreEl = document.getElementById('score');
  var bestEl = document.getElementById('best');
  var levelEl = document.getElementById('level');
  var qLabel = document.getElementById('qLabel');
  var questionEl = document.getElementById('question');
  var visualEl = document.getElementById('visual');
  var answersEl = document.getElementById('answers');
  var msgEl = document.getElementById('msg');
  var explainEl = document.getElementById('explain');
  var homeBox = document.getElementById('homeBox');
  var homeText = document.getElementById('homeText');
  var nextBtn = document.getElementById('nextBtn');
  var replayBtn = document.getElementById('replayBtn');
  var muteBtn = document.getElementById('muteBtn');

  var BEST_KEY = cfg.bestKey || 'learning-best-v1';
  var MUTE_KEY = 'star-catch-muted-v1';
  var LEVELS = Number(cfg.levels) > 1 ? Number(cfg.levels) : 1;
  var PER_LEVEL = Number(cfg.perLevel) > 0 ? Number(cfg.perLevel) : 4;

  var best = 0;
  try {
    var savedBest = Number(localStorage.getItem(BEST_KEY));
    if (Number.isFinite(savedBest) && savedBest > 0) best = Math.floor(savedBest);
  } catch (_) {}
  if (bestEl) bestEl.textContent = String(best);

  var score = 0;
  var level = 1;
  var correctCount = 0;
  var current = null;
  var locked = false;
  var soundOn = true;
  var hasUserGesture = false;
  var audioCtx = null;
  var lastPrompt = '';
  var roundId = 0;

  try {
    soundOn = localStorage.getItem(MUTE_KEY) !== '1';
  } catch (_) {
    soundOn = true;
  }

  function saveMute() {
    try { localStorage.setItem(MUTE_KEY, soundOn ? '0' : '1'); } catch (_) {}
  }

  function updateMuteUI() {
    if (!muteBtn) return;
    muteBtn.textContent = soundOn ? '🔊' : '🔇';
    muteBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', soundOn ? 'Tắt âm thanh' : 'Bật âm thanh');
  }

  function saveBest() {
    try { localStorage.setItem(BEST_KEY, String(best)); } catch (_) {}
  }

  function stopSpeech() {
    try {
      if ('speechSynthesis' in window && window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (_) {}
  }

  function speak(text) {
    if (!soundOn || !text) return;
    try {
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(String(text));
      utter.lang = 'vi-VN';
      utter.rate = 0.94;
      utter.pitch = 1.02;
      try {
        var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        var vi = voices.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf('vi') === 0; });
        if (vi) utter.voice = vi;
      } catch (_) {}
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }

  function ensureAudio() {
    if (!soundOn) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function beep(freq, dur, type, vol, delay) {
    if (!soundOn) return;
    var c = ensureAudio();
    if (!c) return;
    try {
      var start = c.currentTime + (delay || 0);
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq || 440, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol || 0.14, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + (dur || 0.09));
      o.connect(g);
      g.connect(c.destination);
      o.start(start);
      o.stop(start + (dur || 0.09) + 0.02);
    } catch (_) {}
  }

  var sfx = {
    tap: function () { beep(480, 0.05, 'sine', 0.08, 0); },
    good: function () {
      beep(660, 0.09, 'sine', 0.14, 0);
      beep(990, 0.14, 'sine', 0.15, 0.08);
    },
    bad: function () { beep(240, 0.16, 'triangle', 0.12, 0); },
    level: function () {
      beep(523, 0.09, 'sine', 0.14, 0);
      beep(784, 0.11, 'sine', 0.15, 0.1);
      beep(1046, 0.18, 'sine', 0.16, 0.2);
    }
  };

  function rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function buildQuestion() {
    var q = null;
    for (var attempt = 0; attempt < 10; attempt += 1) {
      var candidate = cfg.makeQuestion(level, { lastPrompt: lastPrompt, round: roundId });
      if (!candidate) break;
      q = candidate;
      if (q.prompt !== lastPrompt) break;
    }
    if (!q) return null;
    lastPrompt = q.prompt;
    var options = Array.isArray(q.options) ? q.options.slice() : [];
    if (!options.length && q.ans !== undefined) options = [q.ans].concat(q.wrong || []);
    var answerText = String(q.ans);
    var cleaned = [];
    for (var i = 0; i < options.length; i += 1) {
      var text = String(options[i]);
      if (cleaned.indexOf(text) === -1) cleaned.push(text);
    }
    if (cleaned.indexOf(answerText) === -1) cleaned.unshift(answerText);
    q.options = shuffle(cleaned);
    q.answerText = answerText;
    return q;
  }

  function render(shouldSpeak) {
    roundId += 1;
    var myRound = roundId;
    locked = false;
    current = buildQuestion();
    if (!current) return;

    if (qLabel) qLabel.textContent = current.label || 'Bé hãy chọn đáp án đúng!';
    if (questionEl) questionEl.textContent = current.prompt || '';
    if (visualEl) {
      visualEl.innerHTML = current.visual || '';
      visualEl.hidden = !current.visual;
    }
    if (explainEl) {
      explainEl.textContent = current.explain || '';
      explainEl.hidden = true;
    }
    if (homeBox) homeBox.hidden = true;
    if (homeText) homeText.textContent = current.home || '';
    if (msgEl) {
      msgEl.textContent = 'Chọn đáp án đúng nhé!';
      msgEl.style.color = '#2f5f8f';
    }
    if (answersEl) {
      answersEl.innerHTML = '';
      current.options.forEach(function (optionText) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ans';
        btn.textContent = optionText;
        btn.addEventListener('click', function () {
          hasUserGesture = true;
          pick(btn, optionText, myRound);
        });
        answersEl.appendChild(btn);
      });
    }
    if (shouldSpeak || hasUserGesture) {
      speak(current.speech || current.prompt);
    }
  }

  function pick(btn, value, myRound) {
    if (locked || myRound !== roundId || !current) return;
    ensureAudio();
    locked = true;
    var buttons = answersEl ? Array.prototype.slice.call(answersEl.querySelectorAll('.ans')) : [];
    var isCorrect = value === current.answerText;

    buttons.forEach(function (b) {
      b.disabled = true;
      if (b.textContent === current.answerText) b.classList.add('good');
    });
    if (!isCorrect) btn.classList.add('bad');

    if (isCorrect) {
      score += 10;
      correctCount += 1;
      var praises = ['Giỏi lắm! 🌟', 'Đúng rồi! 🎉', 'Tuyệt vời! 💪', 'Xuất sắc! 🏆'];
      var msg = praises[rand(0, praises.length - 1)];
      if (LEVELS > 1) {
        var newLevel = Math.min(LEVELS, 1 + Math.floor(correctCount / PER_LEVEL));
        if (newLevel !== level) {
          level = newLevel;
          msg = 'Lên cấp ' + level + '! Cố lên! 🚀';
          sfx.level();
          speak(msg);
        } else {
          sfx.good();
          speak(msg);
        }
      } else {
        sfx.good();
        speak(msg);
      }
      if (msgEl) {
        msgEl.textContent = msg;
        msgEl.style.color = '#1f7a3a';
      }
      if (score > best) {
        best = score;
        saveBest();
        if (bestEl) bestEl.textContent = String(best);
      }
    } else {
      sfx.bad();
      if (msgEl) {
        msgEl.textContent = 'Chưa đúng rồi. Đáp án đúng là ' + current.answerText + '.';
        msgEl.style.color = '#b03a3a';
      }
      speak('Chưa đúng rồi. Đáp án đúng là ' + current.answerText + '. ' + (current.explain || ''));
    }

    if (explainEl) {
      explainEl.textContent = current.explain || '';
      explainEl.hidden = !current.explain;
    }
    if (homeBox) {
      homeBox.hidden = !current.home;
      if (homeText) homeText.textContent = current.home || '';
    }
    if (scoreEl) scoreEl.textContent = String(score);
    if (levelEl) levelEl.textContent = String(level);
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      hasUserGesture = true;
      ensureAudio();
      sfx.tap();
      render(true);
    });
  }
  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      hasUserGesture = true;
      ensureAudio();
      sfx.tap();
      if (current) speak(current.speech || current.prompt);
    });
  }
  if (muteBtn) {
    muteBtn.addEventListener('click', function () {
      hasUserGesture = true;
      soundOn = !soundOn;
      saveMute();
      updateMuteUI();
      if (!soundOn) stopSpeech();
      else if (current) speak(current.speech || current.prompt);
    });
  }
  document.addEventListener('pointerdown', function () {
    hasUserGesture = true;
    ensureAudio();
  }, { once: true, passive: true });

  updateMuteUI();
  if (LEVELS <= 1) {
    var levelPill = levelEl ? levelEl.closest('.pill') : null;
    if (levelPill) levelPill.hidden = true;
  }
  render(false);
})();
