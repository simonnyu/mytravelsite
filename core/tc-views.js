const UI_SVG_PATHS = {
sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
coffee: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/>',
utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
laptop: '<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/>',
wine: '<path d="M8 22h8"/><path d="M12 15v7"/><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"/>',
cake: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M12 7v4"/><path d="M12 3h.01"/>',
landmark: '<line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
bed: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
train: '<rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/>',
plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
bus: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
walk: '<circle cx="13" cy="4" r="2"/><path d="m10 21 2-6 3 2 2 4"/><path d="m7 14 2-4 4-1 2 3 3 1"/>',
car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
nav: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
sparkle: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>',
check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
alert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
chevronDown: '<polyline points="6 9 12 15 18 9"/>',
sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
thermometer: '<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/>',
cloudSun: '<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
cloudRain: '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
cloudSnow: '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 15h.01"/><path d="M8 19h.01"/><path d="M12 17h.01"/><path d="M12 21h.01"/><path d="M16 15h.01"/><path d="M16 19h.01"/>',
cloudLightning: '<path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/>',
wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>',
droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
sunset: '<path d="M12 10V2"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m16 6-4 4-4-4"/><path d="M16 18a4 4 0 0 0-8 0"/>',
zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
umbrella: '<path d="M22 12a10.06 10.06 1 0 0-20 0Z"/><path d="M12 12v8a2 2 0 0 0 4 0"/><path d="M12 2v1"/>',
user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
idCard: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>'
};
function uiSvg(name) {
const path = UI_SVG_PATHS[name] || UI_SVG_PATHS.pin;
return `<svg class="ui-svg" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}
function getMoveSvgName(t) {
const txt = String(t || '').toLowerCase();
if (txt.includes('walk') || txt.includes('步行')) return 'walk';
if (txt.includes('flight') || txt.includes('機') || txt.includes('羽田') || txt.includes('成田') || txt.includes('關西機場')) return 'plane';
if (txt.includes('bus') || txt.includes('巴士') || txt.includes('專車') || txt.includes('nearme')) return 'bus';
if (txt.includes('jr') || txt.includes('train') || txt.includes('火車') || txt.includes('鐵') || txt.includes('線') || txt.includes('metro') || txt.includes('新幹線')) return 'train';
return 'car';
}
function getSemanticSvgName(title, text = '') {
const s = `${title} ${text}`.toLowerCase();
if (/遠距上班|上班|辦公|會議|靜音辦公|開機|\b(work|office)\b/.test(s)) return 'laptop';
if (/光影|光雕|點燈|聖誕|teamlab|庭園|公園|展望|海灘|湖|濕地|林蔭|大道|瀑布|峽谷|攝影|\b(garden|park|viewpoint)\b/.test(s)) return 'camera';
if (/happy\s*hour|酒廊|酒吧|精釀|酒館|小酌|香檳|調酒|\b(bar|pub|brewery|wine|cocktail|izakaya|lounge)\b/.test(s)) return 'wine';
if (/咖啡|下午茶|茶館|茶鋪|手沖|喫茶|\b(roast|coffee|cafe|espresso|tea|matcha)\b/.test(s)) return 'coffee';
if (/甜點|烘焙|麵包|蛋糕|蛋塔|冰淇淋|和菓子|年輪|菓子|麻糬|\b(bakery|pastry|dessert|gelato)\b/.test(s)) return 'cake';
if (/早餐|午餐|晚餐|午休|餐|食|料理|燒肉|焼肉|牛|鰻|拉麵|蕎麥|そば|食堂|海鮮|餐廳|\b(bistro|restaurant|dining)\b/.test(s)) return 'utensils';
if (/神社|神宮|八幡宮|大社|寺院|寺|城|天守|美術館|博物館|紀念館|圖書館|媒體宇宙|建築|老街|古城|町家|橋|塔|館|茶室|\b(museum|castle|gallery|shrine|temple)\b/.test(s)) return 'landmark';
if (/check-in|飯店|旅館|酒店|下榻|入住|退房|\b(hotel|inn)\b/.test(s)) return 'bed';
return 'pin';
}
function applySavedTheme() {
const saved = localStorage.getItem('trip_ui_theme') || 'dark';
document.documentElement.setAttribute('data-theme', saved);
const metaTheme = document.getElementById('meta-theme-color');
if (metaTheme) metaTheme.setAttribute('content', saved === 'dark' ? '#0c0d10' : '#f4f1eb');
const btn = document.getElementById('theme-toggle-btn');
if (btn) {
btn.innerHTML = saved === 'dark'
? `${uiSvg('sun')}<span>${typeof tcT === 'function' ? tcT('themePaper') : '米色'}</span>`
: `${uiSvg('moon')}<span>${typeof tcT === 'function' ? tcT('themeDark') : '暗黑'}</span>`;
}
}
function toggleTheme() {
const current = document.documentElement.getAttribute('data-theme') || 'dark';
const next = current === 'dark' ? 'paper' : 'dark';
localStorage.setItem('trip_ui_theme', next);
applySavedTheme();
}
applySavedTheme();
var globalData = window.globalData || null;
let tripDiffDays = 0;
let activeDayNum = null;
let itineraryOverviewMode = false;
let poiAreaFilter = '全部地區';
let poiCategoryFilter = '全部';
const offlineRates = { isk: 0.235, eur: 34.80, gbp: 40.50, jpy: 0.207, usd: 32.50, thb: 0.90, idr: 0.002, myr: 6.80, sgd: 23.80 };
let currentRate = 0;
let currentMainTab = 'dashboard';
window.__tcCurrentMainTab = currentMainTab;
let currentTripId = 'default';
let currentTripSourceMeta = { mode: 'guest', id: '', label: '本機行程', srcFile: '' };
let checkedItems = [];
function getChecklistStorageKey() {
return `tripChecklist_v10_${currentTripId || 'default'}`;
}
function getFavsStorageKey() {
return `tripExploreFavs_v2_${currentTripId || 'default'}`;
}
function loadScopedTripPrefs() {
try {
const scopedChk = localStorage.getItem(getChecklistStorageKey());
if (scopedChk !== null) {
checkedItems = JSON.parse(scopedChk) || [];
} else {
const legacyChk = JSON.parse(localStorage.getItem('tripChecklist_v9') || '[]') || [];
const curItems = (globalData && globalData.checklist_items) || [];
checkedItems = legacyChk.filter(i => curItems.includes(i));
}
} catch (e) { checkedItems = []; }
try {
const scopedFav = localStorage.getItem(getFavsStorageKey());
if (scopedFav !== null) {
exploreFavs = JSON.parse(scopedFav) || [];
} else {
const legacyFav = JSON.parse(localStorage.getItem('tripExploreFavs_v1') || '[]') || [];
const validKeys = new Set([
...((globalData && globalData.theme_guide) || []).map(g => `theme::${g.name || ''}`),
...((globalData && globalData.poi_database) || []).map(p => `poi::${p.name || ''}`)
]);
exploreFavs = legacyFav.filter(k => validKeys.has(k));
}
} catch (e) { exploreFavs = []; }
}
function saveScopedChecklist() {
try { localStorage.setItem(getChecklistStorageKey(), JSON.stringify(checkedItems)); } catch (e) {}
}
function saveScopedFavs() {
try { localStorage.setItem(getFavsStorageKey(), JSON.stringify(exploreFavs)); } catch (e) {}
}
let liveWeatherCache = {};
const TAB_TITLES = {
dashboard: '隨身旅圖',
itinerary: '每日行程',
flights: '票宿憑證',
explore: '探索',
tools: '工具箱'
};
const SUB_TO_PARENT = {
theme: 'explore', poi: 'explore', 'explore-ai': 'explore',
money: 'tools', checklist: 'tools', logistics: 'tools', emergency: 'tools'
};
const tabScrollMemory = { dashboard: 0, itinerary: 0, flights: 0, explore: 0, tools: 0 };
function getLocalTodayIso() {
const d = new Date();
const y = d.getFullYear();
const m = String(d.getMonth() + 1).padStart(2, '0');
const day = String(d.getDate()).padStart(2, '0');
return `${y}-${m}-${day}`;
}
function scrollAppToTop(smooth = false) {
setAppScrollTop(0, smooth);
}
function bootSystem(sourceMeta) {
if (!globalData && window.globalData) {
globalData = window.globalData;
}
if (typeof TripVault !== 'undefined' && TripVault.normalizeTripData) {
globalData = TripVault.normalizeTripData(globalData);
currentTripId = TripVault.computeTripId(globalData);
} else {
currentTripId = 'default';
}
window.globalData = globalData;
if (sourceMeta && typeof sourceMeta === 'object') {
currentTripSourceMeta = { ...currentTripSourceMeta, ...sourceMeta };
}
loadScopedTripPrefs();
const sub = (globalData.trip_meta && globalData.trip_meta.subtitle) || 'TRAVEL COMPASS';
const metaSubEl = document.getElementById('meta-sub'); if (metaSubEl) metaSubEl.innerText = sub;
const days = globalData.itinerary || [];
activeDayNum = days.length > 0 ? days[0].day : null;
itineraryOverviewMode = false;
poiAreaFilter = '全部地區';
poiCategoryFilter = '全部';
themeAreaFilter = '全部地區';
liveWeatherCache = {};
calculateDiff();
renderItinerary(days);
renderFlights(globalData.flights_and_hotels || { flights: [], hotels: [] });
enrichAllFlightsWithAdsbdb(false);
fetchWeather();
renderLogistics(globalData.logistics || { items: [], alerts: [] });
renderBudget(globalData.budget || { regions: [] });
renderTheme(globalData.theme_guide || []);
initPOI(globalData.poi_database || []);
initExploreAiHub();
renderChecklist(globalData.checklist_items || []);
renderEmergency(globalData.emergency || { guides: [] });
initCurrencyWidget((globalData.trip_meta && globalData.trip_meta.currency) || 'jpy');
const tbEl = document.getElementById('app-topbar');
if (tbEl) tbEl.classList.toggle('is-home', currentMainTab === 'dashboard');
initLiveNowCapsule();
if (typeof window.updateTopbarContext === 'function') window.updateTopbarContext(currentMainTab);
}
function switchTab(id) {
if (SUB_TO_PARENT[id]) {
const parent = SUB_TO_PARENT[id];
switchTab(parent);
switchSubPane(parent, id);
return;
}
hapticTick(6);
if (currentMainTab === id) {
scrollAppToTop(true);
return;
}
tabScrollMemory[currentMainTab] = getAppScrollTop();
currentMainTab = id;
window.__tcCurrentMainTab = currentMainTab;
document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
document.querySelectorAll('.b-tab').forEach(b => b.classList.remove('active'));
const targetView = document.getElementById(id);
if (targetView) targetView.classList.add('active');
const targetBtn = document.querySelector(`.b-tab[data-tab="${id}"]`);
if (targetBtn) targetBtn.classList.add('active');
const tbEl = document.getElementById('app-topbar');
if (tbEl) tbEl.classList.toggle('is-home', id === 'dashboard');
if (typeof window.updateTopbarContext === 'function') window.updateTopbarContext(id);
if (typeof updateLiveNowCapsuleVisibility === 'function') updateLiveNowCapsuleVisibility();
setAppScrollTop(tabScrollMemory[id] || 0, false);
}
function switchSubPane(parentId, paneId) {
const parentEl = document.getElementById(parentId);
if (!parentEl) return;
parentEl.querySelectorAll('.sub-pane').forEach(p => p.classList.remove('active'));
parentEl.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
const targetPane = document.getElementById(paneId);
const targetSeg = document.getElementById(`seg-${paneId}`);
if (targetPane) targetPane.classList.add('active');
if (targetSeg) targetSeg.classList.add('active');
scrollAppToTop();
}
function selectDayTab(dayNum, slideDir = '') {
const prevNum = Number(activeDayNum);
const dir = slideDir || (Number(dayNum) > prevNum ? 'next' : (Number(dayNum) < prevNum ? 'prev' : ''));
activeDayNum = dayNum;
hapticTick(8);
const needRerender = itineraryOverviewMode || !document.querySelector('#itinerary .day-page');
itineraryOverviewMode = false;
if (needRerender) {
renderItinerary((globalData && globalData.itinerary) || []);
} else {
document.querySelectorAll('#itinerary .day-tab-btn').forEach(btn => {
btn.classList.toggle('active', Number(btn.dataset.day) === Number(dayNum));
});
document.querySelectorAll('#itinerary .day-page').forEach(page => {
const isTarget = Number(page.dataset.day) === Number(dayNum);
page.classList.remove('slide-next', 'slide-prev');
page.classList.toggle('active', isTarget);
if (isTarget && dir) {
void page.offsetWidth;
page.classList.add(dir === 'next' ? 'slide-next' : 'slide-prev');
}
});
}
if (typeof window.updateTopbarContext === 'function') window.updateTopbarContext('itinerary');
const activeBtn = document.querySelector(`#itinerary .day-tab-btn[data-day="${dayNum}"]`);
if (activeBtn) {
activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
}
tabScrollMemory.itinerary = 0;
scrollAppToTop();
}
function calculateDiff() {
if (!globalData.itinerary || globalData.itinerary.length === 0) {
document.getElementById('dashboard').innerHTML = '<div class="panel-card">尚未建立行程資料。</div>';
return;
}
const rawDate = globalData.itinerary[0].date_full;
if (rawDate) {
const parts = String(rawDate).split('-').map(Number);
if (parts.length === 3 && !parts.some(isNaN)) {
const start = new Date(parts[0], parts[1] - 1, parts[2]);
const today = new Date();
today.setHours(0, 0, 0, 0);
tripDiffDays = Math.ceil((start - today) / (1000 * 60 * 60 * 24));
} else {
tripDiffDays = 0;
}
} else {
tripDiffDays = 0;
}
renderDashboard();
}
function getFocusDay() {
const days = (globalData && globalData.itinerary) || [];
if (!days.length) return null;
if (tripDiffDays > 0) return days[0];
const todayStr = getLocalTodayIso();
return days.find(d => d.date_full === todayStr) || days[days.length - 1];
}
function getChecklistPct() {
const items = (globalData && globalData.checklist_items) || [];
if (items.length === 0) return '0%';
const validChecked = checkedItems.filter(i => items.includes(i)).length;
return Math.round((validChecked / items.length) * 100) + '%';
}
function fetchWeather() {
const days = (globalData && globalData.itinerary) || [];
const focusDay = getFocusDay();
days.forEach(d => {
if (!d.coords || !d.date_full) return;
const parts = String(d.coords).split(',');
if (parts.length < 2) return;
const lat = parts[0].trim();
const lon = parts[1].trim();
fetch(`https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=16`)
.then(r => r.json())
.then(data => {
if (!data.daily || !data.daily.time) return;
const idx = data.daily.time.indexOf(d.date_full);
if (idx === -1) return;
const code = data.daily.weathercode[idx];
const tMax = Math.round(data.daily.temperature_2m_max[idx]);
const tMin = Math.round(data.daily.temperature_2m_min[idx]);
let emoji = '☁️';
if (code === 0) emoji = '☀️';
else if (code >= 1 && code <= 3) emoji = '⛅';
else if (code >= 45 && code <= 48) emoji = '🌫️';
else if (code >= 51 && code <= 67) emoji = '🌧️';
else if (code >= 71 && code <= 82) emoji = '❄️';
else if (code >= 95) emoji = '⛈️';
const tempStr = `${emoji} ${tMin}°~${tMax}°C`;
liveWeatherCache[d.day] = tempStr;
const dayPill = document.getElementById(`weather-day-${d.day}`);
if (dayPill) dayPill.innerText = tempStr;
if (focusDay && d.day === focusDay.day) {
const dashEl = document.getElementById('dash-weather');
if (dashEl) dashEl.innerText = tempStr;
}
})
.catch(() => {});
});
}
const ADSBDB_CACHE_KEY = 'adsbdb_flight_cache_v4';
const LIVE_SCHED_CACHE_KEY = 'live_flight_schedule_cache_v1';
const LIVE_API_CONFIG_KEY = 'flight_live_api_config_v1';
const ADSBDB_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LIVE_SCHED_TTL_MS = 30 * 60 * 1000;
let adsbdbMemoryCache = {};
let liveSchedMemoryCache = {};
let adsbdbInFlight = {};
let liveSchedInFlight = {};
try {
adsbdbMemoryCache = JSON.parse(localStorage.getItem(ADSBDB_CACHE_KEY) || '{}') || {};
liveSchedMemoryCache = JSON.parse(localStorage.getItem(LIVE_SCHED_CACHE_KEY) || '{}') || {};
} catch (e) {
adsbdbMemoryCache = {};
liveSchedMemoryCache = {};
}
function getLiveApiConfig() {
try {
return JSON.parse(localStorage.getItem(LIVE_API_CONFIG_KEY) || '{}') || {};
} catch (e) {
return {};
}
}
function saveLiveApiConfig(cfg) {
try { localStorage.setItem(LIVE_API_CONFIG_KEY, JSON.stringify(cfg)); } catch (e) {}
}
function saveAdsbdbCache() {
try { localStorage.setItem(ADSBDB_CACHE_KEY, JSON.stringify(adsbdbMemoryCache)); } catch (e) {}
}
function saveLiveSchedCache() {
try { localStorage.setItem(LIVE_SCHED_CACHE_KEY, JSON.stringify(liveSchedMemoryCache)); } catch (e) {}
}
const IATA_TO_ICAO_AIRLINE = {
MM: 'APJ', JX: 'SJX', BR: 'EVA', CI: 'CAL', IT: 'TTW', AE: 'MDA', B7: 'UIA',
JL: 'JAL', NH: 'ANA', GK: 'JJP', BC: 'SKY', HD: 'ADO', '7G': 'SFJ',
CX: 'CPA', UO: 'HKE', HX: 'CRK', HB: 'HGB', NX: 'AMU',
SQ: 'SIA', TR: 'TGW', TG: 'THA', FD: 'AIQ', SL: 'TLM', VZ: 'TVJ', WE: 'THD',
AK: 'AXM', MH: 'MAS', OD: 'MXD', D7: 'XAX',
KE: 'KAL', OZ: 'AAR', '7C': 'JJA', TW: 'TWB', LJ: 'JNA', BX: 'ABL', ZE: 'ESR',
PR: 'PAL', '5J': 'CEB', Z2: 'APG', GA: 'GIA', QZ: 'AWQ', ID: 'BTK',
VN: 'HVN', VJ: 'VJC',
AY: 'FIN', BA: 'BAW', LH: 'DLH', AF: 'AFR', KL: 'KLM', IB: 'IBE', TP: 'TAP',
LX: 'SWR', OS: 'AUA', SK: 'SAS', FI: 'ICE', LO: 'LOT', OK: 'CSA', FR: 'RYR', U2: 'EZY', W6: 'WZZ',
EK: 'UAE', QR: 'QTR', EY: 'ETD', TK: 'THY', UA: 'UAL', DL: 'DAL', AA: 'AAL', AC: 'ACA', QF: 'QFA'
};
function sanitizeCallsign(raw) {
return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
}
function buildAdsbCallsignCandidates(rawCallsign) {
const clean = sanitizeCallsign(rawCallsign);
if (!clean) return [];
const m = clean.match(/^([A-Z0-9]{2})(\d+[A-Z]?)$/);
if (m && IATA_TO_ICAO_AIRLINE[m[1]]) {
const icaoCs = IATA_TO_ICAO_AIRLINE[m[1]] + m[2];
return icaoCs !== clean ? [icaoCs, clean] : [clean];
}
return [clean];
}
function extractRegOrHex(f) {
if (f.aircraft_reg) return sanitizeCallsign(f.aircraft_reg);
if (f.reg) return sanitizeCallsign(f.reg);
if (f.icao24) return sanitizeCallsign(f.icao24);
const note = String(f.note || '').toUpperCase();
const regMatch = note.match(/\b([A-Z]{1,2}-[A-Z0-9]{3,5}|JA[0-9]{3,4}[A-Z]{0,2}|HL[0-9]{4}|N[0-9]{1,5}[A-Z]{0,2})\b/);
return regMatch ? regMatch[1] : '';
}
const AIRPORT_REF_DB = {
TPE: { icao: 'RCTP', name: 'Taiwan Taoyuan International Airport', city: '台北桃園', lat: 25.0777, lon: 121.2328, tz: 8 },
TSA: { icao: 'RCSS', name: 'Taipei Songshan Airport', city: '台北松山', lat: 25.0694, lon: 121.5525, tz: 8 },
KHH: { icao: 'RCKH', name: 'Kaohsiung International Airport', city: '高雄小港', lat: 22.5771, lon: 120.3500, tz: 8 },
RMQ: { icao: 'RCMQ', name: 'Taichung International Airport', city: '台中清泉崗', lat: 24.2647, lon: 120.6206, tz: 8 },
HKG: { icao: 'VHHH', name: 'Hong Kong International Airport', city: '香港', lat: 22.3080, lon: 113.9185, tz: 8 },
MFM: { icao: 'VMMC', name: 'Macau International Airport', city: '澳門', lat: 22.1496, lon: 113.5915, tz: 8 },
KIX: { icao: 'RJBB', name: 'Kansai International Airport', city: '大阪關西', lat: 34.4347, lon: 135.2440, tz: 9 },
ITM: { icao: 'RJOO', name: 'Osaka International Airport (Itami)', city: '大阪伊丹', lat: 34.7855, lon: 135.4380, tz: 9 },
NRT: { icao: 'RJAA', name: 'Narita International Airport', city: '東京成田', lat: 35.7647, lon: 140.3864, tz: 9 },
HND: { icao: 'RJTT', name: 'Tokyo Haneda Airport', city: '東京羽田', lat: 35.5523, lon: 139.7798, tz: 9 },
CTS: { icao: 'RJCC', name: 'New Chitose Airport', city: '札幌新千歲', lat: 42.7752, lon: 141.6923, tz: 9 },
HKD: { icao: 'RJCH', name: 'Hakodate Airport', city: '函館', lat: 41.7700, lon: 140.8219, tz: 9 },
NGO: { icao: 'RJGG', name: 'Chubu Centrair International Airport', city: '名古屋中部', lat: 34.8584, lon: 136.8054, tz: 9 },
FUK: { icao: 'RJFF', name: 'Fukuoka Airport', city: '福岡', lat: 33.5859, lon: 130.4510, tz: 9 },
OKA: { icao: 'ROAH', name: 'Naha Airport', city: '沖繩那霸', lat: 26.1958, lon: 127.6458, tz: 9 },
TAK: { icao: 'RJOT', name: 'Takamatsu Airport', city: '高松', lat: 34.2142, lon: 134.0156, tz: 9 },
MYJ: { icao: 'RJOM', name: 'Matsuyama Airport', city: '松山', lat: 33.8272, lon: 132.6997, tz: 9 },
ICN: { icao: 'RKSI', name: 'Incheon International Airport', city: '首爾仁川', lat: 37.4602, lon: 126.4407, tz: 9 },
GMP: { icao: 'RKSS', name: 'Gimpo International Airport', city: '首爾金浦', lat: 37.5583, lon: 126.7906, tz: 9 },
CJU: { icao: 'RKPC', name: 'Jeju International Airport', city: '濟州', lat: 33.5113, lon: 126.4930, tz: 9 },
SIN: { icao: 'WSSS', name: 'Singapore Changi Airport', city: '新加坡樟宜', lat: 1.3644, lon: 103.9915, tz: 8 },
KUL: { icao: 'WMKK', name: 'Kuala Lumpur International Airport', city: '吉隆坡', lat: 2.7456, lon: 101.7099, tz: 8 },
BKI: { icao: 'WBKK', name: 'Kota Kinabalu International Airport', city: '亞庇', lat: 5.9372, lon: 116.0512, tz: 8 },
BKK: { icao: 'VTBS', name: 'Suvarnabhumi Airport', city: '曼谷素萬那普', lat: 13.6900, lon: 100.7501, tz: 7 },
DMK: { icao: 'VTBD', name: 'Don Mueang International Airport', city: '曼谷廊曼', lat: 13.9126, lon: 100.6068, tz: 7 },
HKT: { icao: 'VTSP', name: 'Phuket International Airport', city: '普吉島', lat: 8.1132, lon: 98.3169, tz: 7 },
MNL: { icao: 'RPLL', name: 'Ninoy Aquino International Airport', city: '馬尼拉', lat: 14.5086, lon: 121.0194, tz: 8 },
DVO: { icao: 'RPMD', name: 'Francisco Bangoy International Airport', city: '達沃', lat: 7.1255, lon: 125.6458, tz: 8 },
CGK: { icao: 'WIII', name: 'Soekarno-Hatta International Airport', city: '雅加達', lat: -6.1256, lon: 106.6559, tz: 7 },
LOP: { icao: 'WADL', name: 'Lombok International Airport', city: '龍目島', lat: -8.7573, lon: 116.2767, tz: 8 },
LHR: { icao: 'EGLL', name: 'London Heathrow Airport', city: '倫敦希斯洛', lat: 51.4700, lon: -0.4543, tz: 0 },
HEL: { icao: 'EFHK', name: 'Helsinki-Vantaa Airport', city: '赫爾辛基', lat: 60.3172, lon: 24.9633, tz: 2 },
KEF: { icao: 'BIKF', name: 'Keflavik International Airport', city: '雷克雅維克凱夫拉維克', lat: 63.9850, lon: -22.6056, tz: 0 },
PRG: { icao: 'LKPR', name: 'Vaclav Havel Airport Prague', city: '布拉格', lat: 50.1008, lon: 14.2600, tz: 1 },
BUD: { icao: 'LHBP', name: 'Budapest Ferenc Liszt International Airport', city: '布達佩斯', lat: 47.4298, lon: 19.2611, tz: 1 },
LIS: { icao: 'LPPT', name: 'Humberto Delgado Airport', city: '里斯本', lat: 38.7742, lon: -9.1342, tz: 0 },
OPO: { icao: 'LPPR', name: 'Francisco Sa Carneiro Airport', city: '波多', lat: 41.2481, lon: -8.6814, tz: 0 },
BCN: { icao: 'LEBL', name: 'Josep Tarradellas Barcelona-El Prat Airport', city: '巴塞隆納', lat: 41.2974, lon: 2.0833, tz: 1 }
};
function calcGreatCircleStats(lat1, lon1, lat2, lon2) {
if ([lat1, lon1, lat2, lon2].some(v => typeof v !== 'number' || isNaN(v))) return null;
const R = 6371;
const toRad = d => d * Math.PI / 180;
const dLat = toRad(lat2 - lat1);
const dLon = toRad(lon2 - lon1);
const a = Math.sin(dLat / 2) ** 2 +
Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
const km = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
if (km <= 0) return null;
const estMins = Math.round((km / 820) * 60 + 30);
const h = Math.floor(estMins / 60);
const m = estMins % 60;
return { km, estMins, estDuration: h > 0 ? `~${h}h ${m}m` : `~${m}m` };
}
function formatIsoToLocalHHMM(isoOrStr) {
if (!isoOrStr) return '';
const s = String(isoOrStr).trim();
const directMatch = s.match(/(?:T|\s)(\d{2}:\d{2})/);
if (directMatch) return directMatch[1];
const hhmmMatch = s.match(/^(\d{1,2}:\d{2})$/);
if (hhmmMatch) return hhmmMatch[1].padStart(5, '0');
return '';
}
function extractAllTimesFromText(str) {
if (!str) return [];
const matches = String(str).match(/\b([01]?\d|2[0-3]):[0-5]\d(?:\s*\+\d)?\b/g);
return matches ? matches.map(t => t.replace(/\s+/g, '')) : [];
}
function parseDurationToMins(durStr) {
if (!durStr) return 0;
const s = String(durStr);
const hm = s.match(/(\d+)\s*h(?:ours?|r)?\s*(\d+)?/i);
if (hm) return parseInt(hm[1], 10) * 60 + (hm[2] ? parseInt(hm[2], 10) : 0);
const zhHm = s.match(/(\d+)\s*小時\s*(\d+)?/);
if (zhHm) return parseInt(zhHm[1], 10) * 60 + (zhHm[2] ? parseInt(zhHm[2], 10) : 0);
return 0;
}
function estimateArrivalWithTimezone(depHHMM, durationMins, depTz, arrTz) {
if (!depHHMM || !durationMins) return '';
const m = depHHMM.match(/^(\d{1,2}):(\d{2})/);
if (!m) return '';
const depMins = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
let tzShiftMins = 0;
if (typeof depTz === 'number' && !isNaN(depTz) && typeof arrTz === 'number' && !isNaN(arrTz)) {
tzShiftMins = Math.round((arrTz - depTz) * 60);
}
let total = depMins + durationMins + tzShiftMins;
let dayOffset = 0;
while (total >= 1440) { total -= 1440; dayOffset += 1; }
while (total < 0) { total += 1440; dayOffset -= 1; }
const hh = String(Math.floor(total / 60)).padStart(2, '0');
const mm = String(total % 60).padStart(2, '0');
const suffix = dayOffset > 0 ? `+${dayOffset}` : (dayOffset < 0 ? `${dayOffset}` : '');
return `~${hh}:${mm}${suffix}`;
}
function normalizeAdsbAirport(ap) {
if (!ap) return null;
const iata = String(ap.iata_code || '').toUpperCase();
const ref = AIRPORT_REF_DB[iata];
const lat = Number(ap.latitude);
const lon = Number(ap.longitude);
return {
iata,
icao: ap.icao_code || ref?.icao || '',
name: ap.name || ref?.name || '',
city: ap.municipality || ref?.city || '',
lat: !isNaN(lat) ? lat : ref?.lat,
lon: !isNaN(lon) ? lon : ref?.lon,
tz: ref ? ref.tz : (!isNaN(lon) ? Math.round(lon / 15) : null)
};
}
async function queryAdsbdbForFlight(f, forceRefresh = false) {
const callsign = sanitizeCallsign(f.flight_no);
const reg = extractRegOrHex(f);
if (!callsign && !reg) return null;
const cacheKey = `${callsign}|${reg}`;
const cached = adsbdbMemoryCache[cacheKey];
if (!forceRefresh && cached && (Date.now() - cached.ts < ADSBDB_TTL_MS)) {
return cached.data;
}
if (adsbdbInFlight[cacheKey]) return adsbdbInFlight[cacheKey];
adsbdbInFlight[cacheKey] = (async () => {
const result = {
matchedRoute: false,
airlineName: '',
airlineIcao: '',
airlineCallsign: '',
origin: null,
midpoint: null,
destination: null,
airportsByIata: {},
aircraftType: '',
aircraftManufacturer: ''
};
try {
if (callsign) {
const candidates = buildAdsbCallsignCandidates(callsign);
for (const cs of candidates) {
const res = await fetch(`https://api.adsbdb.com/v0/callsign/${encodeURIComponent(cs)}`);
if (res.ok) {
const json = await res.json();
const fr = json?.response?.flightroute;
if (fr) {
result.matchedRoute = true;
if (fr.airline) {
result.airlineName = fr.airline.name || '';
result.airlineIcao = fr.airline.icao || '';
result.airlineCallsign = fr.airline.callsign || '';
}
result.origin = normalizeAdsbAirport(fr.origin);
result.midpoint = normalizeAdsbAirport(fr.midpoint);
result.destination = normalizeAdsbAirport(fr.destination);
[result.origin, result.midpoint, result.destination].forEach(ap => {
if (ap && ap.iata) result.airportsByIata[ap.iata] = ap;
});
break;
}
}
}
if (!result.airlineName) {
const prefixMatch = callsign.match(/^([A-Z0-9]{2,3})[0-9]/);
const lookupCode = prefixMatch ? (IATA_TO_ICAO_AIRLINE[prefixMatch[1]] || prefixMatch[1]) : '';
if (lookupCode) {
const aRes = await fetch(`https://api.adsbdb.com/v0/airline/${encodeURIComponent(lookupCode)}`);
if (aRes.ok) {
const aJson = await aRes.json();
const al = Array.isArray(aJson?.response) ? aJson.response[0] : aJson?.response;
if (al) {
result.airlineName = al.name || '';
result.airlineIcao = al.icao || '';
result.airlineCallsign = al.callsign || '';
}
}
}
}
}
if (reg) {
const acRes = await fetch(`https://api.adsbdb.com/v0/aircraft/${encodeURIComponent(reg)}`);
if (acRes.ok) {
const acJson = await acRes.json();
const ac = acJson?.response?.aircraft;
if (ac) {
result.aircraftType = ac.type || '';
result.aircraftManufacturer = ac.manufacturer || '';
}
}
}
} catch (err) {
} finally {
delete adsbdbInFlight[cacheKey];
}
adsbdbMemoryCache[cacheKey] = { ts: Date.now(), data: result };
saveAdsbdbCache();
return result;
})();
return adsbdbInFlight[cacheKey];
}
async function queryLiveScheduleForFlight(f, forceRefresh = false) {
const callsign = sanitizeCallsign(f.flight_no);
if (!callsign) return null;
const cfg = getLiveApiConfig();
const provider = cfg.provider || 'airlabs';
const apiKey = (cfg.apiKey || '').trim();
if (!apiKey) return null;
const routeStr = f.route || '';
const iataMatches = routeStr.match(/\b[A-Z]{3}\b/g);
const wantDep = (f.dep_code || (iataMatches && iataMatches[0]) || '').toUpperCase();
const wantArr = (f.arr_code || (iataMatches && iataMatches[1]) || '').toUpperCase();
const cacheKey = `${provider}|${callsign}|${wantDep}-${wantArr}|${f.date || ''}`;
const cached = liveSchedMemoryCache[cacheKey];
if (!forceRefresh && cached && (Date.now() - cached.ts < LIVE_SCHED_TTL_MS)) {
return cached.data;
}
if (liveSchedInFlight[cacheKey]) return liveSchedInFlight[cacheKey];
liveSchedInFlight[cacheKey] = (async () => {
let liveResult = null;
try {
if (provider === 'airlabs') {
const schedParams = new URLSearchParams({ flight_iata: callsign, api_key: apiKey });
if (wantDep) schedParams.set('dep_iata', wantDep);
if (wantArr) schedParams.set('arr_iata', wantArr);
const schedRes = await fetch(`https://airlabs.co/api/v9/schedules?${schedParams.toString()}`);
let r = null;
if (schedRes.ok) {
const sJson = await schedRes.json();
const list = Array.isArray(sJson?.response) ? sJson.response : [];
r = list.find(item =>
(!wantDep || String(item.dep_iata || '').toUpperCase() === wantDep) &&
(!wantArr || String(item.arr_iata || '').toUpperCase() === wantArr)
) || list[0] || null;
}
if (!r) {
const fRes = await fetch(`https://airlabs.co/api/v9/flight?flight_iata=${encodeURIComponent(callsign)}&api_key=${encodeURIComponent(apiKey)}`);
if (fRes.ok) {
const fJson = await fRes.json();
const cand = fJson?.response;
if (cand && (!wantDep || String(cand.dep_iata || '').toUpperCase() === wantDep) && (!wantArr || String(cand.arr_iata || '').toUpperCase() === wantArr)) {
r = cand;
}
}
}
if (r && (r.dep_time || r.arr_time)) {
liveResult = {
provider: 'AirLabs LIVE',
depTime: formatIsoToLocalHHMM(r.dep_actual || r.dep_estimated || r.dep_time),
arrTime: formatIsoToLocalHHMM(r.arr_actual || r.arr_estimated || r.arr_time),
depTerminal: r.dep_terminal || '',
arrTerminal: r.arr_terminal || '',
depGate: r.dep_gate || '',
arrGate: r.arr_gate || '',
status: r.status || '',
durationMins: Number(r.duration) || 0,
aircraftIcao: r.aircraft_icao || '',
regNumber: r.reg_number || ''
};
}
} else if (provider === 'aviationstack') {
const params = new URLSearchParams({ access_key: apiKey, flight_iata: callsign, limit: '10' });
if (wantDep) params.set('dep_iata', wantDep);
if (wantArr) params.set('arr_iata', wantArr);
const res = await fetch(`https://api.aviationstack.com/v1/flights?${params.toString()}`);
if (res.ok) {
const json = await res.json();
const list = Array.isArray(json?.data) ? json.data : [];
const r = list.find(item =>
(!wantDep || String(item.departure?.iata || '').toUpperCase() === wantDep) &&
(!wantArr || String(item.arrival?.iata || '').toUpperCase() === wantArr)
) || list[0] || null;
if (r && (r.departure || r.arrival)) {
liveResult = {
provider: 'AviationStack LIVE',
depTime: formatIsoToLocalHHMM(r.departure?.actual || r.departure?.estimated || r.departure?.scheduled),
arrTime: formatIsoToLocalHHMM(r.arrival?.actual || r.arrival?.estimated || r.arrival?.scheduled),
depTerminal: r.departure?.terminal || '',
arrTerminal: r.arrival?.terminal || '',
depGate: r.departure?.gate || '',
arrGate: r.arrival?.gate || '',
status: r.flight_status || '',
durationMins: 0,
aircraftIcao: r.aircraft?.icao || '',
regNumber: r.aircraft?.registration || ''
};
}
}
} else if (provider === 'aerodatabox') {
const dateMatch = String(f.date || '').match(/(\d{4}-\d{2}-\d{2})/);
const targetDate = dateMatch ? dateMatch[1] : getLocalTodayIso();
const url = `https://aerodatabox.p.rapidapi.com/flights/number/${encodeURIComponent(callsign)}/${targetDate}`;
const res = await fetch(url, {
headers: {
'X-RapidAPI-Key': apiKey,
'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com'
}
});
if (res.ok) {
const json = await res.json();
const list = Array.isArray(json) ? json : [];
const r = list.find(item =>
(!wantDep || String(item.departure?.airport?.iata || '').toUpperCase() === wantDep) &&
(!wantArr || String(item.arrival?.airport?.iata || '').toUpperCase() === wantArr)
) || list[0] || null;
if (r && (r.departure || r.arrival)) {
liveResult = {
provider: 'AeroDataBox LIVE',
depTime: formatIsoToLocalHHMM(r.departure?.revisedTime?.local || r.departure?.scheduledTime?.local),
arrTime: formatIsoToLocalHHMM(r.arrival?.revisedTime?.local || r.arrival?.scheduledTime?.local),
depTerminal: r.departure?.terminal || '',
arrTerminal: r.arrival?.terminal || '',
depGate: r.departure?.gate || '',
arrGate: r.arrival?.gate || '',
status: r.status || '',
durationMins: 0,
aircraftIcao: r.aircraft?.model || '',
regNumber: r.aircraft?.reg || ''
};
}
}
}
} catch (e) {
liveResult = null;
} finally {
delete liveSchedInFlight[cacheKey];
}
if (liveResult) {
liveSchedMemoryCache[cacheKey] = { ts: Date.now(), data: liveResult };
saveLiveSchedCache();
}
return liveResult;
})();
return liveSchedInFlight[cacheKey];
}
function openLiveApiSettings() {
const cfg = getLiveApiConfig();
const providerInput = prompt(
'請選擇即時時刻表 API 來源（支援第五航權延遠航段精準過濾）：\n' +
'1 = AirLabs (airlabs.co，免費方案每月 1,000 次)\n' +
'2 = AviationStack (aviationstack.com，免費方案)\n' +
'3 = AeroDataBox (RapidAPI)\n' +
'輸入 1、2 或 3：',
cfg.provider === 'aviationstack' ? '2' : (cfg.provider === 'aerodatabox' ? '3' : '1')
);
if (providerInput === null) return;
const map = { '1': 'airlabs', '2': 'aviationstack', '3': 'aerodatabox' };
const chosenProvider = map[providerInput.trim()] || 'airlabs';
const keyInput = prompt(
`請貼上您的 ${chosenProvider.toUpperCase()} API Key（留空則清除並改用航段大圓推算）：`,
cfg.apiKey || ''
);
if (keyInput === null) return;
saveLiveApiConfig({ provider: chosenProvider, apiKey: keyInput.trim() });
enrichAllFlightsWithAdsbdb(true);
}
async function enrichAllFlightsWithAdsbdb(forceRefresh = false) {
const flights = (globalData?.flights_and_hotels?.flights) || [];
if (!flights.length) return;
await Promise.all(flights.map(async (f) => {
await Promise.all([
queryAdsbdbForFlight(f, forceRefresh),
queryLiveScheduleForFlight(f, forceRefresh)
]);
}));
if (globalData?.itinerary?.length > 0) renderDashboard();
renderFlights(globalData.flights_and_hotels || { flights: [], hotels: [] });
}
function resolveAirportEndpoint(iataCode, adsb) {
const code = String(iataCode || '').toUpperCase();
const adsbAp = adsb?.airportsByIata?.[code]
|| [adsb?.origin, adsb?.midpoint, adsb?.destination].find(ap => ap && String(ap.iata || '').toUpperCase() === code)
|| null;
const refAp = AIRPORT_REF_DB[code] || null;
if (!adsbAp && !refAp) return null;
return {
iata: code,
icao: adsbAp?.icao || refAp?.icao || '',
name: adsbAp?.name || refAp?.name || '',
city: adsbAp?.city || refAp?.city || '',
lat: typeof adsbAp?.lat === 'number' && !isNaN(adsbAp.lat) ? adsbAp.lat : refAp?.lat,
lon: typeof adsbAp?.lon === 'number' && !isNaN(adsbAp.lon) ? adsbAp.lon : refAp?.lon,
tz: refAp ? refAp.tz : (typeof adsbAp?.tz === 'number' ? adsbAp.tz : null)
};
}
function parseFlightMeta(f) {
const routeStr = f.route || '';
const timeStr = f.time || '';
const iataMatches = routeStr.match(/\b[A-Z]{3}\b/g);
const parts = routeStr.split(/➔|->|→|—|-|至/).map(s => s.trim()).filter(Boolean);
const callsign = sanitizeCallsign(f.flight_no);
const reg = extractRegOrHex(f);
const cachedEntry = adsbdbMemoryCache[`${callsign}|${reg}`];
const adsb = cachedEntry ? cachedEntry.data : null;
const depCode = (f.dep_code || (iataMatches && iataMatches[0]) || adsb?.origin?.iata || (parts[0] ? parts[0].slice(0, 4) : 'DEP')).toUpperCase();
const arrCode = (f.arr_code || (iataMatches && iataMatches[1]) || adsb?.destination?.iata || (parts[1] ? parts[1].slice(0, 4) : 'ARR')).toUpperCase();
const cfg = getLiveApiConfig();
const liveEntry = liveSchedMemoryCache[`${cfg.provider || 'airlabs'}|${callsign}|${depCode}-${arrCode}|${f.date || ''}`];
const live = liveEntry ? liveEntry.data : null;
const depEndpoint = resolveAirportEndpoint(depCode, adsb);
const arrEndpoint = resolveAirportEndpoint(arrCode, adsb);
const parsedDepCity = f.dep_city || (parts[0] ? parts[0].replace(depCode, '').replace(/[()]/g, '').trim() : '');
const parsedArrCity = f.arr_city || (parts[1] ? parts[1].replace(arrCode, '').replace(/[()]/g, '').trim() : '');
const depCity = parsedDepCity || depEndpoint?.city || depCode;
const arrCity = parsedArrCity || arrEndpoint?.city || arrCode;
const legStats = (depEndpoint && arrEndpoint)
? calcGreatCircleStats(depEndpoint.lat, depEndpoint.lon, arrEndpoint.lat, arrEndpoint.lon)
: null;
const extractedTimes = [
...extractAllTimesFromText(timeStr),
...extractAllTimesFromText(f.note)
];
let depTime = live?.depTime || f.dep_time || extractedTimes[0] || '';
let arrTime = live?.arrTime || f.arr_time || extractedTimes[1] || '';
const knownDurMins = parseDurationToMins(f.duration) || live?.durationMins || legStats?.estMins || 0;
let arrIsEstimated = false;
if (depTime && !arrTime && knownDurMins > 0) {
arrTime = estimateArrivalWithTimezone(
depTime,
knownDurMins,
depEndpoint?.tz,
arrEndpoint?.tz
);
arrIsEstimated = Boolean(arrTime);
}
if (!depTime) depTime = '--:--';
if (!arrTime) arrTime = '--:--';
const terminalLabel = f.terminal || [
live?.depTerminal ? `T${live.depTerminal}` : '',
live?.arrTerminal ? `T${live.arrTerminal}` : ''
].filter(Boolean).join(' ➔ ');
const gateLabel = [
live?.depGate ? `登機門 ${live.depGate}` : '',
live?.arrGate ? `抵達門 ${live.arrGate}` : ''
].filter(Boolean).join(' · ');
const adsbMap = adsb?.airportsByIata || {};
const adsbHasLegPoint = Boolean(
adsbMap[depCode] || adsbMap[arrCode] ||
adsb?.origin?.iata === depCode || adsb?.origin?.iata === arrCode ||
adsb?.midpoint?.iata === depCode || adsb?.midpoint?.iata === arrCode ||
adsb?.destination?.iata === depCode || adsb?.destination?.iata === arrCode
);
const isFifthFreedomLeg = Boolean(
adsb && adsb.matchedRoute &&
(adsb.origin?.iata !== depCode || adsb.destination?.iata !== arrCode) &&
adsbHasLegPoint
);
return {
flightNo: f.flight_no || 'FLIGHT',
callsign,
date: f.date || '',
depCode,
arrCode,
depCity,
arrCity,
depIcao: depEndpoint?.icao || '',
arrIcao: arrEndpoint?.icao || '',
depFullName: depEndpoint?.name || '',
arrFullName: arrEndpoint?.name || '',
depTime,
arrTime,
arrIsEstimated,
liveSource: live?.provider || '',
liveStatus: live?.status || '',
duration: f.duration || (live?.durationMins ? `${Math.floor(live.durationMins / 60)}h ${live.durationMins % 60}m` : '') || legStats?.estDuration || 'DIRECT',
distanceKm: legStats?.km || null,
isFifthFreedomLeg,
fullRouteHint: isFifthFreedomLeg && adsb?.origin?.iata && adsb?.destination?.iata
? `全航線 ${adsb.origin.iata}→${adsb.midpoint?.iata ? adsb.midpoint.iata + '→' : ''}${adsb.destination.iata}`
: '',
airlineName: f.airline || adsb?.airlineName || '',
airlineIcao: adsb?.airlineIcao || '',
airlineCallsign: adsb?.airlineCallsign || '',
aircraftType: f.aircraft || live?.aircraftIcao || (adsb?.aircraftType ? `${adsb.aircraftManufacturer} ${adsb.aircraftType}`.trim() : ''),
adsbMatched: Boolean(live || (adsb && (adsb.matchedRoute || adsb.airlineName || adsb.aircraftType))),
adsbPending: !adsb && !live && Boolean(callsign),
terminal: terminalLabel,
gate: gateLabel,
seat: f.seat || '',
pnr: f.pnr || '',
note: f.note || ''
};
}
function buildFlightyCardHtml(f, compact = false) {
const m = parseFlightMeta(f);
const liveTrackUrl = m.callsign
? `https://www.flightradar24.com/data/flights/${encodeURIComponent(m.callsign.toLowerCase())}`
: `https://www.google.com/search?q=${encodeURIComponent(`${m.flightNo} ${m.date}`.trim())}`;
const metaPills = [
m.liveStatus ? `<span class="mini-pill green">● ${m.liveStatus.toUpperCase()}</span>` : '',
m.aircraftType ? `<span class="mini-pill sky">🛩️ ${m.aircraftType}</span>` : '',
m.distanceKm ? `<span class="mini-pill mono">📏 ${m.distanceKm.toLocaleString()} km</span>` : '',
m.fullRouteHint ? `<span class="mini-pill sky">${m.fullRouteHint}</span>` : '',
m.terminal ? `<span class="mini-pill sky">航廈 ${m.terminal}</span>` : '',
m.gate ? `<span class="mini-pill accent">${m.gate}</span>` : '',
m.seat ? `<span class="mini-pill accent">座位 ${m.seat}</span>` : '',
m.pnr ? `<span class="mini-pill mono">PNR ${m.pnr}</span>` : ''
].filter(Boolean).join('');
const badgeText = m.liveSource ? `● ${m.liveSource}` : '● ADSBdb VERIFIED';
const airlineRowHtml = (m.airlineName || m.adsbMatched || m.adsbPending) ? `
<div class="flighty-airline-row">
<div class="flighty-airline-name">
<span>${m.airlineName || '正在識別航空公司...'}</span>
${m.airlineIcao ? `<span style="font-family:'JetBrains Mono',monospace; color:var(--text-muted);">(${m.airlineIcao}${m.airlineCallsign ? ` · ${m.airlineCallsign}` : ''})</span>` : ''}
</div>
${m.adsbMatched
? `<span class="adsb-badge">${badgeText}</span>`
: (m.adsbPending ? `<span class="adsb-badge loading">↻ ADSBdb</span>` : '')}
</div>` : '';
const hasStub = !compact && (metaPills || m.note);
return `
<div class="flighty-card${compact ? ' is-clickable' : ''}">
<div class="flighty-header">
<div class="flighty-badge-group">
<span class="flighty-code" translate="no">${m.flightNo}</span>
<span style="font-size: 0.74rem; font-weight: 700; color: var(--text-secondary);" class="tabular-nums">${m.date}</span>
</div>
<a href="${liveTrackUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="flighty-status" style="text-decoration: none;">📡 FR24 動態</a>
</div>
${airlineRowHtml}
<div class="flighty-airports">
<div class="airport-col">
<div class="iata-code" translate="no">${m.depCode}</div>
<div class="airport-city">${m.depCity}</div>
${(!compact && m.depIcao) ? `<div class="airport-icao">${m.depIcao}</div>` : ''}
${(!compact && m.depFullName) ? `<div class="airport-fullname">${m.depFullName}</div>` : ''}
</div>
<div class="flight-arc-box">
<div class="flight-track">
<span class="flight-line solid"></span>
<span>✈️</span>
<span class="flight-line"></span>
</div>
<span class="flight-duration-pill">${m.duration}</span>
</div>
<div class="airport-col right">
<div class="iata-code" translate="no">${m.arrCode}</div>
<div class="airport-city">${m.arrCity}</div>
${(!compact && m.arrIcao) ? `<div class="airport-icao">${m.arrIcao}</div>` : ''}
${(!compact && m.arrFullName) ? `<div class="airport-fullname">${m.arrFullName}</div>` : ''}
</div>
</div>
<div class="flighty-times">
<div class="time-block">
<span class="time-label">DEPARTURE</span>
<span class="time-val">${m.depTime}</span>
</div>
<div style="font-size: 0.72rem; color: var(--text-muted); font-weight: 800;">➔</div>
<div class="time-block right">
<span class="time-label">${m.arrIsEstimated ? 'EST. ARRIVAL' : 'ARRIVAL'}</span>
<span class="time-val">${m.arrTime}</span>
</div>
</div>
${hasStub ? `
<div class="flight-ticket-divider" aria-hidden="true"></div>
${metaPills ? `<div class="flighty-footer">${metaPills}</div>` : ''}
${m.note ? `<div class="flight-note-stub">${buildStructuredNoteBodyHtml(m.note)}</div>` : ''}
` : ''}
</div>`;
}
function syncDashboardFxText(cur, rate) {
const el = document.getElementById('dash-fx-val');
if (el && rate > 0) {
el.innerText = `1 ${cur.toUpperCase()} ≈ ${Number(rate).toFixed(rate < 1 ? 3 : 2)}`;
}
}
function formatHeroTitleHtml(rawTitle) {
const s = String(rawTitle || '隨身旅圖').trim();
const escaped = escapeHtmlInline(s);
return escaped
.replace(/([一二三四五六七八九十\d]+天[一二三四五六七八九十\d]*夜?)/g, '<span class="hero-nowrap">$1</span>')
.replace(/\s*([×・｜|])\s*/g, ' <span class="hero-nowrap">$1</span> ');
}
function renderDashboard() {
const metaTitle = (globalData.trip_meta && globalData.trip_meta.title) || '隨身旅圖';
const metaSub = (globalData.trip_meta && globalData.trip_meta.subtitle) || 'TRAVEL COMPASS';
const cur = ((globalData.trip_meta && globalData.trip_meta.currency) || 'jpy').toLowerCase();
const displayRate = currentRate > 0 ? Number(currentRate).toFixed(currentRate < 1 ? 3 : 2) : (offlineRates[cur] || 0.207);
const chkPct = getChecklistPct();
const days = (globalData && globalData.itinerary) || [];
if (!days.length) {
document.getElementById('dashboard').innerHTML = '<div class="panel-card">尚未建立行程資料。</div>';
return;
}
const focusDay = getFocusDay() || days[0];
const flights = (globalData.flights_and_hotels && globalData.flights_and_hotels.flights) || [];
const hotels = (globalData.flights_and_hotels && globalData.flights_and_hotels.hotels) || [];
const todayStr = getLocalTodayIso();
const isTodayMatched = focusDay && focusDay.date_full === todayStr;
const statusTopHtml = tripDiffDays > 0 ? `
<div class="countdown-box">
<div>
<div style="font-size: 0.64rem; font-weight: 800; color: var(--text-muted); letter-spacing: 0.5px;">DEPARTURE COUNTDOWN</div>
<div style="font-size: 0.88rem; font-weight: 800;">距離出發倒數</div>
</div>
<div style="flex-shrink: 0;"><span class="countdown-num tabular-nums">${tripDiffDays}</span> <span style="font-size: 0.78rem; font-weight: 800; color: var(--text-secondary);">天</span></div>
</div>` : `
<div class="countdown-box">
<div style="min-width: 0; flex: 1;">
<div style="font-size: 0.65rem; font-weight: 800; color: var(--accent);">DAY ${focusDay.day} · ${focusDay.date || ''}</div>
<div style="font-size: 0.9rem; font-weight: 800; line-height:1.35;">${focusDay.title || '未命名行程'}</div>
</div>
<span class="mini-pill accent" style="flex-shrink: 0;">${isTodayMatched ? '進行中' : `共 ${days.length} 天`}</span>
</div>`;
const liveActivityHtml = `
<section class="dash-live-activity" aria-label="即時隨行推薦">
<div class="dla-top">
<div class="dla-left">
<div class="dla-pulse" aria-hidden="true">📍</div>
<div class="dla-meta">
<div class="dla-kicker tabular-nums"><span>LIVE NOW</span><span>·</span><span id="dla-clock">--:--</span></div>
<div id="dla-loc" class="dla-title">依據此刻時間與 GPS 即時推薦</div>
</div>
</div>
<button type="button" class="dla-ask-btn" onclick="openLiveNowMomentSheet(false)">✨ 此刻去哪</button>
</div>
<div class="dla-quick-grid">
<button type="button" class="dla-q-btn" onclick="openLiveNowMomentSheet(false, '精品咖啡', '')"><span class="dla-q-ico">☕</span><span>找咖啡</span></button>
<button type="button" class="dla-q-btn" onclick="openLiveNowMomentSheet(false, '全部', 'rain')"><span class="dla-q-ico">🌧️</span><span>避雨處</span></button>
<button type="button" class="dla-q-btn" onclick="openLiveNowMomentSheet(false, '在地美食', '')"><span class="dla-q-ico">🍽️</span><span>吃什麼</span></button>
<button type="button" class="dla-q-btn" onclick="openLiveNowMomentSheet(false, '酒吧小酌', 'late')"><span class="dla-q-ico">🌙</span><span>宵夜小酌</span></button>
</div>
</section>`;
const nextFlightHtml = flights.length > 0 ? `
<div style="margin-bottom: 12px; cursor: pointer;" onclick="switchTab('flights')">
<div class="panel-head" style="padding: 0 2px; margin-bottom: 6px;">
<span class="panel-title">✈️ 下一段航程</span>
<span class="panel-link">全部 ${flights.length} 航段 ›</span>
</div>
${buildFlightyCardHtml(flights[0], true)}
</div>` : '';
const quickDaysHtml = days.map(d => `
<button type="button" class="day-tab-btn" style="min-width: 66px; padding: 6px 9px;" onclick="switchTab('itinerary'); selectDayTab(${d.day});">
<span class="dp-day tabular-nums">D${d.day}</span>
<span class="dp-date">${(d.date || '').split(' ')[0]}</span>
</button>
`).join('');
const focusSlotsHtml = (focusDay && Array.isArray(focusDay.schedule))
? focusDay.schedule.slice(0, 3).map((s, sIdx) => {
const parsed = parseActivityTitle(s.activity);
const startT = String(s.time || '--:--').split(/[-–—~]/)[0].trim();
return `
<div class="ios-list-row" onclick="openSchedCardSheet(${focusDay.day}, ${sIdx}, event)">
<span class="slot-time tabular-nums" style="min-width:44px;">${startT}</span>
<div style="min-width: 0; flex: 1;">
<div style="font-size: 0.85rem; font-weight: 800; color: var(--text-primary); line-height: 1.32;">${escapeHtmlInline(parsed.title)}</div>
</div>
<span class="ios-list-chevron">›</span>
</div>`;
}).join('') : '';
const focusWeather = liveWeatherCache[focusDay.day] || focusDay.weather || '—';
document.getElementById('dashboard').innerHTML = `
<div class="hero-banner">
<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:7px;">
<div class="hero-tag" style="margin-bottom:0; min-width:0;">✦ ${metaSub}</div>
${window.APP_MODE !== 'preview' ? `<div style="display:inline-flex; gap:5px; align-items:center; flex-shrink:0;"><button type="button" class="workspace-pill" onclick="openShareTripSheet('send')">📷 同步</button><button type="button" class="workspace-pill ${currentTripSourceMeta.mode === 'guest' ? 'guest' : ''}" onclick="openTripWorkspaceSheet()">${currentTripSourceMeta.mode === 'guest' ? '📂 行程 ▾' : '🧭 切換 ▾'}</button></div>` : ''}
</div>
<h1 class="hero-title">${formatHeroTitleHtml(metaTitle)}</h1>
${statusTopHtml}
<button class="cta-btn" onclick="switchTab('itinerary'); selectDayTab(${focusDay.day});">
開啟 Day ${focusDay.day} 時間軸 (${days.length} 天) ➔
</button>
</div>
${renderDashboardOnboardingBannerHtml()}
${typeof renderSmartSyncNudgeBannerHtml === 'function' ? renderSmartSyncNudgeBannerHtml('dashboard') : ''}
${liveActivityHtml}
<div class="bento-row">
<div class="bento-tile" onclick="switchTab('itinerary'); selectDayTab(${focusDay.day});">
<div class="bento-label"><span>🌤️ 氣候</span><span>Day ${focusDay.day}</span></div>
<div id="dash-weather" class="bento-val tabular-nums">${focusWeather}</div>
<div class="bento-sub">${focusDay.date || ''}</div>
</div>
<div class="bento-tile" onclick="switchTab('money')">
<div class="bento-label"><span>💱 匯率</span><span>${cur.toUpperCase()}</span></div>
<div id="dash-fx-val" class="bento-val tabular-nums">1 ${cur.toUpperCase()} ≈ ${displayRate}</div>
<div class="bento-sub">即時換算與帳本</div>
</div>
<div class="bento-tile" onclick="switchTab('checklist')">
<div class="bento-label"><span>✅ 行李</span><span>CHECKLIST</span></div>
<div id="dash-chk-val" class="bento-val tabular-nums">${chkPct}</div>
<div class="bento-sub">行前裝備進度</div>
</div>
<div class="bento-tile" onclick="switchTab('flights')">
<div class="bento-label"><span>✈️ 票宿</span><span>WALLET</span></div>
<div class="bento-val tabular-nums">${flights.length} 航段 / ${hotels.length} 宿</div>
<div class="bento-sub">登機證與房卡</div>
</div>
</div>
${nextFlightHtml}
<div class="panel-card" style="padding: 11px 12px;">
<div class="panel-head" style="margin-bottom: 6px;">
<span class="panel-title">🗓️ 快速跳轉天數</span>
<span class="panel-link" onclick="switchTab('itinerary')">全部行程 ›</span>
</div>
<div class="day-tab-strip">
${quickDaysHtml}
</div>
</div>
${focusSlotsHtml ? `
<div class="ios-inset-list">
<div class="ios-list-head">
<span class="panel-title">📌 Day ${focusDay.day} 焦點站點</span>
<span class="panel-link" onclick="switchTab('itinerary'); selectDayTab(${focusDay.day});">完整時間軸 ›</span>
</div>
${focusSlotsHtml}
</div>` : ''}
`;
if (typeof updateLiveNowCapsuleText === 'function') updateLiveNowCapsuleText();
}
let itineraryCompactMode = false;
function parseActivityTitle(rawTitle) {
const str = String(rawTitle || '').trim();
if (!str) return { kicker: '', title: '未命名節點' };
let depth = 0;
let splitIdx = -1;
for (let i = 0; i < Math.min(str.length, 28); i++) {
const ch = str[i];
if (ch === '（' || ch === '(' || ch === '【' || ch === '[') depth++;
else if (ch === '）' || ch === ')' || ch === '】' || ch === ']') depth = Math.max(0, depth - 1);
else if (depth === 0 && i >= 2) {
if (ch === '：') {
splitIdx = i;
break;
}
if (ch === ':') {
const prev = str[i - 1] || '';
const next = str[i + 1] || '';
if (!(/\d/.test(prev) && /\d/.test(next))) {
splitIdx = i;
break;
}
}
}
}
if (splitIdx > 0) {
const left = str.slice(0, splitIdx).trim();
const right = str.slice(splitIdx + 1).trim();
if (left.length >= 2 && right.length >= 2) {
const k = left.replace(/[（(]/g, ' · ').replace(/[）)]/g, '').replace(/\s*·\s*$/, '').trim();
return { kicker: k, title: right };
}
}
return { kicker: '', title: str };
}
function highlightQuotedSpots(text) {
return escapeHtmlInline(text).replace(/([『「][^』」]{2,26}[』」])/g, '<strong class="sched-spot-em">$1</strong>');
}
function formatSchedDescHtml(text) {
const raw = String(text || '').trim();
if (!raw) return '';
const rawLines = raw.split(/\n+/).map(s => s.trim()).filter(Boolean);
const chunks = [];
rawLines.forEach(line => {
const parts = line.split(/[；;]+/).map(p => p.trim()).filter(Boolean);
parts.forEach(p => chunks.push(p));
});
if (chunks.length <= 1) {
return highlightQuotedSpots(raw);
}
return `<div class="sched-desc-list">${chunks.map(c => `<div class="sched-desc-line">${highlightQuotedSpots(c)}</div>`).join('')}</div>`;
}
function formatNoOrphanTextHtml(rawText) {
const str = String(rawText || '').trim();
if (!str) return '';
let safe = escapeHtmlInline(str);
safe = safe
.replace(/(\d{1,2}:\d{2}\s*[-–—~～]\s*\d{1,2}:\d{2})/g, '<span class="no-orphan">$1</span>')
.replace(/((?:¥|￥|NT\$|\$|€|£)\s*[\d,]+(?:\s*[\u4e00-\u9fff]{1,4})?)/g, '<span class="no-orphan">$1</span>');
if (str.length >= 6 && !/<\/span>$/.test(safe)) {
safe = safe.replace(/([\u4e00-\u9fff]{2,3})$/, '<span class="no-orphan">$1</span>');
}
return safe;
}
function splitTitleTrailingParen(titleStr) {
const s = String(titleStr || '').trim();
const m = s.match(/^(.{3,}?)\s*[（(]([^（）()]{3,20})[）)]\s*$/);
if (m && m[1].trim() && m[2].trim()) {
return { main: m[1].trim(), subChip: m[2].trim() };
}
return { main: s, subChip: '' };
}
function matchPhotoNotesForSlot(dayObj, slot) {
const matched = [];
if (slot && slot.photo_tip) matched.push(String(slot.photo_tip).trim());
if (!dayObj || !dayObj.photo_notes || !slot) return matched;
const slotRange = parseSlotMinutesRange(slot.time || '');
const slotText = `${slot.activity || ''} ${slot.desc || ''} ${slot.area || ''}`.toLowerCase();
const lines = String(dayObj.photo_notes).split(/\n+/).map(s => s.trim()).filter(Boolean);
lines.forEach(line => {
const cleanLine = line.replace(/^📸\s*/, '').trim();
if (!cleanLine) return;
const noteTimes = [...cleanLine.matchAll(/(\d{1,2}):(\d{2})/g)].map(m => parseInt(m[1], 10) * 60 + parseInt(m[2], 10));
let hit = false;
if (slotRange && noteTimes.length) {
hit = noteTimes.some(tm => tm >= slotRange.start && tm < slotRange.end);
}
if (!hit) {
const head = cleanLine.split(/[（(:：]/)[0].replace(/\s+/g, '').trim().toLowerCase();
if (head.length >= 2) {
const tokens = head.split(/[／/、・]+/).filter(t => t.length >= 2);
if (tokens.some(tok => slotText.includes(tok))) {
if (!noteTimes.length || !slotRange) hit = true;
}
}
}
if (hit && !matched.includes(cleanLine)) matched.push(cleanLine);
});
return matched;
}
function formatCleanParagraphs(text) {
const lines = String(text || '').trim().split(/\n+/).map(s => s.trim()).filter(Boolean);
if (!lines.length) return '';
if (lines.length === 1) return lines[0];
return lines.map(l => `<p>${l}</p>`).join('');
}
function toggleItineraryCompactMode() {
itineraryCompactMode = !itineraryCompactMode;
renderItinerary((globalData && globalData.itinerary) || []);
}
function scrollToDayNotes(dayNum) {
const el = document.getElementById(`day-notes-${dayNum}`);
if (el) {
if (el.tagName === 'DETAILS') el.open = true;
el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
}
function getMoveIcon(t) {
if (!t) return '🚗';
const txt = t.toLowerCase();
if (txt.includes('walk') || txt.includes('步行')) return '🚶';
if (txt.includes('flight') || txt.includes('機')) return '✈️';
if (txt.includes('ferry') || txt.includes('渡輪') || txt.includes('船')) return '⛴️';
if (txt.includes('bus') || txt.includes('巴士') || txt.includes('專車')) return '🚌';
if (txt.includes('jr') || txt.includes('train') || txt.includes('火車') || txt.includes('鐵') || txt.includes('線') || txt.includes('metro')) return '🚆';
return '🚗';
}
function detectSlotKind(s) {
const act = String(s.activity || '').toLowerCase();
const text = `${act} ${s.desc || ''} ${s.transport || ''}`.toLowerCase();
if (s.transport || /搭|移動|機場|新幹線|名鐵|jr\s*東海道|nearme|➔|→/.test(act)) return 'kind-move';
if (/遠距上班|上班|辦公|會議/.test(act)) return 'kind-work';
if (/check-in|入住|飯店|旅館|hotel/.test(act) || text.includes('check-in')) return 'kind-stay';
return 'kind-spot';
}
function formatMinutes(totalMins) {
if (!totalMins || totalMins <= 0) return '';
const h = Math.floor(totalMins / 60);
const m = totalMins % 60;
if (h > 0 && m > 0) return `${h}h ${m}m`;
if (h > 0) return `${h}h`;
return `${m}m`;
}
function renderItinerary(days) {
const container = document.getElementById('itinerary');
if (!days || !days.length) {
container.innerHTML = '<div class="panel-card" style="margin-top: 12px;">尚無每日行程資料。</div>';
return;
}
if (!activeDayNum || !days.some(d => d.day === activeDayNum)) {
activeDayNum = days[0].day;
}
if (itineraryOverviewMode) {
container.innerHTML = `
<div style="padding-top: 12px;">
<div class="section-kicker">
<span class="section-kicker-title">🗓️ 全行程總覽</span>
<span class="section-kicker-meta">共 ${days.length} 天 · 點擊進入單日</span>
</div>
${days.map(d => `
<div class="overview-card" onclick="selectDayTab(${d.day})">
<div style="min-width: 0; flex: 1;">
<div class="day-kicker tabular-nums">DAY ${d.day} · ${d.date || ''} ${liveWeatherCache[d.day] || d.weather || ''}</div>
<div style="font-family: 'Noto Serif TC', serif; font-size: 0.96rem; font-weight: 900; margin-top: 2px; overflow-wrap: anywhere;">${d.title || '未命名行程'}</div>
<div style="font-size: 0.74rem; color: var(--text-secondary); margin-top: 3px;">
${(d.schedule || []).length} 個節點 ${d.hotel && d.hotel.name ? `· 🏨 ${d.hotel.name}` : ''}
</div>
</div>
<span class="mini-pill accent" style="flex-shrink: 0;">進入 ›</span>
</div>
`).join('')}
</div>
`;
return;
}
const tabBarHtml = '<div class="day-tab-strip is-sticky" id="day-tab-strip">' + days.map(d => `
<button type="button" class="day-tab-btn ${d.day === activeDayNum ? 'active' : ''}" data-day="${d.day}" onclick="selectDayTab(${d.day})">
<span class="dp-day tabular-nums">D${d.day}</span>
<span class="dp-date">${(d.date || '').split(' ')[0]}</span>
</button>
`).join('') + '</div>';
const pagesHtml = days.map((d, idx) => {
const isActive = d.day === activeDayNum ? 'active' : '';
const prevDay = idx > 0 ? days[idx - 1] : null;
const nextDay = idx < days.length - 1 ? days[idx + 1] : null;
const scheduleList = d.schedule || [];
const totalStay = scheduleList.reduce((acc, s) => acc + (Number(s.stay) || 0), 0);
const totalMove = scheduleList.reduce((acc, s) => acc + (Number(s.move) || 0), 0);
const statsSummary = [
`${scheduleList.length} 節點`,
totalStay > 0 ? `停留 ${formatMinutes(totalStay)}` : '',
totalMove > 0 ? `移動 ${formatMinutes(totalMove)}` : ''
].filter(Boolean).join(' · ');
const noteSections = [];
if (d.plan_b) {
noteSections.push(`
<div class="day-note-section">
<div class="day-note-label">💡 備案提示</div>
<div class="day-note-body">${buildStructuredNoteBodyHtml(d.plan_b)}</div>
</div>`);
}
if (d.story_block) {
noteSections.push(`
<div class="day-note-section">
<div class="day-note-label">📖 今日導讀</div>
<div class="day-note-body is-serif">${formatCleanParagraphs(d.story_block)}</div>
</div>`);
}
if (d.photo_notes) {
noteSections.push(`
<div class="day-note-section">
<div class="day-note-label">📸 攝影筆記</div>
<div class="day-note-body">${buildStructuredNoteBodyHtml(d.photo_notes)}</div>
</div>`);
}
if (Array.isArray(d.operational_modules) && d.operational_modules.length) {
d.operational_modules.forEach(op => {
noteSections.push(`
<div class="day-note-section">
<div class="day-note-label">📋 ${op.title}</div>
<div class="day-note-kv">
${(op.fields || []).map(f => `
<div style="min-width: 0; ${f.full_width ? 'grid-column: 1 / -1;' : ''}">
<div style="font-size: 0.7rem; color: var(--text-muted);">${f.label}</div>
<div style="font-size: 0.81rem; font-weight: 700; color: var(--text-primary); overflow-wrap: anywhere;">${f.value}</div>
</div>`).join('')}
</div>
</div>`);
});
}
const notesJumpHtml = noteSections.length
? `<button type="button" class="day-jump-link" onclick="scrollToDayNotes(${d.day})">備案與筆記 ↓</button>`
: '';
const alertHtml = d.critical_alert ? `
<div class="day-alert-strip">
<div class="day-alert-label">⚠️ 關鍵提醒</div>
<div>${formatCleanParagraphs(d.critical_alert)}</div>
</div>` : '';
let schedBodyHtml = '<div class="panel-card">當日尚未新增時間軸節點。</div>';
if (scheduleList.length) {
if (itineraryCompactMode) {
schedBodyHtml = `
<div class="sched-list is-compact">
${scheduleList.map((s, sIdx) => {
const kind = detectSlotKind(s);
const parsed = parseActivityTitle(s.activity);
const splitT = splitTitleTrailingParen(parsed.title);
const subParts = [];
if (s.transport) subParts.push(`${s.from && s.to ? `${s.from} → ${s.to}` : s.transport}`);
if (s.stay > 0) subParts.push(`停留 ${s.stay}m`);
if (s.move > 0) subParts.push(`移動 ${s.move}m`);
if (splitT.subChip) subParts.push(splitT.subChip);
return `
<div class="sched-compact-row ${kind}" onclick="openSchedCardSheet(${d.day}, ${sIdx}, event)">
<div class="sched-compact-left">
<div class="sched-compact-time tabular-nums">${s.time || '--:--'}${subParts.length ? ` · ${subParts.join(' · ')}` : ''}</div>
<div class="sched-compact-title">${formatNoOrphanTextHtml(splitT.main)}</div>
</div>
${s.map_url ? `<a href="${sanitizeSafeUrl(s.map_url)}" target="_blank" rel="noopener" class="tl-map-icon" aria-label="地圖導航">${uiSvg('nav')}</a>` : '<span class="ios-list-chevron">›</span>'}
</div>`;
}).join('')}
</div>`;
} else {
schedBodyHtml = `
<div class="tl-wrap">
${scheduleList.map((s, sIdx) => {
const kind = detectSlotKind(s);
const parsed = parseActivityTitle(s.activity);
const splitT = splitTitleTrailingParen(parsed.title);
const startTime = String(s.time || '--:--').split(/[-–—~]/)[0].trim();
const pNotes = matchPhotoNotesForSlot(d, s);
const nodeSvgName = kind === 'kind-move'
? getMoveSvgName(s.transport || s.activity)
: (kind === 'kind-stay' ? 'bed' : (kind === 'kind-work' ? 'laptop' : getSemanticSvgName(s.activity || '', s.desc || '')));
const nodeIconSvg = uiSvg(nodeSvgName);
if (kind === 'kind-move') {
const routeLabel = (s.from && s.to) ? `${s.from} ➔ ${s.to}` : splitT.main;
const moveDur = s.move > 0 ? ` · ${s.move}m` : '';
return `
<div class="tl-item kind-move">
<div class="tl-rail">
<span class="tl-time-start tabular-nums">${startTime}</span>
<span class="tl-node" aria-hidden="true">${nodeIconSvg}</span>
<span class="tl-line" aria-hidden="true"></span>
</div>
<div class="tl-body">
<div class="tl-move-pill" onclick="openSchedCardSheet(${d.day}, ${sIdx}, event)">
<div class="tl-move-main">
<div class="tl-move-title">${formatNoOrphanTextHtml(routeLabel)}${moveDur}</div>
${s.desc ? `<div class="tl-move-sub">${escapeHtmlInline(s.desc)}</div>` : ''}
</div>
${s.map_url ? `<a href="${sanitizeSafeUrl(s.map_url)}" target="_blank" rel="noopener" class="tl-map-icon" aria-label="導航">${uiSvg('nav')}</a>` : '<span class="ios-list-chevron">›</span>'}
</div>
</div>
</div>`;
}
const tipBadgesHtml = [
...pNotes.map(n => `<span class="tl-tip-pill">${uiSvg('camera')}<span>${escapeHtmlInline(n)}</span></span>`),
s.tips ? `<span class="tl-tip-pill is-plan">${uiSvg('sparkle')}<span>${escapeHtmlInline(s.tips)}</span></span>` : ''
].filter(Boolean).join('');
return `
<div class="tl-item ${kind}">
<div class="tl-rail">
<span class="tl-time-start tabular-nums">${startTime}</span>
<span class="tl-node" aria-hidden="true">${nodeIconSvg}</span>
<span class="tl-line" aria-hidden="true"></span>
</div>
<div class="tl-body">
<div class="tl-card" onclick="openSchedCardSheet(${d.day}, ${sIdx}, event)">
<div class="tl-meta-bar">
<div class="tl-meta-left">
<span class="tl-time-range tabular-nums">${s.time || '--:--'}</span>
${s.stay > 0 ? `<span class="tl-stay-tag tabular-nums">${s.stay}m</span>` : ''}
${splitT.subChip ? `<span class="tl-sub-chip tabular-nums">${escapeHtmlInline(splitT.subChip)}</span>` : ''}
${parsed.kicker ? `<span class="tl-sub-chip">${escapeHtmlInline(parsed.kicker)}</span>` : ''}
</div>
<div class="tl-actions">
${s.map_url ? `<a href="${sanitizeSafeUrl(s.map_url)}" target="_blank" rel="noopener" class="tl-map-icon" aria-label="地圖導航">${uiSvg('nav')}</a>` : ''}
<span class="ios-list-chevron">›</span>
</div>
</div>
<div class="tl-title">${formatNoOrphanTextHtml(splitT.main)}</div>
${s.desc ? `<div class="tl-snippet">${highlightQuotedSpots(s.desc)}</div>` : ''}
${tipBadgesHtml ? `<div class="tl-badges">${tipBadgesHtml}</div>` : ''}
</div>
</div>
</div>`;
}).join('')}
</div>`;
}
}
const schedSectionHtml = `
<div class="section-kicker" style="padding-top: 2px;">
<span class="section-kicker-title">行程時間軸（點擊看詳情與 AI 推薦）</span>
<button type="button" class="mode-switch-btn ${itineraryCompactMode ? 'active' : ''}" onclick="toggleItineraryCompactMode()">
${itineraryCompactMode ? '切換時間軸' : '精簡列表'}
</button>
</div>
${schedBodyHtml}`;
const dayNotesHtml = noteSections.length ? `
<details id="day-notes-${d.day}" class="day-acc">
<summary><span>📌 當日備案・導讀・攝影筆記 (${noteSections.length})</span></summary>
<div class="day-acc-content">${noteSections.join('')}</div>
</details>` : '';
const hotelHtml = d.hotel ? `
<div class="stay-card">
<div class="stay-top">
<span class="stay-date-pill">🏨 今晚下榻</span>
${d.hotel.map_url ? `<a href="${sanitizeSafeUrl(d.hotel.map_url)}" target="_blank" rel="noopener" class="map-chip">📍 導航</a>` : ''}
</div>
<div class="stay-name" style="margin-bottom: 0;">${d.hotel.name}</div>
</div>` : '';
const pagerHtml = days.length > 1 ? `
<div class="day-pager">
<button type="button" class="pager-btn" ${prevDay ? `onclick="selectDayTab(${prevDay.day})"` : 'disabled'}>
◀ ${prevDay ? `Day ${prevDay.day}` : '已是最前一天'}
</button>
<button type="button" class="pager-btn" ${nextDay ? `onclick="selectDayTab(${nextDay.day})"` : 'disabled'}>
${nextDay ? `Day ${nextDay.day}` : '已是最後一天'} ▶
</button>
</div>` : '';
const dayWeather = liveWeatherCache[d.day] || d.weather || '';
return `
<section class="day-page ${isActive}" data-day="${d.day}">
<div class="day-hero-card">
<div class="day-hero-top">
<span class="day-kicker tabular-nums">DAY ${d.day} · ${d.date || ''}</span>
${dayWeather ? `<span class="day-weather-pill" id="weather-day-${d.day}">${dayWeather}</span>` : `<span class="day-weather-pill" id="weather-day-${d.day}" style="display:none;"></span>`}
</div>
<h2 class="day-card-title">${formatNoOrphanTextHtml(d.title || '未命名行程')}</h2>
${d.subtitle ? `<div class="day-card-sub">${d.subtitle}</div>` : ''}
<div class="day-jump-bar">
<span class="day-stats-inline tabular-nums">${statsSummary}</span>
${notesJumpHtml}
</div>
</div>
${typeof renderSmartSyncNudgeBannerHtml === 'function' ? renderSmartSyncNudgeBannerHtml('itinerary', { dayNum: d.day }) : ''}
${alertHtml}
${schedSectionHtml}
${dayNotesHtml}
${hotelHtml}
${pagerHtml}
</section>`;
}).join('');
container.innerHTML = tabBarHtml + pagesHtml;
}
function splitHotelDisplayName(rawName) {
const s = String(rawName || '').trim();
const m = s.match(/^(.+?)\s*[（(]([^（）()]+)[）)]\s*$/);
if (m && m[1].trim() && m[2].trim()) {
return { main: m[1].trim(), sub: m[2].trim() };
}
return { main: s, sub: '' };
}
const TAXI_CARD_CACHE_KEY = 'trip_taxi_card_cache_v1';
let taxiCardCache = {};
try {
taxiCardCache = JSON.parse(localStorage.getItem(TAXI_CARD_CACHE_KEY) || '{}') || {};
} catch (e) { taxiCardCache = {}; }
function saveTaxiCardCache() {
try { localStorage.setItem(TAXI_CARD_CACHE_KEY, JSON.stringify(taxiCardCache)); } catch (e) {}
}
function resolveTaxiLocaleInfo(hotelObj) {
const coordsInfo = resolveContextCoords({
title: hotelObj.name || '',
area: hotelObj.area || '',
lat: hotelObj.lat,
lon: hotelObj.lon,
coords: hotelObj.coords || '',
mapUrl: hotelObj.map_url || ''
});
const region = detectDestinationRegion({ title: hotelObj.name || '' }, coordsInfo);
const hay = `${hotelObj.name || ''} ${hotelObj.note || ''} ${hotelObj.map_url || ''} ${(globalData && globalData.trip_meta && globalData.trip_meta.title) || ''}`.toLowerCase();
if (region === 'EU') {
if (/lisbon|porto|里斯本|波多|葡萄牙/.test(hay)) return { code: 'PT', lang: 'pt', badge: 'PORTUGUÊS', phrase: 'Por favor, leve-me a este hotel', isChineseLocal: false, isEnglishLocal: false, coordsInfo };
if (/barcelona|madrid|spain|巴塞隆納|馬德里|西班牙/.test(hay)) return { code: 'ES', lang: 'es', badge: 'ESPAÑOL', phrase: 'Por favor, lléveme a este hotel', isChineseLocal: false, isEnglishLocal: false, coordsInfo };
if (/paris|lyon|nice|france|巴黎|法國/.test(hay)) return { code: 'FR', lang: 'fr', badge: 'FRANÇAIS', phrase: 'Veuillez m\'emmener à cet hôtel, s\'il vous plaît', isChineseLocal: false, isEnglishLocal: false, coordsInfo };
if (/berlin|munich|frankfurt|vienna|zurich|德國|奧地利|維也納|慕尼黑/.test(hay)) return { code: 'DE', lang: 'de', badge: 'DEUTSCH', phrase: 'Bitte bringen Sie mich zu diesem Hotel', isChineseLocal: false, isEnglishLocal: false, coordsInfo };
if (/rome|milan|venice|florence|italy|羅馬|米蘭|威尼斯|義大利/.test(hay)) return { code: 'IT', lang: 'it', badge: 'ITALIANO', phrase: 'Per favore, mi porti a questo hotel', isChineseLocal: false, isEnglishLocal: false, coordsInfo };
if (/prague|czech|布拉格|捷克/.test(hay)) return { code: 'CZ', lang: 'cs', badge: 'ČEŠTINA', phrase: 'Prosím, odvezte mě do tohoto hotelu', isChineseLocal: false, isEnglishLocal: false, coordsInfo };
if (/budapest|hungary|布達佩斯|匈牙利/.test(hay)) return { code: 'HU', lang: 'hu', badge: 'MAGYAR', phrase: 'Kérem, vigyen ehhez a szállodához', isChineseLocal: false, isEnglishLocal: false, coordsInfo };
if (/helsinki|finland|赫爾辛基|芬蘭/.test(hay)) return { code: 'FI', lang: 'fi', badge: 'SUOMI', phrase: 'Vie minut tähän hotelliin, kiitos', isChineseLocal: false, isEnglishLocal: false, coordsInfo };
return { code: 'EU', lang: 'en', badge: 'LOCAL / EN', phrase: 'Please take me to this hotel', isChineseLocal: false, isEnglishLocal: true, coordsInfo };
}
const map = {
JP: { code: 'JP', lang: 'ja', badge: '日本語', phrase: '運転手さん、こちらのホテルまでお願いします', isChineseLocal: false, isEnglishLocal: false },
KR: { code: 'KR', lang: 'ko', badge: '한국어', phrase: '기사님, 이 호텔로 가주세요', isChineseLocal: false, isEnglishLocal: false },
TH: { code: 'TH', lang: 'th', badge: 'ภาษาไทย', phrase: 'กรุณาไปส่งที่โรงแรมนี้ครับ / ค่ะ', isChineseLocal: false, isEnglishLocal: false },
ID: { code: 'ID', lang: 'id', badge: 'BAHASA', phrase: 'Tolong antar saya ke hotel ini', isChineseLocal: false, isEnglishLocal: false },
IS: { code: 'IS', lang: 'is', badge: 'ÍSLENSKA', phrase: 'Vinsamlegast keyrðu mig á þetta hótel', isChineseLocal: false, isEnglishLocal: false },
TW: { code: 'TW', lang: 'zh-TW', badge: '繁體中文', phrase: '司機您好，請帶我前往這間飯店', isChineseLocal: true, isEnglishLocal: false },
HK: { code: 'HK', lang: 'zh-HK', badge: '中文', phrase: '司機唔該，請去呢間酒店', isChineseLocal: true, isEnglishLocal: false },
UK: { code: 'UK', lang: 'en', badge: 'ENGLISH', phrase: 'Please take me to this hotel', isChineseLocal: false, isEnglishLocal: true },
SG_MY: { code: 'SG', lang: 'en', badge: 'EN / LOCAL', phrase: 'Please take me to this hotel', isChineseLocal: false, isEnglishLocal: true },
PH: { code: 'PH', lang: 'en', badge: 'EN / LOCAL', phrase: 'Please take me to this hotel', isChineseLocal: false, isEnglishLocal: true }
};
return { ...(map[region] || { code: 'GLOBAL', lang: 'en', badge: 'ENGLISH', phrase: 'Please take me to this hotel', isChineseLocal: false, isEnglishLocal: true }), coordsInfo };
}
function hasKanaChars(s) {
return /[\u3040-\u30ff]/.test(String(s || ''));
}
function hasLatinWords(s) {
return /[A-Za-z]{3,}/.test(String(s || ''));
}
function hasCjkChars(s) {
return /[\u4e00-\u9fff]/.test(String(s || ''));
}
function formatLocalizedAddress(addrObj, displayName, localeCode) {
if (!addrObj || typeof addrObj !== 'object') return String(displayName || '').trim();
if (localeCode === 'JP') {
const pc = addrObj.postcode ? `〒${addrObj.postcode} ` : '';
const parts = [
addrObj.province || addrObj.state || '',
addrObj.city || addrObj.town || addrObj.village || '',
addrObj.city_district || addrObj.borough || '',
addrObj.suburb || addrObj.quarter || addrObj.neighbourhood || '',
addrObj.road || '',
addrObj.house_number || ''
].filter(Boolean);
const joined = parts.join('');
return (pc + joined).trim() || String(displayName || '').trim();
}
if (localeCode === 'KR' || localeCode === 'TW' || localeCode === 'HK') {
const parts = [
addrObj.state || addrObj.province || '',
addrObj.city || addrObj.town || '',
addrObj.suburb || addrObj.city_district || '',
addrObj.road || '',
addrObj.house_number || ''
].filter(Boolean);
return parts.join(' ').trim() || String(displayName || '').trim();
}
const parts = [
[addrObj.road, addrObj.house_number].filter(Boolean).join(' '),
addrObj.suburb || addrObj.neighbourhood || '',
[addrObj.postcode, addrObj.city || addrObj.town || addrObj.village].filter(Boolean).join(' ')
].filter(Boolean);
return parts.join(', ').trim() || String(displayName || '').trim();
}
async function resolveHotelLocalDetails() {
return null;
}
function buildHotelTaxiDisplayModel(hotelObj, locale, resolved) {
const nm = splitHotelDisplayName(hotelObj.name || '');
const mapQ = extractMapUrlQuery(hotelObj.map_url || '');
const cacheKey = `${locale.lang}|${hotelObj.name || ''}|${hotelObj.map_url || ''}`;
const saved = resolved || taxiCardCache[cacheKey] || null;
let zhName = '';
let enName = '';
if (hasCjkChars(nm.main)) zhName = nm.main;
else if (hasLatinWords(nm.main)) enName = nm.main;
if (nm.sub) {
if (hasLatinWords(nm.sub) && !enName) enName = nm.sub;
else if (hasCjkChars(nm.sub) && !zhName) zhName = nm.sub;
}
if (!enName && mapQ && hasLatinWords(mapQ) && !hasCjkChars(mapQ)) {
enName = mapQ;
}
if (!enName && saved && saved.enName) {
enName = saved.enName;
}
const explicitLocal = String(hotelObj.local_name || hotelObj.native_name || hotelObj.jp_name || '').trim();
let primaryLocalName = '';
let needsAsyncLookup = false;
if (saved && saved.localName) {
primaryLocalName = saved.localName;
} else if (explicitLocal) {
primaryLocalName = explicitLocal;
} else if (locale.isChineseLocal) {
primaryLocalName = zhName || nm.main || enName;
} else if (locale.isEnglishLocal) {
primaryLocalName = enName || nm.main;
} else if (locale.code === 'JP' && hasKanaChars(nm.main)) {
primaryLocalName = nm.main;
needsAsyncLookup = !(saved && saved.localAddr);
} else {
primaryLocalName = enName || nm.main;
needsAsyncLookup = true;
}
const localAddr = String((saved && saved.localAddr) || hotelObj.local_address || hotelObj.address || '').trim();
const phone = String((saved && saved.phone) || hotelObj.phone || hotelObj.tel || '').trim();
if (!localAddr && !saved) needsAsyncLookup = true;
return {
cacheKey,
primaryLocalName,
localAddr,
phone,
enName,
zhName,
needsAsyncLookup: false
};
}
function renderHotelTaxiCardHtml(hotelIdx, hotelObj, locale, resolved, editMode = false) {
const m = buildHotelTaxiDisplayModel(hotelObj, locale, resolved);
const normEq = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const auxRows = [];
if (m.enName && !normEq(m.enName, m.primaryLocalName)) {
auxRows.push(`<div class="taxi-aux-row"><span class="taxi-aux-tag">EN</span><span class="taxi-aux-val">${escapeHtmlInline(m.enName)}</span></div>`);
}
if (m.zhName && !normEq(m.zhName, m.primaryLocalName)) {
auxRows.push(`<div class="taxi-aux-row"><span class="taxi-aux-tag">中文</span><span class="taxi-aux-val">${escapeHtmlInline(m.zhName)}</span></div>`);
}
const copyBundle = [m.primaryLocalName, m.localAddr, m.phone ? `TEL: ${m.phone}` : ''].filter(Boolean).join('\n');
const editFormHtml = editMode ? `
<div class="taxi-edit-form">
<div class="taxi-edit-field">
<label>當地語言飯店名稱（顯示於最上方大字）</label>
<input type="text" id="taxi-edit-name" value="${escapeHtmlInline(m.primaryLocalName)}" placeholder="輸入當地語言飯店全名...">
</div>
<div class="taxi-edit-field">
<label>當地語言地址（司機輸入導航用）</label>
<input type="text" id="taxi-edit-addr" value="${escapeHtmlInline(m.localAddr)}" placeholder="例如：〒220-8522 神奈川県横浜市...">
</div>
<div class="taxi-edit-field">
<label>飯店電話 TEL（日本計程車導航最常用）</label>
<input type="tel" id="taxi-edit-tel" value="${escapeHtmlInline(m.phone)}" placeholder="例如：045-223-2222">
</div>
<div style="display:grid; grid-template-columns: 1fr auto; gap:7px; margin-top:2px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:10px; padding:9px;" onclick="saveTaxiCardOverride(${hotelIdx})">儲存於此手機</button>
<button type="button" class="sheet-tool-btn" style="border-radius:10px; padding:9px 12px;" onclick="toggleTaxiCardEdit(${hotelIdx}, false)">取消</button>
</div>
</div>` : '';
return `
<div class="sheet-top-row" style="margin-bottom:8px;">
<div class="sheet-head-col">
<div class="sheet-kicker-row">
<span class="sheet-kicker">TAXI &amp; CHECK-IN CARD</span>
<span class="sheet-loc-pill">${escapeHtmlInline(locale.badge)} 為主</span>
</div>
<h3 class="sheet-title">司機大字出示卡</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="closeNativeSheet()" aria-label="關閉">${uiSvg('x')}</button>
</div>
${editFormHtml}
<div class="taxi-card-box" translate="no">
<div class="taxi-local-banner">
<span class="taxi-local-phrase">${escapeHtmlInline(locale.phrase)}</span>
<span class="taxi-lang-pill">${escapeHtmlInline(locale.badge)}</span>
</div>
<div class="taxi-card-main">${escapeHtmlInline(m.primaryLocalName)}</div>
${m.localAddr ? `<div class="taxi-local-addr">${escapeHtmlInline(m.localAddr)}</div>` : ''}
${m.phone ? `<div class="taxi-local-tel tabular-nums">${uiSvg('phone')}<span>${escapeHtmlInline(m.phone)}</span></div>` : ''}
${(m.needsAsyncLookup && !editMode) ? `<div class="taxi-resolving-note" id="taxi-resolving-note">正在自動查詢當地官方名稱與地址...</div>` : ''}
${(auxRows.length || !locale.isEnglishLocal) ? `
<div class="taxi-sub-divider"></div>
<div class="taxi-aux-list">${auxRows.join('')}</div>
${!locale.isEnglishLocal ? `<div class="taxi-en-phrase">EN: Please take me to this hotel</div>` : ''}
` : ''}
</div>
<div class="sheet-action-grid">
<button type="button" class="sheet-action-tile primary" onclick="copyTextNative('${escapeJsQuote(copyBundle)}', '當地飯店資訊')">${uiSvg('copy')}<span>複製當地資訊</span></button>
${hotelObj.map_url
? `<a href="${hotelObj.map_url}" target="_blank" rel="noopener" class="sheet-action-tile">${uiSvg('nav')}<span>開啟地圖</span></a>`
: `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.primaryLocalName)}" target="_blank" rel="noopener" class="sheet-action-tile">${uiSvg('nav')}<span>開啟地圖</span></a>`}
<button type="button" class="sheet-action-tile" onclick="toggleTaxiCardEdit(${hotelIdx}, ${editMode ? 'false' : 'true'})">${uiSvg('edit')}<span>${editMode ? '完成編輯' : '編輯當地字'}</span></button>
</div>
`;
}
let taxiSheetNonce = 0;
function toggleTaxiCardEdit(hotelIdx, openEdit) {
const hotels = (globalData && globalData.flights_and_hotels && globalData.flights_and_hotels.hotels) || [];
const h = hotels[hotelIdx];
const body = document.getElementById('native-sheet-body');
if (!h || !body) return;
hapticTick(6);
const locale = resolveTaxiLocaleInfo(h);
const cacheKey = `${locale.lang}|${h.name || ''}|${h.map_url || ''}`;
body.innerHTML = renderHotelTaxiCardHtml(hotelIdx, h, locale, taxiCardCache[cacheKey] || null, Boolean(openEdit));
}
function saveTaxiCardOverride(hotelIdx) {
const hotels = (globalData && globalData.flights_and_hotels && globalData.flights_and_hotels.hotels) || [];
const h = hotels[hotelIdx];
if (!h) return;
const locale = resolveTaxiLocaleInfo(h);
const cacheKey = `${locale.lang}|${h.name || ''}|${h.map_url || ''}`;
const nameVal = (document.getElementById('taxi-edit-name')?.value || '').trim();
const addrVal = (document.getElementById('taxi-edit-addr')?.value || '').trim();
const telVal = (document.getElementById('taxi-edit-tel')?.value || '').trim();
taxiCardCache[cacheKey] = {
...(taxiCardCache[cacheKey] || {}),
localName: nameVal,
localAddr: addrVal,
phone: telVal,
manual: true,
ts: Date.now()
};
saveTaxiCardCache();
hapticTick(10);
showNativeToast('✓ 已儲存當地語言飯店字卡');
toggleTaxiCardEdit(hotelIdx, false);
}
function openHotelTaxiCard(hotelIdx) {
const hotels = (globalData && globalData.flights_and_hotels && globalData.flights_and_hotels.hotels) || [];
const h = hotels[hotelIdx];
if (!h) return;
hapticTick(10);
const body = document.getElementById('native-sheet-body');
const sheet = document.getElementById('native-sheet');
const backdrop = document.getElementById('sheet-backdrop');
if (!body || !sheet || !backdrop) return;
const nonce = ++taxiSheetNonce;
const locale = resolveTaxiLocaleInfo(h);
const cacheKey = `${locale.lang}|${h.name || ''}|${h.map_url || ''}`;
const cached = taxiCardCache[cacheKey] || null;
const model = buildHotelTaxiDisplayModel(h, locale, cached);
sheet.classList.remove('is-tabbed');
body.innerHTML = renderHotelTaxiCardHtml(hotelIdx, h, locale, cached, false);
backdrop.classList.add('open');
sheet.classList.add('open');
if (model.needsAsyncLookup) {
resolveHotelLocalDetails(h, locale).then(resolved => {
if (nonce !== taxiSheetNonce) return;
if (!sheet.classList.contains('open')) return;
if (resolved) {
body.innerHTML = renderHotelTaxiCardHtml(hotelIdx, h, locale, resolved, false);
} else {
const noteEl = document.getElementById('taxi-resolving-note');
if (noteEl) noteEl.remove();
}
}).catch(() => {
const noteEl = document.getElementById('taxi-resolving-note');
if (noteEl) noteEl.remove();
});
}
}
function splitOutsideParens(str, sepChar = '、') {
const out = [];
let buf = '';
let depth = 0;
for (let i = 0; i < str.length; i++) {
const ch = str[i];
if (ch === '（' || ch === '(') depth++;
else if (ch === '）' || ch === ')') depth = Math.max(0, depth - 1);
if (ch === sepChar && depth === 0) {
if (buf.trim()) out.push(buf.trim());
buf = '';
} else {
buf += ch;
}
}
if (buf.trim()) out.push(buf.trim());
return out;
}
function renderStructuredHotelNoteHtml(noteStr) {
const raw = String(noteStr || '').trim();
if (!raw) return '';
const rawSegments = raw
.split(/[\n；;｜|]+/)
.flatMap(seg => {
const s = seg.trim();
if (!s) return [];
if (s.length > 44 && s.includes('。')) {
const out = [];
let buf = '', depth = 0;
for (let i = 0; i < s.length; i++) {
const ch = s[i];
if (ch === '（' || ch === '(') depth++;
else if (ch === '）' || ch === ')') depth = Math.max(0, depth - 1);
buf += ch;
if (ch === '。' && depth === 0) {
if (buf.trim()) out.push(buf.trim());
buf = '';
}
}
if (buf.trim()) out.push(buf.trim());
return out;
}
return [s];
})
.map(s => s.replace(/^[•·\-–]\s*/, '').replace(/[。；;]+$/, '').trim())
.filter(Boolean);
let tierHeader = '';
const perks = [];
const details = [];
const perkKeywordRe = /白金|大使|鑽石|升等|延退|免費|早餐|含早|酒廊|抵用金|折抵|溫泉|大浴場|直結|車站|已確認|已付|寄行李|膠囊|包場|貸切/i;
rawSegments.forEach(seg => {
const colonMatch = seg.match(/^([^：:（）()]{2,24})[：:]\s*(.+)$/);
if (colonMatch) {
const prefix = colonMatch[1].trim();
const rest = colonMatch[2].trim();
const commaItems = splitOutsideParens(rest, '、');
if (commaItems.length >= 2) {
if (!tierHeader) tierHeader = prefix;
else details.push(prefix);
commaItems.forEach(item => {
if (item.length <= 16 && !/[（(]/.test(item) && perks.length < 6) {
perks.push(item);
} else {
details.push(item);
}
});
return;
}
}
const plusParts = seg.split(/\s*[＋+]\s*/).map(p => p.trim()).filter(Boolean);
if (plusParts.length >= 2 && plusParts.every(p => p.length <= 18)) {
plusParts.forEach(p => {
if (perks.length < 6) perks.push(p);
else details.push(p);
});
return;
}
if (seg.length <= 16 && perkKeywordRe.test(seg) && perks.length < 6) {
perks.push(seg);
} else {
details.push(seg);
}
});
const tierHtml = tierHeader ? `
<div class="stay-tier-head">${uiSvg('sparkle')}<span>${escapeHtmlInline(tierHeader)}</span></div>` : '';
const perksHtml = perks.length ? `
<div class="stay-perks-row">
${perks.map(pk => {
const cls = /免費|已確認|已付|含早|早餐|延退|升等/.test(pk) ? 'is-green' : (/車站|直結|溫泉|大浴場|酒廊/.test(pk) ? 'is-sky' : '');
return `<span class="stay-perk-chip ${cls}">${escapeHtmlInline(pk)}</span>`;
}).join('')}
</div>` : '';
const detailsHtml = details.length ? `
<div class="stay-note-structured">
<div class="note-items-list">
${details.map(pt => `
<div class="note-bullet-row">
<span class="note-dot-mark" aria-hidden="true"></span>
<span class="note-row-text">${enhanceNoteInlineTokens(pt)}</span>
</div>`).join('')}
</div>
</div>` : '';
return `${tierHtml}${perksHtml}${detailsHtml}`;
}
function renderFlights(data) {
const flights = (data && data.flights) || [];
const hotels = (data && data.hotels) || [];
const ticketsHtml = flights.length
? flights.map(f => buildFlightyCardHtml(f, false)).join('')
: '<div class="callout-box">尚無航班資訊</div>';
const hotelsHtml = hotels.length ? hotels.map((h, idx) => {
const nm = splitHotelDisplayName(h.name || '');
const dateRaw = String(h.date_str || '入住日期未填');
const nightsMatch = dateRaw.match(/[（(]?(\d+\s*晚)[）)]?/);
const cleanDate = nightsMatch ? dateRaw.replace(/[（(]?\d+\s*晚[）)]?/, '').replace(/[·・\s]+$/, '').trim() : dateRaw;
const navUrl = h.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nm.sub || nm.main)}`;
return `
<div class="stay-card">
<div class="stay-top">
<span class="stay-date-pill tabular-nums">${uiSvg('calendar')} ${escapeHtmlInline(cleanDate)}</span>
${nightsMatch ? `<span class="stay-nights-pill tabular-nums">${escapeHtmlInline(nightsMatch[1])}</span>` : ''}
</div>
<div class="stay-name">${formatNoOrphanTextHtml(nm.main)}</div>
${nm.sub ? `<div class="stay-subname">${escapeHtmlInline(nm.sub)}</div>` : ''}
${h.note ? renderStructuredHotelNoteHtml(h.note) : ''}
<div class="stay-actions-row">
<a href="${sanitizeSafeUrl(navUrl)}" target="_blank" rel="noopener" class="stay-action-chip primary">${uiSvg('nav')}<span>導航</span></a>
<button type="button" class="stay-action-chip" onclick="openHotelTaxiCard(${idx})">${uiSvg('idCard')}<span>司機字卡</span></button>
<button type="button" class="stay-action-chip" onclick="copyTextNative('${escapeJsQuote(h.name || '')}', '飯店名稱')">${uiSvg('copy')}<span>複製</span></button>
</div>
</div>`;
}).join('') : '<div class="callout-box">尚無住宿資訊</div>';
document.getElementById('flights').innerHTML = `
<div class="panel-head" style="padding: 0 2px;">
<span class="panel-title">✈️ 登機證 (${flights.length} 航段)</span>
${flights.length ? `<div style="display:flex; gap:5px; align-items:center;"><button type="button" class="adsb-sync-btn" onclick="openLiveApiSettings()">🔑 真實時刻 API</button><button type="button" class="adsb-sync-btn" onclick="enrichAllFlightsWithAdsbdb(true)">↻ 同步</button></div>` : ''}
</div>
${ticketsHtml}
${data && data.flight_note ? (() => { const fnP = parseLeadingEmoji(data.flight_note); return `<div class="budget-insight-card"><span class="budget-insight-icon">${fnP.icon || '💡'}</span><div class="budget-insight-text">${buildStructuredNoteBodyHtml(fnP.rest)}</div></div>`; })() : ''}
<div class="section-kicker" style="margin-top: 14px;">
<span class="section-kicker-title">🏨 住宿房卡憑證</span>
<span class="section-kicker-meta">${hotels.length} 間住宿</span>
</div>
${hotelsHtml}`;
}
let themeAreaFilter = '全部地區';
let exploreFavs = [];
try {
exploreFavs = JSON.parse(localStorage.getItem('tripExploreFavs_v1') || '[]') || [];
} catch (e) { exploreFavs = []; }
function isFavItem(key) {
return exploreFavs.includes(key);
}
function toggleFavItem(key, scope) {
let nowFav = false;
if (exploreFavs.includes(key)) {
exploreFavs = exploreFavs.filter(k => k !== key);
} else {
exploreFavs.push(key);
nowFav = true;
}
saveScopedFavs();
if (window.TCCompanion && typeof key === 'string' && key.includes('::')) {
const spotName = key.split('::').slice(1).join('::');
window.TCCompanion.recordMyPocketReaction(spotName, nowFav, '', scope === 'theme' ? '景點' : '美食');
}
if (scope === 'theme') renderTheme(globalData.theme_guide || []);
if (scope === 'poi') initPOI(globalData.poi_database || []);
}
function renderTheme(guide) {
const areaBox = document.getElementById('theme-area-filters');
const listBox = document.getElementById('theme-list');
if (!listBox) return;
if (!guide || !guide.length) {
if (areaBox) areaBox.innerHTML = '';
listBox.innerHTML = '<div class="panel-card">尚無主題絕景資料。</div>';
return;
}
const radarThemeCount = getRadarDiscoveryPool('theme').length;
const areas = ['全部地區', '★ 已收藏', ...new Set(guide.map(g => g.area).filter(Boolean))];
if (areaBox) {
const radarBtn = `<button type="button" class="filter-chip radar-chip ${themeAreaFilter === '__RADAR__' ? 'active' : ''}" onclick="setThemeAreaFilter('__RADAR__')">📡 雷達挖寶${radarThemeCount ? ` (${radarThemeCount})` : ''}</button>`;
areaBox.innerHTML = `<button type="button" class="filter-chip gps-chip" onclick="activateExploreGpsScope()">📍 目前位置</button>${radarBtn}` + areas.map(a => `
<button type="button" class="filter-chip ${a === themeAreaFilter ? 'active' : ''}" onclick="setThemeAreaFilter('${escapeJsQuote(a)}')">${a}</button>
`).join('');
}
renderThemeList();
}
function setThemeAreaFilter(val) {
themeAreaFilter = val;
renderTheme((globalData && globalData.theme_guide) || []);
}
function buildThemeItemHtml(g, globalIdx) {
const favKey = `theme::${g.name || ''}`;
const favActive = isFavItem(favKey);
const badge = classifyEntityBadge(g.name || '', `${g.tag || ''} ${g.best || ''}`);
const subBits = [g.tag || '', g.hours || g.time || '', g.fee || ''].filter(Boolean).join(' · ');
return `
<div class="app-poi-row" onclick="openThemeCardSheet(${globalIdx}, event)">
<div class="app-poi-ico ${badge.cls}">${uiSvg(getSemanticSvgName(g.name || '', `${g.tag || ''} ${g.best || ''}`))}</div>
<div class="app-poi-main">
<div class="app-poi-title">${formatNoOrphanTextHtml(g.name || '')}${(() => {
const m = window.TCCompanion ? window.TCCompanion.getCompanionMatchInfo('', g.name) : null;
if (m && m.isConsensus) return ' <span class="match-mini-pill is-consensus">🔥 共識</span>';
if (m && m.companionWants) return ' <span class="match-mini-pill">👀 旅伴推</span>';
return '';
})()}</div>
${subBits ? `<div class="app-poi-sub tabular-nums">${formatNoOrphanTextHtml(subBits)}</div>` : ''}
${g.best ? `<div class="app-poi-hl">★ ${escapeHtmlInline(g.best)}</div>` : ''}
</div>
<div class="app-poi-right">
<button type="button" class="fav-btn ${favActive ? 'active' : ''}" title="收藏想去" onclick="toggleFavItem('${escapeJsQuote(favKey)}', 'theme')">${favActive ? '★' : '☆'}</button>
<span class="ios-list-chevron">›</span>
</div>
</div>`;
}
function getExploreSearchKeyword() {
const uni = document.getElementById('explore-search-input');
if (uni) return String(uni.value || '').trim();
const legacyT = document.getElementById('theme-search-input');
const legacyP = document.getElementById('poi-search-input');
return String((legacyT && legacyT.value) || (legacyP && legacyP.value) || '').trim();
}
function updateExploreTabBadges(rawKw) {
const kw = String(rawKw || '').trim().toLowerCase();
const segTheme = document.getElementById('seg-theme');
const segPoi = document.getElementById('seg-poi');
const segAi = document.getElementById('seg-explore-ai');
if (segAi) segAi.innerHTML = `${uiSvg('sparkle')}${typeof tcT === 'function' ? tcT('segAi') : '隨行 AI'}`;
if (!segTheme || !segPoi) return;
if (!kw) {
segTheme.innerHTML = `${uiSvg('camera')}${typeof tcT === 'function' ? tcT('segTheme') : '絕景'}`;
segPoi.innerHTML = `${uiSvg('coffee')}${typeof tcT === 'function' ? tcT('segPoi') : '美食'}`;
return;
}
const tCount = ((globalData && globalData.theme_guide) || []).filter(g => {
const hay = `${g.name || ''} ${g.area || ''} ${g.tag || ''} ${g.best || ''} ${g.desc || ''} ${g.photo_tip || ''} ${g.goshuin || ''} ${g.tips || ''} ${(g.highlights || []).join(' ')}`.toLowerCase();
return hay.includes(kw);
}).length;
const pCount = ((globalData && globalData.poi_database) || []).filter(item => {
const hay = `${item.name || ''} ${item.signature || ''} ${item.desc || ''} ${item.tips || ''} ${item.area || ''} ${item.tag || ''} ${item.access || ''} ${(item.highlights || []).join(' ')}`.toLowerCase();
return hay.includes(kw);
}).length;
segTheme.innerHTML = `${uiSvg('camera')}${typeof tcT === 'function' ? tcT('segTheme') : '絕景'} (${tCount})`;
segPoi.innerHTML = `${uiSvg('coffee')}${typeof tcT === 'function' ? tcT('segPoi') : '美食'} (${pCount})`;
}
function buildExploreEmptyAiBridgeHtml(rawKw, currentScope) {
const safeKw = escapeHtmlInline(rawKw);
const kwLower = rawKw.toLowerCase();
const otherCount = currentScope === 'theme'
? ((globalData && globalData.poi_database) || []).filter(item => `${item.name || ''} ${item.signature || ''} ${item.desc || ''} ${item.tips || ''} ${item.area || ''} ${item.tag || ''} ${item.access || ''} ${(item.highlights || []).join(' ')}`.toLowerCase().includes(kwLower)).length
: ((globalData && globalData.theme_guide) || []).filter(g => `${g.name || ''} ${g.area || ''} ${g.tag || ''} ${g.best || ''} ${g.desc || ''} ${g.photo_tip || ''} ${g.goshuin || ''} ${g.tips || ''} ${(g.highlights || []).join(' ')}`.toLowerCase().includes(kwLower)).length;
const otherJumpBtn = otherCount > 0
? `<button type="button" class="sheet-tool-btn" style="width:100%; justify-content:center; border-radius:11px; padding:9px;" onclick="switchSubPane('explore', '${currentScope === 'theme' ? 'poi' : 'theme'}')">${currentScope === 'theme' ? `☕「美食與咖啡」口袋找到 ${otherCount} 筆，點此切換 ›` : `✨「主題絕景」口袋找到 ${otherCount} 筆，點此切換 ›`}</button>`
: '';
const guard = evaluateExploreGuardrail(rawKw);
if (guard.action === 'empty') {
showNativeToast('請輸入有效的地點或提問內容');
return;
}
if (guard.action === 'block') {
return renderGuardrailNoticeCardHtml(guard, true);
}
const isAdvice = guard.intentHint === 'travel_advice';
const tripHint = getExploreDefaultCityHint();
const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rawKw} ${tripHint}`.trim())}`;
return `
<div class="explore-bridge-card">
<div class="ai-launch-title">${isAdvice ? `💬 想了解「${safeKw}」嗎？` : `🔍 口袋清單中沒有「${safeKw}」`}</div>
<div class="ai-launch-sub">${isAdvice
? '這屬於本趟旅途的實務與天候穿搭問答——交給 AI 依據你的每日行程與氣象精簡回答（不會硬推店家）：'
: '這可能是你想臨時尋找的新去處或情境需求——直接交給 AI 推薦引擎，結合本趟行程地區即時幫你找真實可去的解方：'}</div>
${otherJumpBtn}
<div class="ai-launch-actions">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="triggerExploreAiSearch(false)">${isAdvice ? '💬 問 AI 旅途建議' : '✨ 讓 AI 即時推薦'}</button>
${isAdvice ? '' : `<a href="${mapsUrl}" target="_blank" rel="noopener" class="sheet-tool-btn" style="border-radius:11px; padding:10px 12px;">🗺️ Maps</a>`}
</div>
</div>`;
}
function buildExploreExtensionStripHtml(rawKw) {
if (!rawKw) return '';
const shortKw = rawKw.length > 14 ? rawKw.slice(0, 14) + '…' : rawKw;
return `
<div class="explore-bridge-strip">
<div class="explore-bridge-strip-text">✨ 想找口袋清單以外的新選擇或即時建議？</div>
<button type="button" class="explore-ai-trigger" onclick="triggerExploreAiSearch(false)">問 AI「${escapeHtmlInline(shortKw)}」</button>
</div>`;
}
function renderThemeList() {
const listBox = document.getElementById('theme-list');
if (!listBox) return;
const allGuide = (globalData && globalData.theme_guide) || [];
const rawKw = getExploreSearchKeyword();
const kw = rawKw.toLowerCase();
updateExploreTabBadges(rawKw);
if (themeAreaFilter === '__RADAR__') {
listBox.innerHTML = renderRadarDiscoveryPoolHtml('theme', rawKw);
return;
}
const indexed = allGuide.map((g, idx) => ({ g, idx })).filter(({ g }) => {
const matchArea = themeAreaFilter === '全部地區'
|| (themeAreaFilter === '★ 已收藏' ? isFavItem(`theme::${g.name || ''}`) : g.area === themeAreaFilter);
const hay = `${g.name || ''} ${g.area || ''} ${g.tag || ''} ${g.best || ''} ${g.desc || ''} ${g.photo_tip || ''} ${g.goshuin || ''} ${g.tips || ''} ${(g.highlights || []).join(' ')}`.toLowerCase();
const matchKw = !kw || hay.includes(kw);
return matchArea && matchKw;
});
if (!indexed.length) {
if (rawKw) {
listBox.innerHTML = buildExploreEmptyAiBridgeHtml(rawKw, 'theme');
return;
}
listBox.innerHTML = `<div class="panel-card">${themeAreaFilter === '★ 已收藏' ? '尚未收藏任何主題絕景，點卡片右上角 ☆ 即可加入。' : '無符合條件的主題絕景。'}</div>`;
return;
}
const hasAreas = indexed.some(({ g }) => Boolean(g.area));
let html = '';
if (!hasAreas) {
html = `
<div class="guide-group">
<div class="guide-group-head">
<span>${uiSvg('camera')}主題絕景指南</span>
<span class="tabular-nums">${indexed.length} 處</span>
</div>
${indexed.map(({ g, idx }) => buildThemeItemHtml(g, idx)).join('')}
</div>`;
} else {
const groups = [];
const groupMap = {};
indexed.forEach(entry => {
const areaKey = entry.g.area || '精選絕景';
if (!groupMap[areaKey]) {
groupMap[areaKey] = { area: areaKey, entries: [] };
groups.push(groupMap[areaKey]);
}
groupMap[areaKey].entries.push(entry);
});
html = groups.map(grp => `
<div class="guide-group">
<div class="guide-group-head">
<span>${uiSvg('pin')}${grp.area}</span>
<span class="tabular-nums">${grp.entries.length} 處</span>
</div>
${grp.entries.map(({ g, idx }) => buildThemeItemHtml(g, idx)).join('')}
</div>
`).join('');
}
listBox.innerHTML = html + buildExploreExtensionStripHtml(rawKw);
}
function classifyPoiTag(tagStr) {
const t = (tagStr || '').toLowerCase();
if (t.includes('咖') || t.includes('coffee') || t.includes('roast') || t.includes('茶筒')) return '精品咖啡';
if (t.includes('酒') || t.includes('bar') || t.includes('精釀') || t.includes('小酌')) return '酒吧小酌';
if (t.includes('甜') || t.includes('年輪') || t.includes('菓子') || t.includes('伴手') || t.includes('冰')) return '甜點伴手';
if (t.includes('神') || t.includes('寺') || t.includes('景') || t.includes('古社') || t.includes('館')) return '神社景點';
if (t.includes('餐') || t.includes('食') || t.includes('牛') || t.includes('鰻') || t.includes('拉麵') || t.includes('燒肉') || t.includes('蕎麥')) return '在地美食';
return '其他';
}
function initPOI(list) {
if (!list || !list.length) {
document.getElementById('poi-list').innerHTML = '<div class="panel-card">尚無探索地點資料。</div>';
return;
}
const radarPoiCount = getRadarDiscoveryPool('poi').length;
const cats = [
{ id: '全部', label: '全部' },
{ id: '★ 已收藏', label: '★ 已收藏' },
{ id: '__RADAR__', label: `📡 雷達挖寶${radarPoiCount ? ` (${radarPoiCount})` : ''}`, isRadar: true },
{ id: '精品咖啡', label: '☕ 精品咖啡' },
{ id: '在地美食', label: '🍽️ 在地美食' },
{ id: '酒吧小酌', label: '🍺 酒吧小酌' },
{ id: '神社景點', label: '⛩️ 神社景點' },
{ id: '甜點伴手', label: '🥐 甜點伴手' },
{ id: '其他', label: '✨ 其他' }
];
const areas = ['全部地區', ...new Set(list.map(i => i.area).filter(Boolean))];
document.getElementById('poi-cat-filters').innerHTML = cats.map(c => `
<button type="button" class="filter-chip ${c.isRadar ? 'radar-chip' : ''} ${c.id === poiCategoryFilter ? 'active' : ''}" onclick="setPoiFilter('cat', '${c.id}')">${c.label}</button>
`).join('');
document.getElementById('poi-area-filters').innerHTML = `<button type="button" class="filter-chip gps-chip" onclick="activateExploreGpsScope()">📍 目前位置</button>` + areas.map(a => `
<button type="button" class="filter-chip ${a === poiAreaFilter ? 'active' : ''}" onclick="setPoiFilter('area', '${escapeJsQuote(a)}')">${a}</button>
`).join('');
renderPOIList();
}
function setPoiFilter(type, val) {
if (type === 'cat') poiCategoryFilter = val;
if (type === 'area') poiAreaFilter = val;
initPOI(globalData.poi_database || []);
}
function buildPoiItemHtml(f) {
const favKey = `poi::${f.name || ''}`;
const favActive = isFavItem(favKey);
const badge = classifyEntityBadge(f.name || '', `${f.tag || ''} ${f.signature || ''}`);
const subBits = [f.tag || '', f.price || '', f.hours || '', f.closed ? `休:${f.closed}` : ''].filter(Boolean).join(' · ');
return `
<div class="app-poi-row" onclick="openPoiCardSheet('${escapeJsQuote(f.name || '')}', event)">
<div class="app-poi-ico ${badge.cls}">${uiSvg(getSemanticSvgName(f.name || '', `${f.tag || ''} ${f.signature || ''}`))}</div>
<div class="app-poi-main">
<div class="app-poi-title">${formatNoOrphanTextHtml(f.name || '')}${(() => {
const m = window.TCCompanion ? window.TCCompanion.getCompanionMatchInfo('', f.name) : null;
if (m && m.isConsensus) return ' <span class="match-mini-pill is-consensus">🔥 共識</span>';
if (m && m.companionWants) return ' <span class="match-mini-pill">👀 旅伴推</span>';
return '';
})()}</div>
${subBits ? `<div class="app-poi-sub tabular-nums">${formatNoOrphanTextHtml(subBits)}</div>` : ''}
${f.signature ? `<div class="app-poi-hl">★ ${escapeHtmlInline(f.signature)}</div>` : ''}
</div>
<div class="app-poi-right">
<button type="button" class="fav-btn ${favActive ? 'active' : ''}" title="收藏想去" onclick="toggleFavItem('${escapeJsQuote(favKey)}', 'poi')">${favActive ? '★' : '☆'}</button>
<span class="ios-list-chevron">›</span>
</div>
</div>`;
}
function renderPOIList() {
const rawKw = getExploreSearchKeyword();
const keyword = rawKw.toLowerCase();
updateExploreTabBadges(rawKw);
const filtered = ((globalData && globalData.poi_database) || []).filter(item => {
const matchArea = poiAreaFilter === '全部地區' || item.area === poiAreaFilter;
const matchCat = poiCategoryFilter === '全部'
|| (poiCategoryFilter === '★ 已收藏' ? isFavItem(`poi::${item.name || ''}`) : classifyPoiTag(item.tag) === poiCategoryFilter);
const hay = `${item.name || ''} ${item.signature || ''} ${item.desc || ''} ${item.tips || ''} ${item.area || ''} ${item.tag || ''} ${item.access || ''} ${(item.highlights || []).join(' ')}`.toLowerCase();
const matchKw = !keyword || hay.includes(keyword);
return matchArea && matchCat && matchKw;
});
const container = document.getElementById('poi-list');
if (!container) return;
if (poiCategoryFilter === '__RADAR__') {
container.innerHTML = renderRadarDiscoveryPoolHtml('poi', rawKw);
return;
}
if (!filtered.length) {
if (rawKw) {
container.innerHTML = buildExploreEmptyAiBridgeHtml(rawKw, 'poi');
return;
}
container.innerHTML = `<div class="panel-card">${poiCategoryFilter === '★ 已收藏' ? '尚未收藏任何地點，點卡片右上角 ☆ 即可加入口袋名單。' : '無符合條件的地點。'}</div>`;
return;
}
const groups = [];
const groupMap = {};
filtered.forEach(item => {
const areaKey = item.area || '精選地點';
if (!groupMap[areaKey]) {
groupMap[areaKey] = { area: areaKey, items: [] };
groups.push(groupMap[areaKey]);
}
groupMap[areaKey].items.push(item);
});
container.innerHTML = groups.map(g => `
<div class="guide-group">
<div class="guide-group-head">
<span>📍 ${g.area}</span>
<span class="tabular-nums">${g.items.length} 間</span>
</div>
${g.items.map(buildPoiItemHtml).join('')}
</div>
`).join('') + buildExploreExtensionStripHtml(rawKw);
}
const BUDGET_PALETTE = ['#f59e0b', '#38bdf8', '#34d399', '#a78bfa', '#fb7185'];
function guessBudgetIcon(text) {
const s = String(text || '');
if (/宿|飯|旅|酒店|hotel|inn|野乃|hyatt|hilton|marriott|intercontinental/i.test(s)) return '🏨';
if (/鐵|車票|周遊|jr|haruka|新幹線|地鐵|交通|巴士|pass/i.test(s)) return '🚄';
if (/單車|自行車|越野車|腳踏車|bike|cycle/i.test(s)) return '🚲';
if (/機|航|flight|貴賓室|lounge/i.test(s)) return '✈️';
if (/咖|餐|食|牛|拉麵|酒|茶|coffee|cafe|food/i.test(s)) return '☕';
if (/門票|票|寺|城|館|神社|ticket/i.test(s)) return '🎟️';
if (/sim|esim|網|保險|wifi/i.test(s)) return '📶';
return '🧾';
}
function parseLeadingEmoji(str) {
const s = String(str || '').trim();
const m = s.match(/^([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}][\uFE0F\u200D\u{1F300}-\u{1FAFF}]*)\s*(.*)$/u);
if (m) return { icon: m[1], rest: m[2].trim() };
return { icon: '', rest: s };
}
function splitParentheticalNotes(str) {
const notes = [];
const cleaned = String(str || '').replace(/\s*[（(]([^（）()]+)[）)]/g, (_, inner) => {
if (inner.trim()) notes.push(inner.trim());
return '';
}).replace(/\s{2,}/g, ' ').trim();
return { main: cleaned || String(str || '').trim(), notes };
}
function detectCurrencyFromSymbol(str) {
const s = String(str || '');
if (/NT\$|TWD/i.test(s)) return { sym: 'NT$', code: 'twd' };
if (/¥|￥|JPY/i.test(s)) return { sym: '¥', code: 'jpy' };
if (/€|EUR/i.test(s)) return { sym: '€', code: 'eur' };
if (/£|GBP/i.test(s)) return { sym: '£', code: 'gbp' };
if (/฿|THB/i.test(s)) return { sym: '฿', code: 'thb' };
if (/SGD|S\$/i.test(s)) return { sym: 'S$', code: 'sgd' };
if (/MYR|RM\s*\d/i.test(s)) return { sym: 'RM', code: 'myr' };
if (/USD|\$/i.test(s)) return { sym: '$', code: 'usd' };
return { sym: '', code: '' };
}
function parseMoneyRange(str) {
const { main } = splitParentheticalNotes(str);
const curInfo = detectCurrencyFromSymbol(main);
const nums = (main.match(/\d[\d,]*(?:\.\d+)?/g) || []).map(n => parseFloat(n.replace(/,/g, ''))).filter(n => !isNaN(n));
if (!nums.length) return null;
const isRange = /[-–—~～至]/.test(main) && nums.length >= 2;
return {
min: nums[0],
max: isRange ? nums[1] : nums[0],
sym: curInfo.sym,
code: curInfo.code
};
}
function getRateToTwd(code) {
if (!code) return 0;
if (code === 'twd') return 1;
const sel = document.getElementById('currency-selector');
if (sel && sel.value === code && currentRate > 0) return currentRate;
return offlineRates[code] || 0;
}
function formatRangeTwd(rangeObj) {
if (!rangeObj || !rangeObj.code || rangeObj.code === 'twd') return '';
const rate = getRateToTwd(rangeObj.code);
if (!rate) return '';
const minTwd = Math.round(rangeObj.min * rate);
const maxTwd = Math.round(rangeObj.max * rate);
if (minTwd === maxTwd) return `≈ NT$ ${minTwd.toLocaleString()}`;
return `≈ NT$ ${minTwd.toLocaleString()}–${maxTwd.toLocaleString()}`;
}
function parseBudgetRow(item) {
const { icon: rawIcon, rest: labelNoIcon } = parseLeadingEmoji(item.label || '');
const labelParts = splitParentheticalNotes(labelNoIcon);
const valParts = splitParentheticalNotes(item.value || '');
let rawAmount = valParts.main;
let isApprox = false;
if (/^約\s*/.test(rawAmount)) {
isApprox = true;
rawAmount = rawAmount.replace(/^約\s*/, '').trim();
}
const curInfo = detectCurrencyFromSymbol(rawAmount);
let compactAmount = rawAmount;
if (curInfo.sym) {
const escSym = curInfo.sym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
compactAmount = rawAmount.replace(
new RegExp(`(${escSym}\\s*[\\d,]+(?:\\.\\d+)?)\\s*[-–—~～]\\s*${escSym}?\\s*([\\d,]+(?:\\.\\d+)?)`),
'$1–$2'
).replace(/\s+–\s+/g, '–');
}
const statusTags = [];
const breakdowns = [];
valParts.notes.forEach(n => {
if (/已確認|已付|已預訂|已結清|免費|包含|confirmed|paid|free/i.test(n) && n.length <= 10) {
statusTags.push(n);
} else {
breakdowns.push(n);
}
});
return {
icon: rawIcon || guessBudgetIcon(labelNoIcon),
title: labelParts.main,
details: labelParts.notes,
amount: compactAmount,
isApprox,
statusTags,
breakdowns
};
}
function renderBudget(data) {
const container = document.getElementById('budget-render');
if (!container) return;
const regions = (data && data.regions) || [];
if (!regions.length) {
container.innerHTML = '';
return;
}
const regionStats = regions.map((r, idx) => {
let range = r.total ? parseMoneyRange(r.total) : null;
if (!range && Array.isArray(r.items)) {
const parsedItems = r.items.map(i => parseMoneyRange(i.value)).filter(Boolean);
const codes = [...new Set(parsedItems.map(p => p.code).filter(Boolean))];
if (parsedItems.length && codes.length <= 1) {
range = {
min: parsedItems.reduce((s, p) => s + p.min, 0),
max: parsedItems.reduce((s, p) => s + p.max, 0),
sym: parsedItems[0].sym,
code: parsedItems[0].code
};
}
}
return {
name: r.name || `分類 ${idx + 1}`,
color: BUDGET_PALETTE[idx % BUDGET_PALETTE.length],
range,
mid: range ? (range.min + range.max) / 2 : 0
};
});
const validRanges = regionStats.filter(s => s.range && s.range.code);
const uniqueCodes = [...new Set(validRanges.map(s => s.range.code))];
let summaryHtml = '';
if (validRanges.length === regions.length && uniqueCodes.length === 1) {
const sym = validRanges[0].range.sym;
const code = uniqueCodes[0];
const grandMin = validRanges.reduce((a, s) => a + s.range.min, 0);
const grandMax = validRanges.reduce((a, s) => a + s.range.max, 0);
const totalMid = validRanges.reduce((a, s) => a + s.mid, 0);
const grandStr = grandMin === grandMax
? `${sym}${Math.round(grandMin).toLocaleString()}`
: `${sym}${Math.round(grandMin).toLocaleString()}–${Math.round(grandMax).toLocaleString()}`;
const grandTwd = formatRangeTwd({ min: grandMin, max: grandMax, code });
const barSegs = regionStats.map(s => {
const pct = totalMid > 0 ? Math.max(6, Math.round((s.mid / totalMid) * 100)) : Math.round(100 / regionStats.length);
return `<div class="budget-bar-seg" style="width:${pct}%; background:${s.color};"></div>`;
}).join('');
const legendItems = regionStats.map(s => {
const pct = totalMid > 0 ? Math.round((s.mid / totalMid) * 100) : 0;
const shortName = s.name.length > 12 ? s.name.slice(0, 12) + '…' : s.name;
return `<span class="budget-legend-item"><span class="budget-dot" style="background:${s.color};"></span><span>${shortName}</span><span class="mono" style="color:var(--text-primary);">${pct}%</span></span>`;
}).join('');
summaryHtml = `
<div class="budget-hero-card">
<div class="budget-hero-kicker">ESTIMATED TRIP BUDGET · 總預算概覽</div>
<div class="budget-hero-total tabular-nums">${grandStr}</div>
${grandTwd ? `<div class="budget-hero-twd tabular-nums">${grandTwd}</div>` : ''}
<div class="budget-bar-track">${barSegs}</div>
<div class="budget-legend">${legendItems}</div>
</div>`;
}
const ledgerCardsHtml = regions.map((r, idx) => {
const color = BUDGET_PALETTE[idx % BUDGET_PALETTE.length];
const items = r.items || [];
const rowsHtml = items.map(rawItem => {
const p = parseBudgetRow(rawItem);
const subMetaParts = [
...p.details.map(d => `<span class="ledger-detail">${d}</span>`),
...p.breakdowns.map(b => `<span class="ledger-breakdown">${b}</span>`),
...p.statusTags.map(st => `<span class="ledger-status-chip">✓ ${st}</span>`)
].join('');
return `
<div class="ledger-row">
<div class="ledger-icon">${p.icon}</div>
<div class="ledger-main">
<div class="ledger-top-line">
<div class="ledger-item-name">${p.title}</div>
<div class="ledger-price-col">
<span class="ledger-amount tabular-nums">${p.isApprox ? '<span class="ledger-approx-tag">約</span>' : ''}${p.amount}</span>
</div>
</div>
${subMetaParts ? `<div class="ledger-sub-meta">${subMetaParts}</div>` : ''}
</div>
</div>`;
}).join('');
const totalParts = r.total ? parseBudgetRow({ label: '', value: r.total }) : null;
const totalRange = regionStats[idx].range;
const totalTwd = formatRangeTwd(totalRange);
return `
<div class="ledger-card">
<div class="ledger-head">
<div class="ledger-head-left">
<span class="budget-dot" style="background:${color}; width:9px; height:9px;"></span>
<span class="ledger-cat-title">${r.name || '預算明細'}</span>
</div>
<span class="ledger-count tabular-nums">${items.length} 項</span>
</div>
${rowsHtml}
${totalParts ? `
<div class="ledger-footer">
<span class="ledger-footer-label">預估小計</span>
<div class="ledger-footer-val-wrap">
<span class="ledger-footer-val tabular-nums">${totalParts.isApprox ? '<span class="ledger-approx-tag" style="color:var(--accent); opacity:0.8;">約</span>' : ''}${totalParts.amount}</span>
${totalTwd ? `<span class="ledger-footer-twd tabular-nums">${totalTwd}</span>` : ''}
</div>
</div>` : ''}
</div>`;
}).join('');
const noteText = data.note ? parseLeadingEmoji(data.note) : null;
const noteHtml = noteText ? `
<div class="budget-insight-card">
<span class="budget-insight-icon">${noteText.icon || '💡'}</span>
<div class="budget-insight-text">${noteText.rest}</div>
</div>` : '';
container.innerHTML = `
<div class="section-kicker">
<span class="section-kicker-title">💳 旅途預算帳本</span>
<span class="section-kicker-meta">${regions.length} 大類</span>
</div>
${summaryHtml}
${ledgerCardsHtml}
${noteHtml}`;
}
let logisticsAllExpanded = false;
function getLogisticsNoteVisual(title, desc) {
const s = `${title || ''} ${desc || ''}`.toLowerCase();
if (/休館|閉館|避雷|死線|截止|注意|公休|警告/.test(s)) return { svg: 'alert', tone: 'tone-danger' };
if (/光影|聖誕|彩蛋|燈|煙火|花火|點燈|攝影/.test(s)) return { svg: 'sparkle', tone: 'tone-violet' };
if (/延退|退房|入住|酒廊|白金|飯店|酒店|溫泉/.test(s)) return { svg: 'clock', tone: 'tone-emerald' };
if (/氣溫|穿搭|天氣|防風|保暖|雨|雪|穿衣/.test(s)) return { svg: 'thermometer', tone: 'tone-sky' };
if (/鐵|車|機場|轉乘|交通|suica|pass|巴士|新幹線/.test(s)) return { svg: 'train', tone: 'tone-sky' };
if (/行李|寄箱|保險|網路|esim|退稅|刷卡/.test(s)) return { svg: 'shield', tone: '' };
return { svg: 'calendar', tone: '' };
}
function enhanceNoteInlineTokens(text) {
const str = String(text || '').trim();
let prefixHtml = '';
let bodyStr = str;
const km = str.match(/^([\u4e00-\u9fffA-Za-z][^\d：:（）()\/]{1,10}[：:])(?![\d\/])\s*(.+)$/);
if (km && !/^https?:/i.test(km[1])) {
prefixHtml = `<strong class="note-key-prefix">${escapeHtmlInline(km[1])}</strong>`;
bodyStr = km[2];
}
let html = escapeHtmlInline(bodyStr);
html = html.replace(/([『「][^』」]{2,32}[』」])/g, '<strong class="note-spot-bold">$1</strong>');
html = html.replace(/(^|[^\d\/:])(\d{1,2}\/\d{1,2}(?:\s*[-–—~～]\s*\d{1,2}(?:\/\d{1,2})?)?|\d{1,2}:\d{2}(?:\s*[-–—~～／\/]\s*\d{1,2}:\d{2})?)(?!\d)/g, '$1<span class="note-time-tag tabular-nums">$2</span>');
html = html.replace(/\b((?:Late\s+|Early\s+)?Check-(?:in|out)|Wi-Fi|Happy\s+Hour)\b/gi, '<span class="no-orphan">$1</span>');
html = html.replace(/\s*(?:➔|→|->)\s*/g, ' <span class="note-arrow-sep">➔</span> ');
return prefixHtml + html;
}
function parseNoteSegments(rawText) {
const raw = String(rawText || '').trim();
if (!raw) return { lead: '', items: [], numbered: false };
if (/[①②③④⑤⑥⑦⑧⑨]/.test(raw)) {
const firstIdx = raw.search(/[①②③④⑤⑥⑦⑧⑨]/);
const lead = raw.slice(0, firstIdx).replace(/[：:\s]+$/, '').trim();
const rest = raw.slice(firstIdx);
const parts = rest.split(/[①②③④⑤⑥⑦⑧⑨]/).map(s => s.replace(/^[；;、\s]+|[；;。\s]+$/g, '').trim()).filter(Boolean);
if (parts.length) return { lead, items: parts, numbered: true };
}
const byDelim = raw.split(/[\n；;｜|]+/).map(s => s.replace(/^[•·\-–]\s*/, '').replace(/[；;]+$/g, '').trim()).filter(Boolean);
if (byDelim.length >= 2) {
return { lead: '', items: byDelim, numbered: false };
}
if (raw.length > 42 && raw.includes('。')) {
const sents = [];
let buf = '';
let depth = 0;
for (let i = 0; i < raw.length; i++) {
const ch = raw[i];
if (ch === '（' || ch === '(') depth++;
else if (ch === '）' || ch === ')') depth = Math.max(0, depth - 1);
buf += ch;
if (ch === '。' && depth === 0) {
if (buf.trim()) sents.push(buf.trim());
buf = '';
}
}
if (buf.trim()) sents.push(buf.trim());
if (sents.length >= 2) return { lead: '', items: sents, numbered: false };
}
return { lead: '', items: [raw], numbered: false };
}
function buildStructuredNoteBodyHtml(rawText) {
const parsed = parseNoteSegments(rawText);
if (!parsed.items.length) return '';
const leadHtml = parsed.lead ? `<div class="note-lead-cap">${escapeHtmlInline(parsed.lead)}</div>` : '';
const rowsHtml = parsed.items.map((pt, idx) => `
<div class="note-bullet-row">
${parsed.numbered
? `<span class="note-num-badge">${idx + 1}</span>`
: `<span class="note-dot-mark" aria-hidden="true"></span>`}
<span class="note-row-text">${enhanceNoteInlineTokens(pt)}</span>
</div>`).join('');
return `${leadHtml}<div class="note-items-list">${rowsHtml}</div>`;
}
function toggleAllLogisticsNotes() {
hapticTick(6);
logisticsAllExpanded = !logisticsAllExpanded;
document.querySelectorAll('#logistics .note-acc-card').forEach(el => {
el.open = logisticsAllExpanded;
});
const btn = document.getElementById('logistics-toggle-all-btn');
if (btn) btn.innerText = logisticsAllExpanded ? '全部收合' : '全部展開';
}
function renderLogistics(data) {
const items = (data && data.items) || [];
const alerts = (data && data.alerts) || [];
const totalCards = items.length + alerts.length;
const aiInfo = getActiveAiInfo();
const dualBound = Boolean(aiInfo.cfg.apiKey && aiInfo.cfg.openaiKey);
const hasPlaces = Boolean(aiInfo.cfg.placesApiKey);
const aiSubText = aiInfo.hasKey
? `${aiInfo.fullLabel} · ${shortModelDisplayName(aiInfo.activeModel) || '已啟用'}${hasPlaces ? ' ＋ Google Places' : (dualBound ? '（雙引擎）' : '')}`
: (hasPlaces ? '已綁 Google Places · 請再綁定 Gemini / ChatGPT Key' : '綁定 Gemini / ChatGPT ＋ 個人 Google Places Key');
const aiTileHtml = `
<button type="button" class="ai-setting-tile" onclick="openGeminiSettingsSheet()">
<div class="ai-st-left">
<div class="ai-st-ico ${aiInfo.hasKey ? 'is-active' : ''}">${uiSvg('sparkle')}</div>
<div style="min-width:0; flex:1;">
<div class="ai-st-title">AI 隨行顧問設定</div>
<div class="ai-st-sub">${escapeHtmlInline(aiSubText)}</div>
</div>
</div>
<span class="ai-st-badge ${aiInfo.hasKey ? '' : 'off'}">${aiInfo.hasKey ? '已連線 ›' : '設定 ›'}</span>
</button>`;
const allEntries = [
...items.map(it => ({ title: it.title || '', desc: it.desc || '', isAlert: false })),
...alerts.map(a => ({ title: a.title || '', desc: a.desc || '', isAlert: true }))
];
const cardsHtml = allEntries.length ? `
<div class="notes-stack">
${allEntries.map((entry, idx) => {
const vis = entry.isAlert ? { svg: 'alert', tone: 'tone-danger' } : getLogisticsNoteVisual(entry.title, entry.desc);
const parsed = parseNoteSegments(entry.desc);
const countLabel = parsed.items.length > 1 ? `${parsed.items.length} 點` : '';
const teaser = String(entry.desc || '').replace(/\s+/g, ' ').trim();
const defaultOpen = logisticsAllExpanded || idx === 0;
return `
<details class="note-acc-card" ${defaultOpen ? 'open' : ''}>
<summary>
<div class="note-acc-ico ${vis.tone}">${uiSvg(vis.svg)}</div>
<div class="note-acc-head">
<div class="note-acc-title">${formatNoOrphanTextHtml(entry.title)}</div>
${teaser ? `<div class="note-acc-teaser">${escapeHtmlInline(teaser)}</div>` : ''}
</div>
<div class="note-acc-meta">
${countLabel ? `<span class="note-count-pill tabular-nums">${countLabel}</span>` : ''}
<span class="note-acc-chev">${uiSvg('chevronDown')}</span>
</div>
</summary>
<div class="note-acc-body">
${buildStructuredNoteBodyHtml(entry.desc)}
</div>
</details>`;
}).join('')}
</div>` : '<div class="panel-card" style="font-size:0.82rem; color:var(--text-muted);">尚無行前筆記資料</div>';
document.getElementById('logistics').innerHTML = `
${aiTileHtml}
<div class="section-kicker">
<span class="section-kicker-title">行前與實戰筆記（${totalCards} 則）</span>
${totalCards > 1 ? `<button type="button" id="logistics-toggle-all-btn" class="mode-switch-btn" onclick="toggleAllLogisticsNotes()">${logisticsAllExpanded ? '全部收合' : '全部展開'}</button>` : ''}
</div>
${cardsHtml}`;
}
function linkifyPhoneNumbers(text) {
return String(text || '').replace(/(\+?\d{2,4}[-\s]?\d{2,4}[-\s]?\d{3,4}|\b110\b|\b119\b|\b112\b|\b911\b|\b999\b)/g, (m) => {
const clean = m.replace(/[^\d+]/g, '');
return `<a href="tel:${clean}" class="tel-chip">📞 ${m}</a>`;
});
}
function renderEmergency(data) {
const guides = (data && data.guides) || [];
document.getElementById('emergency').innerHTML = `
<div class="section-kicker">
<span class="section-kicker-title">🛡️ 緊急應變與聯絡</span>
<span class="section-kicker-meta">點擊電話可直接撥號</span>
</div>
${guides.length ? guides.map(g => `
<div class="emg-card">
<div class="emg-head">
<div class="emg-icon">${g.icon || '🛡️'}</div>
<div class="emg-title">${g.title || ''}</div>
</div>
<ul class="emg-list">
${(g.bullets || []).map(b => `<li>${linkifyPhoneNumbers(b)}</li>`).join('')}
</ul>
</div>`).join('') : '<div class="panel-card" style="font-size:0.8rem; color:var(--text-muted);">尚無應變資料</div>'}`;
}
let checklistPendingOnly = false;
function toggleChecklistPendingOnly() {
checklistPendingOnly = !checklistPendingOnly;
const btn = document.getElementById('chk-pending-btn');
if (btn) btn.classList.toggle('active', checklistPendingOnly);
renderChecklist((globalData && globalData.checklist_items) || []);
}
function resetAllChecklist() {
if (!confirm('確定要清除所有行李打勾紀錄嗎？')) return;
checkedItems = [];
saveScopedChecklist();
renderChecklist((globalData && globalData.checklist_items) || []);
}
function renderChecklist(items) {
if (!items) return;
const visibleItems = checklistPendingOnly ? items.filter(i => !checkedItems.includes(i)) : items;
document.getElementById('chk-list').innerHTML = visibleItems.length ? visibleItems.map(i => {
const isChecked = checkedItems.includes(i);
const escaped = String(i).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
return `
<div class="check-row ${isChecked ? 'checked' : ''}" onclick="toggleCheck('${escaped}')">
<div class="check-box">${isChecked ? '✓' : ''}</div>
<span class="check-text" style="font-size: 0.85rem; font-weight: 700; overflow-wrap: anywhere;">${i}</span>
</div>`;
}).join('') : '<div class="panel-card" style="text-align:center; font-size:0.82rem; color:var(--emerald); font-weight:800;">🎉 所有項目都已完成打包！</div>';
const validCount = checkedItems.filter(i => items.includes(i)).length;
const pct = items.length === 0 ? 0 : Math.round((validCount / items.length) * 100);
document.getElementById('chk-fill').style.width = pct + '%';
document.getElementById('chk-label').innerText = `${validCount}/${items.length} (${pct}%)`;
const dashChk = document.getElementById('dash-chk-val');
if (dashChk) dashChk.innerText = pct + '%';
}
function toggleCheck(item) {
if (checkedItems.includes(item)) checkedItems = checkedItems.filter(i => i !== item);
else checkedItems.push(item);
saveScopedChecklist();
renderChecklist(globalData.checklist_items || []);
}
function initCurrencyWidget(defaultCur) {
const sel = document.getElementById('currency-selector');
const inp = document.getElementById('foreign-amount');
if (!sel || !inp) return;
if (defaultCur && offlineRates[defaultCur.toLowerCase()]) sel.value = defaultCur.toLowerCase();
fetchRate(sel.value);
sel.onchange = e => fetchRate(e.target.value);
inp.oninput = calculateTWD;
}
function fetchRate(cur) {
const box = document.getElementById('rate-status');
if (box) box.innerText = '更新中...';
fetch(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${encodeURIComponent(cur)}.json`)
.then(r => r.json())
.then(data => {
if (!data || !data[cur] || typeof data[cur].twd !== 'number') throw new Error('bad fx');
currentRate = data[cur].twd;
if (box) box.innerText = `1 ${cur.toUpperCase()} ≈ ${currentRate.toFixed(currentRate < 1 ? 4 : 2)} TWD`;
syncDashboardFxText(cur, currentRate);
calculateTWD();
if (globalData && globalData.budget) renderBudget(globalData.budget);
})
.catch(() => {
currentRate = offlineRates[cur] || 0.207;
if (box) box.innerText = `離線 1 ${cur.toUpperCase()} ≈ ${currentRate} TWD`;
syncDashboardFxText(cur, currentRate);
calculateTWD();
if (globalData && globalData.budget) renderBudget(globalData.budget);
});
}
function addAmount(delta) {
const inp = document.getElementById('foreign-amount');
inp.value = (parseFloat(inp.value) || 0) + delta;
calculateTWD();
}
function clearAmount() {
document.getElementById('foreign-amount').value = '';
calculateTWD();
}
function calculateTWD() {
const amt = parseFloat(document.getElementById('foreign-amount').value) || 0;
document.getElementById('twd-result').innerText = Math.round(amt * currentRate).toLocaleString();
}
