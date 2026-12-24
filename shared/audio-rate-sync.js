// Đọc tốc độ đọc dùng chung của Siêu App và áp dụng cho audio/TTS trong game.
// Các game mới 6–11 tuổi dùng file dùng chung này thay vì chép lại inline.
(function () {
  var K = 'sieu-app-audio-rate';
  var S = 'sieu-app-hoc-tap-settings-v1';
  function getRate() {
    try {
      var r = Number(localStorage.getItem(K));
      if (r >= 0.5 && r <= 1.8) return r;
      var o = JSON.parse(localStorage.getItem(S) || 'null');
      var r2 = Number(o && o.audioRate);
      if (r2 >= 0.5 && r2 <= 1.8) return r2;
    } catch (e) {}
    return 1;
  }
  var cur = getRate();
  window.__sieuAppAudioRate = cur;
  function skipUrl(u) {
    return /instruments\/|\/beat\/|\/sfx\/|lullaby|music-box/i.test(String(u || ''));
  }
  var OP = window.HTMLMediaElement && HTMLMediaElement.prototype.play;
  if (OP) {
    HTMLMediaElement.prototype.play = function () {
      try {
        var src = this.currentSrc || this.src || '';
        if (!skipUrl(src)) {
          var r = getRate();
          if ('preservesPitch' in this) this.preservesPitch = true;
          this.defaultPlaybackRate = r;
          this.playbackRate = r;
        }
      } catch (e) {}
      return OP.apply(this, arguments);
    };
  }
  if (window.SpeechSynthesis && SpeechSynthesis.prototype.speak) {
    var OS = SpeechSynthesis.prototype.speak;
    SpeechSynthesis.prototype.speak = function (u) {
      try {
        if (u && typeof u === 'object') u.rate = getRate();
      } catch (e) {}
      return OS.apply(this, arguments);
    };
  }
  window.addEventListener('message', function (ev) {
    if (ev && ev.data && ev.data.type === 'sieu-app-audio-rate') {
      var r = Number(ev.data.rate);
      if (r >= 0.5 && r <= 1.8) {
        cur = r;
        window.__sieuAppAudioRate = r;
        try { localStorage.setItem(K, String(r)); } catch (e) {}
      }
    }
  });
  window.addEventListener('storage', function (ev) {
    if (!ev || ev.key === K || ev.key === S) {
      cur = getRate();
      window.__sieuAppAudioRate = cur;
    }
  });
})();
