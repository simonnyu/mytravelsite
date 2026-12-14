# 🧭 Travel Compass（隨身旅圖）

[English](#english) | [繁體中文](#繁體中文)

---

<a id="english"></a>
## English

A personal travel companion side project built with static HTML, CSS, and JavaScript. Designed around a **backend-free, login-free, local-first** workflow so structured trip JSON files can be saved to a mobile home screen (PWA) and referenced on the go.

* **Live Site:** [simonnyu.github.io/mytravelsite](https://simonnyu.github.io/mytravelsite/)
* **Trip Guide & Generator:** [guide.html](https://simonnyu.github.io/mytravelsite/guide.html)

### Why This Project

Planning an independent trip often means bouncing between spreadsheets, map bookmarks, and AI chats, while many travel apps require creating an account and syncing personal plans to a cloud server. This project explores a lighter alternative:

* **Data stays on your device:** No backend server or database. Itineraries, packing checklists, favorites, and preferences are stored locally in the browser's `localStorage`.
* **Bring Your Own Key (BYOK):** AI and place-search features are optional. Add your own API keys only if needed; browsing itineraries and using basic tools works without any keys.
* **Real places first, AI curation second:** Nearby discovery prioritizes fetching real venues via Google Places, sorting them locally by distance and operating status before asking AI to summarize key details—helping reduce the risk of closed or hallucinated places.

### Key Features

* **Portable Itinerary & Travel Wallet:** Countdown dashboard, daily timeline, flight cards (with public route lookup), hotel stays with local-language taxi show cards, weather, currency converter, budget overview, and packing checklist.
* **Traveler Preferences & Trip Generator (`guide.html`):** Quick tap-based setup to capture travel pace and preferences, helping turn either an existing draft (J-type planners) or a flights-and-hotels outline (P-type flexible travelers) into compatible trip JSON.
* **Nearby Radar & Swipe Picking:** Caches scanned nearby spots locally, estimates distance and detour effort, and lets you review candidates in a swipe deck or grouped list; place drawers also support quick on-demand summaries.
* **Device-to-Device Sync & Companion Matching:** Supports in-app QR codes (multi-frame cycling for larger trips) and plain-text shortcodes so syncing and smart merging can stay inside a home-screen web app while preserving each user's personal checklist, favorites, and settings. Also includes lightweight J/P role separation, daytime gap sync reminders, and companion swipe matching.
* **Bilingual UI & Translation:** Built-in Traditional Chinese and English interfaces, with optional AI translation between Chinese and English before sharing while keeping coordinates, map links, and local taxi cards intact.

### Data & Notes

* Trip data, personal settings, and API keys are stored locally in the browser. Sharing or exporting for companions removes API keys and common booking notes by default.
* Outbound requests are limited to user-configured AI / Google Places services and public utility APIs for weather, exchange rates, and flight routes.
* AI-generated summaries, translations, and time estimates are for reference only. Please confirm live opening hours, prices, and transit updates on-site or via Google Maps.

### Acknowledgements

* Weather data: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)
* In-app camera QR decoding fallback: [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0)
* Currency exchange rates: [fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api) (CC0-1.0)
* Flight route & aircraft data: [ADSBdb](https://github.com/mrjackwills/adsbdb) (MIT)

---

<a id="繁體中文"></a>
## 繁體中文

一個以純靜態網頁（HTML / CSS / JavaScript）製作的個人旅遊輔助 Side Project，主打**無後端、免登入、以瀏覽器本機儲存為主**，方便將整理好的行程 JSON 存成手機主畫面（PWA）隨身查看。

* **線上頁面**：[simonnyu.github.io/mytravelsite](https://simonnyu.github.io/mytravelsite/)
* **行程整理與引導頁**：[guide.html](https://simonnyu.github.io/mytravelsite/guide.html)

### 為什麼做這個專案

排自由行時常要在試算表、地圖收藏與 AI 對話間來回切換，多數旅遊工具也需要註冊帳號或將行程存上雲端。這個專案想嘗試另一種較輕量的做法：

* **資料留在各自裝置**：不架設後端伺服器與資料庫，行程、行李勾選、收藏與個人偏好皆存在瀏覽器本機的 `localStorage`。
* **自帶金鑰（BYOK）**：AI 與地點檢索為選配功能，有需要再填入自己的 API Key；未設定金鑰也能正常瀏覽行程與使用基本工具。
* **先查實店、再由 AI 整理**：探索周邊時優先透過 Google Places 取得實際店家，在前端依距離與營業狀態排序後再請 AI 整理重點，減少直接問 AI 容易遇到已歇業或虛構店家的狀況。

### 主要功能

* **隨身行程與票宿整理**：包含看板倒數、每日時間軸、航班資訊（搭配公開航線查詢）、住宿與當地語言司機出示卡、天氣、匯率換算、預算與行李清單。
* **旅人偏好與行程產生（`guide.html`）**：透過簡單選項記錄旅遊節奏與偏好，輔助將既有行程草稿（J 人）或僅有機酒的骨架（P 人）整理成對應的行程 JSON。
* **周邊雷達與滑卡挑選**：快取掃描過的周邊店家，在前端估算距離與順路程度後，以滑卡或清單方式挑選口袋名單；單點抽屜內也提供快速重點整理。
* **裝置間同步與同行配對**：支援 App 內建 QR Code（長行程採多幀輪播）與純文字短碼傳遞，盡量在主畫面網頁 App 內就能完成同步與智慧合併（保留各自的個人紀錄與設定）；亦提供簡單的 J/P 分工、日間空檔同步提醒與旅伴滑卡共識比對。
* **中英雙語介面與翻譯**：內建繁中與英文介面，分享前可選擇透過 AI 在中英文間翻譯行程文字，同時保留原本的座標、連結與司機字卡。

### 資料與使用提醒

* 行程資料、個人設定與 API Key 僅保存於使用者瀏覽器本機；匯出或分享給旅伴時會預設移除 API Key 與常見訂位備註。
* 外部連線僅限使用者自行設定的 AI / Google Places 服務，以及天氣、匯率、航線等公開查詢介面。
* AI 整理的重點、翻譯與時間估算僅供參考，實際營業狀態、票價與交通變動仍以現場或 Google Maps 公告為準。

### 開源工具與資料致謝

* 氣象資料：[Open-Meteo](https://open-meteo.com/)（CC BY 4.0）
* 內建相機 QR 解碼備援：[jsQR](https://github.com/cozmo/jsQR)（Apache-2.0）
* 匯率資料：[fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api)（CC0-1.0）
* 航班航線與機型資料：[ADSBdb](https://github.com/mrjackwills/adsbdb)（MIT）
