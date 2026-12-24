/* Tối ưu không gian trình bày cho Góc Game Vui (Star Catch).
 * Chèn vào cuối <head> của từng game: <script src="../shared/compact.js?v=20261224"></script>
 * - Nhận diện iframe (Siêu App) -> thêm class is-embedded lên <html>.
 * - Bơm CSS override sau CSS của game để ẩn tiêu đề/mô tả lặp, giảm padding,
 *   đưa vùng đáp án/canvas lên sớm. Không đổi logic, điểm, âm thanh hay TTS.
 */
(function () {
  var doc = document;
  var root = doc.documentElement;
  if (window.self !== window.top) root.classList.add('is-embedded');
  if (doc.getElementById('sc-compact-style')) return;

  var css = [
    /* --- Khi chạy trong iframe hub: bỏ tên app/mô tả lặp, giảm chrome --- */
    'html.is-embedded body{padding-top:4px;padding-left:4px;padding-right:4px}',
    'html.is-embedded .app{min-height:calc(100dvh - 4px)}',
    'html.is-embedded .wrap>h1,html.is-embedded .app>h1,html.is-embedded .title-wrap>h1,html.is-embedded header h1,html.is-embedded .hero>h1{display:none}',
    'html.is-embedded .sub,html.is-embedded header .subtitle,html.is-embedded .title-wrap .subtitle,html.is-embedded .hero .subtitle{display:none}',
    /* Lưu ý: KHÔNG ẩn .footer chung — abc-vui dùng .footer chứa nút Nghe lại/Chữ khác. */
    'html.is-embedded .prompt-label,html.is-embedded .note,html.is-embedded .footer-note{display:none}',
    'html.is-embedded .app{padding:6px 6px 8px;gap:6px}',
    'html.is-embedded .topbar,html.is-embedded .top{margin-bottom:6px}',
    'html.is-embedded .hud{margin-bottom:6px}',
    'html.is-embedded .row{margin-top:8px}',
    /* Canvas action: bỏ tiêu đề/ghi chú -> nới canvas theo chiều cao còn lại */
    'html.is-embedded canvas{width:min(100%,max(160px,calc((100dvh - 150px) * 2 / 3)))}',
    /* --- Màn nhỏ kể cả mở trực tiếp --- */
    '@media (max-width:560px){',
    '  body{padding-top:8px;padding-left:8px;padding-right:8px}',
    '  .app{min-height:calc(100dvh - 8px);padding:8px 8px 12px;gap:8px}',
    '  .wrap>h1,.app>h1,.title-wrap>h1,header h1,.hero>h1{font-size:22px}',
    '  .sub,header .subtitle,.title-wrap .subtitle,.hero .subtitle{display:none}',
    '  .prompt-label,.note{display:none}',
    '  .topbar,.top{margin-bottom:6px}',
    '  .hud{margin-bottom:6px}',
    '  .row{margin-top:8px}',
    /* Hàng nút phụ (Nghe lại / Gợi ý / Câu khác) luôn 1 hàng, nút vẫn >= 44px. */
    '  .controls{flex-wrap:nowrap;gap:6px}',
    '  .controls>*{flex:1 1 0;min-width:0}',
    '  .ctrl-btn{padding-left:10px;padding-right:10px}',
    /* Bớt pill "Kỷ lục" ở màn nhỏ để topbar không xuống 2 dòng (điểm vẫn giữ). */
    '  .pill.best,.badge.best,.pill:has(#best),.badge:has(#best),.score-box:has(#best){display:none}',
    '}',
    /* Màn rất thấp (320x568): ABC giữ chữ cái lớn + lưới đáp án, bỏ khối emoji/từ minh họa. */
    '@media (max-width:560px) and (max-height:640px){',
    '  .hero-emoji{display:none}',
    '  .big-letter{font-size:56px;min-width:56px}',
    '  .card:has(.big-letter){padding:8px 12px}',
    '  .card .hero{margin:4px auto 0}',
    '  .message{padding-top:4px;padding-bottom:4px}',
    /* ABC: hàng nhóm chữ cái cuộn ngang 1 dòng; bỏ dải sao thưởng trang trí. */
    '  .groups{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:2px}',
    '  .footer{gap:4px}',
    '  .footer .stars{display:none}',
    '}'
  ].join('\n');

  var style = doc.createElement('style');
  style.id = 'sc-compact-style';
  style.textContent = css;
  doc.head.appendChild(style);
})();
