const GEMINI_CFG_STORAGE_KEY = 'trip_gemini_collab_cfg_v1';
const GEMINI_RESP_CACHE_KEY = 'trip_gemini_resp_cache_v8';
const GEMINI_QUOTA_COOLDOWN_KEY = 'trip_gemini_429_cooldown_v1';
const GEMINI_MODEL_CAPS_KEY = 'trip_gemini_model_caps_v1';
const GEMINI_AUTORESCAN_MIN_INTERVAL_MS = 10 * 60 * 1000;
const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_GEMINI_SYSTEM_PROMPT = `你是「隨身旅圖」的資深在地旅遊總監，專精獨立精品咖啡、職人餐飲、質感酒吧小酌、建築美學與步行順路私房去處。
請根據使用者提供的【當前位置與座標】、【當地時刻與天候】、【偏好類型】與【排除清單】，嚴選 **3 個**真實存在、目前營業中且位於步行／順路圈內的精選地點。
【嚴格規則】
1. 精準真實：只推確定真實存在的質感店家或景點，避開連鎖速食與商場美食街，絕不重複【排除清單】。
2. 短而扎實：使用台灣繁體中文（zh-TW），直接給具體價位、營業與公休、訂位／排隊攻略、具體必點與內行實戰建議（字數精簡不囉嗦，加速回應）。
3. category 只能從以下 7 個分類擇一：
「獨立咖啡・茶館」、「在地餐食・料理」、「酒吧・精釀小酌」、「甜點・烘焙・伴手」、「宗教聖地・歷史古蹟」、「建築・博物館・街區」、「自然風景・庭園・展望」
4. 只輸出合法 JSON 物件（禁 Markdown 圍欄與前後文字）：
{
"recommendations": [
{
"name": "店名或地標名（可附當地原名）",
"category": "上述 7 個分類之一",
"area_hint": "精準微區域（12字內，如：銀座6丁目 B1）",
"est_time": "步行約 X 分",
"price_range": "消費價位（如：¥1,200–1,800）",
"hours": "營業與公休（如：17:00–01:00｜週日休）",
"reservation": "訂位／排隊攻略（18字內）",
"signature": "必點招牌或核心看點（16～28字）",
"pro_tip": "內行實戰貼士：點餐、付款或避雷（20～36字）",
"vibe_tags": ["標籤1", "標籤2", "標籤3"],
"instagram": "官方 IG 帳號不含@（確定才填，否則留空）",
"map_query": "適合 Google Maps 精準定位的完整店名＋城市"
}
]
}`;
let geminiRuntimeStatus = { state: 'idle', providerUsed: 'gemini', modelUsed: '', latencySec: '', errorMsg: '', grounded: false, promotedFrom: '', retrying: false, startedAt: 0, progressNote: '', traceLogs: [] };
let lastGeminiRecs = [];
let lastGeminiPoolExtras = [];
let geminiRespCache = {};
let geminiQuotaCooldown = { untilTs: 0, reason: '' };
let geminiModelCaps = {};
const GEMINI_GROUNDING_COOLDOWN_KEY = 'trip_gemini_grounding_cd_v1';
let groundingCooldownUntilTs = 0;
let lastAutoRescanTs = 0;
let aiSettingsActiveTab = '';
try {
geminiRespCache = TCStorage.getJson(GEMINI_RESP_CACHE_KEY, {}) || {};
geminiModelCaps = JSON.parse(localStorage.getItem(GEMINI_MODEL_CAPS_KEY) || '{}') || {};
const savedQ = JSON.parse(localStorage.getItem(GEMINI_QUOTA_COOLDOWN_KEY) || 'null');
if (savedQ && Number(savedQ.untilTs) > Date.now()) geminiQuotaCooldown = savedQ;
const savedG = Number(localStorage.getItem(GEMINI_GROUNDING_COOLDOWN_KEY) || '0');
if (savedG > Date.now()) groundingCooldownUntilTs = savedG;
} catch (e) {}
function saveGeminiModelCaps() {
try { localStorage.setItem(GEMINI_MODEL_CAPS_KEY, JSON.stringify(geminiModelCaps)); } catch (e) {}
}
function setGroundingCooldown(ms) {
groundingCooldownUntilTs = Math.max(groundingCooldownUntilTs, Date.now() + ms);
try { localStorage.setItem(GEMINI_GROUNDING_COOLDOWN_KEY, String(groundingCooldownUntilTs)); } catch (e) {}
}
function clearGeminiQuotaCooldown(clearHealth = false) {
geminiQuotaCooldown = { untilTs: 0, reason: '' };
groundingCooldownUntilTs = 0;
try {
localStorage.removeItem(GEMINI_QUOTA_COOLDOWN_KEY);
localStorage.removeItem(GEMINI_GROUNDING_COOLDOWN_KEY);
} catch (e) {}
if (clearHealth) {
Object.keys(geminiModelCaps).forEach(k => {
if (geminiModelCaps[k]) {
geminiModelCaps[k].dead = false;
geminiModelCaps[k].bannedUntil = 0;
geminiModelCaps[k].cooldownUntil = 0;
geminiModelCaps[k].failReason = '';
}
});
saveGeminiModelCaps();
}
}
function getRemainingQuotaCooldownSec() {
if (!geminiQuotaCooldown.untilTs) return 0;
const rem = Math.ceil((geminiQuotaCooldown.untilTs - Date.now()) / 1000);
if (rem <= 0) { clearGeminiQuotaCooldown(); return 0; }
return rem;
}
function normalizeOpenAiBaseUrl(rawUrl) {
const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
return cleaned || DEFAULT_OPENAI_BASE_URL;
}
function getGeminiConfig() {
try {
const raw = JSON.parse(localStorage.getItem(GEMINI_CFG_STORAGE_KEY) || 'null');
if (raw && typeof raw === 'object') {
const cfg = {
routerVer: Number(raw.routerVer) || 1,
provider: raw.provider === 'openai' ? 'openai' : 'gemini',
apiKey: String(raw.apiKey || '').trim(),
mode: raw.mode === 'manual' ? 'manual' : 'auto',
manualModel: String(raw.manualModel || '').trim(),
customPrompt: String(raw.customPrompt || '').trim(),
detectedModels: Array.isArray(raw.detectedModels) ? raw.detectedModels : [],
selectedModel: String(raw.selectedModel || '').trim(),
fallbackModel: String(raw.fallbackModel || '').trim(),
lastCheckedTs: Number(raw.lastCheckedTs) || 0,
openaiKey: String(raw.openaiKey || '').trim(),
openaiBaseUrl: normalizeOpenAiBaseUrl(raw.openaiBaseUrl),
openaiMode: raw.openaiMode === 'manual' ? 'manual' : 'auto',
openaiManualModel: String(raw.openaiManualModel || '').trim(),
openaiDetectedModels: Array.isArray(raw.openaiDetectedModels) ? raw.openaiDetectedModels : [],
openaiSelectedModel: String(raw.openaiSelectedModel || '').trim(),
openaiFallbackModel: String(raw.openaiFallbackModel || '').trim(),
openaiLastCheckedTs: Number(raw.openaiLastCheckedTs) || 0,
placesApiKey: String(raw.placesApiKey || '').trim(),
placesTier: raw.placesTier === 'pro' ? 'pro' : 'enterprise',
placesDailyGuard: Math.max(0, Number(raw.placesDailyGuard !== undefined ? raw.placesDailyGuard : 30) || 0)
};
if (cfg.routerVer < 2) {
cfg.routerVer = 2;
if (cfg.mode === 'auto' && (!cfg.selectedModel || /^gemini-(?:4-|3\.[678]-flash$)/i.test(cfg.selectedModel))) {
cfg.selectedModel = 'gemini-3.5-flash-lite';
cfg.fallbackModel = 'gemini-3.1-flash-lite';
}
try { localStorage.setItem(GEMINI_CFG_STORAGE_KEY, JSON.stringify(cfg)); } catch (e2) {}
}
return cfg;
}
} catch (e) {}
return {
routerVer: 2,
provider: 'gemini',
apiKey: '', mode: 'auto', manualModel: '', customPrompt: '', detectedModels: [], selectedModel: '', fallbackModel: '', lastCheckedTs: 0,
openaiKey: '', openaiBaseUrl: DEFAULT_OPENAI_BASE_URL, openaiMode: 'auto', openaiManualModel: '', openaiDetectedModels: [], openaiSelectedModel: '', openaiFallbackModel: '', openaiLastCheckedTs: 0,
placesApiKey: '', placesTier: 'enterprise', placesDailyGuard: 30
};
}
function getActiveAiInfo(existingCfg) {
const cfg = existingCfg || getGeminiConfig();
let provider = cfg.provider === 'openai' ? 'openai' : 'gemini';
if (provider === 'gemini' && !cfg.apiKey && cfg.openaiKey) provider = 'openai';
if (provider === 'openai' && !cfg.openaiKey && cfg.apiKey) provider = 'gemini';
if (provider === 'openai') {
const activeModel = (cfg.openaiMode === 'manual' && cfg.openaiManualModel)
? cfg.openaiManualModel
: (cfg.openaiSelectedModel || 'gpt-4o-mini');
return {
provider: 'openai',
label: 'ChatGPT',
fullLabel: 'ChatGPT (OpenAI)',
apiKey: cfg.openaiKey,
hasKey: Boolean(cfg.openaiKey),
baseUrl: normalizeOpenAiBaseUrl(cfg.openaiBaseUrl),
mode: cfg.openaiMode,
manualModel: cfg.openaiManualModel,
selectedModel: cfg.openaiSelectedModel,
fallbackModel: cfg.openaiFallbackModel,
detectedModels: cfg.openaiDetectedModels || [],
activeModel,
cfg
};
}
const activeModel = (cfg.mode === 'manual' && cfg.manualModel)
? cfg.manualModel
: (cfg.selectedModel || 'gemini-2.5-flash');
return {
provider: 'gemini',
label: 'Gemini',
fullLabel: 'Google Gemini',
apiKey: cfg.apiKey,
hasKey: Boolean(cfg.apiKey),
baseUrl: '',
mode: cfg.mode,
manualModel: cfg.manualModel,
selectedModel: cfg.selectedModel,
fallbackModel: cfg.fallbackModel,
detectedModels: cfg.detectedModels || [],
activeModel,
cfg
};
}
function saveGeminiConfig(cfg) {
try { localStorage.setItem(GEMINI_CFG_STORAGE_KEY, JSON.stringify(cfg)); } catch (e) {}
}
function maskApiKey(key) {
if (!key) return '未設定';
if (key.length <= 10) return '••••••';
return `${key.slice(0, 6)}••••••${key.slice(-4)}`;
}
function shortModelDisplayName(modelId) {
return String(modelId || '').replace(/^models\//, '').replace(/-latest$/, '');
}
function parseGeminiModelVersion(modelId) {
const m = String(modelId || '').toLowerCase().match(/gemini-(\d+(?:\.\d+)?)/);
return m ? parseFloat(m[1]) : 0;
}
function scoreGeminiModelForSweetSpot(mObj) {
const rawName = String(mObj.name || '').replace(/^models\//, '');
const lower = rawName.toLowerCase();
const methods = Array.isArray(mObj.supportedGenerationMethods) ? mObj.supportedGenerationMethods : [];
if (!methods.includes('generateContent')) return null;
const banned = [
'embedding', 'imagen', 'veo', 'lyria', 'tts', 'audio', 'live', 'native',
'robotics', 'computer-use', 'deep-research', 'aqa', 'learnlm', 'gemma',
'bisect', 'image', 'vision', 'customtools', 'transcribe', 'omni', 'nano-banana', '-001'
];
if (banned.some(b => lower.includes(b))) return null;
if (!/^gemini-\d/.test(lower)) return null;
const version = parseGeminiModelVersion(lower) || 1.5;
const isGen4Experimental = /^gemini-4-(?:neon|argon|hydrogen|carbon)$/.test(lower);
const isFlashLite = /flash-lite/.test(lower);
const isLite = isFlashLite || /lite|8b|nano|hydrogen/.test(lower);
const isHeavy = /\bpro\b|\bultra\b|thinking|carbon/.test(lower);
const isFlash = /flash|neon|argon/.test(lower);
const isPreview = /preview|exp/.test(lower);
let score = version * 18;
let tierBadge = '⚖️ 標準平衡';
if (isFlashLite && !isPreview) {
score += 130;
tierBadge = '🚀 極速穩定主力（1–3秒・高配額）';
} else if (lower === 'gemini-2.5-flash') {
score += 128;
tierBadge = '⚖️ 經典穩定主力';
} else if (isGen4Experimental) {
score += (lower.includes('hydrogen') ? 45 : 20);
tierBadge = '🧪 新世代（免費層易限流／較慢）';
} else if (isFlash && !isLite && !isHeavy) {
const slowPenalty = /^gemini-3\.[78]-flash/.test(lower) ? -22 : 0;
score += (isPreview ? 52 : 76) + slowPenalty;
tierBadge = isPreview ? '⚡ Flash 預覽版' : '⚖️ Flash 標準版（尖峰較忙）';
} else if (isLite) {
score += isPreview ? 72 : 95;
tierBadge = '⚡ 輕量高速';
} else if (isHeavy) {
score += isPreview ? 10 : 22;
tierBadge = '🧠 深度重型（較慢）';
}
if (/-\d{2}-\d{2}|-\d{4}$/.test(lower)) score -= 4;
return {
id: rawName,
displayName: mObj.displayName || rawName,
version,
tierBadge,
score: Math.round(score * 10) / 10
};
}
function isOpenAiReasoningModel(modelId) {
const lower = String(modelId || '').toLowerCase();
return /^o[134](?:-|$)/.test(lower) || /^gpt-5/.test(lower);
}
function scoreOpenAiModelForSweetSpot(mObj) {
const id = String(mObj && (mObj.id || mObj) || '').trim();
const lower = id.toLowerCase();
if (!id) return null;
const banned = [
'embedding', 'whisper', 'tts', 'dall-e', 'moderation', 'realtime', 'audio',
'transcribe', 'image', 'search', 'codex', 'sora', 'babbage', 'davinci',
'instruct', 'ft:', 'computer-use', 'deep-research', 'pro', 'chat-latest'
];
if (banned.some(b => lower.includes(b))) return null;
if (!/^(gpt-(?:4o|4\.1|4\.5|5)|o[34]-mini)/.test(lower)) return null;
const isDated = /-202\d-\d{2}-\d{2}$/.test(lower);
let score = 50;
let tierBadge = '⚖️ 標準平衡';
if (lower === 'gpt-4.1-mini') { score = 148; tierBadge = '⚖️ 平衡主力（快又準）'; }
else if (lower === 'gpt-4o-mini') { score = 144; tierBadge = '🚀 極速輕量（極省額度）'; }
else if (lower === 'gpt-5-mini') { score = 142; tierBadge = '⚡ 新世代平衡主力'; }
else if (lower === 'gpt-4.1-nano' || lower === 'gpt-5-nano') { score = 136; tierBadge = '🚀 超極速省額度'; }
else if (lower === 'gpt-4.1') { score = 130; tierBadge = '✨ 旗艦精準'; }
else if (lower === 'gpt-4o') { score = 126; tierBadge = '✨ 經典旗艦'; }
else if (lower === 'gpt-5') { score = 120; tierBadge = '🧠 旗艦深度推理'; }
else if (/^o[34]-mini/.test(lower)) { score = 110; tierBadge = '🧠 推理輕量版'; }
else if (lower.includes('mini')) { score = 128; tierBadge = '⚡ 輕量高速'; }
else if (lower.includes('nano')) { score = 122; tierBadge = '🚀 極速省額度'; }
if (isDated) score -= 18;
return {
id,
displayName: id,
tierBadge,
score
};
}
async function fetchRankedOpenAiModelsList(apiKey, baseUrl) {
const cleanKey = String(apiKey || '').trim();
const endpoint = `${normalizeOpenAiBaseUrl(baseUrl)}/models`;
let res;
try {
res = await fetch(endpoint, {
method: 'GET',
headers: { 'Authorization': `Bearer ${cleanKey}` }
});
} catch (netErr) {
throw new Error('無法連線至 OpenAI API（請確認網路狀態，或瀏覽器外掛／自訂網關是否阻擋 CORS）');
}
if (!res.ok) {
let msg = `OpenAI Key 驗證失敗 (HTTP ${res.status})`;
try { const ej = await res.json(); if (ej?.error?.message) msg += `：${ej.error.message}`; } catch (e) {}
throw new Error(msg);
}
const json = await res.json();
const rawList = Array.isArray(json?.data) ? json.data : [];
const scored = rawList.map(scoreOpenAiModelForSweetSpot).filter(Boolean).sort((a, b) => b.score - a.score);
const seen = new Set();
const unique = scored.filter(item => {
if (seen.has(item.id)) return false;
seen.add(item.id);
return true;
});
if (!unique.length) {
return [
{ id: 'gpt-4o-mini', displayName: 'gpt-4o-mini', tierBadge: '🚀 極速輕量（預設）', score: 144 },
{ id: 'gpt-4.1-mini', displayName: 'gpt-4.1-mini', tierBadge: '⚖️ 平衡主力（預設）', score: 148 },
{ id: 'gpt-4o', displayName: 'gpt-4o', tierBadge: '✨ 經典旗艦（預設）', score: 126 }
];
}
return unique;
}
async function callOpenAiGenerateSingle(apiKey, modelId, systemPrompt, userPrompt, opts = {}) {
const baseUrl = normalizeOpenAiBaseUrl(opts.baseUrl);
const maxTokens = opts.maxOutputTokens || 3200;
const timeoutMs = opts.timeoutMs || 15000;
const onStep = typeof opts.onStep === 'function' ? opts.onStep : null;
const parentSignal = opts.signal || null;
const url = `${baseUrl}/chat/completions`;
const isReasoning = isOpenAiReasoningModel(modelId);
const attempts = isReasoning
? [
{ useReasoningEffort: true, useJsonMode: !opts.plainText, useMaxCompletion: true },
{ useReasoningEffort: false, useJsonMode: !opts.plainText, useMaxCompletion: true },
{ useReasoningEffort: false, useJsonMode: false, useMaxCompletion: true }
]
: [
{ useReasoningEffort: false, useJsonMode: !opts.plainText, useMaxCompletion: false },
{ useReasoningEffort: false, useJsonMode: false, useMaxCompletion: false }
];
let data = null;
let lastErr = null;
for (let idx = 0; idx < attempts.length; idx++) {
const att = attempts[idx];
if (parentSignal && parentSignal.aborted) {
const cErr = new Error('已取消查詢');
cErr.name = 'UserCancelled';
throw cErr;
}
const messages = [];
if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
messages.push({ role: 'user', content: userPrompt });
const bodyObj = { model: modelId, messages };
if (att.useMaxCompletion) {
bodyObj.max_completion_tokens = maxTokens;
} else {
bodyObj.max_tokens = maxTokens;
bodyObj.temperature = opts.temperature !== undefined ? opts.temperature : 0.4;
}
if (att.useReasoningEffort) bodyObj.reasoning_effort = 'low';
if (att.useJsonMode) bodyObj.response_format = { type: 'json_object' };
const ctrl = new AbortController();
let userCancelled = false;
const onParentAbort = () => { userCancelled = true; ctrl.abort(); };
if (parentSignal) parentSignal.addEventListener('abort', onParentAbort, { once: true });
const tId = setTimeout(() => ctrl.abort(), timeoutMs);
try {
const res = await fetch(url, {
method: 'POST',
headers: {
'Content-Type': 'application/json',
'Authorization': `Bearer ${apiKey}`
},
body: JSON.stringify(bodyObj),
signal: ctrl.signal
});
clearTimeout(tId);
if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
if (!res.ok) {
let errMsg = `HTTP ${res.status}`;
try {
const errJson = await res.json();
if (errJson?.error?.message) errMsg = `HTTP ${res.status}: ${errJson.error.message}`;
} catch (e) {}
const err = new Error(errMsg);
err.status = res.status;
if (res.status === 404) markModelDead404(`openai:${modelId}`);
if (res.status === 400 && /reasoning_effort|response_format|temperature|max_tokens|max_completion_tokens|unsupported/i.test(errMsg) && idx < attempts.length - 1) {
if (onStep) onStep(`${modelId} 參數自動相容調整，重試中...`, 'warn', true);
lastErr = err;
continue;
}
throw err;
}
data = await res.json();
break;
} catch (err) {
clearTimeout(tId);
if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
if (userCancelled) {
const cErr = new Error('已取消查詢');
cErr.name = 'UserCancelled';
throw cErr;
}
if (err && err.name === 'AbortError') {
const tErr = new Error(`超過 ${Math.round(timeoutMs / 1000)}s 無回應（逾時）`);
tErr.isTimeout = true;
throw tErr;
}
if (err && err.name === 'TypeError' && /fetch|network/i.test(String(err.message || ''))) {
throw new Error('瀏覽器連線 OpenAI 失敗（可能是網路中斷、CORS 或瀏覽器隱私外掛阻擋）');
}
throw err;
}
}
if (!data) throw lastErr || new Error('OpenAI 未回傳資料');
const choice = data?.choices?.[0];
const rawContent = choice?.message?.content;
const textOut = Array.isArray(rawContent)
? rawContent.map(p => p.text || '').join('\n').trim()
: String(rawContent || '').trim();
if (!textOut) {
throw new Error(`OpenAI (${modelId}) 回傳空內容（finish_reason=${choice?.finish_reason || 'empty'}）`);
}
return { textOut, hasGrounding: false, finishReason: choice?.finish_reason || '' };
}
async function detectAndVerifyOpenAiModels(apiKey, baseUrl, onProgress) {
const cleanKey = String(apiKey || '').trim();
const cleanBase = normalizeOpenAiBaseUrl(baseUrl);
if (!cleanKey) throw new Error('請輸入 OpenAI API Key');
if (onProgress) onProgress('🔄 正在查詢 OpenAI 帳號可用 ChatGPT 模型...');
const uniqueRanked = await fetchRankedOpenAiModelsList(cleanKey, cleanBase);
let verifiedModel = '';
let verifiedMs = 0;
let lastErrMsg = '';
const testTargets = uniqueRanked.slice(0, 5);
for (const cand of testTargets) {
if (onProgress) onProgress(`🧪 快速實測 ChatGPT 模型：${cand.id}...`);
const t0 = performance.now();
try {
await callOpenAiGenerateSingle(cleanKey, cand.id, '', '回覆 OK', {
baseUrl: cleanBase,
plainText: true,
maxOutputTokens: 256,
timeoutMs: 10000,
onStep: (msg) => { if (onProgress) onProgress(`🔄 ${msg}`); }
});
verifiedModel = cand.id;
verifiedMs = Math.round(performance.now() - t0);
break;
} catch (e) {
lastErrMsg = `${cand.id} (${e.message})`;
if (e && (e.status === 401 || /insufficient_quota|billing/i.test(String(e.message || '')))) {
throw new Error(`OpenAI 驗證失敗：${e.message}（提醒：ChatGPT Plus 訂閱與 OpenAI API 額度分開計費，請確認 platform.openai.com 帳戶餘額）`);
}
}
}
if (!verifiedModel) {
throw new Error(`無法完成 ChatGPT 生成實測。最後錯誤：${lastErrMsg.slice(0, 150)}`);
}
const fallback = (uniqueRanked.find(m => m.id !== verifiedModel) || uniqueRanked[0]).id;
const cfg = getGeminiConfig();
cfg.provider = 'openai';
cfg.openaiKey = cleanKey;
cfg.openaiBaseUrl = cleanBase;
cfg.openaiDetectedModels = uniqueRanked.slice(0, 8);
cfg.openaiSelectedModel = verifiedModel;
cfg.openaiFallbackModel = fallback;
cfg.openaiLastCheckedTs = Date.now();
saveGeminiConfig(cfg);
clearGeminiQuotaCooldown();
return { cfg, verifiedModel, verifiedMs };
}
function getThinkingConfigChainForModel(modelId) {
const lower = String(modelId || '').toLowerCase();
const ver = parseGeminiModelVersion(lower);
const isHeavy = /\bpro\b|\bultra\b/.test(lower);
const cachedCap = geminiModelCaps[modelId];
if (cachedCap && cachedCap.thinkingMode) {
if (cachedCap.thinkingMode === 'low') return [{ label: 'low', cfg: { thinkingLevel: 'low' } }];
if (cachedCap.thinkingMode === 'minimal') return [{ label: 'minimal', cfg: { thinkingLevel: 'minimal' } }];
if (cachedCap.thinkingMode === 'budget0') return [{ label: 'budget:0', cfg: { thinkingBudget: 0 } }];
if (cachedCap.thinkingMode === 'none') return [{ label: 'default', cfg: null }];
}
if (ver >= 3) {
if (isHeavy || /^gemini-3\.[78]-flash/.test(lower) || /hydrogen/.test(lower)) {
return [{ label: 'low', cfg: { thinkingLevel: 'low' } }];
}
return [
{ label: 'minimal', cfg: { thinkingLevel: 'minimal' } },
{ label: 'low', cfg: { thinkingLevel: 'low' } },
{ label: 'default', cfg: null }
];
}
if (ver >= 2.5 && !isHeavy) {
return [
{ label: 'budget:0', cfg: { thinkingBudget: 0 } },
{ label: 'default', cfg: null }
];
}
return [{ label: 'default', cfg: null }];
}
function rememberModelThinkingCap(modelId, label) {
const map = { minimal: 'minimal', low: 'low', 'budget:0': 'budget0', default: 'none' };
const mode = map[label];
const prev = geminiModelCaps[modelId] || {};
geminiModelCaps[modelId] = {
...prev,
...(mode ? { thinkingMode: mode } : {}),
dead: false,
bannedUntil: 0,
cooldownUntil: 0,
failReason: '',
lastOkTs: Date.now(),
ts: Date.now()
};
saveGeminiModelCaps();
}
function markModelDead404(modelId) {
if (!modelId) return;
geminiModelCaps[modelId] = {
...(geminiModelCaps[modelId] || {}),
dead: true,
bannedUntil: Date.now() + 24 * 60 * 60 * 1000,
failReason: 'not_found',
ts: Date.now()
};
saveGeminiModelCaps();
}
function classifyAiError(err) {
const status = Number(err?.status) || 0;
const msg = String(err?.message || '');
if (err?.name === 'UserCancelled') return { kind: 'cancelled', status: 0, retrySec: 0 };
if (status === 401) return { kind: 'auth', status, retrySec: 0 };
if (status === 404 || /no longer available|not found/i.test(msg)) return { kind: 'not_found', status: 404, retrySec: 86400 };
if (status === 429 || /\b429\b|RESOURCE_EXHAUSTED|quota|rate_limit/i.test(msg)) {
if (/limit:\s*0\b/i.test(msg)) {
return { kind: 'limit_zero', status: 429, retrySec: 86400 };
}
const delayM = msg.match(/retry in\s*(?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s/i);
let retrySec = 90;
if (delayM) {
retrySec = (parseInt(delayM[1] || '0', 10) * 3600) + (parseInt(delayM[2] || '0', 10) * 60) + Math.ceil(parseFloat(delayM[3] || '0'));
retrySec = Math.max(30, Math.min(retrySec, 15 * 60));
} else if (/per\s*day|daily/i.test(msg)) {
retrySec = 15 * 60;
}
return { kind: 'rate_limit', status: 429, retrySec };
}
if (status === 503 || status === 502 || status === 504 || /UNAVAILABLE|high demand|overloaded|temporarily/i.test(msg)) {
return { kind: 'high_demand', status: status || 503, retrySec: 180 };
}
if (err?.isTimeout) {
return { kind: 'timeout', status: 0, retrySec: 180 };
}
return { kind: 'other', status, retrySec: 45 };
}
function recordModelFailure(modelKey, err) {
if (!modelKey) return { kind: 'other', retrySec: 0 };
const info = classifyAiError(err);
const now = Date.now();
const prev = geminiModelCaps[modelKey] || {};
if (info.kind === 'limit_zero' || info.kind === 'not_found') {
geminiModelCaps[modelKey] = {
...prev,
dead: true,
bannedUntil: now + 24 * 60 * 60 * 1000,
cooldownUntil: now + 24 * 60 * 60 * 1000,
failReason: info.kind,
ts: now
};
saveGeminiModelCaps();
} else if (info.kind === 'high_demand' || info.kind === 'timeout' || info.kind === 'rate_limit') {
geminiModelCaps[modelKey] = {
...prev,
cooldownUntil: now + info.retrySec * 1000,
failReason: info.kind,
ts: now
};
saveGeminiModelCaps();
}
return info;
}
function getModelHealthState(modelKey) {
const cap = geminiModelCaps[modelKey];
if (!cap) return { state: 'ok', reason: '', remSec: 0 };
const now = Date.now();
const bannedUntil = cap.bannedUntil || (cap.dead ? (cap.ts || 0) + 24 * 60 * 60 * 1000 : 0);
if (bannedUntil > now) {
return { state: 'banned', reason: cap.failReason || 'not_found', remSec: Math.ceil((bannedUntil - now) / 1000) };
}
if (cap.cooldownUntil && cap.cooldownUntil > now) {
return { state: 'cooldown', reason: cap.failReason || 'high_demand', remSec: Math.ceil((cap.cooldownUntil - now) / 1000) };
}
return { state: 'ok', reason: '', remSec: 0 };
}
function isModelMarkedDead(modelKey) {
return getModelHealthState(modelKey).state === 'banned';
}
const GEMINI_HIGH_AVAIL_FALLBACKS = [
'gemini-3.5-flash-lite',
'gemini-3.1-flash-lite',
'gemini-2.5-flash'
];
function buildResilientCandidateQueue(aiInfo, opts = {}) {
const provider = aiInfo.provider;
const deadPrefix = provider === 'openai' ? 'openai:' : '';
const isManual = aiInfo.mode === 'manual' && Boolean(aiInfo.manualModel);
const preferFastLane = provider === 'gemini' && (Boolean(opts.fastBrief) || !isManual);
const rawPool = [];
const addPool = (id) => {
if (!id || rawPool.includes(id)) return;
rawPool.push(id);
};
if (preferFastLane) {
if (isManual) addPool(aiInfo.manualModel);
GEMINI_HIGH_AVAIL_FALLBACKS.forEach(addPool);
addPool(aiInfo.activeModel);
addPool(aiInfo.fallbackModel);
(aiInfo.detectedModels || []).forEach(m => addPool(m.id));
} else {
addPool(aiInfo.activeModel);
addPool(aiInfo.fallbackModel);
(aiInfo.detectedModels || []).forEach(m => addPool(m.id));
if (provider === 'gemini') {
GEMINI_HIGH_AVAIL_FALLBACKS.forEach(addPool);
} else {
['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'].forEach(addPool);
}
}
const healthy = [];
const cooling = [];
rawPool.forEach(id => {
const h = getModelHealthState(deadPrefix + id);
if (h.state === 'banned') return;
if (h.state === 'cooldown') cooling.push({ id, remSec: h.remSec });
else healthy.push(id);
});
let ordered = [...healthy];
if (ordered.length < 3 && cooling.length) {
cooling.sort((a, b) => a.remSec - b.remSec);
cooling.forEach(c => { if (!ordered.includes(c.id)) ordered.push(c.id); });
}
if (!ordered.length) {
ordered = provider === 'openai' ? ['gpt-4o-mini', 'gpt-4.1-mini'] : ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash'];
}
return ordered.slice(0, 6);
}
async function callGeminiGenerateSingle(apiKey, modelId, systemPrompt, userPrompt, opts = {}) {
const useGrounding = Boolean(opts.useGrounding);
const maxTokens = opts.maxOutputTokens || 4096;
const timeoutMs = opts.timeoutMs || (useGrounding ? 14000 : 12000);
const onStep = typeof opts.onStep === 'function' ? opts.onStep : null;
const parentSignal = opts.signal || null;
const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
const thinkingChain = getThinkingConfigChainForModel(modelId);
let data = null;
let lastErr = null;
for (let idx = 0; idx < thinkingChain.length; idx++) {
const step = thinkingChain[idx];
if (parentSignal && parentSignal.aborted) {
const cErr = new Error('已取消查詢');
cErr.name = 'UserCancelled';
throw cErr;
}
const genConfig = {
temperature: opts.temperature !== undefined ? opts.temperature : 0.4,
maxOutputTokens: maxTokens
};
if (step.cfg) genConfig.thinkingConfig = step.cfg;
if (!useGrounding && !opts.plainText) {
genConfig.responseMimeType = 'application/json';
}
const bodyObj = {
contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
generationConfig: genConfig
};
if (systemPrompt) bodyObj.systemInstruction = { parts: [{ text: systemPrompt }] };
if (useGrounding) bodyObj.tools = [{ google_search: {} }];
const ctrl = new AbortController();
let userCancelled = false;
const onParentAbort = () => { userCancelled = true; ctrl.abort(); };
if (parentSignal) parentSignal.addEventListener('abort', onParentAbort, { once: true });
const tId = setTimeout(() => ctrl.abort(), timeoutMs);
try {
const res = await fetch(url, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(bodyObj),
signal: ctrl.signal
});
clearTimeout(tId);
if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
if (!res.ok) {
let errMsg = `HTTP ${res.status}`;
try {
const errJson = await res.json();
if (errJson?.error?.message) errMsg = `HTTP ${res.status}: ${errJson.error.message}`;
} catch (e) {}
const err = new Error(errMsg);
err.status = res.status;
if (res.status === 404) {
markModelDead404(modelId);
}
if (res.status === 400 && /thinking|level|budget/i.test(errMsg) && idx < thinkingChain.length - 1) {
const nextStep = thinkingChain[idx + 1];
if (onStep) {
onStep(`${shortModelDisplayName(modelId)} 不支援 ${step.label} 思考 → 自動改用 ${nextStep.label} 層級重試`, 'warn', true);
}
lastErr = err;
continue;
}
throw err;
}
data = await res.json();
rememberModelThinkingCap(modelId, step.label);
break;
} catch (err) {
clearTimeout(tId);
if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
if (userCancelled) {
const cErr = new Error('已取消查詢');
cErr.name = 'UserCancelled';
throw cErr;
}
if (err && err.name === 'AbortError') {
const tErr = new Error(`超過 ${Math.round(timeoutMs / 1000)}s 無回應（逾時）`);
tErr.isTimeout = true;
throw tErr;
}
throw err;
}
}
if (!data) throw lastErr || new Error('模型未回傳資料');
const candidate = data?.candidates?.[0];
const parts = candidate?.content?.parts || [];
const textOut = parts.filter(p => !p.thought).map(p => p.text || '').join('\n').trim();
const chunks = Array.isArray(candidate?.groundingMetadata?.groundingChunks) ? candidate.groundingMetadata.groundingChunks : [];
const seenUrls = new Set();
const groundingSources = [];
chunks.forEach(ch => {
const uri = String(ch?.web?.uri || '').trim();
if (!uri || seenUrls.has(uri)) return;
seenUrls.add(uri);
let domain = '';
try { domain = new URL(uri).hostname.replace(/^www\./, ''); } catch (e) {}
const title = String(ch?.web?.title || domain || '來源網站').trim();
groundingSources.push({ title: title.slice(0, 32), url: uri, domain: domain || title.slice(0, 22) });
});
const hasGrounding = Boolean(candidate?.groundingMetadata?.webSearchQueries?.length || groundingSources.length);
return { textOut, hasGrounding, groundingSources: groundingSources.slice(0, 6), finishReason: candidate?.finishReason || '' };
}
async function fetchRankedGeminiModelsList(apiKey) {
const cleanKey = String(apiKey || '').trim();
const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`);
if (!res.ok) {
let msg = `API Key 驗證失敗 (HTTP ${res.status})`;
try { const ej = await res.json(); if (ej?.error?.message) msg += `：${ej.error.message}`; } catch (e) {}
throw new Error(msg);
}
const json = await res.json();
const models = Array.isArray(json?.models) ? json.models : [];
const scored = models.map(scoreGeminiModelForSweetSpot).filter(Boolean).sort((a, b) => b.score - a.score);
const seen = new Set();
return scored.filter(item => {
if (seen.has(item.id)) return false;
seen.add(item.id);
return true;
});
}
function promoteWorkingAiModel(provider, workingModelId, failedModelsSet) {
const cfg = getGeminiConfig();
if (!workingModelId) return '';
if (provider === 'openai') {
if (cfg.openaiMode !== 'auto') return '';
const oldPrimary = cfg.openaiSelectedModel || '';
if (oldPrimary === workingModelId) return '';
const list = Array.isArray(cfg.openaiDetectedModels) ? [...cfg.openaiDetectedModels] : [];
let hitObj = list.find(m => m.id === workingModelId) || { id: workingModelId, displayName: workingModelId, tierBadge: '✓ 自動扶正主力', score: 999 };
const healthyOthers = list.filter(m => m.id !== workingModelId && !(failedModelsSet && failedModelsSet.has(m.id)));
const failedOthers = list.filter(m => m.id !== workingModelId && failedModelsSet && failedModelsSet.has(m.id));
const reordered = [hitObj, ...healthyOthers, ...failedOthers].slice(0, 12);
cfg.openaiDetectedModels = reordered;
cfg.openaiSelectedModel = workingModelId;
cfg.openaiFallbackModel = (reordered[1] && reordered[1].id) || workingModelId;
cfg.openaiLastCheckedTs = Date.now();
saveGeminiConfig(cfg);
return oldPrimary;
}
if (cfg.mode !== 'auto') return '';
const oldPrimary = cfg.selectedModel || '';
if (oldPrimary === workingModelId) return '';
const list = Array.isArray(cfg.detectedModels) ? [...cfg.detectedModels] : [];
let hitObj = list.find(m => m.id === workingModelId);
if (!hitObj) {
hitObj = {
id: workingModelId,
displayName: workingModelId,
version: parseGeminiModelVersion(workingModelId) || 3,
tierBadge: '✓ 自動扶正主力',
score: 999
};
}
const healthyOthers = list.filter(m => m.id !== workingModelId && !(failedModelsSet && failedModelsSet.has(m.id)));
const failedOthers = list.filter(m => m.id !== workingModelId && failedModelsSet && failedModelsSet.has(m.id));
const reordered = [hitObj, ...healthyOthers, ...failedOthers].slice(0, 12);
cfg.detectedModels = reordered;
cfg.selectedModel = workingModelId;
cfg.fallbackModel = (reordered[1] && reordered[1].id) || workingModelId;
cfg.lastCheckedTs = Date.now();
saveGeminiConfig(cfg);
return oldPrimary;
}
function promoteWorkingGeminiModel(workingModelId, failedModelsSet) {
return promoteWorkingAiModel('gemini', workingModelId, failedModelsSet);
}
async function detectAndVerifyGeminiModels(apiKey, onProgress) {
const cleanKey = String(apiKey || '').trim();
if (!cleanKey) throw new Error('請輸入 Gemini API Key');
if (onProgress) onProgress('🔄 正在查詢帳號可用模型清單...');
const uniqueRanked = await fetchRankedGeminiModelsList(cleanKey);
if (!uniqueRanked.length) {
throw new Error('此 API Key 查無可用的 Gemini 文字生成模型');
}
let verifiedModel = '';
let verifiedMs = 0;
let lastErrMsg = '';
const testTargets = uniqueRanked.slice(0, 6);
for (const cand of testTargets) {
if (onProgress) onProgress(`🧪 快速實測模型：${cand.id}...`);
const t0 = performance.now();
try {
await callGeminiGenerateSingle(cleanKey, cand.id, '', '回覆 OK', {
useGrounding: false,
plainText: true,
maxOutputTokens: 64,
timeoutMs: 8000,
onStep: (msg) => { if (onProgress) onProgress(`🔄 ${msg}`); }
});
verifiedModel = cand.id;
verifiedMs = Math.round(performance.now() - t0);
break;
} catch (e) {
lastErrMsg = `${cand.id} (${e.message})`;
}
}
if (!verifiedModel) {
throw new Error(`模型清單可讀取，但實際生成全數失敗（常見原因：429 配額上限或模型回應過慢）。最後錯誤：${lastErrMsg.slice(0, 140)}`);
}
const fallback = (uniqueRanked.find(m => m.id !== verifiedModel) || uniqueRanked[0]).id;
const cfg = getGeminiConfig();
cfg.provider = 'gemini';
cfg.apiKey = cleanKey;
cfg.detectedModels = uniqueRanked.slice(0, 12);
cfg.selectedModel = verifiedModel;
cfg.fallbackModel = fallback;
cfg.lastCheckedTs = Date.now();
saveGeminiConfig(cfg);
clearGeminiQuotaCooldown();
return { cfg, verifiedModel, verifiedMs };
}
function extractGeminiRecommendations(rawText) {
const cleaned = String(rawText || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
const objStart = cleaned.indexOf('{');
const arrStart = cleaned.indexOf('[');
if (objStart !== -1 && (arrStart === -1 || objStart < arrStart)) {
const objEnd = cleaned.lastIndexOf('}');
if (objEnd > objStart) {
const parsedObj = JSON.parse(cleaned.slice(objStart, objEnd + 1));
if (parsedObj && Array.isArray(parsedObj.recommendations)) return parsedObj.recommendations;
}
}
if (arrStart !== -1) {
const arrEnd = cleaned.lastIndexOf(']');
if (arrEnd > arrStart) {
const parsedArr = JSON.parse(cleaned.slice(arrStart, arrEnd + 1));
if (Array.isArray(parsedArr)) return parsedArr;
}
}
throw new Error('模型回覆非合法 JSON 格式');
}
function mapCategoryStringToBadge(catStr, titleStr) {
const s = String(catStr || '');
if (s.includes('咖啡') || s.includes('茶館')) return { icon: '☕', label: '獨立咖啡・茶館', cls: 'rec-cat-cafe' };
if (s.includes('餐食') || s.includes('料理')) return { icon: '🍽️', label: '在地餐食・料理', cls: 'rec-cat-food' };
if (s.includes('酒吧') || s.includes('小酌')) return { icon: '🍺', label: '酒吧・精釀小酌', cls: 'rec-cat-bar' };
if (s.includes('甜點') || s.includes('烘焙') || s.includes('伴手')) return { icon: '🥐', label: '甜點・烘焙・伴手', cls: 'rec-cat-sweet' };
if (s.includes('宗教') || s.includes('聖地') || s.includes('神社') || s.includes('寺院')) return { icon: '⛩️', label: '宗教聖地・歷史古蹟', cls: 'rec-cat-shrine' };
if (s.includes('建築') || s.includes('博物館') || s.includes('街區')) return { icon: '🏛️', label: '建築・博物館・街區', cls: 'rec-cat-arch' };
if (s.includes('自然') || s.includes('庭園') || s.includes('展望') || s.includes('風景')) return { icon: '📸', label: '自然風景・庭園・展望', cls: 'rec-cat-view' };
return classifyEntityBadge(titleStr, s);
}
function buildGeminiCacheKey(ctx, coordsInfo, intent, ctxId) {
const aiInfo = getActiveAiInfo();
const activeCtx = ctxId !== undefined ? ctxId : aiContextFilter;
const gpTag = aiInfo.cfg.placesApiKey ? `gp_${aiInfo.cfg.placesTier || 'enterprise'}` : 'nogp';
return `${aiInfo.provider}|${gpTag}|${ctx.title || ''}|${coordsInfo.lat.toFixed(3)},${coordsInfo.lon.toFixed(3)}|${intent || '全部'}|${activeCtx || 'default'}`;
}
function lookupGeminiCacheForContext(ctx, coordsInfo, intent, ctxId) {
const key = buildGeminiCacheKey(ctx, coordsInfo, intent, ctxId);
const hit = geminiRespCache[key];
if (hit && Array.isArray(hit.items) && hit.items.length && (Date.now() - hit.ts < 30 * 60 * 1000)) {
return hit;
}
return null;
}
async function executeUnifiedAiJsonQuery(aiInfo, systemPrompt, userPrompt, parseFn, opts = {}) {
const langDir = (!opts.skipAutoLang && typeof getAiOutputLangDirective === 'function') ? getAiOutputLangDirective() : '';
if (langDir) {
systemPrompt = `${systemPrompt || ''}\n\n${langDir}`.trim();
}
const stepLog = typeof opts.onStep === 'function' ? opts.onStep : () => {};
const allowGrounding = Boolean(opts.allowGrounding);
const forceGrounding = Boolean(opts.forceGrounding);
const strictGrounding = Boolean(opts.strictGrounding);
const fastBrief = Boolean(opts.fastBrief);
const maxOutputTokens = opts.maxOutputTokens || 3200;
const abortSignal = opts.signal || null;
const provider = aiInfo.provider;
const deadPrefix = provider === 'openai' ? 'openai:' : '';
const candidateModels = buildResilientCandidateQueue(aiInfo, { fastBrief: fastBrief || forceGrounding });
const baseTimeoutMs = fastBrief ? 6500 : (forceGrounding ? 11000 : 9500);
const hedgeDelayMs = fastBrief ? 2200 : (forceGrounding ? 4200 : 3500);
let parsedResult = null;
let usedModel = candidateModels[0];
let hasGrounding = false;
let groundingSources = [];
let lastErr = null;
let hitQuotaCount = 0;
let hitGroundingQuotaCount = 0;
let hitHighDemandCount = 0;
let hitTimeoutCount = 0;
const failedModels = new Set();
async function tryOneModel(modelId, tryGroundingFirst, localSignal) {
const shortName = shortModelDisplayName(modelId);
const effSignal = localSignal || abortSignal;
if (provider === 'openai') {
stepLog(`連線 ChatGPT · ${shortName}...`, 'active', failedModels.size > 0);
try {
const reply = await callOpenAiGenerateSingle(aiInfo.apiKey, modelId, systemPrompt, userPrompt, {
baseUrl: aiInfo.baseUrl,
maxOutputTokens,
timeoutMs: fastBrief ? 10000 : 14000,
onStep: stepLog,
signal: effSignal
});
const parsed = parseFn(reply.textOut);
rememberModelThinkingCap(deadPrefix + modelId, 'default');
stepLog(`ChatGPT · ${shortName} 回應完成`, 'ok', false);
return { modelId, parsed, hasGrounding: false, groundingSources: [] };
} catch (err) {
if (err && err.name === 'UserCancelled') throw err;
const errInfo = recordModelFailure(deadPrefix + modelId, err);
const reasonTag = errInfo.kind === 'timeout' ? '逾時' : (errInfo.kind === 'rate_limit' ? '配額 429' : `HTTP ${errInfo.status || 'ERR'}`);
stepLog(`ChatGPT · ${shortName} 失敗（${reasonTag}）→ 自動切換備援`, 'warn', true);
throw err;
}
}
const allowG = forceGrounding || (allowGrounding && tryGroundingFirst && Date.now() >= groundingCooldownUntilTs);
const modes = strictGrounding ? [true] : (allowG ? [true, false] : [false]);
let localErr = null;
for (let mIdx = 0; mIdx < modes.length; mIdx++) {
const useG = modes[mIdx];
stepLog(
useG ? `連線 Gemini · ${shortName}（聯網驗證）...` : `連線 Gemini · ${shortName}（極速模式）...`,
'active',
mIdx > 0 || failedModels.size > 0
);
try {
const reply = await callGeminiGenerateSingle(aiInfo.apiKey, modelId, systemPrompt, userPrompt, {
useGrounding: useG,
maxOutputTokens,
timeoutMs: useG ? (baseTimeoutMs + 1500) : baseTimeoutMs,
onStep: stepLog,
signal: effSignal
});
const parsed = parseFn(reply.textOut);
stepLog(`Gemini · ${shortName} 完成`, 'ok', false);
return { modelId, parsed, hasGrounding: reply.hasGrounding, groundingSources: reply.groundingSources || [] };
} catch (err) {
if (err && err.name === 'UserCancelled') throw err;
localErr = err;
const errInfo = classifyAiError(err);
if (useG && (errInfo.kind === 'rate_limit' || errInfo.kind === 'limit_zero' || errInfo.status === 400)) {
if (!strictGrounding) {
setGroundingCooldown(24 * 60 * 60 * 1000);
stepLog(`聯網查詢受限 (${errInfo.status || 'ERR'}) → 自動改用極速純模型模式`, 'warn', true);
continue;
}
if (errInfo.kind === 'limit_zero') {
recordModelFailure(modelId, err);
} else {
hitGroundingQuotaCount++;
err.isGroundingQuota = true;
}
stepLog(`Gemini · ${shortName} 聯網額度受限 (429)`, 'warn', true);
throw err;
}
recordModelFailure(modelId, err);
const tagMap = {
limit_zero: '免費層無額度 (limit:0)，已自動剔除',
not_found: '模型已下線 (404)，已自動剔除',
high_demand: 'Google 尖峰忙碌 (503)，冷卻 3 分鐘',
timeout: `超過 ${Math.round(baseTimeoutMs / 1000)}s 無回應，切換極速模型`,
rate_limit: '此模型達速率上限 (429)，切換備援'
};
const reasonTag = tagMap[errInfo.kind] || `HTTP ${errInfo.status || 'ERR'}`;
stepLog(`Gemini · ${shortName}：${reasonTag}`, 'warn', true);
throw err;
}
}
throw localErr || new Error('模型請求失敗');
}
async function runHedgedPrimaryPair(primaryId, hedgeId) {
const ctrlA = new AbortController();
const ctrlB = new AbortController();
const onParentAbort = () => { try { ctrlA.abort(); } catch (e) {} try { ctrlB.abort(); } catch (e) {} };
if (abortSignal) abortSignal.addEventListener('abort', onParentAbort, { once: true });
return new Promise((resolve, reject) => {
let settled = false;
let pending = 1;
let hedgeLaunched = false;
let lastPairErr = null;
let hedgeTimer = null;
const cleanup = () => {
if (hedgeTimer) { clearTimeout(hedgeTimer); hedgeTimer = null; }
if (abortSignal) abortSignal.removeEventListener('abort', onParentAbort);
};
const finishWin = (res, loserCtrl, loserId) => {
if (settled) return;
settled = true;
cleanup();
try { loserCtrl.abort(); } catch (e) {}
if (loserId && loserId !== res.modelId && hedgeLaunched) {
const prev = geminiModelCaps[deadPrefix + loserId] || {};
geminiModelCaps[deadPrefix + loserId] = { ...prev, cooldownUntil: Date.now() + 90 * 1000, failReason: 'slow', ts: Date.now() };
saveGeminiModelCaps();
}
resolve(res);
};
const onBranchFail = (err, failedId) => {
if (settled) return;
if (err && err.name === 'UserCancelled' && abortSignal && abortSignal.aborted) {
settled = true;
cleanup();
reject(err);
return;
}
failedModels.add(failedId);
lastPairErr = err;
const cInfo = classifyAiError(err);
if (cInfo.kind === 'rate_limit') hitQuotaCount++;
if (cInfo.kind === 'high_demand') hitHighDemandCount++;
if (cInfo.kind === 'timeout') hitTimeoutCount++;
if (!hedgeLaunched && hedgeId && cInfo.kind !== 'auth') {
launchHedge(true);
}
pending--;
if (pending <= 0) {
settled = true;
cleanup();
reject(lastPairErr || new Error('首組模型皆無法回應'));
}
};
const launchHedge = (immediate = false) => {
if (settled || hedgeLaunched || !hedgeId) return;
hedgeLaunched = true;
if (hedgeTimer) { clearTimeout(hedgeTimer); hedgeTimer = null; }
pending++;
if (!immediate) {
stepLog(`${shortModelDisplayName(primaryId)} 較慢 → 同步啟動 ${shortModelDisplayName(hedgeId)} 競速加速...`, 'warn', true);
}
tryOneModel(hedgeId, forceGrounding, ctrlB.signal)
.then(res => finishWin(res, ctrlA, primaryId))
.catch(err => onBranchFail(err, hedgeId));
};
if (hedgeId) {
hedgeTimer = setTimeout(() => launchHedge(false), hedgeDelayMs);
}
tryOneModel(primaryId, forceGrounding || !fastBrief, ctrlA.signal)
.then(res => finishWin(res, ctrlB, hedgeId))
.catch(err => onBranchFail(err, primaryId));
});
}
let startIdx = 0;
if (candidateModels.length >= 2) {
const liteIdx = candidateModels.findIndex((id, idx) => idx > 0 && /lite/i.test(id));
const hedgeIdx = liteIdx > 0 ? liteIdx : 1;
const primaryId = candidateModels[0];
const hedgeId = candidateModels[hedgeIdx];
try {
const win = await runHedgedPrimaryPair(primaryId, hedgeId);
parsedResult = win.parsed;
hasGrounding = win.hasGrounding;
groundingSources = win.groundingSources || [];
usedModel = win.modelId;
} catch (err) {
if (err && err.name === 'UserCancelled') throw err;
lastErr = err;
}
startIdx = 1;
}
if (!parsedResult && lastErr?.status !== 401 && !(strictGrounding && hitGroundingQuotaCount >= 2)) {
for (let i = startIdx; i < candidateModels.length; i++) {
if (strictGrounding && hitGroundingQuotaCount >= 2) break;
const mId = candidateModels[i];
if (failedModels.has(mId)) continue;
try {
const out = await tryOneModel(mId, false);
parsedResult = out.parsed;
hasGrounding = out.hasGrounding;
groundingSources = out.groundingSources || [];
usedModel = mId;
break;
} catch (err) {
if (err && err.name === 'UserCancelled') throw err;
lastErr = err;
failedModels.add(mId);
const cInfo = classifyAiError(err);
if (cInfo.kind === 'rate_limit') hitQuotaCount++;
if (cInfo.kind === 'high_demand') hitHighDemandCount++;
if (cInfo.kind === 'timeout') hitTimeoutCount++;
if (cInfo.kind === 'auth') break;
}
}
}
if (!parsedResult && lastErr?.status !== 401 && !(strictGrounding && hitGroundingQuotaCount > 0) && (Date.now() - lastAutoRescanTs > GEMINI_AUTORESCAN_MIN_INTERVAL_MS)) {
lastAutoRescanTs = Date.now();
try {
stepLog(`現有候選皆異常 → 自動重掃 ${aiInfo.label} 可用模型...`, 'warn', true);
const freshList = provider === 'openai'
? await fetchRankedOpenAiModelsList(aiInfo.apiKey, aiInfo.baseUrl)
: await fetchRankedGeminiModelsList(aiInfo.apiKey);
if (freshList.length) {
const cfgNow = getGeminiConfig();
if (provider === 'openai') {
cfgNow.openaiDetectedModels = freshList.slice(0, 12);
cfgNow.openaiLastCheckedTs = Date.now();
} else {
cfgNow.detectedModels = freshList.slice(0, 12);
cfgNow.lastCheckedTs = Date.now();
}
saveGeminiConfig(cfgNow);
const untried = freshList
.map(m => m.id)
.filter(id => !failedModels.has(id) && !isModelMarkedDead(deadPrefix + id))
.slice(0, 2);
for (const newId of untried) {
try {
const out = await tryOneModel(newId, false);
parsedResult = out.parsed;
hasGrounding = out.hasGrounding;
groundingSources = out.groundingSources || [];
usedModel = newId;
break;
} catch (err2) {
if (err2 && err2.name === 'UserCancelled') throw err2;
lastErr = err2;
failedModels.add(newId);
}
}
}
} catch (rescanErr) {}
}
if (!parsedResult && !opts._isCrossFailover && !strictGrounding) {
const cfgNow = getGeminiConfig();
const altProvider = provider === 'gemini' ? 'openai' : 'gemini';
const altHasKey = altProvider === 'openai' ? Boolean(cfgNow.openaiKey) : Boolean(cfgNow.apiKey);
if (altHasKey) {
stepLog(`${aiInfo.label} 目前全面忙碌 → 自動切往 ${altProvider === 'openai' ? 'ChatGPT' : 'Gemini'} 救援...`, 'warn', true);
const altInfo = getActiveAiInfo({ ...cfgNow, provider: altProvider });
try {
return await executeUnifiedAiJsonQuery(altInfo, systemPrompt, userPrompt, parseFn, {
...opts,
_isCrossFailover: true
});
} catch (altErr) {
if (altErr && altErr.name === 'UserCancelled') throw altErr;
}
}
}
if (!parsedResult) {
if (strictGrounding && hitGroundingQuotaCount > 0) {
setGroundingCooldown(24 * 60 * 60 * 1000);
const gErr = new Error('此免費 API Key 未開放 Google 聯網搜尋配額 (429)');
gErr.status = 429;
gErr.isGroundingQuota = true;
throw gErr;
}
if (hitHighDemandCount > 0 || hitTimeoutCount > 0) {
throw new Error(`${aiInfo.fullLabel} 伺服器目前尖峰忙碌（503 / 逾時），已自動冷卻異常節點，請稍候重試或使用下方 Google 搜尋。`);
}
if (hitQuotaCount > 0 && hitQuotaCount >= failedModels.size) {
geminiQuotaCooldown = { untilTs: Date.now() + 45000, reason: '429 QUOTA' };
try { localStorage.setItem(GEMINI_QUOTA_COOLDOWN_KEY, JSON.stringify(geminiQuotaCooldown)); } catch (e) {}
throw new Error(`${aiInfo.fullLabel} 可用模型達速率上限 (429)，已冷卻 45 秒；可先用下方 Google 搜尋或於設定綁定備援引擎。`);
}
throw lastErr || new Error(`${aiInfo.fullLabel} 候選模型皆無法回應，請稍後重試`);
}
const promotedFrom = promoteWorkingAiModel(provider, usedModel, failedModels);
if (promotedFrom) {
showNativeToast(`🛡️ 已自動切換至高速穩定模型：${shortModelDisplayName(usedModel)}`);
renderLogistics((globalData && globalData.logistics) || { items: [], alerts: [] });
}
return { parsedResult, usedModel, hasGrounding, groundingSources, promotedFrom, provider };
}
const GPLACES_CACHE_KEY = 'trip_gplaces_cache_v2';
const GPLACES_USAGE_KEY = 'trip_gplaces_usage_v1';
const GPLACES_DISMISSED_KEY_PREFIX = 'trip_gplaces_dismissed_v1_';
const GPLACES_SPATIAL_REUSE_METERS = 400;
const GPLACES_MAX_ZONES = 35;
const GPLACES_FIELDMASK_PRO = [
'places.id',
'places.displayName',
'places.shortFormattedAddress',
'places.formattedAddress',
'places.location',
'places.googleMapsUri',
'places.primaryType',
'places.primaryTypeDisplayName',
'places.businessStatus',
'places.types'
].join(',');
const GPLACES_FIELDMASK_ENTERPRISE = GPLACES_FIELDMASK_PRO + ',' + [
'places.rating',
'places.userRatingCount',
'places.currentOpeningHours',
'places.priceLevel',
'places.priceRange',
'places.websiteUri'
].join(',');
const GPLACES_GENERIC_CHAIN_RE = /7-?eleven|セブン-?イレブン|ローソン|lawson|familymart|ファミリーマート|ミニストップ|ministop|mcdonald|マクドナルド|burger\s*king|バーガーキング|kfc|ケンタッキー|subway|サブウェイ|yoshinoya|吉野家|matsuya|松屋|sukiya|すき家|saizeriya|サイゼリヤ|gusto|ガスト|starbucks|スターバックス|doutor|ドトール|tully|タリーズ/i;
let gplacesCache = {};
function loadGplacesCache() {
try {
const raw = TCStorage.getJson(GPLACES_CACHE_KEY, {}) || {};
const now = Date.now();
let pruned = false;
Object.keys(raw).forEach(k => {
const entry = raw[k];
if (!entry || !Array.isArray(entry.places) || (entry.expiresAt && entry.expiresAt < now)) {
delete raw[k];
pruned = true;
}
});
gplacesCache = raw;
if (pruned) saveGplacesCache();
} catch (e) {
gplacesCache = {};
}
}
loadGplacesCache();
function getTripPlacesCacheExpireTs() {
const now = Date.now();
const fallback = now + 14 * 24 * 60 * 60 * 1000;
const days = (globalData && Array.isArray(globalData.itinerary)) ? globalData.itinerary : [];
let maxDateMs = 0;
days.forEach(d => {
if (!d || !d.date_full) return;
const parts = String(d.date_full).split('-').map(Number);
if (parts.length === 3 && !parts.some(isNaN)) {
const ms = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59).getTime();
if (ms > maxDateMs) maxDateMs = ms;
}
});
if (maxDateMs > 0) {
const tripEndPlus14 = maxDateMs + 14 * 24 * 60 * 60 * 1000;
return Math.max(tripEndPlus14, fallback);
}
return fallback;
}
function formatShortDateFromTs(ts) {
if (!ts) return '';
const d = new Date(ts);
if (isNaN(d.getTime())) return '';
return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function slimGooglePlaceForCache(p) {
if (!p) return null;
if (p._slim) return p;
const status = String(p.businessStatus || 'OPERATIONAL').toUpperCase();
if (status === 'CLOSED_PERMANENTLY' || status === 'CLOSED_TEMPORARILY') return null;
const name = String(p.displayName && p.displayName.text || p.n || '').trim();
if (!name) return null;
const lat = p.location && typeof p.location.latitude === 'number' ? Math.round(p.location.latitude * 1e5) / 1e5 : (typeof p.lat === 'number' ? p.lat : null);
const lon = p.location && typeof p.location.longitude === 'number' ? Math.round(p.location.longitude * 1e5) / 1e5 : (typeof p.lon === 'number' ? p.lon : null);
const tripCur = (globalData && globalData.trip_meta && globalData.trip_meta.currency) || '';
const pr = formatGooglePriceRange(p, tripCur);
const wd = Array.isArray(p.currentOpeningHours && p.currentOpeningHours.weekdayDescriptions)
? p.currentOpeningHours.weekdayDescriptions.slice(0, 7)
: (Array.isArray(p.wd) ? p.wd.slice(0, 7) : []);
return {
_slim: 1,
id: String(p.id || name.toLowerCase()),
n: name,
a: String(p.shortFormattedAddress || p.formattedAddress || p.a || '').trim().slice(0, 80),
lat,
lon,
uri: /^https?:\/\//i.test(String(p.googleMapsUri || p.uri || '')) ? String(p.googleMapsUri || p.uri) : '',
pt: String(p.primaryType || p.pt || '').trim(),
ptd: String((p.primaryTypeDisplayName && p.primaryTypeDisplayName.text) || p.ptd || '').trim().slice(0, 24),
r: typeof p.rating === 'number' ? Math.round(p.rating * 10) / 10 : (typeof p.r === 'number' ? p.r : null),
rc: typeof p.userRatingCount === 'number' ? p.userRatingCount : (typeof p.rc === 'number' ? p.rc : 0),
pr: pr || String(p.pr || ''),
wd,
web: /^https?:\/\//i.test(String(p.websiteUri || p.web || '')) ? String(p.websiteUri || p.web) : '',
t: Array.isArray(p.types) ? p.types.slice(0, 4) : (Array.isArray(p.t) ? p.t.slice(0, 4) : [])
};
}
function saveGplacesCache() {
const pruneToMax = (maxZones) => {
const keys = Object.keys(gplacesCache);
if (keys.length > maxZones) {
keys.sort((a, b) => (gplacesCache[a]?.ts || 0) - (gplacesCache[b]?.ts || 0))
.slice(0, keys.length - maxZones)
.forEach(k => delete gplacesCache[k]);
}
};
pruneToMax(GPLACES_MAX_ZONES);
for (let attempt = 0; attempt < 3; attempt++) {
try {
TCStorage.setJson(GPLACES_CACHE_KEY, gplacesCache);
return;
} catch (e) {
const keys = Object.keys(gplacesCache);
if (keys.length <= 2) return;
pruneToMax(Math.max(2, Math.floor(keys.length * 0.65)));
}
}
}
function getGplacesCacheStats() {
let bytes = 0;
let zoneCount = 0;
const uniqueIds = new Set();
let maxExp = 0;
try {
const rawStr = localStorage.getItem(GPLACES_CACHE_KEY) || '{}';
bytes = rawStr.length * 2;
} catch (e) {}
const now = Date.now();
Object.values(gplacesCache).forEach(entry => {
if (!entry || !Array.isArray(entry.places) || (entry.expiresAt && entry.expiresAt < now)) return;
zoneCount++;
if (entry.expiresAt && entry.expiresAt > maxExp) maxExp = entry.expiresAt;
entry.places.forEach(p => { if (p && p.id) uniqueIds.add(p.id); });
});
return {
kb: Math.max(1, Math.round(bytes / 1024)),
zoneCount,
placeCount: uniqueIds.size,
expireDateStr: maxExp ? formatShortDateFromTs(maxExp) : formatShortDateFromTs(getTripPlacesCacheExpireTs())
};
}
function getRadarDismissedIds() {
try {
return JSON.parse(localStorage.getItem(GPLACES_DISMISSED_KEY_PREFIX + (currentTripId || 'default')) || '[]') || [];
} catch (e) { return []; }
}
function saveRadarDismissedIds(list) {
try {
localStorage.setItem(GPLACES_DISMISSED_KEY_PREFIX + (currentTripId || 'default'), JSON.stringify((list || []).slice(-200)));
} catch (e) {}
}
function getGplacesUsage() {
const now = new Date();
const curMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const curDay = getLocalTodayIso();
let u = { month: curMonth, day: curDay, nearbyMonth: 0, textMonth: 0, nearbyDay: 0, textDay: 0 };
try {
const saved = JSON.parse(localStorage.getItem(GPLACES_USAGE_KEY) || 'null');
if (saved && typeof saved === 'object') {
if (saved.month === curMonth) {
u.nearbyMonth = Number(saved.nearbyMonth) || 0;
u.textMonth = Number(saved.textMonth) || 0;
}
if (saved.day === curDay) {
u.nearbyDay = Number(saved.nearbyDay) || 0;
u.textDay = Number(saved.textDay) || 0;
}
}
} catch (e) {}
return u;
}
function recordGplacesUsage(skuKind) {
const u = getGplacesUsage();
if (skuKind === 'text') {
u.textMonth += 1;
u.textDay += 1;
} else {
u.nearbyMonth += 1;
u.nearbyDay += 1;
}
try { localStorage.setItem(GPLACES_USAGE_KEY, JSON.stringify(u)); } catch (e) {}
return u;
}
function checkGplacesDailySoftGuard(cfg) {
const limit = Number(cfg && cfg.placesDailyGuard);
if (!limit || limit <= 0) return null;
const u = getGplacesUsage();
const todayTotal = u.nearbyDay + u.textDay;
if (todayTotal >= limit) {
const err = new Error(`PLACES_DAILY_GUARD:${todayTotal}/${limit}`);
err.code = 'PLACES_DAILY_GUARD';
err.todayTotal = todayTotal;
err.dailyLimit = limit;
return err;
}
return null;
}
function getGplacesFieldMask(tier) {
return tier === 'pro' ? GPLACES_FIELDMASK_PRO : GPLACES_FIELDMASK_ENTERPRISE;
}
function getGplacesIncludedTypes(intent) {
if (intent === '精品咖啡') return ['cafe', 'coffee_shop', 'bakery'];
if (intent === '在地美食') return ['restaurant'];
if (intent === '酒吧小酌') return ['bar', 'pub', 'wine_bar'];
if (intent === '景點建築') return ['tourist_attraction', 'museum', 'art_gallery', 'park', 'historical_landmark'];
return ['restaurant', 'cafe', 'coffee_shop', 'bar', 'bakery', 'museum', 'tourist_attraction'];
}
const INTEREST_TO_PLACES_TYPES = {
'街頭小吃／市集美食': ['restaurant', 'meal_takeaway', 'market'],
'職人料理／口碑名店': ['restaurant'],
'精品咖啡／茶館': ['coffee_shop', 'cafe', 'tea_house'],
'甜點／烘焙／伴手': ['bakery', 'dessert_shop', 'ice_cream_shop'],
'酒吧／餐酒館／微醺': ['bar', 'wine_bar', 'pub'],
'逛街購物／市集／古著': ['shopping_mall', 'market', 'clothing_store', 'gift_shop'],
'建築／美術館／古蹟': ['museum', 'art_gallery', 'historical_landmark'],
'自然風景／海景／步道': ['park', 'garden', 'hiking_area', 'tourist_attraction'],
'樂園／體驗活動': ['tourist_attraction', 'amusement_park'],
'療癒放鬆／SPA／海灘': ['spa', 'park'],
'獨立書店／唱片／潮流次文化': ['book_store', 'art_gallery', 'gift_shop']
};
function derivePlacesSearchRecipe(prof, intent, coordsInfo) {
const p = prof || getUserTasteProfile();
let rankPreference = 'POPULARITY';
let discoveryLabel = '名店口碑優先';
if (p.discoveryStyle === 'gems') {
rankPreference = 'DISTANCE';
discoveryLabel = '探店潛力股（DISTANCE）';
} else if (p.discoveryStyle === 'popular') {
rankPreference = 'POPULARITY';
discoveryLabel = '經典名店派（POPULARITY）';
} else if (p.discoveryStyle === 'balanced') {
rankPreference = (p.walkStyle === 'save_energy' || p.tripPace === 'packed') ? 'DISTANCE' : 'POPULARITY';
discoveryLabel = rankPreference === 'DISTANCE' ? '均衡順路（DISTANCE）' : '均衡混搭（POPULARITY）';
} else if (p.queueTolerance === 'no_queue' && (p.customAvoids || []).includes('避開觀光團打卡店')) {
rankPreference = 'DISTANCE';
discoveryLabel = '反觀光團探店（DISTANCE）';
}
let radius = 1000.0;
if (coordsInfo && coordsInfo.mode === 'bike') {
radius = 2600.0;
} else if (p.walkStyle === 'save_energy' || p.tripPace === 'packed') {
radius = 550.0;
} else if (p.walkStyle === 'love_walk' || p.tripPace === 'slow') {
radius = 1300.0;
} else {
radius = 900.0;
}
if (rankPreference === 'DISTANCE' && (!coordsInfo || coordsInfo.mode !== 'bike')) {
radius = Math.min(radius, 950.0);
}
let includedPrimaryTypes = [];
if (intent && intent !== '全部') {
includedPrimaryTypes = getGplacesIncludedTypes(intent).slice();
} else if (Array.isArray(p.interests) && p.interests.length) {
const set = new Set();
p.interests.forEach(intId => {
(INTEREST_TO_PLACES_TYPES[intId] || []).forEach(t => set.add(t));
});
includedPrimaryTypes = Array.from(set).slice(0, 12);
}
if (!includedPrimaryTypes.length) {
includedPrimaryTypes = getGplacesIncludedTypes('全部');
}
const excludedSet = new Set(['gas_station', 'car_dealer', 'convenience_store']);
if ((p.customAvoids || []).includes('避開連鎖速食')) {
excludedSet.add('fast_food_restaurant');
}
if ((p.customAvoids || []).includes('下雨室內優先')) {
excludedSet.add('hiking_area');
}
const incSet = new Set(includedPrimaryTypes);
const excludedPrimaryTypes = Array.from(excludedSet).filter(t => !incSet.has(t));
const recipeHash = `${rankPreference === 'DISTANCE' ? 'DIST' : 'POP'}_r${Math.round(radius)}_${includedPrimaryTypes.slice(0, 4).join('-')}`;
return {
rankPreference,
radius,
includedPrimaryTypes,
excludedPrimaryTypes,
discoveryLabel,
recipeHash
};
}
function formatGooglePriceRange(placeObj, currencyCode) {
if (placeObj && placeObj.priceRange) {
const sp = placeObj.priceRange.startPrice;
const ep = placeObj.priceRange.endPrice;
const cCode = (sp && sp.currencyCode) || (ep && ep.currencyCode) || currencyCode || '';
const sym = CURRENCY_SYM_MAP[String(cCode).toLowerCase()] || (cCode ? `${cCode} ` : '');
const sUnits = sp && sp.units ? Number(sp.units) : 0;
const eUnits = ep && ep.units ? Number(ep.units) : 0;
if (sUnits > 0 && eUnits > 0) return `${sym}${sUnits.toLocaleString()}–${eUnits.toLocaleString()}`;
if (sUnits > 0) return `${sym}${sUnits.toLocaleString()} 起`;
if (eUnits > 0) return `${sym}${eUnits.toLocaleString()} 以內`;
}
const lvl = String((placeObj && placeObj.priceLevel) || '');
const lvlMap = {
PRICE_LEVEL_FREE: '免費',
PRICE_LEVEL_INEXPENSIVE: '平價消費 ($)',
PRICE_LEVEL_MODERATE: '中等價位 ($$)',
PRICE_LEVEL_EXPENSIVE: '中高價位 ($$$)',
PRICE_LEVEL_VERY_EXPENSIVE: '精緻高價 ($$$$)'
};
return lvlMap[lvl] || '';
}
function parseTimeTokenToMins(hStr, mStr, ampmStr) {
let h = parseInt(hStr, 10);
const m = parseInt(mStr, 10);
if (isNaN(h) || isNaN(m)) return null;
const ap = String(ampmStr || '').toUpperCase();
if (ap === 'PM' || ap === '下午' || ap === '晚上') {
if (h < 12) h += 12;
} else if (ap === 'AM' || ap === '上午' || ap === '清晨' || ap === '凌晨') {
if (h === 12) h = 0;
}
return h * 60 + m;
}
function computeRealtimeOpenStatusFromWeekdays(wdArr, destNow) {
if (!Array.isArray(wdArr) || wdArr.length !== 7) return { openNow: null, hoursText: '', closingMinsLeft: null };
const wdIdx = (destNow && typeof destNow.wdIdx === 'number') ? destNow.wdIdx : new Date().getDay();
const nowMins = (destNow && typeof destNow.mins === 'number') ? destNow.mins : (new Date().getHours() * 60 + new Date().getMinutes());
const gIdx = (wdIdx + 6) % 7;
const rawLine = String(wdArr[gIdx] || '').trim();
const hoursText = rawLine.replace(/^[^:：]+[:：]\s*/, '').trim();
if (!hoursText) return { openNow: null, hoursText: '', closingMinsLeft: null };
if (/24\s*小時|24\s*hours/i.test(hoursText)) return { openNow: true, hoursText, closingMinsLeft: 999 };
if (/休息|公休|closed/i.test(hoursText)) return { openNow: false, hoursText, closingMinsLeft: 0 };
const segs = hoursText.split(/[,，、]/);
let parsedAny = false;
for (const seg of segs) {
const m = seg.match(/(上午|下午|晚上|清晨|凌晨)?\s*(\d{1,2}):(\d{2})\s*(AM|PM)?\s*[-–—~～至]\s*(上午|下午|晚上|清晨|凌晨)?\s*(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
if (!m) continue;
parsedAny = true;
const startM = parseTimeTokenToMins(m[2], m[3], m[1] || m[4]);
let endM = parseTimeTokenToMins(m[6], m[7], m[5] || m[8] || (m[4] && !m[8] ? m[4] : ''));
if (startM === null || endM === null) continue;
if (endM <= startM) endM += 1440;
const adjNow = (nowMins < startM && endM > 1440) ? nowMins + 1440 : nowMins;
if (adjNow >= startM && adjNow <= endM) {
return { openNow: true, hoursText, closingMinsLeft: Math.max(0, endM - adjNow) };
}
}
return { openNow: parsedAny ? false : null, hoursText, closingMinsLeft: null };
}
function extractTodayOpeningHoursFromGoogle(placeObj, destNow) {
const wd = Array.isArray(placeObj && placeObj.wd)
? placeObj.wd
: (Array.isArray(placeObj && placeObj.currentOpeningHours && placeObj.currentOpeningHours.weekdayDescriptions)
? placeObj.currentOpeningHours.weekdayDescriptions
: []);
if (wd.length === 7) {
return computeRealtimeOpenStatusFromWeekdays(wd, destNow);
}
const oh = placeObj && placeObj.currentOpeningHours;
if (oh && typeof oh.openNow === 'boolean') return { openNow: oh.openNow, hoursText: '', closingMinsLeft: null };
return { openNow: null, hoursText: '', closingMinsLeft: null };
}
function mapGooglePrimaryTypeToCategoryZh(primaryType, typesArr = []) {
const p = String(primaryType || '').toLowerCase();
const all = [p, ...(Array.isArray(typesArr) ? typesArr.map(t => String(t || '').toLowerCase()) : [])];
if (all.some(t => /coffee|cafe|tea_house/.test(t))) return '獨立咖啡・茶館';
if (all.some(t => /bakery|pastry|dessert|ice_cream|confectionery/.test(t))) return '甜點・烘焙・伴手';
if (all.some(t => /^(bar|pub|wine_bar|night_club|brewery)$/.test(t))) return '酒吧・精釀小酌';
if (all.some(t => /church|shrine|temple|mosque|place_of_worship/.test(t))) return '宗教聖地・歷史古蹟';
if (all.some(t => /museum|art_gallery|historical_landmark|library|book_store/.test(t))) return '建築・博物館・街區';
if (all.some(t => /park|garden|viewpoint|tourist_attraction|spa|hiking/.test(t))) return '自然風景・庭園・展望';
return '在地餐食・料理';
}
function matchesIntentByCategory(catLabel, intent) {
if (!intent || intent === '全部') return true;
if (intent === '精品咖啡') return catLabel.includes('咖啡') || catLabel.includes('甜點');
if (intent === '在地美食') return catLabel.includes('餐食') || catLabel.includes('甜點');
if (intent === '酒吧小酌') return catLabel.includes('酒吧');
if (intent === '景點建築') return catLabel.includes('建築') || catLabel.includes('宗教') || catLabel.includes('自然');
return true;
}
function translateGooglePlacesError(status, rawMsg) {
const msg = String(rawMsg || '');
if (/API_KEY_HTTP_REFERRER_BLOCKED|referer|referrer/i.test(msg)) {
return `HTTP 網域限制阻擋 (${status})：請至 Google Cloud 將目前網址（${window.location.origin}/*）加入此 Key 的 Website restrictions 白名單。`;
}
if (/SERVICE_DISABLED|has not been used|not enabled|Places API \(New\)/i.test(msg)) {
return `尚未啟用 Places API (New) (${status})：請至 Google Cloud 啟用「Places API (New)」（注意不是舊版 Places API）。`;
}
if (/BILLING|billing/i.test(msg)) {
return `尚未啟用帳單 (${status})：Google Places 免費額度需先在專案連結帳單帳戶（記得同步設每日配額上限鎖死 $0）。`;
}
if (/API_KEY_INVALID|invalid api key/i.test(msg)) {
return `API Key 格式或金鑰無效 (${status})，請確認沒有多複製空白字元。`;
}
if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
return `已達 Google Cloud 配額上限 (429)：你的每日 $0 保護上限已生效，明天自動恢復（可先點下方 Google Maps 雷達）。`;
}
return `Google Places API 錯誤 (HTTP ${status || 'ERR'})：${msg.slice(0, 140)}`;
}
function isIndoorPlaceType(catLabel, typesArr = []) {
const tStr = `${catLabel} ${(typesArr || []).join(' ')}`.toLowerCase();
if (/park|garden|hiking|viewpoint|beach|自然風景|步道/.test(tStr)) return false;
return true;
}
function evaluateLocalPlaceSignals(p, catLabel, openInfo, prof, weatherData, destNow) {
const R = typeof p.r === 'number' ? p.r : null;
const v = typeof p.rc === 'number' ? p.rc : 0;
const isGemMode = prof && prof.discoveryStyle === 'gems';
const bayesian = R !== null ? ((v * R + 30 * 4.1) / (v + 30)) : 4.0;
const diligencePoints = (Array.isArray(p.wd) && p.wd.length === 7 ? 1 : 0)
+ (p.web ? 1 : 0)
+ (p.pt && !/^establishment|point_of_interest$/i.test(p.pt) ? 1 : 0);
let reputationTag = '';
let reputationTone = '';
let algoScore = 50;
if (R !== null) {
if (R < 4.0 && v >= 800) {
reputationTag = '⚠️ 名氣大於評價';
reputationTone = 'warn';
algoScore -= 18;
} else if (R >= 4.6 && v >= 5 && v <= 45 && diligencePoints >= 2) {
reputationTag = `🌱 新開／潛力股（${v}則）`;
reputationTone = 'gem';
algoScore += isGemMode ? 32 : 12;
} else if (R >= 4.4 && v > 40 && v <= 300) {
reputationTag = '💎 在地低調實力';
reputationTone = 'gem';
algoScore += isGemMode ? 28 : 16;
} else if (R >= 4.3 && v >= 1000) {
reputationTag = (prof && prof.queueTolerance === 'no_queue') ? '🔥 超人氣名店（尖峰易候位）' : '🔥 超人氣口碑名店';
reputationTone = (prof && prof.queueTolerance === 'no_queue') ? 'warn' : 'hot';
algoScore += isGemMode ? -6 : 22;
if (prof && prof.queueTolerance === 'no_queue') algoScore -= 10;
} else {
algoScore += (bayesian - 3.8) * 24;
}
}
let closingAlert = '';
if (openInfo.openNow === true) {
if (typeof openInfo.closingMinsLeft === 'number' && openInfo.closingMinsLeft <= 45) {
closingAlert = `⏳ 距打烊／午休僅剩 ${openInfo.closingMinsLeft} 分`;
algoScore -= 16;
} else {
algoScore += 18;
}
} else if (openInfo.openNow === false) {
algoScore -= 24;
}
let weatherTag = '';
if (weatherData) {
const indoor = isIndoorPlaceType(catLabel, p.t);
if (typeof weatherData.rainProb === 'number' && weatherData.rainProb >= 50) {
if (indoor) {
weatherTag = '☔ 室內避雨佳';
algoScore += 12;
} else {
algoScore -= 16;
}
} else if (weatherData.sunset && destNow && typeof destNow.mins === 'number') {
const sm = String(weatherData.sunset).match(/(\d{1,2}):(\d{2})/);
if (sm) {
const sunsetM = parseInt(sm[1], 10) * 60 + parseInt(sm[2], 10);
const diffToSunset = sunsetM - destNow.mins;
if (diffToSunset >= -15 && diffToSunset <= 75 && /自然風景|庭園|展望|酒吧/.test(catLabel)) {
weatherTag = '🌇 日落黃金窗';
algoScore += 14;
}
}
}
}
return { bayesian: Math.round(bayesian * 100) / 100, reputationTag, reputationTone, closingAlert, weatherTag, algoScore, diligencePoints };
}
function normalizeGooglePlacesList(rawPlaces, coordsInfo, ctxPillId, excludedList = [], destNow = null, intentFilter = '全部') {
const exclLower = excludedList.map(s => String(s || '').toLowerCase().trim()).filter(s => s.length >= 2);
const prof = getUserTasteProfile();
const seenIds = new Set();
const parsed = [];
(rawPlaces || []).forEach(rawP => {
const p = rawP && rawP._slim ? rawP : slimGooglePlaceForCache(rawP);
if (!p || !p.n) return;
if (seenIds.has(p.id)) return;
seenIds.add(p.id);
const normName = p.n.toLowerCase().replace(/[\s・\-—（）()]/g, '');
if (exclLower.some(ex => {
const exNorm = ex.replace(/[\s・\-—（）()]/g, '');
return exNorm.length >= 3 && (normName.includes(exNorm) || exNorm.includes(normName));
})) return;
const catLabel = mapGooglePrimaryTypeToCategoryZh(p.pt, p.t);
if (intentFilter && intentFilter !== '全部' && !matchesIntentByCategory(catLabel, intentFilter)) return;
const lat = typeof p.lat === 'number' ? p.lat : NaN;
const lon = typeof p.lon === 'number' ? p.lon : NaN;
const dist = (!isNaN(lat) && !isNaN(lon) && coordsInfo && typeof coordsInfo.lat === 'number')
? calcHaversineMeters(coordsInfo.lat, coordsInfo.lon, lat, lon)
: null;
const rating = typeof p.r === 'number' ? p.r : null;
const ratingCount = typeof p.rc === 'number' ? p.rc : 0;
const openInfo = extractTodayOpeningHoursFromGoogle(p, destNow);
const sig = evaluateLocalPlaceSignals(p, catLabel, openInfo, prof, lastLiveWeather, destNow);
const priceRange = p.pr || '';
const isChain = GPLACES_GENERIC_CHAIN_RE.test(p.n);
const etaText = dist ? formatDistanceAndEta(dist, (coordsInfo && coordsInfo.mode) || 'walk') : '';
const mapsUri = p.uri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.n} ${(coordsInfo && coordsInfo.city) || ''}`.trim())}`;
let score = sig.algoScore;
if (isChain) score -= 48;
if (dist !== null) {
const walkPenaltyDiv = prof.walkStyle === 'save_energy' ? 45 : (prof.walkStyle === 'love_walk' ? 120 : 75);
score += Math.max(-24, 22 - Math.round(dist / walkPenaltyDiv));
if (ctxPillId === 'quick40') {
if (dist <= 450) score += 34;
else if (dist > 850) score -= 25;
}
}
if (ctxPillId === 'late' && openInfo.openNow === true) score += 20;
parsed.push({
placeId: p.id,
name: p.n,
category: catLabel,
typeDisplay: p.ptd || '',
shortAddr: p.a || '',
lat: !isNaN(lat) ? lat : (coordsInfo ? coordsInfo.lat : 0),
lon: !isNaN(lon) ? lon : (coordsInfo ? coordsInfo.lon : 0),
distMeters: dist || 0,
realEtaLabel: etaText,
rating,
ratingCount,
openNow: openInfo.openNow,
closingMinsLeft: openInfo.closingMinsLeft,
hoursText: openInfo.hoursText,
priceRange,
websiteUri: p.web || '',
googleMapsUri: mapsUri,
reputationTag: sig.reputationTag,
closingAlert: sig.closingAlert,
weatherTag: sig.weatherTag,
isChain,
rankScore: score
});
});
parsed.sort((a, b) => b.rankScore - a.rankScore || a.distMeters - b.distMeters);
const nonChains = parsed.filter(x => !x.isChain);
const pool = (nonChains.length >= 4 ? nonChains : parsed).slice(0, 18);
return pool.map((item, idx) => ({ ...item, cid: idx + 1 }));
}
async function callGooglePlacesEndpoint(url, bodyObj, apiKey, tier, skuKind, parentSignal = null) {
if (parentSignal && parentSignal.aborted) {
const cErr = new Error('已取消查詢');
cErr.name = 'UserCancelled';
throw cErr;
}
const ctrl = new AbortController();
let userCancelled = false;
const onParentAbort = () => { userCancelled = true; ctrl.abort(); };
if (parentSignal) parentSignal.addEventListener('abort', onParentAbort, { once: true });
const tId = setTimeout(() => ctrl.abort(), 9000);
try {
const res = await fetch(url, {
method: 'POST',
headers: {
'Content-Type': 'application/json',
'X-Goog-Api-Key': apiKey,
'X-Goog-FieldMask': getGplacesFieldMask(tier)
},
body: JSON.stringify(bodyObj),
signal: ctrl.signal
});
clearTimeout(tId);
if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
if (!res.ok) {
let rawMsg = `HTTP ${res.status}`;
try {
const ej = await res.json();
if (ej?.error?.message) rawMsg = ej.error.message;
} catch (e) {}
const err = new Error(translateGooglePlacesError(res.status, rawMsg));
err.status = res.status;
throw err;
}
recordGplacesUsage(skuKind);
const json = await res.json();
return Array.isArray(json?.places) ? json.places : [];
} catch (err) {
clearTimeout(tId);
if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
if (userCancelled) {
const cErr = new Error('已取消查詢');
cErr.name = 'UserCancelled';
throw cErr;
}
if (err && err.name === 'AbortError') {
throw new Error('Google Places 連線逾時，請稍後再試或改用下方 Google Maps 雷達。');
}
throw err;
}
}
function findSpatialGplacesCache(coordsInfo, intent, tier, recipeHash = '') {
if (!coordsInfo || typeof coordsInfo.lat !== 'number' || typeof coordsInfo.lon !== 'number') return null;
const now = Date.now();
let bestHit = null;
let bestDist = Infinity;
Object.values(gplacesCache).forEach(entry => {
if (!entry || entry.kind !== 'nearby' || entry.tier !== tier) return;
if (entry.expiresAt && entry.expiresAt < now) return;
if (!Array.isArray(entry.places) || !entry.places.length) return;
if (typeof entry.lat !== 'number' || typeof entry.lon !== 'number') return;
if (recipeHash && entry.recipeHash && entry.recipeHash !== recipeHash) return;
const d = calcHaversineMeters(coordsInfo.lat, coordsInfo.lon, entry.lat, entry.lon);
if (d === null || d > GPLACES_SPATIAL_REUSE_METERS) return;
const exactIntent = entry.intent === intent;
const compatibleAll = entry.intent === '全部' && intent !== '全部' && entry.places.filter(p => matchesIntentByCategory(mapGooglePrimaryTypeToCategoryZh(p.pt, p.t), intent)).length >= 6;
if (!exactIntent && !compatibleAll) return;
const scoreDist = exactIntent ? d : (d + 120);
if (scoreDist < bestDist) {
bestDist = scoreDist;
bestHit = { entry, distMeters: d };
}
});
return bestHit;
}
async function searchGooglePlacesNearby(coordsInfo, intent, ctxPillId, excludedList, cfg, destNow, parentSignal = null, onStep = null, originAnchor = '') {
const apiKey = String(cfg && cfg.placesApiKey || '').trim();
if (!apiKey) return [];
const tier = cfg.placesTier === 'pro' ? 'pro' : 'enterprise';
const prof = getUserTasteProfile();
const recipe = derivePlacesSearchRecipe(prof, intent, coordsInfo);
const spatialHit = findSpatialGplacesCache(coordsInfo, intent, tier, recipe.recipeHash);
let slimPlaces = null;
if (spatialHit) {
if (onStep) {
const dTxt = spatialHit.distMeters <= 30 ? '同出發點' : `距前次掃描 ${spatialHit.distMeters}m 內`;
onStep(`命中旅程快取（${dTxt}・${recipe.discoveryLabel}・0 Places 額度）...`, 'ok', false);
}
slimPlaces = spatialHit.entry.places;
} else {
const guardErr = checkGplacesDailySoftGuard(cfg);
if (guardErr) throw guardErr;
if (onStep) onStep(`依畫像配方【${recipe.discoveryLabel}・${Math.round(recipe.radius)}m】檢索實店...`, 'active', false);
const body = {
includedPrimaryTypes: recipe.includedPrimaryTypes,
maxResultCount: 20,
rankPreference: recipe.rankPreference,
languageCode: 'zh-TW',
locationRestriction: {
circle: {
center: { latitude: coordsInfo.lat, longitude: coordsInfo.lon },
radius: recipe.radius
}
}
};
if (recipe.excludedPrimaryTypes.length) {
body.excludedPrimaryTypes = recipe.excludedPrimaryTypes;
}
const rawPlaces = await callGooglePlacesEndpoint(
'https://places.googleapis.com/v1/places:searchNearby',
body,
apiKey,
tier,
'nearby',
parentSignal
);
slimPlaces = rawPlaces.map(slimGooglePlaceForCache).filter(Boolean);
if (slimPlaces.length) {
const cacheKey = `nearby|${tier}|${recipe.recipeHash}|${coordsInfo.lat.toFixed(3)},${coordsInfo.lon.toFixed(3)}|${intent}`;
gplacesCache[cacheKey] = {
kind: 'nearby',
tier,
intent,
recipeHash: recipe.recipeHash,
rankPreference: recipe.rankPreference,
originAnchor: originAnchor || coordsInfo.label || '行程周邊',
lat: coordsInfo.lat,
lon: coordsInfo.lon,
areaLabel: coordsInfo.label || coordsInfo.city || '行程周邊',
city: coordsInfo.city || '',
tripId: currentTripId || 'default',
ts: Date.now(),
expiresAt: getTripPlacesCacheExpireTs(),
places: slimPlaces
};
saveGplacesCache();
refreshExploreRadarBadges();
}
}
return normalizeGooglePlacesList(slimPlaces, coordsInfo, ctxPillId, excludedList, destNow, intent);
}
async function searchGooglePlacesText(queryText, coordsInfo, excludedList, cfg, destNow, parentSignal = null, onStep = null) {
const apiKey = String(cfg && cfg.placesApiKey || '').trim();
if (!apiKey) return [];
const tier = cfg.placesTier === 'pro' ? 'pro' : 'enterprise';
const city = (coordsInfo && coordsInfo.city) || getExploreDefaultCityHint() || '';
const textQuery = (city && !String(queryText).includes(city)) ? `${queryText} ${city}`.trim() : String(queryText).trim();
const cacheKey = `text|${tier}|${textQuery.toLowerCase()}|${coordsInfo ? `${coordsInfo.lat.toFixed(2)},${coordsInfo.lon.toFixed(2)}` : 'noc'}`;
const cached = gplacesCache[cacheKey];
let slimPlaces = null;
if (cached && Array.isArray(cached.places) && (!cached.expiresAt || cached.expiresAt >= Date.now())) {
if (onStep) onStep('命中旅程 Google Places 搜尋快取（0 Places 額度）...', 'ok', false);
slimPlaces = cached.places;
} else {
const guardErr = checkGplacesDailySoftGuard(cfg);
if (guardErr) throw guardErr;
if (onStep) onStep(`透過 Google Places 實查「${textQuery.slice(0, 20)}」...`, 'active', false);
const body = {
textQuery,
pageSize: 15,
languageCode: 'zh-TW'
};
if (coordsInfo && typeof coordsInfo.lat === 'number' && typeof coordsInfo.lon === 'number') {
body.locationBias = {
circle: {
center: { latitude: coordsInfo.lat, longitude: coordsInfo.lon },
radius: 3500.0
}
};
}
const rawPlaces = await callGooglePlacesEndpoint(
'https://places.googleapis.com/v1/places:searchText',
body,
apiKey,
tier,
'text',
parentSignal
);
slimPlaces = rawPlaces.map(slimGooglePlaceForCache).filter(Boolean);
if (slimPlaces.length) {
gplacesCache[cacheKey] = {
kind: 'text',
tier,
intent: '全部',
originAnchor: `🔍 搜尋「${queryText.slice(0, 14)}」`,
lat: coordsInfo ? coordsInfo.lat : null,
lon: coordsInfo ? coordsInfo.lon : null,
areaLabel: (coordsInfo && coordsInfo.label) || city || '探索搜尋',
city: city || '',
tripId: currentTripId || 'default',
ts: Date.now(),
expiresAt: getTripPlacesCacheExpireTs(),
places: slimPlaces
};
saveGplacesCache();
refreshExploreRadarBadges();
}
}
return normalizeGooglePlacesList(slimPlaces, coordsInfo, '', excludedList, destNow, '全部');
}
async function testGooglePlacesApiKey(apiKey, tier = 'enterprise') {
const cleanKey = String(apiKey || '').trim();
if (!cleanKey) throw new Error('請先貼上 Google Places API Key');
const t0 = performance.now();
const places = await callGooglePlacesEndpoint(
'https://places.googleapis.com/v1/places:searchNearby',
{
includedPrimaryTypes: ['cafe'],
maxResultCount: 1,
languageCode: 'zh-TW',
locationRestriction: {
circle: { center: { latitude: 35.6812, longitude: 139.7671 }, radius: 500.0 }
}
},
cleanKey,
tier,
'nearby',
null
);
const ms = Math.round(performance.now() - t0);
const sampleName = (places[0] && places[0].displayName && places[0].displayName.text) || 'OK';
return { ms, sampleName };
}
function formatGooglePlacesForPrompt(candidates) {
return candidates.map(c => {
const bits = [
`[#${c.cid}] ${c.name}`,
c.typeDisplay ? `類型:${c.typeDisplay}` : `分類:${c.category}`,
c.rating !== null ? `評分:${c.rating}★(${c.ratingCount}則)` : '',
c.reputationTag || '',
c.openNow === true ? '狀態:營業中' : (c.openNow === false ? '狀態:目前休息中' : ''),
c.closingAlert || '',
c.hoursText ? `今日營業:${c.hoursText}` : '',
c.priceRange ? `價位:${c.priceRange}` : '',
c.realEtaLabel || '',
c.shortAddr ? `地址:${c.shortAddr}` : ''
].filter(Boolean);
return bits.join(' | ');
}).join('\n');
}
function matchAiPickToGooglePlace(obj, candidates) {
if (!obj || !Array.isArray(candidates) || !candidates.length) return null;
const cidNum = Number(obj.candidate_id ?? obj.id);
if (!isNaN(cidNum) && cidNum >= 1) {
const exact = candidates.find(c => c.cid === cidNum);
if (exact) return exact;
}
const rawName = String(obj.name || '').toLowerCase().replace(/[\s・\-—（）()]/g, '');
if (rawName.length >= 3) {
return candidates.find(c => {
const cn = c.name.toLowerCase().replace(/[\s・\-—（）()]/g, '');
return cn === rawName || (cn.length >= 3 && (rawName.includes(cn) || cn.includes(rawName)));
}) || null;
}
return null;
}
