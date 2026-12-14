(function (global) {
'use strict';
const LOCAL_TRIPS_KEY = 'trip_local_library_v1';
const ACTIVE_GUEST_ID_KEY = 'trip_active_guest_id_v1';
const PBKDF2_ITERS = 100000;
function fnv1aHash(str) {
let h = 0x811c9dc5;
const s = String(str || '');
for (let i = 0; i < s.length; i++) {
h ^= s.charCodeAt(i);
h = Math.imul(h, 0x01000193);
}
return (h >>> 0).toString(16).padStart(8, '0');
}
function utf8ToBase64(str) {
const bytes = new TextEncoder().encode(String(str));
let bin = '';
for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
return btoa(bin);
}
function base64ToUtf8(b64) {
const bin = atob(String(b64));
const bytes = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
return new TextDecoder('utf-8').decode(bytes);
}
function constantTimeEqual(a, b) {
const sa = String(a || '');
const sb = String(b || '');
if (sa.length !== sb.length) return false;
let diff = 0;
for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
return diff === 0;
}
function encryptV2(dataObj, pin) {
if (typeof CryptoJS === 'undefined') {
throw new Error('尚未載入 CryptoJS 函式庫');
}
const cleanPin = String(pin || '').trim();
if (!cleanPin) throw new Error('密碼不可為空');
const plaintext = typeof dataObj === 'string' ? dataObj : JSON.stringify(dataObj);
const salt = CryptoJS.lib.WordArray.random(16);
const iv = CryptoJS.lib.WordArray.random(16);
const derived = CryptoJS.PBKDF2(cleanPin, salt, {
keySize: 16,
iterations: PBKDF2_ITERS,
hasher: CryptoJS.algo.SHA256
});
const aesKey = CryptoJS.lib.WordArray.create(derived.words.slice(0, 8), 32);
const macKey = CryptoJS.lib.WordArray.create(derived.words.slice(8, 16), 32);
const encrypted = CryptoJS.AES.encrypt(plaintext, aesKey, {
iv: iv,
mode: CryptoJS.mode.CBC,
padding: CryptoJS.pad.Pkcs7
});
const saltHex = salt.toString(CryptoJS.enc.Hex);
const ivHex = iv.toString(CryptoJS.enc.Hex);
const cipherB64 = encrypted.ciphertext.toString(CryptoJS.enc.Base64);
const macHex = CryptoJS.HmacSHA256(saltHex + '.' + ivHex + '.' + cipherB64, macKey).toString(CryptoJS.enc.Hex);
const envelope = JSON.stringify({
v: 2,
it: PBKDF2_ITERS,
s: saltHex,
i: ivHex,
c: cipherB64,
m: macHex
});
return 'TV2.' + utf8ToBase64(envelope);
}
function decryptAny(cipherText, pin) {
if (typeof CryptoJS === 'undefined') {
throw new Error('尚未載入 CryptoJS 函式庫');
}
const raw = String(cipherText || '').trim();
const cleanPin = String(pin || '').trim();
if (!raw || !cleanPin) throw new Error('缺少密文或密碼');
if (raw.startsWith('TV2.')) {
const env = JSON.parse(base64ToUtf8(raw.slice(4)));
if (!env || env.v !== 2 || !env.s || !env.i || !env.c || !env.m) {
throw new Error('加密封包格式損毀');
}
const salt = CryptoJS.enc.Hex.parse(env.s);
const iv = CryptoJS.enc.Hex.parse(env.i);
const iters = Math.min(300000, Math.max(10000, Number(env.it) || PBKDF2_ITERS));
const derived = CryptoJS.PBKDF2(cleanPin, salt, {
keySize: 16,
iterations: iters,
hasher: CryptoJS.algo.SHA256
});
const aesKey = CryptoJS.lib.WordArray.create(derived.words.slice(0, 8), 32);
const macKey = CryptoJS.lib.WordArray.create(derived.words.slice(8, 16), 32);
const expectedMac = CryptoJS.HmacSHA256(env.s + '.' + env.i + '.' + env.c, macKey).toString(CryptoJS.enc.Hex);
if (!constantTimeEqual(expectedMac, env.m)) {
throw new Error('密碼錯誤或資料已被竄改');
}
const decrypted = CryptoJS.AES.decrypt(
{ ciphertext: CryptoJS.enc.Base64.parse(env.c) },
aesKey,
{ iv: iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }
);
const str = decrypted.toString(CryptoJS.enc.Utf8);
if (!str) throw new Error('解密失敗');
return normalizeTripData(JSON.parse(str));
}
const bytes = CryptoJS.AES.decrypt(raw, cleanPin);
const decryptedStr = bytes.toString(CryptoJS.enc.Utf8);
if (!decryptedStr) throw new Error('密碼錯誤');
return normalizeTripData(JSON.parse(decryptedStr));
}
function normalizeTripData(rawInput) {
let obj = rawInput;
if (typeof obj === 'string') {
const trimmed = obj.trim();
if (!trimmed) {
obj = {};
} else {
try {
obj = JSON.parse(trimmed);
} catch (e) {
obj = {};
}
}
}
if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
return {
trip_meta: { title: '未命名旅程', subtitle: 'TRAVEL COMPASS', currency: 'jpy' },
flights_and_hotels: { flights: [], hotels: [], flight_note: '' },
itinerary: [],
theme_guide: [],
poi_database: [],
budget: { regions: [], note: '' },
logistics: { items: [], alerts: [] },
checklist_items: [],
emergency: { guides: [] }
};
}
if (obj.data && typeof obj.data === 'object' && (obj.data.itinerary || obj.data.trip_meta)) {
obj = obj.data;
} else if (obj.payload && typeof obj.payload === 'object' && (obj.payload.itinerary || obj.payload.trip_meta)) {
obj = obj.payload;
}
const hasMeta = obj.trip_meta && typeof obj.trip_meta === 'object';
const hasItin = Array.isArray(obj.itinerary);
if (!hasMeta && !hasItin) {
throw new Error('JSON 缺少 trip_meta 或 itinerary 必要欄位，請參考標準範本格式。');
}
const out = {
...obj,
trip_meta: {
title: '未命名旅程',
subtitle: 'TRAVEL COMPASS',
currency: 'jpy',
...(hasMeta ? obj.trip_meta : {})
},
flights_and_hotels: {
flights: Array.isArray(obj.flights_and_hotels?.flights) ? obj.flights_and_hotels.flights : [],
hotels: Array.isArray(obj.flights_and_hotels?.hotels) ? obj.flights_and_hotels.hotels : [],
flight_note: obj.flights_and_hotels?.flight_note || ''
},
itinerary: (hasItin ? obj.itinerary : []).map((d, idx) => ({
day: Number(d.day) || (idx + 1),
date: d.date || `Day ${idx + 1}`,
date_full: d.date_full || '',
coords: d.coords || '',
weather: d.weather || '',
title: d.title || `第 ${idx + 1} 天行程`,
subtitle: d.subtitle || '',
story_block: d.story_block || '',
plan_b: d.plan_b || '',
critical_alert: d.critical_alert || '',
photo_notes: d.photo_notes || '',
operational_modules: Array.isArray(d.operational_modules) ? d.operational_modules : [],
hotel: d.hotel || null,
schedule: Array.isArray(d.schedule) ? d.schedule.map(s => ({
time: s.time || '',
activity: s.activity || '未命名節點',
desc: s.desc || '',
stay: Number(s.stay) || 0,
move: Number(s.move) || 0,
transport: s.transport || '',
from: s.from || '',
to: s.to || '',
lat: typeof s.lat === 'number' ? s.lat : (s.lat !== undefined && s.lat !== '' && !isNaN(Number(s.lat)) ? Number(s.lat) : undefined),
lon: typeof s.lon === 'number' ? s.lon : (s.lon !== undefined && s.lon !== '' && !isNaN(Number(s.lon)) ? Number(s.lon) : undefined),
coords: s.coords || '',
area: s.area || '',
map_url: s.map_url || '',
instagram: s.instagram || ''
})) : []
})),
theme_guide: Array.isArray(obj.theme_guide) ? obj.theme_guide : [],
poi_database: Array.isArray(obj.poi_database) ? obj.poi_database : [],
budget: {
regions: Array.isArray(obj.budget?.regions) ? obj.budget.regions : [],
note: obj.budget?.note || ''
},
logistics: {
items: Array.isArray(obj.logistics?.items) ? obj.logistics.items : [],
alerts: Array.isArray(obj.logistics?.alerts) ? obj.logistics.alerts : []
},
checklist_items: Array.isArray(obj.checklist_items) ? obj.checklist_items : [],
emergency: {
guides: Array.isArray(obj.emergency?.guides) ? obj.emergency.guides : []
}
};
return out;
}
function computeTripId(data) {
if (!data || typeof data !== 'object') return 'default';
const explicitId = data.trip_meta && data.trip_meta.trip_id;
if (explicitId) return 't_' + String(explicitId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
const title = (data.trip_meta && data.trip_meta.title) || '';
const firstDate = (data.itinerary && data.itinerary[0] && data.itinerary[0].date_full) || '';
const daysLen = (data.itinerary && data.itinerary.length) || 0;
return 't_' + fnv1aHash(`${title}|${firstDate}|${daysLen}`);
}
function listLocalTrips() {
try {
const list = JSON.parse(localStorage.getItem(LOCAL_TRIPS_KEY) || '[]');
return Array.isArray(list) ? list : [];
} catch (e) {
return [];
}
}
function saveLocalTrip(rawData, fileName) {
const normalized = normalizeTripData(rawData);
const id = computeTripId(normalized);
const list = listLocalTrips().filter(item => item.id !== id);
const entry = {
id: id,
fileName: fileName || 'custom_trip.json',
title: normalized.trip_meta.title || fileName || '我的旅程',
subtitle: normalized.trip_meta.subtitle || '',
daysCount: normalized.itinerary.length,
updatedAt: Date.now(),
data: normalized
};
list.unshift(entry);
const trimmed = list.slice(0, 8);
try {
localStorage.setItem(LOCAL_TRIPS_KEY, JSON.stringify(trimmed));
localStorage.setItem(ACTIVE_GUEST_ID_KEY, id);
} catch (e) {
throw new Error('手機瀏覽器儲存空間不足，請先刪除舊的本機行程後再匯入。');
}
return entry;
}
function getLocalTrip(id) {
const hit = listLocalTrips().find(item => item.id === id) || null;
if (!hit) return null;
if (typeof hit.data === 'string') {
try {
hit.data = JSON.parse(hit.data);
} catch (e) {}
}
return hit;
}
function deleteLocalTrip(id) {
const list = listLocalTrips().filter(item => item.id !== id);
try {
localStorage.setItem(LOCAL_TRIPS_KEY, JSON.stringify(list));
if (localStorage.getItem(ACTIVE_GUEST_ID_KEY) === id) {
localStorage.removeItem(ACTIVE_GUEST_ID_KEY);
}
} catch (e) {}
return list;
}
function getActiveGuestTripId() {
try { return localStorage.getItem(ACTIVE_GUEST_ID_KEY) || ''; } catch (e) { return ''; }
}
function setActiveGuestTripId(id) {
try {
if (id) localStorage.setItem(ACTIVE_GUEST_ID_KEY, id);
else localStorage.removeItem(ACTIVE_GUEST_ID_KEY);
} catch (e) {}
}
function getSampleTemplate() {
return {
trip_meta: {
trip_id: 'kyoto_sample_2026',
title: '京都三日慢旅範本',
subtitle: 'KYOTO COFFEE & ARCHITECTURE',
currency: 'jpy'
},
flights_and_hotels: {
flights: [
{
date: '10.10 (六)',
flight_no: 'JX820',
route: '台北桃園 (TPE) ➔ 大阪關西 (KIX)',
time: '08:30 - 12:15',
note: '抵達後轉 HARUKA 特急直達京都站'
}
],
hotels: [
{
date_str: '10.10 - 10.13 (3晚)',
name: '京都站前設計旅店',
lat: 34.9858,
lon: 135.7588,
map_url: 'https://www.google.com/maps/search/?api=1&query=Kyoto+Station',
note: '步行 5 分鐘至地鐵站，可寄放行李'
}
],
flight_note: '💡 範例提醒：建議提前線上報到並截圖 QR Code。'
},
itinerary: [
{
day: 1,
date: '10.10',
date_full: '2026-10-10',
coords: '34.9858,135.7588',
weather: '🌤️ 14°C - 22°C',
title: '抵達京都 × 鴨川散步與精品手沖',
subtitle: '關西機場 ➔ 京都站寄行李 ➔ 獨立咖啡 ➔ 鴨川夕陽',
critical_alert: '入境尖峰建議預留 60 分鐘緩衝。',
plan_b: '若遇雨天可改逛京都車站大樓與美術館。',
schedule: [
{
time: '14:30 - 15:30',
activity: '晨間／午後手沖：Kurasu Kyoto Stand',
desc: '京都站步行 5 分鐘的人氣自家烘焙咖啡吧，先來杯淺焙手沖醒神。',
stay: 45,
move: 15,
lat: 34.9875,
lon: 135.7565,
area: '京都站',
map_url: 'https://www.google.com/maps/search/?api=1&query=Kurasu+Kyoto+Stand'
}
],
hotel: {
name: '京都站前設計旅店',
map_url: 'https://www.google.com/maps/search/?api=1&query=Kyoto+Station'
}
}
],
theme_guide: [
{
area: '京都站',
tag: '建築美學',
name: '京都車站空中徑路',
hours: '10:00 - 22:00',
fee: '免費參觀',
best: '原廣司設計巨型鋼構光影與市區夜景',
desc: '免費登高俯瞰京都塔的室內空中走廊，雨天備案極佳。',
lat: 34.9858,
lon: 135.7588,
map_url: 'https://www.google.com/maps/search/?api=1&query=Kyoto+Station+Skyway'
}
],
poi_database: [
{
area: '京都站',
tag: '精品咖啡',
name: 'Kurasu Kyoto Stand',
hours: '08:00 - 18:00',
closed: '無休',
price: '¥600 - ¥1,000',
signature: '手沖單品淺焙＆焙茶拿鐵',
desc: '空間俐落，適合剛抵達京都時快速來一杯高品質咖啡。',
lat: 34.9875,
lon: 135.7565,
map_url: 'https://www.google.com/maps/search/?api=1&query=Kurasu+Kyoto+Stand'
}
],
budget: {
regions: [
{
name: '交通與餐飲預估',
items: [
{ label: '🚄 機場特急 HARUKA 來回', value: '¥4,400' },
{ label: '☕ 咖啡與在地餐飲', value: '約 ¥12,000 - ¥18,000' }
],
total: '約 ¥16,400 - ¥22,400'
}
],
note: '💡 可依個人行程自由增減分類。'
},
logistics: {
items: [
{ icon: '📶', title: '網路與交通卡', desc: '出發前先綁定 iPhone Suica／ICOCA 並開通 eSIM。' }
],
alerts: []
},
checklist_items: ['護照與電子機票', '行動電源與充電線', '折疊傘與防風外套'],
emergency: {
guides: [
{ icon: '🆘', title: '日本緊急聯絡電話', bullets: ['報警：110', '救護車／火警：119'] }
]
}
};
}
global.TripVault = {
encryptV2: encryptV2,
decryptAny: decryptAny,
normalizeTripData: normalizeTripData,
computeTripId: computeTripId,
listLocalTrips: listLocalTrips,
saveLocalTrip: saveLocalTrip,
getLocalTrip: getLocalTrip,
deleteLocalTrip: deleteLocalTrip,
getActiveGuestTripId: getActiveGuestTripId,
setActiveGuestTripId: setActiveGuestTripId,
getSampleTemplate: getSampleTemplate
};
})(window);
