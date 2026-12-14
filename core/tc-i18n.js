(function (global) {
'use strict';
const LANG_STORAGE_KEY = 'trip_ui_lang_v1';
const SUPPORTED_LANGS = ['zh-TW', 'en'];
const LANG_META = {
'zh-TW': { code: 'zh-TW', short: '繁中', label: '🇹🇼 繁體中文', aiName: '台灣繁體中文（zh-TW）' },
en: { code: 'en', short: 'EN', label: '🇺🇸 English', aiName: 'natural, concise English' }
};
const DICT = {
'zh-TW': {
appName: '隨身旅圖',
tabDashboard: '看板',
tabItinerary: '行程',
tabFlights: '票宿',
tabExplore: '探索',
tabTools: '工具',
titleDashboard: '隨身旅圖',
titleItinerary: '每日行程',
titleFlights: '票宿憑證',
titleExplore: '探索',
titleTools: '工具箱',
topTrips: '📂 行程',
topOverview: '全天總覽',
topDaily: '單日分頁',
topBackHome: '回看板',
themePaper: '米色',
themeDark: '暗黑',
segTheme: '絕景',
segPoi: '美食',
segAi: '隨行 AI',
segMoney: '💱 匯率預算',
segChecklist: '✅ 行李',
segLogistics: '⚙️ 筆記設定',
segEmergency: '🛡️ 應變',
explorePlaceholder: '搜口袋地點，或直接問 AI（例：附近安靜咖啡、雨天備案）',
askAi: '✨ 問 AI',
fxTitle: '💱 即時匯率換算',
fxInputPh: '輸入金額',
fxClear: '歸零',
fxOutputLabel: '🇹🇼 約合台幣 (TWD)',
chkTitle: '✅ 行前打包進度',
chkPendingOnly: '只看未打包',
chkReset: '重置打勾',
welcomeTitle: '隨身旅圖\n零後端 AI 隨行旅遊助理',
welcomeSub: '不管你是把行程排好排滿的 J 人，還是只訂好機酒的 P 人——先花 30 秒設定旅人 DNA，就能帶著本機行程、順路雷達滑卡與 AI 顧問出發。',
welcomeDnaKicker: '🧬 STEP 1 · 30 秒認識我',
welcomeDnaEmpty: '設定同行身分、J/P 節奏、緊湊度與探店風格',
welcomeDnaStart: '開始設定 ›',
welcomeDnaEdit: '調整 ›',
welcomeImport: '📂 匯入 .json',
welcomeGuide: '🧭 J／P 人生成行程',
welcomeDemo: '👀 逛示範行程',
welcomeSavedTitle: '📱 這支手機已儲存的行程',
welcomeGuideTop: '📖 教學',
shareBtn: '🔗 分享行程連結（支援翻譯）',
shareSpotBtn: '分享此店',
dnaCardTitle: '30 秒旅人 DNA 調音',
dnaCardSub: '設定同行身分、J/P 節奏、緊湊度與探店風格',
dnaKicker: 'TRAVELER DNA CONSOLE',
dnaHeading: '30 秒認識我・旅人調音台',
dnaPassportKicker: 'LIVE TRAVELER PASSPORT · 即時預覽',
dnaPassportSub: '偏好與 Places 發查配方',
dnaSaveBtn: '✓ 儲存我的旅人 DNA',
dnaSkipBtn: '先略過',
dnaResetBtn: '↺ 重置預設',
dnaSavedToast: '✓ 已儲存旅人 DNA！Places 發查配方與本機演算法已同步',
dnaResetToast: '已重置旅人 DNA',
dnaQ1: '1. 這趟的身分與同行者',
dnaQ2a: '2A. 規劃習慣（J / P 風格）',
dnaQ2b: '2B. 行程緊湊度（獨立維度）',
dnaQ3: '3. 全球通用興趣（可複選 2–4 項，直接收斂發查類別）',
dnaQ4a: '4A. 探店風格（決定 Google Places 撈人氣名店或距離潛力股）',
dnaQ4b: '4B. 三條現場底線（消費 ／ 排隊 ／ 體力）',
dnaQ5: '5. 地雷避開與飲食禁忌（可複選，沒有可略過）',
dnaNotePh: '一句話補充（選填，如：喜歡老建築改造、晚上想找安靜看書咖啡館）',
dnaArchetypePlanJ: '精密策劃型',
dnaArchetypePlanBal: '骨幹留白型',
dnaArchetypePlanP: '隨興探索型',
dnaArchetypePacePacked: '高效率行軍',
dnaArchetypePaceMod: '順遊平衡',
dnaArchetypePaceFlex: '彈性機動',
dnaArchetypePaceSlow: '慢活細品',
dnaArchetypeDiscPop: '名店派',
dnaArchetypeDiscBal: '混搭派',
dnaArchetypeDiscGems: '潛力探店派',
dnaRecipePop: '經典名店派（POPULARITY）',
dnaRecipeDist: '探店潛力股（DISTANCE）',
dnaRecipeBalPop: '均衡混搭（POPULARITY）',
dnaRecipeBalDist: '均衡順路（DISTANCE）'
},
en: {
appName: 'Travel Compass',
tabDashboard: 'Home',
tabItinerary: 'Schedule',
tabFlights: 'Wallet',
tabExplore: 'Explore',
tabTools: 'Tools',
titleDashboard: 'Travel Compass',
titleItinerary: 'Itinerary',
titleFlights: 'Flights & Stays',
titleExplore: 'Explore',
titleTools: 'Travel Tools',
topTrips: '📂 Trips',
topOverview: 'Overview',
topDaily: 'Daily View',
topBackHome: 'Home',
themePaper: 'Paper',
themeDark: 'Dark',
segTheme: 'Sights',
segPoi: 'Food & Cafe',
segAi: 'AI Concierge',
segMoney: '💱 FX & Budget',
segChecklist: '✅ Packing',
segLogistics: '⚙️ Notes & AI',
segEmergency: '🛡️ SOS',
explorePlaceholder: 'Search saved spots or ask AI (e.g. quiet cafe, rainy plan)',
askAi: '✨ Ask AI',
fxTitle: '💱 Live FX Converter',
fxInputPh: 'Amount',
fxClear: 'Clear',
fxOutputLabel: '🇹🇼 Approx. TWD',
chkTitle: '✅ Packing Progress',
chkPendingOnly: 'Unpacked Only',
chkReset: 'Reset',
welcomeTitle: 'Travel Compass\nLocal-First AI Travel Companion',
welcomeSub: 'Whether you plan every hour or just booked flights & hotels — tune your 30-sec Traveler DNA and explore offline with smart local ranking & AI.',
welcomeDnaKicker: '🧬 STEP 1 · 30-SEC TRAVELER DNA',
welcomeDnaEmpty: 'Set companions, J/P style, trip pace & discovery mode',
welcomeDnaStart: 'Set Up ›',
welcomeDnaEdit: 'Edit ›',
welcomeImport: '📂 Import .json',
welcomeGuide: '🧭 Generate Trip Guide',
welcomeDemo: '👀 Try Demo Trip',
welcomeSavedTitle: '📱 Saved Trips on This Device',
welcomeGuideTop: '📖 Guide',
shareBtn: '🔗 Share Trip Link (Auto-Translate)',
shareSpotBtn: 'Share Spot',
dnaCardTitle: '30-Sec Traveler DNA & Tuning',
dnaCardSub: '30-Sec Traveler DNA · Tune pace, J/P style & discovery mode',
dnaKicker: 'TRAVELER DNA CONSOLE',
dnaHeading: '30-Sec Traveler DNA',
dnaPassportKicker: 'LIVE TRAVELER PASSPORT · SYNCED WITH APP',
dnaPassportSub: 'Preferences & Places recipe',
dnaSaveBtn: '✓ Save Traveler DNA',
dnaSkipBtn: 'Skip',
dnaResetBtn: '↺ Reset Default',
dnaSavedToast: '✓ Traveler DNA saved & synced!',
dnaResetToast: 'Traveler DNA reset',
dnaQ1: '1. Travel Companions & Mode',
dnaQ2a: '2A. Planning Style (J / P)',
dnaQ2b: '2B. Trip Pace',
dnaQ3: '3. Interests (Multi-select)',
dnaQ4a: '4A. Discovery Style (Places Sort)',
dnaQ4b: '4B. Daily Thresholds (Budget / Queue / Walk)',
dnaQ5: '5. Avoids & Dietary Notes',
dnaNotePh: 'Optional note (e.g. quiet cafe, architecture, no spicy food)...',
dnaArchetypePlanJ: 'Structured Planner',
dnaArchetypePlanBal: 'Flexible Backbone',
dnaArchetypePlanP: 'Spontaneous Explorer',
dnaArchetypePacePacked: 'Fast-Paced',
dnaArchetypePaceMod: 'Balanced Flow',
dnaArchetypePaceFlex: 'Loose & Flexible',
dnaArchetypePaceSlow: 'Slow & Relaxed',
dnaArchetypeDiscPop: 'Popular Picks',
dnaArchetypeDiscBal: 'Balanced Mix',
dnaArchetypeDiscGems: 'Hidden Gems',
dnaRecipePop: 'Popular Picks (POPULARITY)',
dnaRecipeDist: 'Hidden Gems (DISTANCE)',
dnaRecipeBalPop: 'Balanced Mix (POPULARITY)',
dnaRecipeBalDist: 'Balanced Route (DISTANCE)'
}
};
function normalizeLangCode(raw) {
const s = String(raw || '').trim().toLowerCase();
if (!s) return '';
if (s.startsWith('en')) return 'en';
if (s.startsWith('zh')) return 'zh-TW';
return '';
}
function detectInitialLang() {
try {
const p = new URLSearchParams(window.location.search).get('lang');
const fromParam = normalizeLangCode(p);
if (fromParam) {
localStorage.setItem(LANG_STORAGE_KEY, fromParam);
return fromParam;
}
} catch (e) {}
try {
const saved = normalizeLangCode(localStorage.getItem(LANG_STORAGE_KEY));
if (saved) return saved;
} catch (e) {}
try {
const nav = normalizeLangCode((navigator.language || navigator.userLanguage || ''));
if (nav) return nav;
} catch (e) {}
return 'zh-TW';
}
let activeLang = detectInitialLang();
function getAppLang() {
return activeLang;
}
function tcT(key, fallback) {
const pack = DICT[activeLang] || DICT['zh-TW'];
if (pack && pack[key] !== undefined) return pack[key];
if (DICT['zh-TW'][key] !== undefined) return DICT['zh-TW'][key];
return fallback !== undefined ? fallback : key;
}
function getAiOutputLangDirective() {
const meta = LANG_META[activeLang] || LANG_META['zh-TW'];
if (activeLang === 'zh-TW') return '';
return `【IMPORTANT OUTPUT LANGUAGE】Respond all user-facing text values strictly in ${meta.aiName} (keep proper local venue names bilingual when helpful, e.g., "Inuyama Castle (犬山城)"). Keep JSON keys strictly unchanged in English.`;
}
function applyStaticI18n() {
document.documentElement.setAttribute('lang', activeLang);
document.querySelectorAll('[data-i18n]').forEach(el => {
const key = el.getAttribute('data-i18n');
if (!key) return;
const val = tcT(key);
if (val.includes('\n')) {
el.innerHTML = val.split('\n').map(line => (global.escapeHtmlInline ? global.escapeHtmlInline(line) : line)).join('<br>');
} else {
el.textContent = val;
}
});
document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
const key = el.getAttribute('data-i18n-placeholder');
if (key) el.setAttribute('placeholder', tcT(key));
});
if (global.TAB_TITLES) {
global.TAB_TITLES.dashboard = tcT('titleDashboard');
global.TAB_TITLES.itinerary = tcT('titleItinerary');
global.TAB_TITLES.flights = tcT('titleFlights');
global.TAB_TITLES.explore = tcT('titleExplore');
global.TAB_TITLES.tools = tcT('titleTools');
}
if (typeof global.applySavedTheme === 'function') global.applySavedTheme();
if (typeof global.updateExploreTabBadges === 'function') {
global.updateExploreTabBadges(typeof global.getExploreSearchKeyword === 'function' ? global.getExploreSearchKeyword() : '');
}
if (typeof global.renderWelcomeScreenState === 'function') global.renderWelcomeScreenState();
if (typeof global.updateTopbarContext === 'function' && typeof global.getCoreState === 'function') {
global.updateTopbarContext(global.getCoreState().currentMainTab || 'dashboard');
}
}
function setAppLang(langCode, showToastMsg = true) {
const norm = normalizeLangCode(langCode) || 'zh-TW';
activeLang = norm;
try { localStorage.setItem(LANG_STORAGE_KEY, norm); } catch (e) {}
applyStaticI18n();
if (showToastMsg && typeof global.showNativeToast === 'function') {
global.showNativeToast(`🌐 ${(LANG_META[norm] && LANG_META[norm].label) || norm}`);
}
}
function cycleAppLang() {
const idx = SUPPORTED_LANGS.indexOf(activeLang);
const next = SUPPORTED_LANGS[(idx + 1) % SUPPORTED_LANGS.length];
setAppLang(next, true);
}
global.TCI18n = {
SUPPORTED_LANGS,
LANG_META,
getAppLang,
setAppLang,
cycleAppLang,
tcT,
applyStaticI18n,
getAiOutputLangDirective
};
global.tcT = tcT;
global.getAppLang = getAppLang;
global.setAppLang = setAppLang;
global.cycleAppLang = cycleAppLang;
})(window);
