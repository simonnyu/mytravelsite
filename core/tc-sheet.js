const tabScrollMemory = { dashboard: 0, itinerary: 0, flights: 0, explore: 0, tools: 0 };
let toastTimer = null;
let currentSheetPayload = null;
let sheetRenderNonce = 0;
let lastLiveWeather = null;
let sheetExploreTab = 'pocket';
const SPOT_WEATHER_CACHE_KEY = 'trip_spot_weather_cache_v2';
let spotWeatherCache = {};
try {
spotWeatherCache = JSON.parse(localStorage.getItem(SPOT_WEATHER_CACHE_KEY) || '{}') || {};
} catch (e) { spotWeatherCache = {}; }
function hapticTick(ms = 8) {
try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
}
function showNativeToast(msg) {
const el = document.getElementById('ios-toast');
if (!el) return;
el.innerText = msg;
el.classList.add('show');
if (toastTimer) clearTimeout(toastTimer);
toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}
function getAppScrollTop() {
const canvas = document.getElementById('app-canvas');
if (canvas && getComputedStyle(canvas).overflowY === 'auto') return canvas.scrollTop;
return window.scrollY || document.documentElement.scrollTop || 0;
}
function setAppScrollTop(y, smooth = false) {
const canvas = document.getElementById('app-canvas');
const behavior = smooth ? 'smooth' : 'auto';
if (canvas && getComputedStyle(canvas).overflowY === 'auto') {
canvas.scrollTo({ top: y, behavior });
} else {
window.scrollTo({ top: y, behavior });
}
}
function initPwaAppExperience() {
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#090b0e"/><circle cx="256" cy="256" r="168" fill="none" stroke="#f59e0b" stroke-width="18" opacity="0.35"/><circle cx="256" cy="256" r="126" fill="none" stroke="#f59e0b" stroke-width="10"/><polygon points="256,118 296,256 256,228 216,256" fill="#f59e0b"/><polygon points="256,394 296,256 256,284 216,256" fill="#38bdf8" opacity="0.85"/><circle cx="256" cy="256" r="16" fill="#f4f6f9"/></svg>`;
const iconUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgIcon);
if (!document.querySelector('link[rel="apple-touch-icon"]')) {
const appleLink = document.createElement('link');
appleLink.rel = 'apple-touch-icon';
appleLink.href = iconUrl;
document.head.appendChild(appleLink);
}
const manifestObj = {
name: '隨身旅圖 Travel Compass',
short_name: '隨身旅圖',
start_url: (window.location && window.location.href) ? window.location.href.split('#')[0] : './',
display: 'standalone',
background_color: '#090b0e',
theme_color: '#090b0e',
icons: [{ src: iconUrl, sizes: '512x512', type: 'image/svg+xml' }]
};
if (!document.querySelector('link[rel="manifest"]')) {
try {
const mBlob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
const mUrl = URL.createObjectURL(mBlob);
const mLink = document.createElement('link');
mLink.rel = 'manifest';
mLink.href = mUrl;
document.head.appendChild(mLink);
} catch (e) {}
}
}
function copyTextNative(text, label = '內容') {
const clean = String(text || '').trim();
if (!clean) return;
hapticTick(10);
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(clean)
.then(() => showNativeToast(`✓ 已複製${label}：${clean.slice(0, 18)}${clean.length > 18 ? '…' : ''}`))
.catch(() => fallbackCopyText(clean, label));
} else {
fallbackCopyText(clean, label);
}
}
function fallbackCopyText(text, label) {
const ta = document.createElement('textarea');
ta.value = text;
ta.style.position = 'fixed';
ta.style.opacity = '0';
document.body.appendChild(ta);
ta.select();
try { document.execCommand('copy'); showNativeToast(`✓ 已複製${label}`); } catch (e) {}
document.body.removeChild(ta);
}
const WEEKDAY_NAMES_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
const REGION_TZ_MAP = {
JP: { tz: 'Asia/Tokyo', label: 'JST' },
TW: { tz: 'Asia/Taipei', label: 'TST' },
HK: { tz: 'Asia/Hong_Kong', label: 'HKT' },
KR: { tz: 'Asia/Seoul', label: 'KST' },
TH: { tz: 'Asia/Bangkok', label: 'ICT' },
SG_MY: { tz: 'Asia/Singapore', label: 'SGT' },
ID: { tz: 'Asia/Makassar', label: 'WITA' },
PH: { tz: 'Asia/Manila', label: 'PHT' },
UK: { tz: 'Europe/London', label: 'UK' },
IS: { tz: 'Atlantic/Reykjavik', label: 'GMT' },
EU: { tz: 'Europe/Prague', label: 'CET' }
};
function resolveDestinationTimezone(ctx, coordsInfo) {
const region = detectDestinationRegion(ctx, coordsInfo);
if (region === 'EU' && coordsInfo && typeof coordsInfo.lon === 'number') {
if (coordsInfo.lon < -6) return { tz: 'Europe/Lisbon', label: 'WET' };
if (coordsInfo.lon > 20) return { tz: 'Europe/Helsinki', label: 'EET' };
}
return REGION_TZ_MAP[region] || null;
}
function getDestinationNowParts(ctx, coordsInfo) {
const tzInfo = resolveDestinationTimezone(ctx, coordsInfo);
const now = new Date();
if (tzInfo && typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
try {
const fmt = new Intl.DateTimeFormat('en-US', {
timeZone: tzInfo.tz,
weekday: 'short',
hour: '2-digit',
minute: '2-digit',
hour12: false
});
const parts = {};
fmt.formatToParts(now).forEach(p => { parts[p.type] = p.value; });
const wdMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const wdIdx = wdMap[parts.weekday] !== undefined ? wdMap[parts.weekday] : now.getDay();
const hh = parseInt(parts.hour, 10) % 24;
const mm = parseInt(parts.minute, 10);
return {
wdIdx,
wdLabel: WEEKDAY_NAMES_ZH[wdIdx],
mins: hh * 60 + mm,
clockStr: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
tzLabel: tzInfo.label
};
} catch (e) {}
}
return {
wdIdx: now.getDay(),
wdLabel: WEEKDAY_NAMES_ZH[now.getDay()],
mins: now.getHours() * 60 + now.getMinutes(),
clockStr: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
tzLabel: '本機'
};
}
function parseTripDateWeekday(dateFullStr) {
if (!dateFullStr) return null;
const parts = String(dateFullStr).split('-').map(Number);
if (parts.length !== 3 || parts.some(isNaN)) return null;
const dt = new Date(parts[0], parts[1] - 1, parts[2]);
return { dayIdx: dt.getDay(), label: WEEKDAY_NAMES_ZH[dt.getDay()], dateStr: dateFullStr };
}
function evaluateOperatingStatus(ctx, coordsInfo) {
const hoursStr = ctx.hours || '';
const closedStr = ctx.closed || '';
const targetDayObj = ctx.dayNum
? ((globalData && globalData.itinerary) || []).find(d => Number(d.day) === Number(ctx.dayNum))
: null;
const tripWd = targetDayObj ? parseTripDateWeekday(targetDayObj.date_full) : null;
const destNow = getDestinationNowParts(ctx, coordsInfo);
if (!hoursStr && !closedStr) return null;
let isClosedOnTripDay = false;
if (tripWd && closedStr && !/無休/.test(closedStr)) {
if (closedStr.includes(tripWd.label)) isClosedOnTripDay = true;
}
let isClosedToday = false;
if (closedStr && !/無休/.test(closedStr) && closedStr.includes(destNow.wdLabel)) {
isClosedToday = true;
}
const timeRange = hoursStr.match(/(\d{1,2}):(\d{2})\s*[-–—~～]\s*(\d{1,2}):(\d{2})/);
let liveClockNote = '';
let level = 'ok';
if (timeRange) {
const openM = parseInt(timeRange[1], 10) * 60 + parseInt(timeRange[2], 10);
let closeM = parseInt(timeRange[3], 10) * 60 + parseInt(timeRange[4], 10);
if (closeM <= openM) closeM += 1440;
const adjNow = destNow.mins < openM && closeM > 1440 ? destNow.mins + 1440 : destNow.mins;
const localTag = `當地 ${destNow.clockStr} ${destNow.tzLabel}`;
if (isClosedToday) {
liveClockNote = `今日（${destNow.wdLabel}・${localTag}）表定公休`;
level = 'warn';
} else if (adjNow >= openM && adjNow <= closeM) {
const left = closeM - adjNow;
liveClockNote = left <= 45
? `此刻營業中（${localTag}，距打烊僅剩 ${left} 分）`
: `此刻營業中（${localTag}｜${timeRange[0]}）`;
if (left <= 45) level = 'warn';
} else if (adjNow < openM) {
const diff = openM - adjNow;
liveClockNote = diff <= 90
? `尚未開門（${localTag}，再 ${diff} 分於 ${timeRange[1]}:${timeRange[2]} 營業）`
: `${localTag}・今日 ${timeRange[1]}:${timeRange[2]} 開始營業`;
} else {
liveClockNote = `${localTag}・今日已打烊（表定 ${timeRange[0]}）`;
}
}
if (isClosedOnTripDay) {
return {
level: 'closed',
text: `🚨 撞期警告：表定「${closedStr}」公休，與 Day ${ctx.dayNum}（${tripWd.label}）衝突，請改用同區備案！`
};
}
const parts = [];
if (tripWd) {
parts.push(`✅ 排程檢核：Day ${ctx.dayNum}（${tripWd.label}）${closedStr ? `與公休（${closedStr}）無衝突` : '正常開放'}`);
}
if (liveClockNote) {
parts.push(`🕒 ${liveClockNote}`);
}
if (!parts.length) return null;
return { level, text: parts.join(' ｜ ') };
}
function parseCoordsString(str) {
if (!str) return null;
const parts = String(str).split(',').map(v => parseFloat(v.trim()));
if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
return { lat: parts[0], lon: parts[1] };
}
return null;
}
const SPOT_COORDS_DB = [
{ kw: ['橫濱格蘭洲際', 'intercontinental yokohama grand', '港未來', 'minatomirai'], lat: 35.4576, lon: 139.6372, label: '橫濱・港未來', mode: 'walk', city: '橫濱', precision: 'exact' },
{ kw: ['橫濱紅磚倉庫', 'yokohama red brick'], lat: 35.4526, lon: 139.6429, label: '橫濱・紅磚倉庫', mode: 'walk', city: '橫濱', precision: 'exact' },
{ kw: ['新橫濱', 'shin-yokohama'], lat: 35.5075, lon: 139.6176, label: '橫濱・新橫濱站', mode: 'walk', city: '橫濱', precision: 'exact' },
{ kw: ['jal sky museum', '新整備場', 'shin-seibijo'], lat: 35.5415, lon: 139.7889, label: '羽田・新整備場 JAL', mode: 'walk', city: '東京', precision: 'exact' },
{ kw: ['羽田機場', '羽田 t3', 'haneda'], lat: 35.5494, lon: 139.7798, label: '東京・羽田機場', mode: 'walk', city: '東京', precision: 'exact' },
{ kw: ['濱離宮', 'hama-rikyu'], lat: 35.6596, lon: 139.7634, label: '東京・濱離宮庭園', mode: 'walk', city: '東京', precision: 'exact' },
{ kw: ['銀座', 'ginza', '新橋', 'shimbashi'], lat: 35.6712, lon: 139.7649, label: '東京・銀座／新橋', mode: 'walk', city: '東京', precision: 'exact' },
{ kw: ['犬山有樂苑英迪格', '犬山英迪格', 'indigo inuyama', '有樂苑', 'urakuen'], lat: 35.3888, lon: 136.9414, label: '愛知・犬山有樂苑', mode: 'walk', city: '犬山', precision: 'exact' },
{ kw: ['犬山城下町', 'inuyama castle town'], lat: 35.3845, lon: 136.9395, label: '愛知・犬山城下町', mode: 'walk', city: '犬山', precision: 'exact' },
{ kw: ['國寶犬山城', '犬山城', 'inuyama castle', '三光稻荷', 'sanko inari'], lat: 35.3883, lon: 136.9392, label: '愛知・犬山城', mode: 'walk', city: '犬山', precision: 'exact' },
{ kw: ['犬山遊園'], lat: 35.3905, lon: 136.9470, label: '愛知・犬山遊園站', mode: 'walk', city: '犬山', precision: 'exact' },
{ kw: ['media cosmos', '媒體宇宙', 'ぎふメディアコスモス'], lat: 35.4275, lon: 136.7599, label: '岐阜・Media Cosmos', mode: 'walk', city: '岐阜', precision: 'exact' },
{ kw: ['伊奈波神社', 'inaba shrine'], lat: 35.4288, lon: 136.7712, label: '岐阜・伊奈波神社', mode: 'walk', city: '岐阜', precision: 'exact' },
{ kw: ['正法寺', '岐阜大佛'], lat: 35.4326, lon: 136.7718, label: '岐阜・正法寺大佛', mode: 'walk', city: '岐阜', precision: 'exact' },
{ kw: ['川原町', 'kawaramachi', 'kawaramachiya'], lat: 35.4359, lon: 136.7725, label: '岐阜・川原町老街', mode: 'walk', city: '岐阜', precision: 'exact' },
{ kw: ['豐田產業技術紀念館', 'toyota commemorative museum', '榮生站'], lat: 35.1825, lon: 136.8763, label: '名古屋・豐田紀念館', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['則武之森', 'noritake garden'], lat: 35.1788, lon: 136.8825, label: '名古屋・則武之森', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['名古屋站', 'jr gate tower', '大名古屋', 'nagoya station'], lat: 35.1709, lon: 136.8815, label: '名古屋站', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['y.market brewing', 'y.market'], lat: 35.1726, lon: 136.8887, label: '名古屋・名站東側', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['安心お宿', 'anshin oyado'], lat: 35.1687, lon: 136.9065, label: '名古屋・榮區', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['綠洲 21', 'oasis 21', 'mirai tower'], lat: 35.1709, lon: 136.9094, label: '名古屋・綠洲 21', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['q.o.l. coffee', 'q.o.l.'], lat: 35.1753, lon: 136.9001, label: '名古屋・丸之內 Q.O.L.', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['本丸御殿', '名古屋城', 'honmaru palace', 'nagoya castle'], lat: 35.1856, lon: 136.8997, label: '名古屋城本丸御殿', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['四間道', 'shikemichi', '圓頓寺'], lat: 35.1754, lon: 136.8919, label: '名古屋・四間道古街', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['trunk coffee'], lat: 35.1756, lon: 136.9163, label: '名古屋・高岳 TRUNK', mode: 'walk', city: '名古屋', precision: 'exact' },
{ kw: ['flight of dreams', '波音 787', '風之湯', 'kaze no yu', 'まるや本店', 'maruya honten', '中部國際機場', '中部機場', 'centrair'], lat: 34.8584, lon: 136.8054, label: '愛知・中部國際機場', mode: 'walk', city: '常滑', precision: 'exact' },
{ kw: ['牧野水杉', '水杉', 'namiki', 'pic-land'], lat: 35.4832, lon: 136.0405, label: '高島・牧野水杉大道', mode: 'bike', city: '高島', precision: 'exact' },
{ kw: ['今津', 'imazu', '西友'], lat: 35.3982, lon: 136.0342, label: '高島・近江今津', mode: 'bike', city: '高島', precision: 'exact' },
{ kw: ['白鬚', 'shirahige'], lat: 35.2741, lon: 136.0112, label: '高島・白鬚湖岸', mode: 'bike', city: '高島', precision: 'exact' },
{ kw: ['針江'], lat: 35.3442, lon: 136.0458, label: '高島・針江生水之鄉', mode: 'bike', city: '高島', precision: 'exact' },
{ kw: ['玄宮園', '彥根', 'hikone'], lat: 35.2764, lon: 136.2518, label: '彥根城區', mode: 'walk', city: '彥根', precision: 'exact' },
{ kw: ['collina'], lat: 35.1618, lon: 136.0985, label: '近江八幡・La Collina', mode: 'bike', city: '近江八幡', precision: 'exact' },
{ kw: ['八幡堀', '日牟禮', '近江八幡'], lat: 35.1422, lon: 136.0915, label: '近江八幡水鄉', mode: 'bike', city: '近江八幡', precision: 'exact' },
{ kw: ['石山寺'], lat: 34.9604, lon: 135.9056, label: '大津・石山寺', mode: 'walk', city: '大津', precision: 'exact' },
{ kw: ['三井寺'], lat: 35.0133, lon: 135.8531, label: '大津・三井寺', mode: 'walk', city: '大津', precision: 'exact' },
{ kw: ['關西機場', 'kix'], lat: 34.4342, lon: 135.2440, label: '關西國際機場', mode: 'walk', city: '大阪', precision: 'exact' },
{ kw: ['涉成園', '東本願寺', '開化堂', 'kaikado', 'walden', 'murmur', 'kurasu', '京都站'], lat: 34.9888, lon: 135.7615, label: '京都站・七條', mode: 'walk', city: '京都', precision: 'exact' }
];
function getDayBiasCoords(ctx) {
const allDays = (globalData && globalData.itinerary) || [];
if (ctx && ctx.dayNum) {
const d = allDays.find(item => Number(item.day) === Number(ctx.dayNum));
const p = d && parseCoordsString(d.coords);
if (p) return { lat: p.lat, lon: p.lon, label: `Day ${d.day} 區域參考`, city: '' };
}
return null;
}
function resolveContextCoords(ctx) {
if (!ctx) return { lat: 35.6812, lon: 139.7671, label: '區域參考', mode: 'walk', city: '', precision: 'fallback' };
if (typeof ctx.lat === 'number' && typeof ctx.lon === 'number' && !isNaN(ctx.lat) && !isNaN(ctx.lon)) {
const areaParts = String(ctx.area || '').split(/[・／/\s]+/).filter(Boolean);
return {
lat: ctx.lat,
lon: ctx.lon,
label: ctx.area || ctx.title || '精準座標',
mode: ctx.mode || 'walk',
city: areaParts[0] || '',
precision: 'exact'
};
}
const parsedSelf = parseCoordsString(ctx.coords);
if (parsedSelf) {
const areaParts = String(ctx.area || '').split(/[・／/\s]+/).filter(Boolean);
return {
lat: parsedSelf.lat,
lon: parsedSelf.lon,
label: ctx.area || ctx.title || '精準座標',
mode: ctx.mode || 'walk',
city: areaParts[0] || '',
precision: 'exact'
};
}
const mapQ = extractMapUrlQuery(ctx.mapUrl || ctx.map_url || '');
const hay = `${mapQ} ${ctx.title || ''} ${ctx.area || ''}`.toLowerCase();
for (const entry of SPOT_COORDS_DB) {
if (entry.kw.some(k => hay.includes(k))) return { ...entry };
}
const dayBias = getDayBiasCoords(ctx);
if (dayBias) return { ...dayBias, mode: 'walk', precision: 'area' };
const allDays = (globalData && globalData.itinerary) || [];
if (ctx.area) {
const areaTokens = String(ctx.area).split(/[・／/\s]+/).filter(t => t.length >= 2);
const matchedDay = allDays.find(d => areaTokens.some(tok => `${d.title || ''} ${d.subtitle || ''}`.includes(tok)));
const p = matchedDay && parseCoordsString(matchedDay.coords);
if (p) return { lat: p.lat, lon: p.lon, label: ctx.area, mode: 'walk', city: areaTokens[0] || '', precision: 'area' };
}
const firstDayP = allDays[0] && parseCoordsString(allDays[0].coords);
if (firstDayP) return { lat: firstDayP.lat, lon: firstDayP.lon, label: ctx.area || '行程區域參考', mode: 'walk', city: '', precision: 'area' };
return { lat: 35.6812, lon: 139.7671, label: '預設座標', mode: 'walk', city: '', precision: 'fallback' };
}
function calcHaversineMeters(lat1, lon1, lat2, lon2) {
if ([lat1, lon1, lat2, lon2].some(v => typeof v !== 'number' || isNaN(v))) return null;
const R = 6371000;
const toRad = d => d * Math.PI / 180;
const dLat = toRad(lat2 - lat1);
const dLon = toRad(lon2 - lon1);
const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
function formatDistanceAndEta(meters, mode = 'walk') {
if (typeof meters !== 'number' || isNaN(meters) || meters <= 0) return '';
const distLabel = meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters} m`;
if (mode === 'bike' || meters > 1200) {
const mins = Math.max(2, Math.round(meters / 260));
return `${distLabel} · 單車約 ${mins} 分`;
}
const mins = Math.max(1, Math.round(meters / 75));
return `${distLabel} · 步行約 ${mins} 分`;
}
async function fetchLiveSpotWeather(coordsInfo) {
const key = `${coordsInfo.lat.toFixed(2)},${coordsInfo.lon.toFixed(2)}`;
const cached = spotWeatherCache[key];
if (cached && (Date.now() - cached.ts < 20 * 60 * 1000)) return cached.data;
const url = `https://api.open-meteo.com/v1/forecast?latitude=${coordsInfo.lat}&longitude=${coordsInfo.lon}&current=temperature_2m,apparent_temperature,wind_speed_10m,weather_code&daily=sunrise,sunset,precipitation_probability_max&timezone=auto&forecast_days=1`;
const res = await fetch(url);
if (!res.ok) throw new Error('weather fetch failed');
const json = await res.json();
const cur = json.current || {};
const daily = json.daily || {};
const sunriseRaw = (daily.sunrise && daily.sunrise[0]) || '';
const sunsetRaw = (daily.sunset && daily.sunset[0]) || '';
const data = {
temp: typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null,
feelsLike: typeof cur.apparent_temperature === 'number' ? Math.round(cur.apparent_temperature) : null,
windKmh: typeof cur.wind_speed_10m === 'number' ? Math.round(cur.wind_speed_10m) : null,
weatherCode: typeof cur.weather_code === 'number' ? cur.weather_code : null,
rainProb: (daily.precipitation_probability_max && typeof daily.precipitation_probability_max[0] === 'number') ? daily.precipitation_probability_max[0] : null,
sunrise: sunriseRaw.split('T')[1] || '--:--',
sunset: sunsetRaw.split('T')[1] || '--:--'
};
spotWeatherCache[key] = { ts: Date.now(), data };
try { localStorage.setItem(SPOT_WEATHER_CACHE_KEY, JSON.stringify(spotWeatherCache)); } catch (e) {}
return data;
}
function classifyEntityBadge(title, text = '') {
const s = `${title} ${text}`.toLowerCase();
if (/光影|光雕|點燈|聖誕|teamlab|庭園|公園|展望|海灘|湖|濕地|林蔭|大道|瀑布|峽谷|冰川|火山|\b(garden|park|viewpoint|beach|cliff|waterfall)\b/.test(s)) return { icon: '📸', label: '自然風景・庭園・展望', cls: 'rec-cat-view' };
if (/咖啡|茶館|茶鋪|手沖|喫茶|\b(roast|coffee|cafe|espresso|tea|matcha)\b/.test(s)) return { icon: '☕', label: '獨立咖啡・茶館', cls: 'rec-cat-cafe' };
if (/酒廊|酒吧|精釀|酒館|小酌|\b(bar|pub|brewery|wine|cocktail|izakaya|lounge)\b/.test(s)) return { icon: '🍺', label: '酒吧・精釀小酌', cls: 'rec-cat-bar' };
if (/甜點|烘焙|麵包|蛋糕|蛋塔|冰淇淋|和菓子|年輪|菓子|麻糬|\b(bakery|pastry|dessert|gelato|patisserie)\b/.test(s)) return { icon: '🥐', label: '甜點・烘焙・伴手', cls: 'rec-cat-sweet' };
if (/餐|食|料理|燒肉|焼肉|牛|鰻|拉麵|蕎麥|そば|食堂|海鮮|\b(bistro|tapas|warung|restaurant|dining)\b/.test(s)) return { icon: '🍽️', label: '在地餐食・料理', cls: 'rec-cat-food' };
if (/神社|神宮|八幡宮|大社|寺院|寺|教堂|大教堂|修道院|清真寺|遺址|\b(shrine|temple|cathedral|church|basilica|mosque|monument)\b/.test(s)) return { icon: '⛩️', label: '宗教聖地・古蹟', cls: 'rec-cat-shrine' };
if (/城|天守|美術館|博物館|紀念館|圖書館|媒體宇宙|建築|老街|古城|町家|橋|塔|館|茶室|\b(museum|castle|gallery|library|architecture|palace)\b/.test(s)) return { icon: '🏛️', label: '建築・博物館・街區', cls: 'rec-cat-arch' };
if (/溫泉|泡湯|\b(spa|onsen)\b/.test(s)) return { icon: '♨️', label: '溫泉・放鬆休憩', cls: 'rec-cat-view' };
if (/車站|駅|機場|港|碼頭|\b(station|airport|terminal|harbor)\b/.test(s)) return { icon: '🚉', label: '交通樞紐・車站', cls: 'rec-cat-other' };
return { icon: '📍', label: '景點・地標', cls: 'rec-cat-other' };
}
function normalizeInstagramHandle(raw) {
const s = String(raw || '').trim();
if (!s) return '';
const urlMatch = s.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
if (urlMatch && !['explore', 'p', 'reel', 'reels', 'stories'].includes(urlMatch[1].toLowerCase())) {
return urlMatch[1];
}
const cleaned = s.replace(/^@/, '').replace(/\/+$/, '').trim();
if (/^[A-Za-z0-9._]{2,30}$/.test(cleaned)) return cleaned;
return '';
}
function normalizeInstagramUrl(raw) {
const s = String(raw || '').trim();
if (!s) return '';
if (/^https?:\/\/(www\.)?instagram\.com\//i.test(s)) return s;
const handle = normalizeInstagramHandle(s);
return handle ? `https://www.instagram.com/${encodeURIComponent(handle)}/` : '';
}
function buildInstagramDirectLink(explicitIg, brandOrTitle) {
const handle = normalizeInstagramHandle(explicitIg);
if (handle) {
return {
label: `Instagram (@${handle})`,
url: `https://www.instagram.com/${encodeURIComponent(handle)}/`
};
}
if (explicitIg && /^https?:\/\/(www\.)?instagram\.com\//i.test(String(explicitIg).trim())) {
return {
label: 'Instagram 官方',
url: String(explicitIg).trim()
};
}
let keyword = String(brandOrTitle || '')
.replace(/[（(][^）)]*[）)]/g, ' ')
.replace(/[「」『』【】#]+/g, ' ')
.replace(/[・／/|｜—–,，、：:]+/g, ' ')
.replace(/(高岳本店|燈籠橫丁店|京都駅前店|八條口店|名古屋榮店|本店|分店|站前店)\s*$/g, '')
.replace(/\s{2,}/g, ' ')
.trim();
if (!keyword) keyword = 'travel';
return {
label: 'Instagram 搜尋',
url: `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(keyword)}`
};
}
function shareAreaToken(areaA, areaB) {
const tokenize = s => String(s || '').toLowerCase().split(/[\s・／/（）()\-—]+/).filter(t => t.length >= 2);
const aTokens = tokenize(areaA);
const bTokens = tokenize(areaB);
if (!aTokens.length || !bTokens.length) return false;
return aTokens.some(ta => bTokens.some(tb => ta.includes(tb) || tb.includes(ta)));
}
function computeCuratedNearbyRecs(ctx, coordsInfo) {
const pool = [];
const maxLocalDist = coordsInfo.mode === 'bike' ? 14000 : 5500;
const curAreaRef = `${ctx.area || ''} ${coordsInfo.city || ''} ${coordsInfo.label || ''}`;
const curTitleLower = String(ctx.title || '').toLowerCase();
const curMapQ = extractMapUrlQuery(ctx.mapUrl || '').toLowerCase();
function considerEntry(entry) {
const nLower = String(entry.name || '').toLowerCase();
if (!nLower || curTitleLower.includes(nLower) || nLower.includes(curTitleLower)) return;
const eMapQ = extractMapUrlQuery(entry.mapUrl || '').toLowerCase();
if (curMapQ && eMapQ && curMapQ === eMapQ) return;
let dist = null;
if (coordsInfo.precision === 'exact' && entry.coordsInfo && entry.coordsInfo.precision === 'exact') {
dist = calcHaversineMeters(coordsInfo.lat, coordsInfo.lon, entry.coordsInfo.lat, entry.coordsInfo.lon);
if (dist !== null && dist > maxLocalDist) return;
} else {
if (!shareAreaToken(entry.area, curAreaRef)) return;
}
pool.push({ ...entry, distMeters: dist !== null ? dist : 99999, hasExactDist: dist !== null, mode: coordsInfo.mode || 'walk' });
}
((globalData && globalData.poi_database) || []).forEach(p => {
const pCoords = resolveContextCoords({ title: p.name, area: p.area, lat: p.lat, lon: p.lon, coords: p.coords, mapUrl: p.map_url });
const badge = classifyEntityBadge(p.name, `${p.tag || ''} ${p.signature || ''}`);
considerEntry({
kind: 'poi',
source: '本趟口袋美食',
name: p.name,
area: p.area || '',
coordsInfo: pCoords,
catBadge: badge,
tag: p.tag || badge.label,
keyPointText: p.signature ? `必點：${p.signature}` : (p.desc ? p.desc.slice(0, 64) : badge.label),
hours: p.hours || '',
closed: p.closed || '',
price: p.price || '',
instagram: p.instagram || '',
mapUrl: p.map_url || ''
});
});
((globalData && globalData.theme_guide) || []).forEach((g, idx) => {
const gCoords = resolveContextCoords({ title: g.name, area: g.area, lat: g.lat, lon: g.lon, coords: g.coords, mapUrl: g.map_url });
const badge = classifyEntityBadge(g.name, `${g.tag || ''} ${g.best || ''}`);
considerEntry({
kind: 'theme',
themeIdx: idx,
source: '本趟主題絕景',
name: g.name,
area: g.area || '',
coordsInfo: gCoords,
catBadge: badge,
tag: g.tag || badge.label,
keyPointText: g.best ? `看點：${g.best}` : (g.desc ? g.desc.slice(0, 64) : badge.label),
hours: g.hours || g.time || '',
closed: '',
price: g.fee || '',
instagram: g.instagram || '',
mapUrl: g.map_url || ''
});
});
const targetDayObj = ctx.dayNum
? ((globalData && globalData.itinerary) || []).find(d => Number(d.day) === Number(ctx.dayNum))
: null;
const tripWd = targetDayObj ? parseTripDateWeekday(targetDayObj.date_full) : null;
const ranked = pool.map(item => {
const isClosedConflict = Boolean(tripWd && item.closed && !/無休/.test(item.closed) && item.closed.includes(tripWd.label));
let badgeReason = '同區順路';
if (isClosedConflict) {
badgeReason = `⚠️ ${tripWd.label}公休`;
} else if (item.hasExactDist) {
if (item.distMeters <= 450) badgeReason = '就在旁邊';
else if (item.distMeters <= 1200) badgeReason = '步行順路';
else badgeReason = '同區延伸';
}
return {
...item,
isClosedConflict,
badgeReason,
distMeters: item.hasExactDist ? item.distMeters : 0,
sortDist: item.hasExactDist ? item.distMeters : 50000
};
});
ranked.sort((a, b) => {
if (a.isClosedConflict !== b.isClosedConflict) return a.isClosedConflict ? 1 : -1;
return a.sortDist - b.sortDist;
});
return ranked.slice(0, 5);
}
let aiIntentFilter = '全部';
let aiContextFilter = '';
let aiSessionExcluded = [];
const AI_CONTEXT_PILLS = [
{ id: 'rain', svg: 'umbrella', label: '下雨室內備案', directive: '優先推薦純室內、地下街、美術館、溫室或有屋簷連通的避雨去處，避開露天戶外點' },
{ id: 'quick40', svg: 'zap', label: '40分鐘快閃', directive: '限步行 5 分鐘內、免排長隊、點餐或參觀流暢，適合 40 分鐘內快速補給或小歇' },
{ id: 'late', svg: 'moon', label: '宵夜與小酌', directive: '鎖定晚間至深夜仍營業、最後點餐來得及入座的在地餐館、拉麵、咖啡或質感酒吧' },
{ id: 'solo', svg: 'user', label: '一人安靜獨處', directive: '優先吧台座位、氣氛沉靜不吵雜、單人入座毫無壓力的安靜咖啡館或餐酒館' },
{ id: 'photo', svg: 'camera', label: '順光好拍窗口', directive: '結合當下時段與日落光線角度，推薦具建築美學、自然光影或街景視野的質感去處' }
];
function getAiContextPillObj(id) {
return AI_CONTEXT_PILLS.find(c => c.id === id) || null;
}
function normalizeSheetTabId(tab) {
if (tab === 'ai') return 'ai';
if (tab === 'nearby' || tab === 'pocket' || tab === 'radar') return 'nearby';
return 'overview';
}
function setSheetExploreTab(tab) {
hapticTick(6);
sheetExploreTab = normalizeSheetTabId(tab);
if (sheetExploreTab === 'ai' && currentSheetPayload && !lastGeminiRecs.length && geminiRuntimeStatus.state !== 'loading') {
const coordsInfo = resolveContextCoords(currentSheetPayload);
const cachedHit = lookupGeminiCacheForContext(currentSheetPayload, coordsInfo, aiIntentFilter, aiContextFilter);
if (cachedHit) {
lastGeminiRecs = cachedHit.items;
lastGeminiPoolExtras = Array.isArray(cachedHit.poolExtras) ? cachedHit.poolExtras : [];
geminiRuntimeStatus = {
state: 'ready',
providerUsed: cachedHit.providerUsed || getActiveAiInfo().provider,
modelUsed: cachedHit.modelUsed,
latencySec: cachedHit.latencySec,
errorMsg: '',
grounded: cachedHit.grounded,
promotedFrom: ''
};
}
}
refreshSheetRecSection();
}
function setAiIntentFilter(intent) {
hapticTick(6);
aiIntentFilter = intent;
if (!currentSheetPayload) return;
const coordsInfo = resolveContextCoords(currentSheetPayload);
const cachedHit = lookupGeminiCacheForContext(currentSheetPayload, coordsInfo, aiIntentFilter, aiContextFilter);
if (cachedHit) {
lastGeminiRecs = cachedHit.items;
lastGeminiPoolExtras = Array.isArray(cachedHit.poolExtras) ? cachedHit.poolExtras : [];
geminiRuntimeStatus = {
state: 'ready',
providerUsed: cachedHit.providerUsed || getActiveAiInfo().provider,
modelUsed: cachedHit.modelUsed,
latencySec: cachedHit.latencySec,
errorMsg: '',
grounded: cachedHit.grounded,
promotedFrom: ''
};
} else {
lastGeminiRecs = [];
lastGeminiPoolExtras = [];
if (geminiRuntimeStatus.state !== 'loading') {
geminiRuntimeStatus = { state: 'idle', providerUsed: getActiveAiInfo().provider, modelUsed: '', latencySec: '', errorMsg: '', grounded: false, promotedFrom: '' };
}
}
refreshSheetRecSection();
}
function toggleAiContextPill(ctxId) {
hapticTick(8);
aiContextFilter = (aiContextFilter === ctxId) ? '' : ctxId;
if (!currentSheetPayload) return;
const coordsInfo = resolveContextCoords(currentSheetPayload);
const cachedHit = lookupGeminiCacheForContext(currentSheetPayload, coordsInfo, aiIntentFilter, aiContextFilter);
if (cachedHit) {
lastGeminiRecs = cachedHit.items;
lastGeminiPoolExtras = Array.isArray(cachedHit.poolExtras) ? cachedHit.poolExtras : [];
geminiRuntimeStatus = {
state: 'ready',
providerUsed: cachedHit.providerUsed || getActiveAiInfo().provider,
modelUsed: cachedHit.modelUsed,
latencySec: cachedHit.latencySec,
errorMsg: '',
grounded: cachedHit.grounded,
promotedFrom: ''
};
refreshSheetRecSection();
return;
}
lastGeminiRecs = [];
lastGeminiPoolExtras = [];
const aiInfo = getActiveAiInfo();
if (aiContextFilter && aiInfo.hasKey && geminiRuntimeStatus.state !== 'loading') {
sheetExploreTab = 'ai';
triggerGeminiCollaborativePipeline(sheetRenderNonce, false);
return;
}
if (geminiRuntimeStatus.state !== 'loading') {
geminiRuntimeStatus = { state: 'idle', providerUsed: aiInfo.provider, modelUsed: '', latencySec: '', errorMsg: '', grounded: false, promotedFrom: '' };
}
refreshSheetRecSection();
}
function manualTriggerGeminiCollab(refreshBatch = false) {
const aiInfo = getActiveAiInfo();
if (!aiInfo.hasKey) {
openGeminiSettingsSheet();
return;
}
if (geminiRuntimeStatus.state === 'loading') return;
hapticTick(10);
sheetExploreTab = 'ai';
if (refreshBatch && lastGeminiRecs.length) {
lastGeminiRecs.forEach(item => {
if (item.name && !aiSessionExcluded.includes(item.name)) {
aiSessionExcluded.push(item.name);
}
});
}
triggerGeminiCollaborativePipeline(sheetRenderNonce, true);
}
let aiElapsedTimerId = null;
let aiActiveAbortController = null;
function stopAiElapsedTimer() {
if (aiElapsedTimerId) {
clearInterval(aiElapsedTimerId);
aiElapsedTimerId = null;
}
}
function cancelGeminiCollab() {
hapticTick(8);
if (aiActiveAbortController) {
try { aiActiveAbortController.abort(); } catch (e) {}
aiActiveAbortController = null;
}
if (sheetAiBriefAbort) {
try { sheetAiBriefAbort.abort(); } catch (e) {}
sheetAiBriefAbort = null;
}
sheetAiBriefNonce++;
stopAiElapsedTimer();
sheetRenderNonce++;
geminiRuntimeStatus = {
state: 'idle',
modelUsed: '',
latencySec: '',
errorMsg: '',
grounded: false,
promotedFrom: '',
retrying: false,
startedAt: 0,
traceLogs: []
};
refreshSheetRecSection();
showNativeToast('已取消此次 AI 查詢');
}
function renderAiTraceFeedHtml(logs) {
if (!Array.isArray(logs) || !logs.length) return '';
return logs.map((entry, idx) => {
const isLast = idx === logs.length - 1;
const cls = entry.level || (isLast ? 'active' : '');
return `
<div class="ai-trace-row ${cls}">
<span class="ai-trace-dot"></span>
<span class="ai-trace-t tabular-nums">${entry.sec}s</span>
<span class="ai-trace-msg">${entry.msg}</span>
</div>`;
}).join('');
}
function pushAiLiveTrace(nonce, msg, level = 'active', isRetrying = false) {
if (nonce !== sheetRenderNonce) return;
const t0 = geminiRuntimeStatus.startedAt || performance.now();
const sec = ((performance.now() - t0) / 1000).toFixed(1);
const logs = Array.isArray(geminiRuntimeStatus.traceLogs) ? geminiRuntimeStatus.traceLogs : [];
logs.forEach(item => { if (item.level === 'active') item.level = ''; });
logs.push({ sec, msg, level });
geminiRuntimeStatus.traceLogs = logs.slice(-8);
geminiRuntimeStatus.progressNote = msg;
if (isRetrying) geminiRuntimeStatus.retrying = true;
const cardEl = document.getElementById('ai-loading-card');
if (cardEl) cardEl.classList.toggle('is-retrying', Boolean(geminiRuntimeStatus.retrying));
const titleEl = document.getElementById('ai-loading-title');
if (titleEl) titleEl.innerText = geminiRuntimeStatus.retrying ? '偵測異常・自動切換重試中' : 'AI 正在為你嚴選周邊';
const feedEl = document.getElementById('ai-trace-feed');
if (feedEl) {
feedEl.innerHTML = renderAiTraceFeedHtml(geminiRuntimeStatus.traceLogs);
feedEl.scrollTop = feedEl.scrollHeight;
}
}
async function triggerGeminiCollaborativePipeline(nonce, forceBypassCache = false) {
const aiInfo = getActiveAiInfo();
if (!aiInfo.hasKey || !currentSheetPayload) return;
const coordsInfo = resolveContextCoords(currentSheetPayload);
stopAiElapsedTimer();
if (aiActiveAbortController) {
try { aiActiveAbortController.abort(); } catch (e) {}
}
aiActiveAbortController = new AbortController();
const startedAt = performance.now();
geminiRuntimeStatus = {
state: 'loading',
providerUsed: aiInfo.provider,
modelUsed: aiInfo.activeModel || 'auto',
latencySec: '',
errorMsg: '',
grounded: false,
promotedFrom: '',
retrying: false,
startedAt,
progressNote: '初始化連線...',
traceLogs: [{ sec: '0.0', msg: `準備查詢「${coordsInfo.label}」周邊（${aiIntentFilter}${getAiContextPillObj(aiContextFilter) ? ` · ${getAiContextPillObj(aiContextFilter).label}` : ''}）...`, level: 'active' }]
};
refreshSheetRecSection();
aiElapsedTimerId = setInterval(() => {
if (nonce !== sheetRenderNonce || geminiRuntimeStatus.state !== 'loading') {
stopAiElapsedTimer();
return;
}
const timerEl = document.getElementById('ai-elapsed-timer');
if (timerEl) {
timerEl.innerText = `${((performance.now() - startedAt) / 1000).toFixed(1)}s`;
}
}, 100);
try {
const aiRecs = await runGeminiCollaborativeRecs(
currentSheetPayload,
coordsInfo,
lastLiveWeather,
forceBypassCache,
(msg, level, isRetrying) => pushAiLiveTrace(nonce, msg, level, isRetrying),
aiActiveAbortController.signal
);
if (nonce !== sheetRenderNonce) return;
stopAiElapsedTimer();
lastGeminiRecs = aiRecs || [];
} catch (err) {
if (nonce !== sheetRenderNonce) return;
stopAiElapsedTimer();
if (err && err.name === 'UserCancelled') return;
geminiRuntimeStatus = {
...geminiRuntimeStatus,
state: 'error',
errorMsg: err.message || 'AI 請求失敗'
};
} finally {
if (nonce === sheetRenderNonce) {
stopAiElapsedTimer();
aiActiveAbortController = null;
}
}
if (nonce === sheetRenderNonce) refreshSheetRecSection();
}
function onAiCarouselScroll(el) {
if (!el) return;
const card = el.querySelector('.ai-deck-card');
if (!card) return;
const step = card.offsetWidth + 10;
const idx = Math.max(0, Math.min(lastGeminiRecs.length - 1, Math.round(el.scrollLeft / step)));
const dots = document.querySelectorAll('#ai-carousel-dots .ai-dot');
dots.forEach((d, i) => d.classList.toggle('active', i === idx));
const counter = document.getElementById('ai-carousel-counter');
if (counter) counter.innerText = `${idx + 1} / ${lastGeminiRecs.length}`;
}
function saveAiRecToPocket(idx, event) {
if (event) event.stopPropagation();
const item = lastGeminiRecs[idx];
if (!item || !globalData) return;
hapticTick(10);
if (!Array.isArray(globalData.poi_database)) globalData.poi_database = [];
const exists = globalData.poi_database.some(p => String(p.name || '').toLowerCase() === item.name.toLowerCase());
if (!exists) {
const newPoi = {
area: item.areaHint || (currentSheetPayload && currentSheetPayload.area) || '✨ AI 嚴選',
tag: item.tag || '在地美食',
name: item.name,
lat: item.lat,
lon: item.lon,
hours: item.hours || '',
price: item.priceRange || '',
reservation: item.reservation || '',
instagram: item.instagram || '',
map_url: item.mapUrl || '',
signature: item.signature || item.keyPointText || '',
desc: item.proTip || item.whyText || '',
highlights: Array.isArray(item.vibeTags) && item.vibeTags.length ? item.vibeTags : ['AI 嚴選']
};
globalData.poi_database.unshift(newPoi);
initPOI(globalData.poi_database);
}
const favKey = `poi::${item.name}`;
if (!isFavItem(favKey)) {
toggleFavItem(favKey, 'poi');
}
recordTasteFeedback({ name: item.name, category: item.tag || '', typeDisplay: item.tag || '', enriched: { tags: item.vibeTags || [] } }, 'like');
showNativeToast(`★ 已收進本趟口袋並學習偏好：${item.name}`);
refreshSheetRecSection();
}
function renderAiDeckPaneHtml(coordsInfo) {
const aiInfo = getActiveAiInfo();
const intents = [
{ id: '全部', svg: 'sparkle', label: '全部' },
{ id: '精品咖啡', svg: 'coffee', label: '咖啡' },
{ id: '在地美食', svg: 'utensils', label: '美食' },
{ id: '酒吧小酌', svg: 'wine', label: '小酌' },
{ id: '景點建築', svg: 'landmark', label: '景點' }
];
const activeCtxObj = getAiContextPillObj(aiContextFilter);
const intentBarHtml = `
<div class="ai-panel-bar">
<div class="ai-intent-row">
${intents.map(it => `<button type="button" class="ai-intent-chip ${aiIntentFilter === it.id ? 'active' : ''}" onclick="setAiIntentFilter('${it.id}')">${uiSvg(it.svg)}<span>${it.label}</span></button>`).join('')}
</div>
<button type="button" class="ai-gear-btn" onclick="openGeminiSettingsSheet()" title="切換 AI 引擎設定" aria-label="AI 引擎設定">${uiSvg('sliders')}</button>
</div>
<div class="ai-context-wrap" aria-label="情境快選">
${AI_CONTEXT_PILLS.map(cp => `<button type="button" class="ai-ctx-pill ${aiContextFilter === cp.id ? 'active' : ''}" onclick="toggleAiContextPill('${cp.id}')">${uiSvg(cp.svg || 'sparkle')}<span>${cp.label}</span></button>`).join('')}
</div>`;
if (!aiInfo.hasKey) {
return `
${intentBarHtml}
<div class="ai-launch-card">
<div class="ai-launch-title">✨ 啟用 AI 隨行顧問</div>
<div class="ai-launch-sub">支援 <strong>Google Gemini</strong> 或 <strong>ChatGPT (OpenAI)</strong> 自由切換（API Key 僅存於這支手機，絕不上傳），針對「<strong>${coordsInfo.label}</strong>」當下時段與天氣產出含價位、營業與訂位攻略的口袋卡。</div>
<button type="button" class="sheet-tool-btn primary" style="width:100%; justify-content:center; border-radius:11px; padding:10px;" onclick="openGeminiSettingsSheet()">🔑 綁定 Gemini 或 ChatGPT Key</button>
</div>`;
}
if (geminiRuntimeStatus.state === 'loading') {
const elapsedStr = geminiRuntimeStatus.startedAt
? `${((performance.now() - geminiRuntimeStatus.startedAt) / 1000).toFixed(1)}s`
: '0.0s';
return `
${intentBarHtml}
<div id="ai-loading-card" class="ai-skeleton-card ${geminiRuntimeStatus.retrying ? 'is-retrying' : ''}">
<div class="ai-progress-track"><div class="ai-progress-bar"></div></div>
<div class="ai-live-head">
<div class="ai-live-status-left">
<span class="ai-spinner"></span>
<span id="ai-loading-title" class="ai-live-title">${geminiRuntimeStatus.retrying ? '偵測異常・自動切換重試中' : 'AI 正在為你嚴選周邊'}</span>
</div>
<div class="ai-live-meta-right">
<span id="ai-elapsed-timer" class="ai-timer-pill tabular-nums">${elapsedStr}</span>
<button type="button" class="ai-cancel-btn" onclick="cancelGeminiCollab()">取消</button>
</div>
</div>
<div id="ai-trace-feed" class="ai-trace-feed">${renderAiTraceFeedHtml(geminiRuntimeStatus.traceLogs)}</div>
<div style="display:flex; flex-direction:column; gap:7px; opacity:0.65;">
<div class="skel-line" style="width:58%; height:13px;"></div>
<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
<div class="skel-line" style="height:22px;"></div>
<div class="skel-line" style="height:22px;"></div>
</div>
<div class="skel-line" style="width:82%;"></div>
</div>
</div>`;
}
if (geminiRuntimeStatus.state === 'error' && geminiRuntimeStatus.errorMsg) {
const errMsgStr = String(geminiRuntimeStatus.errorMsg || '');
const mapQMap = { '精品咖啡': 'specialty coffee', '在地美食': 'restaurant', '酒吧小酌': 'bar izakaya', '景點建築': 'attractions', '全部': 'food coffee' };
const directMapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(mapQMap[aiIntentFilter] || 'restaurant')}/@${coordsInfo.lat.toFixed(5)},${coordsInfo.lon.toFixed(5)},16z`;
if (errMsgStr === 'PLACES_KEY_NEEDED') {
return `
${intentBarHtml}
<div class="ai-launch-card">
<div class="ai-launch-title">🛡️ 防瞎編保護：需先綁定個人 Google Places Key</div>
<div class="ai-launch-sub">免費 Gemini 無法聯網查店，為避免 AI 憑空捏造不存在的幽靈店家，已停用離線盲猜。請綁定<strong>你自己的 Google Places API (New) Key</strong>（各用各的免費額度，附每日上限 $0 防爆表教學），或直接開啟 Google Maps 雷達：</div>
<div class="ai-launch-actions" style="margin-bottom:7px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="openGeminiSettingsSheet('places')">🔑 綁定個人 Places Key</button>
<a href="guide.html#step-5" target="_blank" rel="noopener" class="sheet-tool-btn" style="border-radius:11px; padding:10px 12px; text-decoration:none;">📖 $0 教學</a>
</div>
<a href="${directMapsUrl}" target="_blank" rel="noopener" class="sheet-tool-btn" style="width:100%; justify-content:center; border-radius:11px; padding:9px; text-decoration:none;">${uiSvg('nav')}<span>先用 Google Maps 實地雷達看周邊</span></a>
</div>`;
}
if (errMsgStr.startsWith('PLACES_DAILY_GUARD:')) {
const stat = errMsgStr.split(':')[1] || '';
return `
${intentBarHtml}
<div class="ai-launch-card">
<div class="ai-launch-title">🛡️ 本機免費額度保護已觸發（今日 ${escapeHtmlInline(stat)} 次）</div>
<div class="ai-launch-sub">已達你設定的每日 Places 呼叫上限，自動暫停以避免意外超額收費。你可以直接改用免費的 Google Maps 雷達，或到設定微調上限：</div>
<div class="ai-launch-actions">
<a href="${directMapsUrl}" target="_blank" rel="noopener" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px; text-decoration:none;">${uiSvg('nav')}<span>Google Maps 實地雷達</span></a>
<button type="button" class="sheet-tool-btn" style="border-radius:11px; padding:10px 12px;" onclick="openGeminiSettingsSheet('places')">⚙️ 額度設定</button>
</div>
</div>`;
}
return `
${intentBarHtml}
<div class="live-status-strip closed" style="margin-bottom:8px;">⚠️ ${escapeHtmlInline(errMsgStr)}</div>
<div class="ai-launch-actions">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:9px;" onclick="manualTriggerGeminiCollab(false)">↻ 重新嚴選</button>
<button type="button" class="sheet-tool-btn" style="border-radius:11px; padding:9px 12px;" onclick="setSheetExploreTab('nearby')">🗺️ 改用地圖雷達</button>
</div>`;
}
if (!lastGeminiRecs.length) {
const activeModelLabel = `${aiInfo.label} · ${shortModelDisplayName(aiInfo.activeModel || '自動路由')}`;
return `
${intentBarHtml}
<div class="ai-launch-card">
<div class="ai-launch-head">
<div class="ai-launch-title">嚴選「${escapeHtmlInline(coordsInfo.label)}」周邊${aiIntentFilter === '全部' ? '去處' : aiIntentFilter}${activeCtxObj ? ` · ${activeCtxObj.label}` : ''}</div>
<button type="button" class="ai-engine-tag" onclick="openGeminiSettingsSheet()">${escapeHtmlInline(aiInfo.label)}</button>
</div>
<div class="ai-launch-sub">${aiInfo.cfg.placesApiKey
? `架構 A 已就緒：先從 <strong>Google Places 實店庫</strong>抓真實營業店家，再由 ${escapeHtmlInline(aiInfo.label)}（${escapeHtmlInline(shortModelDisplayName(aiInfo.activeModel || '自動'))}）依當下情境嚴選 3 間。`
: `尚未綁定個人 Google Places Key（建議綁定以 100% 杜絕 AI 憑空捏造店家，各用各的免費額度）。`}</div>
<div class="ai-launch-actions">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:12px; padding:11px;" onclick="manualTriggerGeminiCollab(false)">${uiSvg('sparkle')}<span>${aiInfo.cfg.placesApiKey ? '開始實店嚴選 (3 間)' : '開始嚴選'}</span></button>
${!aiInfo.cfg.placesApiKey ? `<button type="button" class="sheet-tool-btn" style="border-radius:12px; padding:11px 12px;" onclick="openGeminiSettingsSheet('places')">📍 綁 Places</button>` : ''}
</div>
</div>`;
}
const healBannerHtml = geminiRuntimeStatus.promotedFrom
? `<div class="ai-heal-banner">🛡️ 已自動避開異常模型（${shortModelDisplayName(geminiRuntimeStatus.promotedFrom)}），並將 <strong>${shortModelDisplayName(geminiRuntimeStatus.modelUsed)}</strong> 扶正為主力模型。</div>`
: '';
const total = lastGeminiRecs.length;
const cardsHtml = lastGeminiRecs.map((r, idx) => {
const cat = r.catBadge || { icon: '📍', label: r.tag || '精選', cls: 'rec-cat-other' };
const navUrl = r.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.name)}`;
const igDirect = buildInstagramDirectLink(r.instagram || '', r.name);
const isSaved = isFavItem(`poi::${r.name}`);
const locBits = [r.areaHint, r.customEtaLabel].filter(Boolean).join(' · ');
const specs = [];
if (r.priceRange) specs.push({ k: '💳 價位預算', v: r.priceRange, full: false });
if (r.hours) specs.push({ k: '🕒 營業／公休', v: r.hours, full: !r.priceRange || r.hours.length > 18 });
if (r.reservation) specs.push({ k: '📌 訂位／排隊攻略', v: r.reservation, full: true });
const specsHtml = specs.length ? `
<div class="ai-deck-specs tabular-nums">
${specs.map(sp => `<div class="ai-spec ${sp.full ? 'full' : ''}"><span class="ai-spec-k">${sp.k}</span><span class="ai-spec-v">${sp.v}</span></div>`).join('')}
</div>` : '';
const tagsArr = Array.isArray(r.vibeTags) ? r.vibeTags.slice(0, 3) : [];
const tagsHtml = tagsArr.length ? `<div class="ai-deck-tags">${tagsArr.map(t => `<span class="ai-deck-tag"># ${t}</span>`).join('')}</div>` : '';
return `
<article class="ai-deck-card ${r.grounded ? 'is-grounded' : ''}">
<div class="ai-deck-top">
<div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap; min-width:0;">
<span class="rec-cat-badge ${cat.cls}">${cat.icon} ${cat.label}</span>
${r.grounded ? `<span class="ai-dec-verified-pill">${uiSvg('check')}<span>${r.verifiedSource === 'gplaces' ? 'Google 實測' : '聯網驗證'}</span></span>` : ''}
${typeof r.rating === 'number' ? `<span class="gplace-rating-pill tabular-nums">★ ${r.rating.toFixed(1)}${r.ratingCount ? ` (${r.ratingCount})` : ''}</span>` : ''}
${r.openNow === true ? '<span class="gplace-open-pill is-open">營業中</span>' : (r.openNow === false ? '<span class="gplace-open-pill is-closed">休息中</span>' : '')}
</div>
<span class="ai-deck-idx tabular-nums">${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span>
</div>
<div class="ai-deck-name">${escapeHtmlInline(r.name)}</div>
${locBits ? `<div class="ai-deck-loc">📍 ${locBits}</div>` : ''}
${specsHtml}
${r.signature ? `<div class="ai-deck-sig">★ 必點／看點｜${r.signature}</div>` : ''}
${r.proTip ? `<div class="ai-deck-tip">${r.proTip}</div>` : ''}
${tagsHtml}
<div class="ai-deck-foot cols-4">
<a href="${sanitizeSafeUrl(navUrl)}" target="_blank" rel="noopener" class="ai-act-btn primary">${uiSvg('nav')}<span>地圖</span></a>
<a href="https://www.google.com/search?q=${encodeURIComponent(`${r.name} ${r.areaHint || ''}`.trim())}" target="_blank" rel="noopener" class="ai-act-btn">${uiSvg('search')}<span>Google</span></a>
<a href="${igDirect.url}" target="_blank" rel="noopener" class="ai-act-btn ig">${uiSvg('instagram')}<span>IG</span></a>
<button type="button" class="ai-act-btn ${isSaved ? 'saved' : ''}" onclick="saveAiRecToPocket(${idx}, event)">${isSaved ? '✓ 已收' : '＋ 收藏'}</button>
</div>
</article>`;
}).join('');
return `
${intentBarHtml}
${healBannerHtml}
<div class="ai-meta-bar tabular-nums">
<span class="ai-meta-left">${geminiRuntimeStatus.verifiedSource === 'gplaces' ? 'Google Places × ' : ''}${(geminiRuntimeStatus.providerUsed === 'openai' ? 'ChatGPT' : 'Gemini')} · ${shortModelDisplayName(geminiRuntimeStatus.modelUsed)} · ${geminiRuntimeStatus.latencySec}s${geminiRuntimeStatus.grounded ? (geminiRuntimeStatus.verifiedSource === 'gplaces' ? ' · ✓ 實店鎖定' : ' · ✓ 聯網驗證') : ''}</span>
<div class="ai-meta-right">
<button type="button" class="gemini-pill-btn active" onclick="manualTriggerGeminiCollab(true)">↻ 換一批</button>
</div>
</div>
<div class="ai-carousel" id="ai-carousel-track" onscroll="onAiCarouselScroll(this)">
${cardsHtml}
</div>
<div class="ai-carousel-nav">
<div class="ai-dots" id="ai-carousel-dots">
${lastGeminiRecs.map((_, i) => `<span class="ai-dot ${i === 0 ? 'active' : ''}"></span>`).join('')}
</div>
<span class="ai-swipe-hint tabular-nums"><span id="ai-carousel-counter">1 / ${total}</span> · 左右滑動切換</span>
</div>
<div class="ai-caution-foot" style="margin-top:4px;">✨ 實店資料 × 本機演算法 × AI 策展 · 價位、公休與現場排隊請點「地圖」確認最新公告</div>
${Array.isArray(lastGeminiPoolExtras) && lastGeminiPoolExtras.length ? `
<details class="pool-extras-acc">
<summary>
<span>📍 查看同區其餘 <strong>${lastGeminiPoolExtras.length}</strong> 間 Google 實測好店（0 額度）</span>
<span class="pool-extras-chev">${uiSvg('chevronDown')}</span>
</summary>
<div class="pool-extras-list">
${lastGeminiPoolExtras.map(ex => {
const isSavedEx = isFavItem(`poi::${ex.name}`) || isFavItem(`theme::${ex.name}`);
const subLine = [ex.typeDisplay, ex.eta, ex.priceRange].filter(Boolean).join(' · ');
return `
<div class="pool-extra-row">
<div class="pool-extra-main">
<div class="pool-extra-name">${escapeHtmlInline(ex.name)}</div>
<div class="radar-pool-pills tabular-nums">
${typeof ex.rating === 'number' ? `<span class="gplace-rating-pill">★ ${ex.rating.toFixed(1)}${ex.ratingCount ? ` (${ex.ratingCount})` : ''}</span>` : ''}
${ex.openNow === true ? '<span class="gplace-open-pill is-open">營業中</span>' : (ex.openNow === false ? '<span class="gplace-open-pill is-closed">休息中</span>' : '')}
</div>
${subLine ? `<div class="pool-extra-sub">${escapeHtmlInline(subLine)}</div>` : ''}
</div>
<div class="pool-extra-acts">
<button type="button" class="pool-extra-btn ${isSavedEx ? 'saved' : ''}" onclick="promoteRadarPlaceToPocket('${escapeJsQuote(ex.placeId)}', '', event)">${isSavedEx ? '✓' : '＋口袋'}</button>
<a href="${sanitizeSafeUrl(ex.mapUrl)}" target="_blank" rel="noopener" class="tl-map-icon" aria-label="地圖">${uiSvg('nav')}</a>
</div>
</div>`;
}).join('')}
</div>
</details>
` : ''}
`;
}
function renderGoogleRadarPaneHtml(coordsInfo) {
const lat = coordsInfo.lat.toFixed(5);
const lon = coordsInfo.lon.toFixed(5);
const zoom = coordsInfo.mode === 'bike' ? 14 : 16;
const radarCats = [
{ svg: 'coffee', title: '周邊精品咖啡', sub: '手沖・自家烘焙', q: 'specialty coffee' },
{ svg: 'utensils', title: '周邊在地美食', sub: '餐館・高評價料理', q: 'restaurant' },
{ svg: 'wine', title: '周邊精釀酒吧', sub: '小酒館・精釀吧', q: 'craft beer bar' },
{ svg: 'cake', title: '周邊甜點烘焙', sub: '麵包坊・伴手禮', q: 'bakery dessert' }
];
return `
<div class="section-kicker" style="padding-top:2px;">
<span class="section-kicker-title">Google Maps 現地雷達（${escapeHtmlInline(coordsInfo.label)}）</span>
</div>
<div class="radar-grid">
${radarCats.map(c => `
<a href="https://www.google.com/maps/search/${encodeURIComponent(c.q)}/@${lat},${lon},${zoom}z" target="_blank" rel="noopener" class="radar-card">
<span class="radar-ico-box">${uiSvg(c.svg)}</span>
<span class="radar-text-col">
<span class="radar-card-title">${c.title}</span>
<span class="radar-card-sub">${c.sub}</span>
</span>
</a>
`).join('')}
</div>
`;
}
function describeSpotWeather(w) {
if (!w) return null;
const code = typeof w.weatherCode === 'number' ? w.weatherCode : -1;
let cond = '即時氣象', svg = 'cloudSun', iconTone = 'tone-neutral';
if (code === 0) { cond = '晴朗'; svg = 'sun'; iconTone = ''; }
else if (code >= 1 && code <= 2) { cond = '多雲時晴'; svg = 'cloudSun'; iconTone = ''; }
else if (code === 3) { cond = '陰天'; svg = 'cloud'; iconTone = 'tone-neutral'; }
else if (code >= 45 && code <= 48) { cond = '有霧'; svg = 'cloud'; iconTone = 'tone-neutral'; }
else if (code >= 51 && code <= 57) { cond = '毛毛雨'; svg = 'cloudRain'; iconTone = 'tone-rain'; }
else if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) { cond = '有雨'; svg = 'cloudRain'; iconTone = 'tone-rain'; }
else if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) { cond = '降雪'; svg = 'cloudSnow'; iconTone = 'tone-rain'; }
else if (code >= 95) { cond = '雷陣雨'; svg = 'cloudLightning'; iconTone = 'tone-rain'; }
else if (typeof w.rainProb === 'number' && w.rainProb >= 60) { cond = '容易下雨'; svg = 'cloudRain'; iconTone = 'tone-rain'; }
let windDesc = '微風', isWindy = false;
if (typeof w.windKmh === 'number') {
if (w.windKmh >= 28) { windDesc = '強風'; isWindy = true; }
else if (w.windKmh >= 18) { windDesc = '風偏強'; isWindy = true; }
else if (w.windKmh >= 10) { windDesc = '和風'; }
else { windDesc = '微風'; }
}
const isRainy = (typeof w.rainProb === 'number' && w.rainProb >= 50) || iconTone === 'tone-rain';
const isCold = typeof w.temp === 'number' && w.temp <= 10;
let advice = { text: '天候舒適好走', tone: '' };
if (isRainy && isWindy) advice = { text: '帶傘・注意防風', tone: 'tone-warn' };
else if (isRainy) advice = { text: '建議攜帶雨具', tone: 'tone-rain' };
else if (isCold && isWindy) advice = { text: '體感偏冷・防風', tone: 'tone-cool' };
else if (isCold) advice = { text: '氣溫偏低・保暖', tone: 'tone-cool' };
else if (isWindy) advice = { text: '風勢偏強・防風', tone: 'tone-warn' };
return { cond, svg, iconTone, windDesc, isWindy, isRainy, advice };
}
function renderSpotWeatherCardHtml(w) {
if (!w) {
return `
<div class="wx-strip-card">
<div class="wx-strip-left">
<div class="wx-strip-ico tone-neutral">${uiSvg('cloudSun')}</div>
<div class="wx-strip-main">
<div class="wx-strip-line1"><span class="wx-strip-cond">讀取當地即時氣象中...</span></div>
</div>
</div>
</div>`;
}
const info = describeSpotWeather(w);
const tempStr = w.temp !== null ? `${w.temp}°C` : '--';
const feelsStr = w.feelsLike !== null ? `體感 ${w.feelsLike}°C` : '';
const rainStr = w.rainProb !== null ? `${w.rainProb}%` : '--';
const windSub = w.windKmh !== null ? `${w.windKmh} km/h` : '';
const sunsetStr = w.sunset || '--:--';
return `
<div class="wx-strip-card tabular-nums">
<div class="wx-strip-left">
<div class="wx-strip-ico ${info.iconTone}">${uiSvg(info.svg)}</div>
<div class="wx-strip-main">
<div class="wx-strip-line1">
<span class="wx-strip-temp">${tempStr}</span>
<span class="wx-strip-cond">${info.cond}</span>
${feelsStr ? `<span class="wx-strip-feels">· ${feelsStr}</span>` : ''}
</div>
<div class="wx-strip-line2">
<span>降雨 <strong class="${info.isRainy ? 'is-rain' : ''}">${rainStr}</strong></span>
<span><strong class="${info.isWindy ? 'is-windy' : ''}">${info.windDesc}</strong>${windSub ? ` ${windSub}` : ''}</span>
<span>日落 <strong>${sunsetStr}</strong></span>
</div>
</div>
</div>
<span class="wx-advice-pill ${info.advice.tone}">${info.advice.text}</span>
</div>`;
}
function renderSheetOverviewPaneHtml(payload, coordsInfo) {
const isLiveGpsMode = payload.kind === 'live_gps' || payload.kind === 'live_anchor';
const opStatus = isLiveGpsMode ? null : evaluateOperatingStatus(payload, coordsInfo);
const cleanOpText = opStatus
? opStatus.text.replace(/[✅🚨🕒]/g, '').replace(/\s*[|｜]\s*/g, ' · ').replace(/\s{2,}/g, ' ').trim()
: '';
const opStatusHtml = opStatus ? `
<div class="sheet-status-pill ${opStatus.level === 'closed' ? 'closed' : (opStatus.level === 'warn' ? 'warn' : '')}">
${uiSvg(opStatus.level === 'closed' || opStatus.level === 'warn' ? 'alert' : 'check')}
<span>${formatNoOrphanTextHtml(cleanOpText)}</span>
</div>` : '';
const detailParts = [];
if (payload.highlight) {
detailParts.push(`<div class="guide-highlight" style="margin-top:0; margin-bottom:6px; font-size:0.8rem;">★ ${formatNoOrphanTextHtml(payload.highlight)}</div>`);
}
if (Array.isArray(payload.detailFacts) && payload.detailFacts.length) {
detailParts.push(`
<div class="sheet-facts-grid tabular-nums">
${payload.detailFacts.map(fc => {
const cleanK = String(fc.k || '').replace(/^[^\u4e00-\u9fffA-Za-z]+/, '').trim();
return `
<div class="sheet-fact-item ${fc.full ? 'full' : ''}">
<span class="sheet-fact-k">${escapeHtmlInline(cleanK)}</span>
<span class="sheet-fact-v">${escapeHtmlInline(fc.v)}</span>
</div>`;
}).join('')}
</div>`);
}
if (payload.desc) {
detailParts.push(`<div class="sheet-body-text">${buildStructuredNoteBodyHtml(payload.desc)}</div>`);
}
if (Array.isArray(payload.photoNotes) && payload.photoNotes.length) {
detailParts.push(`
<div class="sheet-callout-row">
${uiSvg('camera')}
<div><strong class="sheet-callout-head">拍攝建議</strong>${payload.photoNotes.map(n => highlightQuotedSpots(n)).join('<br>')}</div>
</div>`);
}
if (payload.tips) {
detailParts.push(`
<div class="sheet-callout-row is-tip">
${uiSvg('sparkle')}
<div><strong class="sheet-callout-head">實戰貼士</strong>${highlightQuotedSpots(payload.tips)}</div>
</div>`);
}
const detailCardHtml = detailParts.length ? `
<div class="sheet-group-card">
${detailParts.join('')}
</div>` : '';
const wxCardHtml = `<div id="sheet-wx-card-slot">${renderSpotWeatherCardHtml(lastLiveWeather)}</div>`;
const lookupRes = isLiveGpsMode ? { entities: [], chips: [], activeEnt: null } : buildSmartLookupResult(payload, coordsInfo);
const showKwStrip = !isLiveGpsMode && lookupRes.entities.length > 1;
const aiInfo = getActiveAiInfo();
const extRightHtml = aiInfo.hasKey
? `<span>${escapeHtmlInline(coordsInfo.label)}</span>`
: `<button type="button" class="sheet-ext-key-link" onclick="openGeminiSettingsSheet()">綁 Key 啟用站內 AI ›</button>`;
const extCardHtml = (!isLiveGpsMode && (showKwStrip || lookupRes.chips.length)) ? `
<div class="sheet-group-card" style="margin-bottom:0;">
<div class="sheet-group-label"><span>即時情報與外部查詢</span>${extRightHtml}</div>
${showKwStrip ? `<div class="kw-strip" id="sheet-kw-strip">${renderKeywordStripHtml(lookupRes.entities)}</div>` : `<div class="kw-strip" id="sheet-kw-strip" style="display:none;"></div>`}
<div id="sheet-ai-brief-slot">${renderSheetAiBriefSlotHtml(payload, coordsInfo, lookupRes)}</div>
<div class="sheet-ext-row" id="sheet-query-chips">${renderSheetLookupChipsHtml(lookupRes.chips, sheetAiBriefState.status === 'error')}</div>
</div>` : '';
return `${opStatusHtml}${detailCardHtml}${wxCardHtml}${extCardHtml}`;
}
function renderSheetLookupChipsHtml(chips, highlightFallback = false) {
if (!Array.isArray(chips) || !chips.length) return '';
return chips.map(ch => {
const svgName = ch.cls === 'ig-direct' ? 'instagram' : (ch.cls === 'g-search' ? 'search' : (ch.cls === 'crowd' ? 'compass' : 'external'));
const cleanLabel = String(ch.label || '').replace(/^[^\u4e00-\u9fffA-Za-z@]+/, '').trim();
const fbCls = (highlightFallback && ch.cls === 'g-search') ? ' is-primary-fallback' : '';
return `<a href="${sanitizeSafeUrl(ch.url)}" target="_blank" rel="noopener" class="sheet-ext-chip ${ch.cls || ''}${fbCls}">${uiSvg(svgName)}<span>${escapeHtmlInline(cleanLabel)}</span></a>`;
}).join('');
}
function refreshSheetRecSection() {
if (!currentSheetPayload) return;
const coordsInfo = resolveContextCoords(currentSheetPayload);
const isLiveGpsMode = currentSheetPayload.kind === 'live_gps' || currentSheetPayload.kind === 'live_anchor';
const segBox = document.getElementById('sheet-explore-seg');
const stageBox = document.getElementById('sheet-pane-stage');
const pocketRecs = computeCuratedNearbyRecs(currentSheetPayload, coordsInfo);
if (isLiveGpsMode && sheetExploreTab === 'overview') {
sheetExploreTab = 'ai';
}
if (segBox) {
segBox.className = `sheet-nav-seg ${isLiveGpsMode ? 'cols-2' : ''}`;
segBox.innerHTML = isLiveGpsMode
? `
<button type="button" class="sheet-nav-btn ${sheetExploreTab === 'ai' ? 'active' : ''}" onclick="setSheetExploreTab('ai')">${uiSvg('sparkle')}<span>AI 嚴選</span></button>
<button type="button" class="sheet-nav-btn ${sheetExploreTab === 'nearby' ? 'active' : ''}" onclick="setSheetExploreTab('nearby')">${uiSvg('compass')}<span>周邊雷達${pocketRecs.length ? ` (${pocketRecs.length})` : ''}</span></button>`
: `
<button type="button" class="sheet-nav-btn ${sheetExploreTab === 'overview' ? 'active' : ''}" onclick="setSheetExploreTab('overview')">${uiSvg('info')}<span>概覽</span></button>
<button type="button" class="sheet-nav-btn ${sheetExploreTab === 'ai' ? 'active' : ''}" onclick="setSheetExploreTab('ai')">${uiSvg('sparkle')}<span>AI 嚴選</span></button>
<button type="button" class="sheet-nav-btn ${sheetExploreTab === 'nearby' ? 'active' : ''}" onclick="setSheetExploreTab('nearby')">${uiSvg('compass')}<span>周邊${pocketRecs.length ? ` (${pocketRecs.length})` : ''}</span></button>`;
}
if (!stageBox) return;
stageBox.scrollTop = 0;
if (sheetExploreTab === 'overview') {
stageBox.innerHTML = renderSheetOverviewPaneHtml(currentSheetPayload, coordsInfo);
return;
}
if (sheetExploreTab === 'ai') {
stageBox.innerHTML = renderAiDeckPaneHtml(coordsInfo);
return;
}
if (pocketRecs.length) {
const pocketHtml = `
<div class="section-kicker" style="padding-top:0;">
<span class="section-kicker-title">本趟順路口袋（依距離排序）</span>
<span class="section-kicker-meta">${pocketRecs.length} 處</span>
</div>
<div class="guide-group" style="margin-bottom:13px;">
${renderRecCardsHtml(pocketRecs)}
</div>`;
stageBox.innerHTML = `${pocketHtml}${renderGoogleRadarPaneHtml(coordsInfo)}`;
} else {
const emptyPocketHtml = `
<div class="nearby-empty-card">
<div class="nearby-empty-title">本趟口袋在「${escapeHtmlInline(coordsInfo.label)}」尚無相鄰收藏</div>
<div class="nearby-empty-sub">可直接點上方 Google Maps 雷達看即時評分，或交給 AI 嚴選步行圈內的私房咖啡與餐館。</div>
<button type="button" class="sheet-tool-btn primary" style="width:100%; justify-content:center; border-radius:11px; padding:10px;" onclick="setSheetExploreTab('ai')">${uiSvg('sparkle')}<span>前往 AI 嚴選此區去處</span></button>
</div>`;
stageBox.innerHTML = `${renderGoogleRadarPaneHtml(coordsInfo)}${emptyPocketHtml}`;
}
}
function openRecommendedItem(encodedJson) {
try {
const item = JSON.parse(decodeURIComponent(encodedJson));
if (item.kind === 'theme' && typeof item.themeIdx === 'number' && item.themeIdx >= 0) {
openThemeCardSheet(item.themeIdx, null);
return;
}
if (item.kind === 'poi') {
openPoiCardSheet(item.name, null);
return;
}
openItemActionSheet({
kind: 'ai_rec',
area: item.tag || 'AI 嚴選推薦',
lat: item.lat,
lon: item.lon,
hours: item.hours || '',
closed: item.closed || '',
instagram: item.instagram || '',
kicker: `✨ AI 嚴選 · ${item.tag || '周邊推薦'}`,
title: item.name,
mapUrl: item.mapUrl || ''
});
} catch (e) {}
}
let activeSearchEntityIdx = 0;
let customOverrideKeyword = '';
function extractMapUrlQuery(mapUrl) {
if (!mapUrl) return '';
try {
const u = new URL(mapUrl);
const raw = u.searchParams.get('query') || u.searchParams.get('q') || '';
return decodeURIComponent(raw.replace(/\+/g, ' ')).trim();
} catch (e) {
const m = String(mapUrl).match(/[?&](?:query|q)=([^&]+)/i);
if (!m) return '';
try { return decodeURIComponent(m[1].replace(/\+/g, ' ')).trim(); } catch (e2) { return m[1]; }
}
}
const ITIN_NOISE_PREFIX = /^(【已約】|【已安排】|返抵|抵達|前往|搭乘?|領取|異地還車|退房寄箱|退房寄放行李|退房|寄放行李|寄行李|寄箱|取行李|榮取行李|名站取行李|逆向先攻|南下段|北上中段|北上終段|晨間第一咖|晨間第二咖|晨湯醒神|週日晨間第一咖|市區收尾第二咖|步行\s*\d+\s*分返|名鐵赴|搭|返)[：:\s]*/;
const ITIN_NOISE_SUFFIX = /(第一咖|第二咖|收尾第二咖|高蛋白晚餐|高蛋白補給|豪華海鮮丼早餐|輕量早餐|免費早餐|免費海景早餐|溫泉放鬆|雙層溫泉舒緩|坐式早餐|手沖醒腦|早春賞梅|快拍|散策|單車精華線|異地還車|二選一|地景建築|池畔倒影|晨光木構|建築美學|寄行李|寄箱|退房寄放行李|領取運動型越野車|取單車|入境|報到|入住卸行李|入住|梳洗換裝|吃滿\s*\d+\s*分|延退專享|延退|斜陽登城|冬夜攝影|機棚見學|機場展望泡湯|展望泡湯|配生啤|平安夜晚餐|聖誕晚餐|小酌|泡湯)$/;
const GENERIC_TRANSIT_WORDS = new Set(['返抵京都', '京都站', '關西機場', '京都市區', '抵達', '出發', '午餐', '晚餐', '早餐', '退房', '寄箱', '寄行李', '取行李', '退房寄箱', '入住', '返台', '名站寄箱']);
function stripItineraryFluff(raw) {
let s = String(raw || '').trim();
s = s.replace(/約\s*[\d.–-]+\s*km/gi, '').replace(/[\d.]+\s*km/gi, '');
s = s.replace(/^[（(]|[）)]$/g, '').trim();
s = s.replace(/^[：:・\-—]+|[：:・\-—]+$/g, '').trim();
for (let i = 0; i < 3; i++) {
s = s.replace(ITIN_NOISE_PREFIX, '').trim();
s = s.replace(ITIN_NOISE_SUFFIX, '').trim();
}
s = s.replace(/(晚餐|午餐|早餐|咖啡廳|單車補給站)$/, '').trim();
return s;
}
function deriveCoreBrand(nameStr) {
const raw = String(nameStr || '').trim();
if (!raw) return '';
if (/^[A-Za-z0-9\s.'&\-éÉ]+$/.test(raw)) {
const stripped = raw
.replace(/\b(Kyoto|Tokyo|Osaka|Yokohama|Nagoya|Inuyama|Gifu|Centrair|Haneda|Takashima|Omi-?Hachiman|Omihachiman|Hikone|Makino|Ishiyama|Otsu|Bangkok|Prague|Budapest|Lisbon|Porto|Barcelona|Madrid|London|Seoul|Taipei|Station|Shichijo|Kawaramachi|Stand|Branch|Main Store|International Airport|Airport|Garden|Temple|Shrine)\b/gi, '')
.replace(/\s{2,}/g, ' ')
.trim();
if (stripped.length >= 4) return stripped;
const withCity = raw
.replace(/\b(Station|Shichijo|Kawaramachi|Stand|Branch|Main Store|International Airport|Airport)\b/gi, '')
.replace(/\s{2,}/g, ' ')
.trim();
return withCity || raw;
}
const cjkBrand = raw
.replace(/(京都駅前店|八條口店|京都七條店|京都七條|近江八幡本店|八幡堀店|高岳本店|燈籠橫丁店|名古屋榮店|本店|分店|站前店)$/, '')
.trim();
return cjkBrand.length >= 2 ? cjkBrand : raw;
}
const NON_PLACE_TASK_RE = /遠距上班|台北午休|午休|花大使|抵用金|折抵|補眠|免費早餐|免費海景早餐|靜音辦公|處理會議|吃滿|收尾工作|我現在所在位置|周邊此刻去處|目前\s*GPS|所在位置|台北\s*\d{1,2}:\d{2}|^\d{1,2}:\d{2}|Happy\s*Hour|下午茶/i;
function isValidPlaceTermForLookup(term) {
const s = String(term || '').trim();
if (!s || s.length < 2) return false;
if (GENERIC_TRANSIT_WORDS.has(s)) return false;
if (NON_PLACE_TASK_RE.test(s)) return false;
if (/^[¥￥$€£NT\d\s.,:：-]+$/.test(s)) return false;
return true;
}
function extractSmartEntities(ctx) {
const entities = [];
const seen = new Set();
function pushEntity(label, localTerm, brandTerm) {
const cleanLocal = String(localTerm || '').replace(/\s{2,}/g, ' ').trim();
const cleanBrand = String(brandTerm || cleanLocal).replace(/\s{2,}/g, ' ').trim();
const key = cleanLocal.toLowerCase();
if (!isValidPlaceTermForLookup(cleanLocal) || seen.has(key)) return;
seen.add(key);
entities.push({ label: label || cleanLocal, local: cleanLocal, brand: cleanBrand || cleanLocal });
}
const titleRaw = String(ctx.title || '').trim();
const descRaw = String(ctx.desc || '');
const combinedText = `${titleRaw} ${descRaw}`;
const mapQ = extractMapUrlQuery(ctx.mapUrl || ctx.map_url || '');
const cleanTitleMain = titleRaw.replace(/^(【已約】|【已安排】|【必去】)\s*/, '').trim();
const isCompoundTitle = /[×➔→＆&]|->/.test(cleanTitleMain);
const hasSpecificEventTitle = Boolean(
!isCompoundTitle && cleanTitleMain && isValidPlaceTermForLookup(cleanTitleMain) &&
(ctx.kind === 'theme' || /teamlab|光雕|點燈|聖誕|市集|ヨルノヨ|展覽|特展|酒廊|博物館|美術館|紀念館/i.test(cleanTitleMain))
);
if (hasSpecificEventTitle) {
pushEntity(cleanTitleMain, cleanTitleMain, deriveCoreBrand(cleanTitleMain));
}
if (mapQ && !/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(mapQ)) {
pushEntity(mapQ, mapQ, deriveCoreBrand(mapQ));
}
const pois = (globalData && globalData.poi_database) || [];
const themes = (globalData && globalData.theme_guide) || [];
[...pois, ...themes].forEach(item => {
const itemNameClean = String(item.name || '').replace(/[（(][^）)]*[）)]/g, '').trim();
if (itemNameClean.length >= 3 && (combinedText.includes(itemNameClean) || (titleRaw.length >= 3 && itemNameClean.includes(titleRaw)))) {
pushEntity(itemNameClean, itemNameClean, deriveCoreBrand(itemNameClean));
}
});
const quotedSpots = [...descRaw.matchAll(/[『「]([^』」]{2,26})[』」]/g)].map(m => m[1]);
quotedSpots.forEach(qs => pushEntity(qs, qs, deriveCoreBrand(qs)));
const bracketMatches = [...titleRaw.matchAll(/[（(]([^）)]+)[）)]/g)].map(m => m[1]);
const titleWithoutBrackets = titleRaw.replace(/[（(][^）)]*[）)]/g, ' ');
const rawSegments = [
...titleWithoutBrackets.split(/➔|→|->|×|＆|&|／|\//),
...bracketMatches.flatMap(b => b.split(/／|\/|、|＆|&/))
];
rawSegments.forEach(seg => {
const cleaned = stripItineraryFluff(seg);
if (!cleaned || cleaned.length < 2) return;
pushEntity(cleaned, cleaned, deriveCoreBrand(cleaned));
});
return entities;
}
function detectDestinationRegion(ctx, coordsInfo) {
const lat = coordsInfo && coordsInfo.lat;
const lon = coordsInfo && coordsInfo.lon;
if (typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon)) {
if (lat >= 24 && lat <= 46 && lon >= 122.5 && lon <= 146) return 'JP';
if (lat >= 21.5 && lat <= 25.5 && lon >= 119.3 && lon <= 122.2) return 'TW';
if (lat >= 22.1 && lat <= 22.6 && lon >= 113.4 && lon <= 114.5) return 'HK';
if (lat >= 33.0 && lat <= 38.7 && lon >= 124.5 && lon <= 131.5) return 'KR';
if (lat >= 5.5 && lat <= 20.5 && lon >= 97.3 && lon <= 105.7) return 'TH';
if (lat >= 0.8 && lat <= 7.5 && lon >= 99.5 && lon <= 119.5) return 'SG_MY';
if (lat >= -11 && lat <= 6 && lon >= 95 && lon <= 141) return 'ID';
if (lat >= 4.5 && lat <= 21 && lon >= 116 && lon <= 127) return 'PH';
if (lat >= 49.8 && lat <= 61 && lon >= -8.5 && lon <= 2.0) return 'UK';
if (lat >= 63 && lat <= 67 && lon >= -25 && lon <= -13) return 'IS';
if (lat >= 35 && lat <= 71 && lon >= -10 && lon <= 32) return 'EU';
if (lat >= 18 && lat <= 72 && lon >= -168 && lon <= -52) return 'US';
if (lat >= -48 && lat <= -10 && lon >= 112 && lon <= 179) return 'AU_NZ';
}
const cur = ((globalData && globalData.trip_meta && globalData.trip_meta.currency) || '').toLowerCase();
const curMap = {
jpy: 'JP', twd: 'TW', hkd: 'HK', krw: 'KR', thb: 'TH',
sgd: 'SG_MY', myr: 'SG_MY', idr: 'ID', php: 'PH',
gbp: 'UK', isk: 'IS',
eur: 'EU', czk: 'EU', huf: 'EU', chf: 'EU', nok: 'EU', sek: 'EU', dkk: 'EU', pln: 'EU',
usd: 'US', cad: 'US', aud: 'AU_NZ', nzd: 'AU_NZ'
};
return curMap[cur] || 'GLOBAL';
}
function detectJapanTransitUrl(hayText) {
const s = String(hayText || '').toLowerCase();
if (/東京|新宿|澀谷|銀座|橫濱|成田|羽田|jr東|山手/.test(s)) return 'https://traininfo.jreast.co.jp/train_info/e/';
if (/名古屋|新幹線|希望號|n700s|東海道|岐阜|犬山|名鐵/.test(s)) return 'https://traininfo.jr-central.co.jp/shinkansen/pc/en/index.html';
if (/札幌|函館|新千歲|釧路|北海道/.test(s)) return 'https://www3.jrhokkaido.co.jp/webunkou/index_e.html';
if (/高松|松山|四國|今治|琴平/.test(s)) return 'https://www.jr-shikoku.co.jp/info/';
return 'https://trafficinfo.westjr.co.jp/kinki.html';
}
function buildSmartLookupResult(ctx, coordsInfo) {
const entities = extractSmartEntities(ctx);
const region = detectDestinationRegion(ctx, coordsInfo);
const safeIdx = Math.min(activeSearchEntityIdx, Math.max(0, entities.length - 1));
const activeEnt = customOverrideKeyword
? { label: customOverrideKeyword, local: customOverrideKeyword, brand: deriveCoreBrand(customOverrideKeyword) }
: entities[safeIdx];
const cityHint = (coordsInfo && coordsInfo.city) || '';
const primaryTerm = activeEnt ? activeEnt.local : '';
const brandTerm = activeEnt ? activeEnt.brand : primaryTerm;
const activeHay = `${primaryTerm || ctx.title || ''}`.toLowerCase();
const fullHay = `${ctx.kicker || ''} ${ctx.title || ''} ${ctx.area || ''}`;
const isNonDiningEvent = /遠距上班|上班|teamlab|光雕|點燈|庭園|公園|美術館|博物館|紀念館|市集|神社|寺|城/.test(activeHay) && ctx.kind !== 'poi';
const isFoodOrCafe = !isNonDiningEvent && (ctx.kind === 'poi' || /咖啡|喫茶|燒肉|焼肉|拉麵|蕎麥|そば|鰻|牛排|壽司|食堂|料理|餐廳|美食|精釀|酒吧|居酒屋|甜點|烘焙|年輪|\b(bar|cafe|coffee|tea|ramen|izakaya|bistro|bakery)\b/i.test(activeHay));
const isTransit = /jr|haruka|新幹線|名鐵|μ-sky|新快速|地鐵|metro|train|station|站|機場/i.test(activeHay);
const isDefaultSelection = !customOverrideKeyword && safeIdx === 0;
const gmapsLiveCrowdUrl = (isDefaultSelection && ctx.mapUrl)
? ctx.mapUrl
: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${primaryTerm} ${cityHint}`.trim())}`;
const chips = [];
if (primaryTerm || ctx.mapUrl) {
chips.push({ label: '即時人流／評分', url: gmapsLiveCrowdUrl, cls: 'crowd' });
}
const googleSearchQ = `${primaryTerm || ctx.title || ''} ${cityHint}`.trim();
if (googleSearchQ) {
chips.push({
label: 'Google 搜尋',
url: `https://www.google.com/search?q=${encodeURIComponent(googleSearchQ)}`,
cls: 'g-search'
});
}
const hasExplicitIg = Boolean(isDefaultSelection && ctx.instagram);
const allowIgTag = hasExplicitIg || (ctx.kind !== 'live_gps' && ctx.kind !== 'live_anchor' && isValidPlaceTermForLookup(brandTerm || primaryTerm));
if (allowIgTag) {
const igDirect = buildInstagramDirectLink(hasExplicitIg ? ctx.instagram : '', brandTerm || primaryTerm);
chips.push({ label: igDirect.label, url: igDirect.url, cls: 'ig-direct' });
}
if (region === 'JP') {
if (isTransit) chips.push({ label: '🚆 鐵道即時運行', url: detectJapanTransitUrl(fullHay), cls: '' });
if (isFoodOrCafe) {
chips.push({ label: '🍽️ Tabelog', url: `https://www.google.com/search?q=${encodeURIComponent(`site:tabelog.com "${primaryTerm}" ${cityHint}`.trim())}`, cls: '' });
}
} else if (region === 'KR' && isFoodOrCafe) {
chips.push({ label: '🍽️ Naver 食評', url: `https://www.google.com/search?q=${encodeURIComponent(`site:naver.com "${primaryTerm}" ${cityHint}`.trim())}`, cls: '' });
} else if (region === 'TH' && isFoodOrCafe) {
chips.push({ label: '🍽️ Wongnai', url: `https://www.google.com/search?q=${encodeURIComponent(`site:wongnai.com "${primaryTerm}" ${cityHint}`.trim())}`, cls: '' });
}
return { entities, region, activeEnt, chips };
}
function selectSearchKeyword(idx) {
hapticTick(6);
activeSearchEntityIdx = idx;
customOverrideKeyword = '';
refreshLookupChips();
}
function promptCustomSearchKeyword() {
const cur = customOverrideKeyword || (currentSheetPayload && currentSheetPayload.title) || '';
const val = prompt('輸入想查詢的精準店名或關鍵字（支援日文／英文／中文）：', cur);
if (val === null) return;
const trimmed = val.trim();
if (!trimmed) return;
customOverrideKeyword = trimmed;
refreshLookupChips();
}
const SPOT_AI_BRIEF_CACHE_KEY = 'trip_spot_ai_brief_cache_v4';
const CURRENCY_SYM_MAP = {
jpy: '¥', eur: '€', gbp: '£', usd: '$', cad: 'CA$', aud: 'A$', nzd: 'NZ$',
thb: '฿', krw: '₩', twd: 'NT$', hkd: 'HK$', sgd: 'S$', myr: 'RM',
isk: 'ISK ', czk: 'CZK ', huf: 'HUF ', chf: 'CHF ', idr: 'Rp', php: '₱'
};
function getLocalRegionBriefAdapter(region, currencyCode, coordsInfo) {
const curCode = String(currencyCode || '').toLowerCase();
const regionDefaultCur = {
JP: 'jpy', EU: 'eur', UK: 'gbp', IS: 'isk', KR: 'krw', TH: 'thb',
SG_MY: 'sgd', ID: 'idr', PH: 'php', TW: 'twd', HK: 'hkd', US: 'usd', AU_NZ: 'aud'
}[region] || curCode || 'usd';
const effCur = curCode || regionDefaultCur;
const sym = CURRENCY_SYM_MAP[effCur] || (effCur ? `${effCur.toUpperCase()} ` : '$');
const adapters = {
JP: {
regionName: '日本',
currencyCode: effCur.toUpperCase(),
currencySym: sym,
diningNote: '留意最後點餐 L.O.、午休時段、現金或刷卡／IC 卡、單人吧台友善度與提前售完風險。',
cafeNote: '留意單品手沖／茶款特色、有無 Table Charge 或低消限時、安靜度與外帶選項。',
sightNote: '留意最後入場時間、休館日、有無脫鞋規定、投幣寄物櫃或御朱印／紀念章。',
transitNote: '留意能否直刷交通 IC 卡（如 Suica／ICOCA）或需另購特急券／劃位、月台方向與大行李規定。',
stayNote: '留意飯店設施開放時段、延遲退房與寄放行李、車站連通出口。',
eventNote: '留意指定入場窗口、QR 驗票入口、夜間防寒或拍照腳架限制。'
},
EU: {
regionName: '歐洲',
currencyCode: effCur.toUpperCase(),
currencySym: sym,
diningNote: '留意當地用餐時段（如西葡晚餐較晚／午休 Siesta）、桌費或服務費（Coperto／Service）、小費慣例與訂位需求。',
cafeNote: '留意內用立飲與坐席價差、刷卡最低消費、Wi-Fi／插座與是否適合獨坐歇腳。',
sightNote: '留意熱門古蹟 Timed-Entry 指定時段預約、週一或週日休館、教堂服儀（遮肩膝）、大型背包安檢寄物與防扒提醒。',
transitNote: '留意單程票上車前後是否需打票驗證（Validate）、跨區票價、感應刷卡支援與機場快線月台。',
stayNote: '留意城市稅（City Tax）現付規定、櫃檯／酒廊時段、舊城石板路推行李動線與寄放服務。',
eventNote: '留意官方電子票入場時段、安檢禁帶物品、戶外市集現金需求與防扒安全。'
},
UK: {
regionName: '英國',
currencyCode: effCur.toUpperCase(),
currencySym: sym,
diningNote: '留意帳單是否含選配 12.5% Service Charge、全無現金趨勢（感應刷卡）、熱門餐館預約與單人吧台位。',
cafeNote: '留意獨立烘焙咖啡或 Pub 點餐方式（吧台自點 vs 桌邊）、低消與營業時間（多數咖啡館傍晚關門）。',
sightNote: '留意常設免費館藏與付費特展是否需預約時段、安檢寄包規定與最後入場時間。',
transitNote: '留意 Contactless 感應刷卡／Oyster 封頂計費、國鐵預購票與機場快線月台及罷工／工程改道。',
stayNote: '留意酒廊／下午茶服儀與時段、延退寄放行李與地鐵無障礙電梯出口。',
eventNote: '留意實名或 QR 入場時間、安檢包袋尺寸上限與散場地鐵動線。'
},
IS: {
regionName: '冰島',
currencyCode: effCur.toUpperCase(),
currencySym: sym,
diningNote: '留意全境免現金刷卡、高物價區間、午晚市價差與冬季提早打烊。',
cafeNote: '留意獨立烘焙咖啡館與麵包坊營業時間、是否可續杯與保暖避風室內席。',
sightNote: '留意季節日照短、強風濕滑與封路風險、地熱溫泉須提前預約及入場前裸身淋浴規範。',
transitNote: '留意接駁巴士上車點（Bus Stop 編號）、天候延誤緩衝與冬季路面狀況。',
stayNote: '留意自助 Check-in 密碼信、櫃檯服務時段、極光喚醒服務與行李寄放。',
eventNote: '留意天候取消改期條款、集合地點與防風防水保暖裝備要求。'
},
KR: {
regionName: '韓國',
currencyCode: effCur.toUpperCase(),
currencySym: sym,
diningNote: '留意 Break Time 午休、CatchTable／Naver 線上候位、單人點餐（1人可否開鍋／烤肉）與無現金刷卡。',
cafeNote: '留意每人一杯低消、熱門甜點烘焙出爐時間、座位限時與外帶折價。',
sightNote: '留意週一或週二公休、韓服／夜間開放時段、最後入場時間與寄物櫃。',
transitNote: '留意 T-money／氣候同行卡／WOWPASS 使用、地鐵轉乘方向與機場鐵路直達車劃位。',
stayNote: '留意酒廊與早餐時段、牙刷備品減塑規定、退房寄箱與機場巴士站牌位置。',
eventNote: '留意入場 QR 與現場排隊機制、外國人購票驗證與夜間氣溫。'
},
TH: {
regionName: '泰國',
currencyCode: effCur.toUpperCase(),
currencySym: sym,
diningNote: '留意現金 vs 刷卡門檻、7% VAT＋10% 服務費、辣度客製與熱門店現場候位。',
cafeNote: '留意獨立烘焙咖啡價位、冷氣室內座位、Wi-Fi 插座與午後尖峰時段。',
sightNote: '留意寺廟宮殿嚴格服儀（禁無袖／短褲）、防曬補水、防騙提醒與最後購票時間。',
transitNote: '留意 BTS／MRT 票卡不互通、尖峰嚴重塞車改搭軌道或渡輪、Grab／Bolt 上車點。',
stayNote: '留意酒廊／泳池開放時段、服儀規範、迎賓接駁船或嘟嘟車班距。',
eventNote: '留意夜市／市集開攤時間、現金零鈔需求與散場叫車動線。'
},
SG_MY: {
regionName: '星馬',
currencyCode: effCur.toUpperCase(),
currencySym: sym,
diningNote: '留意熟食中心現金 vs 餐廳刷卡、服務費與稅金、午間人潮與招牌品項售完時間。',
cafeNote: '留意傳統南洋咖啡 vs 精品手沖、室內冷氣偏強與座位限時。',
sightNote: '留意清真寺／寺廟服儀、高溫午後避暑動線與最後入場時間。',
transitNote: '留意直接感應信用卡搭地鐵巴士、Grab 接駁上車點與尖峰車程。',
stayNote: '留意酒廊／泳池開放時段、退房寄放行李與連通商場／地鐵口。',
eventNote: '留意燈光秀／展演場次時間、最佳觀賞位置與雷陣雨備案。'
},
US: {
regionName: '北美',
currencyCode: effCur.toUpperCase(),
currencySym: sym,
diningNote: '留意標價未含稅與 15%–20% 小費、預約制（Resy／OpenTable）、吧台免等位與全刷卡。',
cafeNote: '留意點餐小費畫面、內用座位與 Wi-Fi、早打烊慣例。',
sightNote: '留意線上預購門票省排隊、安檢禁帶大包、博物館免費／優惠日與最後入場。',
transitNote: '留意感應刷卡進站、地鐵快慢車區分、尖峰車程與夜間治安動線。',
stayNote: '留意 Destination／Resort Fee 抵用金規則、酒廊時段與延退寄箱。',
eventNote: '留意電子票轉讓／入場安檢透明包規定與散場叫車區。'
},
AU_NZ: {
regionName: '紐澳',
currencyCode: effCur.toUpperCase(),
currencySym: sym,
diningNote: '留意週末／國定假日附加費（Surcharge）、廚房提早收爐時間與免小費文化。',
cafeNote: '留意澳式精品咖啡多在午後 14:00–15:00 打烊、內用與外帶價差。',
sightNote: '留意最後入場時間、紫外線防曬／防風與預約導覽時段。',
transitNote: '留意感應信用卡進出站、機場快線附加費與渡輪班距。',
stayNote: '留意酒廊／早餐時段、提早寄放行李與櫃檯服務時間。',
eventNote: '留意場次驗票規則、防風保暖與散場大眾運輸末班車。'
},
TW: {
regionName: '台灣',
currencyCode: 'TWD',
currencySym: 'NT$',
diningNote: '留意午休空班、現金／行動支付／刷卡、現場候位抽號與公休日。',
cafeNote: '留意低消（多為一杯飲品）、客滿限時規定、插座與安靜度。',
sightNote: '留意週一休館慣例、最後入場時間與接駁／停車動線。',
transitNote: '留意悠遊卡／一卡通直刷、對號座／自由座規定與轉乘出口。',
stayNote: '留意設施開放時段、退房寄放行李與接駁車班表。',
eventNote: '留意入場時段、QR 驗票規定與拍照限制。'
},
HK: {
regionName: '港澳',
currencyCode: 'HKD',
currencySym: 'HK$',
diningNote: '留意加一服務費、現金／八達通／刷卡、茶位費與排隊併桌文化。',
cafeNote: '留意精品咖啡館低消、座位空間與尖峰限時。',
sightNote: '留意最後入場時間、公休日與景觀台天候能見度。',
transitNote: '留意八達通／感應信用卡直刷、機場快線與渡輪碼頭方向。',
stayNote: '留意酒廊與早餐時段、免費穿梭巴士與延退寄放行李。',
eventNote: '留意驗票入場窗口、場內攝影規範與散場交通。'
}
};
return adapters[region] || {
regionName: (coordsInfo && coordsInfo.city) || '當地',
currencyCode: effCur.toUpperCase() || 'LOCAL',
currencySym: sym,
diningNote: '留意最後點餐時間、當地付款習慣（現金／刷卡／小費或稅費）、預約候位與單人友善度。',
cafeNote: '留意營業與最後點單、單杯價位與低消、座位空間與安靜度。',
sightNote: '留意最後入場時間、公休日、預約或服儀／安檢規定與核心必看亮點。',
transitNote: '留意車程與班距、購票或驗票規則、乘車月台方向與大行李動線。',
stayNote: '留意館內設施開放時段、使用須知、樓層與車站連通動線。',
eventNote: '留意展期與入場窗口、驗票入口、參觀動線與現場拍照／寄物規範。'
};
}
const BRIEF_SCENARIO_PROFILES = {
dining: {
id: 'dining',
label: '餐飲快篩',
svg: 'utensils',
adapterKey: 'diningNote',
kpiSpec: (sym) => [
'第1格「最後點餐」：營業與最後點餐／午休（如：L.O. 21:00｜無午休）',
`第2格「人均預算」：當地幣別實際消費區間（以 ${sym} 表示）與付款方式`,
'第3格「候位規則」：預約／現場候位／單人友善度'
],
focus: '專注回答：招牌必點料理、候位或訂位技巧、付款與稅費小費規則、單人友善度與公休／午休地雷。嚴禁寫創業歷史或觀光形容詞。'
},
cafe_bar: {
id: 'cafe_bar',
label: '咖啡小酌',
svg: 'coffee',
adapterKey: 'cafeNote',
kpiSpec: (sym) => [
'第1格「營業・L.O.」：營業時段與最後點單時間',
`第2格「低消・價位」：單杯價位（以 ${sym} 表示）與有無服務費／桌費`,
'第3格「座位・風格」：座位形式／吧台／限時或外帶友善度'
],
focus: '專注回答：主打單品豆／茶款／酒款特色、內用座位與安靜度、低消或限時規則、適合一人獨處或外帶程度。嚴禁空泛文青形容詞。'
},
event: {
id: 'event',
label: '活動快篩',
svg: 'sparkle',
adapterKey: 'eventNote',
kpiSpec: (sym) => [
'第1格「入場・展期」：活動期間與實際入場／閉場時段',
`第2格「門票・驗票」：票價（以 ${sym} 表示）與驗票入口／憑證規定`,
'第3格「動線・停留」：建議停留時間與最值得看的亮點區'
],
focus: '專注回答：指定入口與驗票方式、最佳參觀動線與必看亮點、拍照／腳架／安檢寄物規定、現場避峰或穿著細節。嚴禁報無關的一般白天常設時間或長者／兒童票價。'
},
sight: {
id: 'sight',
label: '景點快篩',
svg: 'landmark',
adapterKey: 'sightNote',
kpiSpec: (sym) => [
'第1格「最後入場」：開放時間與最終入館／購票截止',
`第2格「門票・休館」：成人票價（以 ${sym} 表示）與固定休館日`,
'第3格「必看・動線」：1–2個核心看點與建議停留時間'
],
focus: '專注回答：最值得看的建築或展品亮點、最順參觀動線或光線方向、休館／預約／服儀／寄物規定。嚴禁長篇歷史百科簡介。'
},
transit: {
id: 'transit',
label: '交通快篩',
svg: 'train',
adapterKey: 'transitNote',
kpiSpec: (sym) => [
'第1格「車程・班距」：實際搭乘時間與發車頻率',
`第2格「車資・票券」：單程票價（以 ${sym} 表示）與刷卡／驗票方式`,
'第3格「月台・出口」：乘車方向／月台與最順轉乘出口'
],
focus: '專注回答：最順轉乘動線與出口、購票／刷卡／打票驗證或劃位需求、大行李置放規定、末班車或易坐錯方向之防呆提醒。'
},
stay: {
id: 'stay',
label: '旅宿快篩',
svg: 'bed',
adapterKey: 'stayNote',
kpiSpec: () => [
'第1格「服務時段」：該設施或櫃檯開放時段',
'第2格「使用須知」：預約／服儀／Wi-Fi或會籍抵用規範',
'第3格「樓層・動線」：設施樓層或最近車站連通出口'
],
focus: '若旅客已入住要使用館內設施（酒廊／下午茶／早餐／溫泉／泳池／辦公／抵用金），只回答該設施時段、使用規則、座位或網路，嚴禁報每晚房價或提早訂房廢話；若為純入住／退房，只回答寄放行李、大廳樓層、稅費與車站連通口。'
}
};
function classifyScenarioFromText(hay) {
const s = String(hay || '').toLowerCase();
if (!s) return null;
if (/新幹線|火車|鐵道|鐵路|高鐵|地鐵|捷運|輕軌|電車|纜車|渡輪|郵輪碼頭|巴士|客運|專車|接駁|計程車|叫車|單車|騎行|轉乘|寄箱|寄物|取行李|機場|航廈|報到|登機|入關|\b(train|rail|railway|metro|subway|tram|u-bahn|s-bahn|ferry|boat|bus|shuttle|airport|terminal|flight|station|shinkansen|eurostar|tgv|ice|renfe|express|haruka|bike|cycling|locker|transit|transfer)\b/.test(s)) {
return BRIEF_SCENARIO_PROFILES.transit;
}
if (/遠距上班|遠距辦公|辦公|午休|酒廊|行政酒廊|延退|延遲退房|退房|入住|下榻|抵用金|飯店|酒店|旅宿|旅館|民宿|度假村|膠囊|青年旅館|大浴場|\b(hotel|hostel|ryokan|resort|inn|villa|airbnb|lounge|check-?in|check-?out|suite|stay|intercontinental|marriott|hilton|hyatt|indigo|westin|sheraton|accor|kimpton)\b/.test(s)) {
return BRIEF_SCENARIO_PROFILES.stay;
}
if (/光影|光雕|點燈|聖誕市集|市集|夜市|特展|展覽|夜間展|見學|導覽體驗|工作坊|煙火|祭典|節慶|音樂會|歌劇|劇院|表演|秀|遊船|遊樂園|主題樂園|\b(exhibition|festival|market|illumination|light\s*show|concert|opera|theater|theatre|show|fado|cruise|tour|workshop|experience|theme\s*park|teamlab|sky\s*museum)\b/.test(s)) {
return BRIEF_SCENARIO_PROFILES.event;
}
if (/咖啡|手沖|自家烘焙|喫茶|茶館|茶屋|茶室|抹茶|酒吧|精釀|酒館|酒莊|品酒|小酌|調酒|啤酒|甜點|烘焙|麵包|可頌|蛋塔|冰淇淋|義式冰|和菓子|年輪|下午茶|\b(coffee|cafe|café|roast|roastery|espresso|tea|matcha|bar|pub|brewery|taproom|winery|cocktail|bakery|patisserie|pastry|gelato|dessert|boulangerie|pastelaria|churros)\b/.test(s)) {
return BRIEF_SCENARIO_PROFILES.cafe_bar;
}
if (/餐廳|美食|料理|食堂|餐酒館|燒肉|焼肉|鰻魚|拉麵|壽司|海鮮|牛排|火鍋|居酒屋|串燒|早午餐|早餐|午餐|晚餐|宵夜|小吃|麵家|麵屋|麵|飯|豬排|和牛|披薩|義大利麵|漢堡|燉飯|烤雞|\b(restaurant|bistro|trattoria|osteria|tapas|brasserie|taverna|warung|eatery|dining|steak|seafood|ramen|sushi|izakaya|yakiniku|brunch|lunch|dinner|breakfast|food\s*hall|grill|bbq|noodle)\b/.test(s)) {
return BRIEF_SCENARIO_PROFILES.dining;
}
if (/城堡|城|天守|宮殿|皇宮|教堂|大教堂|修道院|神社|神宮|寺廟|寺|清真寺|美術館|博物館|紀念館|圖書館|庭園|花園|公園|老街|古城|古街|廣場|展望|觀景|塔|橋|海灘|海岸|峽灣|冰川|瀑布|湖|國家公園|健行|溫泉|浴場|桑拿|\b(castle|palace|cathedral|basilica|church|abbey|monastery|shrine|temple|mosque|museum|gallery|library|garden|park|old\s*town|viewpoint|miradouro|tower|bridge|beach|glacier|fjord|waterfall|thermal|bath|sauna|onsen|spa|square|plaza|ruins|monument)\b/.test(s)) {
return BRIEF_SCENARIO_PROFILES.sight;
}
return null;
}
function detectSpotBriefScenario(payload, activeTerm) {
const term = String(activeTerm || '').trim();
const title = String((payload && payload.title) || '').trim();
const kicker = String((payload && payload.kicker) || '');
const poiTag = String((payload && payload.poiTag) || '');
const desc = String((payload && payload.desc) || '');
if (payload && (payload.hasTransport || payload.slotKind === 'kind-move') && (!term || term === title)) {
return BRIEF_SCENARIO_PROFILES.transit;
}
if (payload && payload.slotKind === 'kind-work' && (!term || term === title)) {
return BRIEF_SCENARIO_PROFILES.stay;
}
if (term) {
const byTerm = classifyScenarioFromText(term);
if (byTerm) return byTerm;
}
const byPrimary = classifyScenarioFromText(`${title} ${kicker} ${poiTag}`);
if (byPrimary) return byPrimary;
if (payload && payload.slotKind === 'kind-stay') return BRIEF_SCENARIO_PROFILES.stay;
if (payload && payload.kind === 'theme') return BRIEF_SCENARIO_PROFILES.sight;
if (payload && payload.kind === 'poi') return BRIEF_SCENARIO_PROFILES.dining;
const byDesc = classifyScenarioFromText(desc);
return byDesc || BRIEF_SCENARIO_PROFILES.sight;
}
function buildScenarioVerifyGoogleUrl(meta, coordsInfo, tripDateRef) {
const term = String((meta && meta.term) || '').trim();
const city = String((coordsInfo && coordsInfo.city) || '').trim();
const year = String(tripDateRef || '').slice(0, 4) || String(new Date().getFullYear());
const scId = (meta && meta.scenario && meta.scenario.id) || 'sight';
const region = (meta && meta.region) || 'GLOBAL';
let suffix = 'hours';
if (region === 'JP') {
const jpMap = {
event: `${year} チケット 時間 入場`,
dining: '営業時間 予約 OR 行列',
cafe_bar: '営業時間 メニュー',
sight: '営業時間 料金 休館日',
transit: '時刻表 運賃',
stay: '営業時間 ラウンジ OR 施設'
};
suffix = jpMap[scId] || '営業時間';
} else if (region === 'TW' || region === 'HK') {
const zhMap = {
event: `${year} 門票 營業時間`,
dining: '營業時間 訂位 排隊',
cafe_bar: '營業時間 低消',
sight: '開放時間 門票 公休',
transit: '時刻表 票價',
stay: '設施 開放時間'
};
suffix = zhMap[scId] || '營業時間';
} else {
const enMap = {
event: `${year} tickets opening hours`,
dining: 'opening hours reservations menu',
cafe_bar: 'opening hours menu',
sight: 'opening hours tickets closed',
transit: 'timetable fare',
stay: 'hours lounge facilities'
};
suffix = enMap[scId] || 'opening hours';
}
const q = `${term} ${city} ${suffix}`.replace(/\s+/g, ' ').trim();
return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}
function buildDynamicSpotBriefPrompts(payload, coordsInfo, meta, tripDateRef, mode = 'fast', prevDraft = null) {
const scenario = meta.scenario || detectSpotBriefScenario(payload, meta.term);
const region = detectDestinationRegion(payload, coordsInfo);
const tripCur = (globalData && globalData.trip_meta && globalData.trip_meta.currency) || '';
const adapter = getLocalRegionBriefAdapter(region, tripCur, coordsInfo);
const localTip = adapter[scenario.adapterKey] || '';
const kpiLines = scenario.kpiSpec(adapter.currencySym);
const isVerifyMode = mode === 'verify';
const honestyRule = isVerifyMode
? `【即時聯網核實任務】
1. 務必透過 Google 搜尋核對【查詢對象】截至 ${tripDateRef} 的最新官方公告（營業／最後入場／最新票價或消費／臨時休館／活動日期）。
2. 若既有草稿有過期或錯誤數字請直接修正；經網路查證確認的 KPI 請將 "uncertain" 設為 false；若連官網都尚未公告（例如未來年度尚未公布票價），請誠實寫「尚未公告／依官網」並將該格 "uncertain" 設為 true。
3. 絕不可捏造官網網址，只填寫搜尋結果實際出現的正確 official_url。`
: `【防瞎編誠實自審（最高優先級）】
1. 輸出前逐格自審：對於易過期或年度變動的資訊（如特展／市集日期、門票或價位、特定日公休），若無法 100% 確定為 ${tripDateRef} 最新資訊，嚴禁瞎編精確數字！將該格 "uncertain" 設為 true，sub 寫「建議核實」（僅金額／票價格可寫「參考價」，日期與時段格絕不可寫「參考價」）。
2. 對於穩定常態事實（動線、點餐規則、必點特色、建築亮點、當地通用慣例）請提供具體乾貨並設 "uncertain": false。
3. 嚴禁把【旅客既有備註】裡已經寫過的字詞（例如手套、入場時間、置物櫃）再拿來當 verdict 或 alerts 重複講，只寫「備註沒寫、但現場真正省事的新知識」。`;
const systemPrompt = `你是「隨身旅圖」的【${scenario.label}｜${adapter.regionName}】現場決策助理，核心目標是降低旅客搜尋與閱讀成本，3 秒看懂並直接行動。
【專屬提問聚焦（${scenario.label}）】
${scenario.focus}
【在地應地制宜準則（${adapter.regionName}｜主要幣別 ${adapter.currencyCode} / ${adapter.currencySym}）】
${localTip}
${honestyRule}
【嚴格輸出規則】
1. 禁止歷史百科、空泛形容詞或無關價目。
2. 嚴禁複述【旅客既有備註】裡已寫過的內容，只補充現場會需要的新乾貨。
3. 絕不在文字內貼網址（網址只放 official_url）；一律使用台灣繁體中文（zh-TW）。
4. 只輸出合法 JSON 物件（禁 Markdown 圍欄與前後文字）：
{
"status_tag": "4～8字狀態短標（如：正常營業、建議核實、預約制、週一休館）",
"status_tone": "ok | warn | info",
"verdict": "1句現場行動結論（14～30字，直接給判斷）",
"kpis": [
{ "label": "4字內標題", "value": "≤12字核心值", "sub": "≤10字補充", "uncertain": false },
{ "label": "4字內標題", "value": "≤12字核心值", "sub": "≤10字補充", "uncertain": false },
{ "label": "4字內標題", "value": "≤12字核心值", "sub": "≤10字補充", "uncertain": false }
],
"alerts": [
"未寫在備註裡的現場避雷或實戰乾貨1（10～24字）",
"未寫在備註裡的現場避雷或實戰乾貨2（10～24字，無則省略）"
],
"verify_needed": false,
"official_url": "確定正確的官網網址（不確定留空）"
}
【3 格 kpis 定義】
- ${kpiLines.join('\n- ')}`;
const userLines = [
`目的地國家／地區：${adapter.regionName}（幣別 ${adapter.currencyCode}）`,
`情境類型：${scenario.label}`,
`查詢對象：${meta.term}`,
`所在區域：${coordsInfo.label}${meta.city ? `（${meta.city}）` : ''}`,
`造訪日期：${tripDateRef}`,
payload.timeStr ? `安排時段：${payload.timeStr}` : '',
payload.title && payload.title !== meta.term ? `行程項目：${payload.title}` : '',
payload.desc ? `旅客既有備註（勿重複複述，請補充新情報）：${String(payload.desc).slice(0, 140)}` : ''
];
if (isVerifyMode && prevDraft) {
userLines.push(`既有快篩草稿（請以 Google 最新搜尋結果逐項核對修正）：${JSON.stringify({
status_tag: prevDraft.statusTag,
verdict: prevDraft.verdict,
kpis: prevDraft.kpis
}).slice(0, 360)}`);
}
return { scenario, adapter, systemPrompt, userPrompt: userLines.filter(Boolean).join('\n') };
}
let spotAiBriefCache = {};
try {
spotAiBriefCache = TCStorage.getJson(SPOT_AI_BRIEF_CACHE_KEY, {}) || {};
} catch (e) { spotAiBriefCache = {}; }
let sheetAiBriefNonce = 0;
let sheetAiBriefAbort = null;
let sheetAiBriefState = {
status: 'idle',
query: '',
scenarioId: 'sight',
data: null,
errorMsg: '',
verifying: false,
verifyNote: '',
verifyWarn: '',
modelUsed: '',
providerUsed: '',
grounded: false,
groundingSources: [],
collapsed: false
};
function getSheetActiveQueryMeta(payload, coordsInfo, lookupRes) {
const res = lookupRes || buildSmartLookupResult(payload, coordsInfo);
const term = (res.activeEnt && res.activeEnt.local) || String(payload.title || '').trim();
const city = (coordsInfo && coordsInfo.city) || '';
const region = detectDestinationRegion(payload, coordsInfo);
const scenario = detectSpotBriefScenario(payload, term);
const ctxTag = String(payload.title || '').trim().slice(0, 20);
const cacheKey = `${region}|${scenario.id}|${term.toLowerCase()}|${city.toLowerCase()}|${ctxTag.toLowerCase()}`;
return { term, city, region, scenario, cacheKey };
}
function lookupSpotAiBriefCache(cacheKey) {
const hit = spotAiBriefCache[cacheKey];
if (hit && hit.data && (Date.now() - (hit.ts || 0) < 30 * 60 * 1000)) {
return hit;
}
return null;
}
function resetSheetAiBriefForCurrentQuery(payload, coordsInfo, lookupRes) {
if (sheetAiBriefAbort) {
try { sheetAiBriefAbort.abort(); } catch (e) {}
sheetAiBriefAbort = null;
}
sheetAiBriefNonce++;
const meta = getSheetActiveQueryMeta(payload, coordsInfo, lookupRes);
const cached = lookupSpotAiBriefCache(meta.cacheKey);
if (cached && getActiveAiInfo().hasKey) {
sheetAiBriefState = {
status: 'ready',
query: meta.term,
scenarioId: meta.scenario.id,
data: cached.data,
errorMsg: '',
verifying: false,
verifyNote: '',
verifyWarn: '',
modelUsed: cached.modelUsed || '',
providerUsed: cached.providerUsed || 'gemini',
grounded: Boolean(cached.grounded),
groundingSources: Array.isArray(cached.groundingSources) ? cached.groundingSources : [],
collapsed: false
};
} else {
sheetAiBriefState = {
status: 'idle',
query: meta.term,
scenarioId: meta.scenario.id,
data: null,
errorMsg: '',
verifying: false,
verifyNote: '',
verifyWarn: '',
modelUsed: '',
providerUsed: '',
grounded: false,
groundingSources: [],
collapsed: false
};
}
}
function parseSpotAiBriefJson(rawText) {
const cleaned = String(rawText || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
const s = cleaned.indexOf('{');
const e = cleaned.lastIndexOf('}');
if (s === -1 || e <= s) throw new Error('回覆格式非 JSON');
const obj = JSON.parse(cleaned.slice(s, e + 1));
const statusTag = String(obj.status_tag || '').trim().slice(0, 14);
const statusTone = ['ok', 'warn', 'info'].includes(obj.status_tone) ? obj.status_tone : 'info';
const verdict = String(obj.verdict || obj.summary || '').trim();
const kpis = Array.isArray(obj.kpis)
? obj.kpis.map(k => ({
label: String(k?.label || '').trim().slice(0, 8),
value: String(k?.value || '').trim().slice(0, 18),
sub: String(k?.sub || '').trim().slice(0, 18),
uncertain: Boolean(k?.uncertain)
})).filter(k => k.label && k.value).slice(0, 3)
: [];
const alerts = Array.isArray(obj.alerts)
? obj.alerts.map(a => String(a || '').replace(/https?:\/\/\S+/gi, '').trim()).filter(Boolean).slice(0, 2)
: [];
const verifyNeeded = Boolean(obj.verify_needed) || kpis.some(k => k.uncertain);
const officialUrl = /^https?:\/\//i.test(String(obj.official_url || '').trim()) ? String(obj.official_url).trim() : '';
if (!verdict && !kpis.length) throw new Error('未取得有效快篩資料');
return { statusTag, statusTone, verdict, kpis, alerts, verifyNeeded, officialUrl };
}
function renderSheetAiBriefSlotHtml(payload, coordsInfo, lookupRes) {
const aiInfo = getActiveAiInfo();
if (!aiInfo.hasKey) return '';
const meta = getSheetActiveQueryMeta(payload, coordsInfo, lookupRes);
const sc = meta.scenario || BRIEF_SCENARIO_PROFILES.sight;
const st = sheetAiBriefState;
if (st.status === 'loading') {
return `
<div class="ai-brief-loading">
<div class="ai-live-status-left">
<span class="ai-spinner"></span>
<span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtmlInline(st.progressNote || `${sc.label}「${meta.term}」...`)}</span>
</div>
<button type="button" class="ai-cancel-btn" onclick="cancelSheetAiBrief()">取消</button>
</div>`;
}
if (st.status === 'error') {
const briefErr = /503|尖峰|忙碌|逾時/.test(st.errorMsg || '')
? 'Google 伺服器尖峰忙碌，已自動切回下方搜尋。'
: (/429|配額|速率/.test(st.errorMsg || '')
? 'AI 免費配額冷卻中，已自動切回下方搜尋。'
: '即時快篩暫時無法取得，已自動切回下方搜尋。');
return `
<div class="ai-brief-fallback">
<span>${escapeHtmlInline(briefErr)}</span>
<button type="button" class="ai-brief-mini-btn" onclick="triggerSheetAiBrief(true)">↻ 重試</button>
</div>`;
}
if (st.status === 'ready' && st.data && !st.collapsed) {
const d = st.data;
const isVerified = Boolean(st.grounded);
const needsVerify = !isVerified && (Boolean(d.verifyNeeded) || d.kpis.some(k => k.uncertain) || sc.id === 'event');
const modelTag = st.modelUsed ? shortModelDisplayName(st.modelUsed) : (st.providerUsed === 'openai' ? 'ChatGPT' : 'Gemini');
const engineTag = isVerified ? `✓ 已聯網驗證 · ${modelTag}` : `${modelTag} · 快速快篩`;
const canVerifyLive = Boolean(aiInfo.cfg && aiInfo.cfg.apiKey);
const verifyBarHtml = st.verifying
? `<div class="ai-verify-bar">
<div class="ai-live-status-left">
<span class="ai-spinner" style="width:12px; height:12px; border-width:2px;"></span>
<span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtmlInline(st.verifyNote || '正在透過 Google 搜尋核實最新公告...')}</span>
</div>
<button type="button" class="ai-cancel-btn" onclick="cancelSheetAiBrief()">取消</button>
</div>`
: (st.verifyWarn
? `<div class="ai-verify-bar is-warn"><span>${escapeHtmlInline(st.verifyWarn)}</span></div>`
: '');
const kpiHtml = d.kpis.length ? `
<div class="ai-kpi-grid ${d.kpis.length === 2 ? 'cols-2' : ''} tabular-nums">
${d.kpis.map(k => {
const showUncertain = Boolean(k.uncertain) && !isVerified;
return `
<div class="ai-kpi-tile ${showUncertain ? 'is-uncertain' : ''}">
<div class="ai-kpi-k-row">
<span class="ai-kpi-k">${escapeHtmlInline(k.label)}</span>
${showUncertain ? '<span class="ai-kpi-uncertain-tag">待核實</span>' : ''}
</div>
<span class="ai-kpi-v">${escapeHtmlInline(k.value)}</span>
${k.sub ? `<span class="ai-kpi-sub">${escapeHtmlInline(k.sub)}</span>` : ''}
</div>`;
}).join('')}
</div>` : '';
const alertsHtml = d.alerts.length ? `
<div class="ai-dec-alerts">
${d.alerts.map(a => `
<div class="ai-dec-alert-row">
<span class="ai-dec-alert-dot" aria-hidden="true"></span>
<span class="note-row-text">${enhanceNoteInlineTokens(a)}</span>
</div>`).join('')}
</div>` : '';
const sources = [];
if (d.officialUrl) {
sources.push({ title: '官方網站', url: d.officialUrl });
}
(st.groundingSources || []).forEach(src => {
if (src.url && !sources.some(x => x.url === src.url)) {
sources.push({ title: src.domain || src.title, url: src.url });
}
});
const groundingBlocked = Date.now() < groundingCooldownUntilTs;
const targetDayObjRef = payload.dayNum
? ((globalData && globalData.itinerary) || []).find(dy => Number(dy.day) === Number(payload.dayNum))
: null;
const dateRefForLink = (targetDayObjRef && targetDayObjRef.date_full) || '';
const googleVerifyUrl = buildScenarioVerifyGoogleUrl(meta, coordsInfo, dateRefForLink);
const verifyBtnHtml = st.verifying
? ''
: (canVerifyLive && !groundingBlocked
? `<button type="button" class="ai-brief-mini-btn verify-btn ${needsVerify ? 'is-urgent' : ''}" onclick="verifySheetAiBriefLive()">${uiSvg('search')}<span>${isVerified ? '重驗' : '聯網核實'}</span></button>`
: `<a href="${googleVerifyUrl}" target="_blank" rel="noopener" class="ai-brief-mini-btn verify-btn ${needsVerify ? 'is-urgent' : ''}" style="text-decoration:none;">${uiSvg('external')}<span>Google 核實</span></a>`);
return `
<div class="ai-decision-card ${isVerified ? 'is-verified' : ''}">
<div class="ai-dec-head">
<div class="ai-dec-head-left">
<span class="ai-dec-kicker">${uiSvg(sc.svg)}<span>${escapeHtmlInline(sc.label)}</span></span>
${isVerified
? `<span class="ai-dec-verified-pill">${uiSvg('check')}<span>已聯網</span></span>`
: (d.statusTag ? `<span class="ai-dec-status ${d.statusTone}">${escapeHtmlInline(d.statusTag)}</span>` : '')}
</div>
<div class="ai-brief-tools">
${verifyBtnHtml}
<button type="button" class="ai-brief-mini-btn" onclick="collapseSheetAiBrief()">收合</button>
</div>
</div>
${verifyBarHtml}
${d.verdict ? `<div class="ai-dec-verdict">${enhanceNoteInlineTokens(d.verdict)}</div>` : ''}
${kpiHtml}
${alertsHtml}
<div class="ai-dec-foot">
<div class="ai-dec-sources">
${sources.slice(0, 3).map(src => `<a href="${sanitizeSafeUrl(src.url)}" target="_blank" rel="noopener" class="ai-source-chip">${uiSvg('external')}<span>${escapeHtmlInline(src.title)}</span></a>`).join('')}
</div>
<span class="ai-dec-engine ${isVerified ? 'is-verified' : ''}">${escapeHtmlInline(engineTag)}</span>
</div>
</div>`;
}
const shortTerm = meta.term.length > 17 ? meta.term.slice(0, 17) + '…' : meta.term;
const modeHint = aiInfo.provider === 'gemini' ? '極速快篩' : 'ChatGPT 快篩';
return `
<button type="button" class="ai-brief-launch-btn" onclick="triggerSheetAiBrief(false)">
<span class="ai-brief-launch-left">${uiSvg(sc.svg)}<span>${escapeHtmlInline(sc.label)}「${escapeHtmlInline(shortTerm)}」</span></span>
<span class="ai-brief-badge">${escapeHtmlInline(modeHint)}</span>
</button>`;
}
function updateSheetAiBriefDom() {
if (!currentSheetPayload) return;
const coordsInfo = resolveContextCoords(currentSheetPayload);
const lookupRes = buildSmartLookupResult(currentSheetPayload, coordsInfo);
const slot = document.getElementById('sheet-ai-brief-slot');
if (slot) slot.innerHTML = renderSheetAiBriefSlotHtml(currentSheetPayload, coordsInfo, lookupRes);
const chipsBox = document.getElementById('sheet-query-chips');
const highlightGoogle = sheetAiBriefState.status === 'error' || Boolean(sheetAiBriefState.verifyWarn);
if (chipsBox) chipsBox.innerHTML = renderSheetLookupChipsHtml(lookupRes.chips, highlightGoogle);
}
function collapseSheetAiBrief() {
hapticTick(6);
sheetAiBriefState.collapsed = true;
updateSheetAiBriefDom();
}
function cancelSheetAiBrief() {
hapticTick(6);
if (sheetAiBriefAbort) {
try { sheetAiBriefAbort.abort(); } catch (e) {}
sheetAiBriefAbort = null;
}
sheetAiBriefNonce++;
if (sheetAiBriefState.verifying && sheetAiBriefState.data) {
sheetAiBriefState.verifying = false;
sheetAiBriefState.verifyNote = '';
} else {
sheetAiBriefState = { status: 'idle', query: '', scenarioId: 'sight', data: null, errorMsg: '', verifying: false, verifyNote: '', verifyWarn: '', modelUsed: '', providerUsed: '', grounded: false, groundingSources: [], collapsed: false };
}
updateSheetAiBriefDom();
}
async function triggerSheetAiBrief(forceRefresh = false) {
if (!currentSheetPayload) return;
const aiInfo = getActiveAiInfo();
if (!aiInfo.hasKey) {
openGeminiSettingsSheet();
return;
}
hapticTick(8);
const coordsInfo = resolveContextCoords(currentSheetPayload);
const lookupRes = buildSmartLookupResult(currentSheetPayload, coordsInfo);
const meta = getSheetActiveQueryMeta(currentSheetPayload, coordsInfo, lookupRes);
if (!forceRefresh) {
const cached = lookupSpotAiBriefCache(meta.cacheKey);
if (cached) {
sheetAiBriefState = {
status: 'ready',
query: meta.term,
scenarioId: meta.scenario.id,
data: cached.data,
errorMsg: '',
verifying: false,
verifyNote: '',
verifyWarn: '',
modelUsed: cached.modelUsed || '',
providerUsed: cached.providerUsed || aiInfo.provider,
grounded: Boolean(cached.grounded),
groundingSources: Array.isArray(cached.groundingSources) ? cached.groundingSources : [],
collapsed: false
};
updateSheetAiBriefDom();
return;
}
}
const remSec = getRemainingQuotaCooldownSec();
if (remSec > 0) {
sheetAiBriefState = { status: 'error', query: meta.term, scenarioId: meta.scenario.id, data: null, errorMsg: `配額冷卻中 (${remSec}s)`, verifying: false, verifyNote: '', verifyWarn: '', modelUsed: '', providerUsed: aiInfo.provider, grounded: false, groundingSources: [], collapsed: false };
updateSheetAiBriefDom();
return;
}
if (sheetAiBriefAbort) {
try { sheetAiBriefAbort.abort(); } catch (e) {}
}
sheetAiBriefAbort = new AbortController();
const nonce = ++sheetAiBriefNonce;
sheetAiBriefState = {
status: 'loading',
query: meta.term,
scenarioId: meta.scenario.id,
data: null,
errorMsg: '',
verifying: false,
verifyNote: '',
verifyWarn: '',
progressNote: `${meta.scenario.label}「${meta.term}」...`,
modelUsed: aiInfo.activeModel,
providerUsed: aiInfo.provider,
grounded: false,
groundingSources: [],
collapsed: false
};
updateSheetAiBriefDom();
const targetDayObj = currentSheetPayload.dayNum
? ((globalData && globalData.itinerary) || []).find(d => Number(d.day) === Number(currentSheetPayload.dayNum))
: null;
const tripDateRef = (targetDayObj && targetDayObj.date_full)
|| ((globalData && globalData.itinerary && globalData.itinerary[0] && globalData.itinerary[0].date_full) || getLocalTodayIso());
const { systemPrompt, userPrompt } = buildDynamicSpotBriefPrompts(currentSheetPayload, coordsInfo, meta, tripDateRef, 'fast', null);
try {
const { parsedResult, usedModel, hasGrounding, groundingSources, provider } = await executeUnifiedAiJsonQuery(
aiInfo,
systemPrompt,
userPrompt,
parseSpotAiBriefJson,
{
allowGrounding: false,
fastBrief: true,
maxOutputTokens: 768,
signal: sheetAiBriefAbort.signal,
onStep: (msg) => {
if (nonce !== sheetAiBriefNonce) return;
sheetAiBriefState.progressNote = msg;
updateSheetAiBriefDom();
}
}
);
if (nonce !== sheetAiBriefNonce) return;
sheetAiBriefState = {
status: 'ready',
query: meta.term,
scenarioId: meta.scenario.id,
data: parsedResult,
errorMsg: '',
verifying: false,
verifyNote: '',
verifyWarn: '',
modelUsed: usedModel,
providerUsed: provider,
grounded: hasGrounding,
groundingSources: groundingSources || [],
collapsed: false
};
spotAiBriefCache[meta.cacheKey] = {
ts: Date.now(),
data: parsedResult,
modelUsed: usedModel,
providerUsed: provider,
grounded: hasGrounding,
groundingSources: groundingSources || []
};
try { TCStorage.setJson(SPOT_AI_BRIEF_CACHE_KEY, spotAiBriefCache); } catch (e) {}
} catch (err) {
if (nonce !== sheetAiBriefNonce) return;
if (err && err.name === 'UserCancelled') return;
sheetAiBriefState = {
status: 'error',
query: meta.term,
scenarioId: meta.scenario.id,
data: null,
errorMsg: (err && err.message) || '查詢失敗',
verifying: false,
verifyNote: '',
verifyWarn: '',
modelUsed: '',
providerUsed: aiInfo.provider,
grounded: false,
groundingSources: [],
collapsed: false
};
} finally {
if (nonce === sheetAiBriefNonce) sheetAiBriefAbort = null;
}
if (nonce === sheetAiBriefNonce) updateSheetAiBriefDom();
}
async function verifySheetAiBriefLive() {
if (!currentSheetPayload || !sheetAiBriefState.data) return;
const cfg = getGeminiConfig();
if (!cfg.apiKey) {
showNativeToast('聯網核實需使用 Google Gemini Key');
return;
}
if (sheetAiBriefState.verifying) return;
hapticTick(10);
if (Date.now() < groundingCooldownUntilTs) {
updateSheetAiBriefDom();
showNativeToast('此免費 Key 無聯網配額，已切換為 Google 核實直達');
return;
}
const geminiInfo = getActiveAiInfo({ ...cfg, provider: 'gemini' });
const coordsInfo = resolveContextCoords(currentSheetPayload);
const lookupRes = buildSmartLookupResult(currentSheetPayload, coordsInfo);
const meta = getSheetActiveQueryMeta(currentSheetPayload, coordsInfo, lookupRes);
if (sheetAiBriefAbort) {
try { sheetAiBriefAbort.abort(); } catch (e) {}
}
sheetAiBriefAbort = new AbortController();
const nonce = ++sheetAiBriefNonce;
sheetAiBriefState.verifying = true;
sheetAiBriefState.verifyNote = `透過 Google 搜尋核實「${meta.term}」最新公告...`;
sheetAiBriefState.verifyWarn = '';
updateSheetAiBriefDom();
const targetDayObj = currentSheetPayload.dayNum
? ((globalData && globalData.itinerary) || []).find(d => Number(d.day) === Number(currentSheetPayload.dayNum))
: null;
const tripDateRef = (targetDayObj && targetDayObj.date_full)
|| ((globalData && globalData.itinerary && globalData.itinerary[0] && globalData.itinerary[0].date_full) || getLocalTodayIso());
const { systemPrompt, userPrompt } = buildDynamicSpotBriefPrompts(
currentSheetPayload,
coordsInfo,
meta,
tripDateRef,
'verify',
sheetAiBriefState.data
);
try {
const { parsedResult, usedModel, hasGrounding, groundingSources } = await executeUnifiedAiJsonQuery(
geminiInfo,
systemPrompt,
userPrompt,
parseSpotAiBriefJson,
{
allowGrounding: true,
forceGrounding: true,
strictGrounding: true,
fastBrief: false,
maxOutputTokens: 1024,
signal: sheetAiBriefAbort.signal,
onStep: (msg) => {
if (nonce !== sheetAiBriefNonce) return;
sheetAiBriefState.verifyNote = msg;
updateSheetAiBriefDom();
}
}
);
if (nonce !== sheetAiBriefNonce) return;
sheetAiBriefState = {
...sheetAiBriefState,
status: 'ready',
data: parsedResult,
verifying: false,
verifyNote: '',
verifyWarn: hasGrounding ? '' : 'Google 未回傳引用來源，請視需要點下方 Google 搜尋確認。',
modelUsed: usedModel,
providerUsed: 'gemini',
grounded: Boolean(hasGrounding),
groundingSources: groundingSources || []
};
spotAiBriefCache[meta.cacheKey] = {
ts: Date.now(),
data: parsedResult,
modelUsed: usedModel,
providerUsed: 'gemini',
grounded: Boolean(hasGrounding),
groundingSources: groundingSources || []
};
try { TCStorage.setJson(SPOT_AI_BRIEF_CACHE_KEY, spotAiBriefCache); } catch (e) {}
if (hasGrounding) showNativeToast('✓ 已完成即時聯網核實');
} catch (err) {
if (nonce !== sheetAiBriefNonce) return;
if (err && err.name === 'UserCancelled') return;
const msg = String((err && err.message) || '');
const isGroundingQuota = Boolean(err && err.isGroundingQuota) || /429|配額|速率|limit|RESOURCE_EXHAUSTED/i.test(msg);
if (isGroundingQuota) {
setGroundingCooldown(24 * 60 * 60 * 1000);
}
const warnText = isGroundingQuota
? '此免費 API Key 未開放 Google 聯網配額，已自動切換為右上角「Google 核實」一鍵直查（原快篩結果已保留）。'
: '聯網核實暫時忙碌，已保留快篩結果，可點右上角或下方 Google 搜尋直查。';
sheetAiBriefState.verifying = false;
sheetAiBriefState.verifyNote = '';
sheetAiBriefState.verifyWarn = warnText;
} finally {
if (nonce === sheetAiBriefNonce) sheetAiBriefAbort = null;
}
if (nonce === sheetAiBriefNonce) updateSheetAiBriefDom();
}
function refreshLookupChips() {
if (!currentSheetPayload) return;
const coordsInfo = resolveContextCoords(currentSheetPayload);
const res = buildSmartLookupResult(currentSheetPayload, coordsInfo);
resetSheetAiBriefForCurrentQuery(currentSheetPayload, coordsInfo, res);
const kwBox = document.getElementById('sheet-kw-strip');
const briefBox = document.getElementById('sheet-ai-brief-slot');
const chipsBox = document.getElementById('sheet-query-chips');
if (kwBox) kwBox.innerHTML = renderKeywordStripHtml(res.entities);
if (briefBox) briefBox.innerHTML = renderSheetAiBriefSlotHtml(currentSheetPayload, coordsInfo, res);
if (chipsBox) {
chipsBox.innerHTML = renderSheetLookupChipsHtml(res.chips, sheetAiBriefState.status === 'error');
}
}
function renderKeywordStripHtml(entities) {
const chips = entities.map((e, i) => {
const isAct = !customOverrideKeyword && i === Math.min(activeSearchEntityIdx, entities.length - 1);
return `<button type="button" class="kw-chip ${isAct ? 'active' : ''}" onclick="selectSearchKeyword(${i})">${e.label}</button>`;
}).join('');
const customChip = customOverrideKeyword
? `<button type="button" class="kw-chip active" onclick="promptCustomSearchKeyword()">✎ ${customOverrideKeyword}</button>`
: `<button type="button" class="kw-chip custom" onclick="promptCustomSearchKeyword()">+ 自訂詞</button>`;
return `<span class="kw-label">切換查詢</span>${chips}${customChip}`;
}
function openItemActionSheet(payload, opts = {}) {
currentSheetPayload = payload;
const nonce = ++sheetRenderNonce;
const isLiveGpsMode = payload.kind === 'live_gps' || payload.kind === 'live_anchor';
const reqTab = (opts && opts.defaultTab) ? normalizeSheetTabId(opts.defaultTab) : (isLiveGpsMode ? 'ai' : 'overview');
sheetExploreTab = (isLiveGpsMode && reqTab === 'overview') ? 'ai' : reqTab;
aiIntentFilter = (opts && opts.defaultIntent) ? opts.defaultIntent : '全部';
aiContextFilter = (opts && opts.defaultContext) ? opts.defaultContext : '';
aiSessionExcluded = [];
activeSearchEntityIdx = 0;
customOverrideKeyword = '';
lastLiveWeather = null;
lastGeminiRecs = [];
lastGeminiPoolExtras = [];
geminiRuntimeStatus = { state: 'idle', modelUsed: '', latencySec: '', errorMsg: '', grounded: false, promotedFrom: '' };
hapticTick(8);
const body = document.getElementById('native-sheet-body');
const sheet = document.getElementById('native-sheet');
const backdrop = document.getElementById('sheet-backdrop');
if (!body || !sheet || !backdrop) return;
const cleanTitle = String(payload.title || '').trim();
const coordsInfo = resolveContextCoords(payload);
const gmapsUrl = payload.mapUrl
|| (coordsInfo.precision === 'exact'
? `https://www.google.com/maps/search/?api=1&query=${coordsInfo.lat.toFixed(6)},${coordsInfo.lon.toFixed(6)}`
: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanTitle)}`);
const appleMapsUrl = coordsInfo.precision === 'exact'
? `https://maps.apple.com/?ll=${coordsInfo.lat.toFixed(6)},${coordsInfo.lon.toFixed(6)}&q=${encodeURIComponent(cleanTitle)}`
: `https://maps.apple.com/?q=${encodeURIComponent(cleanTitle)}`;
const lookupRes = isLiveGpsMode ? { entities: [], chips: [], activeEnt: null } : buildSmartLookupResult(payload, coordsInfo);
if (!isLiveGpsMode) resetSheetAiBriefForCurrentQuery(payload, coordsInfo, lookupRes);
const primaryTerm = (lookupRes.activeEnt && lookupRes.activeEnt.local) || cleanTitle;
const hasFav = Boolean(payload.favKey);
const isFav = hasFav && isFavItem(payload.favKey);
const favTileHtml = hasFav ? `
<button type="button" class="sheet-action-tile ${isFav ? 'is-fav' : ''}" id="sheet-fav-btn" onclick="toggleSheetFavorite()">
${uiSvg('star')}
<span>${isFav ? '已收藏' : '收藏'}</span>
</button>` : '';
const shareSpotBtnHtml = (!isLiveGpsMode && (payload.kind === 'poi' || payload.kind === 'theme' || payload.kind === 'ai_rec')) ? `
<button type="button" class="sheet-action-tile" onclick="shareCurrentSheetSpot()">
${uiSvg('external')}
<span>${typeof tcT === 'function' ? tcT('shareSpotBtn') : '分享此店'}</span>
</button>` : '';
const actionGridClass = isLiveGpsMode ? 'cols-2' : (hasFav ? 'cols-4' : '');
const actionTilesHtml = isLiveGpsMode
? `
<a href="${sanitizeSafeUrl(gmapsUrl)}" target="_blank" rel="noopener" class="sheet-action-tile primary" onclick="closeNativeSheet()">${uiSvg('map')}<span>在地圖檢視</span></a>
<button type="button" class="sheet-action-tile" onclick="refreshLiveNowGps()">${uiSvg('refresh')}<span>重新定位</span></button>`
: `
<a href="${sanitizeSafeUrl(gmapsUrl)}" target="_blank" rel="noopener" class="sheet-action-tile primary" onclick="closeNativeSheet()">${uiSvg('nav')}<span>導航</span></a>
<a href="${sanitizeSafeUrl(appleMapsUrl)}" target="_blank" rel="noopener" class="sheet-action-tile" onclick="closeNativeSheet()">${uiSvg('map')}<span>Apple 地圖</span></a>
${shareSpotBtnHtml || `<button type="button" class="sheet-action-tile" onclick="copyTextNative('${escapeJsQuote(primaryTerm)}', '地點名稱')">${uiSvg('copy')}<span>複製名稱</span></button>`}
${favTileHtml}`;
sheet.classList.add('is-tabbed');
body.innerHTML = `
<div class="sheet-pinned-head">
<div class="sheet-top-row">
<div class="sheet-head-col">
<div class="sheet-kicker-row">
${payload.kicker ? `<span class="sheet-kicker tabular-nums">${escapeHtmlInline(payload.kicker)}</span>` : ''}
<span class="sheet-loc-pill tabular-nums" id="sheet-wx-pill">${uiSvg('pin')}<span>${escapeHtmlInline(coordsInfo.label)}</span></span>
</div>
<h3 class="sheet-title">${formatNoOrphanTextHtml(cleanTitle)}</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="closeNativeSheet()" aria-label="關閉">${uiSvg('x')}</button>
</div>
<div class="sheet-action-grid ${actionGridClass}">${actionTilesHtml}</div>
<div class="sheet-nav-seg" id="sheet-explore-seg"></div>
</div>
<div id="sheet-pane-stage" class="sheet-pane-scroll"></div>
`;
if (sheetExploreTab === 'ai') {
const cachedHit = lookupGeminiCacheForContext(payload, coordsInfo, aiIntentFilter, aiContextFilter);
if (cachedHit) {
lastGeminiRecs = cachedHit.items;
lastGeminiPoolExtras = Array.isArray(cachedHit.poolExtras) ? cachedHit.poolExtras : [];
geminiRuntimeStatus = {
state: 'ready',
providerUsed: cachedHit.providerUsed || getActiveAiInfo().provider,
modelUsed: cachedHit.modelUsed,
latencySec: cachedHit.latencySec,
errorMsg: '',
grounded: cachedHit.grounded,
promotedFrom: ''
};
}
}
backdrop.classList.add('open');
sheet.classList.add('open');
if (typeof updateLiveNowCapsuleVisibility === 'function') updateLiveNowCapsuleVisibility();
refreshSheetRecSection();
fetchLiveSpotWeather(coordsInfo).then(w => {
if (nonce !== sheetRenderNonce) return;
lastLiveWeather = w;
const wxSlot = document.getElementById('sheet-wx-card-slot');
if (wxSlot) wxSlot.innerHTML = renderSpotWeatherCardHtml(w);
if (isLiveGpsMode) {
const pill = document.getElementById('sheet-wx-pill');
const info = describeSpotWeather(w);
if (pill && w && info) {
const bits = [
w.temp !== null ? `${w.temp}°C ${info.cond}` : '',
w.rainProb !== null ? `降雨 ${w.rainProb}%` : ''
].filter(Boolean);
if (bits.length) pill.innerHTML = `${uiSvg(info.svg)}<span>${bits.join(' · ')}</span>`;
}
}
}).catch(() => {});
}
function renderRecCardsHtml(recs) {
if (!recs || !recs.length) return '';
return recs.map(r => {
const navUrl = r.mapUrl
|| `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.name)}`;
const distText = r.customEtaLabel || formatDistanceAndEta(r.distMeters, r.mode);
const cat = r.catBadge || { icon: '📍', label: r.tag || '精選地點', cls: 'rec-cat-other' };
const svgName = getSemanticSvgName(r.name || '', `${r.tag || ''} ${r.keyPointText || ''}`);
const encoded = encodeURIComponent(JSON.stringify({
kind: r.kind || 'ai_rec',
themeIdx: typeof r.themeIdx === 'number' ? r.themeIdx : -1,
name: r.name,
tag: cat.label,
lat: r.lat,
lon: r.lon,
hours: r.hours,
closed: r.closed,
instagram: r.instagram || '',
mapUrl: navUrl
}));
const metaLine = [r.tag || cat.label, distText, r.hours || ''].filter(Boolean).join(' · ');
return `
<div class="app-poi-row" onclick="openRecommendedItem('${encoded}')">
<div class="app-poi-ico ${cat.cls}">${uiSvg(svgName)}</div>
<div class="app-poi-main">
<div class="app-poi-title">${formatNoOrphanTextHtml(r.name || '')}</div>
${metaLine ? `<div class="app-poi-sub tabular-nums">${escapeHtmlInline(metaLine)}</div>` : ''}
${r.keyPointText ? `<div class="app-poi-hl">${escapeHtmlInline(r.keyPointText)}</div>` : ''}
</div>
<div class="app-poi-right">
<a href="${sanitizeSafeUrl(navUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="tl-map-icon" aria-label="導航">${uiSvg('nav')}</a>
<span class="ios-list-chevron">›</span>
</div>
</div>`;
}).join('');
}
function toggleSheetFavorite() {
if (!currentSheetPayload || !currentSheetPayload.favKey) return;
toggleFavItem(currentSheetPayload.favKey, currentSheetPayload.favScope || 'poi');
const btn = document.getElementById('sheet-fav-btn');
const active = isFavItem(currentSheetPayload.favKey);
if (btn) {
btn.classList.toggle('is-fav', active);
btn.innerHTML = `${uiSvg('star')}<span>${active ? '已收藏' : '收藏'}</span>`;
}
showNativeToast(active ? '★ 已加入收藏口袋' : '已從收藏移除');
}
function closeNativeSheet() {
if (typeof window.stopAllQrMedia === 'function') window.stopAllQrMedia();
sheetRenderNonce++;
stopAiElapsedTimer();
if (aiActiveAbortController) {
try { aiActiveAbortController.abort(); } catch (e) {}
aiActiveAbortController = null;
}
const sheet = document.getElementById('native-sheet');
const backdrop = document.getElementById('sheet-backdrop');
if (sheet) {
sheet.style.transform = '';
sheet.classList.remove('open');
}
if (backdrop) backdrop.classList.remove('open');
if (typeof updateLiveNowCapsuleVisibility === 'function') updateLiveNowCapsuleVisibility();
}
function openSchedCardSheet(dayNum, slotIdx, event) {
if (event && event.target && event.target.closest('a, button')) return;
const dayObj = ((globalData && globalData.itinerary) || []).find(d => Number(d.day) === Number(dayNum));
const s = dayObj && dayObj.schedule && dayObj.schedule[slotIdx];
if (!s) return;
const parsed = parseActivityTitle(s.activity);
const slotText = `${s.activity || ''} ${s.desc || ''}`;
const isTaskOnlySlot = /遠距上班|補眠|退房|入住|寄行李|報到|返台/.test(s.activity || '');
const sMapQ = extractMapUrlQuery(s.map_url || '').toLowerCase();
const matchItem = (item) => {
const cleanName = String(item.name || '').replace(/[（(][^）)]*[）)]/g, '').trim();
if (cleanName.length >= 3 && (slotText.includes(cleanName) || (parsed.title.length >= 3 && cleanName.includes(parsed.title)))) {
return true;
}
if (!isTaskOnlySlot && sMapQ) {
const iMapQ = extractMapUrlQuery(item.map_url || '').toLowerCase();
if (iMapQ && iMapQ === sMapQ) return true;
}
return false;
};
const matchedPoi = ((globalData && globalData.poi_database) || []).find(matchItem);
const matchedTheme = ((globalData && globalData.theme_guide) || []).find(matchItem);
const photoNotes = matchPhotoNotesForSlot(dayObj, s);
openItemActionSheet({
kind: 'schedule',
dayNum,
hasTransport: Boolean(s.transport || (s.from && s.to)),
slotKind: detectSlotKind(s),
poiTag: (matchedPoi && matchedPoi.tag) || (matchedTheme && matchedTheme.tag) || '',
timeStr: s.time || '',
desc: s.desc || '',
tips: s.tips || '',
photoNotes,
lat: typeof s.lat === 'number' ? s.lat : (typeof matchedPoi?.lat === 'number' ? matchedPoi.lat : matchedTheme?.lat),
lon: typeof s.lon === 'number' ? s.lon : (typeof matchedPoi?.lon === 'number' ? matchedPoi.lon : matchedTheme?.lon),
coords: s.coords || matchedPoi?.coords || matchedTheme?.coords || '',
area: s.area || (matchedPoi ? matchedPoi.area : (matchedTheme ? matchedTheme.area : '')),
hours: matchedPoi ? matchedPoi.hours : (matchedTheme ? (matchedTheme.hours || matchedTheme.time || '') : ''),
closed: matchedPoi ? matchedPoi.closed : '',
instagram: s.instagram || (matchedPoi ? matchedPoi.instagram : (matchedTheme ? matchedTheme.instagram : '')) || '',
kicker: `DAY ${dayNum} · ${s.time || '--:--'}${parsed.kicker ? ` · ${parsed.kicker}` : ''}`,
title: parsed.title,
mapUrl: s.map_url || (matchedPoi ? matchedPoi.map_url : (matchedTheme ? matchedTheme.map_url : ''))
});
}
function openThemeCardSheet(idx, event) {
if (event && event.target && event.target.closest('a, button')) return;
const g = ((globalData && globalData.theme_guide) || [])[idx];
if (!g) return;
const facts = [];
if (g.hours || g.time) facts.push({ k: '🕒 營業／時段', v: g.hours || g.time });
if (g.fee) facts.push({ k: '🎟️ 門票費用', v: g.fee });
if (g.stay) facts.push({ k: '⏳ 建議停留', v: g.stay });
if (g.access) facts.push({ k: '🚆 交通動線', v: g.access, full: true });
if (g.goshuin) facts.push({ k: '⛩️ 御朱印／印章', v: g.goshuin, full: true });
openItemActionSheet({
kind: 'theme',
poiTag: g.tag || '',
timeStr: g.time || '',
lat: g.lat,
lon: g.lon,
coords: g.coords || '',
area: g.area || '',
hours: g.hours || g.time || '',
closed: '',
instagram: g.instagram || '',
highlight: g.best ? `核心看點｜${g.best}` : '',
desc: g.desc || '',
tips: g.tips || '',
photoNotes: g.photo_tip ? [g.photo_tip] : [],
detailFacts: facts,
kicker: `主題絕景${g.area ? ` · ${g.area}` : ''}`,
title: g.name,
mapUrl: g.map_url || '',
favKey: `theme::${g.name || ''}`,
favScope: 'theme'
});
}
function openPoiCardSheet(poiName, event) {
if (event && event.target && event.target.closest('a, button')) return;
const f = ((globalData && globalData.poi_database) || []).find(item => item.name === poiName);
if (!f) return;
const facts = [];
if (f.price) facts.push({ k: '💳 價位預算', v: f.price });
if (f.hours) facts.push({ k: '🕒 營業時間', v: f.hours });
if (f.closed) facts.push({ k: '🚫 公休日', v: f.closed });
if (f.access) facts.push({ k: '🚶 位置交通', v: f.access, full: true });
if (f.reservation) facts.push({ k: '📌 預約建議', v: f.reservation, full: true });
openItemActionSheet({
kind: 'poi',
poiTag: f.tag || '',
timeStr: f.hours || '',
lat: f.lat,
lon: f.lon,
coords: f.coords || '',
area: f.area || '',
hours: f.hours || '',
closed: f.closed || '',
instagram: f.instagram || '',
highlight: f.signature ? `推薦必點｜${f.signature}` : '',
desc: f.desc || '',
tips: f.tips || '',
detailFacts: facts,
kicker: `探索口袋${f.area ? ` · ${f.area}` : ''}`,
title: f.name,
mapUrl: f.map_url || '',
favKey: `poi::${f.name || ''}`,
favScope: 'poi'
});
}
function initNativeGestures() {
const itinEl = document.getElementById('itinerary');
if (itinEl) {
let startX = 0, startY = 0, tracking = false;
itinEl.addEventListener('touchstart', (e) => {
if (itineraryOverviewMode || e.touches.length !== 1) { tracking = false; return; }
if (e.target.closest('.day-tab-strip, .filter-row, input, textarea, select')) { tracking = false; return; }
startX = e.touches[0].clientX;
startY = e.touches[0].clientY;
tracking = true;
}, { passive: true });
itinEl.addEventListener('touchend', (e) => {
if (!tracking || !e.changedTouches.length) return;
tracking = false;
const dx = e.changedTouches[0].clientX - startX;
const dy = e.changedTouches[0].clientY - startY;
if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.5) {
const days = (globalData && globalData.itinerary) || [];
const curIdx = days.findIndex(d => Number(d.day) === Number(activeDayNum));
if (dx < 0 && curIdx >= 0 && curIdx < days.length - 1) {
selectDayTab(days[curIdx + 1].day, 'next');
} else if (dx > 0 && curIdx > 0) {
selectDayTab(days[curIdx - 1].day, 'prev');
}
}
}, { passive: true });
}
const sheet = document.getElementById('native-sheet');
const grabZone = document.getElementById('sheet-grabber-zone');
if (sheet && grabZone) {
let sy = 0, dragging = false;
grabZone.addEventListener('touchstart', (e) => {
sy = e.touches[0].clientY;
dragging = true;
sheet.style.transition = 'none';
}, { passive: true });
grabZone.addEventListener('touchmove', (e) => {
if (!dragging) return;
const delta = Math.max(0, e.touches[0].clientY - sy);
sheet.style.transform = `translate(-50%, ${delta}px)`;
}, { passive: true });
grabZone.addEventListener('touchend', (e) => {
if (!dragging) return;
dragging = false;
sheet.style.transition = '';
const delta = e.changedTouches[0].clientY - sy;
if (delta > 70) closeNativeSheet();
else sheet.style.transform = '';
}, { passive: true });
}
}
