# Messenger (`com.facebook.orca`) — 4-Tab Mobile UI Study

> **Measured on device:** Vivo `PD2445M` (`V2445A`), `1080×2408 px` @ `480 dpi` (`scale = 3.0` → **`360 × 802.7 dp`** viewport)  
> **Method:** Live `uiautomator dump` across all 4 bottom tabs (structural bounds & hierarchy only; no private user data).  
> **Purpose:** Reference blueprint for **English Singularity**'s 4-tab mobile shell (`Today`, `Skills`, `Words`, `Me`).

---

## 1. Global 4-Tab Shell Geometry (Identical Across All 4 Tabs)

| Region | Vertical Bounds (`dp`) | Height (`dp`) | Notes |
| --- | --- | --- | --- |
| **Status Bar Inset** | `0 → 38` | `38` | System status bar |
| **Top Header Bar** | `38 → 98` | **`60`** | Single-row header; title left (`x: 16..264`), `0–2` circular action buttons right (`32×32dp` at `y: 52`, `x: 272` & `x: 312`, `8dp` gap, `16dp` right margin) |
| **Main Scroll Stage** | `98 → 746` | **`648`** | Single root `RecyclerView` (`0..360dp` full-bleed). **80.7% of total screen height** belongs to scrollable content |
| **Bottom Tab Bar** | `746.7 → 802.7` | **`56`** | `12dp` left/right inset; 4 equal tabs (`84×56dp` each, `44dp` inner icon+label stack centered with `4dp` top / `8dp` bottom padding) |

### Key Shell Takeaways vs. English Singularity
- **Dock height (`56dp` vs. `84px`)**: Messenger's `56dp` bottom bar saves **`~28dp`** of vertical viewport on every screen compared to an `84px` dock.
- **No hero banners or redundant telemetry strips in the header**: The header is strictly `60dp` tall, single-line, with at most 2 compact icon buttons.
- **Total node count per screen stays tiny (`92–133` nodes)**: Keeps layout passes, scroll, and touch hit-testing instant.

---

## 2. Per-Tab Breakdown

### Tab 1: Chats (`Đoạn chat`) — `133` nodes
- **Header:** Title + 2 circular icon buttons (`32×32dp` at `x: 272`, `312`).
- **In-scroll Search Pill:** `328×40dp` (`x: 16..344`, `y: 98.3..138.3`) placed **inside** the vertical `RecyclerView`, so it scrolls away when reading the list instead of permanently occupying `46dp`.
- **Horizontal Stories / Notes Rail:** Nested horizontal `RecyclerView` (`360×128dp`, `y: 144.3..272.3`) with `86×128dp` items.
- **List Rows:** Full-bleed **`360×72dp`** borderless `Button` rows (`56×56dp` avatar, 2-line text stack). `6` rows visible simultaneously (`y: 272.3..704.3`).

### Tab 2: People (`Mọi người`) — `116` nodes
- **Header:** Title only (`0` right action buttons).
- **Horizontal Cards Rail:** Nested horizontal `RecyclerView` (`360×168dp`, `y: 106..274`) with `100×168dp` cards.
- **Horizontal Filter / Segment Strip:** Nested horizontal `RecyclerView` (`360×48dp`, `y: 290..338`) with `48dp`-tall pill tabs (`172×48dp`, `141×48dp`).
- **List Rows:** Full-bleed **`360×72dp`** borderless rows (`56×56dp` avatar).

### Tab 3: Notifications (`Thông báo`) — `108` nodes
- **Header:** Title only (`0` right action buttons).
- **Section Header / Spacer:** `360×20dp` lightweight group label (no card wrapper).
- **Variable-Height Action Rows:** `360×72dp` / `360×73dp` for standard notifications, expanding to **`360×89dp`** when inline action buttons (`120×36dp`, `72×36dp`) are present.

### Tab 4: Menu (`Tab Menu`) — `92` nodes
- **Header:** Title + 1 circular Settings icon button (`32×32dp` at `x: 312, y: 52`).
- **Settings / Navigation Rows:** Full-bleed **`360×56dp`** borderless rows (`10` rows visible simultaneously!).
- **Group Separation:** Uses a clean **`360×6dp`** surface divider between groups instead of nested bordered cards.

---

## 3. Core UI Patterns Worth Adopting in English Singularity

1. **56dp Bottom Tab Bar (`84px` → `56–60px` + safe-area inset):**
   - Immediately frees `~24px` of vertical space on `375×667` and `360×800` phones, giving zero-scroll screens (`#tenses`, `#sounds`, `#escape`, `#mediate`) extra breathing room.
2. **Scrollable Search / Filter Bars (No Sticky Sub-Headers):**
   - Put secondary filter pills / search bars inside the scrollable container so they scroll out of the way when the learner starts reading or drilling.
3. **Flat Full-Bleed List Rows (`56dp` for Settings/Menu, `72dp` for Content Hubs):**
   - Replace bordered card-in-card boxes on `Skills`, `Words`, and `Me` hubs with full-bleed `56–72dp` rows separated by hairline dividers or `6–8dp` tonal gaps.
4. **Strict `RecyclerView` / Single-Axis Scroll Discipline:**
   - Horizontal rails (`128–168dp` tall) sit inside the vertical scroll stage as self-contained horizontal scrollers, never competing with vertical rubber-band overscroll.
5. **Minimal Header Chrome (`60dp` max):**
   - Keep headers to title + 1–2 icon buttons; avoid multi-line banners above active drills.
