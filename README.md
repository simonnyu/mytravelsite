# 🧭 Travel Compass（隨身旅圖）

[English](#english) | [繁體中文](#繁體中文)

---

<a id="english"></a>
## English

A personal travel companion side project built with static HTML, CSS, and modular vanilla JavaScript. Designed around a **backend-free, login-free, local-first** workflow so structured trip JSON files can be saved to a mobile home screen (PWA) and referenced on the go.

* **Live Site:** [simonnyu.github.io/mytravelsite](https://simonnyu.github.io/mytravelsite/)
* **Trip Guide & Generator:** [guide.html](https://simonnyu.github.io/mytravelsite/guide.html)

### Why This Project

Planning an independent trip often means bouncing between spreadsheets, map bookmarks, and AI chats, while many travel apps require creating an account and syncing personal plans to a cloud server. This project explores a lighter alternative:

* **Data stays on your device:** No backend server or database. Itineraries, packing checklists, favorites, and preferences are stored locally in the browser's `localStorage` (with LZ-UTF16 compression).
* **Bring Your Own Key (BYOK):** AI and place-search features are optional. Add your own API keys only if needed; browsing itineraries and using basic tools works without any keys.
* **Real places first, AI curation second (Tri-Track BYOK Maps + 0-Key Pocket):** Nearby discovery works with **0 API keys** (swiping unscheduled backup spots from your trip JSON plus a context-aware Google Maps rescue loop) or via your own **Geoapify** (3,000 req/day free, no credit card), **TomTom Search API v2** (free developer tier, no credit card), or **Google Places API (New)** (optional Pro track with ratings and live open status). When using Gemini without a map key, strict anti-hallucination guardrails forbid guessing live "Open Now" status and mark hours as unverified.

### Key Features

* **Portable Itinerary, Smart Insertion & Live Tools:** Countdown dashboard, daily timeline with anchor-aware smart spot insertion (suggests the best day and preceding stop, with inline reorder/relocate/delete and editable day notes behind a collapsible edit toggle), flight cards (public route lookup), hotel local-language taxi show cards, weather, live currency converter, **categorized expense ledger** (1-tap log from FX converter), editable packing checklist, trip notes, emergency SOS cards, and a unified **Settings** tab.
* **Traveler Preferences & Trip Generator (`guide.html`):** Bilingual tap-based setup to capture travel pace, optional per-trip conditions/loyalty overrides, and a screenshot-friendly prompt mode—turning either an existing draft (J-type planners) or a flights-and-hotels outline (P-type flexible travelers) into ` ```json ` fenced trip JSON with a 1-step API setup guide.
* **Nearby Radar & Swipe Picking:** Temporarily caches scanned nearby spots locally on the device (400m spatial reuse with automatic expiration and 1-tap clear), estimates distance and detour effort, and lets you review candidates in a scenario-anchored swipe deck or grouped list; place drawers also support quick on-demand summaries.
* **2-Field Blank Trip & Offline PWA Shell:** Start a blank trip in 2 fields (destination + dates, no AI prompt needed) and reload saved trips offline via the same-origin Service Worker (`sw.js`) and `manifest.webmanifest`.
* **Device-to-Device Sync & Canvas Share Cards:** Supports in-app QR codes (multi-frame cycling for larger trips), plain-text shortcodes, and pure-Canvas PNG share cards (Daily Boarding Pass / Top Picks) via Web Share API for LINE groups. Also includes lightweight J/P role separation, daytime gap sync reminders, and companion swipe matching.
* **Bilingual UI & Translation:** Built-in Traditional Chinese and English interfaces, with optional AI translation between Chinese and English before sharing while keeping coordinates, map links, and local taxi cards intact.

### Project Structure

* `index.html` — Main PWA shell & local-first entry screen.
* `guide.html` — Bilingual travel preferences setup, 2-field blank starter, J/P prompt builder, JSON validator, and API setup guide.
* `sw.js` & `manifest.webmanifest` — Same-origin offline shell Service Worker (bypasses all external APIs) and static Web App Manifest.
* `core/` — Decoupled client-side modules:
  * `travel-core.css` — Dual-theme (Dark / Paper) responsive stylesheet.
  * `crypto-vault.js` — Trip schema normalizer, 2-field blank trip builder, and local multi-trip library (`TripVault`).
  * `tc-storage.js` — LZ-UTF16 localStorage wrapper, URL deflate codec, and HTML/URL sanitizers.
  * `tc-i18n.js` — Traditional Chinese / English UI dictionary and AI output language directive.
  * `tc-views.js` — Dashboard, daily itinerary, flights/hotels, explore lists, budget, categorized expense ledger, tools, and unified settings views.
  * `tc-sheet.js` — Native-style bottom sheet, timezone/operating checks, smart schedule insertion/reordering, smart lookup, and 3-second spot briefs.
  * `tc-ai-engine.js` & `tc-places.js` — Dual-engine AI router (Gemini / OpenAI) and tri-track map BYOK client (Geoapify Places, TomTom Search API v2 & Google Places API (New)).
  * `tc-settings.js` — Unified AI/map key setup drawer and local multi-trip workspace / export manager.
  * `tc-radar-dna.js` & `tc-explore-ai.js` — Preference profile, 6-category context-anchored swipe deck, and Explore AI concierge.
  * `tc-qr.js` — Pure-JS offline QR encoder, multi-frame QR player, and in-app camera scanner.
  * `tc-companion.js`, `tc-share-translate.js` & `tc-share-card.js` — J/P companion matching, smart sync nudges, AI translation, and pure-Canvas PNG group share cards.

### Data, Privacy & Map API Policy Notes

* Trip data, personal settings, and API keys are stored strictly locally in the browser. Companion share exports automatically remove API keys, common booking notes, and personal **expense logs** (`expenses`), while full personal backups keep expenses intact.
* Outbound requests are restricted by HTML Content Security Policy (CSP) to user-configured AI / Geoapify / TomTom / Google Places services and public utility APIs for weather, exchange rates, and flight routes.
* **Privacy-First Analytics:** Uses cookie-free **Cloudflare Web Analytics** solely for anonymous aggregate pageview counts; no trip JSON, locations, personal notes, or API keys are ever collected or transmitted.
* **Google Places API (New), Geoapify & TomTom Compliance:** Results from each provider remain strictly separated and display proper attribution (**Powered by Google**, **Powered by Geoapify**, or **© TomTom**) alongside external navigation links. Temporary local caching is stored solely on the user's personal device to reduce redundant queries, includes automatic expiration and a 1-tap clear option, and never builds a shared database or redistributes third-party map data.
* AI-generated summaries, translations, and time estimates are for reference only. Please confirm live opening hours, prices, and transit updates on-site or via Google Maps.

### Acknowledgements & Data Sources

* Place search & venue details (Tri-Track BYOK): [Geoapify Places](https://www.geoapify.com/) — *Powered by Geoapify*, [TomTom Search API v2](https://developer.tomtom.com/) — *© TomTom* & [Google Places API (New)](https://developers.google.com/maps/documentation/places/web-service/overview) — *Powered by Google*
* Weather data: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)
* Live GPS city/district reverse geocoding (on-demand only): [BigDataCloud Client-Side Reverse Geocoding](https://www.bigdatacloud.com/)
* In-app camera QR decoding fallback: [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0)
* Currency exchange rates: [fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api) (CC0-1.0)
* Flight route & aircraft data: [ADSBdb](https://github.com/mrjackwills/adsbdb) (MIT)

---

<a id="繁體中文"></a>
## 繁體中文

一個以純靜態網頁（HTML / CSS / 模組化 JavaScript）製作的個人旅遊輔助 Side Project，主打**無後端、免登入、以瀏覽器本機儲存為主**，方便將整理好的行程 JSON 存成手機主畫面（PWA）隨身查看。

* **線上頁面**：[simonnyu.github.io/mytravelsite](https://simonnyu.github.io/mytravelsite/)
* **行程整理與引導頁**：[guide.html](https://simonnyu.github.io/mytravelsite/guide.html)

### 為什麼做這個專案

排自由行時常要在試算表、地圖收藏與 AI 對話間來回切換，多數旅遊工具也需要註冊帳號或將行程存上雲端。這個專案想嘗試另一種較輕量的做法：

* **資料留在各自裝置**：不架設後端伺服器與資料庫，行程、行李勾選、收藏與個人偏好皆存在瀏覽器本機的 `localStorage`（內建 LZ-UTF16 無損壓縮）。
* **自帶金鑰（BYOK）**：AI 與地點檢索為選配功能，有需要再填入自己的 API Key；未設定金鑰也能正常瀏覽行程與使用基本工具。
* **先查實店、再由 AI 整理（三軌 BYOK 圖資＋0 Key 離線備案）**：探索周邊即使 **0 金鑰** 也能直接滑行程內建備案點並透過「情境補位卡」一鍵跳原生 Google Maps 確認實況；若想在 App 內直接掃實店，可自由切換 **Geoapify**（每日 3,000 次免費、免綁信用卡）、**TomTom Search API v2**（免費免綁信用卡）或 **Google Places API (New)**（選配解鎖星等與即時營業狀態）。只有 Gemini 而無圖資 Key 時，系統會強制鎖定防幻覺護欄，禁止猜測「今日營業中」並清楚標示公休待確認。

### 主要功能

* **隨身行程、智慧插隊與即時工具**：包含看板倒數、每日時間軸（支援依前情提要自動推薦天數與接續節點插隊，並以鉛筆按鈕收合上／下移、改天、兩段式刪除與每日筆記編輯）、航班資訊（搭配公開航線查詢）、住宿與當地語言司機出示卡、天氣、匯率換算、**分類記帳本**（算完匯率一鍵入帳）、可編輯的行李清單／行前筆記／應變聯絡，以及統一的 **⚙️ 設定** 分頁。
* **旅人偏好與行程產生（`guide.html`）**：中英雙語點擊式介面記錄旅遊節奏，支援**單趟限定條件／會員權益覆寫**與**截圖免打字模式**，輔助將既有草稿（J 人）或僅有機酒的骨架（P 人）產出 ` ```json ` 程式碼區塊格式 JSON，並內附免綁卡 API 一鍵設定指引。
* **周邊雷達與滑卡挑選**：本機暫存掃描過的周邊店家（400m 商圈復用，附自動到期與一鍵清除），在前端估算距離與順路程度後，以帶前情提要的滑卡或清單挑選口袋名單；單點抽屜內也提供即時重點整理。
* **2 欄空白開局與真離線 PWA 外殼**：新增「目的地＋日期」2 欄空白行程起手式（免跑 AI 5 秒進主 App），並透過同源 Service Worker（`sw.js`）與 `manifest.webmanifest` 讓斷網重開主畫面 PWA 仍可正常載入。
* **裝置間同步與群組分享圖卡**：支援 App 內建 QR Code（長行程採多幀輪播）、純文字短碼傳遞，以及純 Canvas PNG 群組分享圖卡（今日行程登機證／共識榜）一鍵分享至 LINE；亦提供 J/P 分工、空檔同步提醒與旅伴滑卡共識比對。
* **中英雙語介面與翻譯**：內建繁中與英文介面，分享前可選擇透過 AI 在中英文間翻譯行程文字，同時保留原本的座標、連結與司機字卡。

### 檔案與模組結構

* `index.html`：主 PWA 殼層與本機優先歡迎入口。
* `guide.html`：雙語口味設定、2 欄空白起手式、J/P 指令產生器、JSON 驗證與 API 教學頁。
* `sw.js`、`manifest.webmanifest`：同源離線外殼 Service Worker（嚴格繞過外部 API）與靜態 Web App Manifest。
* `core/`：解耦後的前端模組：
  * `travel-core.css`：暗黑／米色雙主題響應式樣式。
  * `crypto-vault.js`：行程資料正規化、2 欄空白行程產生器與本機多行程管理（`TripVault`）。
  * `tc-storage.js`：LZ-UTF16 壓縮儲存、URL 壓縮編解碼與 XSS／URL 淨化工具。
  * `tc-i18n.js`：繁體中文／英文介面辭典與 AI 輸出語言指令。
  * `tc-views.js`：看板、每日行程、票宿憑證、探索清單、預算、分類記帳、工具與統一設定視圖。
  * `tc-sheet.js`：原生感底部抽屜、目的地時區與營業檢查、智慧排程插隊／管理、智慧快查與 3 秒快篩卡。
  * `tc-ai-engine.js`、`tc-places.js`：雙引擎 AI 路由（Gemini / OpenAI）與三軌圖資 BYOK 客戶端（Geoapify、TomTom Search API v2 與 Google Places API (New)）。
  * `tc-settings.js`：AI／圖資金鑰設定抽屜與本機多行程工作區／匯出入管理模組。
  * `tc-radar-dna.js`、`tc-explore-ai.js`：口味偏好、6 大類情境錨點滑卡引擎與探索 AI 顧問。
  * `tc-qr.js`：純 JS 離線 QR 產生器、多幀輪播播放器與 App 內建相機掃碼器。
  * `tc-companion.js`、`tc-share-translate.js`、`tc-share-card.js`：J/P 旅伴共識配對、空檔同步提醒、AI 行程翻譯與純 Canvas PNG 群組分享圖卡。

### 資料、隱私與圖資 API 規範提醒

* 行程資料、個人設定與 API Key 僅保存於使用者瀏覽器本機；匯出「分享版」給旅伴時會預設移除 API Key、常見訂位備註與個人**記帳明細（`expenses`）**，選擇「個人完整備份」則會完整保留。
* 透過 HTML Content Security Policy（CSP）限制外部連線，僅允許使用者自行設定的 AI／Geoapify／TomTom／Google Places 服務，以及天氣、匯率、航線等公開查詢介面。
* **無 Cookie 匿名瀏覽計數**：僅使用 **Cloudflare Web Analytics** 統計整體頁面瀏覽人次，不使用任何 Cookie，也絕不收集或回傳您的行程 JSON、定位、個人筆記或 API 金鑰。
* **Google Places API (New)、Geoapify 與 TomTom 規範遵循**：三軌圖資結果互不混用，各依來源顯示 **Powered by Google**、**Powered by Geoapify** 或 **© TomTom** 歸屬標示並搭配外部地圖導航連結；本機暫存僅留存於各自裝置以減少重複查詢（附自動過期與一鍵清除功能），絕不建構共用圖資資料庫、公開散布或轉售。
* AI 整理的重點、翻譯與時間估算僅供參考，實際營業狀態、票價與交通變動仍以現場或 Google Maps 公告為準。

### 開源工具與資料來源致謝

* 地點檢索與商家資料（三軌 BYOK）：[Geoapify Places](https://www.geoapify.com/)（*Powered by Geoapify*）、[TomTom Search API v2](https://developer.tomtom.com/)（*© TomTom*）＆ [Google Places API (New)](https://developers.google.com/maps/documentation/places/web-service/overview)（*Powered by Google*）
* 氣象資料：[Open-Meteo](https://open-meteo.com/)（CC BY 4.0）
* 即時 GPS 城市與行政區反查（僅於使用者主動觸發定位時呼叫）：[BigDataCloud](https://www.bigdatacloud.com/)
* 內建相機 QR 解碼備援：[jsQR](https://github.com/cozmo/jsQR)（Apache-2.0）
* 匯率資料：[fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api)（CC0-1.0）
* 航班航線與機型資料：[ADSBdb](https://github.com/mrjackwills/adsbdb)（MIT）
