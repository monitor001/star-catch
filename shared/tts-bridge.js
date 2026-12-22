// Cầu nối TTS dùng chung cho 14 trò học tập trong Góc Game Vui (Star Catch):
// 1. Ưu tiên phát file MP3 VieNeu-TTS offline (../shared/audio/<key>.mp3) theo tts-manifest.json
// 2. Chờ manifestPromise tải xong (timeout 450ms) để không bỏ lỡ câu đầu tiên khi vừa mở game
// 3. Nếu câu động chưa có file MP3 & chạy trong Android APK -> tự gọi Capacitor TextToSpeech native
// 4. Cuối cùng fallback về window.speechSynthesis gốc của trình duyệt.
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__starCatchTtsPatched) return;
  window.__starCatchTtsPatched = true;

  var manifest = {};
  var manifestLoaded = false;
  var currentAudio = null;
  var playToken = 0;
  var isSpeakingNow = false;
  var speechWaiters = [];

  function notifySpeechDone() {
    isSpeakingNow = false;
    var list = speechWaiters.splice(0);
    for (var i = 0; i < list.length; i += 1) {
      try { list[i](); } catch (e) {}
    }
  }

  // Hẹn giờ chuyển câu thông minh: chờ đọc xong hoàn toàn câu khen/kết + nghỉ 450ms mới chuyển màn
  window.__starCatchAfterSpeech = function (fn, minDelayMs) {
    var delay = typeof minDelayMs === 'number' ? minDelayMs : 1500;
    var done = false;
    var innerTimer = null;
    var maxSafetyTimer = null;

    function runOnce() {
      if (done) return;
      done = true;
      if (maxSafetyTimer) clearTimeout(maxSafetyTimer);
      try { fn(); } catch (e) {}
    }

    // Giới hạn an toàn tối đa 6.5s để game không bao giờ bị treo
    maxSafetyTimer = setTimeout(runOnce, Math.max(delay + 1500, 6500));

    var outerTimer = setTimeout(function () {
      if (done) return;
      if (!isSpeakingNow) {
        runOnce();
        return;
      }
      speechWaiters.push(function () {
        if (done) return;
        innerTimer = setTimeout(runOnce, 450);
      });
    }, delay);

    return outerTimer;
  };

  var emojiRe;
  try {
    emojiRe = new RegExp('[\\p{Emoji_Presentation}\\p{Extended_Pictographic}\\uFE0F\\u200D]', 'gu');
  } catch (e) {
    emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\uFE0F\u200D]/gu;
  }

  function normalizeKey(text) {
    return String(text || '')
      .replace(emojiRe, ' ')
      .replace(/["“”'`]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function getCapacitorTTS() {
    try {
      var w = window;
      for (var depth = 0; depth < 5; depth += 1) {
        if (w.Capacitor && w.Capacitor.Plugins && w.Capacitor.Plugins.TextToSpeech) {
          return w.Capacitor.Plugins.TextToSpeech;
        }
        if (!w.parent || w.parent === w) break;
        w = w.parent;
      }
    } catch (e) { /* cross-origin iframe */ }
    return null;
  }

  var manifestPromise = fetch('../shared/tts-manifest.json?v=1')
    .then(function (r) { return r.ok ? r.json() : {}; })
    .then(function (data) {
      if (data && typeof data === 'object') manifest = data;
      manifestLoaded = true;
    })
    .catch(function () {
      manifestLoaded = true;
    });

  function waitForManifest(ms) {
    if (manifestLoaded) return Promise.resolve();
    return Promise.race([
      manifestPromise,
      new Promise(function (resolve) { setTimeout(resolve, ms || 450); }),
    ]);
  }

  if (typeof window.SpeechSynthesisUtterance === 'undefined') {
    window.SpeechSynthesisUtterance = function (text) {
      this.text = text || '';
      this.lang = 'vi-VN';
      this.rate = 1;
      this.pitch = 1;
      this.onstart = null;
      this.onend = null;
      this.onerror = null;
    };
  }

  var synth = window.speechSynthesis;
  var origSpeak = synth && typeof synth.speak === 'function' ? synth.speak.bind(synth) : null;
  var origCancel = synth && typeof synth.cancel === 'function' ? synth.cancel.bind(synth) : null;

  function stopAllAudio() {
    playToken += 1;
    isSpeakingNow = false;
    if (currentAudio) {
      try {
        currentAudio.onended = null;
        currentAudio.onerror = null;
        currentAudio.pause();
        currentAudio.currentTime = 0;
      } catch (e) {}
      currentAudio = null;
    }
    var capTts = getCapacitorTTS();
    if (capTts && typeof capTts.stop === 'function') {
      try {
        var res = capTts.stop();
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    }
    if (origCancel) {
      try { origCancel(); } catch (e) {}
    }
  }

  function patchedCancel() {
    stopAllAudio();
  }

  function patchedSpeak(utterance) {
    if (!utterance || !utterance.text) return;
    stopAllAudio();
    var myToken = playToken;
    var text = String(utterance.text);
    var lang = String(utterance.lang || 'vi-VN');
    var isVi = /^vi/i.test(lang);
    var fellBack = false;

    function fallbackNative() {
      if (fellBack || myToken !== playToken) return;
      fellBack = true;
      var capTts = getCapacitorTTS();
      if (capTts && typeof capTts.speak === 'function') {
        try {
          isSpeakingNow = true;
          if (typeof utterance.onstart === 'function') utterance.onstart();
          capTts.speak({
            text: text,
            lang: lang || 'vi-VN',
            rate: utterance.rate || 0.92,
            pitch: utterance.pitch || 1.0,
          }).then(function () {
            if (myToken === playToken) {
              notifySpeechDone();
              if (typeof utterance.onend === 'function') utterance.onend();
            }
          }).catch(function () {
            if (myToken === playToken) {
              isSpeakingNow = false;
              if (origSpeak) {
                try { origSpeak(utterance); } catch (e) {}
              } else {
                notifySpeechDone();
              }
            }
          });
          return;
        } catch (e) {}
      }
      if (origSpeak) {
        try {
          isSpeakingNow = true;
          var prevOnEnd = utterance.onend;
          var prevOnErr = utterance.onerror;
          utterance.onend = function (ev) {
            if (myToken === playToken) notifySpeechDone();
            if (typeof prevOnEnd === 'function') prevOnEnd.call(utterance, ev);
          };
          utterance.onerror = function (ev) {
            if (myToken === playToken) notifySpeechDone();
            if (typeof prevOnErr === 'function') prevOnErr.call(utterance, ev);
          };
          origSpeak(utterance);
        } catch (e) {
          notifySpeechDone();
        }
      } else {
        notifySpeechDone();
      }
    }

    function dispatch() {
      if (myToken !== playToken) return;
      if (isVi) {
        var key = manifest[normalizeKey(text)];
        if (key) {
          isSpeakingNow = true;
          var el = new Audio('../shared/audio/' + key + '.mp3');
          currentAudio = el;
          el.onplay = function () {
            if (myToken === playToken && typeof utterance.onstart === 'function') utterance.onstart();
          };
          el.onended = function () {
            if (currentAudio === el) currentAudio = null;
            if (myToken === playToken) {
              notifySpeechDone();
              if (typeof utterance.onend === 'function') utterance.onend();
            }
          };
          el.onerror = function () {
            el.onerror = null;
            if (currentAudio === el) currentAudio = null;
            fallbackNative();
          };
          el.play().catch(function () {
            el.onerror = null;
            if (currentAudio === el) currentAudio = null;
            fallbackNative();
          });
          return;
        }
      }
      fallbackNative();
    }

    if (isVi && !manifestLoaded) {
      isSpeakingNow = true;
      waitForManifest(450).then(dispatch);
    } else {
      dispatch();
    }
  }

  function applyPatch() {
    if (!synth) {
      window.speechSynthesis = {
        speak: patchedSpeak,
        cancel: patchedCancel,
        getVoices: function () { return []; },
      };
      return;
    }
    try {
      Object.defineProperty(synth, 'speak', { value: patchedSpeak, configurable: true, writable: true });
      Object.defineProperty(synth, 'cancel', { value: patchedCancel, configurable: true, writable: true });
    } catch (e) {
      try {
        synth.speak = patchedSpeak;
        synth.cancel = patchedCancel;
      } catch (e2) {}
    }
    if (synth.speak !== patchedSpeak && typeof window.SpeechSynthesis !== 'undefined' && window.SpeechSynthesis.prototype) {
      try {
        Object.defineProperty(window.SpeechSynthesis.prototype, 'speak', { value: patchedSpeak, configurable: true, writable: true });
        Object.defineProperty(window.SpeechSynthesis.prototype, 'cancel', { value: patchedCancel, configurable: true, writable: true });
      } catch (e3) {}
    }
  }

  applyPatch();
})();
