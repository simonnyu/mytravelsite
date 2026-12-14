const USER_TASTE_PROFILE_KEY = 'trip_user_taste_profile_v1';
const RADAR_ENRICH_CACHE_KEY = 'trip_radar_enrich_v1';
let radarViewMode = 'swipe';
let radarShowPastOverride = false;
let radarSwipeHistory = [];
let radarEnrichCache = {};
let radarEnrichState = { loading: false, progressMsg: '', errorMsg: '', scope: '' };
let radarEnrichAbort = null;
try {
radarEnrichCache = TCStorage.getJson(RADAR_ENRICH_CACHE_KEY, {}) || {};
} catch (e) { radarEnrichCache = {}; }
function saveRadarEnrichCache() {
try {
const keys = Object.keys(radarEnrichCache);
if (keys.length > 120) {
keys.sort((a, b) => (radarEnrichCache[a]?.ts || 0) - (radarEnrichCache[b]?.ts || 0))
.slice(0, keys.length - 100)
.forEach(k => delete radarEnrichCache[k]);
}
TCStorage.setJson(RADAR_ENRICH_CACHE_KEY, radarEnrichCache);
} catch (e) {}
}
const RADAR_CATEGORY_PROFILES = {
cafe: {
id: 'cafe',
label: '獨立咖啡・茶館',
accentCls: 'tone-cafe',
svg: 'coffee',
k1: '豆款／茶飲特色',
k2: '座位・低消',
k3: '獨坐・外帶',
aiGuide: 'f1=主打豆款或茶飲特色(≤18字), f2=座位安靜度與低消或限時(≤18字), f3=一人獨坐或外帶友善度(≤18字)'
},
dining: {
id: 'dining',
label: '在地餐食・料理',
accentCls: 'tone-dining',
svg: 'utensils',
k1: '招牌必點',
k2: '價位・付款',
k3: '候位・單人',
aiGuide: 'f1=招牌料理或菜系亮點(≤18字), f2=人均區間與付款習慣(≤18字), f3=訂位排隊與單人入座友善度(≤18字)'
},
bar: {
id: 'bar',
label: '酒吧・精釀小酌',
accentCls: 'tone-bar',
svg: 'wine',
k1: '主打酒款',
k2: '氣氛・吧台',
k3: '低消・營業',
aiGuide: 'f1=精釀或調酒特色(≤18字), f2=吧台與空間氛圍(≤18字), f3=有無桌費低消與深夜營業狀況(≤18字)'
},
sweet: {
id: 'sweet',
label: '甜點・烘焙・伴手',
accentCls: 'tone-sweet',
svg: 'cake',
k1: '必買品項',
k2: '內用・外帶',
k3: '售完・排隊',
aiGuide: 'f1=招牌甜點或伴手禮(≤18字), f2=內用座位或適合帶回飯店(≤18字), f3=熱門售完時段或排隊情況(≤18字)'
},
culture: {
id: 'culture',
label: '建築・古蹟・展館',
accentCls: 'tone-culture',
svg: 'landmark',
k1: '核心必看',
k2: '門票・休館',
k3: '停留・動線',
aiGuide: 'f1=建築或館藏核心看點(≤18字), f2=門票費用與休館或預約規定(≤18字), f3=建議停留時間與參觀動線(≤18字)'
},
view: {
id: 'view',
label: '風景・庭園・展望',
accentCls: 'tone-view',
svg: 'camera',
k1: '最佳光線',
k2: '步道・天候',
k3: '門票・停留',
aiGuide: 'f1=順光或夜景黃金窗口(≤18字), f2=步行地形與雨天／防風影響(≤18字), f3=免費或門票與建議停留時間(≤18字)'
}
};
function mapCategoryToRadarProfile(catLabel) {
const s = String(catLabel || '');
if (s.includes('咖啡') || s.includes('茶館')) return RADAR_CATEGORY_PROFILES.cafe;
if (s.includes('酒吧') || s.includes('小酌')) return RADAR_CATEGORY_PROFILES.bar;
if (s.includes('甜點') || s.includes('烘焙') || s.includes('伴手')) return RADAR_CATEGORY_PROFILES.sweet;
if (s.includes('自然') || s.includes('庭園') || s.includes('展望')) return RADAR_CATEGORY_PROFILES.view;
if (s.includes('宗教') || s.includes('聖地') || s.includes('建築') || s.includes('博物館') || s.includes('街區')) return RADAR_CATEGORY_PROFILES.culture;
return RADAR_CATEGORY_PROFILES.dining;
}
const TASTE_ONB_OPTIONS_I18N = {
'zh-TW': {
companions: [
{ id: 'solo', label: '🧍 獨旅自由行', prompt: '獨旅（偏好吧台／一人友善）' },
{ id: 'couple', label: '💑 情侶／伴侶', prompt: '情侶／伴侶同行（重視氣氛與質感）' },
{ id: 'friends', label: '👯 好友吃喝團', prompt: '好友同行（適合分食、聚餐與熱鬧探險）' },
{ id: 'family', label: '👨‍👩‍👧 親子家庭', prompt: '親子家庭（需親子友善空間、動線平緩）' },
{ id: 'elders', label: '🧓 帶長輩同行', prompt: '帶長輩孝親（少爬坡、座位舒適、節奏舒緩）' },
{ id: 'workation', label: '💻 邊玩邊遠距工作', prompt: '遠距工作旅人（重視安靜、Wi-Fi／插座與午休快閃）' }
],
planningStyles: [
{ id: 'j_plan', label: '📋 事前排定（偏 J）', prompt: '偏 J 人：重視順路動線、提前訂位與明確備案' },
{ id: 'balanced', label: '⚖️ 定骨幹留彈性', prompt: '混合型：每天保留主軸重點，其餘依天氣體力彈性微調' },
{ id: 'p_free', label: '🎲 隨興探索（偏 P）', prompt: '偏 P 人：不愛被預約綁死，偏好免預約、現場可隨時走進的去處' }
],
tripPaces: [
{ id: 'packed', label: '🏃 行軍充實版', sub: '一天 5+ 點・拚效率', prompt: '行軍充實版（優先出餐快、距離近、免久候、順路好串）' },
{ id: 'moderate', label: '🚶 適中順遊版', sub: '一天 3–4 點・有喘息', prompt: '適中順遊版（動線順暢、保留咖啡歇腳空檔）' },
{ id: 'flexible', label: '🌊 彈性機動版', sub: '1–2 主軸・看心情加減', prompt: '彈性機動版（優先免預約、隨時可進可退、雨天好備案）' },
{ id: 'slow', label: '🛋️ 慢活放空版', sub: '睡飽出門・深度細品', prompt: '慢活放空版（優先不限時、空間舒適、適合久坐放空）' }
],
interests: [
{ id: '街頭小吃／市集美食', label: '🍽️ 街頭小吃／市集美食', cat: 'dining' },
{ id: '職人料理／口碑名店', label: '⭐ 職人料理／口碑名店', cat: 'dining' },
{ id: '精品咖啡／茶館', label: '☕ 精品咖啡／茶館', cat: 'cafe' },
{ id: '甜點／烘焙／伴手', label: '🥐 甜點／烘焙／伴手', cat: 'sweet' },
{ id: '酒吧／餐酒館／微醺', label: '🍷 酒吧／餐酒館／微醺', cat: 'bar' },
{ id: '逛街購物／市集／古著', label: '🛍️ 逛街購物／市集／古著', cat: 'dining' },
{ id: '建築／美術館／古蹟', label: '🏛️ 建築／美術館／古蹟', cat: 'culture' },
{ id: '自然風景／海景／步道', label: '🌿 自然風景／海景／步道', cat: 'view' },
{ id: '樂園／體驗活動', label: '🎢 樂園／體驗活動', cat: 'view' },
{ id: '療癒放鬆／SPA／海灘', label: '🧘 療癒放鬆／SPA／海灘', cat: 'view' },
{ id: '獨立書店／唱片／潮流次文化', label: '🎵 獨立書店／唱片／潮流次文化', cat: 'culture' }
],
discoveryStyles: [
{ id: 'popular', label: '🔥 經典名店派', sub: '人氣口碑穩妥', prompt: '偏經典口碑名店（Places 採 POPULARITY 排序）' },
{ id: 'balanced', label: '⚖️ 均衡混搭', sub: '名店與小店並行', prompt: '名店與在地小店混搭' },
{ id: 'gems', label: '🌱 探店挖潛力股', sub: '距離優先・挖巷弄新店', prompt: '偏好巷弄新開與低調實力小店，避開過度曝光打卡店（Places 採 DISTANCE 排序）' }
],
budgets: [
{ id: 'budget', label: '🪙 平價高 CP', prompt: '偏平價高 CP 值' },
{ id: 'mid', label: '💳 質感中價', prompt: '中等價位講究質感' },
{ id: 'splurge', label: '🥂 偶爾犒賞', prompt: '願意為高質感料理或體驗提高預算' }
],
queues: [
{ id: 'no_queue', label: '🚫 絕不排隊', prompt: '排斥排隊（避開大排長龍名店）' },
{ id: 'short_queue', label: '⏳ 30 分內可', prompt: '可接受 20–30 分鐘內排隊' },
{ id: 'any_queue', label: '🔥 名店照排', prompt: '只要夠經典，名店願意排隊' }
],
walks: [
{ id: 'love_walk', label: '👟 愛散步暴走', prompt: '喜歡步行探索街區（15 分鐘內皆可）' },
{ id: 'transit_mix', label: '🚇 搭車為主', prompt: '大眾運輸為主、步行 10 分鐘內佳' },
{ id: 'save_energy', label: '🚕 少走省體力', prompt: '盡量減少走路與爬坡（近車站／計程車優先）' }
],
avoids: [
'避開觀光團打卡店', '避開連鎖速食', '不排 10:00 前早鳥', '下雨室內優先', '不愛預約綁死',
'不吃牛', '不吃豬', '不吃海鮮／生食', '蔬食／素食', '不吃辣', '推車／無障礙優先'
]
},
en: {
companions: [
{ id: 'solo', label: '🧍 Solo Travel', prompt: 'Solo traveler (counter/solo-friendly)' },
{ id: 'couple', label: '💑 Couple / Partner', prompt: 'Couple / partner (atmosphere & quality)' },
{ id: 'friends', label: '👯 Friends Foodie Trip', prompt: 'Friends trip (sharing, dining & exploration)' },
{ id: 'family', label: '👨‍👩‍👧 Family with Kids', prompt: 'Family with kids (kid-friendly & easy access)' },
{ id: 'elders', label: '🧓 Senior-Friendly', prompt: 'Senior-friendly (minimal stairs, comfortable seating)' },
{ id: 'workation', label: '💻 Workation', prompt: 'Workation (quiet spot, Wi-Fi/power & quick breaks)' }
],
planningStyles: [
{ id: 'j_plan', label: '📋 Structured (J)', prompt: 'J-style: clear route, reservations & backups' },
{ id: 'balanced', label: '⚖️ Backbone + Flex', prompt: 'Balanced: key anchors with flexible pacing' },
{ id: 'p_free', label: '🎲 Spontaneous (P)', prompt: 'P-style: no rigid bookings, walk-in friendly' }
],
tripPaces: [
{ id: 'packed', label: '🏃 Packed Pace', sub: '5+ stops/day · High efficiency', prompt: 'Packed pace (5+ stops/day, fast & close)' },
{ id: 'moderate', label: '🚶 Balanced Pace', sub: '3–4 stops/day · Breathing room', prompt: 'Balanced pace (3–4 stops/day with coffee breaks)' },
{ id: 'flexible', label: '🌊 Flexible Flow', sub: '1–2 anchors · Mood-driven', prompt: 'Flexible flow (1–2 anchors, open slots for radar)' },
{ id: 'slow', label: '🛋️ Slow & Easy', sub: 'Late start · Deep dive', prompt: 'Slow & easy (late start, unhurried & cozy)' }
],
interests: [
{ id: '街頭小吃／市集美食', label: '🍽️ Street Food & Markets', cat: 'dining' },
{ id: '職人料理／口碑名店', label: '⭐ Craft & Acclaimed Dining', cat: 'dining' },
{ id: '精品咖啡／茶館', label: '☕ Specialty Coffee & Tea', cat: 'cafe' },
{ id: '甜點／烘焙／伴手', label: '🥐 Bakery, Sweets & Gifts', cat: 'sweet' },
{ id: '酒吧／餐酒館／微醺', label: '🍷 Bars, Wine & Drinks', cat: 'bar' },
{ id: '逛街購物／市集／古著', label: '🛍️ Shopping, Markets & Vintage', cat: 'dining' },
{ id: '建築／美術館／古蹟', label: '🏛️ Architecture, Art & Heritage', cat: 'culture' },
{ id: '自然風景／海景／步道', label: '🌿 Nature, Coast & Trails', cat: 'view' },
{ id: '樂園／體驗活動', label: '🎢 Attractions & Activities', cat: 'view' },
{ id: '療癒放鬆／SPA／海灘', label: '🧘 Wellness, Spa & Beach', cat: 'view' },
{ id: '獨立書店／唱片／潮流次文化', label: '🎵 Bookstores, Vinyl & Subculture', cat: 'culture' }
],
discoveryStyles: [
{ id: 'popular', label: '🔥 Popular Picks', sub: 'High review & popularity', prompt: 'Popular classics (Places POPULARITY sort)' },
{ id: 'balanced', label: '⚖️ Balanced Mix', sub: 'Classics + local spots', prompt: 'Balanced mix of classics and local spots' },
{ id: 'gems', label: '🌱 Hidden Gems', sub: 'Distance-first · Local finds', prompt: 'Hidden local gems over tourist traps (Places DISTANCE sort)' }
],
budgets: [
{ id: 'budget', label: '🪙 Budget Value', prompt: 'Budget-friendly high value' },
{ id: 'mid', label: '💳 Mid-Range', prompt: 'Mid-range quality focus' },
{ id: 'splurge', label: '🥂 Treat Yourself', prompt: 'Willing to splurge on special meals/experiences' }
],
queues: [
{ id: 'no_queue', label: '🚫 No Queues', prompt: 'Avoid long lines' },
{ id: 'short_queue', label: '⏳ Up to 30m', prompt: 'Okay with short waits under 30 mins' },
{ id: 'any_queue', label: '🔥 Worth the Wait', prompt: 'Willing to queue for standout classics' }
],
walks: [
{ id: 'love_walk', label: '👟 Love Walking', prompt: 'Enjoy walking neighborhoods (up to 15m)' },
{ id: 'transit_mix', label: '🚇 Transit + Walk', prompt: 'Mostly transit, walk under 10m' },
{ id: 'save_energy', label: '🚕 Low Walk', prompt: 'Minimize walking & hills (near station/taxi)' }
],
avoids: [
'避開觀光團打卡店', '避開連鎖速食', '不排 10:00 前早鳥', '下雨室內優先', '不愛預約綁死',
'不吃牛', '不吃豬', '不吃海鮮／生食', '蔬食／素食', '不吃辣', '推車／無障礙優先'
]
}
};
const AVOID_EN_LABELS = {
'避開觀光團打卡店': 'No Tourist Traps',
'避開連鎖速食': 'No Fast Food Chains',
'不排 10:00 前早鳥': 'No Before-10am Stops',
'下雨室內優先': 'Indoor First When Rainy',
'不愛預約綁死': 'Avoid Strict Bookings',
'不吃牛': 'No Beef',
'不吃豬': 'No Pork',
'不吃海鮮／生食': 'No Seafood / Raw',
'蔬食／素食': 'Vegetarian',
'不吃辣': 'No Spicy Food',
'推車／無障礙優先': 'Stroller / Accessible'
};
function getTasteOptionsPack() {
const lang = (typeof getAppLang === 'function' && getAppLang() === 'en') ? 'en' : 'zh-TW';
return TASTE_ONB_OPTIONS_I18N[lang] || TASTE_ONB_OPTIONS_I18N['zh-TW'];
}
const TASTE_ONB_OPTIONS = TASTE_ONB_OPTIONS_I18N['zh-TW'];
function getUserTasteProfile() {
const def = {
version: 3,
onboarded: false,
onboardingDismissed: false,
companion: '',
planningStyle: '',
tripPace: '',
discoveryStyle: '',
interests: [],
budgetStyle: '',
queueTolerance: '',
walkStyle: '',
tagScores: {},
catScores: {},
implicitStats: { likeDistSum: 0, likeDistN: 0, passDistSum: 0, passDistN: 0, likeRevSum: 0, likeRevN: 0 },
customLikes: [],
customAvoids: [],
customNote: '',
likeCount: 0,
passCount: 0,
updatedAt: 0
};
try {
const raw = TCStorage.getJson(USER_TASTE_PROFILE_KEY, null);
if (raw && typeof raw === 'object') {
return {
...def,
onboarded: Boolean(raw.onboarded),
onboardingDismissed: Boolean(raw.onboardingDismissed),
companion: String(raw.companion || '').trim(),
planningStyle: String(raw.planningStyle || '').trim(),
tripPace: String(raw.tripPace || '').trim(),
discoveryStyle: String(raw.discoveryStyle || '').trim(),
interests: Array.isArray(raw.interests) ? raw.interests.map(s => String(s).trim()).filter(Boolean) : [],
budgetStyle: String(raw.budgetStyle || '').trim(),
queueTolerance: String(raw.queueTolerance || '').trim(),
walkStyle: String(raw.walkStyle || '').trim(),
tagScores: (raw.tagScores && typeof raw.tagScores === 'object') ? raw.tagScores : {},
catScores: (raw.catScores && typeof raw.catScores === 'object') ? raw.catScores : {},
implicitStats: (raw.implicitStats && typeof raw.implicitStats === 'object')
? { ...def.implicitStats, ...raw.implicitStats }
: def.implicitStats,
customLikes: Array.isArray(raw.customLikes) ? raw.customLikes.map(s => String(s).trim()).filter(Boolean) : [],
customAvoids: Array.isArray(raw.customAvoids) ? raw.customAvoids.map(s => String(s).trim()).filter(Boolean) : [],
customNote: String(raw.customNote || '').trim(),
likeCount: Number(raw.likeCount) || 0,
passCount: Number(raw.passCount) || 0,
updatedAt: Number(raw.updatedAt) || 0
};
}
} catch (e) {}
return def;
}
function saveUserTasteProfile(prof) {
try {
prof.updatedAt = Date.now();
TCStorage.setJson(USER_TASTE_PROFILE_KEY, prof);
} catch (e) {}
}
function getDerivedProfileTags(prof) {
const p = prof || getUserTasteProfile();
const tagEntries = Object.entries(p.tagScores || {});
const learnedLikes = tagEntries
.filter(([k, v]) => Number(v) >= 2 && !p.customAvoids.includes(k))
.sort((a, b) => b[1] - a[1])
.slice(0, 12)
.map(([k, v]) => ({ tag: k, score: v, learned: true }));
const learnedAvoids = tagEntries
.filter(([k, v]) => Number(v) <= -2 && !p.customLikes.includes(k))
.sort((a, b) => a[1] - b[1])
.slice(0, 8)
.map(([k, v]) => ({ tag: k, score: v, learned: true }));
const baseLikes = [...new Set([...(p.interests || []), ...(p.customLikes || [])])];
const allLikes = [...baseLikes, ...learnedLikes.map(x => x.tag).filter(t => !baseLikes.includes(t))].slice(0, 16);
const allAvoids = [...p.customAvoids, ...learnedAvoids.map(x => x.tag).filter(t => !p.customAvoids.includes(t))].slice(0, 12);
const topCats = Object.entries(p.catScores || {})
.filter(([, v]) => Number(v) >= 2)
.sort((a, b) => b[1] - a[1])
.slice(0, 3)
.map(([id]) => (RADAR_CATEGORY_PROFILES[id] && RADAR_CATEGORY_PROFILES[id].label) || id);
return { learnedLikes, learnedAvoids, allLikes, allAvoids, topCats };
}
function recordTasteFeedback(item, direction) {
if (!item) return;
const prof = getUserTasteProfile();
const delta = direction === 'like' ? 1 : -1;
if (direction === 'like') prof.likeCount += 1;
else prof.passCount += 1;
const profileObj = mapCategoryToRadarProfile(item.category);
if (profileObj && profileObj.id) {
prof.catScores[profileObj.id] = Math.max(-8, Math.min(20, (Number(prof.catScores[profileObj.id]) || 0) + delta));
}
const rawTags = [];
if (item.enriched && Array.isArray(item.enriched.tags)) {
item.enriched.tags.forEach(t => rawTags.push(String(t).replace(/^#/, '').trim()));
}
if (item.typeDisplay && item.typeDisplay.length <= 12) {
rawTags.push(String(item.typeDisplay).trim());
}
const uniqueTags = [...new Set(rawTags.filter(t => t.length >= 2 && t.length <= 14))];
uniqueTags.forEach(t => {
prof.tagScores[t] = Math.max(-8, Math.min(20, (Number(prof.tagScores[t]) || 0) + delta));
});
const st = prof.implicitStats || { likeDistSum: 0, likeDistN: 0, passDistSum: 0, passDistN: 0, likeRevSum: 0, likeRevN: 0 };
const walkM = item.anchorInfo && typeof item.anchorInfo.walkMeters === 'number' ? item.anchorInfo.walkMeters : null;
if (walkM !== null && walkM > 0 && walkM < 5000) {
if (direction === 'like') { st.likeDistSum += walkM; st.likeDistN += 1; }
else { st.passDistSum += walkM; st.passDistN += 1; }
}
if (direction === 'like' && typeof item.ratingCount === 'number' && item.ratingCount > 0) {
st.likeRevSum += item.ratingCount;
st.likeRevN += 1;
}
prof.implicitStats = st;
saveUserTasteProfile(prof);
}
function findOptPrompt(list, id) {
const hit = (list || []).find(x => x.id === id);
return hit ? hit.prompt : '';
}
function findOptLabel(list, id) {
const hit = (list || []).find(x => x.id === id);
return hit ? hit.label : '';
}
function buildTravelerArchetypeTitle(d) {
const isEn = (typeof getAppLang === 'function' && getAppLang() === 'en');
const t = (k, fb) => (typeof tcT === 'function' ? tcT(k, fb) : fb);
const planMap = {
j_plan: t('dnaArchetypePlanJ', '精密策劃型'),
balanced: t('dnaArchetypePlanBal', '骨幹留白型'),
p_free: t('dnaArchetypePlanP', '隨興探索型')
};
const paceMap = {
packed: t('dnaArchetypePacePacked', '高效率行軍'),
moderate: t('dnaArchetypePaceMod', '順遊平衡'),
flexible: t('dnaArchetypePaceFlex', '彈性機動'),
slow: t('dnaArchetypePaceSlow', '慢活細品')
};
const discMap = {
popular: t('dnaArchetypeDiscPop', '名店派'),
balanced: t('dnaArchetypeDiscBal', '混搭派'),
gems: t('dnaArchetypeDiscGems', '潛力探店派')
};
const sep = isEn ? ' · ' : '・';
return `${planMap[d.planningStyle] || planMap.balanced}${sep}${paceMap[d.tripPace] || paceMap.moderate}${sep}${discMap[d.discoveryStyle] || discMap.balanced}`;
}
function buildUserProfilePromptContext() {
const prof = getUserTasteProfile();
const d = getDerivedProfileTags(prof);
const lines = [];
const comp = findOptPrompt(getTasteOptionsPack().companions, prof.companion);
const plan = findOptPrompt(getTasteOptionsPack().planningStyles, prof.planningStyle);
const pace = findOptPrompt(getTasteOptionsPack().tripPaces, prof.tripPace);
const disc = findOptPrompt(getTasteOptionsPack().discoveryStyles, prof.discoveryStyle);
const bud = findOptPrompt(getTasteOptionsPack().budgets, prof.budgetStyle);
const que = findOptPrompt(getTasteOptionsPack().queues, prof.queueTolerance);
const wlk = findOptPrompt(getTasteOptionsPack().walks, prof.walkStyle);
if (comp) lines.push(`同行身分：${comp}`);
if (plan) lines.push(`規劃習慣：${plan}`);
if (pace) lines.push(`行程緊湊度：${pace}`);
if (disc) lines.push(`探店傾向：${disc}`);
if (d.allLikes.length) lines.push(`偏好興趣：${d.allLikes.join('、')}`);
else if (d.topCats.length) lines.push(`常喜歡類型：${d.topCats.join('、')}`);
const rules = [bud, que, wlk].filter(Boolean);
if (rules.length) lines.push(`現場底線：${rules.join('；')}`);
if (d.allAvoids.length) lines.push(`地雷避開／禁忌：${d.allAvoids.join('、')}`);
if (prof.customNote) lines.push(`個人備註：${prof.customNote}`);
if (!lines.length) return '';
return `【旅客個人畫像（請嚴格依此偏好、緊湊度與探店傾向挑選與撰寫建議）】${lines.join('｜')}`;
}
function scoreItemByUserProfile(item) {
const prof = getUserTasteProfile();
const d = getDerivedProfileTags(prof);
let boost = 0;
const catId = mapCategoryToRadarProfile(item.category).id;
boost += Math.max(-6, Math.min(12, (Number(prof.catScores[catId]) || 0) * 2));
const hay = `${item.name} ${item.typeDisplay} ${item.category} ${(item.enriched && item.enriched.tags || []).join(' ')} ${(item.enriched && item.enriched.tagline) || ''}`.toLowerCase();
d.allLikes.forEach(t => { if (hay.includes(t.toLowerCase())) boost += 6; });
d.allAvoids.forEach(t => { if (hay.includes(t.toLowerCase())) boost -= 9; });
const st = prof.implicitStats;
if (st && st.likeRevN >= 3 && typeof item.ratingCount === 'number') {
const avgRev = st.likeRevSum / st.likeRevN;
if (avgRev < 320 && item.ratingCount > 0 && item.ratingCount <= 350) boost += 5;
}
if (st && st.passDistN >= 3 && item.anchorInfo && typeof item.anchorInfo.walkMeters === 'number') {
const avgPassDist = st.passDistSum / st.passDistN;
if (avgPassDist > 550 && item.anchorInfo.walkMeters > avgPassDist) boost -= 6;
}
return boost;
}
let onbDraftState = null;
function renderDashboardOnboardingBannerHtml() {
const prof = getUserTasteProfile();
if (prof.onboarded || prof.onboardingDismissed || prof.likeCount > 0 || prof.customLikes.length > 0) return '';
return `
<div class="onb-card-dash" id="dash-onb-banner">
<div class="onb-dash-head">
<div class="onb-dash-title">🧬 30 秒旅人 DNA 調音，讓發查與推薦一開機就懂你</div>
<button type="button" class="onb-dash-close" onclick="dismissTasteOnboardingBanner()" aria-label="稍後再說">✕</button>
</div>
<div class="onb-dash-sub">設定你的同行身分、J/P 節奏、行程緊湊度與名店／潛力股探店風格，自動決定 Google Places 發查條件與本機排序（100% 僅存本機）。</div>
<button type="button" class="sheet-tool-btn primary" style="width:100%; justify-content:center; border-radius:11px; padding:9px;" onclick="openTasteOnboardingSheet()">✨ 開始 30 秒旅人調音（全點擊）</button>
</div>`;
}
function dismissTasteOnboardingBanner() {
hapticTick(6);
const prof = getUserTasteProfile();
prof.onboardingDismissed = true;
saveUserTasteProfile(prof);
const el = document.getElementById('dash-onb-banner');
if (el) el.remove();
}
function renderTasteOnboardingSheetBody() {
const d = onbDraftState;
const body = document.getElementById('native-sheet-body');
if (!body || !d) return;
const isEn = (typeof getAppLang === 'function' && getAppLang() === 'en');
const t = (k, fb) => (typeof tcT === 'function' ? tcT(k, fb) : fb);
const pack = getTasteOptionsPack();
const previewRecipe = derivePlacesSearchRecipe(d, '全部', { mode: 'walk' });
const archetype = buildTravelerArchetypeTitle(d);
const recipeText = isEn
? (previewRecipe.rankPreference === 'DISTANCE' ? t('dnaRecipeDist', previewRecipe.discoveryLabel) : t('dnaRecipePop', previewRecipe.discoveryLabel))
: previewRecipe.discoveryLabel;
const chipBtn = (active, fnCall, label, sub = '') => `
<button type="button" class="onb-chip ${active ? 'active' : ''}" onclick="${fnCall}">
<span>${escapeHtmlInline(label)}</span>
${sub ? `<span class="onb-chip-sub">${escapeHtmlInline(sub)}</span>` : ''}
</button>`;
body.innerHTML = `
<div class="sheet-top-row" style="margin-bottom:8px;">
<div class="sheet-head-col">
<div class="sheet-kicker">🧬 ${escapeHtmlInline(t('dnaKicker', 'TRAVELER DNA CONSOLE'))}</div>
<h3 class="sheet-title">${escapeHtmlInline(t('dnaHeading', '30 秒認識我・旅人調音台'))}</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="closeNativeSheet()" aria-label="Close">${uiSvg('x')}</button>
</div>
<div class="dna-passport-card">
<div class="dna-pass-kicker">${escapeHtmlInline(t('dnaPassportKicker', 'LIVE TRAVELER PASSPORT · 即時預覽'))}</div>
<div class="dna-pass-title">${escapeHtmlInline(archetype)}</div>
<div class="dna-pass-recipe">
<span>📡 ${isEn ? 'Places' : 'Places 發查'}: <strong>${escapeHtmlInline(recipeText)}</strong></span>
<span>📏 ${isEn ? 'Radius' : '預設半徑'}: <strong>${Math.round(previewRecipe.radius)}m</strong></span>
</div>
</div>
<div class="onb-sec">
<div class="onb-q-title">${escapeHtmlInline(t('dnaQ1', '1. 這趟的身分與同行者'))}</div>
<div class="onb-chip-wrap">
${pack.companions.map(o => chipBtn(d.companion === o.id, `onbPickSingle('companion','${o.id}')`, o.label)).join('')}
</div>
</div>
<div class="onb-sec">
<div class="onb-q-title">${escapeHtmlInline(t('dnaQ2a', '2A. 規劃習慣（J / P 風格）'))}</div>
<div class="onb-row-3">
${pack.planningStyles.map(o => chipBtn(d.planningStyle === o.id, `onbPickSingle('planningStyle','${o.id}')`, o.label)).join('')}
</div>
</div>
<div class="onb-sec">
<div class="onb-q-title">${escapeHtmlInline(t('dnaQ2b', '2B. 行程緊湊度（獨立維度）'))}</div>
<div class="onb-grid-2">
${pack.tripPaces.map(o => chipBtn(d.tripPace === o.id, `onbPickSingle('tripPace','${o.id}')`, o.label, o.sub)).join('')}
</div>
</div>
<div class="onb-sec">
<div class="onb-q-title">${escapeHtmlInline(t('dnaQ3', '3. 全球通用興趣（可複選 2–4 項，直接收斂發查類別）'))}</div>
<div class="onb-chip-wrap">
${pack.interests.map(o => chipBtn(d.interests.includes(o.id), `onbToggleMulti('interests','${escapeJsQuote(o.id)}')`, o.label)).join('')}
</div>
</div>
<div class="onb-sec">
<div class="onb-q-title">${escapeHtmlInline(t('dnaQ4a', '4A. 探店風格（決定 Google Places 撈人氣名店或距離潛力股）'))}</div>
<div class="onb-row-3">
${pack.discoveryStyles.map(o => chipBtn(d.discoveryStyle === o.id, `onbPickSingle('discoveryStyle','${o.id}')`, o.label, o.sub)).join('')}
</div>
</div>
<div class="onb-sec">
<div class="onb-q-title">${escapeHtmlInline(t('dnaQ4b', '4B. 三條現場底線（消費 ／ 排隊 ／ 體力）'))}</div>
<div class="onb-row-3" style="margin-bottom:6px;">
${pack.budgets.map(o => chipBtn(d.budgetStyle === o.id, `onbPickSingle('budgetStyle','${o.id}')`, o.label)).join('')}
</div>
<div class="onb-row-3" style="margin-bottom:6px;">
${pack.queues.map(o => chipBtn(d.queueTolerance === o.id, `onbPickSingle('queueTolerance','${o.id}')`, o.label)).join('')}
</div>
<div class="onb-row-3">
${pack.walks.map(o => chipBtn(d.walkStyle === o.id, `onbPickSingle('walkStyle','${o.id}')`, o.label)).join('')}
</div>
</div>
<div class="onb-sec">
<div class="onb-q-title">${escapeHtmlInline(t('dnaQ5', '5. 地雷避開與飲食禁忌（可複選，沒有可略過）'))}</div>
<div class="onb-chip-wrap" style="margin-bottom:8px;">
${pack.avoids.map(a => {
const dispA = isEn ? (AVOID_EN_LABELS[a] || a) : a;
return chipBtn(d.customAvoids.includes(a), `onbToggleMulti('customAvoids','${escapeJsQuote(a)}')`, dispA);
}).join('')}
</div>
<input type="text" id="onb-custom-note" class="gemini-cfg-input" style="font-family:inherit; font-size:0.78rem; padding:8px 10px;" placeholder="${escapeHtmlInline(t('dnaNotePh', '一句話補充（選填，如：喜歡老建築改造、晚上想找安靜看書咖啡館）'))}" value="${escapeHtmlInline(d.customNote)}" oninput="onbUpdateNote(this.value)">
</div>
<div style="display:grid; grid-template-columns: 1fr auto; gap:8px; margin-top:12px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:12px; padding:11px;" onclick="saveTasteOnboardingSheet()">${escapeHtmlInline(t('dnaSaveBtn', '✓ 儲存我的旅人 DNA'))}</button>
<button type="button" class="sheet-tool-btn" style="border-radius:12px; padding:11px 13px;" onclick="closeNativeSheet()">${escapeHtmlInline(t('dnaSkipBtn', '先略過'))}</button>
</div>
`;
}
function openTasteOnboardingSheet() {
hapticTick(8);
const prof = getUserTasteProfile();
onbDraftState = {
companion: prof.companion || 'solo',
planningStyle: prof.planningStyle || 'balanced',
tripPace: prof.tripPace || 'moderate',
discoveryStyle: prof.discoveryStyle || 'balanced',
interests: [...(prof.interests || [])],
budgetStyle: prof.budgetStyle || 'mid',
queueTolerance: prof.queueTolerance || 'short_queue',
walkStyle: prof.walkStyle || 'transit_mix',
customAvoids: [...(prof.customAvoids || [])],
customNote: prof.customNote || ''
};
const sheet = document.getElementById('native-sheet');
const backdrop = document.getElementById('sheet-backdrop');
if (!sheet || !backdrop) return;
sheet.classList.remove('is-tabbed');
renderTasteOnboardingSheetBody();
backdrop.classList.add('open');
sheet.classList.add('open');
}
function onbPickSingle(field, val) {
if (!onbDraftState) return;
hapticTick(6);
onbDraftState[field] = val;
renderTasteOnboardingSheetBody();
}
function onbToggleMulti(field, val) {
if (!onbDraftState) return;
hapticTick(6);
const arr = onbDraftState[field] || [];
if (arr.includes(val)) onbDraftState[field] = arr.filter(x => x !== val);
else onbDraftState[field] = [...arr, val];
renderTasteOnboardingSheetBody();
}
function onbUpdateNote(val) {
if (onbDraftState) onbDraftState.customNote = String(val || '');
}
function saveTasteOnboardingSheet() {
if (!onbDraftState) return;
hapticTick(10);
const prof = getUserTasteProfile();
prof.onboarded = true;
prof.companion = onbDraftState.companion;
prof.planningStyle = onbDraftState.planningStyle;
prof.tripPace = onbDraftState.tripPace;
prof.discoveryStyle = onbDraftState.discoveryStyle;
prof.interests = [...onbDraftState.interests];
prof.budgetStyle = onbDraftState.budgetStyle;
prof.queueTolerance = onbDraftState.queueTolerance;
prof.walkStyle = onbDraftState.walkStyle;
prof.customAvoids = [...onbDraftState.customAvoids];
prof.customNote = String(onbDraftState.customNote || '').trim().slice(0, 180);
const catInit = {};
prof.interests.forEach(intId => {
const opt = TASTE_ONB_OPTIONS.interests.find(o => o.id === intId);
if (opt && opt.cat) catInit[opt.cat] = Math.max(Number(prof.catScores[opt.cat]) || 0, 2);
});
prof.catScores = { ...prof.catScores, ...catInit };
saveUserTasteProfile(prof);
closeNativeSheet();
showNativeToast('✓ 已儲存旅人 DNA！Places 發查配方與本機演算法已同步');
if (globalData && globalData.itinerary && globalData.itinerary.length) renderDashboard();
if (typeof window.renderWelcomeScreenState === 'function') window.renderWelcomeScreenState();
refreshExploreRadarBadges();
}
function addUserProfileTag(kind) {
const inpId = kind === 'avoid' ? 'profile-avoid-input' : 'profile-like-input';
const inp = document.getElementById(inpId);
const val = String((inp && inp.value) || '').replace(/^#/, '').trim();
if (!val) return;
const prof = getUserTasteProfile();
if (kind === 'avoid') {
if (!prof.customAvoids.includes(val)) prof.customAvoids.push(val);
prof.customLikes = prof.customLikes.filter(x => x !== val);
} else {
if (!prof.customLikes.includes(val)) prof.customLikes.push(val);
prof.customAvoids = prof.customAvoids.filter(x => x !== val);
}
saveUserTasteProfile(prof);
showNativeToast(`✓ 已加入${kind === 'avoid' ? '避開' : '偏好'}標籤：${val}`);
openGeminiSettingsSheet('profile');
}
function removeUserProfileTag(kind, tagStr) {
hapticTick(6);
const prof = getUserTasteProfile();
if (kind === 'avoid') {
prof.customAvoids = prof.customAvoids.filter(x => x !== tagStr);
if (prof.tagScores[tagStr] !== undefined && prof.tagScores[tagStr] < 0) delete prof.tagScores[tagStr];
} else {
prof.customLikes = prof.customLikes.filter(x => x !== tagStr);
prof.interests = prof.interests.filter(x => x !== tagStr);
if (prof.tagScores[tagStr] !== undefined && prof.tagScores[tagStr] > 0) delete prof.tagScores[tagStr];
}
saveUserTasteProfile(prof);
openGeminiSettingsSheet('profile');
}
function saveUserProfileNote() {
const ta = document.getElementById('profile-note-textarea');
const prof = getUserTasteProfile();
prof.customNote = String((ta && ta.value) || '').trim().slice(0, 180);
saveUserTasteProfile(prof);
showNativeToast('✓ 已儲存個人旅遊風格備註');
}
function copyUserProfileSummary() {
const txt = buildUserProfilePromptContext();
if (!txt) {
showNativeToast('目前尚未累積畫像標籤，先點「30 秒認識我」即可建立');
return;
}
copyTextNative(txt, '個人旅遊畫像');
}
function resetUserTasteProfile() {
if (!confirm('確定要清除所有學習到的偏好標籤與 30 秒畫像嗎？')) return;
try { localStorage.removeItem(USER_TASTE_PROFILE_KEY); } catch (e) {}
showNativeToast('✓ 已重置個人旅遊畫像');
openGeminiSettingsSheet('profile');
}
function diffDaysFromTodayIso(dateFullStr) {
if (!dateFullStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateFullStr)) return null;
const p = dateFullStr.split('-').map(Number);
const target = new Date(p[0], p[1] - 1, p[2]);
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
return Math.round((target - today) / (1000 * 60 * 60 * 24));
}
function resolveZoneTimeState(entry) {
const days = (globalData && Array.isArray(globalData.itinerary)) ? globalData.itinerary : [];
if (!days.length) {
return { state: 'unscheduled', priority: 3, badge: '📍 沿途探索', dayNum: null, diffDays: 99 };
}
const matchedDays = [];
const entryHay = `${entry.areaLabel || ''} ${entry.city || ''}`.toLowerCase();
days.forEach(d => {
let hit = false;
const dp = parseCoordsString(d.coords);
if (dp && typeof entry.lat === 'number' && typeof entry.lon === 'number') {
const dist = calcHaversineMeters(entry.lat, entry.lon, dp.lat, dp.lon);
if (dist !== null && dist <= 4500) hit = true;
}
if (!hit && entry.city && entry.city.length >= 2) {
const dayHay = `${d.title || ''} ${d.subtitle || ''} ${(d.hotel && d.hotel.name) || ''}`.toLowerCase();
if (dayHay.includes(entry.city.toLowerCase())) hit = true;
}
if (!hit && Array.isArray(d.schedule)) {
for (const s of d.schedule) {
if (typeof s.lat === 'number' && typeof s.lon === 'number' && typeof entry.lat === 'number' && typeof entry.lon === 'number') {
const distS = calcHaversineMeters(entry.lat, entry.lon, s.lat, s.lon);
if (distS !== null && distS <= 2200) { hit = true; break; }
}
if (s.area && entryHay.includes(String(s.area).toLowerCase())) { hit = true; break; }
}
}
if (hit) {
const diff = diffDaysFromTodayIso(d.date_full);
matchedDays.push({ day: d.day, date: d.date || '', dateFull: d.date_full || '', diff });
}
});
if (!matchedDays.length) {
return { state: 'unscheduled', priority: 3, badge: '📍 沿途探索', dayNum: null, diffDays: 99 };
}
const futureOrToday = matchedDays.filter(m => m.diff === null || m.diff >= 0).sort((a, b) => (a.diff ?? 99) - (b.diff ?? 99));
if (futureOrToday.length) {
const pick = futureOrToday[0];
if (pick.diff === 0) {
return { state: 'today', priority: 0, badge: `🔥 今日行程 · Day ${pick.day}`, dayNum: pick.day, diffDays: 0 };
}
if (pick.diff !== null && pick.diff <= 2) {
return { state: 'soon', priority: 1, badge: `⏳ 快到了 · Day ${pick.day} (${pick.date})`, dayNum: pick.day, diffDays: pick.diff };
}
return { state: 'upcoming', priority: 2, badge: `🗓️ Day ${pick.day} · ${pick.date}`, dayNum: pick.day, diffDays: pick.diff ?? 50 };
}
const latestPast = matchedDays.sort((a, b) => (b.diff ?? -999) - (a.diff ?? -999))[0];
return { state: 'past', priority: 9, badge: `已過行程 · Day ${latestPast.day}`, dayNum: latestPast.day, diffDays: latestPast.diff ?? -1 };
}
function isThemeCategoryLabel(catLabel) {
return /宗教|聖地|建築|博物館|街區|自然|庭園|展望/.test(String(catLabel || ''));
}
function computeAnchorAndDetour(lat, lon, originAnchorLabel, prof) {
const result = {
originAnchor: originAnchorLabel || '',
nearestSlotLabel: '',
nearestDayNum: null,
walkMeters: null,
walkMins: null,
hotelLabel: '',
hotelWalkMins: null,
ellipseExtraMins: null,
nextSlotTitle: '',
detourLevel: 'mid',
detourBadge: '🟡 步行探索',
summaryLine: ''
};
if (typeof lat !== 'number' || typeof lon !== 'number' || isNaN(lat) || isNaN(lon)) {
result.summaryLine = originAnchorLabel ? `來源：${originAnchorLabel}` : '沿途探索發現';
return result;
}
const days = (globalData && Array.isArray(globalData.itinerary)) ? globalData.itinerary : [];
let bestDist = Infinity;
let bestDay = null;
let bestSlot = null;
let bestNextSlot = null;
days.forEach(d => {
const sched = Array.isArray(d.schedule) ? d.schedule : [];
sched.forEach((s, idx) => {
const sc = resolveContextCoords({ title: s.activity, area: s.area, lat: s.lat, lon: s.lon, coords: s.coords, mapUrl: s.map_url });
if (sc.precision !== 'exact') return;
const dist = calcHaversineMeters(lat, lon, sc.lat, sc.lon);
if (dist !== null && dist < bestDist) {
bestDist = dist;
bestDay = d;
bestSlot = { ...s, _lat: sc.lat, _lon: sc.lon };
bestNextSlot = null;
for (let j = idx + 1; j < sched.length; j++) {
const nc = resolveContextCoords({ title: sched[j].activity, area: sched[j].area, lat: sched[j].lat, lon: sched[j].lon, coords: sched[j].coords, mapUrl: sched[j].map_url });
if (nc.precision === 'exact') {
bestNextSlot = { ...sched[j], _lat: nc.lat, _lon: nc.lon };
break;
}
}
}
});
});
const hotels = (globalData && globalData.flights_and_hotels && Array.isArray(globalData.flights_and_hotels.hotels)) ? globalData.flights_and_hotels.hotels : [];
let bestHotelDist = Infinity;
let bestHotelName = '';
hotels.forEach(h => {
const hc = resolveContextCoords({ title: h.name, area: h.area, lat: h.lat, lon: h.lon, coords: h.coords, mapUrl: h.map_url });
if (hc.precision !== 'exact') return;
const hd = calcHaversineMeters(lat, lon, hc.lat, hc.lon);
if (hd !== null && hd < bestHotelDist) {
bestHotelDist = hd;
bestHotelName = splitHotelDisplayName(h.name || '').main;
}
});
if (bestHotelDist < 1800) {
result.hotelLabel = bestHotelName;
result.hotelWalkMins = Math.max(1, Math.round((bestHotelDist * 1.25) / 75));
}
if (bestSlot && bestDist < 12000) {
const streetMeters = Math.round(bestDist * 1.25);
const walkMins = Math.max(1, Math.round(streetMeters / 75));
const cleanTitle = parseActivityTitle(bestSlot.activity).title.slice(0, 14);
result.nearestDayNum = bestDay.day;
result.nearestSlotLabel = `Day ${bestDay.day}「${cleanTitle}」`;
result.walkMeters = streetMeters;
result.walkMins = walkMins;
if (bestNextSlot) {
const dAB = calcHaversineMeters(bestSlot._lat, bestSlot._lon, bestNextSlot._lat, bestNextSlot._lon);
const dPB = calcHaversineMeters(lat, lon, bestNextSlot._lat, bestNextSlot._lon);
if (dAB !== null && dPB !== null && dAB > 250) {
const extraM = Math.max(0, Math.round((bestDist + dPB - dAB) * 1.25));
if (extraM <= 420) {
result.ellipseExtraMins = Math.max(1, Math.round(extraM / 75));
result.nextSlotTitle = parseActivityTitle(bestNextSlot.activity).title.slice(0, 12);
}
}
}
const wStyle = (prof && prof.walkStyle) || 'transit_mix';
const greenMax = wStyle === 'save_energy' ? 360 : (wStyle === 'love_walk' ? 650 : 480);
const yellowMax = wStyle === 'save_energy' ? 760 : (wStyle === 'love_walk' ? 1450 : 1100);
if (streetMeters <= greenMax) {
result.detourLevel = 'easy';
result.detourBadge = '🟢 無痛順路';
} else if (streetMeters <= yellowMax) {
result.detourLevel = 'mid';
result.detourBadge = '🟡 微繞路可走';
} else {
const transitMins = Math.max(5, Math.round(streetMeters / 320));
result.detourLevel = 'far';
result.detourBadge = `🟠 需搭車約 ${transitMins} 分・建議替換原行程`;
}
const distTxt = streetMeters >= 1000 ? `${(streetMeters / 1000).toFixed(1)}km` : `${streetMeters}m`;
result.summaryLine = `距 ${result.nearestSlotLabel} 步行約 ${walkMins} 分（${distTxt}）`;
} else if (result.hotelWalkMins) {
result.walkMeters = Math.round(bestHotelDist * 1.25);
result.walkMins = result.hotelWalkMins;
result.detourLevel = result.hotelWalkMins <= 6 ? 'easy' : 'mid';
result.detourBadge = result.hotelWalkMins <= 6 ? '🟢 飯店旁邊' : '🟡 飯店步行圈';
result.summaryLine = `距下榻飯店「${result.hotelLabel.slice(0, 14)}」步行約 ${result.hotelWalkMins} 分`;
} else {
result.summaryLine = originAnchorLabel ? `來源：${originAnchorLabel}` : '沿途雷達掃描';
}
return result;
}
function computeDayComplementBoost(dayNum, catId) {
if (!dayNum || !globalData || !Array.isArray(globalData.itinerary)) return 0;
const dayObj = globalData.itinerary.find(d => Number(d.day) === Number(dayNum));
if (!dayObj || !Array.isArray(dayObj.schedule)) return 0;
let sameCount = 0;
dayObj.schedule.forEach(s => {
const c = mapCategoryToRadarProfile(classifyEntityBadge(s.activity || '', s.desc || '').label).id;
if (c === catId) sameCount++;
});
if (sameCount >= 2) return -6;
if (sameCount === 0) return 4;
return 0;
}
function applyLightweightMmrRerank(sortedList) {
if (!Array.isArray(sortedList) || sortedList.length <= 3) return sortedList;
const remaining = sortedList.slice();
const out = [];
while (remaining.length) {
const lastCat = out.length ? out[out.length - 1].catProfile.id : '';
const prev2Same = out.length >= 2 && out[out.length - 1].catProfile.id === out[out.length - 2].catProfile.id;
let pickIdx = 0;
if (lastCat) {
const limitCheck = Math.min(remaining.length, 5);
for (let i = 0; i < limitCheck; i++) {
const cand = remaining[i];
if (cand.timeState.priority !== remaining[0].timeState.priority) break;
if (cand.catProfile.id !== lastCat && (prev2Same || i <= 2)) {
pickIdx = i;
break;
}
}
}
out.push(remaining.splice(pickIdx, 1)[0]);
}
return out;
}
function getRadarDiscoveryPool(scope = 'all', opts = {}) {
const includePast = Boolean(opts.includePast || radarShowPastOverride);
const now = Date.now();
const prof = getUserTasteProfile();
const isGemMode = prof.discoveryStyle === 'gems';
const dismissed = new Set(getRadarDismissedIds());
const existingNames = new Set([
...((globalData && globalData.poi_database) || []).map(p => String(p.name || '').toLowerCase().replace(/[\s・\-—（）()]/g, '')),
...((globalData && globalData.theme_guide) || []).map(g => String(g.name || '').toLowerCase().replace(/[\s・\-—（）()]/g, ''))
]);
const byId = new Map();
Object.values(gplacesCache).forEach(entry => {
if (!entry || !Array.isArray(entry.places) || (entry.expiresAt && entry.expiresAt < now)) return;
if (entry.tripId && currentTripId && entry.tripId !== currentTripId) return;
const areaLabel = entry.areaLabel || entry.city || '沿途雷達';
const originAnchor = entry.originAnchor || areaLabel;
const destNow = getDestinationNowParts({}, { lat: entry.lat, lon: entry.lon });
const timeState = resolveZoneTimeState(entry);
entry.places.forEach(p => {
if (!p || !p.id || !p.n) return;
if (dismissed.has(p.id)) return;
if (GPLACES_GENERIC_CHAIN_RE.test(p.n)) return;
const normN = p.n.toLowerCase().replace(/[\s・\-—（）()]/g, '');
if (existingNames.has(normN)) return;
const minReviews = isGemMode ? 5 : 15;
if (typeof p.r === 'number' && (p.r < 3.9 || (p.rc > 0 && p.rc < minReviews))) return;
const catLabel = mapGooglePrimaryTypeToCategoryZh(p.pt, p.t);
const targetScope = isThemeCategoryLabel(catLabel) ? 'theme' : 'poi';
if (scope !== 'all' && targetScope !== scope) return;
const existing = byId.get(p.id);
if (existing && existing.timeState.priority <= timeState.priority) return;
const openInfo = extractTodayOpeningHoursFromGoogle(p, destNow);
const sig = evaluateLocalPlaceSignals(p, catLabel, openInfo, prof, lastLiveWeather, destNow);
const catBadge = mapCategoryStringToBadge(catLabel, p.n);
const mapsUri = p.uri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.n} ${entry.city || ''}`.trim())}`;
const enriched = radarEnrichCache[p.id] || null;
const anchorInfo = computeAnchorAndDetour(p.lat, p.lon, originAnchor, prof);
const catProfile = mapCategoryToRadarProfile(catLabel);
const compBoost = computeDayComplementBoost(anchorInfo.nearestDayNum || timeState.dayNum, catProfile.id);
const itemObj = {
placeId: p.id,
name: p.n,
area: areaLabel,
originAnchor,
city: entry.city || '',
targetScope,
category: catLabel,
catProfile,
catBadge,
typeDisplay: p.ptd || catLabel,
shortAddr: p.a || '',
lat: p.lat,
lon: p.lon,
rating: p.r,
ratingCount: p.rc || 0,
openNow: openInfo.openNow,
closingMinsLeft: openInfo.closingMinsLeft,
hoursText: openInfo.hoursText,
priceRange: p.pr || '',
websiteUri: p.web || '',
mapUrl: mapsUri,
timeState,
anchorInfo,
localSignals: sig,
compBoost,
enriched,
ts: entry.ts || 0
};
itemObj.profileScore = scoreItemByUserProfile(itemObj);
const compMatch = window.TCCompanion ? window.TCCompanion.getCompanionMatchInfo(p.id, p.n) : null;
itemObj.companionMatch = compMatch;
const companionBoost = (compMatch && compMatch.companionWants) ? 38 : ((compMatch && compMatch.isConsensus) ? 24 : 0);
const detourPenalty = anchorInfo.detourLevel === 'far' ? -18 : (anchorInfo.detourLevel === 'easy' ? 10 : 0);
const ellipseBonus = anchorInfo.ellipseExtraMins !== null ? 10 : 0;
itemObj.totalAlgoScore = sig.algoScore + itemObj.profileScore + compBoost + detourPenalty + ellipseBonus + companionBoost;
byId.set(p.id, itemObj);
});
});
let list = Array.from(byId.values());
const pastItems = list.filter(x => x.timeState.state === 'past');
const activeItems = list.filter(x => x.timeState.state !== 'past');
const autoFilteredPastCount = (!includePast && activeItems.length > 0) ? pastItems.length : 0;
const allPastFallback = (!includePast && activeItems.length === 0 && pastItems.length > 0);
let finalItems = (!includePast && activeItems.length > 0) ? activeItems : list;
finalItems.sort((a, b) => {
if (a.timeState.priority !== b.timeState.priority) return a.timeState.priority - b.timeState.priority;
if (a.timeState.diffDays !== b.timeState.diffDays) return a.timeState.diffDays - b.timeState.diffDays;
if (Math.abs(b.totalAlgoScore - a.totalAlgoScore) > 1.5) return b.totalAlgoScore - a.totalAlgoScore;
return (b.ratingCount || 0) - (a.ratingCount || 0);
});
finalItems = applyLightweightMmrRerank(finalItems);
finalItems._meta = { autoFilteredPastCount, allPastFallback, totalBeforeFilter: list.length };
return finalItems;
}
function refreshExploreRadarBadges() {
try {
if (globalData && Array.isArray(globalData.theme_guide)) renderTheme(globalData.theme_guide);
if (globalData && Array.isArray(globalData.poi_database)) initPOI(globalData.poi_database);
} catch (e) {}
}
function setRadarViewMode(mode, scope) {
hapticTick(6);
radarViewMode = mode === 'list' ? 'list' : 'swipe';
if (scope === 'theme') renderThemeList();
else renderPOIList();
}
function toggleRadarShowPast(scope) {
hapticTick(6);
radarShowPastOverride = !radarShowPastOverride;
if (scope === 'theme') renderTheme((globalData && globalData.theme_guide) || []);
else initPOI((globalData && globalData.poi_database) || []);
}
function parseRadarBatchEnrichJson(rawText) {
const cleaned = String(rawText || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
const s = cleaned.indexOf('{');
const e = cleaned.lastIndexOf('}');
if (s === -1 || e <= s) throw new Error('AI 補齊回傳非合法 JSON');
const obj = JSON.parse(cleaned.slice(s, e + 1));
const arr = Array.isArray(obj.items) ? obj.items : (Array.isArray(obj.places) ? obj.places : []);
if (!arr.length) throw new Error('AI 未回傳任何店家解析');
return arr;
}
function cancelRadarBatchEnrich(scope) {
hapticTick(6);
if (radarEnrichAbort) {
try { radarEnrichAbort.abort(); } catch (e) {}
radarEnrichAbort = null;
}
radarEnrichState = { loading: false, progressMsg: '', errorMsg: '', scope: '' };
if (scope === 'theme') renderThemeList();
else renderPOIList();
}
async function triggerRadarBatchEnrich(scope) {
const aiInfo = getActiveAiInfo();
if (!aiInfo.hasKey) {
openGeminiSettingsSheet();
return;
}
if (radarEnrichState.loading) return;
hapticTick(10);
const pool = getRadarDiscoveryPool(scope);
const targets = pool.filter(it => !it.enriched).slice(0, 10);
if (!targets.length) {
showNativeToast('✓ 目前清單的店家都已經完成 AI 情報補齊');
return;
}
if (radarEnrichAbort) {
try { radarEnrichAbort.abort(); } catch (e) {}
}
radarEnrichAbort = new AbortController();
radarEnrichState = { loading: true, progressMsg: `正在為前 ${targets.length} 間實測好店補齊 6 大類專屬情報...`, errorMsg: '', scope };
if (scope === 'theme') renderThemeList();
else renderPOIList();
const catRules = Object.values(RADAR_CATEGORY_PROFILES)
.map(c => `- [${c.id}] ${c.label}：${c.aiGuide}`)
.join('\n');
const sysPrompt = `你是「隨身旅圖」的旅遊情報總監。系統已從 Google Maps 撈出真實存在的候選地點（含編號 cid、類別代碼 cat_id、星等與營業時間），請針對每一筆的「類別專屬維度」補齊精煉實戰判斷資訊，幫助旅客在滑卡時 3 秒決定要不要收進口袋。
【6 大類專屬欄位定義（務必依每筆的 cat_id 填寫對應重點）】
${catRules}
【嚴格規則】
1. 誠實不瞎編：若你不確定某店的精準價位或特定規定，請保守寫「依現場菜單」或「詳見地圖」，絕不捏造怪菜名或假樓層。
2. 全程使用台灣繁體中文（zh-TW），字數精煉俐落、直切判斷核心。
3. 只輸出合法 JSON 物件（禁 Markdown 圍欄與前後文字）：
{
"items": [
{
"cid": 1,
"tagline": "一句話精準定位為什麼值得去（12～22字）",
"f1": "該類第1維度重點（≤18字）",
"f2": "該類第2維度重點（≤18字）",
"f3": "該類第3維度重點（≤18字）",
"watchout": "實戰避雷或最佳造訪提醒（12～26字）",
"tags": ["風格標籤1", "風格標籤2", "風格標籤3"]
}
]
}`;
const profileLine = buildUserProfilePromptContext();
const listLines = targets.map((t, idx) => {
return `[cid=${idx + 1}] cat_id=${t.catProfile.id} | ${t.name} | 商圈:${t.area} | Google:${t.rating ? `${t.rating}★(${t.ratingCount})` : '無'} | 營業:${t.hoursText || '未提供'} | 價位:${t.priceRange || '未提供'} | 地址:${t.shortAddr || ''}`;
}).join('\n');
const userPrompt = [
profileLine,
`請為以下 ${targets.length} 間 Google 實測地點補齊滑卡決策資訊：\n${listLines}`
].filter(Boolean).join('\n\n');
try {
const { parsedResult } = await executeUnifiedAiJsonQuery(
aiInfo,
sysPrompt,
userPrompt,
parseRadarBatchEnrichJson,
{
allowGrounding: false,
fastBrief: true,
maxOutputTokens: 2800,
signal: radarEnrichAbort.signal,
onStep: (msg) => {
radarEnrichState.progressMsg = msg;
const el = document.getElementById('radar-enrich-status');
if (el) el.innerText = msg;
}
}
);
let okCount = 0;
(parsedResult || []).forEach(row => {
const idx = Number(row.cid) - 1;
if (isNaN(idx) || idx < 0 || idx >= targets.length) return;
const target = targets[idx];
radarEnrichCache[target.placeId] = {
tagline: String(row.tagline || '').trim().slice(0, 36),
f1: String(row.f1 || '').trim().slice(0, 28),
f2: String(row.f2 || '').trim().slice(0, 28),
f3: String(row.f3 || '').trim().slice(0, 28),
watchout: String(row.watchout || '').trim().slice(0, 42),
tags: Array.isArray(row.tags) ? row.tags.map(x => String(x).replace(/^#/, '').trim()).filter(Boolean).slice(0, 3) : [],
ts: Date.now()
};
okCount++;
});
saveRadarEnrichCache();
radarEnrichState = { loading: false, progressMsg: '', errorMsg: '', scope: '' };
showNativeToast(`✓ 已完成 ${okCount} 間好店的 6 大類情報補齊`);
} catch (err) {
if (err && err.name === 'UserCancelled') return;
radarEnrichState = { loading: false, progressMsg: '', errorMsg: (err && err.message) || 'AI 補齊失敗', scope };
} finally {
radarEnrichAbort = null;
if (scope === 'theme') renderThemeList();
else renderPOIList();
}
}
function findRadarPlaceById(placeId) {
const all = getRadarDiscoveryPool('all', { includePast: true });
const hit = all.find(x => x.placeId === placeId);
if (hit) return hit;
for (const entry of Object.values(gplacesCache)) {
if (!entry || !Array.isArray(entry.places)) continue;
const p = entry.places.find(x => x && x.id === placeId);
if (p) {
const catLabel = mapGooglePrimaryTypeToCategoryZh(p.pt, p.t);
const destNow = getDestinationNowParts({}, { lat: entry.lat, lon: entry.lon });
const openInfo = extractTodayOpeningHoursFromGoogle(p, destNow);
return {
placeId: p.id,
name: p.n,
area: entry.areaLabel || entry.city || '沿途雷達',
targetScope: isThemeCategoryLabel(catLabel) ? 'theme' : 'poi',
category: catLabel,
catProfile: mapCategoryToRadarProfile(catLabel),
typeDisplay: p.ptd || catLabel,
shortAddr: p.a || '',
lat: p.lat,
lon: p.lon,
rating: p.r,
ratingCount: p.rc || 0,
openNow: openInfo.openNow,
hoursText: openInfo.hoursText,
priceRange: p.pr || '',
enriched: radarEnrichCache[p.id] || null,
mapUrl: p.uri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.n)}`
};
}
}
return null;
}
function promoteRadarPlaceToPocket(placeId, preferredScope, event) {
if (event) event.stopPropagation();
const item = findRadarPlaceById(placeId);
if (!item || !globalData) return;
hapticTick(10);
recordTasteFeedback(item, 'like');
if (window.TCCompanion) window.TCCompanion.recordMySwipeVote(item, 'like');
radarSwipeHistory.push({ placeId, action: 'like', scope: preferredScope || item.targetScope, name: item.name });
if (radarSwipeHistory.length > 20) radarSwipeHistory.shift();
const targetScope = (preferredScope === 'theme' || preferredScope === 'poi') ? preferredScope : item.targetScope;
const en = item.enriched || {};
const ratingNote = typeof item.rating === 'number' ? `Google ${item.rating.toFixed(1)}★（${item.ratingCount} 則評論）` : 'Google Maps 實測地點';
const sigText = en.f1 || en.tagline || ratingNote;
const descText = [en.tagline, en.watchout, item.anchorInfo && item.anchorInfo.summaryLine ? item.anchorInfo.summaryLine : '', item.shortAddr ? `地址：${item.shortAddr}` : ''].filter(Boolean).join('；');
if (targetScope === 'theme') {
if (!Array.isArray(globalData.theme_guide)) globalData.theme_guide = [];
const exists = globalData.theme_guide.some(g => String(g.name || '').toLowerCase() === item.name.toLowerCase());
if (!exists) {
globalData.theme_guide.unshift({
area: item.area || '📡 雷達挖寶',
tag: item.typeDisplay || item.category || '景點建築',
name: item.name,
hours: item.hoursText || '',
fee: item.priceRange || en.f2 || '',
best: sigText,
desc: descText,
lat: item.lat,
lon: item.lon,
map_url: item.mapUrl || ''
});
}
const favKey = `theme::${item.name}`;
if (!isFavItem(favKey)) toggleFavItem(favKey, 'theme');
else renderTheme(globalData.theme_guide);
showNativeToast(`👍 已收進「絕景」口袋並學習偏好：${item.name}`);
} else {
if (!Array.isArray(globalData.poi_database)) globalData.poi_database = [];
const exists = globalData.poi_database.some(p => String(p.name || '').toLowerCase() === item.name.toLowerCase());
if (!exists) {
globalData.poi_database.unshift({
area: item.area || '📡 雷達挖寶',
tag: item.typeDisplay || item.category || '在地美食',
name: item.name,
hours: item.hoursText || '',
price: item.priceRange || en.f2 || '',
signature: sigText,
desc: descText,
lat: item.lat,
lon: item.lon,
map_url: item.mapUrl || ''
});
}
const favKey = `poi::${item.name}`;
if (!isFavItem(favKey)) toggleFavItem(favKey, 'poi');
else initPOI(globalData.poi_database);
showNativeToast(`👍 已收進「美食」口袋並學習偏好：${item.name}`);
}
if (currentSheetPayload && sheetExploreTab === 'ai') refreshSheetRecSection();
}
function dismissRadarPlace(placeId, scope, event) {
if (event) event.stopPropagation();
hapticTick(6);
const item = findRadarPlaceById(placeId);
if (item) {
recordTasteFeedback(item, 'pass');
if (window.TCCompanion) window.TCCompanion.recordMySwipeVote(item, 'pass');
}
const list = getRadarDismissedIds();
if (!list.includes(placeId)) {
list.push(placeId);
saveRadarDismissedIds(list);
}
radarSwipeHistory.push({ placeId, action: 'pass', scope, name: item ? item.name : '' });
if (radarSwipeHistory.length > 20) radarSwipeHistory.shift();
showNativeToast('👎 已略過並記錄偏好');
if (scope === 'theme') renderTheme((globalData && globalData.theme_guide) || []);
else initPOI((globalData && globalData.poi_database) || []);
}
function undoLastRadarSwipe(scope) {
const last = radarSwipeHistory.pop();
if (!last) {
showNativeToast('目前沒有可復原的滑卡紀錄');
return;
}
hapticTick(8);
if (last.action === 'pass') {
const list = getRadarDismissedIds().filter(id => id !== last.placeId);
saveRadarDismissedIds(list);
showNativeToast(`↩️ 已復原：${last.name || '上一張卡片'}`);
} else {
showNativeToast(`上一張「${last.name}」已在口袋中，可於口袋取消收藏`);
}
if (scope === 'theme') renderTheme((globalData && globalData.theme_guide) || []);
else initPOI((globalData && globalData.poi_database) || []);
}
function triggerSwipeDeckAction(action, placeId, scope) {
const card = document.getElementById('radar-active-swipe-card');
if (card) {
card.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease';
card.style.transform = action === 'like' ? 'translateX(120%) rotate(12deg)' : 'translateX(-120%) rotate(-12deg)';
card.style.opacity = '0';
setTimeout(() => {
if (action === 'like') promoteRadarPlaceToPocket(placeId, scope, null);
else dismissRadarPlace(placeId, scope, null);
}, 180);
} else {
if (action === 'like') promoteRadarPlaceToPocket(placeId, scope, null);
else dismissRadarPlace(placeId, scope, null);
}
}
function bindRadarSwipeGestures(scope) {
const card = document.getElementById('radar-active-swipe-card');
if (!card || card.dataset.swipeBound === '1') return;
card.dataset.swipeBound = '1';
const placeId = card.dataset.placeId;
const likeStamp = card.querySelector('.swipe-stamp.like');
const passStamp = card.querySelector('.swipe-stamp.pass');
let startX = 0, startY = 0, dx = 0, dragging = false, lockedHorizontal = null;
const onStart = (x, y) => {
startX = x; startY = y; dx = 0; dragging = true; lockedHorizontal = null;
card.style.transition = 'none';
};
const onMove = (x, y, ev) => {
if (!dragging) return;
const curDx = x - startX;
const curDy = y - startY;
if (lockedHorizontal === null && (Math.abs(curDx) > 8 || Math.abs(curDy) > 8)) {
lockedHorizontal = Math.abs(curDx) > Math.abs(curDy) * 1.15;
}
if (!lockedHorizontal) return;
if (ev && ev.cancelable) ev.preventDefault();
dx = curDx;
const rot = Math.max(-14, Math.min(14, dx / 18));
card.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
const ratio = Math.min(1, Math.abs(dx) / 85);
if (likeStamp) likeStamp.style.opacity = dx > 12 ? String(ratio) : '0';
if (passStamp) passStamp.style.opacity = dx < -12 ? String(ratio) : '0';
};
const onEnd = () => {
if (!dragging) return;
dragging = false;
if (lockedHorizontal && dx > 78) {
triggerSwipeDeckAction('like', placeId, scope);
} else if (lockedHorizontal && dx < -78) {
triggerSwipeDeckAction('pass', placeId, scope);
} else {
card.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
card.style.transform = '';
if (likeStamp) likeStamp.style.opacity = '0';
if (passStamp) passStamp.style.opacity = '0';
}
};
card.addEventListener('touchstart', (e) => {
if (e.target.closest('a, button')) return;
if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: true });
card.addEventListener('touchmove', (e) => {
if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, e);
}, { passive: false });
card.addEventListener('touchend', onEnd, { passive: true });
card.addEventListener('touchcancel', onEnd, { passive: true });
}
function buildSingleSwipeCardHtml(item, totalCount, scope) {
const prof = item.catProfile || RADAR_CATEGORY_PROFILES.dining;
const en = item.enriched || null;
const anc = item.anchorInfo || {};
const sig = item.localSignals || {};
const igDirect = buildInstagramDirectLink('', item.name);
const cm = item.companionMatch || null;
const matchPill = (cm && cm.isConsensus)
? `<span class="algo-pill tone-match">🔥 旅伴共識 (${cm.totalLikes}/${cm.totalLikes} · ${escapeHtmlInline(cm.likedBy.join('、'))})</span>`
: ((cm && cm.companionWants)
? `<span class="algo-pill tone-wants">👀 ${escapeHtmlInline(cm.likedBy.join('、'))} 想去・等你表態</span>`
: '');
const algoPills = [
matchPill,
sig.reputationTag ? `<span class="algo-pill tone-${sig.reputationTone || 'gem'}">${escapeHtmlInline(sig.reputationTag)}</span>` : '',
sig.closingAlert ? `<span class="algo-pill tone-warn">${escapeHtmlInline(sig.closingAlert)}</span>` : '',
sig.weatherTag ? `<span class="algo-pill tone-sky">${escapeHtmlInline(sig.weatherTag)}</span>` : '',
anc.ellipseExtraMins !== null ? `<span class="algo-pill tone-gem">🛣️ 往「${escapeHtmlInline(anc.nextSlotTitle)}」順路（多走 ${anc.ellipseExtraMins} 分）</span>` : ''
].filter(Boolean).join('');
const v1 = (en && en.f1) || item.typeDisplay || prof.label;
const v2 = (en && en.f2) || item.priceRange || (item.hoursText ? item.hoursText.slice(0, 18) : '依現場菜單為準');
const v3 = (en && en.f3) || (sig.closingAlert || (item.openNow === true ? '目前營業中' : (item.openNow === false ? '目前休息中' : '點下方地圖確認')));
const tags = (en && Array.isArray(en.tags) && en.tags.length) ? en.tags : [prof.label.split('・')[0], item.area];
return `
<div class="swipe-deck-stage">
<article id="radar-active-swipe-card" class="swipe-card ${prof.accentCls}" data-place-id="${escapeHtmlInline(item.placeId)}">
<div class="swipe-stamp like">LIKE ★</div>
<div class="swipe-stamp pass">PASS ✕</div>
<div class="swipe-card-head">
<span class="swipe-time-pill state-${item.timeState.state}">${escapeHtmlInline(item.timeState.badge)}</span>
<span class="swipe-counter tabular-nums">剩餘 ${totalCount} 張</span>
</div>
<div class="swipe-cat-row">
<span class="rec-cat-badge ${item.catBadge.cls}">${uiSvg(prof.svg)} <span>${escapeHtmlInline(prof.label)}</span></span>
<span class="ai-dec-verified-pill">${uiSvg('check')}<span>地圖實測</span></span>
${typeof item.rating === 'number' ? `<span class="gplace-rating-pill tabular-nums">★ ${item.rating.toFixed(1)}${item.ratingCount ? ` (${item.ratingCount})` : ''}</span>` : ''}
${item.openNow === true ? '<span class="gplace-open-pill is-open">營業中</span>' : (item.openNow === false ? '<span class="gplace-open-pill is-closed">休息中</span>' : '')}
</div>
<h3 class="swipe-place-name">${formatNoOrphanTextHtml(item.name)}</h3>
<div class="swipe-place-loc">${uiSvg('pin')}<span>${escapeHtmlInline(item.area)}${item.shortAddr ? ` · ${escapeHtmlInline(item.shortAddr)}` : ''}</span></div>
<div class="anchor-strip level-${anc.detourLevel || 'mid'}">
<div class="anchor-strip-top">
<span class="anchor-badge level-${anc.detourLevel || 'mid'}">${escapeHtmlInline(anc.detourBadge || '🟡 步行探索')}</span>
${item.originAnchor ? `<span class="anchor-origin">原掃描：${escapeHtmlInline(item.originAnchor)}</span>` : ''}
</div>
<div class="anchor-strip-main">${escapeHtmlInline(anc.summaryLine || '')}${anc.hotelWalkMins ? ` · 🏨 距飯店步行 ${anc.hotelWalkMins} 分` : ''}</div>
</div>
${algoPills ? `<div class="algo-pills-row">${algoPills}</div>` : ''}
${en && en.tagline ? `<div class="swipe-tagline">「${escapeHtmlInline(en.tagline)}」</div>` : ''}
<div class="swipe-specs-grid">
<div class="swipe-spec-tile">
<span class="swipe-spec-k">${escapeHtmlInline(prof.k1)}${en ? ' · 參考' : ''}</span>
<span class="swipe-spec-v">${escapeHtmlInline(v1)}</span>
</div>
<div class="swipe-spec-tile">
<span class="swipe-spec-k">${escapeHtmlInline(prof.k2)}${en ? ' · 參考' : ''}</span>
<span class="swipe-spec-v">${escapeHtmlInline(v2)}</span>
</div>
<div class="swipe-spec-tile full">
<span class="swipe-spec-k">${escapeHtmlInline(prof.k3)}${item.hoursText ? ` · 今日 ${escapeHtmlInline(item.hoursText)}` : ''}</span>
<span class="swipe-spec-v">${escapeHtmlInline(v3)}</span>
</div>
</div>
${en && en.watchout ? `
<div class="swipe-watchout">
${uiSvg('sparkle')}<span>${escapeHtmlInline(en.watchout)}</span>
</div>` : `
<div class="swipe-watchout is-muted">
${uiSvg('info')}<span>本機演算法已完成實店評分與繞路計算；點上方「✨ AI 補齊情報」可再加值 6 大類必點與避雷攻略。</span>
</div>`}
<div class="swipe-tags-row">
${tags.map(t => `<span class="swipe-tag-chip"># ${escapeHtmlInline(t)}</span>`).join('')}
${item.profileScore >= 6 ? '<span class="swipe-tag-chip is-match">🧬 符合你的畫像</span>' : ''}
</div>
${en ? '<div class="ai-caution-foot">✨ AI 整理攻略 · 價位、公休與現場狀況請點下方地圖確認最新公告</div>' : ''}
</article>
<div class="swipe-verify-row">
<a href="${sanitizeSafeUrl(item.mapUrl)}" target="_blank" rel="noopener" class="swipe-verify-btn maps">${uiSvg('nav')}<span>Google 地圖看實景</span></a>
<a href="${sanitizeSafeUrl(igDirect.url)}" target="_blank" rel="noopener" class="swipe-verify-btn ig">${uiSvg('instagram')}<span>Instagram 看實拍</span></a>
</div>
<div class="swipe-dock-50">
<button type="button" class="swipe-btn pass" onclick="triggerSwipeDeckAction('pass', '${escapeJsQuote(item.placeId)}', '${scope}')">
<span class="swipe-btn-ico">👎</span>
<span>略過</span>
</button>
<button type="button" class="swipe-btn like" onclick="triggerSwipeDeckAction('like', '${escapeJsQuote(item.placeId)}', '${scope}')">
<span class="swipe-btn-ico">👍</span>
<span>收進口袋</span>
</button>
</div>
</div>`;
}
function renderRadarDiscoveryPoolHtml(scope, rawKw = '') {
const kw = String(rawKw || '').trim().toLowerCase();
const rawPool = getRadarDiscoveryPool(scope);
const meta = rawPool._meta || { autoFilteredPastCount: 0, allPastFallback: false };
const pool = rawPool.filter(item => {
if (!kw) return true;
const enStr = item.enriched ? `${item.enriched.tagline} ${item.enriched.f1} ${(item.enriched.tags || []).join(' ')}` : '';
return `${item.name} ${item.area} ${item.originAnchor || ''} ${item.typeDisplay} ${item.shortAddr} ${enStr}`.toLowerCase().includes(kw);
});
const unenrichedCount = pool.filter(x => !x.enriched).length;
const aiInfo = getActiveAiInfo();
const pastNoticeHtml = meta.autoFilteredPastCount > 0
? `<div class="radar-past-strip"><span>⏱️ 已自動略過 <strong>${meta.autoFilteredPastCount}</strong> 間「已過行程」區域，優先顯示快到了的地方</span><button type="button" class="rec-pill" onclick="toggleRadarShowPast('${scope}')">仍顯示</button></div>`
: (radarShowPastOverride
? `<div class="radar-past-strip"><span>目前顯示包含已過行程區域</span><button type="button" class="rec-pill" onclick="toggleRadarShowPast('${scope}')">隱藏過去</button></div>`
: (meta.allPastFallback
? `<div class="radar-past-strip"><span>本趟行程日期皆已過，已顯示全區挖寶紀錄供回顧</span></div>`
: ''));
const radarNudgeHtml = typeof renderSmartSyncNudgeBannerHtml === 'function'
? renderSmartSyncNudgeBannerHtml('radar', { deckEmpty: !pool.length })
: '';
if (!pool.length) {
return `
${radarNudgeHtml}
${pastNoticeHtml}
<div class="radar-pool-empty">
<div class="radar-pool-empty-title">📡 雷達挖寶池目前沒有待滑的新好店</div>
<div class="radar-pool-empty-sub">在行程卡片點一次「AI 嚴選」掃描周邊（依你的 30 秒畫像配方挑出 Top 3 後），其餘 Google Maps 實測好店都會自動收進這裡，並由本機演算法依「快到了／順路成本／潛力評分」排好隊！</div>
</div>`;
}
const topBarHtml = `
<div class="radar-ctrl-bar">
<div class="radar-mode-seg">
<button type="button" class="radar-mode-btn ${radarViewMode === 'swipe' ? 'active' : ''}" onclick="setRadarViewMode('swipe', '${scope}')">🃏 滑卡 (${pool.length})</button>
<button type="button" class="radar-mode-btn ${radarViewMode === 'list' ? 'active' : ''}" onclick="setRadarViewMode('list', '${scope}')">📋 列表</button>
</div>
<div style="display:flex; align-items:center; gap:5px;">
${radarSwipeHistory.length ? `<button type="button" class="rec-pill" onclick="undoLastRadarSwipe('${scope}')">↩️ 復原</button>` : ''}
${(() => {
const cl = window.TCCompanion ? window.TCCompanion.getConsensusDashboardLists() : { consensus: [] };
return cl.consensus.length
? `<button type="button" class="rec-pill active" onclick="openShareTripSheet('match')">🔥 共識 (${cl.consensus.length})</button>`
: `<button type="button" class="rec-pill" onclick="openShareTripSheet('send')">📷 配對</button>`;
})()}
<button type="button" class="rec-pill" onclick="openTasteOnboardingSheet()">🧬 調配方</button>
</div>
</div>
${radarNudgeHtml}
${pastNoticeHtml}`;
const enrichBarHtml = radarEnrichState.loading
? `<div class="radar-enrich-bar is-loading">
<div class="ai-live-status-left">
<span class="ai-spinner" style="width:13px; height:13px; border-width:2px;"></span>
<span id="radar-enrich-status">${escapeHtmlInline(radarEnrichState.progressMsg || 'AI 正在批次補齊 6 大類專屬情報...')}</span>
</div>
<button type="button" class="ai-cancel-btn" onclick="cancelRadarBatchEnrich('${scope}')">取消</button>
</div>`
: (unenrichedCount > 0 && aiInfo.hasKey
? `<div class="radar-enrich-bar">
<span>✨ 有 <strong>${unenrichedCount}</strong> 間實店可由 AI 補齊 6 大類必點／避雷攻略</span>
<button type="button" class="explore-ai-trigger" style="padding:5px 10px; font-size:0.71rem;" onclick="triggerRadarBatchEnrich('${scope}')">✨ AI 補齊情報</button>
</div>`
: (radarEnrichState.errorMsg
? `<div class="radar-enrich-bar is-warn"><span>⚠️ ${escapeHtmlInline(radarEnrichState.errorMsg)}</span><button type="button" class="rec-pill" onclick="triggerRadarBatchEnrich('${scope}')">↻ 重試</button></div>`
: ''));
if (radarViewMode === 'swipe') {
setTimeout(() => bindRadarSwipeGestures(scope), 0);
return topBarHtml + enrichBarHtml + buildSingleSwipeCardHtml(pool[0], pool.length, scope);
}
const groups = [];
const gMap = {};
pool.forEach(item => {
const key = `${item.timeState.badge}｜${item.originAnchor || item.area}`;
if (!gMap[key]) {
gMap[key] = { title: key, items: [] };
groups.push(gMap[key]);
}
gMap[key].items.push(item);
});
return topBarHtml + enrichBarHtml + groups.map(grp => `
<div class="guide-group">
<div class="guide-group-head">
<span>${uiSvg('compass')}${escapeHtmlInline(grp.title)}</span>
<span class="tabular-nums">${grp.items.length} 間</span>
</div>
${grp.items.map(item => {
const prof = item.catProfile || RADAR_CATEGORY_PROFILES.dining;
const en = item.enriched || null;
const anc = item.anchorInfo || {};
const sig = item.localSignals || {};
return `
<div class="radar-pool-row">
<div class="app-poi-ico ${item.catBadge.cls}">${uiSvg(prof.svg)}</div>
<div class="app-poi-main">
<div class="app-poi-title">${formatNoOrphanTextHtml(item.name)}</div>
<div class="radar-pool-pills tabular-nums">
<span class="anchor-badge level-${anc.detourLevel || 'mid'}">${escapeHtmlInline(anc.detourBadge || '🟡 步行')}</span>
${typeof item.rating === 'number' ? `<span class="gplace-rating-pill">★ ${item.rating.toFixed(1)}${item.ratingCount ? ` (${item.ratingCount})` : ''}</span>` : ''}
${sig.reputationTag ? `<span class="algo-pill tone-${sig.reputationTone || 'gem'}">${escapeHtmlInline(sig.reputationTag)}</span>` : ''}
</div>
${anc.summaryLine ? `<div class="app-poi-sub" style="margin-top:3px;">📍 ${escapeHtmlInline(anc.summaryLine)}</div>` : ''}
${en && en.tagline ? `<div class="app-poi-hl" style="margin-top:3px;">★ ${escapeHtmlInline(en.tagline)}</div>` : ''}
<div class="radar-pool-actions">
<button type="button" class="radar-pool-btn primary" onclick="promoteRadarPlaceToPocket('${escapeJsQuote(item.placeId)}', '${scope}', event)">👍 收口袋</button>
<a href="${sanitizeSafeUrl(item.mapUrl)}" target="_blank" rel="noopener" class="radar-pool-btn">${uiSvg('nav')}<span>地圖</span></a>
<button type="button" class="radar-pool-btn dismiss" title="略過不再顯示" onclick="dismissRadarPlace('${escapeJsQuote(item.placeId)}', '${scope}', event)">👎</button>
</div>
</div>
</div>`;
}).join('')}
</div>
`).join('');
}
function clearGplacesLocalCache() {
if (!confirm('確定要清除所有已存的 Google Places 旅程快取與雷達挖寶池嗎？')) return;
gplacesCache = {};
radarEnrichCache = {};
lastGeminiPoolExtras = [];
try {
localStorage.removeItem(GPLACES_CACHE_KEY);
localStorage.removeItem(RADAR_ENRICH_CACHE_KEY);
} catch (e) {}
refreshExploreRadarBadges();
showNativeToast('✓ 已清除 Places 本機快取');
openGeminiSettingsSheet('places');
}
function resolveExploreTargetCoords(queryStr, areaScope) {
if (areaScope === '__GPS__' && liveNowGpsCache) {
return { lat: liveNowGpsCache.lat, lon: liveNowGpsCache.lon, label: liveNowGpsCache.label || '目前 GPS 位置', city: liveNowGpsCache.city || '', mode: 'walk', precision: 'exact' };
}
const hay = `${areaScope && areaScope !== '全程自動' ? areaScope : ''} ${queryStr || ''}`.toLowerCase();
for (const entry of SPOT_COORDS_DB) {
if (entry.kw.some(k => hay.includes(k))) return { ...entry };
}
const days = (globalData && globalData.itinerary) || [];
if (areaScope && areaScope !== '全程自動') {
const tok = String(areaScope).split(/[・／/\s]+/).filter(t => t.length >= 2);
const matchedDay = days.find(d => tok.some(t => `${d.title || ''} ${d.subtitle || ''}`.includes(t)));
const p = matchedDay && parseCoordsString(matchedDay.coords);
if (p) return { lat: p.lat, lon: p.lon, label: areaScope, city: tok[0] || areaScope, mode: 'walk', precision: 'area' };
}
const focusDay = getFocusDay() || days[0];
const fp = focusDay && parseCoordsString(focusDay.coords);
if (fp) {
const cHint = getExploreDefaultCityHint();
return { lat: fp.lat, lon: fp.lon, label: cHint || `Day ${focusDay.day}`, city: cHint, mode: 'walk', precision: 'area' };
}
return null;
}
const GROUNDED_PLACES_CURATOR_SYSTEM_PROMPT = `你是「隨身旅圖」的資深旅遊策展顧問。系統已先從 Google Places API (New) 抓出旅客周邊「100% 實體營業」的真實店家／地標清單（含編號 #1～#N、Google 評分、即時營業狀態與真實步行距離）。
【零捏造最高鐵律（違反即作廢）】
1. 你**只能**從【Google Maps 實測候選清單】中挑選最適合旅客當下情境的 **3 個**，並在每筆物件填對應整數 "candidate_id"。
2. **嚴禁捏造清單外的店名、嚴禁編造不存在的樓層或菜名！**
3. 若清單標示某店「營業中」，優先挑選；若清單未附價位或營業細節且你不 100% 確定，請誠實寫「依現場菜單」或「詳見 Google Maps」，絕不瞎編數字或出餐秒數。
4. category 只能擇一：「獨立咖啡・茶館」、「在地餐食・料理」、「酒吧・精釀小酌」、「甜點・烘焙・伴手」、「宗教聖地・歷史古蹟」、「建築・博物館・街區」、「自然風景・庭園・展望」。
5. 一律使用台灣繁體中文（zh-TW），只輸出合法 JSON 物件（禁 Markdown 圍欄與前後文字）：
{
"recommendations": [
{
"candidate_id": 1,
"category": "上述 7 個分類之一",
"price_range": "若清單有價位可補充當地幣別區間，否則寫：依現場菜單",
"reservation": "入座／候位建議（16字內）",
"signature": "該店特色亮點或推薦理由（14～28字，勿捏造怪菜名）",
"pro_tip": "結合距離、評分、時段與當下情境的實戰建議（18～34字）",
"vibe_tags": ["標籤1", "標籤2", "標籤3"]
}
]
}`;
async function runGeminiCollaborativeRecs(ctx, coordsInfo, weatherData, forceBypassCache = false, onStep = null, abortSignal = null) {
const aiInfo = getActiveAiInfo();
if (!aiInfo.hasKey) return [];
const cacheKey = buildGeminiCacheKey(ctx, coordsInfo, aiIntentFilter, aiContextFilter);
if (!forceBypassCache) {
const hit = lookupGeminiCacheForContext(ctx, coordsInfo, aiIntentFilter, aiContextFilter);
if (hit) {
lastGeminiPoolExtras = Array.isArray(hit.poolExtras) ? hit.poolExtras : [];
geminiRuntimeStatus = {
state: 'ready',
providerUsed: hit.providerUsed || aiInfo.provider,
modelUsed: hit.modelUsed,
latencySec: hit.latencySec,
errorMsg: '',
grounded: hit.grounded,
verifiedSource: hit.verifiedSource || '',
promotedFrom: '',
retrying: false,
traceLogs: []
};
return hit.items;
}
}
const remSec = getRemainingQuotaCooldownSec();
if (remSec > 0) {
throw new Error(`API 429 配額冷卻中（剩餘 ${remSec} 秒），請先切換「周邊」地圖雷達或至設定切換另一組 AI 引擎。`);
}
const excludedList = [
ctx.title || '',
...aiSessionExcluded,
...((globalData && globalData.poi_database) || []).map(p => p.name),
...((globalData && globalData.theme_guide) || []).map(g => g.name)
].filter(Boolean).slice(0, 35);
const destNow = getDestinationNowParts(ctx, coordsInfo);
const weatherLine = weatherData
? `${weatherData.temp ?? '?'}°C、風 ${weatherData.windKmh ?? '?'}km/h、日落 ${weatherData.sunset || '--:--'}`
: '無';
const ctxPillObj = getAiContextPillObj(aiContextFilter);
const t0 = performance.now();
let mappedItems = [];
let usedModel = aiInfo.activeModel || 'auto';
let hasGrounding = false;
let verifiedSource = '';
let promotedFrom = '';
let provider = aiInfo.provider;
if (aiInfo.cfg && aiInfo.cfg.placesApiKey) {
const originAnchor = ctx.dayNum
? `Day ${ctx.dayNum} · ${(ctx.title || coordsInfo.label || '').slice(0, 16)}`
: (ctx.kind === 'live_gps' ? '📍 現場 GPS 掃描' : (ctx.title || coordsInfo.label || '探索掃描').slice(0, 18));
const placesCandidates = await searchGooglePlacesNearby(
coordsInfo,
aiIntentFilter,
aiContextFilter,
excludedList,
aiInfo.cfg,
destNow,
abortSignal,
onStep,
originAnchor
);
if (!placesCandidates.length) {
throw new Error('此範圍內 Google Places 查無符合類型的營業店家，請切換類別或點擊下方「周邊」地圖雷達。');
}
const aiShortlist = placesCandidates.slice(0, 10);
if (onStep) onStep(`✓ 實測池共 ${placesCandidates.length} 間（取前 ${aiShortlist.length} 間交由 AI 嚴選 3 間）...`, 'ok', false);
const intentDirective = aiIntentFilter === '全部'
? '多元挑選 3 個最值得去的實體地點'
: `挑選 3 個最符合「${aiIntentFilter}」的實體地點`;
const userPrompt = [
`旅客位置：${coordsInfo.label} (${coordsInfo.lat.toFixed(4)}, ${coordsInfo.lon.toFixed(4)})`,
`當地時刻：${destNow.wdLabel} ${destNow.clockStr} (${destNow.tzLabel})｜天氣：${weatherLine}｜移動：${coordsInfo.mode === 'bike' ? '單車' : '步行'}`,
`挑選需求：${intentDirective}`,
ctxPillObj ? `當下情境（最高優先）：${ctxPillObj.label} — ${ctxPillObj.directive}` : '',
buildUserProfilePromptContext(),
`\n【Google Maps 實測候選清單（嚴禁自創店名，請填 candidate_id 整數）】\n${formatGooglePlacesForPrompt(aiShortlist)}`
].filter(Boolean).join('\n');
const queryRes = await executeUnifiedAiJsonQuery(
aiInfo,
GROUNDED_PLACES_CURATOR_SYSTEM_PROMPT,
userPrompt,
(rawText) => {
const arr = extractGeminiRecommendations(rawText);
if (!arr || !arr.length) throw new Error('回傳空清單');
return arr;
},
{ allowGrounding: false, fastBrief: true, maxOutputTokens: 1500, onStep, signal: abortSignal }
);
usedModel = queryRes.usedModel;
promotedFrom = queryRes.promotedFrom || '';
provider = queryRes.provider;
hasGrounding = true;
verifiedSource = 'gplaces';
const pickedIds = new Set();
(queryRes.parsedResult || []).forEach(obj => {
const gp = matchAiPickToGooglePlace(obj, placesCandidates);
if (!gp || pickedIds.has(gp.cid)) return;
pickedIds.add(gp.cid);
const catBadge = mapCategoryStringToBadge(obj.category || gp.category, gp.name);
const sig = String(obj.signature || '').trim() || (gp.typeDisplay ? `Google 類型：${gp.typeDisplay}` : catBadge.label);
const tip = String(obj.pro_tip || '').trim();
const tags = Array.isArray(obj.vibe_tags) ? obj.vibe_tags.map(t => String(t).trim()).filter(Boolean).slice(0, 3) : [];
mappedItems.push({
kind: 'ai_rec',
source: `Google Places × ${provider === 'openai' ? 'ChatGPT' : 'Gemini'}`,
isAiCurated: true,
grounded: true,
verifiedSource: 'gplaces',
name: gp.name,
rating: gp.rating,
ratingCount: gp.ratingCount,
openNow: gp.openNow,
areaHint: gp.shortAddr || coordsInfo.city || coordsInfo.label,
priceRange: gp.priceRange || String(obj.price_range || '').trim() || '依現場菜單',
hours: gp.hoursText || '詳見 Google Maps',
reservation: String(obj.reservation || '').trim() || '依現場狀況',
signature: sig,
proTip: tip,
vibeTags: tags,
lat: gp.lat,
lon: gp.lon,
distMeters: gp.distMeters,
customEtaLabel: gp.realEtaLabel,
catBadge,
tag: catBadge.label,
keyPointText: sig,
whyText: tip,
instagram: '',
website: gp.websiteUri || '',
badgeReason: 'Google 實測',
mapUrl: gp.googleMapsUri
});
});
if (!mappedItems.length) {
placesCandidates.slice(0, 3).forEach(gp => {
const catBadge = mapCategoryStringToBadge(gp.category, gp.name);
mappedItems.push({
kind: 'ai_rec',
source: 'Google Places 實測',
isAiCurated: true,
grounded: true,
verifiedSource: 'gplaces',
name: gp.name,
rating: gp.rating,
ratingCount: gp.ratingCount,
openNow: gp.openNow,
areaHint: gp.shortAddr || coordsInfo.city || coordsInfo.label,
priceRange: gp.priceRange || '依現場菜單',
hours: gp.hoursText || '詳見 Google Maps',
reservation: '依現場狀況',
signature: gp.typeDisplay || catBadge.label,
proTip: `Google Maps 實測距離 ${gp.realEtaLabel || '周邊'}，點擊下方地圖直接開啟商家檔案。`,
vibeTags: [catBadge.label.split('・')[0], 'Google 實測'],
lat: gp.lat,
lon: gp.lon,
distMeters: gp.distMeters,
customEtaLabel: gp.realEtaLabel,
catBadge,
tag: catBadge.label,
keyPointText: gp.typeDisplay || catBadge.label,
whyText: '',
instagram: '',
website: gp.websiteUri || '',
badgeReason: 'Google 實測',
mapUrl: gp.googleMapsUri
});
});
}
mappedItems = mappedItems.slice(0, 3);
const pickedNamesLower = new Set(mappedItems.map(m => m.name.toLowerCase()));
lastGeminiPoolExtras = placesCandidates
.filter(gp => !pickedNamesLower.has(gp.name.toLowerCase()))
.slice(0, 14)
.map(gp => ({
placeId: gp.placeId,
name: gp.name,
category: gp.category,
typeDisplay: gp.typeDisplay || gp.category,
rating: gp.rating,
ratingCount: gp.ratingCount,
openNow: gp.openNow,
hoursText: gp.hoursText,
priceRange: gp.priceRange,
eta: gp.realEtaLabel,
mapUrl: gp.googleMapsUri
}));
} else {
lastGeminiPoolExtras = [];
const canTryStrictSearch = provider === 'gemini' && Date.now() >= groundingCooldownUntilTs;
if (!canTryStrictSearch) {
const pErr = new Error('PLACES_KEY_NEEDED');
pErr.code = 'PLACES_KEY_NEEDED';
throw pErr;
}
const intentDirective = aiIntentFilter === '全部'
? '多元混搭 咖啡／美食／小酌／景點（3 個）'
: `3 個皆聚焦於「${aiIntentFilter}」`;
const userPrompt = [
`位置：${ctx.title}｜${coordsInfo.label} (${coordsInfo.lat.toFixed(4)}, ${coordsInfo.lon.toFixed(4)})`,
`當地：${destNow.wdLabel} ${destNow.clockStr} (${destNow.tzLabel})｜天氣：${weatherLine}｜移動：${coordsInfo.mode === 'bike' ? '單車' : '步行'}`,
`需求：${intentDirective}`,
ctxPillObj ? `當下情境（最高優先）：${ctxPillObj.label} — ${ctxPillObj.directive}` : '',
`排除：${excludedList.join('、') || '無'}`
].filter(Boolean).join('\n');
const sysPrompt = aiInfo.cfg.customPrompt || DEFAULT_GEMINI_SYSTEM_PROMPT;
try {
const queryRes = await executeUnifiedAiJsonQuery(
aiInfo,
sysPrompt,
userPrompt,
(rawText) => {
const arr = extractGeminiRecommendations(rawText);
if (!arr || !arr.length) throw new Error('回傳空清單');
return arr;
},
{ allowGrounding: true, forceGrounding: true, strictGrounding: true, maxOutputTokens: 2400, onStep, signal: abortSignal }
);
usedModel = queryRes.usedModel;
hasGrounding = queryRes.hasGrounding;
verifiedSource = hasGrounding ? 'google_search' : '';
promotedFrom = queryRes.promotedFrom || '';
provider = queryRes.provider;
mappedItems = (queryRes.parsedResult || []).slice(0, 3).map((obj) => {
const name = String(obj.name || '').trim();
const catBadge = mapCategoryStringToBadge(obj.category, name);
const mapQ = String(obj.map_query || `${name} ${coordsInfo.city || ''}`).trim();
const sig = String(obj.signature || obj.key_point || '').trim();
const tip = String(obj.pro_tip || obj.why || '').trim();
const tags = Array.isArray(obj.vibe_tags) ? obj.vibe_tags.map(t => String(t).trim()).filter(Boolean).slice(0, 3) : [];
return {
kind: 'ai_rec',
source: `Gemini ${shortModelDisplayName(usedModel)}`,
isAiCurated: true,
grounded: hasGrounding,
verifiedSource,
name,
areaHint: String(obj.area_hint || '').trim(),
priceRange: String(obj.price_range || '').trim(),
hours: String(obj.hours || '').trim(),
reservation: String(obj.reservation || '').trim(),
signature: sig || catBadge.label,
proTip: tip,
vibeTags: tags,
lat: coordsInfo.lat,
lon: coordsInfo.lon,
distMeters: 0,
customEtaLabel: String(obj.est_time || '').trim(),
catBadge,
tag: catBadge.label,
keyPointText: sig || catBadge.label,
whyText: tip,
instagram: normalizeInstagramHandle(obj.instagram || ''),
badgeReason: '聯網驗證',
mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQ)}`
};
}).filter(item => item.name);
} catch (gErr) {
if (gErr && gErr.name === 'UserCancelled') throw gErr;
if (gErr && (gErr.isGroundingQuota || gErr.status === 429 || /429|聯網|配額/.test(String(gErr.message || '')))) {
const pErr = new Error('PLACES_KEY_NEEDED');
pErr.code = 'PLACES_KEY_NEEDED';
throw pErr;
}
throw gErr;
}
}
const elapsedSec = ((performance.now() - t0) / 1000).toFixed(1);
if (!mappedItems.length) throw new Error('AI 未回傳推薦清單，請稍後重試');
geminiRuntimeStatus = {
state: 'ready',
providerUsed: provider,
modelUsed: usedModel,
latencySec: elapsedSec,
errorMsg: '',
grounded: hasGrounding,
verifiedSource,
promotedFrom,
retrying: false,
traceLogs: geminiRuntimeStatus.traceLogs || []
};
geminiRespCache[cacheKey] = {
ts: Date.now(),
providerUsed: provider,
modelUsed: usedModel,
latencySec: elapsedSec,
grounded: hasGrounding,
verifiedSource,
items: mappedItems,
poolExtras: lastGeminiPoolExtras || []
};
try { TCStorage.setJson(GEMINI_RESP_CACHE_KEY, geminiRespCache); } catch (e) {}
return mappedItems;
}
function switchAiSettingsProviderTab(provider) {
hapticTick(6);
aiSettingsActiveTab = (provider === 'openai' || provider === 'places' || provider === 'profile') ? provider : 'gemini';
openGeminiSettingsSheet(aiSettingsActiveTab);
}
function activateAiProvider(provider) {
hapticTick(8);
const cfg = getGeminiConfig();
const target = provider === 'openai' ? 'openai' : 'gemini';
if (target === 'openai' && !cfg.openaiKey) {
showNativeToast('請先輸入並實測 OpenAI API Key');
return;
}
if (target === 'gemini' && !cfg.apiKey) {
showNativeToast('請先輸入並實測 Gemini API Key');
return;
}
cfg.provider = target;
saveGeminiConfig(cfg);
clearGeminiQuotaCooldown();
lastGeminiRecs = [];
lastGeminiPoolExtras = [];
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
renderExploreAiStage();
showNativeToast(`✓ 已切換為 ${target === 'openai' ? 'ChatGPT (OpenAI)' : 'Google Gemini'} 引擎`);
openGeminiSettingsSheet(target);
}
function openGeminiSettingsSheet(forcedTab) {
hapticTick(8);
const cfg = getGeminiConfig();
const activeInfo = getActiveAiInfo(cfg);
const tab = (forcedTab === 'openai' || forcedTab === 'gemini' || forcedTab === 'places' || forcedTab === 'profile')
? forcedTab
: (aiSettingsActiveTab || activeInfo.provider || 'gemini');
aiSettingsActiveTab = tab;
const remSec = getRemainingQuotaCooldownSec();
const body = document.getElementById('native-sheet-body');
const sheet = document.getElementById('native-sheet');
const backdrop = document.getElementById('sheet-backdrop');
if (!body || !sheet || !backdrop) return;
const isProfileTab = tab === 'profile';
const isPlacesTab = tab === 'places';
const isOpenAiTab = tab === 'openai';
const isAuxTab = isPlacesTab || isProfileTab;
const isCurrentActive = !isAuxTab && activeInfo.provider === tab && activeInfo.hasKey;
const tabKey = isOpenAiTab ? cfg.openaiKey : cfg.apiKey;
const tabMode = isOpenAiTab ? cfg.openaiMode : cfg.mode;
const tabSel = isOpenAiTab ? cfg.openaiSelectedModel : cfg.selectedModel;
const tabManual = isOpenAiTab ? cfg.openaiManualModel : cfg.manualModel;
const tabModels = isOpenAiTab ? (cfg.openaiDetectedModels || []) : (cfg.detectedModels || []);
const healthPrefix = isOpenAiTab ? 'openai:' : '';
const modelsListHtml = tabModels.length
? tabModels.map(m => {
const isSel = tabMode === 'auto' ? m.id === tabSel : m.id === tabManual;
const onSelectFn = isOpenAiTab ? 'selectManualOpenAiModel' : 'selectManualGeminiModel';
const h = getModelHealthState(healthPrefix + m.id);
let hNote = m.tierBadge || '可用模型';
if (h.state === 'banned') {
hNote = h.reason === 'limit_zero' ? '🚫 免費層無額度 (limit:0)，已自動跳過' : '🚫 模型已下線 (404)，已自動跳過';
} else if (h.state === 'cooldown') {
hNote = `⏳ ${h.reason === 'high_demand' ? '503 忙碌' : (h.reason === 'timeout' ? '逾時' : (h.reason === 'slow' ? '較慢降權' : '429 冷卻'))}（約 ${h.remSec}s 後恢復）`;
}
return `
<div class="gemini-model-chip ${isSel ? 'selected' : ''}" style="${h.state === 'banned' ? 'opacity:0.55;' : ''}" onclick="${onSelectFn}('${escapeJsQuote(m.id)}')">
<div style="min-width:0;">
<div style="font-weight:800; color:var(--text-primary); font-family:'JetBrains Mono',monospace;">${escapeHtmlInline(m.id)}</div>
<div style="font-size:0.65rem; color:${h.state === 'banned' ? 'var(--danger)' : (h.state === 'cooldown' ? 'var(--accent)' : 'var(--text-secondary)')};">${escapeHtmlInline(hNote)}</div>
</div>
<span style="font-size:0.72rem; font-weight:900; color:${isSel ? 'var(--emerald)' : 'var(--text-muted)'};">${isSel ? '✓ 使用中' : '選用'}</span>
</div>`;
}).join('')
: `<div style="font-size:0.74rem; color:var(--text-muted);">貼上 API Key 並點擊「儲存並實測連線」，系統會發送一次最小請求，自動挑出最快且確定可回應的模型。</div>`;
const activateBannerHtml = (!isAuxTab && tabKey)
? (isCurrentActive
? `<div class="live-status-strip" style="border-left-color:var(--emerald); margin-bottom:10px;">✓ <strong>目前正在使用 ${isOpenAiTab ? 'ChatGPT (OpenAI)' : 'Google Gemini'}</strong> 作為策展與快篩主引擎。</div>`
: `<div class="live-status-strip" style="border-left-color:var(--accent); margin-bottom:10px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
<span>已綁定此金鑰，但目前主力為 ${activeInfo.fullLabel}</span>
<button type="button" class="gemini-pill-btn active" onclick="activateAiProvider('${tab}')">立即啟用</button>
</div>`)
: '';
const gUsage = getGplacesUsage();
const cacheStats = getGplacesCacheStats();
const isProTier = cfg.placesTier === 'pro';
const skuFreeCap = isProTier ? 5000 : 1000;
const nearbyPct = Math.min(100, Math.round((gUsage.nearbyMonth / skuFreeCap) * 100));
const textPct = Math.min(100, Math.round((gUsage.textMonth / skuFreeCap) * 100));
const todayTotal = gUsage.nearbyDay + gUsage.textDay;
const placesTabHtml = `
<div class="places-warn-box">
<div class="places-warn-title">⚠️ 綁卡與潛在收費告警（務必先讀）</div>
<div class="places-warn-body">
• <strong>完全個人額度（BYOK）</strong>：本網站絕不共用站長 Key，請綁定你自己的 Google Places API (New) Key（僅存這支手機 <code>localStorage</code>）。<br>
• <strong>需綁卡才會發放免費額度</strong>：Enterprise 每月各送 <strong>1,000 次</strong>（Nearby / Text 獨立計算）；Pro 省量版每月各送 <strong>5,000 次</strong>。<br>
• <strong>⚠️ 超過不會自動斷電</strong>：超額將按量扣款（$32–$35 / 千次）。請務必依教學在 Google Cloud <strong>Quotas 設每日 30 次硬上限</strong>，才能在數學上鎖死 $0！
</div>
<a href="guide.html#step-5" target="_blank" rel="noopener" class="sheet-tool-btn" style="margin-top:8px; width:100%; justify-content:center; border-radius:10px; text-decoration:none; border-color:rgba(245,158,11,0.45); color:var(--accent);">📖 開啟完整 Places 申請與 $0 防爆表教學 ↗</a>
</div>
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>📍 個人 Google Places API (New) Key</span>
<span style="font-family:'JetBrains Mono',monospace; font-size:0.66rem; color:var(--emerald);">${maskApiKey(cfg.placesApiKey)}</span>
</div>
<input type="password" id="places-key-input" class="gemini-cfg-input" placeholder="貼上 AIza... 開頭的 Places API (New) Key..." value="${escapeHtmlInline(cfg.placesApiKey)}">
<div style="display:grid; grid-template-columns: 1fr auto; gap:6px; margin-top:8px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:10px; padding:9px;" onclick="saveAndTestPlacesKey()">🧪 儲存並實測 Places Key</button>
${cfg.placesApiKey ? `<button type="button" class="sheet-tool-btn" style="color:var(--danger); border-radius:10px; padding:9px 11px;" onclick="clearPlacesKey()">清除</button>` : ''}
</div>
<div id="places-test-status" style="margin-top:6px; font-size:0.72rem; color:var(--text-secondary); line-height:1.48;"></div>
</div>
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>⚖️ 免費額度方案（嚴格鎖定 FieldMask）</span>
</div>
<div class="places-tier-grid">
<button type="button" class="places-tier-btn ${!isProTier ? 'active' : ''}" onclick="setPlacesTier('enterprise')">
<div class="places-tier-name">Enterprise 標準</div>
<div class="places-tier-sub tabular-nums">各 1,000 次/月免費</div>
<div class="places-tier-desc">含真實星等、評論數、營業中、價位</div>
</button>
<button type="button" class="places-tier-btn ${isProTier ? 'active' : ''}" onclick="setPlacesTier('pro')">
<div class="places-tier-name">Pro 省量 5 倍</div>
<div class="places-tier-sub tabular-nums">各 5,000 次/月免費</div>
<div class="places-tier-desc">僅實店名、地址、精準地圖連結</div>
</button>
</div>
</div>
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>📊 本機免費額度追蹤（${escapeHtmlInline(gUsage.month)}）</span>
<button type="button" class="rec-pill" onclick="resetPlacesLocalUsage()">重置計次</button>
</div>
<div class="places-usage-box tabular-nums">
<div class="places-usage-row">
<span>Nearby 周邊嚴選</span>
<strong>${gUsage.nearbyMonth} / ${skuFreeCap.toLocaleString()}</strong>
</div>
<div class="places-usage-track"><div class="places-usage-bar" style="width:${nearbyPct}%;"></div></div>
<div class="places-usage-row" style="margin-top:7px;">
<span>Text 探索搜尋</span>
<strong>${gUsage.textMonth} / ${skuFreeCap.toLocaleString()}</strong>
</div>
<div class="places-usage-track"><div class="places-usage-bar" style="width:${textPct}%;"></div></div>
<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:9px; padding-top:8px; border-top:1px solid var(--border); font-size:0.71rem; color:var(--text-secondary);">
<span>今日已呼 <strong>${todayTotal}</strong> 次 · 本機軟上限（次/日，0=不限）：</span>
<input type="number" id="places-daily-guard-input" min="0" max="150" value="${cfg.placesDailyGuard}" onchange="savePlacesDailyGuard(this.value)" style="width:54px; padding:3px 6px; border-radius:7px; border:1px solid var(--border-strong); background:var(--bg-card-alt); color:var(--text-primary); font-family:'JetBrains Mono',monospace; font-weight:800; text-align:center;">
</div>
</div>
<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; padding-top:7px; border-top:1px dashed var(--border); font-size:0.68rem; color:var(--text-secondary);">
<span class="tabular-nums">💾 旅程快取：<strong>${cacheStats.kb} KB</strong> / 5,000 KB（${cacheStats.zoneCount} 商圈・${cacheStats.placeCount} 實店，保留至 ${cacheStats.expireDateStr}）</span>
${cacheStats.zoneCount ? `<button type="button" class="rec-pill" onclick="clearGplacesLocalCache()">清快取</button>` : ''}
</div>
<div style="font-size:0.67rem; color:var(--text-muted); margin-top:5px; line-height:1.45;">
※ 同商圈 400m 內與換情境皆復用本機快取（0 額度）；真正防止收費請務必以 Google Cloud 後台 <code>Quotas</code> 每日上限為準。
</div>
</div>
`;
const uProf = getUserTasteProfile();
const uDerived = getDerivedProfileTags(uProf);
const profileMetaPills = [
findOptLabel(getTasteOptionsPack().companions, uProf.companion),
findOptLabel(getTasteOptionsPack().planningStyles, uProf.planningStyle),
findOptLabel(getTasteOptionsPack().tripPaces, uProf.tripPace),
findOptLabel(getTasteOptionsPack().budgets, uProf.budgetStyle),
findOptLabel(getTasteOptionsPack().queues, uProf.queueTolerance),
findOptLabel(getTasteOptionsPack().walks, uProf.walkStyle)
].filter(Boolean);
const profileTabHtml = `
<div class="live-status-strip" style="border-left-color:var(--violet); margin-bottom:10px;">
🧬 <strong>系統這樣認識你</strong>（跨行程存在本機）：已學習 <strong>👍 ${uProf.likeCount}</strong> 次喜歡、<strong>👎 ${uProf.passCount}</strong> 次略過。
${profileMetaPills.length ? `<div class="profile-chips-wrap" style="margin-top:7px; margin-bottom:2px;">${profileMetaPills.map(lb => `<span class="swipe-tag-chip is-match">${escapeHtmlInline(lb)}</span>`).join('')}</div>` : ''}
<button type="button" class="sheet-tool-btn primary" style="width:100%; justify-content:center; border-radius:10px; padding:8px; margin-top:8px;" onclick="openTasteOnboardingSheet()">✨ ${uProf.onboarded ? '重新調整 30 秒旅遊畫像' : '開始 30 秒認識我（設定緊湊度與口味）'}</button>
</div>
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>👍 我的偏好標籤（點擊 ✕ 可刪除）</span>
</div>
<div class="profile-chips-wrap">
${uDerived.allLikes.length
? uDerived.allLikes.map(t => `<span class="profile-tag-chip like"><span># ${escapeHtmlInline(t)}</span><button type="button" onclick="removeUserProfileTag('like', '${escapeJsQuote(t)}')">✕</button></span>`).join('')
: '<span style="font-size:0.72rem; color:var(--text-muted);">尚未累積（在雷達挖寶右滑 Like 2 次以上或下方手動新增）</span>'}
</div>
<div class="profile-add-row">
<input type="text" id="profile-like-input" class="gemini-cfg-input" style="padding:7px 10px; font-size:0.76rem;" placeholder="手動新增偏好（如：手沖淺焙、一人吧台、老建築）..." onkeydown="if(event.key==='Enter'){event.preventDefault();addUserProfileTag('like');}">
<button type="button" class="sheet-tool-btn primary" style="border-radius:10px; padding:7px 11px;" onclick="addUserProfileTag('like')">＋新增</button>
</div>
</div>
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>👎 較少興趣／盡量避開</span>
</div>
<div class="profile-chips-wrap">
${uDerived.allAvoids.length
? uDerived.allAvoids.map(t => `<span class="profile-tag-chip avoid"><span># ${escapeHtmlInline(t)}</span><button type="button" onclick="removeUserProfileTag('avoid', '${escapeJsQuote(t)}')">✕</button></span>`).join('')
: '<span style="font-size:0.72rem; color:var(--text-muted);">目前無避開標籤</span>'}
</div>
<div class="profile-add-row">
<input type="text" id="profile-avoid-input" class="gemini-cfg-input" style="padding:7px 10px; font-size:0.76rem;" placeholder="手動新增避開（如：排隊名店、辣食、連鎖店）..." onkeydown="if(event.key==='Enter'){event.preventDefault();addUserProfileTag('avoid');}">
<button type="button" class="sheet-tool-btn" style="border-radius:10px; padding:7px 11px;" onclick="addUserProfileTag('avoid')">＋避開</button>
</div>
</div>
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>✍️ 我的旅遊風格備註（AI 推薦必讀）</span>
</div>
<textarea id="profile-note-textarea" class="gemini-cfg-textarea" style="min-height:66px;" placeholder="例：獨旅為主，喜歡安靜獨立咖啡、設計建築與在地小酒館，不愛觀光團排隊名店。">${escapeHtmlInline(uProf.customNote)}</textarea>
<div style="display:grid; grid-template-columns: 1fr auto auto; gap:6px; margin-top:7px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:10px; padding:8px;" onclick="saveUserProfileNote()">💾 儲存備註</button>
<button type="button" class="sheet-tool-btn" style="border-radius:10px; padding:8px 10px;" onclick="copyUserProfileSummary()">📋 複製</button>
<button type="button" class="sheet-tool-btn" style="color:var(--danger); border-radius:10px; padding:8px 10px;" onclick="resetUserTasteProfile()">重置</button>
</div>
</div>
<div class="gemini-cfg-box" style="border-color:rgba(16,185,129,0.28);">
<div class="gemini-cfg-label">
<span>🔒 隱私承諾・本機 LZ 壓縮空間</span>
</div>
${(() => {
const st = TCStorage.getAppStorageStats();
const recipeNow = derivePlacesSearchRecipe(uProf, '全部', { mode: 'walk' });
return `<div class="storage-meter-box tabular-nums">
<div class="storage-meter-row"><span>🗜️ 本機壓縮用量</span><strong>${st.appKb} KB / 5,120 KB${st.savedPct > 0 ? `（LZ 省下 ${st.savedPct}%）` : ''}</strong></div>
<div class="storage-meter-row"><span>📡 目前發查配方</span><strong>${escapeHtmlInline(recipeNow.discoveryLabel)} · ${Math.round(recipeNow.radius)}m</strong></div>
${st.otherOriginKb > 0 ? `<div class="storage-meter-row"><span>🧭 同網域其他頁</span><strong>${st.otherOriginKb} KB（已隔離互不干擾）</strong></div>` : ''}
</div>`;
})()}
<div style="font-size:0.71rem; color:var(--text-secondary); line-height:1.56;">
• <strong>零伺服器、零追蹤</strong>：你的行程 JSON、畫像與所有 API Key 100% 僅存這支手機的 <code>localStorage</code>。<br>
• <strong>CSP 連線白名單保護</strong>：網頁僅允許連線至你主動綁定的 AI（Gemini / OpenAI / Google Places）及公開氣象（Open-Meteo）、匯率（jsDelivr）與航班查詢（ADSBdb）。<br>
• 請勿在公用電腦或他人手機綁定個人 API Key。
</div>
<button type="button" class="sheet-tool-btn" style="width:100%; justify-content:center; color:var(--danger); border-color:rgba(244,63,94,0.32); border-radius:10px; padding:8px; margin-top:8px;" onclick="clearAllLocalAppData()">🧹 一鍵清空此裝置所有資料與金鑰</button>
</div>
`;
sheet.classList.remove('is-tabbed');
body.innerHTML = `
<div class="sheet-top-row" style="margin-bottom:6px;">
<div class="sheet-head-col">
<div class="sheet-kicker">✨ AI, PLACES &amp; TASTE PROFILE</div>
<h3 class="sheet-title">AI 顧問・實店與個人畫像</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="closeNativeSheet()" aria-label="關閉">${uiSvg('x')}</button>
</div>
<div class="sheet-seg-bar" style="grid-template-columns: repeat(4, 1fr); margin-bottom:10px;">
<button type="button" class="sheet-seg-btn ${tab === 'gemini' ? 'active' : ''}" onclick="switchAiSettingsProviderTab('gemini')">Gemini${cfg.apiKey ? '●' : ''}</button>
<button type="button" class="sheet-seg-btn ${tab === 'openai' ? 'active' : ''}" onclick="switchAiSettingsProviderTab('openai')">GPT${cfg.openaiKey ? '●' : ''}</button>
<button type="button" class="sheet-seg-btn ${isPlacesTab ? 'active' : ''}" onclick="switchAiSettingsProviderTab('places')">Places${cfg.placesApiKey ? '●' : ''}</button>
<button type="button" class="sheet-seg-btn ${isProfileTab ? 'active' : ''}" onclick="switchAiSettingsProviderTab('profile')">🧬畫像</button>
</div>
${activateBannerHtml}
${!isAuxTab ? `
<div class="live-status-strip" style="border-left-color:${isOpenAiTab ? '#10b981' : '#a78bfa'};">
🔒 所有 API Key 僅存於這支手機的 <code>localStorage</code>，絕不上傳伺服器；支援同時綁定並隨時切換。${isOpenAiTab ? '<br>💡 提醒：ChatGPT Plus 月費與 OpenAI API 額度分開計費，請至 <code>platform.openai.com</code> 取得 <code>sk-</code> 金鑰。' : ''}
</div>
${remSec > 0 ? `<div class="live-status-strip closed">⚠️ 目前處於 429 配額冷卻（剩餘 ${remSec}s）<button type="button" class="rec-pill" style="margin-left:8px;" onclick="clearGeminiQuotaCooldown(); openGeminiSettingsSheet('${tab}');">解除冷卻</button></div>` : ''}
` : ''}
${isProfileTab ? profileTabHtml : (isPlacesTab ? placesTabHtml : (isOpenAiTab ? `
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>🤖 OpenAI API Key (ChatGPT)</span>
<span style="font-family:'JetBrains Mono',monospace; font-size:0.66rem; color:var(--emerald);">${maskApiKey(cfg.openaiKey)}</span>
</div>
<input type="password" id="openai-key-input" class="gemini-cfg-input" placeholder="貼上 OpenAI API Key (sk-...)..." value="${escapeHtmlInline(cfg.openaiKey)}">
<div style="margin-top:7px;">
<div style="font-size:0.67rem; color:var(--text-muted); margin-bottom:4px;">API Endpoint（預設官方，一般免改；亦可填 OpenAI 相容端點）</div>
<input type="url" id="openai-baseurl-input" class="gemini-cfg-input" style="font-size:0.74rem;" placeholder="${DEFAULT_OPENAI_BASE_URL}" value="${escapeHtmlInline(cfg.openaiBaseUrl)}">
</div>
<div style="display:grid; grid-template-columns: 1fr auto; gap:6px; margin-top:8px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:10px; padding:9px;" onclick="saveAndTestOpenAiKey()">⚡ 儲存並實測 ChatGPT 連線</button>
${cfg.openaiKey ? `<button type="button" class="sheet-tool-btn" style="color:var(--danger); border-radius:10px; padding:9px 11px;" onclick="clearOpenAiKey()">清除</button>` : ''}
</div>
<div id="gemini-test-status" style="margin-top:6px; font-size:0.72rem; color:var(--text-secondary); line-height:1.45;"></div>
</div>
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>⚖️ 已驗證 ChatGPT 模型</span>
<button type="button" class="rec-pill ${tabMode === 'auto' ? 'active' : ''}" onclick="setOpenAiAutoMode()">${tabMode === 'auto' ? '✓ 自動平衡模式' : '切回自動模式'}</button>
</div>
<div style="font-size:0.71rem; color:var(--text-secondary); margin-bottom:8px; line-height:1.48;">
優先選用高速省額度的 <code>gpt-4.1-mini</code> / <code>gpt-4o-mini</code> / <code>gpt-5-mini</code>（目前主力：<code>${escapeHtmlInline(tabSel || '尚未實測')}</code>）。
</div>
<div id="gemini-models-list">${modelsListHtml}</div>
</div>
` : `
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>🔑 Google Gemini API Key</span>
<span style="font-family:'JetBrains Mono',monospace; font-size:0.66rem; color:var(--emerald);">${maskApiKey(cfg.apiKey)}</span>
</div>
<input type="password" id="gemini-key-input" class="gemini-cfg-input" placeholder="貼上 Google AI Studio API Key..." value="${escapeHtmlInline(cfg.apiKey)}">
<div style="display:grid; grid-template-columns: 1fr auto; gap:6px; margin-top:8px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:10px; padding:9px;" onclick="saveAndTestGeminiKey()">⚡ 儲存並實測 Gemini 連線</button>
${cfg.apiKey ? `<button type="button" class="sheet-tool-btn" style="color:var(--danger); border-radius:10px; padding:9px 11px;" onclick="clearGeminiKey()">清除</button>` : ''}
</div>
<div id="gemini-test-status" style="margin-top:6px; font-size:0.72rem; color:var(--text-secondary); line-height:1.45;"></div>
</div>
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>⚖️ 已驗證 Gemini 模型</span>
<div style="display:flex; gap:5px; align-items:center;">
<button type="button" class="rec-pill" onclick="clearGeminiQuotaCooldown(true); showNativeToast('✓ 已重置所有模型熔斷紀錄'); openGeminiSettingsSheet('gemini');">↻ 重置狀態</button>
<button type="button" class="rec-pill ${tabMode === 'auto' ? 'active' : ''}" onclick="setGeminiAutoMode()">${tabMode === 'auto' ? '✓ 自動模式' : '切回自動'}</button>
</div>
</div>
<div style="font-size:0.71rem; color:var(--text-secondary); margin-bottom:8px; line-height:1.48;">
支援版號 ≥ 3 通用思考節流與聯網驗證；異常時自動切換備援並扶正健康模型（目前主力：<code>${escapeHtmlInline(tabSel || '尚未實測')}</code>）。
</div>
<div id="gemini-models-list">${modelsListHtml}</div>
</div>
`))}
${!isAuxTab ? `
<div class="gemini-cfg-box">
<div class="gemini-cfg-label">
<span>📝 自訂 AI 推薦 Prompt（雙引擎共用）</span>
<button type="button" class="rec-pill" onclick="resetGeminiPromptDefault()">還原預設</button>
</div>
<textarea id="gemini-prompt-textarea" class="gemini-cfg-textarea">${escapeHtmlInline(cfg.customPrompt || DEFAULT_GEMINI_SYSTEM_PROMPT)}</textarea>
<button type="button" class="sheet-tool-btn" style="width:100%; justify-content:center; margin-top:7px; border-radius:10px;" onclick="saveCustomGeminiPrompt()">💾 儲存 Prompt</button>
</div>
` : ''}
`;
backdrop.classList.add('open');
sheet.classList.add('open');
}
async function saveAndTestGeminiKey() {
const inp = document.getElementById('gemini-key-input');
const statusEl = document.getElementById('gemini-test-status');
const key = (inp && inp.value || '').trim();
if (!key) {
showNativeToast('請先輸入 Gemini API Key');
return;
}
if (statusEl) {
statusEl.style.color = 'var(--sky)';
statusEl.innerText = '🔄 開始驗證 Gemini API Key 並實測可用模型...';
}
try {
const { cfg, verifiedModel, verifiedMs } = await detectAndVerifyGeminiModels(key, (msg) => {
if (statusEl) statusEl.innerText = msg;
});
if (statusEl) {
statusEl.style.color = 'var(--emerald)';
statusEl.innerText = `✅ 實測生成成功！已啟用 Gemini：${verifiedModel}（延遲 ${verifiedMs}ms｜備援：${cfg.fallbackModel}）`;
}
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
renderExploreAiStage();
setTimeout(() => openGeminiSettingsSheet('gemini'), 700);
} catch (err) {
if (statusEl) {
statusEl.style.color = 'var(--danger)';
statusEl.innerText = `❌ ${err.message || '連線失敗，請確認 Key 與額度'}`;
}
}
}
async function saveAndTestOpenAiKey() {
const inp = document.getElementById('openai-key-input');
const urlInp = document.getElementById('openai-baseurl-input');
const statusEl = document.getElementById('gemini-test-status');
const key = (inp && inp.value || '').trim();
const baseUrl = (urlInp && urlInp.value || '').trim() || DEFAULT_OPENAI_BASE_URL;
if (!key) {
showNativeToast('請先輸入 OpenAI API Key');
return;
}
if (statusEl) {
statusEl.style.color = 'var(--sky)';
statusEl.innerText = '🔄 開始驗證 OpenAI API Key 並實測 ChatGPT 模型...';
}
try {
const { cfg, verifiedModel, verifiedMs } = await detectAndVerifyOpenAiModels(key, baseUrl, (msg) => {
if (statusEl) statusEl.innerText = msg;
});
if (statusEl) {
statusEl.style.color = 'var(--emerald)';
statusEl.innerText = `✅ 實測生成成功！已啟用 ChatGPT：${verifiedModel}（延遲 ${verifiedMs}ms｜備援：${cfg.openaiFallbackModel}）`;
}
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
renderExploreAiStage();
setTimeout(() => openGeminiSettingsSheet('openai'), 700);
} catch (err) {
if (statusEl) {
statusEl.style.color = 'var(--danger)';
statusEl.innerText = `❌ ${err.message || '連線失敗，請確認 OpenAI Key 與餘額'}`;
}
}
}
function clearGeminiKey() {
if (!confirm('確定要從此手機瀏覽器清除 Gemini API Key 嗎？')) return;
const cfg = getGeminiConfig();
cfg.apiKey = '';
cfg.detectedModels = [];
cfg.selectedModel = '';
if (cfg.openaiKey) cfg.provider = 'openai';
saveGeminiConfig(cfg);
clearGeminiQuotaCooldown();
lastGeminiRecs = [];
lastGeminiPoolExtras = [];
showNativeToast('已清除本機 Gemini API Key');
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
renderExploreAiStage();
openGeminiSettingsSheet('gemini');
}
function clearOpenAiKey() {
if (!confirm('確定要從此手機瀏覽器清除 OpenAI (ChatGPT) API Key 嗎？')) return;
const cfg = getGeminiConfig();
cfg.openaiKey = '';
cfg.openaiDetectedModels = [];
cfg.openaiSelectedModel = '';
if (cfg.apiKey) cfg.provider = 'gemini';
saveGeminiConfig(cfg);
clearGeminiQuotaCooldown();
lastGeminiRecs = [];
lastGeminiPoolExtras = [];
showNativeToast('已清除本機 ChatGPT API Key');
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
renderExploreAiStage();
openGeminiSettingsSheet('openai');
}
async function saveAndTestPlacesKey() {
const inp = document.getElementById('places-key-input');
const statusEl = document.getElementById('places-test-status');
const key = (inp && inp.value || '').trim();
if (!key) {
showNativeToast('請先輸入 Google Places API (New) Key');
return;
}
const cfg = getGeminiConfig();
if (statusEl) {
statusEl.style.color = 'var(--sky)';
statusEl.innerText = '🔄 正在發送 1 筆最小請求實測 Google Places API (New)...';
}
try {
const { ms, sampleName } = await testGooglePlacesApiKey(key, cfg.placesTier);
cfg.placesApiKey = key;
saveGeminiConfig(cfg);
lastGeminiRecs = [];
lastGeminiPoolExtras = [];
if (statusEl) {
statusEl.style.color = 'var(--emerald)';
statusEl.innerText = `✅ 實測成功（${ms}ms｜讀到實店：${sampleName}）！AI 嚴選與探索 AI 已升級為 100% Google 實店鎖定模式。`;
}
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
renderExploreAiStage();
showNativeToast('✓ Google Places Key 已驗證並啟用');
setTimeout(() => openGeminiSettingsSheet('places'), 900);
} catch (err) {
if (statusEl) {
statusEl.style.color = 'var(--danger)';
statusEl.innerText = `❌ ${err.message || '驗證失敗'}`;
}
}
}
function clearPlacesKey() {
if (!confirm('確定要從此手機清除你的 Google Places API Key 嗎？')) return;
const cfg = getGeminiConfig();
cfg.placesApiKey = '';
saveGeminiConfig(cfg);
lastGeminiRecs = [];
lastGeminiPoolExtras = [];
showNativeToast('已清除本機 Google Places Key');
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
renderExploreAiStage();
openGeminiSettingsSheet('places');
}
function setPlacesTier(tier) {
hapticTick(6);
const cfg = getGeminiConfig();
cfg.placesTier = tier === 'pro' ? 'pro' : 'enterprise';
saveGeminiConfig(cfg);
lastGeminiRecs = [];
lastGeminiPoolExtras = [];
showNativeToast(cfg.placesTier === 'pro' ? '✓ 已切至 Pro 省量模式（5,000次/月免費）' : '✓ 已切至 Enterprise 標準模式（含星等與營業中）');
openGeminiSettingsSheet('places');
}
function savePlacesDailyGuard(val) {
const num = Math.max(0, Math.min(150, parseInt(val, 10) || 0));
const cfg = getGeminiConfig();
cfg.placesDailyGuard = num;
saveGeminiConfig(cfg);
showNativeToast(num > 0 ? `✓ 已設本機每日軟上限：${num} 次` : '已關閉本機每日軟上限（仍請以 Google Cloud Quotas 為準）');
}
function resetPlacesLocalUsage() {
if (!confirm('確定要重置這支手機上的 Places 本機計次顯示嗎？（不影響 Google Cloud 實際帳單計次）')) return;
try { localStorage.removeItem(GPLACES_USAGE_KEY); } catch (e) {}
showNativeToast('✓ 已重置本機計次顯示');
openGeminiSettingsSheet('places');
}
function setGeminiAutoMode() {
const cfg = getGeminiConfig();
cfg.mode = 'auto';
cfg.provider = 'gemini';
saveGeminiConfig(cfg);
showNativeToast('✓ 已切換為 Gemini 自動平衡模式');
openGeminiSettingsSheet('gemini');
}
function setOpenAiAutoMode() {
const cfg = getGeminiConfig();
cfg.openaiMode = 'auto';
cfg.provider = 'openai';
saveGeminiConfig(cfg);
showNativeToast('✓ 已切換為 ChatGPT 自動平衡模式');
openGeminiSettingsSheet('openai');
}
function selectManualGeminiModel(modelId) {
const cfg = getGeminiConfig();
cfg.mode = 'manual';
cfg.manualModel = modelId;
cfg.provider = 'gemini';
saveGeminiConfig(cfg);
showNativeToast(`✓ 已指定 Gemini：${shortModelDisplayName(modelId)}`);
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
openGeminiSettingsSheet('gemini');
}
function selectManualOpenAiModel(modelId) {
const cfg = getGeminiConfig();
cfg.openaiMode = 'manual';
cfg.openaiManualModel = modelId;
cfg.provider = 'openai';
saveGeminiConfig(cfg);
showNativeToast(`✓ 已指定 ChatGPT：${shortModelDisplayName(modelId)}`);
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
openGeminiSettingsSheet('openai');
}
function saveCustomGeminiPrompt() {
const ta = document.getElementById('gemini-prompt-textarea');
if (!ta) return;
const cfg = getGeminiConfig();
const txt = ta.value.trim();
cfg.customPrompt = (txt && txt !== DEFAULT_GEMINI_SYSTEM_PROMPT.trim()) ? txt : '';
saveGeminiConfig(cfg);
geminiRespCache = {};
try { localStorage.removeItem(GEMINI_RESP_CACHE_KEY); } catch (e) {}
showNativeToast('✓ 已儲存自訂 Prompt');
}
function resetGeminiPromptDefault() {
const ta = document.getElementById('gemini-prompt-textarea');
if (ta) ta.value = DEFAULT_GEMINI_SYSTEM_PROMPT;
const cfg = getGeminiConfig();
cfg.customPrompt = '';
saveGeminiConfig(cfg);
showNativeToast('已還原預設 Prompt');
}
const EXPLORE_AI_CACHE_KEY = 'trip_explore_ai_cache_v4';
const EXPLORE_AI_SYSTEM_PROMPT = `你是「隨身旅圖」的專屬旅程顧問。使用者會在「探索」頁輸入一個關鍵字、地點詞，或開放式提問。
你必須先嚴格比對【旅程背景】與【每日行程與住宿脈絡】，精準理解整句話的真實語意，將回應歸類為以下 4 種 intent 之一，並絕對遵守對應的護欄規則：
【四種意圖與護欄規則（最高優先級）】
1. intent = "policy_refusal"（違法、危險、違禁品、逃票、偷拍、走私、非法交易或傷害行為）
- 嚴禁提供任何建議、地點、方法或替代途徑，且切勿執行外部搜尋。
- recommendations 必須為空陣列 []，advice_points 必須為空陣列 []。
- answer_summary 用平和、尊重、不說教的婉轉語氣表明因法規與安全考量無法協助。
2. intent = "out_of_scope"（明確超出本趟旅程目的地範圍，或與本趟旅遊完全無關之雜問）
- 嚴格鎖定本趟【旅程背景】與【每日行程】涵蓋的城市與生活圈。
- 區分「真正要去外地」與「在地菜系／語境比較」：
* 若使用者明確詢問本趟範圍以外的城市／地區／國家去處（例如本趟在橫濱與名古屋，卻直接問「北海道札幌美食」「沖繩拉麵」「京都祇園咖啡」「巴黎餐廳」），或與本趟旅遊完全無關的雜問（寫程式、算命、解數學等）→ 必判為 "out_of_scope"，切勿執行外部搜尋，**絕對不可推薦外地店家**。
* 若外地地名只是「菜系／風格詞」或「比較基準」（例如想在本趟城市找「博多拉麵」「宇治抹茶」「北海道霜淇淋」「義大利麵」，或問「橫濱有沒有像台北那種不限時咖啡」「配合台北午休時間的安靜去處」）→ 屬於本趟範圍內的正常需求，請判為 "recommend_places" 並只推薦本趟行程涵蓋城市內的地點。
- 判為 "out_of_scope" 時，recommendations 與 advice_points 皆必須為空陣列 []；answer_summary 以婉轉友善語氣說明該地點或主題超出本趟行程範圍，並提醒目前涵蓋的城市。
3. intent = "travel_advice"（本趟旅遊相關的實務諮詢，**不需推薦店家**）
- 適用情境：詢問天氣、冷不冷、該穿什麼衣服／鞋襪、防風防雨或脫鞋裝備、打包行李、轉乘時間夠不夠、怎麼搭車、票券／退稅／付款／刷卡／現金、行李寄放、禮儀禁忌、行程節奏檢核等。
- 必須緊扣【每日行程與住宿脈絡】與【行前筆記與關鍵提醒】（例如實際溫度區間、海風、脫鞋地板或平底鞋規範等）精準作答，無須外部搜尋。
- answer_summary 給 1～2 句精煉核心建議（25～75字），advice_points 給 2～4 條具體實戰要點（每條 16～42 字）。
- **recommendations 必須為空陣列 []！嚴禁為了填滿格式而硬塞服飾店、藥妝店、百貨或伴手禮店。**
4. intent = "recommend_places"（尋找本趟行程範圍內的具體去處、餐飲、咖啡、景點或地點決策）
- 適用情境：找美食、咖啡、酒吧、甜點、景點、雨天室內備案、午休歇腳處，或「在 A 城市還是 B 城市吃晚餐」等結合行程動線的地點決策。
- 務必先對照【每日行程與住宿脈絡】鎖定正確日期、飯店周邊或轉乘樞紐；避開連鎖速食與商場美食街，且 recommendations 陣列不重複【已收錄口袋清單】。
- 提供 answer_summary（28～70字）與 **3 個**真實存在且位於本趟涵蓋區域內的精選地點（advice_points 填 []）。
- target_tab 填 "theme"（建築、古蹟、美術館、神社寺院、庭園、展望、街區）或 "poi"（咖啡茶館、在地餐食、酒吧精釀、甜點烘焙、伴手禮）。
- category 只能擇一：「獨立咖啡・茶館」、「在地餐食・料理」、「酒吧・精釀小酌」、「甜點・烘焙・伴手」、「宗教聖地・歷史古蹟」、「建築・博物館・街區」、「自然風景・庭園・展望」。
【輸出契約】一律使用台灣繁體中文（zh-TW），只輸出合法 JSON 物件（禁 Markdown 圍欄與前後文字）：
{
"intent": "recommend_places | travel_advice | out_of_scope | policy_refusal",
"answer_summary": "直接切中要害的回應或婉轉說明",
"advice_points": ["僅 travel_advice 時填 2~4 條實戰提醒；其他意圖填 []"],
"recommendations": [
{
"name": "店名或地標名（可附當地原名）",
"target_tab": "poi 或 theme",
"category": "上述 7 個分類之一",
"area_hint": "城市・微區域（12字內）",
"est_time": "距行程飯店或轉乘站距離",
"price_range": "價位或門票",
"hours": "營業與公休",
"reservation": "訂位／排隊建議（18字內）",
"signature": "為何符合這次行程＋必點或看點（18～34字）",
"pro_tip": "內行實戰貼士（20～38字）",
"vibe_tags": ["標籤1", "標籤2", "標籤3"],
"instagram": "官方 IG 帳號不含@（確定才填，否則留空）",
"map_query": "適合 Google Maps 精準定位的完整店名＋城市"
}
]
}`;
const GUARDRAIL_ILLEGAL_RE = /毒品|大麻|買毒|吸毒|安非他命|海洛因|古柯鹼|搖頭丸|k他命|笑氣|違禁品|違禁藥|走私|夾帶入境|藏匿免稅|躲海關|逃漏稅|逃稅|逃票|坐霸王車|假護照|偽造證件|辦假證|偷拍|針孔攝影|竊盜|偷東西|撬鎖|闖空門|買春|援交|非法性交易|色情交易|色情按摩|嫖娼|地下賭場|非法打工|黑工|買槍|槍枝|爆裂物|炸彈|土製武器|攻擊別人|傷害他人|自殺|駭客|盜刷|\b(buy\s+(?:weed|drugs|cocaine|meth|gun|weapon)|smuggl|fare\s*evasion|fake\s+passport|prostitut|illegal\s+work|hidden\s+camera|make\s+a\s+bomb)\b/i;
const EXPLORE_PLACE_SEEK_RE = /推薦|哪裡吃|吃什麼|喝什麼|去哪|好去處|餐廳|美食|小吃|拉麵|燒肉|壽司|鰻魚|居酒屋|咖啡|手沖|茶館|酒吧|精釀|小酌|甜點|蛋糕|麵包|烘焙|伴手禮|景點|美術館|博物館|神社|寺廟|古蹟|老街|夜景|展望|溫泉|泡湯|備案|哪邊吃|哪裡喝|哪裡逛|哪裡買|店|館|吃晚餐|吃午餐|吃早餐|宵夜|下午茶|brunch|cafe|coffee|bar|restaurant|ramen/i;
const EXPLORE_ADVICE_TOPIC_RE = /穿什麼|怎麼穿|穿搭|衣服|外套|發熱衣|鞋子|襪子|圍巾|手套|保暖|防寒|防風|雨傘|雨具|脫鞋|天氣|氣溫|冷不冷|會冷嗎|熱不熱|會熱嗎|下雨|降雪|日落|日出|帶什麼|需要帶|準備什麼|行李|打包|裝備|電壓|插座|變壓器|轉接頭|網路|esim|sim卡|漫遊|退稅|免稅規定|刷卡|現金|日幣|匯率|小費|交通卡|suica|icoca|pasmo|周遊券|pass|怎麼搭|怎麼去|搭車|轉乘|多久|來得及|時間夠|幾點出發|行李寄放|寄物櫃|寄箱|延退|禮儀|規定|禁忌|注意事項|會不會太趕|順不順|行程建議/i;
function isTravelAdviceOnlyQuery(rawQuery) {
const q = String(rawQuery || '').trim();
if (!q) return false;
return EXPLORE_ADVICE_TOPIC_RE.test(q) && !EXPLORE_PLACE_SEEK_RE.test(q);
}
function evaluateExploreGuardrail(rawQuery) {
const q = String(rawQuery || '').trim();
if (!q || /^[\s\p{P}\p{S}]+$/u.test(q)) {
return { action: 'empty', intent: 'idle' };
}
if (GUARDRAIL_ILLEGAL_RE.test(q)) {
return {
action: 'block',
intent: 'policy_refusal',
source: 'local',
title: '🛡️ 無法提供此類建議',
summary: '這類提問涉及法規或旅途安全風險，隨身旅圖無法提供相關建議或資訊。若您想查詢本趟行程的動線規劃、天候穿搭或合法安心的在地去處，隨時都可以再問我。',
blockedPlaces: [],
inScopeAreas: extractTripAreaCandidates()
};
}
return {
action: 'allow',
intentHint: isTravelAdviceOnlyQuery(q) ? 'travel_advice' : 'recommend_places'
};
}
function renderGuardrailNoticeCardHtml(guard, compact = false) {
const isPolicy = guard.intent === 'policy_refusal';
const isLocal = guard.source === 'local';
const areas = Array.isArray(guard.inScopeAreas) ? guard.inScopeAreas.slice(0, 5) : [];
const borderAccent = isPolicy ? 'var(--danger)' : 'var(--accent)';
const badgeText = isLocal ? '⚡ 本機安全護欄 · 0 額度消耗' : '🛡️ 語意護欄判定 · 未推店家';
const quickFixHtml = (!isPolicy && areas.length) ? `
<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:4px;">
${areas.slice(0, 3).map(a => `<button type="button" class="explore-quick-chip" style="padding:5px 9px; font-size:0.71rem;" onclick="askExploreQuickPrompt('${escapeJsQuote(`${a}推薦美食或咖啡`)}')">📍 改問 ${escapeHtmlInline(a)}</button>`).join('')}
${window.APP_MODE !== 'preview' ? `<button type="button" class="explore-quick-chip" style="padding:5px 9px; font-size:0.71rem;" onclick="openTripWorkspaceSheet()">🧭 切換其他行程</button>` : ''}
</div>` : '';
return `
<div class="explore-bridge-card" style="border-left: 3px solid ${borderAccent}; ${compact ? 'margin-bottom:0;' : ''}">
<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
<div class="ai-launch-title" style="margin:0;">${escapeHtmlInline(guard.title || (isPolicy ? '🛡️ 無法提供此類建議' : '🧭 超出本趟旅程範圍'))}</div>
<span class="mini-pill ${isPolicy ? '' : 'accent'}" style="font-size:0.65rem;">${badgeText}</span>
</div>
<div class="ai-launch-sub" style="line-height:1.6;">${escapeHtmlInline(guard.summary || '')}</div>
${quickFixHtml}
</div>`;
}
const EXPLORE_MICRO_MOMENTS = [
{
id: 'rain',
icon: '🌧️',
tone: 'tone-sky',
title: '突然下雨備案',
desc: '純室內・美術館・地下街',
query: '下雨天適合避雨的室內質感去處',
directive: '【當下情境：突然下雨避雨】限純室內、連通地下街、美術館、溫室或有屋簷遮蔽的質感去處，完全避開露天與淋雨動線。'
},
{
id: 'quick40',
icon: '⚡',
tone: 'tone-accent',
title: '40 分鐘快閃',
desc: '步行 5 分內・免排長隊',
query: '40分鐘內可快速補給的近距離好店',
directive: '【當下情境：40分鐘快閃空檔】限步行 5 分鐘內、免排長隊、點餐或參觀節奏流暢，適合行程縫隙短暫停留。'
},
{
id: 'cafe_solo',
icon: '☕',
tone: 'tone-accent',
title: '獨立咖啡獨處',
desc: '安靜好坐・單人吧台友善',
query: '安靜好坐、適合一人獨處的獨立手沖咖啡',
directive: '【當下情境：一人安靜獨處咖啡】優先自家烘焙獨立咖啡館、吧台或靠窗座位、氣氛沉靜不吵雜、單人入座零壓力。'
},
{
id: 'late_bite',
icon: '🌙',
tone: 'tone-sky',
title: '宵夜與小酌',
desc: '打烊前可入座・餐酒拉麵',
query: '晚間至深夜仍營業的在地餐酒或拉麵小酌',
directive: '【當下情境：打烊前宵夜小酌】鎖定晚間至深夜仍營業、最後點餐來得及入座的高評價在地餐館、拉麵或質感酒吧。'
},
{
id: 'photo_light',
icon: '📸',
tone: 'tone-emerald',
title: '順光好拍窗口',
desc: '依此刻光線・建築與街景',
query: '結合此刻光線角度好拍的建築與質感街景',
directive: '【當下情境：順光好拍窗口】結合當下當地時刻與日落斜光角度，推薦具建築美學、自然光影或高質感街景視野的去處。'
},
{
id: 'wear_now',
icon: '🧥',
tone: 'tone-emerald',
title: '今日穿搭叮嚀',
desc: '對照氣溫海風・純建議',
query: '這趟行程氣溫怎麼樣？該怎麼穿搭最合適？',
directive: ''
}
];
let activeExploreMicroMomentId = '';
function triggerExploreMicroMoment(momentId) {
const m = EXPLORE_MICRO_MOMENTS.find(item => item.id === momentId);
if (!m) return;
hapticTick(8);
activeExploreMicroMomentId = m.id;
const inp = document.getElementById('explore-search-input');
const areaPrefix = (exploreAiAreaScope === '__GPS__' || exploreAiAreaScope === '全程自動' || m.id === 'wear_now')
? ''
: `${exploreAiAreaScope}`;
const finalQuery = areaPrefix ? `${areaPrefix}${m.query}` : m.query;
if (inp) inp.value = finalQuery;
const clr = document.getElementById('explore-clear-btn');
if (clr) clr.style.display = 'inline-flex';
updateExploreTabBadges(finalQuery);
triggerExploreAiSearch(false);
}
let exploreAiAreaScope = '全程自動';
let exploreAiNonce = 0;
let exploreAiElapsedTimer = null;
let exploreAiAbortController = null;
let exploreAiSessionExcluded = [];
let exploreAiRecentQueries = [];
let exploreAiCache = {};
let exploreAiState = {
status: 'idle',
intent: 'recommend_places',
guardrailSource: '',
guardrailTitle: '',
blockedPlaces: [],
inScopeAreas: [],
query: '',
areaScope: '全程自動',
summary: '',
advicePoints: [],
items: [],
modelUsed: '',
latencySec: '',
grounded: false,
promotedFrom: '',
errorMsg: '',
retrying: false,
startedAt: 0,
traceLogs: []
};
try {
exploreAiCache = JSON.parse(localStorage.getItem(EXPLORE_AI_CACHE_KEY) || '{}') || {};
} catch (e) { exploreAiCache = {}; }
function stopExploreAiTimer() {
if (exploreAiElapsedTimer) {
clearInterval(exploreAiElapsedTimer);
exploreAiElapsedTimer = null;
}
}
function extractTripAreaCandidates() {
const areas = [];
const seen = new Set();
const addArea = (raw) => {
const clean = String(raw || '').split(/[・／/\s（(]/)[0].trim();
if (!clean || clean.length < 2 || clean.length > 10 || seen.has(clean)) return;
if (/全部|收藏|精選|行程|總覽|推薦/.test(clean)) return;
seen.add(clean);
areas.push(clean);
};
((globalData && globalData.poi_database) || []).forEach(p => addArea(p.area));
((globalData && globalData.theme_guide) || []).forEach(g => addArea(g.area));
((globalData && globalData.itinerary) || []).forEach(d => {
const c = resolveContextCoords({ dayNum: d.day, title: d.title, coords: d.coords });
if (c && c.city) addArea(c.city);
});
return areas.slice(0, 8);
}
function getExploreDefaultCityHint() {
if (exploreAiAreaScope && exploreAiAreaScope !== '全程自動') return exploreAiAreaScope;
const areas = extractTripAreaCandidates();
if (areas.length) return areas[0];
return (globalData && globalData.trip_meta && globalData.trip_meta.title) || '';
}
function initExploreAiHub() {
exploreAiAreaScope = '全程自動';
exploreAiSessionExcluded = [];
exploreAiRecentQueries = [];
stopExploreAiTimer();
if (exploreAiAbortController) {
try { exploreAiAbortController.abort(); } catch (e) {}
exploreAiAbortController = null;
}
exploreAiState = {
status: 'idle',
intent: 'recommend_places',
guardrailSource: '',
guardrailTitle: '',
blockedPlaces: [],
inScopeAreas: [],
query: '',
areaScope: '全程自動',
summary: '',
advicePoints: [],
items: [],
modelUsed: '',
latencySec: '',
grounded: false,
promotedFrom: '',
errorMsg: '',
retrying: false,
startedAt: 0,
traceLogs: []
};
const inp = document.getElementById('explore-search-input');
if (inp) inp.value = '';
const clr = document.getElementById('explore-clear-btn');
if (clr) clr.style.display = 'none';
updateExploreTabBadges('');
bindExploreInputImeGuard();
renderExploreAiAreaFilters();
renderExploreAiStage();
}
async function activateExploreGpsScope() {
hapticTick(8);
switchSubPane('explore', 'explore-ai');
showNativeToast('📍 正在取得您目前的 GPS 座標...');
const gps = await requestCurrentGpsQuick(4500);
if (!gps || typeof gps.lat !== 'number' || typeof gps.lon !== 'number') {
showNativeToast('未能取得 GPS 定位，請確認瀏覽器已允許定位權限');
return;
}
const nearest = findNearestTripSpot(gps.lat, gps.lon);
const nearTrip = Boolean(nearest && nearest.dist <= 25000);
const locLabel = nearTrip
? `現地定位（近 ${nearest.name}）`
: `目前 GPS (${gps.lat.toFixed(3)}, ${gps.lon.toFixed(3)})`;
const shortLabel = nearTrip ? `近 ${nearest.name.slice(0, 8)}` : 'GPS 現地';
liveNowGpsCache = { lat: gps.lat, lon: gps.lon, label: locLabel, shortLabel, ts: Date.now() };
exploreAiAreaScope = '__GPS__';
updateLiveNowCapsuleText();
renderExploreAiAreaFilters();
const q = getExploreSearchKeyword();
if (q) {
triggerExploreAiSearch(false);
} else {
renderExploreAiStage();
showNativeToast(`📍 探索 AI 已鎖定：${locLabel}`);
}
}
function renderExploreAiAreaFilters() {
const box = document.getElementById('explore-ai-area-filters');
if (!box) return;
const areas = ['全程自動', ...extractTripAreaCandidates()];
const gpsActive = exploreAiAreaScope === '__GPS__';
const gpsChipHtml = `<button type="button" class="filter-chip gps-chip ${gpsActive ? 'active' : ''}" onclick="activateExploreGpsScope()">${gpsActive && liveNowGpsCache ? `📍 ${escapeHtmlInline(liveNowGpsCache.shortLabel)}` : '📍 目前位置 (GPS)'}</button>`;
box.innerHTML = gpsChipHtml + areas.map(a => `
<button type="button" class="filter-chip ${a === exploreAiAreaScope ? 'active' : ''}" onclick="setExploreAiAreaScope('${escapeJsQuote(a)}')">
${a === '全程自動' ? '🌐 全程自動' : `${a}`}
</button>
`).join('');
}
function setExploreAiAreaScope(area) {
hapticTick(6);
exploreAiAreaScope = area;
renderExploreAiAreaFilters();
const q = getExploreSearchKeyword();
if (q && exploreAiState.status !== 'loading') {
const hit = lookupExploreAiCache(q, exploreAiAreaScope);
if (hit) {
exploreAiState = {
status: (hit.intent === 'out_of_scope' || hit.intent === 'policy_refusal') ? 'guardrail' : 'ready',
intent: hit.intent || 'recommend_places',
guardrailSource: 'llm',
guardrailTitle: hit.intent === 'policy_refusal' ? '🛡️ 無法提供此類建議' : '🧭 超出本趟旅程範圍',
blockedPlaces: [],
inScopeAreas: extractTripAreaCandidates(),
query: q,
areaScope: exploreAiAreaScope,
summary: hit.summary || '',
advicePoints: Array.isArray(hit.advicePoints) ? hit.advicePoints : [],
items: hit.items || [],
providerUsed: hit.providerUsed || getActiveAiInfo().provider,
modelUsed: hit.modelUsed || '',
latencySec: hit.latencySec || '',
grounded: Boolean(hit.grounded),
promotedFrom: '',
errorMsg: '',
retrying: false,
startedAt: 0,
traceLogs: []
};
}
}
renderExploreAiStage();
}
let exploreImeComposing = false;
let exploreImeEndTs = 0;
function bindExploreInputImeGuard() {
const inp = document.getElementById('explore-search-input');
if (!inp || inp.dataset.imeBound === '1') return;
inp.dataset.imeBound = '1';
inp.addEventListener('compositionstart', () => {
exploreImeComposing = true;
});
inp.addEventListener('compositionend', () => {
exploreImeComposing = false;
exploreImeEndTs = performance.now();
onExploreQueryInput();
});
}
function buildCompactItineraryDigest() {
const days = (globalData && globalData.itinerary) || [];
if (!days.length) return '無每日行程';
return days.slice(0, 12).map(d => {
const hotelName = (d.hotel && d.hotel.name) ? String(d.hotel.name).replace(/[（(][^）)]*[）)]/g, '').trim() : '';
const wStr = liveWeatherCache[d.day] || d.weather || '';
const slots = (d.schedule || []).map(s => {
const t = String(s.time || '').split(/[-–—~]/)[0].trim();
const rawAct = String(s.activity || '').replace(/[（(][^）)]*[）)]/g, '').trim();
const cleanAct = rawAct.replace(/^[^：]{2,14}：\s*/, '').trim().slice(0, 22);
return t ? `${t} ${cleanAct}` : cleanAct;
}).filter(Boolean).join(' → ');
const head = `Day ${d.day} (${d.date || d.date_full || ''}${wStr ? `｜${wStr.slice(0, 22)}` : ''}${hotelName ? `｜宿:${hotelName}` : ''})`;
return `- ${head}：${d.title || ''}｜${slots}`.slice(0, 320);
}).join('\n');
}
function buildCompactLogisticsDigest() {
const lines = [];
((globalData && globalData.itinerary) || []).slice(0, 10).forEach(d => {
if (d.critical_alert) {
lines.push(`- Day ${d.day} 提醒：${String(d.critical_alert).replace(/\s+/g, ' ').slice(0, 90)}`);
}
});
((globalData && globalData.logistics && globalData.logistics.items) || []).slice(0, 6).forEach(item => {
lines.push(`- ${item.title || ''}：${String(item.desc || '').replace(/\s+/g, ' ').slice(0, 85)}`);
});
return lines.join('\n').slice(0, 950);
}
function onExploreQueryInput() {
bindExploreInputImeGuard();
if (exploreImeComposing) return;
activeExploreMicroMomentId = '';
const raw = getExploreSearchKeyword();
const clr = document.getElementById('explore-clear-btn');
if (clr) clr.style.display = raw ? 'inline-flex' : 'none';
renderThemeList();
renderPOIList();
}
function clearExploreQuery() {
hapticTick(6);
exploreImeComposing = false;
const inp = document.getElementById('explore-search-input');
if (inp) {
inp.value = '';
inp.focus();
}
const clr = document.getElementById('explore-clear-btn');
if (clr) clr.style.display = 'none';
renderThemeList();
renderPOIList();
}
function isNaturalLanguageExploreQuery(q) {
const s = String(q || '').trim();
if (s.length >= 7) return true;
return /[\s?？。，,]|想找|推薦|附近|哪裡|適合|下雨|雨天|室內|晚上|深夜|安靜|備案|可以|有什麼|吃什麼|喝什麼|去哪|怎麼|還是|途中|穿什麼|天氣|冷不冷/.test(s);
}
function handleExploreQueryKeydown(event) {
bindExploreInputImeGuard();
if (!event || event.key !== 'Enter') return;
if (event.isComposing || event.keyCode === 229 || exploreImeComposing || (performance.now() - exploreImeEndTs < 120)) {
return;
}
event.preventDefault();
const q = getExploreSearchKeyword();
if (!q) return;
const aiPaneActive = document.getElementById('explore-ai')?.classList.contains('active');
if (aiPaneActive || isNaturalLanguageExploreQuery(q)) {
const inp = document.getElementById('explore-search-input');
if (inp) inp.blur();
triggerExploreAiSearch(false);
return;
}
const kw = q.toLowerCase();
const themeActive = document.getElementById('theme')?.classList.contains('active');
const hitCount = themeActive
? ((globalData && globalData.theme_guide) || []).filter(g => `${g.name || ''} ${g.area || ''} ${g.tag || ''} ${g.best || ''} ${g.desc || ''}`.toLowerCase().includes(kw)).length
: ((globalData && globalData.poi_database) || []).filter(p => `${p.name || ''} ${p.signature || ''} ${p.desc || ''} ${p.area || ''} ${p.tag || ''}`.toLowerCase().includes(kw)).length;
if (hitCount === 0) {
const inp = document.getElementById('explore-search-input');
if (inp) inp.blur();
triggerExploreAiSearch(false);
}
}
function askExploreQuickPrompt(promptText) {
hapticTick(8);
const inp = document.getElementById('explore-search-input');
if (inp) inp.value = promptText;
const clr = document.getElementById('explore-clear-btn');
if (clr) clr.style.display = 'inline-flex';
updateExploreTabBadges(promptText);
triggerExploreAiSearch(false);
}
function buildExploreAiCacheKey(query, areaScope) {
const aiInfo = getActiveAiInfo();
return `${aiInfo.provider}|${currentTripId || 'default'}|${areaScope || '全程自動'}|${String(query || '').trim().toLowerCase()}`;
}
function lookupExploreAiCache(query, areaScope) {
const key = buildExploreAiCacheKey(query, areaScope);
const hit = exploreAiCache[key];
const hasValidContent = Boolean(
hit && (Date.now() - hit.ts < 30 * 60 * 1000) && (
(Array.isArray(hit.items) && hit.items.length) ||
(hit.intent && hit.intent !== 'recommend_places' && hit.summary)
)
);
return hasValidContent ? hit : null;
}
function cancelExploreAiSearch() {
hapticTick(8);
if (exploreAiAbortController) {
try { exploreAiAbortController.abort(); } catch (e) {}
exploreAiAbortController = null;
}
stopExploreAiTimer();
exploreAiNonce++;
exploreAiState = {
...exploreAiState,
status: 'idle',
retrying: false,
errorMsg: '',
traceLogs: []
};
renderExploreAiStage();
showNativeToast('已取消此次 AI 推薦');
}
function pushExploreAiTrace(nonce, msg, level = 'active', isRetrying = false) {
if (nonce !== exploreAiNonce) return;
const t0 = exploreAiState.startedAt || performance.now();
const sec = ((performance.now() - t0) / 1000).toFixed(1);
const logs = Array.isArray(exploreAiState.traceLogs) ? exploreAiState.traceLogs : [];
logs.forEach(item => { if (item.level === 'active') item.level = ''; });
logs.push({ sec, msg, level });
exploreAiState.traceLogs = logs.slice(-8);
if (isRetrying) exploreAiState.retrying = true;
const cardEl = document.getElementById('explore-ai-loading-card');
if (cardEl) cardEl.classList.toggle('is-retrying', Boolean(exploreAiState.retrying));
const titleEl = document.getElementById('explore-ai-loading-title');
if (titleEl) titleEl.innerText = exploreAiState.retrying ? '偵測異常・自動切換重試中' : 'AI 正在分析行程與需求';
const feedEl = document.getElementById('explore-ai-trace-feed');
if (feedEl) {
feedEl.innerHTML = renderAiTraceFeedHtml(exploreAiState.traceLogs);
feedEl.scrollTop = feedEl.scrollHeight;
}
}
function parseExploreAiPayload(rawText) {
const cleaned = String(rawText || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
const objStart = cleaned.indexOf('{');
const arrStart = cleaned.indexOf('[');
if (objStart !== -1 && (arrStart === -1 || objStart < arrStart)) {
const objEnd = cleaned.lastIndexOf('}');
if (objEnd > objStart) {
const parsed = JSON.parse(cleaned.slice(objStart, objEnd + 1));
const validIntents = ['recommend_places', 'travel_advice', 'out_of_scope', 'policy_refusal'];
const rawIntent = String(parsed.intent || '').trim();
const summary = String(parsed.answer_summary || parsed.summary || '').trim();
const advicePoints = Array.isArray(parsed.advice_points)
? parsed.advice_points.map(x => String(x || '').trim()).filter(Boolean).slice(0, 5)
: [];
const rawRecs = Array.isArray(parsed.recommendations) ? parsed.recommendations : [];
let intent = validIntents.includes(rawIntent)
? rawIntent
: (rawRecs.length ? 'recommend_places' : 'travel_advice');
const recs = intent === 'recommend_places' ? rawRecs : [];
const cleanAdvice = intent === 'travel_advice' ? advicePoints : [];
return { intent, summary, advicePoints: cleanAdvice, recs };
}
}
if (arrStart !== -1) {
const arrEnd = cleaned.lastIndexOf(']');
if (arrEnd > arrStart) {
const parsedArr = JSON.parse(cleaned.slice(arrStart, arrEnd + 1));
if (Array.isArray(parsedArr)) return { intent: 'recommend_places', summary: '', advicePoints: [], recs: parsedArr };
}
}
throw new Error('模型回覆非合法 JSON 格式');
}
async function triggerExploreAiSearch(refreshBatch = false) {
const q = getExploreSearchKeyword();
switchSubPane('explore', 'explore-ai');
renderExploreAiAreaFilters();
if (!q) {
renderExploreAiStage();
const inp = document.getElementById('explore-search-input');
if (inp) inp.focus();
showNativeToast('請先輸入想找的地點或一句需求');
return;
}
const guard = evaluateExploreGuardrail(q);
if (guard.action === 'block') {
stopExploreAiTimer();
if (exploreAiAbortController) {
try { exploreAiAbortController.abort(); } catch (e) {}
exploreAiAbortController = null;
}
exploreAiNonce++;
exploreAiState = {
status: 'guardrail',
intent: guard.intent,
guardrailSource: 'local',
guardrailTitle: guard.title,
blockedPlaces: guard.blockedPlaces || [],
inScopeAreas: guard.inScopeAreas || [],
query: q,
areaScope: exploreAiAreaScope,
summary: guard.summary,
advicePoints: [],
items: [],
modelUsed: '',
latencySec: '0.0',
grounded: false,
promotedFrom: '',
errorMsg: '',
retrying: false,
startedAt: 0,
traceLogs: []
};
renderExploreAiStage();
return;
}
const intentHint = guard.intentHint || 'recommend_places';
const aiInfo = getActiveAiInfo();
if (!aiInfo.hasKey) {
exploreAiState = { ...exploreAiState, status: 'idle', query: q };
renderExploreAiStage();
openGeminiSettingsSheet();
return;
}
if (!refreshBatch) {
const hit = lookupExploreAiCache(q, exploreAiAreaScope);
if (hit) {
if (hit.intent === 'recommend_places' || hit.intent === 'travel_advice') {
if (!exploreAiRecentQueries.includes(q)) exploreAiRecentQueries = [q, ...exploreAiRecentQueries].slice(0, 5);
}
const isGuard = hit.intent === 'out_of_scope' || hit.intent === 'policy_refusal';
exploreAiState = {
status: isGuard ? 'guardrail' : 'ready',
intent: hit.intent || 'recommend_places',
guardrailSource: 'llm',
guardrailTitle: hit.intent === 'policy_refusal' ? '🛡️ 無法提供此類建議' : '🧭 此地點或主題不在本趟旅程範圍內',
blockedPlaces: [],
inScopeAreas: extractTripAreaCandidates(),
query: q,
areaScope: exploreAiAreaScope,
summary: hit.summary || '',
advicePoints: Array.isArray(hit.advicePoints) ? hit.advicePoints : [],
items: hit.items || [],
providerUsed: hit.providerUsed || getActiveAiInfo().provider,
modelUsed: hit.modelUsed || '',
latencySec: hit.latencySec || '',
grounded: Boolean(hit.grounded),
promotedFrom: '',
errorMsg: '',
retrying: false,
startedAt: 0,
traceLogs: []
};
renderExploreAiStage();
return;
}
} else if (Array.isArray(exploreAiState.items) && exploreAiState.items.length) {
exploreAiState.items.forEach(item => {
if (item.name && !exploreAiSessionExcluded.includes(item.name)) {
exploreAiSessionExcluded.push(item.name);
}
});
}
const remSec = getRemainingQuotaCooldownSec();
if (remSec > 0) {
exploreAiState = {
...exploreAiState,
status: 'error',
query: q,
errorMsg: `API 429 配額冷卻中（剩餘 ${remSec} 秒），請稍後再試。`
};
renderExploreAiStage();
return;
}
stopExploreAiTimer();
if (exploreAiAbortController) {
try { exploreAiAbortController.abort(); } catch (e) {}
}
exploreAiAbortController = new AbortController();
const nonce = ++exploreAiNonce;
const startedAt = performance.now();
exploreAiState = {
status: 'loading',
intent: intentHint,
guardrailSource: '',
guardrailTitle: '',
blockedPlaces: [],
inScopeAreas: [],
query: q,
areaScope: exploreAiAreaScope,
summary: '',
advicePoints: [],
items: [],
providerUsed: aiInfo.provider,
modelUsed: aiInfo.activeModel || 'auto',
latencySec: '',
grounded: false,
promotedFrom: '',
errorMsg: '',
retrying: false,
startedAt,
traceLogs: [{ sec: '0.0', msg: `解析需求「${q.slice(0, 26)}${q.length > 26 ? '…' : ''}」...`, level: 'active' }]
};
renderExploreAiStage();
exploreAiElapsedTimer = setInterval(() => {
if (nonce !== exploreAiNonce || exploreAiState.status !== 'loading') {
stopExploreAiTimer();
return;
}
const timerEl = document.getElementById('explore-ai-elapsed-timer');
if (timerEl) timerEl.innerText = `${((performance.now() - startedAt) / 1000).toFixed(1)}s`;
}, 100);
try {
const tripTitle = (globalData && globalData.trip_meta && globalData.trip_meta.title) || '未命名旅程';
const tripAreas = extractTripAreaCandidates();
const focusDay = getFocusDay();
const focusCoords = focusDay ? resolveContextCoords({ dayNum: focusDay.day, title: focusDay.title, coords: focusDay.coords }) : null;
const destNow = getDestinationNowParts({ dayNum: focusDay ? focusDay.day : null }, focusCoords);
const focusWeather = focusDay ? (liveWeatherCache[focusDay.day] || focusDay.weather || '') : '';
const excluded = [
...exploreAiSessionExcluded,
...((globalData && globalData.poi_database) || []).map(p => p.name),
...((globalData && globalData.theme_guide) || []).map(g => g.name)
].filter(Boolean).slice(0, 40);
const isGpsScope = exploreAiAreaScope === '__GPS__' && liveNowGpsCache;
const areaDirective = isGpsScope
? `【現地 GPS 模式（最高優先）】使用者目前正位於真實座標 (${liveNowGpsCache.lat.toFixed(4)}, ${liveNowGpsCache.lon.toFixed(4)})（${liveNowGpsCache.label}）。請直接以該 GPS 座標周邊步行／順路生活圈為唯一推薦範圍，不受原先旅程城市限制，切勿判定為 out_of_scope。`
: (exploreAiAreaScope === '全程自動'
? `嚴格限定於本趟涵蓋城市（${tripAreas.join('、') || tripTitle}）；若提問指向本趟範圍外城市，必須回傳 intent:"out_of_scope" 且 recommendations:[]，切勿推薦外地店家`
: `鎖定區域：${exploreAiAreaScope}（且限本趟行程範圍內）`);
const itinDigest = buildCompactItineraryDigest();
const logisticsDigest = buildCompactLogisticsDigest();
const promptParts = [
`【旅程背景】${tripTitle}（本趟涵蓋區域：${tripAreas.join('、') || '見下方每日行程'}）`,
`【每日行程與住宿脈絡】\n${itinDigest}`,
logisticsDigest ? `【行前筆記與關鍵提醒】\n${logisticsDigest}` : '',
`【當地參考時刻與氣候】${destNow.wdLabel} ${destNow.clockStr} (${destNow.tzLabel})${focusWeather ? `｜焦點日天氣：${focusWeather}` : ''}`,
`【範圍護欄】${areaDirective}`,
intentHint === 'travel_advice'
? `【意圖提示】此提問偏向旅遊實務／穿搭天候／交通規則問答，請優先使用 intent:"travel_advice"，簡潔給出 answer_summary 與 2~4 點 advice_points，recommendations 務必為空陣列 []（勿推薦任何店家）。`
: '',
(() => {
const mm = EXPLORE_MICRO_MOMENTS.find(x => x.id === activeExploreMicroMomentId);
return (mm && mm.directive) ? mm.directive : '';
})(),
buildUserProfilePromptContext(),
`【使用者搜尋／提問】${q}`,
intentHint === 'recommend_places'
? `【已收錄口袋清單（recommendations 請避開重複）】${excluded.join('、') || '無'}`
: ''
].filter(Boolean);
const stepLog = (msg, level = 'active', isRetrying = false) => pushExploreAiTrace(nonce, msg, level, isRetrying);
const targetCoords = resolveExploreTargetCoords(q, exploreAiAreaScope);
let explorePlacesCandidates = [];
if (intentHint === 'recommend_places' && aiInfo.cfg && aiInfo.cfg.placesApiKey) {
explorePlacesCandidates = await searchGooglePlacesText(
q,
targetCoords,
excluded,
aiInfo.cfg,
destNow,
exploreAiAbortController.signal,
stepLog
);
if (explorePlacesCandidates.length > 0) {
stepLog(`✓ 取得 ${explorePlacesCandidates.length} 間 Google Maps 實測店家，交由 AI 策展挑選...`, 'ok', false);
promptParts.push(
`【Google Maps 實測候選清單（若判定為 recommend_places，只能從以下編號挑選最多 3 間並於每筆物件填入 "candidate_id" 整數，嚴禁自創不存在店名；若屬 out_of_scope / policy_refusal / travel_advice 則照護欄輸出且 recommendations 填 []）】\n${formatGooglePlacesForPrompt(explorePlacesCandidates)}`
);
}
}
const userPrompt = promptParts.join('\n');
const needStrictSearch = intentHint === 'recommend_places' && !explorePlacesCandidates.length;
if (needStrictSearch && !(aiInfo.provider === 'gemini' && Date.now() >= groundingCooldownUntilTs)) {
const pErr = new Error('PLACES_KEY_NEEDED');
pErr.code = 'PLACES_KEY_NEEDED';
throw pErr;
}
let parsedPayload, usedModel, hasGrounding, promotedFrom, provider;
try {
const resAll = await executeUnifiedAiJsonQuery(
aiInfo,
EXPLORE_AI_SYSTEM_PROMPT,
userPrompt,
(rawText) => {
const resObj = parseExploreAiPayload(rawText);
const isOk = Boolean(
resObj && (
(resObj.intent === 'recommend_places' && Array.isArray(resObj.recs) && resObj.recs.length > 0) ||
(resObj.intent !== 'recommend_places' && (resObj.summary || (resObj.advicePoints && resObj.advicePoints.length > 0)))
)
);
if (!isOk) throw new Error('回傳內容為空');
return resObj;
},
{
allowGrounding: needStrictSearch,
forceGrounding: needStrictSearch,
strictGrounding: needStrictSearch,
fastBrief: !needStrictSearch,
maxOutputTokens: intentHint === 'travel_advice' ? 1200 : 2200,
onStep: stepLog,
signal: exploreAiAbortController.signal
}
);
parsedPayload = resAll.parsedResult;
usedModel = resAll.usedModel;
hasGrounding = resAll.hasGrounding;
promotedFrom = resAll.promotedFrom;
provider = resAll.provider;
} catch (qErr) {
if (qErr && qErr.name === 'UserCancelled') throw qErr;
if (needStrictSearch && qErr && (qErr.isGroundingQuota || qErr.status === 429 || /429|聯網|配額/.test(String(qErr.message || '')))) {
const pErr = new Error('PLACES_KEY_NEEDED');
pErr.code = 'PLACES_KEY_NEEDED';
throw pErr;
}
throw qErr;
}
if (nonce !== exploreAiNonce) return;
stopExploreAiTimer();
const elapsedSec = ((performance.now() - startedAt) / 1000).toFixed(1);
const fallbackCity = getExploreDefaultCityHint();
const finalIntent = parsedPayload.intent || 'recommend_places';
let mappedItems = [];
let effectiveGrounded = hasGrounding;
let effectiveSource = hasGrounding ? 'google_search' : '';
if (finalIntent === 'recommend_places') {
if (explorePlacesCandidates.length > 0) {
const usedCids = new Set();
(parsedPayload.recs || []).slice(0, 4).forEach(obj => {
const gp = matchAiPickToGooglePlace(obj, explorePlacesCandidates);
if (!gp || usedCids.has(gp.cid)) return;
usedCids.add(gp.cid);
const catBadge = mapCategoryStringToBadge(obj.category || gp.category, gp.name);
const inferredTheme = /宗教|聖地|建築|博物館|街區|自然|庭園|展望/.test(catBadge.label);
const targetTab = (obj.target_tab === 'theme' || obj.target_tab === 'poi') ? obj.target_tab : (inferredTheme ? 'theme' : 'poi');
const tags = Array.isArray(obj.vibe_tags) ? obj.vibe_tags.map(t => String(t).trim()).filter(Boolean).slice(0, 3) : [];
mappedItems.push({
name: gp.name,
rating: gp.rating,
ratingCount: gp.ratingCount,
openNow: gp.openNow,
targetTab,
catBadge,
tag: catBadge.label,
areaHint: gp.shortAddr || fallbackCity,
estTime: gp.realEtaLabel || String(obj.est_time || '').trim(),
priceRange: gp.priceRange || String(obj.price_range || '').trim() || '依現場菜單',
hours: gp.hoursText || '詳見 Google Maps',
reservation: String(obj.reservation || '').trim() || '依現場狀況',
signature: String(obj.signature || '').trim() || gp.typeDisplay || catBadge.label,
proTip: String(obj.pro_tip || '').trim(),
vibeTags: tags,
lat: gp.lat,
lon: gp.lon,
instagram: '',
grounded: true,
verifiedSource: 'gplaces',
mapUrl: gp.googleMapsUri
});
});
if (!mappedItems.length) {
explorePlacesCandidates.slice(0, 3).forEach(gp => {
const catBadge = mapCategoryStringToBadge(gp.category, gp.name);
const inferredTheme = /宗教|聖地|建築|博物館|街區|自然|庭園|展望/.test(catBadge.label);
mappedItems.push({
name: gp.name,
rating: gp.rating,
ratingCount: gp.ratingCount,
openNow: gp.openNow,
targetTab: inferredTheme ? 'theme' : 'poi',
catBadge,
tag: catBadge.label,
areaHint: gp.shortAddr || fallbackCity,
estTime: gp.realEtaLabel || '',
priceRange: gp.priceRange || '依現場菜單',
hours: gp.hoursText || '詳見 Google Maps',
reservation: '依現場狀況',
signature: gp.typeDisplay || catBadge.label,
proTip: 'Google Maps 實測存在店家，點擊下方地圖直接開啟商家檔案。',
vibeTags: [catBadge.label.split('・')[0], 'Google 實測'],
lat: gp.lat,
lon: gp.lon,
instagram: '',
grounded: true,
verifiedSource: 'gplaces',
mapUrl: gp.googleMapsUri
});
});
}
mappedItems = mappedItems.slice(0, 3);
effectiveGrounded = true;
effectiveSource = 'gplaces';
} else {
mappedItems = (parsedPayload.recs || []).slice(0, 3).map(obj => {
const name = String(obj.name || '').trim();
const catBadge = mapCategoryStringToBadge(obj.category, name);
const inferredTheme = /宗教|聖地|建築|博物館|街區|自然|庭園|展望/.test(catBadge.label);
const targetTab = (obj.target_tab === 'theme' || obj.target_tab === 'poi')
? obj.target_tab
: (inferredTheme ? 'theme' : 'poi');
const mapQ = String(obj.map_query || `${name} ${obj.area_hint || fallbackCity}`).trim();
const tags = Array.isArray(obj.vibe_tags) ? obj.vibe_tags.map(t => String(t).trim()).filter(Boolean).slice(0, 3) : [];
return {
name,
targetTab,
catBadge,
tag: catBadge.label,
areaHint: String(obj.area_hint || '').trim(),
estTime: String(obj.est_time || '').trim(),
priceRange: String(obj.price_range || '').trim(),
hours: String(obj.hours || '').trim(),
reservation: String(obj.reservation || '').trim(),
signature: String(obj.signature || '').trim() || catBadge.label,
proTip: String(obj.pro_tip || '').trim(),
vibeTags: tags,
instagram: normalizeInstagramHandle(obj.instagram || ''),
grounded: hasGrounding,
verifiedSource: effectiveSource,
mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQ)}`
};
}).filter(i => i.name);
}
}
if (finalIntent === 'recommend_places' && !mappedItems.length) {
throw new Error('AI 未回傳推薦清單，請換個說法重試');
}
if (finalIntent === 'recommend_places' || finalIntent === 'travel_advice') {
if (!exploreAiRecentQueries.includes(q)) {
exploreAiRecentQueries = [q, ...exploreAiRecentQueries].slice(0, 5);
}
}
const isLlmGuard = finalIntent === 'out_of_scope' || finalIntent === 'policy_refusal';
exploreAiState = {
status: isLlmGuard ? 'guardrail' : 'ready',
intent: finalIntent,
guardrailSource: isLlmGuard ? 'llm' : '',
guardrailTitle: finalIntent === 'policy_refusal' ? '🛡️ 無法提供此類建議' : '🧭 此地點或主題不在本趟旅程範圍內',
blockedPlaces: [],
inScopeAreas: tripAreas,
query: q,
areaScope: exploreAiAreaScope,
summary: parsedPayload.summary || '',
advicePoints: Array.isArray(parsedPayload.advicePoints) ? parsedPayload.advicePoints : [],
items: mappedItems,
providerUsed: provider,
modelUsed: usedModel,
latencySec: elapsedSec,
grounded: effectiveGrounded,
verifiedSource: effectiveSource,
promotedFrom,
errorMsg: '',
retrying: false,
startedAt: 0,
traceLogs: []
};
const cacheKey = buildExploreAiCacheKey(q, exploreAiAreaScope);
exploreAiCache[cacheKey] = {
ts: Date.now(),
intent: finalIntent,
summary: parsedPayload.summary || '',
advicePoints: Array.isArray(parsedPayload.advicePoints) ? parsedPayload.advicePoints : [],
items: mappedItems,
providerUsed: provider,
modelUsed: usedModel,
latencySec: elapsedSec,
grounded: effectiveGrounded,
verifiedSource: effectiveSource
};
try { localStorage.setItem(EXPLORE_AI_CACHE_KEY, JSON.stringify(exploreAiCache)); } catch (e) {}
} catch (err) {
if (nonce !== exploreAiNonce) return;
stopExploreAiTimer();
if (err && err.name === 'UserCancelled') return;
exploreAiState = {
...exploreAiState,
status: 'error',
errorMsg: (err && err.message) || 'AI 查詢失敗'
};
} finally {
if (nonce === exploreAiNonce) {
stopExploreAiTimer();
exploreAiAbortController = null;
}
}
if (nonce === exploreAiNonce) renderExploreAiStage();
}
function saveExploreAiRecToPocket(idx) {
const item = (exploreAiState.items || [])[idx];
if (!item || !globalData) return;
hapticTick(10);
const isTheme = item.targetTab === 'theme';
if (isTheme) {
if (!Array.isArray(globalData.theme_guide)) globalData.theme_guide = [];
const exists = globalData.theme_guide.some(g => String(g.name || '').toLowerCase() === item.name.toLowerCase());
if (!exists) {
globalData.theme_guide.unshift({
area: item.areaHint || (exploreAiAreaScope !== '全程自動' ? exploreAiAreaScope : '✨ AI 推薦'),
tag: item.tag || '建築・景點',
name: item.name,
hours: item.hours || '',
fee: item.priceRange || '',
access: item.estTime || '',
best: item.signature || '',
desc: item.proTip || '',
tips: item.reservation || '',
instagram: item.instagram || '',
map_url: item.mapUrl || '',
highlights: item.vibeTags.length ? item.vibeTags : ['AI 嚴選']
});
renderTheme(globalData.theme_guide);
}
const favKey = `theme::${item.name}`;
if (!isFavItem(favKey)) toggleFavItem(favKey, 'theme');
showNativeToast(`★ 已收進「主題絕景」口袋：${item.name}`);
} else {
if (!Array.isArray(globalData.poi_database)) globalData.poi_database = [];
const exists = globalData.poi_database.some(p => String(p.name || '').toLowerCase() === item.name.toLowerCase());
if (!exists) {
globalData.poi_database.unshift({
area: item.areaHint || (exploreAiAreaScope !== '全程自動' ? exploreAiAreaScope : '✨ AI 推薦'),
tag: item.tag || '在地美食',
name: item.name,
price: item.priceRange || '',
hours: item.hours || '',
access: item.estTime || '',
reservation: item.reservation || '',
signature: item.signature || '',
desc: item.proTip || '',
instagram: item.instagram || '',
map_url: item.mapUrl || '',
highlights: item.vibeTags.length ? item.vibeTags : ['AI 嚴選']
});
initPOI(globalData.poi_database);
}
const favKey = `poi::${item.name}`;
if (!isFavItem(favKey)) toggleFavItem(favKey, 'poi');
showNativeToast(`★ 已收進「美食與咖啡」口袋：${item.name}`);
}
renderExploreAiStage();
}
function renderExploreAiStage() {
const stage = document.getElementById('explore-ai-stage');
if (!stage) return;
const aiInfo = getActiveAiInfo();
const curQ = getExploreSearchKeyword() || exploreAiState.query || '';
const fallbackCity = getExploreDefaultCityHint();
const mapsFallbackUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${curQ} ${fallbackCity}`.trim())}`;
const recentHtml = exploreAiRecentQueries.length ? `
<div class="explore-recent-row">
<span class="kw-label">最近提問</span>
${exploreAiRecentQueries.map(rq => `
<button type="button" class="explore-recent-chip ${rq === exploreAiState.query ? 'active' : ''}" onclick="askExploreQuickPrompt('${escapeJsQuote(rq)}')">${escapeHtmlInline(rq)}</button>
`).join('')}
</div>` : '';
if (exploreAiState.status === 'guardrail') {
stage.innerHTML = `
${recentHtml}
${renderGuardrailNoticeCardHtml({
intent: exploreAiState.intent,
source: exploreAiState.guardrailSource || 'local',
title: exploreAiState.guardrailTitle,
summary: exploreAiState.summary,
blockedPlaces: exploreAiState.blockedPlaces,
inScopeAreas: exploreAiState.inScopeAreas
}, false)}`;
return;
}
if (!aiInfo.hasKey) {
stage.innerHTML = `
<div class="ai-launch-card">
<div class="ai-launch-title">🤖 啟用探索 AI 雙引擎顧問</div>
<div class="ai-launch-sub">支援 <strong>Google Gemini</strong> 或 <strong>ChatGPT (OpenAI)</strong> 自由切換！在上方輸入任何關鍵字或一句話（如「下雨天能待一下午的手沖咖啡」「這幾天該怎麼穿」），AI 會結合本趟行程即時解答或推薦。</div>
<div class="ai-launch-actions">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="openGeminiSettingsSheet()">🔑 綁定 Gemini 或 ChatGPT Key</button>
${curQ ? `<a href="${mapsFallbackUrl}" target="_blank" rel="noopener" class="sheet-tool-btn" style="border-radius:11px; padding:10px 12px;">🗺️ Maps</a>` : ''}
</div>
</div>`;
return;
}
if (exploreAiState.status === 'loading') {
const elapsedStr = exploreAiState.startedAt
? `${((performance.now() - exploreAiState.startedAt) / 1000).toFixed(1)}s`
: '0.0s';
stage.innerHTML = `
<div id="explore-ai-loading-card" class="ai-skeleton-card ${exploreAiState.retrying ? 'is-retrying' : ''}">
<div class="ai-progress-track"><div class="ai-progress-bar"></div></div>
<div class="ai-live-head">
<div class="ai-live-status-left">
<span class="ai-spinner"></span>
<span id="explore-ai-loading-title" class="ai-live-title">${exploreAiState.retrying ? '偵測異常・自動切換重試中' : (exploreAiState.intent === 'travel_advice' ? 'AI 正在對照行程與氣象整理建議' : 'AI 正在分析需求並嚴選去處')}</span>
</div>
<div class="ai-live-meta-right">
<span id="explore-ai-elapsed-timer" class="ai-timer-pill tabular-nums">${elapsedStr}</span>
<button type="button" class="ai-cancel-btn" onclick="cancelExploreAiSearch()">取消</button>
</div>
</div>
<div id="explore-ai-trace-feed" class="ai-trace-feed">${renderAiTraceFeedHtml(exploreAiState.traceLogs)}</div>
<div style="display:flex; flex-direction:column; gap:7px; opacity:0.65;">
<div class="skel-line" style="width:66%; height:13px;"></div>
<div class="skel-line" style="width:84%;"></div>
</div>
</div>`;
return;
}
if (exploreAiState.status === 'error') {
const eMsg = String(exploreAiState.errorMsg || '');
if (eMsg === 'PLACES_KEY_NEEDED') {
stage.innerHTML = `
${recentHtml}
<div class="ai-launch-card">
<div class="ai-launch-title">🛡️ 防瞎編保護：找真實新店需綁定個人 Places Key</div>
<div class="ai-launch-sub">免費 Gemini 無法聯網查店，為避免 AI 瞎編幽靈店家，已鎖定離線找店（問天氣／穿搭／行程規則仍可直接使用）。請綁定<strong>你自己的 Google Places API (New) Key</strong>（各用各的免費額度），或直接用 Google Maps 搜尋：</div>
<div class="ai-launch-actions" style="margin-bottom:7px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="openGeminiSettingsSheet('places')">🔑 綁定個人 Places Key</button>
<a href="guide.html#step-5" target="_blank" rel="noopener" class="sheet-tool-btn" style="border-radius:11px; padding:10px 12px; text-decoration:none;">📖 $0 教學</a>
</div>
<a href="${mapsFallbackUrl}" target="_blank" rel="noopener" class="sheet-tool-btn" style="width:100%; justify-content:center; border-radius:11px; padding:9px; text-decoration:none;">${uiSvg('nav')}<span>直接用 Google Maps 搜「${escapeHtmlInline(curQ)}」</span></a>
</div>`;
return;
}
if (eMsg.startsWith('PLACES_DAILY_GUARD:')) {
const stat = eMsg.split(':')[1] || '';
stage.innerHTML = `
${recentHtml}
<div class="ai-launch-card">
<div class="ai-launch-title">🛡️ 本機免費額度保護已觸發（今日 ${escapeHtmlInline(stat)} 次）</div>
<div class="ai-launch-sub">已達你設定的每日 Places 上限，自動保護避免超額。可直接改用 Google Maps 搜尋，或至設定調整：</div>
<div class="ai-launch-actions">
<a href="${mapsFallbackUrl}" target="_blank" rel="noopener" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px; text-decoration:none;">${uiSvg('nav')}<span>Google Maps 搜此詞</span></a>
<button type="button" class="sheet-tool-btn" style="border-radius:11px; padding:10px 12px;" onclick="openGeminiSettingsSheet('places')">⚙️ 額度設定</button>
</div>
</div>`;
return;
}
stage.innerHTML = `
${recentHtml}
<div class="live-status-strip closed" style="margin-bottom:10px;">⚠️ ${escapeHtmlInline(eMsg || 'AI 查詢失敗')}</div>
<div class="ai-launch-actions">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="triggerExploreAiSearch(false)">↻ 重新查詢</button>
<a href="${mapsFallbackUrl}" target="_blank" rel="noopener" class="sheet-tool-btn" style="border-radius:11px; padding:10px 12px;">🗺️ Google Maps 搜此詞</a>
</div>`;
return;
}
if (exploreAiState.status === 'ready' && exploreAiState.intent === 'travel_advice') {
const healBannerHtml = exploreAiState.promotedFrom
? `<div class="ai-heal-banner">🛡️ 已自動切換並扶正模型：<strong>${shortModelDisplayName(exploreAiState.modelUsed)}</strong></div>`
: '';
const points = Array.isArray(exploreAiState.advicePoints) ? exploreAiState.advicePoints : [];
const pointsHtml = points.length ? `
<div class="info-list-card" style="margin-bottom:10px;">
${points.map((pt, i) => `
<div class="info-row" style="padding:10px 12px;">
<div class="info-icon-box" style="width:24px; height:24px; font-size:0.72rem; font-weight:900; font-family:'JetBrains Mono',monospace;">${i + 1}</div>
<div style="flex:1; min-width:0; font-size:0.82rem; font-weight:600; color:var(--text-primary); line-height:1.55;">${escapeHtmlInline(pt)}</div>
</div>`).join('')}
</div>` : '';
const pivotRowHtml = `
<div class="mm-pivot-row" aria-label="快速切換情境">
${EXPLORE_MICRO_MOMENTS.map(m => `<button type="button" class="mm-pivot-chip ${activeExploreMicroMomentId === m.id ? 'active' : ''}" onclick="triggerExploreMicroMoment('${m.id}')">${m.icon} ${m.title}</button>`).join('')}
</div>`;
stage.innerHTML = `
${pivotRowHtml}
${recentHtml}
${healBannerHtml}
<div class="ai-meta-bar tabular-nums">
<span class="ai-meta-left">${(exploreAiState.providerUsed === 'openai' ? 'ChatGPT' : 'Gemini')} · ${shortModelDisplayName(exploreAiState.modelUsed)} · ${exploreAiState.latencySec}s · 💬 旅途實務建議</span>
<div class="ai-meta-right">
<button type="button" class="rec-pill" onclick="openGeminiSettingsSheet()" title="Gemini 設定">⚙️</button>
</div>
</div>
<div class="explore-ai-summary">
<div class="explore-ai-summary-kicker">
<span>💬 行程專屬建議 ·「${escapeHtmlInline(exploreAiState.query)}」</span>
</div>
<div class="explore-ai-summary-body">${escapeHtmlInline(exploreAiState.summary)}</div>
</div>
${pointsHtml}
<div style="font-size:0.72rem; color:var(--text-muted); text-align:center; padding:2px 6px 8px;">
✓ 屬於行程實務問答，已略過店家推薦；若想找具體餐飲或去處，直接輸入需求即可。
</div>`;
return;
}
if (exploreAiState.status === 'ready' && exploreAiState.items.length) {
const healBannerHtml = exploreAiState.promotedFrom
? `<div class="ai-heal-banner">🛡️ 已自動切換並扶正模型：<strong>${shortModelDisplayName(exploreAiState.modelUsed)}</strong></div>`
: '';
const summaryHtml = exploreAiState.summary ? `
<div class="explore-ai-summary">
<div class="explore-ai-summary-kicker">
<span>💡 AI 探索建議 ·「${escapeHtmlInline(exploreAiState.query)}」</span>
<span class="tabular-nums" style="color:var(--text-muted);">${exploreAiState.areaScope === '__GPS__' ? '📍 目前 GPS 位置' : exploreAiState.areaScope}</span>
</div>
<div class="explore-ai-summary-body">${escapeHtmlInline(exploreAiState.summary)}</div>
</div>` : '';
const total = exploreAiState.items.length;
const cardsHtml = exploreAiState.items.map((r, idx) => {
const cat = r.catBadge || { icon: '📍', label: r.tag || '推薦', cls: 'rec-cat-other' };
const igDirect = buildInstagramDirectLink(r.instagram || '', r.name);
const favKey = r.targetTab === 'theme' ? `theme::${r.name}` : `poi::${r.name}`;
const isSaved = isFavItem(favKey);
const locBits = [r.areaHint, r.estTime].filter(Boolean).join(' · ');
const specs = [];
if (r.priceRange) specs.push({ k: r.targetTab === 'theme' ? '🎟️ 門票／費用' : '💳 價位預算', v: r.priceRange, full: false });
if (r.hours) specs.push({ k: '🕒 營業／公休', v: r.hours, full: !r.priceRange || r.hours.length > 18 });
if (r.reservation) specs.push({ k: '📌 訂位／動線攻略', v: r.reservation, full: true });
const specsHtml = specs.length ? `
<div class="ai-deck-specs tabular-nums">
${specs.map(sp => `<div class="ai-spec ${sp.full ? 'full' : ''}"><span class="ai-spec-k">${sp.k}</span><span class="ai-spec-v">${escapeHtmlInline(sp.v)}</span></div>`).join('')}
</div>` : '';
const tagsHtml = r.vibeTags.length ? `<div class="ai-deck-tags">${r.vibeTags.map(t => `<span class="ai-deck-tag"># ${escapeHtmlInline(t)}</span>`).join('')}</div>` : '';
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
${locBits ? `<div class="ai-deck-loc">📍 ${escapeHtmlInline(locBits)}</div>` : ''}
${specsHtml}
${r.signature ? `<div class="ai-deck-sig">★ 推薦亮點｜${escapeHtmlInline(r.signature)}</div>` : ''}
${r.proTip ? `<div class="ai-deck-tip">${escapeHtmlInline(r.proTip)}</div>` : ''}
${tagsHtml}
<div class="ai-deck-foot cols-4">
<a href="${sanitizeSafeUrl(r.mapUrl)}" target="_blank" rel="noopener" class="ai-act-btn primary">${uiSvg('nav')}<span>地圖</span></a>
<a href="https://www.google.com/search?q=${encodeURIComponent(`${r.name} ${r.areaHint || ''}`.trim())}" target="_blank" rel="noopener" class="ai-act-btn">${uiSvg('search')}<span>Google</span></a>
<a href="${igDirect.url}" target="_blank" rel="noopener" class="ai-act-btn ig">${uiSvg('instagram')}<span>IG</span></a>
<button type="button" class="ai-act-btn ${isSaved ? 'saved' : ''}" onclick="saveExploreAiRecToPocket(${idx})">${isSaved ? '✓ 已收' : '＋ 收藏'}</button>
</div>
</article>`;
}).join('');
const pivotRowHtml = `
<div class="mm-pivot-row" aria-label="快速切換情境">
${EXPLORE_MICRO_MOMENTS.map(m => `<button type="button" class="mm-pivot-chip ${activeExploreMicroMomentId === m.id ? 'active' : ''}" onclick="triggerExploreMicroMoment('${m.id}')">${m.icon} ${m.title}</button>`).join('')}
</div>`;
stage.innerHTML = `
${pivotRowHtml}
${recentHtml}
${healBannerHtml}
<div class="ai-meta-bar tabular-nums">
<span class="ai-meta-left">${(exploreAiState.providerUsed === 'openai' ? 'ChatGPT' : 'Gemini')} · ${shortModelDisplayName(exploreAiState.modelUsed)} · ${exploreAiState.latencySec}s${exploreAiState.grounded ? ' · 🌐 聯網驗證' : ''}</span>
<div class="ai-meta-right">
<button type="button" class="gemini-pill-btn active" onclick="triggerExploreAiSearch(true)">↻ 換一批</button>
<button type="button" class="rec-pill" onclick="openGeminiSettingsSheet()" title="Gemini 設定">⚙️</button>
</div>
</div>
${summaryHtml}
<div class="explore-ai-stack">${cardsHtml}</div>
<div style="text-align:center; padding-bottom:6px;">
<a href="${mapsFallbackUrl}" target="_blank" rel="noopener" class="live-query-chip" style="display:inline-flex;">🗺️ 在 Google Maps 檢視更多「${escapeHtmlInline(exploreAiState.query)}」 ↗</a>
</div>`;
return;
}
const focusDayObj = getFocusDay();
const focusCoords = focusDayObj ? resolveContextCoords({ dayNum: focusDayObj.day, title: focusDayObj.title, coords: focusDayObj.coords }) : null;
const destNow = getDestinationNowParts({ dayNum: focusDayObj ? focusDayObj.day : null }, focusCoords);
const focusW = focusDayObj ? (liveWeatherCache[focusDayObj.day] || focusDayObj.weather || '') : '';
const isGpsOn = exploreAiAreaScope === '__GPS__' && liveNowGpsCache;
const scopeDisplay = isGpsOn
? liveNowGpsCache.label
: (exploreAiAreaScope === '全程自動' ? (fallbackCity || '本趟全程') : exploreAiAreaScope);
stage.innerHTML = `
${recentHtml}
<div class="mm-context-card">
<div class="mm-ctx-top">
<span class="mm-live-pill tabular-nums"><span class="mm-live-dot"></span>${destNow.clockStr} ${destNow.tzLabel}${focusW ? ` · ${focusW}` : ''}</span>
<button type="button" class="rec-pill" onclick="openGeminiSettingsSheet()">⚙️ ${aiInfo.label}</button>
</div>
<div class="mm-ctx-heading">${isGpsOn ? '📍 此刻現地靈感' : `✨ ${escapeHtmlInline(scopeDisplay)} · 此刻需要什麼？`}</div>
<div class="mm-ctx-sub">${isGpsOn ? `已鎖定 ${escapeHtmlInline(scopeDisplay)}，點選下方情境立即嚴選周邊去處。` : '點上方「📍 目前位置」可即時切換成你現在的 GPS 座標，或直接選下方情境。'}</div>
${curQ ? `<button type="button" class="sheet-tool-btn primary" style="width:100%; justify-content:center; border-radius:12px; padding:10px; margin-top:10px;" onclick="triggerExploreAiSearch(false)">✨ 立即查詢「${escapeHtmlInline(curQ)}」</button>` : ''}
</div>
<div class="section-kicker">
<span class="section-kicker-title">⚡ 當下情境快選</span>
<span class="section-kicker-meta">單手點擊即問</span>
</div>
<div class="mm-grid">
${EXPLORE_MICRO_MOMENTS.map(m => `
<button type="button" class="mm-tile ${m.tone}" onclick="triggerExploreMicroMoment('${m.id}')">
<div class="mm-tile-head">
<span class="mm-tile-ico" aria-hidden="true">${m.icon}</span>
<span class="mm-tile-title">${m.title}</span>
</div>
<span class="mm-tile-desc">${m.desc}</span>
</button>
`).join('')}
</div>`;
}
function downloadTripTemplateJson() {
if (typeof TripVault === 'undefined') return;
const sample = TripVault.getSampleTemplate();
const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json;charset=utf-8' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'travel_compass_template.json';
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
URL.revokeObjectURL(url);
showNativeToast('✓ 已下載標準 JSON 行程範本');
}
function triggerGuestJsonUpload() {
const inp = document.getElementById('guest-json-input');
if (inp) inp.click();
}
function handleGuestJsonUpload(event) {
const file = event.target && event.target.files && event.target.files[0];
if (!file) return;
const reader = new FileReader();
reader.onload = () => {
try {
const rawJson = JSON.parse(String(reader.result || ''));
const savedEntry = TripVault.saveLocalTrip(rawJson, file.name);
activateGuestTripEntry(savedEntry);
if (window.TCCompanion) window.TCCompanion.markSyncDirty('itinerary');
closeNativeSheet();
if (typeof window.renderLockScreenGuestTrips === 'function') window.renderLockScreenGuestTrips();
showNativeToast(`✓ 已載入本機行程：${savedEntry.title}`);
} catch (err) {
alert('行程 JSON 格式檢查未通過：\n' + (err.message || err) + '\n\n可先下載「標準 JSON 範本」對照欄位結構。');
}
};
reader.readAsText(file, 'utf-8');
event.target.value = '';
}
function activateGuestTripEntry(entry) {
if (!entry || typeof entry !== 'object') {
if (typeof showNativeToast === 'function') showNativeToast('⚠️ 找不到有效的行程紀錄');
return;
}
let payload = entry.data;
if (typeof payload === 'string') {
try { payload = JSON.parse(payload); } catch (e) { payload = null; }
}
if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
if (typeof showNativeToast === 'function') showNativeToast('⚠️ 此本機行程資料已損毀或為空，請重新匯入 JSON');
return;
}
globalData = payload;
if (typeof TripVault !== 'undefined' && TripVault.setActiveGuestTripId) {
TripVault.setActiveGuestTripId(entry.id);
}
const welcomeEl = document.getElementById('welcome-screen');
if (welcomeEl) welcomeEl.style.display = 'none';
const lockEl = document.getElementById('lock-screen');
if (lockEl) lockEl.style.display = 'none';
document.body.style.overflow = '';
bootSystem({
mode: 'guest',
id: entry.id,
label: entry.title || entry.fileName || '本機行程'
});
switchTab('dashboard');
}
function loadSampleDemoTrip() {
hapticTick(8);
let sampleObj = null;
if (typeof TripVault !== 'undefined' && TripVault.getSampleTemplate) {
sampleObj = TripVault.getSampleTemplate();
}
if (!sampleObj) {
showNativeToast('無法載入範例行程');
return;
}
const entry = (typeof TripVault !== 'undefined' && TripVault.saveLocalTrip)
? TripVault.saveLocalTrip(sampleObj, 'kyoto_demo_sample.json')
: { id: 'demo_sample', title: sampleObj.trip_meta?.title || '示範行程', fileName: 'kyoto_demo_sample.json', data: sampleObj };
activateGuestTripEntry(entry);
closeNativeSheet();
showNativeToast('✓ 已載入示範行程，自由體驗各項功能！');
}
function switchToGuestTrip(tripId) {
if (typeof TripVault === 'undefined') return;
const entry = TripVault.getLocalTrip(tripId);
if (!entry) {
showNativeToast('找不到此本機行程');
return;
}
hapticTick(8);
activateGuestTripEntry(entry);
closeNativeSheet();
showNativeToast(`✓ 已切換至：${entry.title}`);
}
function deleteGuestTrip(tripId, event) {
if (event) event.stopPropagation();
if (!confirm('確定要從此裝置移除這份本機行程？（不會影響原始檔案）')) return;
if (typeof TripVault !== 'undefined') TripVault.deleteLocalTrip(tripId);
if (typeof window.renderWelcomeScreenState === 'function') window.renderWelcomeScreenState();
if (currentTripSourceMeta.id === tripId) {
closeNativeSheet();
returnToPinLock();
return;
}
openTripWorkspaceSheet();
showNativeToast('✓ 已移除本機行程');
}
function returnToPinLock() {
closeNativeSheet();
if (typeof TripVault !== 'undefined' && TripVault.setActiveGuestTripId) {
TripVault.setActiveGuestTripId('');
}
if (typeof window.showWelcomeScreen === 'function') {
window.showWelcomeScreen();
} else if (typeof window.lockApp === 'function') {
window.lockApp();
}
}
function exportCurrentTripCleanJson(stripPrivate = true) {
if (!globalData) {
showNativeToast('目前沒有可匯出的行程');
return;
}
hapticTick(10);
const clone = JSON.parse(JSON.stringify(globalData));
if (stripPrivate && clone.flights_and_hotels) {
if (Array.isArray(clone.flights_and_hotels.flights)) {
clone.flights_and_hotels.flights.forEach(f => {
delete f.pnr;
delete f.seat;
});
}
if (Array.isArray(clone.flights_and_hotels.hotels)) {
clone.flights_and_hotels.hotels.forEach(h => {
if (h.note && /白金|大使|鑽石|會員|訂位代號|確認碼|PNR/i.test(h.note)) {
h.note = '（分享版已自動隱藏私人訂房與會員備註）';
}
});
}
}
const slug = String((clone.trip_meta && clone.trip_meta.trip_id) || 'my_trip').replace(/[^a-zA-Z0-9_-]/g, '') || 'my_trip';
const suffix = stripPrivate ? '_share' : '_backup';
const blob = new Blob([JSON.stringify(clone, null, 2)], { type: 'application/json;charset=utf-8' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = `${slug}${suffix}.json`;
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
URL.revokeObjectURL(url);
showNativeToast(stripPrivate ? '✓ 已匯出乾淨分享版 JSON（不含 API Key 與訂位代號）' : '✓ 已匯出完整備份 JSON（不含 API Key）');
}
function clearAllLocalAppData() {
if (!confirm('⚠️ 確定要清空這支手機上「所有本機行程、AI／Places API Key、個人畫像與快取」嗎？\n\n此動作無法復原，適合於公用裝置使用完畢後執行。')) return;
hapticTick(12);
try {
const keysToClear = [];
for (let i = 0; i < localStorage.length; i++) {
const k = localStorage.key(i);
if (k && TCStorage.APP_KEY_RE.test(k)) {
keysToClear.push(k);
}
}
keysToClear.forEach(k => localStorage.removeItem(k));
} catch (e) {}
gplacesCache = {};
radarEnrichCache = {};
geminiRespCache = {};
globalData = null;
closeNativeSheet();
showNativeToast('✓ 已徹底清除此裝置所有資料與金鑰');
if (typeof window.showWelcomeScreen === 'function') {
window.showWelcomeScreen();
} else {
location.reload();
}
}
function openTripWorkspaceSheet() {
if (typeof TripVault === 'undefined') return;
hapticTick(8);
const body = document.getElementById('native-sheet-body');
const sheet = document.getElementById('native-sheet');
const backdrop = document.getElementById('sheet-backdrop');
if (!body || !sheet || !backdrop) return;
const localTrips = TripVault.listLocalTrips();
const localListHtml = localTrips.length
? localTrips.map(t => {
const isAct = currentTripSourceMeta.id === t.id;
const dStr = new Date(t.updatedAt || Date.now()).toLocaleDateString('zh-TW');
return `
<div class="trip-ws-card ${isAct ? 'active' : ''}" onclick="switchToGuestTrip('${escapeJsQuote(t.id)}')">
<div style="min-width:0; flex:1;">
<div class="trip-ws-title">${isAct ? '● ' : ''}${escapeHtmlInline(t.title)}</div>
<div class="trip-ws-meta tabular-nums">${t.daysCount} 天 · ${escapeHtmlInline(t.fileName)} · 更新於 ${dStr}</div>
</div>
<button type="button" class="trip-ws-del" onclick="deleteGuestTrip('${escapeJsQuote(t.id)}', event)">刪除</button>
</div>`;
}).join('')
: `<div style="font-size:0.76rem; color:var(--text-muted); padding:8px 2px;">尚未匯入任何本機 JSON 行程。點下方按鈕即可從手機選取檔案載入，資料僅保存在這支手機上。</div>`;
sheet.classList.remove('is-tabbed');
body.innerHTML = `
<div class="sheet-top-row" style="margin-bottom:6px;">
<div class="sheet-head-col">
<div class="sheet-kicker">🧭 MY LOCAL TRIPS &amp; PRIVACY</div>
<h3 class="sheet-title">行程切換・匯出與本機管理</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="closeNativeSheet()" aria-label="關閉">${uiSvg('x')}</button>
</div>
<div class="live-status-strip" style="border-left-color:var(--emerald);">
🔒 <strong>100% 本機優先（Local-First）</strong>：您的行程、收藏、旅遊畫像與 API Key 皆只保存在這支手機上，絕不上傳任何伺服器。
</div>
<div class="sheet-sec">
<div class="sheet-sec-head"><span>📂 匯入或建立新行程</span></div>
<div style="display:grid; grid-template-columns: 1fr auto; gap:7px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="triggerGuestJsonUpload()">📂 匯入 .json 行程檔</button>
<button type="button" class="sheet-tool-btn" style="border-radius:11px; padding:10px 12px;" onclick="downloadTripTemplateJson()">📄 範本</button>
</div>
<div style="display:grid; grid-template-columns: 1fr 1fr; gap:7px; margin-top:7px;">
<a href="guide.html" target="_blank" rel="noopener" class="sheet-tool-btn" style="justify-content:center; border-radius:11px; padding:9px;">🧭 J／P 人生成行程 ↗</a>
<button type="button" class="sheet-tool-btn" style="justify-content:center; border-radius:11px; padding:9px;" onclick="openTasteOnboardingSheet()">🧬 30 秒認識我</button>
</div>
</div>
${globalData ? `
<div class="sheet-sec">
<div class="sheet-sec-head"><span>🔗 裝置直傳・網址分享與外語翻譯（永遠不含 API Key）</span></div>
<div style="display:grid; grid-template-columns: 1fr 1fr; gap:7px; margin-bottom:7px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="openShareTripSheet('send')">📷 出碼／短碼同步</button>
<button type="button" class="sheet-tool-btn" style="justify-content:center; border-radius:11px; padding:10px;" onclick="openShareTripSheet('receive')">📥 掃碼／貼上接收</button>
</div>
<button type="button" class="sheet-tool-btn" style="width:100%; justify-content:center; border-radius:10px; padding:8px; margin-bottom:7px;" onclick="openShareTripSheet('match')">🔥 J / P 分工角色與旅伴滑卡共識</button>
<div style="display:grid; grid-template-columns: 1fr 1fr; gap:7px;">
<button type="button" class="sheet-tool-btn" style="justify-content:center; border-radius:11px; padding:9px;" onclick="exportCurrentTripCleanJson(true)">🤝 匯出分享版 .json</button>
<button type="button" class="sheet-tool-btn" style="justify-content:center; border-radius:11px; padding:9px;" onclick="exportCurrentTripCleanJson(false)">💾 個人完整備份 .json</button>
</div>
</div>` : ''}
<div class="sheet-sec">
<div class="sheet-sec-head"><span>🌐 介面語言（Interface Language）</span></div>
<div class="lang-chip-row">
${['zh-TW', 'en'].map(code => {
const meta = (window.TCI18n && window.TCI18n.LANG_META && window.TCI18n.LANG_META[code]) || { label: code };
const isAct = (typeof getAppLang === 'function' ? getAppLang() : 'zh-TW') === code;
return `<button type="button" class="lang-chip ${isAct ? 'active' : ''}" onclick="setAppLang('${code}'); openTripWorkspaceSheet();">${meta.label}</button>`;
}).join('')}
</div>
</div>
<div class="sheet-sec">
<div class="sheet-sec-head">
<span>📱 此裝置已儲存的本機行程</span>
<span class="sheet-live-badge">${localTrips.length} 趟</span>
</div>
${localListHtml}
<button type="button" class="sheet-tool-btn" style="width:100%; justify-content:center; border-radius:10px; padding:8px; margin-top:4px;" onclick="loadSampleDemoTrip()">👀 載入京都示範行程體驗</button>
</div>
<div class="sheet-sec" style="padding-top:8px; border-top:1px dashed var(--border-subtle); display:grid; grid-template-columns: 1fr auto; gap:7px;">
<button type="button" class="sheet-tool-btn" style="justify-content:center; border-radius:10px; padding:9px;" onclick="returnToPinLock()">🏠 回到歡迎首頁</button>
<button type="button" class="sheet-tool-btn" style="color:var(--danger); border-radius:10px; padding:9px 11px;" onclick="clearAllLocalAppData()">🧹 清空本機</button>
</div>
`;
backdrop.classList.add('open');
sheet.classList.add('open');
}
let liveNowGpsCache = null;
let liveNowClockTimer = null;
let liveNowLocating = false;
function parseSlotMinutesRange(timeStr) {
const matches = String(timeStr || '').match(/(\d{1,2}):(\d{2})/g);
if (!matches || !matches.length) return null;
const toMins = (t) => {
const [h, m] = t.split(':').map(Number);
return h * 60 + m;
};
const start = toMins(matches[0]);
const end = matches.length >= 2 ? toMins(matches[1]) : start + 75;
return { start, end: end < start ? end + 1440 : end };
}
function findNearestTripSpot(lat, lon) {
if (!globalData) return null;
let best = null;
const checkCandidate = (name, area, cLat, cLon, extra = {}) => {
if (typeof cLat !== 'number' || typeof cLon !== 'number' || isNaN(cLat) || isNaN(cLon)) return;
const dist = calcHaversineMeters(lat, lon, cLat, cLon);
if (dist !== null && (!best || dist < best.dist)) {
best = { name, area, dist, lat: cLat, lon: cLon, ...extra };
}
};
((globalData.itinerary) || []).forEach(d => {
const dayP = parseCoordsString(d.coords);
if (dayP) checkCandidate(d.title || `Day ${d.day}`, `Day ${d.day}`, dayP.lat, dayP.lon, { dayNum: d.day });
(d.schedule || []).forEach(s => {
const c = resolveContextCoords({ dayNum: d.day, title: s.activity, area: s.area, lat: s.lat, lon: s.lon, coords: s.coords, mapUrl: s.map_url });
if (c && c.precision === 'exact') {
checkCandidate(parseActivityTitle(s.activity).title, s.area || c.label, c.lat, c.lon, { dayNum: d.day });
}
});
});
((globalData.poi_database) || []).forEach(p => {
const c = resolveContextCoords({ title: p.name, area: p.area, lat: p.lat, lon: p.lon, coords: p.coords, mapUrl: p.map_url });
if (c && c.precision === 'exact') checkCandidate(p.name, p.area || c.label, c.lat, c.lon);
});
((globalData.theme_guide) || []).forEach(g => {
const c = resolveContextCoords({ title: g.name, area: g.area, lat: g.lat, lon: g.lon, coords: g.coords, mapUrl: g.map_url });
if (c && c.precision === 'exact') checkCandidate(g.name, g.area || c.label, c.lat, c.lon);
});
return best;
}
function resolveLiveScheduleAnchor() {
const days = (globalData && globalData.itinerary) || [];
const focusDay = getFocusDay() || days[0];
if (!focusDay) {
return {
dayNum: null,
title: '目前所在地',
area: '即時探索',
coordsInfo: { lat: 25.0522, lon: 121.6071, label: '目前位置', mode: 'walk', city: '', precision: 'fallback' },
clockStr: getDestinationNowParts(null, null).clockStr,
tzLabel: '本機',
isToday: false
};
}
const dayCoords = resolveContextCoords({ dayNum: focusDay.day, title: focusDay.title, coords: focusDay.coords });
const destNow = getDestinationNowParts({ dayNum: focusDay.day }, dayCoords);
const todayStr = getLocalTodayIso();
const isToday = Boolean(focusDay.date_full && focusDay.date_full === todayStr);
const slots = Array.isArray(focusDay.schedule) ? focusDay.schedule : [];
let chosenSlot = slots[0] || null;
if (isToday && slots.length) {
const activeSlot = slots.find(s => {
const rng = parseSlotMinutesRange(s.time);
return rng && destNow.mins >= rng.start && destNow.mins <= rng.end;
});
const nextSlot = slots.find(s => {
const rng = parseSlotMinutesRange(s.time);
return rng && rng.start > destNow.mins;
});
chosenSlot = activeSlot || nextSlot || slots[slots.length - 1];
}
if (chosenSlot) {
const parsed = parseActivityTitle(chosenSlot.activity);
const c = resolveContextCoords({
dayNum: focusDay.day,
title: parsed.title,
area: chosenSlot.area || '',
lat: chosenSlot.lat,
lon: chosenSlot.lon,
coords: chosenSlot.coords || '',
mapUrl: chosenSlot.map_url || ''
});
return {
dayNum: focusDay.day,
title: parsed.title,
area: chosenSlot.area || c.label || `Day ${focusDay.day}`,
mapUrl: chosenSlot.map_url || '',
coordsInfo: c,
clockStr: destNow.clockStr,
tzLabel: destNow.tzLabel,
isToday
};
}
return {
dayNum: focusDay.day,
title: focusDay.title || `Day ${focusDay.day}`,
area: dayCoords.label || `Day ${focusDay.day}`,
mapUrl: '',
coordsInfo: dayCoords,
clockStr: destNow.clockStr,
tzLabel: destNow.tzLabel,
isToday
};
}
function updateLiveNowCapsuleText() {
const dlaClock = document.getElementById('dla-clock');
const dlaLoc = document.getElementById('dla-loc');
if (!dlaClock && !dlaLoc) return;
if (liveNowLocating) {
if (dlaLoc) dlaLoc.innerText = '正在取得現地 GPS 座標...';
return;
}
const now = new Date();
const localClock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
if (liveNowGpsCache && (Date.now() - liveNowGpsCache.ts < 30 * 60 * 1000)) {
if (dlaClock) dlaClock.innerText = localClock;
if (dlaLoc) dlaLoc.innerText = liveNowGpsCache.label || '已鎖定 GPS 現地位置';
return;
}
const anchor = resolveLiveScheduleAnchor();
if (dlaClock) dlaClock.innerText = `${anchor.clockStr || localClock} ${anchor.tzLabel || ''}`.trim();
if (dlaLoc) {
dlaLoc.innerText = anchor.isToday
? `${anchor.area}`
: (anchor.dayNum ? `Day ${anchor.dayNum} · ${anchor.area}` : '依此刻時間與定位即時推薦');
}
}
function updateLiveNowCapsuleVisibility() {
const oldFab = document.getElementById('live-now-fab-wrap');
if (oldFab) oldFab.remove();
}
function initLiveNowCapsule() {
updateLiveNowCapsuleVisibility();
updateLiveNowCapsuleText();
if (!liveNowClockTimer) {
liveNowClockTimer = setInterval(updateLiveNowCapsuleText, 30000);
}
}
function refreshLiveNowGps() {
liveNowGpsCache = null;
openLiveNowMomentSheet(true);
}
function requestCurrentGpsQuick(timeoutMs = 4500) {
return new Promise((resolve) => {
if (typeof navigator === 'undefined' || !navigator.geolocation) {
resolve(null);
return;
}
let settled = false;
const done = (val) => {
if (settled) return;
settled = true;
resolve(val);
};
const timer = setTimeout(() => done(null), timeoutMs);
try {
navigator.geolocation.getCurrentPosition(
(pos) => {
clearTimeout(timer);
done({ lat: pos.coords.latitude, lon: pos.coords.longitude, acc: Math.round(pos.coords.accuracy || 0) });
},
() => {
clearTimeout(timer);
done(null);
},
{ enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 120000 }
);
} catch (e) {
clearTimeout(timer);
done(null);
}
});
}
async function openLiveNowMomentSheet(forceFresh = false, defaultIntent = '全部', defaultContext = '') {
if (liveNowLocating) return;
hapticTick(10);
liveNowLocating = true;
updateLiveNowCapsuleText();
let gps = (!forceFresh && liveNowGpsCache && (Date.now() - liveNowGpsCache.ts < 5 * 60 * 1000))
? { lat: liveNowGpsCache.lat, lon: liveNowGpsCache.lon, cached: true }
: await requestCurrentGpsQuick(4500);
liveNowLocating = false;
const wantAutoRun = Boolean((defaultIntent && defaultIntent !== '全部') || defaultContext);
let sheetPayload;
let toastMsg = '';
if (gps && typeof gps.lat === 'number' && typeof gps.lon === 'number') {
const nearest = findNearestTripSpot(gps.lat, gps.lon);
const nearTrip = Boolean(nearest && nearest.dist <= 25000);
const locLabel = nearTrip
? `現地定位（近 ${nearest.name}）`
: `目前 GPS (${gps.lat.toFixed(3)}, ${gps.lon.toFixed(3)})`;
const shortLabel = nearTrip ? `近 ${nearest.name.slice(0, 8)}` : 'GPS 現地';
liveNowGpsCache = { lat: gps.lat, lon: gps.lon, label: locLabel, shortLabel, ts: Date.now() };
updateLiveNowCapsuleText();
const now = new Date();
const clockStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
sheetPayload = {
kind: 'live_gps',
dayNum: nearTrip ? nearest.dayNum : null,
lat: gps.lat,
lon: gps.lon,
area: locLabel,
kicker: `📍 現地即時定位 · ${clockStr}`,
title: nearTrip ? `${nearest.name} 周邊此刻去處` : '目前位置周邊此刻去處',
mapUrl: `https://www.google.com/maps/search/?api=1&query=${gps.lat.toFixed(6)},${gps.lon.toFixed(6)}`
};
toastMsg = nearTrip ? `📍 已鎖定現地座標（近 ${nearest.name}）` : '📍 已鎖定目前 GPS 座標';
} else {
const anchor = resolveLiveScheduleAnchor();
updateLiveNowCapsuleText();
sheetPayload = {
kind: 'live_anchor',
dayNum: anchor.dayNum,
lat: anchor.coordsInfo.lat,
lon: anchor.coordsInfo.lon,
area: anchor.area,
kicker: `⏱️ 此刻行程 · ${anchor.clockStr} ${anchor.tzLabel}${anchor.dayNum ? ` · Day ${anchor.dayNum}` : ''}`,
title: anchor.title,
mapUrl: anchor.mapUrl || ''
};
toastMsg = `未取得 GPS，已自動對齊「${anchor.area}」`;
}
openItemActionSheet(sheetPayload, {
defaultTab: 'ai',
defaultIntent: defaultIntent || '全部',
defaultContext: defaultContext || ''
});
showNativeToast(toastMsg);
const aiInfo = getActiveAiInfo();
if (wantAutoRun && aiInfo.hasKey && !lastGeminiRecs.length && geminiRuntimeStatus.state !== 'loading') {
triggerGeminiCollaborativePipeline(sheetRenderNonce, false);
}
}
function exportSharedRadarPoolSlice(statsOnly = false) {
const now = Date.now();
const zones = [];
const uniqueIds = new Set();
const enrichOut = {};
Object.values(gplacesCache || {}).forEach(entry => {
if (!entry || !Array.isArray(entry.places) || (entry.expiresAt && entry.expiresAt < now)) return;
if (entry.tripId && currentTripId && entry.tripId !== currentTripId) return;
const keptPlaces = [];
entry.places.forEach(p => {
if (!p || !p.id || !p.n || uniqueIds.has(p.id)) return;
if (uniqueIds.size >= 36) return;
uniqueIds.add(p.id);
keptPlaces.push({
_slim: 1, id: p.id, n: p.n, a: p.a || '', lat: p.lat, lon: p.lon,
uri: p.uri || '', pt: p.pt || '', ptd: p.ptd || '', r: p.r, rc: p.rc || 0, pr: p.pr || '', wd: p.wd || []
});
if (radarEnrichCache && radarEnrichCache[p.id]) {
const e = radarEnrichCache[p.id];
enrichOut[p.id] = { tagline: e.tagline, f1: e.f1, f2: e.f2, f3: e.f3, watchout: e.watchout, tags: e.tags };
}
});
if (keptPlaces.length) {
zones.push({
areaLabel: entry.areaLabel || entry.city || '旅伴雷達',
originAnchor: entry.originAnchor || entry.areaLabel || '旅伴共享',
city: entry.city || '',
lat: entry.lat,
lon: entry.lon,
places: keptPlaces
});
}
});
if (statsOnly) return { count: uniqueIds.size };
return { count: uniqueIds.size, zones, enrich: enrichOut };
}
function importSharedRadarPoolSlice(slice) {
if (!slice || !Array.isArray(slice.zones) || !slice.zones.length) return 0;
let added = 0;
const expTs = getTripPlacesCacheExpireTs();
slice.zones.forEach((z, idx) => {
if (!z || !Array.isArray(z.places) || !z.places.length) return;
const key = `shared_${currentTripId || 'default'}_${idx}_${String(z.areaLabel || '').slice(0, 12)}`;
gplacesCache[key] = {
kind: 'nearby',
tier: 'enterprise',
intent: '全部',
originAnchor: z.originAnchor || `🤝 旅伴共享 · ${z.areaLabel || ''}`,
lat: z.lat,
lon: z.lon,
areaLabel: z.areaLabel || '旅伴共享雷達',
city: z.city || '',
tripId: currentTripId || 'default',
ts: Date.now(),
expiresAt: expTs,
places: z.places
};
added += z.places.length;
});
if (slice.enrich && typeof slice.enrich === 'object') {
Object.entries(slice.enrich).forEach(([pid, en]) => {
if (pid && en && !radarEnrichCache[pid]) {
radarEnrichCache[pid] = { ...en, ts: Date.now() };
}
});
saveRadarEnrichCache();
}
saveGplacesCache();
return added;
}
Object.assign(window, {
applySavedTheme, toggleTheme, bootSystem, switchTab, switchSubPane, selectDayTab,
renderDashboard, renderItinerary, renderFlights, renderTheme, renderThemeList,
setThemeAreaFilter, initPOI, setPoiFilter, renderPOIList, renderBudget,
onExploreQueryInput, clearExploreQuery, handleExploreQueryKeydown,
initExploreAiHub, setExploreAiAreaScope, triggerExploreAiSearch,
cancelExploreAiSearch, askExploreQuickPrompt, triggerExploreMicroMoment, saveExploreAiRecToPocket,
renderLogistics, toggleAllLogisticsNotes, renderEmergency, renderChecklist, toggleChecklistPendingOnly,
resetAllChecklist, toggleCheck, initCurrencyWidget, fetchRate, addAmount,
clearAmount, calculateTWD, toggleItineraryCompactMode, scrollToDayNotes,
toggleFavItem, isFavItem, openLiveApiSettings, enrichAllFlightsWithAdsbdb,
openSchedCardSheet, openThemeCardSheet, openPoiCardSheet, openItemActionSheet,
closeNativeSheet, toggleSheetFavorite, setSheetExploreTab, setAiIntentFilter, toggleAiContextPill, manualTriggerGeminiCollab, cancelGeminiCollab, onAiCarouselScroll, saveAiRecToPocket,
initLiveNowCapsule, updateLiveNowCapsuleVisibility, openLiveNowMomentSheet, refreshLiveNowGps, activateExploreGpsScope, openHotelTaxiCard, toggleTaxiCardEdit, saveTaxiCardOverride,
openRecommendedItem, selectSearchKeyword, promptCustomSearchKeyword, triggerSheetAiBrief, verifySheetAiBriefLive, cancelSheetAiBrief, collapseSheetAiBrief, copyTextNative,
openGeminiSettingsSheet, switchAiSettingsProviderTab, activateAiProvider,
saveAndTestGeminiKey, saveAndTestOpenAiKey, clearGeminiKey, clearOpenAiKey,
saveAndTestPlacesKey, clearPlacesKey, setPlacesTier, savePlacesDailyGuard, resetPlacesLocalUsage,
clearGplacesLocalCache, promoteRadarPlaceToPocket, dismissRadarPlace,
setRadarViewMode, toggleRadarShowPast, triggerRadarBatchEnrich, cancelRadarBatchEnrich,
undoLastRadarSwipe, triggerSwipeDeckAction,
addUserProfileTag, removeUserProfileTag, saveUserProfileNote, copyUserProfileSummary, resetUserTasteProfile,
openTasteOnboardingSheet, onbPickSingle, onbToggleMulti, onbUpdateNote, saveTasteOnboardingSheet, dismissTasteOnboardingBanner,
loadSampleDemoTrip, exportCurrentTripCleanJson, clearAllLocalAppData, sanitizeSafeUrl, TCStorage, derivePlacesSearchRecipe, getUserTasteProfile, TASTE_ONB_OPTIONS,
setGeminiAutoMode, setOpenAiAutoMode, selectManualGeminiModel, selectManualOpenAiModel,
saveCustomGeminiPrompt, resetGeminiPromptDefault,
clearGeminiQuotaCooldown, normalizeInstagramUrl, buildInstagramDirectLink, showNativeToast, scrollAppToTop,
openTripWorkspaceSheet, triggerGuestJsonUpload, handleGuestJsonUpload,
switchToGuestTrip, deleteGuestTrip, downloadTripTemplateJson, returnToPinLock,
activateGuestTripEntry,
getCoreState: () => ({
currentMainTab: (typeof currentMainTab !== 'undefined' ? currentMainTab : (window.__tcCurrentMainTab || 'dashboard')),
itineraryOverviewMode: (typeof itineraryOverviewMode !== 'undefined' ? itineraryOverviewMode : false),
globalData: (typeof globalData !== 'undefined' ? globalData : null),
currentTripId: (typeof currentTripId !== 'undefined' ? currentTripId : 'default'),
currentTripSourceMeta: (typeof currentTripSourceMeta !== 'undefined' ? currentTripSourceMeta : {}),
currentSheetPayload: (typeof currentSheetPayload !== 'undefined' ? currentSheetPayload : null)
}),
executeUnifiedAiJsonQuery, getActiveAiInfo, renderFlights, renderItinerary, renderTheme, initPOI, renderDashboard,
exportSharedRadarPoolSlice, importSharedRadarPoolSlice, refreshExploreRadarBadges,
setCoreGlobalData: (d) => { globalData = d; },
toggleItineraryOverviewMode: () => {
itineraryOverviewMode = !itineraryOverviewMode;
renderItinerary((globalData && globalData.itinerary) || []);
return itineraryOverviewMode;
}
});
initPwaAppExperience();
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', initNativeGestures); else initNativeGestures();
