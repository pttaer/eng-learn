# English Singularity — App Flows (Chính & Phụ)

> **Cập nhật:** 2026-12-11  
> **Nguồn tham chiếu:** `web/src/core/router.ts`, `web/src/modules/ios-hubs.ts`, `web/src/main.ts`, `web/src/core/back-stack.ts`, `web/android/src/app/englishsingularity/MainActivity.java`

---

## 1. Flows chính (4 Tab gốc — Bottom Navigation)

### 1.0 Onboarding & Placement (Lần đầu vào app)
- **`OnboardingCheckin`**: Mở tự động (3 bước check-in) khi `!StorageManager.isPlacementDone()`.
- **`PlacementQuiz`**: Mở qua deep-link `#placement` hoặc `#quiz`.

### 1.1 Tab `Today` (`#tree` / `#singularity`)
- **Constellation Skill Tree / Daily Deck**: Lộ trình học hàng ngày, chuyển đổi chế độ 3D (`PerspectiveCanvas`), hoặc chạm vào node kỹ năng để đi thẳng tới bài luyện tương ứng.

### 1.2 Tab `Skills` (`#skills`) — Hub kỹ năng
- **4 kỹ năng cốt lõi:**
  - Reading (`#read`)
  - Writing (`#write`)
  - Listening (`#listen`)
  - Speaking (`#speak`)
- **Luyện chuyên sâu & tình huống:**
  - Mediation (`#mediate`)
  - Drills (`#drills`)
  - Escape Path (`#escape`)
  - Sounds / Accents (`#sounds`)
  - Email Builder (`#email`)

### 1.3 Tab `Words` (`#words`) — Hub từ vựng & ngữ pháp
- Vocabulary (`#vocab`)
- Collocations (`#colloc`)
- Grammar (`#grammar`)
- 12 Tenses (`#tenses` — truy cập qua Grammar)
- Speed Blitz (`#blitz`)
- **Mistake Vault** (`#mistakes` / `mistake-vault`): Kho lỗi sai để ôn lại.

### 1.4 Tab `Me` (`#me`) — Hồ sơ, tiến độ & cài đặt
- Analytics (`#analytics`)
- Habits (`#habits`)
- Exam Cockpit (`#cockpit`)
- Settings (`#settings`)
- **Radar Check** (`MultiSkillQuizModal`) & **Progression Modal**

---

## 2. Flows phụ (Overlays, Tiện ích & Native Bridges)

### 2.1 Global Overlays (mở đè lên view hiện tại)
- **Commute Audio Player**: Nghe audio nền khi di chuyển.
- **Floating Quick Notes**: Ghi chú nhanh dạng pill nổi.
- **Lexicon Drawer**: Tra từ nhanh ngay trong lúc đọc/luyện tập.
- **Spotlight Tour**: Hướng dẫn tương tác trên `#tree`.

### 2.2 Quick Toggles (trong tab `Me`)
- Đổi ngôn ngữ EN/VI (`lang-toggle`)
- Đổi giao diện (`theme-toggle`)
- Daily Budget (`budget-toggle`)
- Zen Mode (`zen-toggle`)
- Unlock All Tools (`full-mode-toggle`)

### 2.3 Android Native Deep-links (Widget & Notification)
- Các action `ACTION_OPEN_*` trong `MainActivity.java` điều hướng thẳng vào `#vocab`, `#read`, `#write`, `#listen`, `#speak`, `#habits`, `#quiz`, `#tree`, `#skills`, `#words`, `#me`.

---

## 3. BackState & Reset View
- **LIFO `BackStack`** (`web/src/core/back-stack.ts`): Nút Back Android (`MainActivity.onBackPressed()` → `window.__handleNativeBack()`) ưu tiên đóng overlay/modal trên cùng trước, sau đó mới lùi `routeStack` về `#tree` rồi mới thoát app.
- **Reset khi rời view** (`web/src/main.ts` → `handleRouteChange()`): Gọi `activeDossierHandle.teardown()`, `backStack.clear()`, xóa `#workspace-mount` và đưa scroll về `(0, 0)`.
- **Kiểm tra tự động:** `npm run test:views` (trong `web/`) test toàn bộ 23 view + 3 case BackState trên thiết bị ADB hoặc headless mobile.
