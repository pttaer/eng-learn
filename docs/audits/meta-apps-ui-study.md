# Meta Apps (Messenger, Facebook, Instagram) — Mobile UI & Architecture Study

> **Device:** Vivo `PD2445M` (`V2445A`), `1080×2408 px` @ `480 dpi` (`scale = 3.0` → **`360 × 802.7 dp`** viewport)  
> **Method:** Live `uiautomator dump` across all primary tabs & drawers of `com.facebook.orca` (Messenger), `com.facebook.katana` (Facebook), and `com.instagram.android` (Instagram).  
> **Goal:** Extract proven mobile UI/UX patterns, exact `dp` proportions, navigation ergonomics, and scroll behavior to plan upgrades for **English Singularity**'s 4-tab mobile shell (`Today`, `Skills`, `Words`, `Me`).

---

## 1. Side-by-Side Shell Architecture (`360 × 802.7 dp`)

| Dimension / Pattern | Messenger (`orca`) | Facebook (`katana`) | Instagram (`android`) | English Singularity (Current) |
| --- | --- | --- | --- | --- |
| **Tab Navigation Placement** | **Bottom Bar** (`4` tabs) | **Top Tab Strip** (`6` tabs, `y: 82→126` or `38→82`) | **Bottom Bar** (`5` tabs, icon-only) | **Bottom Bar** (`4` tabs) |
| **Bottom Bar Height** | **`56dp`** (`4×84dp`, `12dp` side inset) | **`0dp`** (no bottom bar!) | **`64dp`** (`5×62.3dp`, `24dp` side inset, `48dp` targets) | **`~84px`** (`--safe-bottom-dock`) |
| **Top Header Height** | **`60dp`** (`y: 38→98`) | **`44dp`** brand bar + **`44dp`** tab bar (brand bar collapses on secondary tabs!) | **`56dp`** (`y: 38→94`, left/right `48×56dp` buttons) | Variable header / back bar (`44px` + padding + segmented controls) |
| **Main Scroll Stage** | `648dp` (`y: 98→746`, `80.7%`) | `764.7dp` (`y: 38→802.7`, **`95.3%`** — scrolls under translucent top bar!) | `802.7dp` (`y: 0→802.7`, **`100%`** edge-to-edge under top & bottom bars!) | Boxed inside `#workspace-mount` below fixed header & above `84px` dock |
| **Horizontal Swipe Between Tabs** | No (tap bottom tabs) | **Yes** (`ViewPager` + `HorizontalScrollView`) | **Yes** (`ViewPager` on Home↔DM/Camera, Profile sub-tabs) | Sub-cards swipe only |
| **Node Count / Screen** | `92–133` nodes | `100–217` nodes | `104–193` nodes | Higher DOM nesting on hub/cards |

---

## 2. Detailed App-by-App Findings

