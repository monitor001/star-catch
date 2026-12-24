# Góc Game Vui (Star Catch)

26 mini-game học mà chơi và giải trí phản xạ cho bé 3–11 tuổi, chạy hoàn toàn offline trong trình duyệt.

## Nhóm trò chơi

- **8 game vui nhộn:** Bắt Sao, Lật Hình, Nhảy Nhảy, Chém Hoa Quả, Bảo Vệ Dải Ngân Hà, Né Xe, Đập Chuột, Xếp Số 2048.
- **11 game bé 3–5 tuổi:** màu sắc, đếm vật, hình dạng, con vật, to/nhỏ, trái cây, chữ ABC, cảm xúc, xe cộ, rau củ, so sánh số.
- **7 game 5–11 tuổi:** Phép Tính Nhanh, Ghép Chữ Vui, Giờ Nào Rồi, **Đo Lường Vui**, **Quy Luật Vui**, **Tiền & Mua Sắm**, **Thí Nghiệm Tại Nhà**.

## Bộ Toán & Khám Phá 6–11 tuổi

- `do-luong/` — đo độ dài, khối lượng, dung tích, thời gian; đổi đơn vị và bài toán nhiều bước.
- `quy-luat/` — quy luật dãy số, dãy hình, dãy chữ.
- `tien-mua-sam/` — tổng tiền, tiền thừa, đủ/thiếu, giảm giá, tiết kiệm.
- `thi-nghiem/` — 12 thí nghiệm an toàn, mỗi câu có hướng dẫn làm thử ở nhà cùng người lớn.

4 game dùng chung:

- `shared/learning-quiz.css` — giao diện và bảng màu theo từng game.
- `shared/learning-quiz.js` — câu hỏi, đáp án, điểm, kỷ lục, lên cấp, giọng đọc.
- `shared/audio-rate-sync.js` — nhận tốc độ đọc chung từ Siêu App.
- `shared/tts-bridge.js` — ưu tiên MP3 offline, sau đó TTS thiết bị.

Mỗi game lưu kỷ lục riêng (`do-luong-best-v1`, `quy-luat-best-v1`, `tien-mua-sam-best-v1`, `thi-nghiem-best-v1`) và dùng chung trạng thái tắt tiếng `star-catch-muted-v1`.

![Bộ Toán & Khám phá trong Góc Game Vui](docs/toan-kham-pha.png)

![Thí nghiệm tại nhà](docs/thi-nghiem.png)

## Chạy thử

Mở `index.html` qua server tĩnh, hoặc chạy từ Siêu App:

```bash
cd "APP Sieu App"
node serve.mjs
# Mở http://127.0.0.1:5180/app/star-catch/
```

Kiểm tra nhanh dữ liệu 4 game mới:

```bash
node tests/learning-games.test.mjs
```
