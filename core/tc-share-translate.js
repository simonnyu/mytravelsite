(function (global) {
'use strict';
const SHARE_URL_SAFE_MAX_CHARS = 7500;
const TRANSLATE_BATCH_SIZE = 38;
const SHARE_LANG_OPTS = [
{ id: 'same', label: '🌐 維持原語言', uiLang: '', aiLabel: '' },
{ id: 'en', label: '🇺🇸 翻成 English', uiLang: 'en', aiLabel: 'natural, concise English' },
{ id: 'zh-TW', label: '🇹🇼 翻成繁體中文', uiLang: 'zh-TW', aiLabel: '自然簡潔的台灣繁體中文（zh-TW）' }
];
let syncSheetTab = 'send';
let shareDraft = {
packType: 'auto',
privacy: 'companion',
includeRadarPool: true,
targetLang: 'same',
busy: false,
progressMsg: '',
shortCode: '',
generatedUrl: '',
totalFrames: 0,
curFrame: 1,
qrPaused: false,
urlLength: 0,
tooLongUrl: false,
translatedTrip: null,
errorMsg: ''
};
let scannerUiState = {
active: false,
engine: '',
progressCur: 0,
progressTotal: 0,
errorMsg: ''
};
let incomingSharePayload = null;
function stopAllQrMedia() {
if (global.TCQr) {
global.TCQr.stopQrPlayer();
global.TCQr.stopCameraScanner();
}
scannerUiState.active = false;
}
function cloneAndCleanTrip(rawTrip, stripPrivate) {
const clone = JSON.parse(JSON.stringify(rawTrip || {}));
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
return pruneEmptyFields(clone);
}
function pruneEmptyFields(val) {
if (Array.isArray(val)) {
return val.map(pruneEmptyFields).filter(v => v !== undefined && v !== null && v !== '');
}
if (val && typeof val === 'object') {
const out = {};
Object.keys(val).forEach(k => {
const v = pruneEmptyFields(val[k]);
if (v === undefined || v === null || v === '') return;
if (Array.isArray(v) && v.length === 0 && !['itinerary', 'schedule'].includes(k)) return;
out[k] = v;
});
return out;
}
return val;
}
function collectTranslatableRefs(tripObj) {
const refs = [];
const add = (obj, key) => {
if (!obj || typeof obj !== 'object') return;
const v = obj[key];
if (typeof v === 'string' && v.trim().length >= 2) refs.push({ obj, key, text: v });
};
if (tripObj.trip_meta) {
add(tripObj.trip_meta, 'title');
add(tripObj.trip_meta, 'subtitle');
}
if (tripObj.flights_and_hotels) {
add(tripObj.flights_and_hotels, 'flight_note');
(tripObj.flights_and_hotels.flights || []).forEach(f => { add(f, 'route'); add(f, 'note'); });
(tripObj.flights_and_hotels.hotels || []).forEach(h => { add(h, 'name'); add(h, 'date_str'); add(h, 'note'); });
}
(tripObj.itinerary || []).forEach(d => {
add(d, 'title'); add(d, 'subtitle'); add(d, 'critical_alert'); add(d, 'plan_b'); add(d, 'story_block'); add(d, 'photo_notes');
if (d.hotel) add(d.hotel, 'name');
(d.schedule || []).forEach(s => {
add(s, 'activity'); add(s, 'desc'); add(s, 'tips'); add(s, 'photo_tip'); add(s, 'transport'); add(s, 'from'); add(s, 'to'); add(s, 'area');
});
});
(tripObj.theme_guide || []).forEach(g => {
add(g, 'area'); add(g, 'tag'); add(g, 'name'); add(g, 'fee'); add(g, 'best'); add(g, 'desc'); add(g, 'tips'); add(g, 'photo_tip'); add(g, 'access');
});
(tripObj.poi_database || []).forEach(p => {
add(p, 'area'); add(p, 'tag'); add(p, 'name'); add(p, 'closed'); add(p, 'signature'); add(p, 'desc'); add(p, 'tips'); add(p, 'reservation'); add(p, 'access');
});
if (tripObj.budget) {
add(tripObj.budget, 'note');
(tripObj.budget.regions || []).forEach(r => {
add(r, 'name');
(r.items || []).forEach(it => add(it, 'label'));
});
}
if (tripObj.logistics) {
(tripObj.logistics.items || []).forEach(it => { add(it, 'title'); add(it, 'desc'); });
(tripObj.logistics.alerts || []).forEach(it => { add(it, 'title'); add(it, 'desc'); });
}
if (Array.isArray(tripObj.checklist_items)) {
tripObj.checklist_items.forEach((_, idx) => add(tripObj.checklist_items, idx));
}
if (tripObj.emergency && Array.isArray(tripObj.emergency.guides)) {
tripObj.emergency.guides.forEach(g => {
add(g, 'title');
if (Array.isArray(g.bullets)) g.bullets.forEach((_, idx) => add(g.bullets, idx));
});
}
return refs;
}
function parseTranslatedMapJson(rawText) {
const cleaned = String(rawText || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
const s = cleaned.indexOf('{');
const e = cleaned.lastIndexOf('}');
if (s === -1 || e <= s) throw new Error('翻譯回應非合法 JSON');
const parsed = JSON.parse(cleaned.slice(s, e + 1));
if (!parsed || typeof parsed !== 'object') throw new Error('翻譯回應格式錯誤');
return parsed.translations && typeof parsed.translations === 'object' ? parsed.translations : parsed;
}
async function translateTripObjectWithAi(tripObj, targetLangId, onProgress) {
const opt = SHARE_LANG_OPTS.find(o => o.id === targetLangId);
if (!opt || !opt.aiLabel) return tripObj;
const aiInfo = typeof global.getActiveAiInfo === 'function' ? global.getActiveAiInfo() : null;
if (!aiInfo || !aiInfo.hasKey || typeof global.executeUnifiedAiJsonQuery !== 'function') {
throw new Error('NO_AI_KEY');
}
const cloned = JSON.parse(JSON.stringify(tripObj));
const refs = collectTranslatableRefs(cloned);
if (!refs.length) return cloned;
const totalBatches = Math.ceil(refs.length / TRANSLATE_BATCH_SIZE);
const sysPrompt = `You are a professional bilingual travel translator.
Translate all string values in the input JSON dictionary into ${opt.aiLabel}.
【STRICT TRAVEL TRANSLATION RULES】
1. Keep every numeric key ("0", "1", ...) identical and return ONLY a valid JSON object: { "translations": { "0": "...", "1": "..." } }. No markdown fences or extra text.
2. BILINGUAL PLACE NAMES: For landmarks, shrines, neighborhoods, or local restaurants/cafes, keep the original local name in parentheses when helpful (e.g., "Inuyama Castle (犬山城)").
3. NEVER alter times, numbers, prices, currencies (¥/$/€/฿), airport codes (TPE/KIX/HND), or flight numbers.
4. Keep travel tips concise, natural, and idiomatic in ${opt.aiLabel}.`;
for (let b = 0; b < totalBatches; b++) {
const start = b * TRANSLATE_BATCH_SIZE;
const slice = refs.slice(start, start + TRANSLATE_BATCH_SIZE);
if (onProgress) onProgress(`✨ AI 正在翻譯行程（第 ${b + 1} / ${totalBatches} 批）...`);
const inputDict = {};
slice.forEach((r, idx) => { inputDict[String(idx)] = r.text; });
const { parsedResult } = await global.executeUnifiedAiJsonQuery(
aiInfo,
sysPrompt,
JSON.stringify(inputDict),
parseTranslatedMapJson,
{ allowGrounding: false, fastBrief: true, skipAutoLang: true, maxOutputTokens: 3600 }
);
slice.forEach((r, idx) => {
const tr = parsedResult && parsedResult[String(idx)];
if (typeof tr === 'string' && tr.trim()) r.obj[r.key] = tr.trim();
});
}
if (cloned.trip_meta) cloned.trip_meta.lang = targetLangId;
return cloned;
}
function buildBaseAppUrl(langParam) {
const u = new URL(window.location.href);
u.hash = '';
u.searchParams.delete('welcome');
if (langParam && langParam !== 'same') u.searchParams.set('lang', langParam);
else u.searchParams.delete('lang');
return u.toString();
}
function getEffectivePackType() {
if (shareDraft.packType === 'trip' || shareDraft.packType === 'wishlist') return shareDraft.packType;
const prof = global.TCCompanion ? global.TCCompanion.getCompanionProfile() : { role: 'planner' };
return prof.role === 'voter' ? 'wishlist' : 'trip';
}
function renderSyncSheetShell() {
const body = document.getElementById('native-sheet-body');
if (!body) return;
const esc = global.escapeHtmlInline;
const prof = global.TCCompanion ? global.TCCompanion.getCompanionProfile() : { role: 'planner', nickname: '我' };
const lists = global.TCCompanion ? global.TCCompanion.getConsensusDashboardLists() : { consensus: [], wants: [], companions: [] };
const matchBadge = lists.consensus.length ? ` (${lists.consensus.length})` : '';
let paneHtml = '';
if (syncSheetTab === 'send') paneHtml = buildSendSyncPaneHtml(prof);
else if (syncSheetTab === 'receive') paneHtml = buildReceiveSyncPaneHtml();
else paneHtml = buildMatchRolePaneHtml(prof, lists);
body.innerHTML = `
<div class="sheet-top-row" style="margin-bottom:8px;">
<div class="sheet-head-col">
<div class="sheet-kicker">📲 PWA ZERO-SHELL SYNC · 裝置對裝置智慧同步</div>
<h3 class="sheet-title">掃碼同步・滑卡配對與翻譯</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="closeNativeSheet()" aria-label="關閉">${typeof uiSvg === 'function' ? uiSvg('x') : '✕'}</button>
</div>
<div class="sheet-seg-bar" style="margin-bottom:11px;">
<button type="button" class="sheet-seg-btn ${syncSheetTab === 'send' ? 'active' : ''}" onclick="switchSyncSheetTab('send')">📷 出碼／短碼</button>
<button type="button" class="sheet-seg-btn ${syncSheetTab === 'receive' ? 'active' : ''}" onclick="switchSyncSheetTab('receive')">📥 掃碼／貼上</button>
<button type="button" class="sheet-seg-btn ${syncSheetTab === 'match' ? 'active' : ''}" onclick="switchSyncSheetTab('match')">🔥 共識${matchBadge}</button>
</div>
<div id="sync-pane-inner">${paneHtml}</div>
`;
if (syncSheetTab === 'send' && shareDraft.shortCode && global.TCQr) {
setTimeout(() => {
const cv = document.getElementById('sync-qr-canvas');
if (!cv || !shareDraft.shortCode) return;
const info = global.TCQr.startQrPlayer('sync-qr-canvas', shareDraft.shortCode, {
pxSize: 232,
intervalMs: 420,
onFrame: (cur, total, paused) => {
shareDraft.curFrame = cur;
shareDraft.totalFrames = total;
shareDraft.qrPaused = paused;
const labelEl = document.getElementById('sync-qr-frame-label');
if (labelEl) {
labelEl.innerText = total > 1
? `動態多幀 QR · 第 ${cur} / ${total} 幀${paused ? '（已暫停）' : '（請旅伴用 App 內相機對準掃描）'}`
: '✓ 單張靜態 QR（對準 1 秒掃完）';
}
const pauseBtn = document.getElementById('sync-qr-pause-btn');
if (pauseBtn) pauseBtn.innerText = paused ? '▶ 繼續' : '⏸ 暫停';
}
});
shareDraft.totalFrames = info.totalFrames;
}, 20);
}
}
function buildSendSyncPaneHtml(prof) {
const esc = global.escapeHtmlInline;
const st = typeof global.getCoreState === 'function' ? global.getCoreState() : {};
const curTrip = st.globalData;
const aiInfo = typeof global.getActiveAiInfo === 'function' ? global.getActiveAiInfo() : { hasKey: false };
const d = shareDraft;
const packType = getEffectivePackType();
const isWishlist = packType === 'wishlist';
const radarStats = typeof global.exportSharedRadarPoolSlice === 'function' ? global.exportSharedRadarPoolSlice(true) : { count: 0 };
const qrResultHtml = d.busy
? `<div class="radar-enrich-bar is-loading" style="margin-top:10px;">
<div class="ai-live-status-left">
<span class="ai-spinner" style="width:14px; height:14px; border-width:2px;"></span>
<span>${esc(d.progressMsg || '正在壓縮封裝...')}</span>
</div>
</div>`
: (d.errorMsg
? `<div class="live-status-strip closed" style="margin-top:10px;">⚠️ ${esc(d.errorMsg)}</div>`
: (d.shortCode
? `<div class="qr-stage-card">
<div class="qr-stage-head">
<span id="sync-qr-frame-label" class="tabular-nums">${d.totalFrames > 1 ? `動態多幀 QR · 共 ${d.totalFrames} 幀` : '✓ 單張靜態 QR（1 秒掃完）'}</span>
</div>
<div class="qr-canvas-frame">
<canvas id="sync-qr-canvas"></canvas>
</div>
${d.totalFrames > 1 ? `
<div class="qr-player-ctrl">
<button type="button" class="rec-pill" onclick="stepSyncQrFrame(-1)">◀ 上一幀</button>
<button type="button" id="sync-qr-pause-btn" class="rec-pill active" onclick="toggleSyncQrPause()">⏸ 暫停</button>
<button type="button" class="rec-pill" onclick="stepSyncQrFrame(1)">下一幀 ▶</button>
</div>` : ''}
<div class="qr-stage-hint">
💡 <strong>全程免開瀏覽器殼</strong>：面對面請旅伴打開他的主畫面 App ➔「📥 掃碼／貼上」直接掃描；若遠距討論，點下方複製「純文字同步短碼」丟進 LINE，對方貼回 App 即可合併！
</div>
<div style="display:grid; grid-template-columns: 1fr 1fr; gap:7px; margin-top:9px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="copySyncShortCode()">📋 複製純文字短碼</button>
<button type="button" class="sheet-tool-btn" style="justify-content:center; border-radius:11px; padding:10px;" onclick="copyGeneratedShareUrl()">🔗 複製直開網址</button>
</div>
${!isWishlist ? `
<button type="button" class="sheet-tool-btn" style="width:100%; justify-content:center; border-radius:10px; padding:8px; margin-top:7px;" onclick="nativeShareCurrentTripFile()">📲 備用：AirDrop／LINE 傳 .json 檔（${d.shortCode.length.toLocaleString()} 字元）</button>` : ''}
</div>`
: ''));
return `
<div class="sheet-sec">
<div class="sheet-sec-head">
<span>1. 選擇要送出的同步包（依 J / P 分工）</span>
<span class="sheet-live-badge">${prof.role === 'voter' ? '🎲 P 人模式' : '🧭 J 人模式'}</span>
</div>
<div class="onb-grid-2">
<button type="button" class="onb-chip ${!isWishlist ? 'active' : ''}" onclick="setShareDraftField('packType','trip')">
<span>🧭 主行程完整包 (J)</span>
<span class="onb-chip-sub">時間軸＋票宿＋投票${radarStats.count ? '＋雷達池' : ''}</span>
</button>
<button type="button" class="onb-chip ${isWishlist ? 'active' : ''}" onclick="setShareDraftField('packType','wishlist')">
<span>💘 心願投票輕量包 (P)</span>
<span class="onb-chip-sub">單張 QR 秒掃・不動主時間軸</span>
</button>
</div>
</div>
${!isWishlist ? `
<div class="sheet-sec">
<div class="sheet-sec-head"><span>2. 隱私清洗與雷達共享</span></div>
<div class="onb-grid-2" style="margin-bottom:7px;">
<button type="button" class="onb-chip ${d.privacy === 'companion' ? 'active' : ''}" onclick="setShareDraftField('privacy','companion')">
<span>🤝 分享給旅伴</span>
<span class="onb-chip-sub">洗掉 PNR／座位與私密備註</span>
</button>
<button type="button" class="onb-chip ${d.privacy === 'self' ? 'active' : ''}" onclick="setShareDraftField('privacy','self')">
<span>📱 同步到自己裝置</span>
<span class="onb-chip-sub">保留機酒明細（不含 Key）</span>
</button>
</div>
${radarStats.count > 0 ? `
<label class="sync-check-toggle">
<input type="checkbox" ${d.includeRadarPool ? 'checked' : ''} onchange="setShareDraftField('includeRadarPool', this.checked)">
<span>📡 一併打包我掃好的 <strong>${radarStats.count} 間 Google 實店雷達池</strong>（讓沒綁 Places Key 的旅伴也能一起滑卡配對！）</span>
</label>` : ''}
</div>
<div class="sheet-sec">
<div class="sheet-sec-head"><span>3. 外國旅伴一鍵自動翻譯（選填）</span></div>
<div class="lang-chip-row" style="grid-template-columns: repeat(3, minmax(0, 1fr));">
${SHARE_LANG_OPTS.map(o => `<button type="button" class="lang-chip ${d.targetLang === o.id ? 'active' : ''}" onclick="setShareDraftField('targetLang','${o.id}')">${o.label}</button>`).join('')}
</div>
${d.targetLang !== 'same' ? `
<div class="share-lang-hint">${aiInfo.hasKey
? `✨ 透過你綁定的 <strong>${esc(aiInfo.label)}</strong> 翻譯行程（雙語地名、鎖死座標與司機字卡）。`
: `ℹ️ 未綁 AI Key：仍會切換對方介面語言並保護 <code>translate="no"</code> 代碼欄位。`}</div>` : ''}
</div>` : `
<div class="live-status-strip" style="border-left-color:var(--violet); margin-bottom:10px;">
💘 <strong>P 人零負擔同步</strong>：只打包你的暱稱「<strong>${esc(prof.nickname)}</strong>」、滑卡右滑清單與探索星號收藏（不含行程時間軸與 API Key），體積超小 <strong>1 張靜態 QR 秒掃</strong>，交給 J 人合併後立刻亮出雙方「🔥 旅伴共識」！
</div>`}
<button type="button" class="sheet-tool-btn primary" style="width:100%; justify-content:center; border-radius:12px; padding:11px;" ${d.busy || !curTrip ? 'disabled' : ''} onclick="buildAndReadyShareLink()">
${isWishlist ? '💘 產生心願單 QR 與同步短碼' : (d.targetLang !== 'same' && aiInfo.hasKey ? '✨ AI 翻譯並產生同步 QR／短碼' : '📷 產生同步 QR 與純文字短碼')}
</button>
${qrResultHtml}
`;
}
function buildReceiveSyncPaneHtml() {
const esc = global.escapeHtmlInline;
const s = scannerUiState;
const pct = s.progressTotal > 0 ? Math.round((s.progressCur / s.progressTotal) * 100) : 0;
return `
<div class="live-status-strip" style="border-left-color:var(--emerald); margin-bottom:10px;">
📱 <strong>iOS 主畫面 App 專用模式</strong>：直接在這裡掃描旅伴畫面或貼上 LINE 短碼，<strong>完全不會跳出 Safari 瀏覽器外殼</strong>，也不會遺失本機資料。
</div>
<div class="sheet-sec">
<div class="sheet-sec-head"><span>方式 A · 面對面 App 內建掃碼（支援動態多幀 QR）</span></div>
${s.active ? `
<div class="qr-scanner-box">
<video id="sync-qr-video" class="qr-scanner-video" autoplay muted playsinline></video>
<div class="qr-scanner-reticle"></div>
<div id="sync-scan-status" class="qr-scanner-pill tabular-nums">
${s.progressTotal > 1 ? `掃描動態 QR 中：${s.progressCur} / ${s.progressTotal} 幀 (${pct}%)` : '📷 請對準旅伴螢幕上的 QR Code...'}
</div>
</div>
${s.progressTotal > 1 ? `<div class="progress-track" style="margin:8px 0;"><div id="sync-scan-bar" class="progress-bar-fill" style="width:${pct}%;"></div></div>` : ''}
<button type="button" class="sheet-tool-btn" style="width:100%; justify-content:center; border-radius:11px; padding:9px; margin-top:6px; color:var(--danger);" onclick="stopInAppSyncScanner()">✕ 關閉相機</button>
` : `
<div style="display:grid; grid-template-columns: 1fr auto; gap:7px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:12px; padding:11px;" onclick="startInAppSyncScanner()">📷 開啟 App 相機掃描 QR</button>
<button type="button" class="sheet-tool-btn" style="border-radius:12px; padding:11px 12px;" onclick="triggerQrPhotoUpload()">🖼️ 選截圖</button>
</div>
<input type="file" id="qr-photo-file-input" accept="image/*" style="display:none" onchange="handleQrPhotoUpload(event)">
${s.errorMsg ? `<div class="live-status-strip warn" style="margin-top:8px;">⚠️ ${esc(s.errorMsg)}</div>` : ''}
`}
</div>
<div class="sheet-sec" style="padding-top:10px; border-top:1px dashed var(--border-subtle);">
<div class="sheet-sec-head"><span>方式 B · 遠距 LINE 同步短碼貼上（100% 離線可用）</span></div>
<textarea id="sync-shortcode-input" class="gemini-cfg-textarea" style="min-height:74px; font-family:'JetBrains Mono',monospace; font-size:0.72rem;" placeholder="貼上旅伴從 LINE 傳來的 TC1:... 同步短碼（或完整 #share= 連結）..."></textarea>
<div style="display:grid; grid-template-columns: 1fr 1fr; gap:7px; margin-top:7px;">
<button type="button" class="sheet-tool-btn" style="justify-content:center; border-radius:11px; padding:10px;" onclick="pasteClipboardToSyncBox()">📋 讀取剪貼簿並匯入</button>
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="importFromSyncShortcodeBox()">✓ 解析並智慧合併</button>
</div>
</div>
`;
}
function buildMatchRolePaneHtml(prof, lists) {
const esc = global.escapeHtmlInline;
const jsEsc = global.escapeJsQuote;
const consensusHtml = lists.consensus.length
? lists.consensus.map(it => `
<div class="match-row is-consensus">
<div class="match-row-main">
<div class="match-row-title">🔥 ${esc(it.name)}</div>
<div class="match-row-sub">${esc([it.area, it.cat, `共識：我 ＋ ${it.likedBy.join('、')}`].filter(Boolean).join(' · '))}</div>
</div>
<button type="button" class="rec-pill active" onclick="promoteMatchedSpotToPocket('${jsEsc(it.id)}', '${jsEsc(it.name)}', '${jsEsc(it.area)}', '${jsEsc(it.cat)}')">★ 收口袋</button>
</div>`).join('')
: `<div style="font-size:0.75rem; color:var(--text-muted); padding:6px 2px;">尚無雙方共同右滑的店家。兩人各自在「探索 ➔ 📡 雷達挖寶」滑卡後，互掃一次心願單 QR 就會自動配對！</div>`;
const wantsHtml = lists.wants.length
? lists.wants.slice(0, 12).map(it => `
<div class="match-row">
<div class="match-row-main">
<div class="match-row-title">👀 ${esc(it.name)}</div>
<div class="match-row-sub">${esc([it.area, it.cat, `${it.likedBy.join('、')} 想去`].filter(Boolean).join(' · '))}</div>
</div>
<button type="button" class="rec-pill" onclick="promoteMatchedSpotToPocket('${jsEsc(it.id)}', '${jsEsc(it.name)}', '${jsEsc(it.area)}', '${jsEsc(it.cat)}')">👍 我也要</button>
</div>`).join('')
: '';
return `
<div class="sheet-sec">
<div class="sheet-sec-head"><span>我的分工角色（決定預設同步包與防覆蓋保護）</span></div>
<div class="onb-grid-2" style="margin-bottom:8px;">
<button type="button" class="onb-chip ${prof.role === 'planner' ? 'active' : ''}" onclick="setMyCompanionRole('planner')">
<span>🧭 主排手 (J 人)</span>
<span class="onb-chip-sub">掌握主時間軸・吸收旅伴投票</span>
</button>
<button type="button" class="onb-chip ${prof.role === 'voter' ? 'active' : ''}" onclick="setMyCompanionRole('voter')">
<span>🎲 選店投票手 (P 人)</span>
<span class="onb-chip-sub">專心滑卡收藏・同步不怕改壞表</span>
</button>
</div>
<div class="profile-add-row">
<input type="text" id="companion-nick-input" class="gemini-cfg-input" style="font-family:inherit; font-size:0.78rem; padding:7px 10px;" placeholder="輸入我的旅伴顯示暱稱（例：Simon、小美）" value="${esc(prof.nickname)}">
<button type="button" class="sheet-tool-btn primary" style="border-radius:10px; padding:7px 11px;" onclick="saveMyCompanionNickname()">💾 儲存暱稱</button>
</div>
</div>
<div class="sheet-sec">
<div class="sheet-sec-head">
<span>🔥 旅伴共識清單（雙方都右滑／收藏）</span>
<span class="sheet-live-badge">${lists.consensus.length} 間</span>
</div>
${consensusHtml}
</div>
${wantsHtml ? `
<div class="sheet-sec">
<div class="sheet-sec-head">
<span>👀 旅伴想吃・等你表態（已自動排進你的滑卡最前面）</span>
<span class="sheet-live-badge">${lists.wants.length} 間</span>
</div>
${wantsHtml}
</div>` : ''}
${lists.companions.length ? `
<div class="sheet-sec" style="font-size:0.72rem; color:var(--text-muted);">
已同步過的旅伴：${lists.companions.map(c => `<strong>${esc(c.name)}</strong>（${c.role === 'voter' ? 'P人' : 'J人'} · ${c.count} 間）`).join('、')}
</div>` : ''}
`;
}
function openShareTripSheet(defaultTab = 'send') {
if (typeof hapticTick === 'function') hapticTick(8);
stopAllQrMedia();
syncSheetTab = ['send', 'receive', 'match'].includes(defaultTab) ? defaultTab : 'send';
shareDraft = {
packType: 'auto',
privacy: 'companion',
includeRadarPool: true,
targetLang: 'same',
busy: false,
progressMsg: '',
shortCode: '',
generatedUrl: '',
totalFrames: 0,
curFrame: 1,
qrPaused: false,
urlLength: 0,
tooLongUrl: false,
translatedTrip: null,
errorMsg: ''
};
scannerUiState = { active: false, engine: '', progressCur: 0, progressTotal: 0, errorMsg: '' };
const sheet = document.getElementById('native-sheet');
const backdrop = document.getElementById('sheet-backdrop');
if (!sheet || !backdrop) return;
sheet.classList.remove('is-tabbed');
renderSyncSheetShell();
backdrop.classList.add('open');
sheet.classList.add('open');
}
function switchSyncSheetTab(tab) {
if (typeof hapticTick === 'function') hapticTick(6);
stopAllQrMedia();
syncSheetTab = tab;
renderSyncSheetShell();
}
function setShareDraftField(field, val) {
if (shareDraft.busy) return;
if (typeof hapticTick === 'function') hapticTick(6);
stopAllQrMedia();
shareDraft[field] = val;
shareDraft.shortCode = '';
shareDraft.generatedUrl = '';
shareDraft.translatedTrip = null;
shareDraft.errorMsg = '';
renderSyncSheetShell();
}
function toggleSyncQrPause() {
if (global.TCQr) global.TCQr.toggleQrPlayerPause();
}
function stepSyncQrFrame(delta) {
if (global.TCQr) global.TCQr.stepQrPlayerFrame(delta);
}
function setMyCompanionRole(role) {
if (typeof hapticTick === 'function') hapticTick(8);
if (global.TCCompanion) global.TCCompanion.saveCompanionProfile({ role });
shareDraft.packType = 'auto';
if (typeof global.showNativeToast === 'function') {
global.showNativeToast(role === 'voter' ? '✓ 已切換為 🎲 選店／投票手 (P 人)' : '✓ 已切換為 🧭 主排手 (J 人)');
}
renderSyncSheetShell();
}
function saveMyCompanionNickname() {
const inp = document.getElementById('companion-nick-input');
const val = String((inp && inp.value) || '').trim();
if (!val) return;
if (global.TCCompanion) global.TCCompanion.saveCompanionProfile({ nickname: val });
if (typeof global.showNativeToast === 'function') global.showNativeToast(`✓ 已儲存暱稱：${val}`);
renderSyncSheetShell();
}
function promoteMatchedSpotToPocket(placeId, name, area, cat) {
if (typeof hapticTick === 'function') hapticTick(10);
if (placeId && typeof global.promoteRadarPlaceToPocket === 'function') {
global.promoteRadarPlaceToPocket(placeId, '', null);
renderSyncSheetShell();
return;
}
if (global.TCCompanion) {
global.TCCompanion.recordMyPocketReaction(name, true, area, cat);
}
const st = typeof global.getCoreState === 'function' ? global.getCoreState() : {};
const gd = st.globalData;
if (gd) {
gd.poi_database = gd.poi_database || [];
const nk = global.TCCompanion ? global.TCCompanion.normNameKey(name) : name.toLowerCase();
if (!gd.poi_database.some(p => (global.TCCompanion ? global.TCCompanion.normNameKey(p.name) : '') === nk)) {
gd.poi_database.unshift({
area: area || '🔥 旅伴共識',
tag: cat || '在地美食',
name,
signature: '🔥 旅伴共同心動名單'
});
}
const fk = `poi::${name}`;
if (typeof global.isFavItem === 'function' && !global.isFavItem(fk) && typeof global.toggleFavItem === 'function') {
global.toggleFavItem(fk, 'poi');
}
}
if (typeof global.showNativeToast === 'function') global.showNativeToast(`🔥 已加入共識並收進口袋：${name}`);
renderSyncSheetShell();
}
async function buildAndReadyShareLink() {
const st = typeof global.getCoreState === 'function' ? global.getCoreState() : {};
if (!st.globalData || shareDraft.busy) return;
if (typeof hapticTick === 'function') hapticTick(10);
stopAllQrMedia();
shareDraft.busy = true;
shareDraft.errorMsg = '';
shareDraft.shortCode = '';
shareDraft.generatedUrl = '';
const packType = getEffectivePackType();
shareDraft.progressMsg = packType === 'wishlist' ? '正在打包輕量滑卡心願單...' : '正在清洗敏感憑證並打包行程...';
renderSyncSheetShell();
try {
const votePack = global.TCCompanion ? global.TCCompanion.buildOutgoingVotePack() : null;
let envelope;
if (packType === 'wishlist') {
envelope = {
v: 2,
t: 'wishlist',
tid: st.currentTripId || (st.globalData.trip_meta && st.globalData.trip_meta.trip_id) || 'default',
title: (st.globalData.trip_meta && st.globalData.trip_meta.title) || '同行行程',
votes: votePack
};
} else {
let tripPayload = cloneAndCleanTrip(st.globalData, shareDraft.privacy === 'companion');
const aiInfo = typeof global.getActiveAiInfo === 'function' ? global.getActiveAiInfo() : { hasKey: false };
if (shareDraft.targetLang !== 'same' && aiInfo.hasKey) {
tripPayload = await translateTripObjectWithAi(tripPayload, shareDraft.targetLang, (msg) => {
shareDraft.progressMsg = msg;
renderSyncSheetShell();
});
}
shareDraft.translatedTrip = tripPayload;
let radarSlice = null;
if (shareDraft.includeRadarPool && typeof global.exportSharedRadarPoolSlice === 'function') {
const ex = global.exportSharedRadarPoolSlice(false);
if (ex && ex.zones && ex.zones.length) radarSlice = ex;
}
envelope = {
v: 2,
t: 'trip',
lang: shareDraft.targetLang === 'same' ? '' : shareDraft.targetLang,
data: tripPayload,
votes: votePack,
...(radarSlice ? { radar: radarSlice } : {})
};
}
shareDraft.progressMsg = '正在壓縮編碼為 QR 與同步短碼...';
renderSyncSheetShell();
const token = await global.TCStorage.encodeSharePayload(envelope);
const shortCode = `TC1:${token}`;
const baseUrl = buildBaseAppUrl(packType === 'trip' ? shareDraft.targetLang : '');
const fullUrl = `${baseUrl}#share=${token}`;
const frames = global.TCQr ? global.TCQr.buildQrFrames(shortCode) : [shortCode];
shareDraft.shortCode = shortCode;
shareDraft.generatedUrl = fullUrl;
shareDraft.totalFrames = frames.length;
shareDraft.urlLength = fullUrl.length;
shareDraft.tooLongUrl = fullUrl.length > SHARE_URL_SAFE_MAX_CHARS;
shareDraft.busy = false;
if (global.TCCompanion) global.TCCompanion.markSyncClean();
if (typeof global.renderDashboard === 'function' && st.currentMainTab === 'dashboard') global.renderDashboard();
renderSyncSheetShell();
} catch (err) {
shareDraft.busy = false;
shareDraft.errorMsg = (err && err.message) || '產生同步包失敗';
renderSyncSheetShell();
}
}
function copySyncShortCode() {
if (!shareDraft.shortCode) return;
if (typeof global.copyTextNative === 'function') {
global.copyTextNative(shareDraft.shortCode, '同步短碼（請貼到 LINE，對方貼回 App 即可）');
}
}
function copyGeneratedShareUrl() {
if (!shareDraft.generatedUrl) return;
if (shareDraft.tooLongUrl && typeof global.showNativeToast === 'function') {
global.showNativeToast('⚠️ 連結較長，建議改用「純文字短碼」或「系統傳檔」更穩');
}
if (typeof global.copyTextNative === 'function') {
global.copyTextNative(shareDraft.generatedUrl, '行程直開連結');
}
}
async function nativeShareCurrentTripFile() {
const st = typeof global.getCoreState === 'function' ? global.getCoreState() : {};
if (!st.globalData) return;
const tripObj = shareDraft.translatedTrip || cloneAndCleanTrip(st.globalData, shareDraft.privacy === 'companion');
const slug = String((tripObj.trip_meta && tripObj.trip_meta.trip_id) || 'my_trip').replace(/[^a-zA-Z0-9_-]/g, '') || 'my_trip';
const langTag = shareDraft.targetLang !== 'same' ? `_${shareDraft.targetLang}` : '';
const fileName = `${slug}${langTag}_share.json`;
const jsonText = JSON.stringify(tripObj, null, 2);
try {
if (typeof File !== 'undefined' && navigator.share && navigator.canShare) {
const file = new File([jsonText], fileName, { type: 'application/json' });
if (navigator.canShare({ files: [file] })) {
await navigator.share({
title: (tripObj.trip_meta && tripObj.trip_meta.title) || '隨身旅圖行程分享',
text: '用「隨身旅圖」匯入這份行程（不含個人 API Key）',
files: [file]
});
if (typeof global.showNativeToast === 'function') global.showNativeToast('✓ 已喚起系統傳檔分享');
return;
}
}
} catch (e) {
if (e && e.name === 'AbortError') return;
}
const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = fileName;
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
URL.revokeObjectURL(url);
if (typeof global.showNativeToast === 'function') global.showNativeToast(`✓ 已下載乾淨分享檔：${fileName}`);
}
function extractTokenFromAnyInput(rawInput) {
const s = String(rawInput || '').trim();
if (!s) return '';
const hashM = s.match(/share=([A-Za-z0-9._-]+)/);
if (hashM && hashM[1]) return hashM[1];
const tcM = s.match(/TC1:([A-Za-z0-9._-]+)/);
if (tcM && tcM[1]) return tcM[1];
if (s.startsWith('d1.') || s.startsWith('u1.')) return s;
return '';
}
async function handleDecodedSyncString(rawStr) {
const token = extractTokenFromAnyInput(rawStr);
if (!token) {
if (typeof global.showNativeToast === 'function') global.showNativeToast('⚠️ 找不到有效的隨身旅圖同步碼（需為 TC1:... 或 #share=...）');
return false;
}
try {
const envelope = await global.TCStorage.decodeSharePayload(token);
if (!envelope || (!envelope.data && !envelope.votes)) throw new Error('資料格式不完整');
if (envelope.lang && typeof global.setAppLang === 'function') {
global.setAppLang(envelope.lang, false);
}
stopAllQrMedia();
openIncomingShareSheet(envelope);
return true;
} catch (err) {
if (typeof global.showNativeToast === 'function') {
global.showNativeToast('⚠️ 同步碼解析失敗：' + ((err && err.message) || '格式損毀'));
}
return false;
}
}
async function startInAppSyncScanner() {
if (!global.TCQr) return;
if (typeof hapticTick === 'function') hapticTick(8);
scannerUiState = { active: true, engine: '', progressCur: 0, progressTotal: 0, errorMsg: '' };
renderSyncSheetShell();
setTimeout(async () => {
const videoEl = document.getElementById('sync-qr-video');
if (!videoEl) return;
try {
const res = await global.TCQr.startCameraScanner(videoEl, {
onProgress: (cur, total) => {
scannerUiState.progressCur = cur;
scannerUiState.progressTotal = total;
const pct = Math.round((cur / total) * 100);
const stEl = document.getElementById('sync-scan-status');
if (stEl) stEl.innerText = `掃描動態 QR 中：${cur} / ${total} 幀 (${pct}%)`;
let barEl = document.getElementById('sync-scan-bar');
if (barEl) barEl.style.width = `${pct}%`;
else renderSyncSheetShell();
},
onComplete: (rawStr) => {
scannerUiState.active = false;
handleDecodedSyncString(rawStr);
}
});
scannerUiState.engine = res.engine;
} catch (err) {
scannerUiState.active = false;
if (err && err.message === 'NO_DECODER') {
scannerUiState.errorMsg = '目前離線且未載入 QR 解碼模組，請直接使用下方「📋 同步短碼貼上」（100% 離線免網路）。';
} else if (err && err.name === 'NotAllowedError') {
scannerUiState.errorMsg = '相機權限未開啟：請在手機設定允許此網站使用相機，或改用下方同步短碼貼上。';
} else {
scannerUiState.errorMsg = '無法啟動相機（' + ((err && err.message) || '請確認 HTTPS 環境') + '），可改用「🖼️ 選截圖」或下方同步短碼。';
}
renderSyncSheetShell();
}
}, 40);
}
function stopInAppSyncScanner() {
stopAllQrMedia();
scannerUiState.active = false;
renderSyncSheetShell();
}
function triggerQrPhotoUpload() {
const inp = document.getElementById('qr-photo-file-input');
if (inp) inp.click();
}
async function handleQrPhotoUpload(event) {
const file = event && event.target && event.target.files && event.target.files[0];
if (!file || !global.TCQr) return;
event.target.value = '';
try {
const rawStr = await global.TCQr.decodeQrFromImageFile(file);
await handleDecodedSyncString(rawStr);
} catch (err) {
scannerUiState.errorMsg = (err && err.message) || '圖片中找不到 QR Code';
renderSyncSheetShell();
}
}
async function pasteClipboardToSyncBox() {
if (typeof hapticTick === 'function') hapticTick(8);
try {
if (navigator.clipboard && navigator.clipboard.readText) {
const text = await navigator.clipboard.readText();
const box = document.getElementById('sync-shortcode-input');
if (box) box.value = text || '';
if (text && extractTokenFromAnyInput(text)) {
await handleDecodedSyncString(text);
return;
}
if (typeof global.showNativeToast === 'function') {
global.showNativeToast('剪貼簿內尚未偵測到 TC1: 同步短碼，請手動貼上');
}
return;
}
} catch (e) {}
const box = document.getElementById('sync-shortcode-input');
if (box) box.focus();
if (typeof global.showNativeToast === 'function') global.showNativeToast('請長按上方輸入框貼上同步短碼');
}
async function importFromSyncShortcodeBox() {
const box = document.getElementById('sync-shortcode-input');
const val = String((box && box.value) || '').trim();
await handleDecodedSyncString(val);
}
async function shareCurrentSheetSpot() {
const st = typeof global.getCoreState === 'function' ? global.getCoreState() : {};
const payload = st.currentSheetPayload;
if (!payload || !payload.title) return;
if (typeof hapticTick === 'function') hapticTick(8);
const spotObj = pruneEmptyFields({
scope: payload.kind === 'theme' ? 'theme' : 'poi',
name: payload.title,
area: payload.area || '',
tag: payload.poiTag || '',
hours: payload.hours || '',
closed: payload.closed || '',
signature: payload.highlight || '',
desc: payload.desc || '',
tips: payload.tips || '',
lat: payload.lat,
lon: payload.lon,
instagram: payload.instagram || '',
map_url: payload.mapUrl || ''
});
try {
const token = await global.TCStorage.encodeSharePayload({ v: 2, t: 'spot', data: spotObj });
const shortCode = `TC1:${token}`;
const url = `${buildBaseAppUrl(typeof global.getAppLang === 'function' ? global.getAppLang() : '')}#share=${token}`;
shareDraft.shortCode = shortCode;
shareDraft.generatedUrl = url;
shareDraft.totalFrames = 1;
const body = document.getElementById('native-sheet-body');
const sheet = document.getElementById('native-sheet');
const backdrop = document.getElementById('sheet-backdrop');
if (body && sheet && backdrop) {
sheet.classList.remove('is-tabbed');
body.innerHTML = `
<div class="sheet-top-row" style="margin-bottom:6px;">
<div class="sheet-head-col">
<div class="sheet-kicker">📍 SPOT QR · 面對面掃碼推坑</div>
<h3 class="sheet-title">${global.escapeHtmlInline(spotObj.name)}</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="closeNativeSheet()">✕</button>
</div>
<div class="qr-stage-card">
<div class="qr-canvas-frame"><canvas id="spot-qr-canvas"></canvas></div>
<div class="qr-stage-hint">請旅伴在主畫面 App 內掃描此單張 QR，或複製短碼貼回 App 即可收進口袋！</div>
<div style="display:grid; grid-template-columns: 1fr 1fr; gap:7px; margin-top:9px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:11px; padding:10px;" onclick="copySyncShortCode()">📋 複製推坑短碼</button>
<button type="button" class="sheet-tool-btn" style="justify-content:center; border-radius:11px; padding:10px;" onclick="copyGeneratedShareUrl()">🔗 複製直開連結</button>
</div>
</div>`;
backdrop.classList.add('open');
sheet.classList.add('open');
setTimeout(() => {
if (global.TCQr) global.TCQr.drawQrToCanvas(document.getElementById('spot-qr-canvas'), shortCode, 224);
}, 20);
}
} catch (err) {
if (typeof global.showNativeToast === 'function') global.showNativeToast('產生單店推坑碼失敗');
}
}
function clearShareHashFromUrl() {
try {
if (window.location.hash && window.location.hash.includes('share=')) {
const cleanUrl = window.location.pathname + window.location.search;
window.history.replaceState(null, '', cleanUrl);
}
} catch (e) {}
}
function normalizeSpotKey(name) {
return String(name || '').toLowerCase().replace(/[\s・\-—（）()「」『』]/g, '');
}
function smartMergeTripData(existingTrip, incomingTrip) {
const base = JSON.parse(JSON.stringify(incomingTrip));
const unionByName = (incArr, oldArr) => {
const out = Array.isArray(incArr) ? incArr.slice() : [];
const seen = new Set(out.map(x => normalizeSpotKey(x && x.name)));
(Array.isArray(oldArr) ? oldArr : []).forEach(item => {
const k = normalizeSpotKey(item && item.name);
if (k && !seen.has(k)) { seen.add(k); out.push(item); }
});
return out;
};
base.poi_database = unionByName(base.poi_database, existingTrip && existingTrip.poi_database);
base.theme_guide = unionByName(base.theme_guide, existingTrip && existingTrip.theme_guide);
const incChk = Array.isArray(base.checklist_items) ? base.checklist_items.slice() : [];
const chkSet = new Set(incChk);
(Array.isArray(existingTrip && existingTrip.checklist_items) ? existingTrip.checklist_items : []).forEach(c => {
if (!chkSet.has(c)) { chkSet.add(c); incChk.push(c); }
});
base.checklist_items = incChk;
return base;
}
function countNewSpots(existingTrip, incomingTrip) {
const oldPoi = new Set(((existingTrip && existingTrip.poi_database) || []).map(x => normalizeSpotKey(x && x.name)));
const oldTheme = new Set(((existingTrip && existingTrip.theme_guide) || []).map(x => normalizeSpotKey(x && x.name)));
let added = 0;
((incomingTrip && incomingTrip.poi_database) || []).forEach(x => { if (!oldPoi.has(normalizeSpotKey(x && x.name))) added++; });
((incomingTrip && incomingTrip.theme_guide) || []).forEach(x => { if (!oldTheme.has(normalizeSpotKey(x && x.name))) added++; });
return added;
}
function openIncomingShareSheet(envelope) {
incomingSharePayload = envelope;
const esc = global.escapeHtmlInline;
const body = document.getElementById('native-sheet-body');
const sheet = document.getElementById('native-sheet');
const backdrop = document.getElementById('sheet-backdrop');
if (!body || !sheet || !backdrop) return;
sheet.classList.remove('is-tabbed');
if (envelope.t === 'wishlist' && envelope.votes) {
const v = envelope.votes;
const likesCount = Array.isArray(v.l) ? v.l.length : 0;
const sender = v.u || '旅伴';
body.innerHTML = `
<div class="sheet-top-row" style="margin-bottom:6px;">
<div class="sheet-head-col">
<div class="sheet-kicker">💘 SWIPE MATCH · 收到旅伴心願投票包</div>
<h3 class="sheet-title">${esc(sender)} 分享了 ${likesCount} 間心動地點</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="dismissIncomingShare()">✕</button>
</div>
<div class="live-status-strip" style="border-left-color:var(--emerald);">
🛡️ <strong>J / P 分工保護</strong>：這份輕量投票包<strong>絕對不會覆蓋你的主時間軸與票宿</strong>，只會與你的滑卡紀錄交叉配對，自動標出「🔥 旅伴共識」並將對方想去的店排到你的滑卡最前面！
</div>
<div style="display:grid; grid-template-columns: 1fr auto; gap:8px; margin-top:10px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:12px; padding:11px;" onclick="acceptIncomingWishlist()">💘 立即配對合併</button>
<button type="button" class="sheet-tool-btn" style="border-radius:12px; padding:11px 13px;" onclick="dismissIncomingShare()">取消</button>
</div>
`;
backdrop.classList.add('open');
sheet.classList.add('open');
return;
}
if (envelope.t === 'spot' && envelope.data) {
const sp = envelope.data;
body.innerHTML = `
<div class="sheet-top-row" style="margin-bottom:6px;">
<div class="sheet-head-col">
<div class="sheet-kicker">📍 SHARED SPOT · 收到旅伴推坑好店</div>
<h3 class="sheet-title">${esc(sp.name || '精選地點')}</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="dismissIncomingShare()">✕</button>
</div>
<div class="sheet-group-card">
<div style="font-size:0.78rem; color:var(--text-secondary); line-height:1.55;">
${sp.area ? `<div><strong>區域：</strong>${esc(sp.area)}</div>` : ''}
${sp.tag ? `<div><strong>分類：</strong>${esc(sp.tag)}</div>` : ''}
${sp.hours ? `<div><strong>營業：</strong>${esc(sp.hours)}</div>` : ''}
${sp.signature ? `<div style="color:var(--accent); font-weight:800; margin-top:4px;">★ ${esc(sp.signature)}</div>` : ''}
${sp.desc ? `<div style="margin-top:4px;">${esc(sp.desc)}</div>` : ''}
</div>
</div>
<div style="display:grid; grid-template-columns: 1fr auto; gap:8px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:12px; padding:11px;" onclick="acceptIncomingSpot()">★ 收進目前行程口袋</button>
<button type="button" class="sheet-tool-btn" style="border-radius:12px; padding:11px 13px;" onclick="dismissIncomingShare()">略過</button>
</div>
`;
backdrop.classList.add('open');
sheet.classList.add('open');
return;
}
const normTrip = (typeof TripVault !== 'undefined' && TripVault.normalizeTripData)
? TripVault.normalizeTripData(envelope.data)
: envelope.data;
incomingSharePayload.normTrip = normTrip;
const incomingTripId = (typeof TripVault !== 'undefined' && TripVault.computeTripId)
? TripVault.computeTripId(normTrip)
: ((normTrip.trip_meta && normTrip.trip_meta.trip_id) || 'shared_trip');
const localTrips = (typeof TripVault !== 'undefined' && TripVault.listLocalTrips) ? TripVault.listLocalTrips() : [];
let matchedLocal = null;
for (const t of localTrips) {
const full = TripVault.getLocalTrip(t.id);
if (full && full.data && TripVault.computeTripId(full.data) === incomingTripId) {
matchedLocal = full;
break;
}
}
incomingSharePayload.matchedLocal = matchedLocal;
const title = (normTrip.trip_meta && normTrip.trip_meta.title) || '收到的分享行程';
const daysCnt = (normTrip.itinerary || []).length;
const poiCnt = (normTrip.poi_database || []).length + (normTrip.theme_guide || []).length;
const radarExtraCount = (envelope.radar && envelope.radar.count) ? envelope.radar.count : 0;
const votesExtraCount = (envelope.votes && Array.isArray(envelope.votes.l)) ? envelope.votes.l.length : 0;
if (matchedLocal) {
const oldDays = (matchedLocal.data.itinerary || []).length;
const addedSpots = countNewSpots(matchedLocal.data, normTrip);
body.innerHTML = `
<div class="sheet-top-row" style="margin-bottom:6px;">
<div class="sheet-head-col">
<div class="sheet-kicker">🔄 SMART MERGE · 偵測到同趟行程更新</div>
<h3 class="sheet-title">${esc(title)}</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="dismissIncomingShare()">✕</button>
</div>
<div class="live-status-strip" style="border-left-color:var(--emerald);">
✅ <strong>智慧合併保護</strong>：將更新每日時間軸與票宿（原有 ${oldDays} 天 → 新版 ${daysCnt} 天，新增 ${addedSpots} 間口袋店${radarExtraCount ? `＋附帶 ${radarExtraCount} 間免 Key 雷達實店` : ''}${votesExtraCount ? `＋${votesExtraCount} 筆旅伴滑卡投票` : ''}），<strong>100% 保留你自己的行李打勾、收藏星號、滑卡紀錄、API Key 與 30 秒畫像</strong>。
</div>
<div style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">
<button type="button" class="sheet-tool-btn primary" style="width:100%; justify-content:center; border-radius:12px; padding:11px;" onclick="acceptIncomingTrip('merge')">🔄 智慧合併更新（保留我的個人紀錄）</button>
<div style="display:grid; grid-template-columns: 1fr auto; gap:8px;">
<button type="button" class="sheet-tool-btn" style="justify-content:center; border-radius:12px; padding:10px;" onclick="acceptIncomingTrip('copy')">📄 另存為獨立副本</button>
<button type="button" class="sheet-tool-btn" style="border-radius:12px; padding:10px 13px;" onclick="dismissIncomingShare()">取消</button>
</div>
</div>
`;
} else {
body.innerHTML = `
<div class="sheet-top-row" style="margin-bottom:6px;">
<div class="sheet-head-col">
<div class="sheet-kicker">📩 SHARED TRIP · 收到分享行程</div>
<h3 class="sheet-title">${esc(title)}</h3>
</div>
<button type="button" class="sheet-close-btn" onclick="dismissIncomingShare()">✕</button>
</div>
<div class="sheet-group-card">
<div style="font-size:0.8rem; color:var(--text-secondary); line-height:1.6;">
📅 <strong>天數：</strong>${daysCnt} 天<br>
📍 <strong>精選口袋與絕景：</strong>${poiCnt} 處<br>
${radarExtraCount ? `📡 <strong>內附旅伴雷達實店池：</strong>${radarExtraCount} 間（免綁 Google Places Key 也能滑卡！）<br>` : ''}
${votesExtraCount ? `💘 <strong>內附旅伴滑卡紀錄：</strong>${votesExtraCount} 間（匯入後即可同步配對共識）<br>` : ''}
🔒 <strong>隱私保證：</strong>僅存於你這支手機的瀏覽器本機，不需登入、不上傳任何伺服器。
</div>
</div>
<div style="display:grid; grid-template-columns: 1fr auto; gap:8px;">
<button type="button" class="sheet-tool-btn primary" style="justify-content:center; border-radius:12px; padding:11px;" onclick="acceptIncomingTrip('new')">✓ 存入這支手機並開啟</button>
<button type="button" class="sheet-tool-btn" style="border-radius:12px; padding:11px 13px;" onclick="dismissIncomingShare()">取消</button>
</div>
`;
}
backdrop.classList.add('open');
sheet.classList.add('open');
}
function acceptIncomingWishlist() {
if (!incomingSharePayload || !incomingSharePayload.votes || !global.TCCompanion) return;
if (typeof hapticTick === 'function') hapticTick(12);
const res = global.TCCompanion.mergeCompanionVotePack(incomingSharePayload.votes);
clearShareHashFromUrl();
incomingSharePayload = null;
if (typeof global.refreshExploreRadarBadges === 'function') global.refreshExploreRadarBadges();
if (typeof global.renderDashboard === 'function') global.renderDashboard();
syncSheetTab = 'match';
renderSyncSheetShell();
if (typeof global.showNativeToast === 'function') {
global.showNativeToast(`💘 已配對 ${res.companionName}：${res.consensusMatches.length} 間🔥共識、${res.companionWants.length} 間👀待你表態！`);
}
}
function acceptIncomingTrip(mode) {
if (!incomingSharePayload || !incomingSharePayload.normTrip) return;
if (typeof hapticTick === 'function') hapticTick(10);
const rawEnv = incomingSharePayload;
let finalTrip = rawEnv.normTrip;
if (mode === 'merge' && rawEnv.matchedLocal) {
finalTrip = smartMergeTripData(rawEnv.matchedLocal.data, finalTrip);
try { TripVault.deleteLocalTrip(rawEnv.matchedLocal.id); } catch (e) {}
} else if (mode === 'copy') {
finalTrip = JSON.parse(JSON.stringify(finalTrip));
const suffix = String(Date.now()).slice(-4);
finalTrip.trip_meta = finalTrip.trip_meta || {};
finalTrip.trip_meta.trip_id = `${finalTrip.trip_meta.trip_id || 'trip'}_copy_${suffix}`;
finalTrip.trip_meta.title = `${finalTrip.trip_meta.title || '行程'} (副本)`;
}
const entry = (typeof TripVault !== 'undefined' && TripVault.saveLocalTrip)
? TripVault.saveLocalTrip(finalTrip, `${(finalTrip.trip_meta && finalTrip.trip_meta.trip_id) || 'shared'}.json`)
: { id: 'shared_' + Date.now(), title: finalTrip.trip_meta?.title || '分享行程', data: finalTrip };
clearShareHashFromUrl();
incomingSharePayload = null;
if (typeof global.closeNativeSheet === 'function') global.closeNativeSheet();
if (typeof global.activateGuestTripEntry === 'function') global.activateGuestTripEntry(entry);
let importedRadarCount = 0;
if (rawEnv.radar && typeof global.importSharedRadarPoolSlice === 'function') {
importedRadarCount = global.importSharedRadarPoolSlice(rawEnv.radar);
}
let matchSummary = null;
if (rawEnv.votes && global.TCCompanion) {
matchSummary = global.TCCompanion.mergeCompanionVotePack(rawEnv.votes);
}
if (typeof global.refreshExploreRadarBadges === 'function') global.refreshExploreRadarBadges();
if (typeof global.showNativeToast === 'function') {
const parts = [mode === 'merge' ? '✓ 已智慧合併更新' : `✓ 已匯入：${entry.title}`];
if (importedRadarCount) parts.push(`含 ${importedRadarCount} 間雷達實店`);
if (matchSummary && matchSummary.consensusMatches.length) parts.push(`${matchSummary.consensusMatches.length} 間🔥共識`);
global.showNativeToast(parts.join(' · '));
}
}
function acceptIncomingSpot() {
if (!incomingSharePayload || !incomingSharePayload.data) return;
const st = typeof global.getCoreState === 'function' ? global.getCoreState() : {};
const gd = st.globalData;
const sp = incomingSharePayload.data;
if (!gd) {
if (typeof global.showNativeToast === 'function') global.showNativeToast('請先開啟任一行程，再收錄此地點');
return;
}
const isTheme = sp.scope === 'theme';
const arr = isTheme ? (gd.theme_guide = gd.theme_guide || []) : (gd.poi_database = gd.poi_database || []);
const exists = arr.some(x => normalizeSpotKey(x && x.name) === normalizeSpotKey(sp.name));
if (!exists) {
if (isTheme) {
arr.unshift({ area: sp.area || '旅伴推坑', tag: sp.tag || '景點', name: sp.name, hours: sp.hours || '', best: sp.signature || '', desc: sp.desc || '', tips: sp.tips || '', lat: sp.lat, lon: sp.lon, instagram: sp.instagram || '', map_url: sp.map_url || '' });
} else {
arr.unshift({ area: sp.area || '旅伴推坑', tag: sp.tag || '在地美食', name: sp.name, hours: sp.hours || '', closed: sp.closed || '', signature: sp.signature || '', desc: sp.desc || '', tips: sp.tips || '', lat: sp.lat, lon: sp.lon, instagram: sp.instagram || '', map_url: sp.map_url || '' });
}
}
const favKey = `${isTheme ? 'theme' : 'poi'}::${sp.name}`;
if (typeof global.isFavItem === 'function' && !global.isFavItem(favKey) && typeof global.toggleFavItem === 'function') {
global.toggleFavItem(favKey, isTheme ? 'theme' : 'poi');
} else {
if (isTheme && typeof global.renderTheme === 'function') global.renderTheme(gd.theme_guide);
if (!isTheme && typeof global.initPOI === 'function') global.initPOI(gd.poi_database);
}
if (st.currentTripSourceMeta && st.currentTripSourceMeta.id && typeof TripVault !== 'undefined') {
try { TripVault.saveLocalTrip(gd, `${st.currentTripId || 'trip'}.json`); } catch (e) {}
}
clearShareHashFromUrl();
incomingSharePayload = null;
if (typeof global.closeNativeSheet === 'function') global.closeNativeSheet();
if (typeof global.showNativeToast === 'function') global.showNativeToast(`★ 已收進口袋：${sp.name}`);
}
function dismissIncomingShare() {
clearShareHashFromUrl();
incomingSharePayload = null;
stopAllQrMedia();
if (typeof global.closeNativeSheet === 'function') global.closeNativeSheet();
}
async function checkIncomingShareUrl() {
const hash = String(window.location.hash || '');
const m = hash.match(/share=([A-Za-z0-9._-]+)/);
if (!m || !m[1]) return false;
const ok = await handleDecodedSyncString(m[1]);
if (!ok) clearShareHashFromUrl();
return ok;
}
Object.assign(global, {
openShareTripSheet,
switchSyncSheetTab,
setShareDraftField,
toggleSyncQrPause,
stepSyncQrFrame,
setMyCompanionRole,
saveMyCompanionNickname,
promoteMatchedSpotToPocket,
buildAndReadyShareLink,
copySyncShortCode,
copyGeneratedShareUrl,
nativeShareCurrentTripFile,
startInAppSyncScanner,
stopInAppSyncScanner,
triggerQrPhotoUpload,
handleQrPhotoUpload,
pasteClipboardToSyncBox,
importFromSyncShortcodeBox,
shareCurrentSheetSpot,
acceptIncomingWishlist,
acceptIncomingTrip,
acceptIncomingSpot,
dismissIncomingShare,
checkIncomingShareUrl,
stopAllQrMedia
});
})(window);