### A. Messenger (`com.facebook.orca`) — Cleanest 4-Tab Utility Model
*(Full tab metrics also in [messenger-ui-study.md](file:///e:/Eng/docs/audits/messenger-ui-study.md))*

1. **Compact `56dp` 4-Tab Dock:**
   - `4` equal tabs (`84×56dp` each) inside a `360×56dp` bar (`12dp` left/right padding).
   - Inner icon+label stack is `44dp` tall (`4dp` top / `8dp` bottom padding).
2. **In-Scroll Search (`40dp`):**
   - Search pill (`328×40dp`, `16dp` side margins) lives **inside** the vertical `RecyclerView` (`y: 98.3→138.3`). It scrolls out of view as soon as the user scrolls down.
3. **Flat Borderless List Rows (`72dp` content / `56dp` settings):**
   - Chat & People tabs use full-bleed `360×72dp` borderless rows (`56×56dp` avatar + 2-line stack).
   - Menu tab (`Tab 4`) uses **`360×56dp`** compact rows (10 visible at once!) separated only by **`360×6dp`** tonal section dividers — zero card borders.
4. **Nested Horizontal Rails:**
   - Stories/Notes (`360×128dp`) and People Cards (`360×168dp`) are horizontal `RecyclerView`s embedded inside the vertical `RecyclerView`, with `48dp` horizontal filter pills (`y: 290→338` on Tab 2).

---

### B. Facebook (`com.facebook.katana`) — Collapsing Chrome & Maximum Vertical Canvas
1. **Top Tab Strip + Collapsing Brand Bar (`44dp` + `44dp`):**
   - On Feed (`Trang chủ`), Facebook shows a `44dp` brand header (`Menu 44×44`, `Logo 128×32`, `Create/Search/Messenger 44×44` each) above a `44dp` 6-tab `ActionBar$Tab` strip (`60×44dp` per tab).
   - **Critical Trick:** On secondary tabs (`Friends`, `Groups`, `Notifications`, `Profile`), Facebook **collapses/hides the 44dp brand bar**, pulls the `44dp` tab strip up to `y: 38..82`, and places a `44dp` contextual sub-bar (`Menu 34×44` + screen-specific `36×36` action buttons) at `y: 82.7..126.7`.
2. **Scrollable Filter Chips (`35–36dp` height):**
   - Friends and Groups tabs place a compact horizontal chip `RecyclerView` (`360×36dp` at `y: 126.7..162.7`) directly in the scroll flow — never a bulky multi-line control panel.
3. **Dense Scannable List / Action Rows:**
   - Notifications: `360×80dp` full-bleed rows (`6` visible at once), `44×44dp` overflow button.
   - Friends requests: `360×108dp` row with `112×36dp` dual pill CTAs (`Confirm` / `Delete`).
   - Profile tab: `360×60dp` header (`For you 123×36`, `Search 36×36`, `More 36×36`), `336×36dp` action buttons (`12dp` side inset), `360×48dp` profile section tabs.
4. **Slide-Out Drawer Menu (`316dp` wide + `44dp` peek):**
   - Tapping `Menu` opens a `316dp` drawer (`x: 0..316`), leaving **`44dp` (`x: 316..360`)** of the live screen peeking on the right as a 1-tap dismiss target.
   - Inside the drawer: `292×68dp` profile switcher card (`12dp` side inset), `316×106dp` horizontal shortcut strip (`76×106dp` tiles), and `292×40dp` / `316×44dp` expandable list rows.

---

### C. Instagram (`com.instagram.android`) — Edge-to-Edge Canvas & Visual Hierarchy
1. **True Full-Screen Edge-to-Edge Scroll (`360 × 802.7 dp`):**
   - The main `RecyclerView` spans `0..360 × 0..802.7dp`. Content scrolls cleanly **underneath** the top `56dp` header (`y: 38..94`) and bottom `64dp` tab bar (`y: 738.7..802.7`) with translucent/backdrop separation.
2. **Icon-Only Bottom Bar (`64dp` container, `48dp` hit targets, `24dp` side inset):**
   - Five `62.3×48dp` icon-only tabs centered inside `x: 24..336` (generous side breathing room avoids accidental edge-swipe back triggers!).
3. **Top Bar Symmetry (`56dp` height, `48×56dp` edge targets):**
   - Home: `Create` (`48×56` left), `Logo / Feed Switcher` (`264×41` center), `Heart/Activity` (`48×56` right).
   - Profile: `Create` (`48×56` left), `Username switcher` (`192×56`), `Threads` (`48×56`), `Options` (`48×56`).
   - Explore: Full-width `300×35.3dp` rounded search pill (`x: 12..312`) + `24×24dp` Saved icon (`x: 324`), sitting directly in the top bar without a separate title row!
4. **Grid & Rail Rhythm (`12dp` / `16dp` outer rhythm, `1–2dp` inner grid gaps):**
   - Explore grid: `3` columns (`119×159dp` tiles with `1.5dp` hairline gaps!).
   - Profile grid: `3` columns (`118.7×60.3dp` visible above fold), plus a horizontal `RecyclerView` (`360×202dp`, `156×202dp` highlight/feature cards) and story highlights (`360×104.3dp`, `93×104dp` items).
   - DM inbox: `328×48dp` search bar (`16dp` side inset) + horizontal active-notes rail (`98×144dp` items) + `360×76dp` full-bleed chat rows (`62×62dp` avatar).
5. **Swipe-Driven Navigation (`ViewPager`):**
   - Home ↔ DM / Camera transitions are driven by horizontal `ViewPager` swipes, and Profile sub-tabs (`Posts` / `Reels` / `Tagged`) also swipe horizontally inside a nested `ViewPager`.

---

## 3. Cross-App Design Rules (What All 3 Apps Do Consistently)

1. **Zero "Card-Inside-Card" Boxing for Lists:**
   - Every list screen (Chats, People, Notifications, Friends, Menu/Settings, DM) uses **full-bleed `360dp` borderless rows** (`56dp` for settings/menu, `72–80dp` for content rows). Cards with visible backgrounds/borders are reserved strictly for **horizontal carousels** (`76–156dp` wide) or **single focal hero cards** (`292×68dp` profile switcher).
2. **Consistent `12dp` / `16dp` Horizontal Gutter Standard:**
   - Search bars & primary buttons: `12dp` or `16dp` horizontal margin (`328dp` or `336dp` wide on `360dp`).
   - Full-bleed rows: `0dp` outer margin with `12–16dp` internal padding.
3. **Top Chrome Never Exceeds `56–60dp` (or Collapses on Scroll/Sub-Tabs):**
   - Search bars (`35–48dp`), filter chip strips (`36–48dp`), and secondary toolbars scroll away inside the `RecyclerView` or merge into the `44–56dp` header (like Instagram Explore's search bar).
4. **Bottom Dock Stays Compact (`56–64dp`) With Safe Side Insets (`12–24dp`):**
   - Keeping tabs inside `x: 12..348` (Messenger) or `x: 24..336` (Instagram) prevents conflicts with Android's system edge-back gesture!
5. **Horizontal Carousels Signal Affordance via Partial Off-Screen Peek:**
   - Notice tile widths: `86dp` (Messenger stories), `100dp` (Messenger People cards), `107dp` (Facebook stories), `156dp` (Instagram profile cards), `76dp` (Facebook menu tiles). Every width intentionally leaves the 3rd or 4th card **partially cut off at the right edge (`x = 360dp`)** so users immediately see it scrolls horizontally without needing arrows or scrollbars.
6. **Sub-Screen Back / Drawer Discipline:**
   - Sub-screens replace the multi-row shell with a single `44–56dp` top bar (`Back` icon `36–48dp` + title or search `EditText`), maximizing active task area.

---

## 4. High-Impact Upgrade Opportunities for English Singularity (Ready for Planning)

| Priority | Area in English Singularity | Pattern Borrowed | Expected Impact |
| --- | --- | --- | --- |
| **P0** | **Bottom Tab Bar (`84px` → `56–60px` + safe inset, `12dp` side inset)** | Messenger `56dp` dock | Reclaims `~24–28px` vertical space across every screen (`375×667` zero-scroll gets even cleaner, zero edge-gesture clash) |
| **P0** | **Edge-to-Edge Translucent Scroll Stage** | Instagram `802.7dp` full-bleed scroll | Content flows cleanly behind translucent top/bottom bars instead of clipping harshly at fixed boxes |
| **P1** | **Flat `56–72dp` Borderless List Rows on Hubs (`Skills`, `Words`, `Me`, `Settings`)** | Messenger Menu (`56dp`) & Chats (`72dp`) | Eliminates double-border clutter; fits more items per screen with cleaner visual hierarchy |
| **P1** | **In-Scroll Filter Pills & Search Bars** | Messenger Search (`40dp`), FB Chips (`36dp`) | Secondary filters (`Collocations`, `Grammar`, `Lexicon`, `Tenses`) scroll with content instead of eating permanent vertical height |
| **P1** | **Compact `44–56dp` Drill Header (Collapse Hero Banners on Mobile Drills)** | FB collapsing header & IG `56dp` bar | Removes repetitive banner cards above active exercises (`Habits`, `Reading`, `Writing`, `Listening`, `Speaking`) |
| **P2** | **Partial-Peek Horizontal Rails (`100–156dp` cards) + `6dp` Tonal Section Dividers** | IG/FB carousels & Messenger `6dp` dividers | Replaces stacked multi-card walls with scannable horizontal shelves + clean tonal section breaks |
