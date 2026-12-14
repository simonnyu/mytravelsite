# 🧭 Travel Compass

A personal travel companion side project built with static HTML, CSS, and JavaScript. Designed around a **backend-free, login-free, local-first** workflow so structured trip JSON files can be saved to a mobile home screen (PWA) and referenced on the go.

* **Live Site:** [simonnyu.github.io/mytravelsite](https://simonnyu.github.io/mytravelsite/)
* **Trip Guide & Generator:** [guide.html](https://simonnyu.github.io/mytravelsite/guide.html)

---

## Why This Project

Planning an independent trip often means bouncing between spreadsheets, map bookmarks, and AI chats, while many travel apps require creating an account and syncing personal plans to a cloud server. This project explores a lighter alternative:

* **Data stays on your device:** No backend server or database. Itineraries, packing checklists, favorites, and preferences are stored locally in the browser's `localStorage`.
* **Bring Your Own Key (BYOK):** AI and place-search features are optional. Add your own API keys only if needed; browsing itineraries and using basic tools works without any keys.
* **Real places first, AI curation second:** Nearby discovery prioritizes fetching real venues via Google Places, sorting them locally by distance and operating status before asking AI to summarize key details—helping reduce the risk of closed or hallucinated places.

---

## Key Features

* **Portable Itinerary & Travel Wallet:** Countdown dashboard, daily timeline, flight cards (with public route lookup), hotel stays with local-language taxi show cards, weather, currency converter, budget overview, and packing checklist.
* **Traveler Preferences & Trip Generator (`guide.html`):** Quick tap-based setup to capture travel pace and preferences, helping turn either an existing draft (J-type planners) or a flights-and-hotels outline (P-type flexible travelers) into compatible trip JSON.
* **Nearby Radar & Swipe Picking:** Caches scanned nearby spots locally, estimates distance and detour effort, and lets you review candidates in a swipe deck or grouped list; place drawers also support quick on-demand summaries.
* **Device-to-Device Sync & Companion Matching:** Supports in-app QR codes (multi-frame cycling for larger trips) and plain-text shortcodes so syncing and smart merging can stay inside a home-screen web app while preserving each user's personal checklist, favorites, and settings. Also includes lightweight J/P role separation, daytime gap sync reminders, and companion swipe matching.
* **Bilingual UI & Translation:** Built-in Traditional Chinese and English interfaces, with optional AI translation between Chinese and English before sharing while keeping coordinates, map links, and local taxi cards intact.

---

## Data & Notes

* Trip data, personal settings, and API keys are stored locally in the browser. Sharing or exporting for companions removes API keys and common booking notes by default.
* Outbound requests are limited to user-configured AI / Google Places services and public utility APIs for weather, exchange rates, and flight routes.
* AI-generated summaries, translations, and time estimates are for reference only. Please confirm live opening hours, prices, and transit updates on-site or via Google Maps.

---

## Acknowledgements

* Weather data: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)
* In-app camera QR decoding fallback: [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0)
* Currency exchange rates: [fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api) (CC0-1.0)
* Flight route & aircraft data: [ADSBdb](https://github.com/mrjackwills/adsbdb) (MIT)
