(function (global) {
'use strict';
const ROLE_PROFILE_KEY = 'tc_companion_profile_v1';
const STATE_PREFIX = 'tc_companion_state_v1_';
function normNameKey(name) {
return String(name || '').toLowerCase().replace(/[\s・\-—（）()「」『』]/g, '');
}
function getTripKey(explicitTripId) {
if (explicitTripId) return explicitTripId;
if (typeof global.getCoreState === 'function') {
const st = global.getCoreState();
if (st && st.currentTripId) return st.currentTripId;
}
return 'default';
}
function getCompanionProfile() {
const def = { role: 'planner', nickname: '我' };
try {
const raw = global.TCStorage ? global.TCStorage.getJson(ROLE_PROFILE_KEY, null) : JSON.parse(localStorage.getItem(ROLE_PROFILE_KEY) || 'null');
if (raw && typeof raw === 'object') {
return {
role: raw.role === 'voter' ? 'voter' : 'planner',
nickname: String(raw.nickname || '我').trim().slice(0, 14) || '我'
};
}
} catch (e) {}
return def;
}
function saveCompanionProfile(patch) {
const cur = getCompanionProfile();
const next = {
role: patch && patch.role ? (patch.role === 'voter' ? 'voter' : 'planner') : cur.role,
nickname: patch && patch.nickname !== undefined ? (String(patch.nickname || '').trim().slice(0, 14) || '我') : cur.nickname
};
try {
if (global.TCStorage) global.TCStorage.setJson(ROLE_PROFILE_KEY, next);
else localStorage.setItem(ROLE_PROFILE_KEY, JSON.stringify(next));
} catch (e) {}
return next;
}
function getTripSyncState(tripId) {
const tid = getTripKey(tripId);
const def = {
myLikes: {},
myPasses: [],
companions: {},
lastSyncAt: 0,
dirtySwipes: 0,
dirtyItinerary: 0,
dirtyPocket: 0,
nudgeDismissedUntil: 0
};
try {
const raw = global.TCStorage
? global.TCStorage.getJson(STATE_PREFIX + tid, null)
: JSON.parse(localStorage.getItem(STATE_PREFIX + tid) || 'null');
if (raw && typeof raw === 'object') {
return {
...def,
...raw,
myLikes: (raw.myLikes && typeof raw.myLikes === 'object') ? raw.myLikes : {},
myPasses: Array.isArray(raw.myPasses) ? raw.myPasses : [],
companions: (raw.companions && typeof raw.companions === 'object') ? raw.companions : {}
};
}
} catch (e) {}
return def;
}
function saveTripSyncState(state, tripId) {
const tid = getTripKey(tripId);
try {
if (global.TCStorage) global.TCStorage.setJson(STATE_PREFIX + tid, state);
else localStorage.setItem(STATE_PREFIX + tid, JSON.stringify(state));
} catch (e) {}
}
function recordMySwipeVote(item, direction, noteText = '') {
if (!item) return;
const st = getTripSyncState();
const pid = String(item.placeId || '').trim();
const nKey = normNameKey(item.name);
const key = pid || nKey;
if (!key) return;
if (direction === 'like') {
st.myLikes[key] = {
id: pid,
name: String(item.name || '').trim(),
area: String(item.area || '').trim(),
cat: String(item.category || item.tag || '').trim(),
note: String(noteText || (st.myLikes[key] && st.myLikes[key].note) || '').trim().slice(0, 60),
ts: Date.now()
};
st.myPasses = st.myPasses.filter(k => k !== key && k !== nKey);
st.dirtySwipes = (st.dirtySwipes || 0) + 1;
} else if (direction === 'pass') {
delete st.myLikes[key];
if (!st.myPasses.includes(key)) st.myPasses.push(key);
if (st.myPasses.length > 200) st.myPasses = st.myPasses.slice(-200);
}
saveTripSyncState(st);
}
function recordMyPocketReaction(spotName, liked, area = '', tag = '', noteText = '') {
const nKey = normNameKey(spotName);
if (!nKey) return;
const st = getTripSyncState();
if (liked) {
st.myLikes[nKey] = {
id: '',
name: String(spotName || '').trim(),
area: String(area || '').trim(),
cat: String(tag || '').trim(),
note: String(noteText || (st.myLikes[nKey] && st.myLikes[nKey].note) || '').trim().slice(0, 60),
ts: Date.now()
};
st.dirtyPocket = (st.dirtyPocket || 0) + 1;
} else {
delete st.myLikes[nKey];
}
saveTripSyncState(st);
}
function markSyncDirty(kind, tripId) {
const st = getTripSyncState(tripId);
if (kind === 'itinerary') st.dirtyItinerary = (st.dirtyItinerary || 0) + 1;
else if (kind === 'pocket') st.dirtyPocket = (st.dirtyPocket || 0) + 1;
else st.dirtySwipes = (st.dirtySwipes || 0) + 1;
saveTripSyncState(st, tripId);
}
function markSyncClean(tripId) {
const st = getTripSyncState(tripId);
st.lastSyncAt = Date.now();
st.dirtySwipes = 0;
st.dirtyItinerary = 0;
st.dirtyPocket = 0;
st.nudgeDismissedUntil = 0;
saveTripSyncState(st, tripId);
}
function dismissSyncNudge(hours = 12) {
const st = getTripSyncState();
st.nudgeDismissedUntil = Date.now() + hours * 3600 * 1000;
saveTripSyncState(st);
}
function buildOutgoingVotePack() {
const prof = getCompanionProfile();
const st = getTripSyncState();
const gd = typeof global.getCoreState === 'function' ? global.getCoreState().globalData : null;
const likesMap = {};
Object.values(st.myLikes || {}).forEach(v => {
if (!v || !v.name) return;
const k = v.id || normNameKey(v.name);
likesMap[k] = {
id: v.id || '',
n: v.name,
a: v.area || '',
c: v.cat || '',
nt: v.note || ''
};
});
if (gd && typeof global.isFavItem === 'function') {
(gd.poi_database || []).forEach(p => {
if (p && p.name && global.isFavItem(`poi::${p.name}`)) {
const k = normNameKey(p.name);
if (!likesMap[k]) likesMap[k] = { id: '', n: p.name, a: p.area || '', c: p.tag || '美食', nt: '' };
}
});
(gd.theme_guide || []).forEach(g => {
if (g && g.name && global.isFavItem(`theme::${g.name}`)) {
const k = normNameKey(g.name);
if (!likesMap[k]) likesMap[k] = { id: '', n: g.name, a: g.area || '', c: g.tag || '景點', nt: '' };
}
});
}
return {
u: prof.nickname || '旅伴',
r: prof.role,
ts: Date.now(),
l: Object.values(likesMap).slice(0, 80)
};
}
function mergeCompanionVotePack(votePack, tripId) {
if (!votePack || !Array.isArray(votePack.l)) {
return { companionName: '旅伴', totalReceived: 0, consensusMatches: [], companionWants: [] };
}
const st = getTripSyncState(tripId);
const myProf = getCompanionProfile();
let compName = String(votePack.u || '旅伴').trim().slice(0, 14) || '旅伴';
if (compName === myProf.nickname) compName = `${compName}(旅伴)`;
const compLikes = {};
votePack.l.forEach(item => {
if (!item || !item.n) return;
const k = item.id || normNameKey(item.n);
compLikes[k] = {
id: item.id || '',
name: item.n,
area: item.a || '',
cat: item.c || '',
note: item.nt || ''
};
});
st.companions[compName] = {
role: votePack.r === 'voter' ? 'voter' : 'planner',
likes: compLikes,
updatedAt: votePack.ts || Date.now()
};
st.lastSyncAt = Date.now();
saveTripSyncState(st, tripId);
const myLikedKeys = new Set(Object.keys(st.myLikes || {}));
const myLikedNames = new Set(Object.values(st.myLikes || {}).map(x => normNameKey(x.name)));
const gd = typeof global.getCoreState === 'function' ? global.getCoreState().globalData : null;
if (gd && typeof global.isFavItem === 'function') {
(gd.poi_database || []).forEach(p => { if (p && p.name && global.isFavItem(`poi::${p.name}`)) myLikedNames.add(normNameKey(p.name)); });
(gd.theme_guide || []).forEach(g => { if (g && g.name && global.isFavItem(`theme::${g.name}`)) myLikedNames.add(normNameKey(g.name)); });
}
const consensusMatches = [];
const companionWants = [];
Object.values(compLikes).forEach(cl => {
const nk = normNameKey(cl.name);
const iLiked = (cl.id && myLikedKeys.has(cl.id)) || myLikedNames.has(nk);
if (iLiked) consensusMatches.push(cl);
else companionWants.push(cl);
});
return {
companionName: compName,
totalReceived: Object.keys(compLikes).length,
consensusMatches,
companionWants
};
}
function getCompanionMatchInfo(placeId, spotName, tripId) {
const st = getTripSyncState(tripId);
const pid = String(placeId || '').trim();
const nk = normNameKey(spotName);
if (!pid && !nk) return { isConsensus: false, companionWants: false, likedBy: [], notes: [] };
let iLiked = Boolean((pid && st.myLikes[pid]) || (nk && st.myLikes[nk]));
if (!iLiked && nk) {
iLiked = Object.values(st.myLikes || {}).some(v => normNameKey(v.name) === nk);
}
if (!iLiked && spotName && typeof global.isFavItem === 'function') {
iLiked = global.isFavItem(`poi::${spotName}`) || global.isFavItem(`theme::${spotName}`);
}
const likedBy = [];
const notes = [];
Object.entries(st.companions || {}).forEach(([compName, compData]) => {
if (!compData || !compData.likes) return;
let hit = (pid && compData.likes[pid]) || (nk && compData.likes[nk]) || null;
if (!hit && nk) {
hit = Object.values(compData.likes).find(v => normNameKey(v.name) === nk) || null;
}
if (hit) {
likedBy.push(compName);
if (hit.note) notes.push({ by: compName, text: hit.note });
}
});
const isConsensus = iLiked && likedBy.length > 0;
const companionWants = !iLiked && likedBy.length > 0;
return {
iLiked,
isConsensus,
companionWants,
likedBy,
totalLikes: (iLiked ? 1 : 0) + likedBy.length,
notes
};
}
function getConsensusDashboardLists(tripId) {
const st = getTripSyncState(tripId);
const consensus = [];
const wants = [];
const seen = new Set();
Object.entries(st.companions || {}).forEach(([compName, compData]) => {
if (!compData || !compData.likes) return;
Object.values(compData.likes).forEach(cl => {
const k = cl.id || normNameKey(cl.name);
if (!k || seen.has(k)) return;
seen.add(k);
const info = getCompanionMatchInfo(cl.id, cl.name, tripId);
const row = { ...cl, likedBy: info.likedBy, totalLikes: info.totalLikes, notes: info.notes };
if (info.isConsensus) consensus.push(row);
else if (info.companionWants) wants.push(row);
});
});
return {
companions: Object.entries(st.companions || {}).map(([name, c]) => ({
name,
role: c.role,
count: Object.keys(c.likes || {}).length,
updatedAt: c.updatedAt || 0
})),
consensus,
wants
};
}
function parseSlotRangeMins(timeStr) {
const matches = String(timeStr || '').match(/(\d{1,2}):(\d{2})/g);
if (!matches || !matches.length) return null;
const toM = (t) => {
const parts = t.split(':').map(Number);
return parts[0] * 60 + parts[1];
};
const start = toM(matches[0]);
const end = matches.length >= 2 ? toM(matches[1]) : start + 60;
return { start, end: end < start ? end + 1440 : end };
}
function getDestinationLocalClockInfo(gd) {
const now = new Date();
let todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
let nowMins = now.getHours() * 60 + now.getMinutes();
try {
const firstDay = gd && gd.itinerary && gd.itinerary[0];
if (firstDay && typeof global.resolveContextCoords === 'function' && typeof global.getDestinationNowParts === 'function') {
const c = global.resolveContextCoords({ dayNum: firstDay.day, title: firstDay.title, coords: firstDay.coords });
const dn = global.getDestinationNowParts({ dayNum: firstDay.day }, c);
if (dn && typeof dn.mins === 'number' && !isNaN(dn.mins)) {
nowMins = dn.mins;
}
}
} catch (e) {}
return { todayIso, nowMins, curHour: Math.floor(nowMins / 60) };
}
function getTripDayDiff(gd, todayIso) {
const firstDate = gd && gd.itinerary && gd.itinerary[0] && gd.itinerary[0].date_full;
if (!firstDate || !/^\d{4}-\d{2}-\d{2}$/.test(firstDate)) return null;
const p = firstDate.split('-').map(Number);
const start = new Date(p[0], p[1] - 1, p[2]);
const tp = String(todayIso || '').split('-').map(Number);
const today = tp.length === 3 ? new Date(tp[0], tp[1] - 1, tp[2]) : new Date();
today.setHours(0, 0, 0, 0);
const diffStart = Math.round((start - today) / 86400000);
const totalDays = (gd.itinerary || []).length || 1;
const todayDayObj = (gd.itinerary || []).find(d => d && d.date_full === todayIso) || null;
return { diffStart, inTrip: diffStart <= 0 && diffStart > -totalDays, todayDayObj };
}
function cleanShortSlotTitle(rawAct) {
const s = String(rawAct || '').replace(/^(【[^】]+】)?\s*[^：:]{2,12}[：:]\s*/, '').replace(/[（(][^）)]*[）)]/g, '').trim();
return (s || String(rawAct || '').trim()).slice(0, 14);
}
function detectDaytimeGapNudge(todayDayObj, nowMins, dirtyCount, hoursSinceSync, hasCompanion) {
if (!todayDayObj) return null;
const hasPendingChanges = dirtyCount >= 1;
if (hoursSinceSync < 1.5) return null;
const MEAL_RE = /早餐|早午餐|午餐|中餐|咖啡|喫茶|brunch|breakfast|lunch|cafe|coffee|食堂|拉麵|壽司|燒肉|餐廳|早茶|點心/i;
const TRANSIT_RE = /搭|移動|新幹線|名鐵|jr|地鐵|捷運|電車|火車|巴士|客運|接駁|轉乘|機場|計程車|步行|單車|➔|→/i;
const slots = (Array.isArray(todayDayObj.schedule) ? todayDayObj.schedule : [])
.map(s => {
const rng = parseSlotRangeMins(s.time);
if (!rng) return null;
const hay = `${s.activity || ''} ${s.desc || ''}`;
return {
start: rng.start,
end: rng.end,
title: cleanShortSlotTitle(s.activity),
isMeal: MEAL_RE.test(hay) && rng.start <= 14 * 60 + 30,
isTransit: Boolean(s.transport) || TRANSIT_RE.test(String(s.activity || ''))
};
})
.filter(Boolean)
.sort((a, b) => a.start - b.start);
if (nowMins >= 8 * 60 && nowMins <= 15 * 60 + 30) {
for (let i = 0; i < slots.length; i++) {
const cur = slots[i];
if (!cur.isMeal) continue;
const nxt = slots[i + 1] || null;
const windowStart = cur.end - 15;
const windowEnd = nxt ? nxt.start : Math.min(15 * 60 + 30, cur.end + 75);
if (nowMins >= windowStart && nowMins <= windowEnd) {
if (hasPendingChanges || (hasCompanion && hoursSinceSync >= 4)) {
const minsToNext = nxt ? Math.max(0, nxt.start - nowMins) : 0;
const nextHint = nxt
? (minsToNext > 0 ? `距「${nxt.title}」還有 ${minsToNext} 分` : `準備前往「${nxt.title}」`)
: '早午餐收尾空檔';
return {
id: 'post_meal_gap',
icon: '☕',
title: `早午餐空檔・${nextHint}`,
sub: hasPendingChanges
? `剛記下 ${dirtyCount} 筆新想法！趁下一站出發前掃碼同步下午／晚上計畫`
: '對下午或晚上有新想法嗎？趁出發前與旅伴掃碼對表（免開瀏覽器）',
cta: '📷 空檔同步'
};
}
}
}
}
if (nowMins >= 7 * 60 + 30 && nowMins <= 18 * 60 + 30 && hasPendingChanges) {
const curTransit = slots.find(s => s.isTransit && nowMins >= s.start - 5 && nowMins <= s.end + 10);
if (curTransit) {
return {
id: 'transit_gap',
icon: '🚆',
title: '交通移動空檔・同步下午／晚上新點子',
sub: `你有 ${dirtyCount} 筆新收藏或調整，趁搭車時間跟旅伴掃碼同步共識`,
cta: '📷 搭車同步'
};
}
}
if (nowMins >= 8 * 60 && nowMins <= 14 * 60 + 30) {
const busyInside = slots.some(s => !s.isMeal && !s.isTransit && nowMins >= s.start && nowMins < s.end - 10);
if (!busyInside && (hasPendingChanges || (hasCompanion && nowMins >= 11 * 60 + 30 && hoursSinceSync >= 6))) {
const nextSlot = slots.find(s => s.start > nowMins) || null;
const minsLeft = nextSlot ? (nextSlot.start - nowMins) : 0;
const slotText = (nextSlot && minsLeft >= 10 && minsLeft <= 120)
? `距「${nextSlot.title}」還有 ${minsLeft} 分`
: (nowMins < 11 * 60 ? '早上出發空檔' : '午間銜接空檔');
return {
id: 'morning_midday_gap',
icon: '🌤️',
title: `${slotText}・同步下午／晚上想法`,
sub: hasPendingChanges
? `剛累積 ${dirtyCount} 筆新靈感，趁下一站前跟旅伴交換口袋與行程`
: '趁出發前的空檔跟旅伴對一下下午與晚上的口袋清單',
cta: '📷 出碼同步'
};
}
}
return null;
}
function getSmartSyncNudge(context = 'dashboard', extra = {}) {
const st = getTripSyncState();
if (st.nudgeDismissedUntil && Date.now() < st.nudgeDismissedUntil) return null;
const prof = getCompanionProfile();
const gd = typeof global.getCoreState === 'function' ? global.getCoreState().globalData : null;
if (!gd) return null;
const clock = getDestinationLocalClockInfo(gd);
const timing = getTripDayDiff(gd, clock.todayIso);
const hoursSinceSync = st.lastSyncAt ? (Date.now() - st.lastSyncAt) / 3600000 : 999;
const dirtySpots = (st.dirtySwipes || 0) + (st.dirtyPocket || 0);
const totalDirty = dirtySpots + (st.dirtyItinerary || 0);
const hasCompanion = Object.keys(st.companions || {}).length > 0;
if (context === 'radar') {
if ((st.dirtySwipes || 0) >= 5) {
return {
id: 'swipe_batch',
icon: '💘',
title: `你新收了 ${st.dirtySwipes} 間心動店`,
sub: '出碼或複製短碼給旅伴，立刻看雙方「🔥 旅伴共識」配對結果',
cta: '📷 出碼配對'
};
}
if (extra && extra.deckEmpty && (st.dirtySwipes || 0) >= 2) {
return {
id: 'deck_done',
icon: '🎉',
title: '這批雷達卡片滑完了！',
sub: `共有 ${st.dirtySwipes} 間新收藏尚未同步給旅伴`,
cta: '📷 同步心願單'
};
}
return null;
}
if (context === 'itinerary') {
if (!timing || !timing.inTrip || !timing.todayDayObj) return null;
if (extra && extra.dayNum && Number(extra.dayNum) !== Number(timing.todayDayObj.day)) return null;
return detectDaytimeGapNudge(timing.todayDayObj, clock.nowMins, totalDirty, hoursSinceSync, hasCompanion);
}
if (prof.role === 'planner' && (st.dirtyItinerary || 0) > 0) {
return {
id: 'itin_updated',
icon: '📦',
title: '行程已更新新版',
sub: '在 App 內出 QR Code 或短碼，旅伴免開瀏覽器就能無痛智慧合併',
cta: '📷 出碼同步'
};
}
if (timing && timing.inTrip && timing.todayDayObj) {
const daytimeNudge = detectDaytimeGapNudge(timing.todayDayObj, clock.nowMins, totalDirty, hoursSinceSync, hasCompanion);
if (daytimeNudge) return daytimeNudge;
}
if (timing && hoursSinceSync >= 24) {
if (timing.diffStart === 1) {
return {
id: 'pretrip_d1',
icon: '✈️',
title: '明天出發！最後一次跟旅伴對表同步',
sub: '確認雙方手機裡的行程、票宿與口袋備案都是最新版本',
cta: '📷 立即同步'
};
}
if (timing.diffStart === 7) {
return {
id: 'pretrip_d7',
icon: '🗓️',
title: '出發倒數 7 天：同步口袋共識',
sub: '跟旅伴交換滑卡心願單，趁現在把高人氣餐廳訂位搞定',
cta: '💘 看配對同步'
};
}
}
if (timing && timing.inTrip && clock.curHour >= 20 && dirtySpots >= 2 && hoursSinceSync >= 12) {
return {
id: 'evening_wrap',
icon: '🌙',
title: `今天挖到 ${dirtySpots} 間新口袋好店`,
sub: '睡前跟旅伴面對面掃碼同步明日備案（免開瀏覽器）',
cta: '📷 睡前同步'
};
}
if ((st.dirtySwipes || 0) >= 5) {
return {
id: 'dash_swipes',
icon: '💘',
title: `累積 ${st.dirtySwipes} 間新滑卡收藏待同步`,
sub: '與旅伴掃碼交換投票，立即配對雙方都想去的店',
cta: '📷 出碼同步'
};
}
return null;
}
function renderSmartSyncNudgeBannerHtml(context = 'dashboard', extra = {}) {
const nudge = getSmartSyncNudge(context, extra);
if (!nudge) return '';
const esc = global.escapeHtmlInline || (s => String(s || ''));
const snoozeHours = ['post_meal_gap', 'transit_gap', 'morning_midday_gap'].includes(nudge.id) ? 3 : 12;
return `
<div class="sync-nudge-card" id="sync-nudge-${nudge.id}">
<div class="sync-nudge-left">
<span class="sync-nudge-ico">${nudge.icon}</span>
<div class="sync-nudge-text">
<div class="sync-nudge-title">${esc(nudge.title)}</div>
<div class="sync-nudge-sub">${esc(nudge.sub)}</div>
</div>
</div>
<div class="sync-nudge-acts">
<button type="button" class="sync-nudge-btn" onclick="openShareTripSheet('send')">${esc(nudge.cta)}</button>
<button type="button" class="sync-nudge-close" onclick="dismissSmartSyncNudgeBanner(${snoozeHours})" aria-label="稍後提醒">✕</button>
</div>
</div>`;
}
function dismissSmartSyncNudgeBanner(hours = 12) {
if (typeof hapticTick === 'function') hapticTick(6);
dismissSyncNudge(Number(hours) || 12);
document.querySelectorAll('.sync-nudge-card').forEach(el => el.remove());
}
global.TCCompanion = {
normNameKey,
getCompanionProfile,
saveCompanionProfile,
getTripSyncState,
recordMySwipeVote,
recordMyPocketReaction,
markSyncDirty,
markSyncClean,
dismissSyncNudge,
buildOutgoingVotePack,
mergeCompanionVotePack,
getCompanionMatchInfo,
getConsensusDashboardLists,
getSmartSyncNudge,
detectDaytimeGapNudge
};
global.renderSmartSyncNudgeBannerHtml = renderSmartSyncNudgeBannerHtml;
global.dismissSmartSyncNudgeBanner = dismissSmartSyncNudgeBanner;
})(window);
