(function (global) {
'use strict';
const QR_L_SPEC = {
1:  [26, 7, 1, 19, 0, 0],
2:  [44, 10, 1, 34, 0, 0],
3:  [70, 15, 1, 55, 0, 0],
4:  [100, 20, 1, 80, 0, 0],
5:  [134, 26, 1, 108, 0, 0],
6:  [172, 18, 2, 68, 0, 0],
7:  [196, 20, 2, 78, 0, 0],
8:  [242, 24, 2, 97, 0, 0],
9:  [292, 30, 2, 116, 0, 0],
10: [346, 18, 2, 68, 2, 69],
11: [404, 20, 4, 81, 0, 0],
12: [466, 24, 2, 92, 2, 93],
13: [532, 26, 4, 107, 0, 0],
14: [581, 30, 3, 115, 1, 116],
15: [655, 22, 5, 87, 1, 88],
16: [733, 24, 5, 98, 1, 99],
17: [815, 28, 1, 107, 5, 108],
18: [901, 30, 5, 120, 1, 121],
19: [991, 28, 3, 113, 4, 114],
20: [1085, 28, 3, 107, 5, 108]
};
const ALIGN_POS = {
1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62],
14: [6, 26, 46, 66], 15: [6, 26, 48, 70], 16: [6, 26, 50, 74],
17: [6, 30, 54, 78], 18: [6, 30, 56, 82], 19: [6, 30, 58, 86], 20: [6, 34, 62, 90]
};
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(function initGalois() {
let x = 1;
for (let i = 0; i < 255; i++) {
GF_EXP[i] = x;
GF_LOG[x] = i;
x <<= 1;
if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();
function gfMul(a, b) {
return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}
function rsGenPoly(deg) {
let poly = [1];
for (let i = 0; i < deg; i++) {
const nxt = new Array(poly.length + 1).fill(0);
const a = GF_EXP[i];
for (let j = 0; j < poly.length; j++) {
nxt[j] ^= poly[j];
nxt[j + 1] ^= gfMul(poly[j], a);
}
poly = nxt;
}
return poly;
}
function rsRemainder(data, ecLen) {
const gen = rsGenPoly(ecLen);
const rem = new Array(ecLen).fill(0);
for (let i = 0; i < data.length; i++) {
const factor = data[i] ^ rem.shift();
rem.push(0);
if (factor !== 0) {
for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j + 1], factor);
}
}
return rem;
}
function bchFormatBits(mask) {
const data = (1 << 3) | mask;
let rem = data;
for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
return ((data << 10) | rem) ^ 0x5412;
}
function bchVersionBits(ver) {
let rem = ver;
for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1F25);
return (ver << 12) | rem;
}
function toUtf8Bytes(str) {
if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str || ''));
const out = [];
const s = String(str || '');
for (let i = 0; i < s.length; i++) {
let c = s.charCodeAt(i);
if (c < 0x80) out.push(c);
else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
else out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
}
return new Uint8Array(out);
}
function encodeQrMatrix(text) {
const raw = toUtf8Bytes(text);
const nbytes = raw.length;
let ver = 0;
for (let v = 1; v <= 20; v++) {
const sp = QR_L_SPEC[v];
const dataCap = sp[2] * sp[3] + sp[4] * sp[5];
const ccBits = v <= 9 ? 8 : 16;
if (4 + ccBits + nbytes * 8 <= dataCap * 8) {
ver = v;
break;
}
}
if (!ver) throw new Error('單幀 QR 資料超過上限');
const sp = QR_L_SPEC[ver];
const ecLen = sp[1], g1b = sp[2], g1d = sp[3], g2b = sp[4], g2d = sp[5];
const dataCap = g1b * g1d + g2b * g2d;
const ccBits = ver <= 9 ? 8 : 16;
const bits = [];
const pushBits = (val, len) => {
for (let k = len - 1; k >= 0; k--) bits.push((val >> k) & 1);
};
pushBits(4, 4);
pushBits(nbytes, ccBits);
for (let i = 0; i < nbytes; i++) pushBits(raw[i], 8);
pushBits(0, Math.min(4, dataCap * 8 - bits.length));
while (bits.length % 8 !== 0) bits.push(0);
const dataCW = [];
for (let i = 0; i < bits.length; i += 8) {
let b = 0;
for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
dataCW.push(b);
}
const padBytes = [0xEC, 0x11];
let pi = 0;
while (dataCW.length < dataCap) dataCW.push(padBytes[(pi++) & 1]);
const blocksData = [];
const blocksEc = [];
let pos = 0;
for (let i = 0; i < g1b; i++) {
const blk = dataCW.slice(pos, pos + g1d);
pos += g1d;
blocksData.push(blk);
blocksEc.push(rsRemainder(blk, ecLen));
}
for (let i = 0; i < g2b; i++) {
const blk = dataCW.slice(pos, pos + g2d);
pos += g2d;
blocksData.push(blk);
blocksEc.push(rsRemainder(blk, ecLen));
}
const finalCW = [];
const maxD = Math.max(g1d, g2d);
for (let i = 0; i < maxD; i++) {
for (let b = 0; b < blocksData.length; b++) {
if (i < blocksData[b].length) finalCW.push(blocksData[b][i]);
}
}
for (let i = 0; i < ecLen; i++) {
for (let b = 0; b < blocksEc.length; b++) finalCW.push(blocksEc[b][i]);
}
const size = ver * 4 + 17;
const mod = Array.from({ length: size }, () => new Uint8Array(size));
const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
const setFunc = (r, c, val) => {
if (r >= 0 && r < size && c >= 0 && c < size) {
mod[r][c] = val ? 1 : 0;
isFunc[r][c] = 1;
}
};
for (let i = 0; i < size; i++) {
setFunc(6, i, i % 2 === 0);
setFunc(i, 6, i % 2 === 0);
}
const finders = [[0, 0], [0, size - 7], [size - 7, 0]];
for (let f = 0; f < finders.length; f++) {
const fr = finders[f][0], fc = finders[f][1];
for (let dr = -1; dr <= 7; dr++) {
for (let dc = -1; dc <= 7; dc++) {
const inOut = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
const onB = dr === 0 || dr === 6 || dc === 0 || dc === 6;
const inC = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
setFunc(fr + dr, fc + dc, inOut && (onB || inC));
}
}
}
const apos = ALIGN_POS[ver] || [];
for (let ai = 0; ai < apos.length; ai++) {
for (let aj = 0; aj < apos.length; aj++) {
const r = apos[ai], c = apos[aj];
if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
for (let dr = -2; dr <= 2; dr++) {
for (let dc = -2; dc <= 2; dc++) {
setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
}
}
}
}
for (let i = 0; i < 9; i++) {
if (i !== 6) { setFunc(8, i, 0); setFunc(i, 8, 0); }
}
for (let i = 0; i < 8; i++) {
setFunc(8, size - 1 - i, 0);
setFunc(size - 1 - i, 8, 0);
}
setFunc(size - 8, 8, 1);
if (ver >= 7) {
const vb = bchVersionBits(ver);
for (let i = 0; i < 18; i++) {
const bit = (vb >> i) & 1;
const a = size - 11 + (i % 3);
const b = Math.floor(i / 3);
setFunc(b, a, bit);
setFunc(a, b, bit);
}
}
const stream = [];
for (let i = 0; i < finalCW.length; i++) {
for (let k = 7; k >= 0; k--) stream.push((finalCW[i] >> k) & 1);
}
let bIdx = 0;
let upward = true;
for (let c = size - 1; c >= 1; c -= 2) {
if (c === 6) c--;
for (let step = 0; step < size; step++) {
const r = upward ? (size - 1 - step) : step;
for (let dc = 0; dc >= -1; dc--) {
const cc = c + dc;
if (!isFunc[r][cc]) {
mod[r][cc] = bIdx < stream.length ? stream[bIdx++] : 0;
}
}
}
upward = !upward;
}
const maskCond = (m, r, c) => {
if (m === 0) return (r + c) % 2 === 0;
if (m === 1) return r % 2 === 0;
if (m === 2) return c % 3 === 0;
if (m === 3) return (r + c) % 3 === 0;
if (m === 4) return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
if (m === 5) return ((r * c) % 2) + ((r * c) % 3) === 0;
if (m === 6) return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
};
const drawFormat = (grid, m) => {
const fb = bchFormatBits(m);
for (let i = 0; i < 6; i++) grid[8][i] = (fb >> (14 - i)) & 1;
grid[8][7] = (fb >> 8) & 1;
grid[8][8] = (fb >> 7) & 1;
grid[7][8] = (fb >> 6) & 1;
for (let i = 9; i < 15; i++) grid[14 - i][8] = (fb >> (14 - i)) & 1;
for (let i = 0; i < 8; i++) grid[size - 1 - i][8] = (fb >> (14 - i)) & 1;
for (let i = 8; i < 15; i++) grid[8][size - 15 + i] = (fb >> (14 - i)) & 1;
};
const calcPenalty = (grid) => {
let pen = 0;
for (let r = 0; r < size; r++) {
let run = 1;
for (let c = 1; c < size; c++) {
if (grid[r][c] === grid[r][c - 1]) {
run++;
if (run === 5) pen += 3;
else if (run > 5) pen += 1;
} else run = 1;
}
}
for (let c = 0; c < size; c++) {
let run = 1;
for (let r = 1; r < size; r++) {
if (grid[r][c] === grid[r - 1][c]) {
run++;
if (run === 5) pen += 3;
else if (run > 5) pen += 1;
} else run = 1;
}
}
for (let r = 0; r < size - 1; r++) {
for (let c = 0; c < size - 1; c++) {
const v = grid[r][c];
if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) pen += 3;
}
}
return pen;
};
let bestGrid = null;
let bestPen = 1e9;
for (let m = 0; m < 8; m++) {
const g = mod.map(row => new Uint8Array(row));
for (let r = 0; r < size; r++) {
for (let c = 0; c < size; c++) {
if (!isFunc[r][c] && maskCond(m, r, c)) g[r][c] ^= 1;
}
}
drawFormat(g, m);
const p = calcPenalty(g);
if (p < bestPen) { bestPen = p; bestGrid = g; }
}
return { matrix: bestGrid, size, version: ver };
}
function drawQrToCanvas(canvas, text, pxSize = 260) {
if (!canvas) return null;
const qr = encodeQrMatrix(text);
const quiet = 4;
const totalMods = qr.size + quiet * 2;
const dpr = Math.min(2, window.devicePixelRatio || 1);
const targetPx = Math.round(pxSize * dpr);
const cell = Math.max(2, Math.floor(targetPx / totalMods));
const actualPx = cell * totalMods;
canvas.width = actualPx;
canvas.height = actualPx;
canvas.style.width = `${pxSize}px`;
canvas.style.height = `${pxSize}px`;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, actualPx, actualPx);
ctx.fillStyle = '#090b0e';
for (let r = 0; r < qr.size; r++) {
for (let c = 0; c < qr.size; c++) {
if (qr.matrix[r][c]) {
ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
}
}
}
return qr;
}
const FRAME_CHUNK_SIZE = 280;
let playerTimer = null;
let playerState = { frames: [], idx: 0, paused: false, intervalMs: 420, canvasId: '', onFrame: null };
function buildQrFrames(shortCode) {
const clean = String(shortCode || '').trim();
if (clean.length <= 340) {
return [clean];
}
const sid = Math.random().toString(36).slice(2, 6);
const chunks = [];
for (let i = 0; i < clean.length; i += FRAME_CHUNK_SIZE) {
chunks.push(clean.slice(i, i + FRAME_CHUNK_SIZE));
}
const total = chunks.length;
return chunks.map((ch, idx) => `TCF:${idx + 1}/${total}:${sid}:${ch}`);
}
function stopQrPlayer() {
if (playerTimer) {
clearInterval(playerTimer);
playerTimer = null;
}
playerState.paused = false;
}
function startQrPlayer(canvasId, shortCode, opts = {}) {
stopQrPlayer();
const frames = buildQrFrames(shortCode);
playerState = {
frames,
idx: 0,
paused: false,
intervalMs: opts.intervalMs || 420,
canvasId,
pxSize: opts.pxSize || 248,
onFrame: typeof opts.onFrame === 'function' ? opts.onFrame : null
};
const renderCur = () => {
const cv = document.getElementById(playerState.canvasId);
if (!cv) { stopQrPlayer(); return; }
try {
drawQrToCanvas(cv, playerState.frames[playerState.idx], playerState.pxSize);
} catch (e) {}
if (playerState.onFrame) {
playerState.onFrame(playerState.idx + 1, playerState.frames.length, playerState.paused);
}
};
renderCur();
if (frames.length > 1) {
playerTimer = setInterval(() => {
if (playerState.paused) return;
playerState.idx = (playerState.idx + 1) % playerState.frames.length;
renderCur();
}, playerState.intervalMs);
}
return { totalFrames: frames.length };
}
function toggleQrPlayerPause() {
if (playerState.frames.length <= 1) return false;
playerState.paused = !playerState.paused;
if (playerState.onFrame) {
playerState.onFrame(playerState.idx + 1, playerState.frames.length, playerState.paused);
}
return playerState.paused;
}
function stepQrPlayerFrame(delta) {
if (playerState.frames.length <= 1) return;
playerState.paused = true;
const n = playerState.frames.length;
playerState.idx = (playerState.idx + delta + n) % n;
const cv = document.getElementById(playerState.canvasId);
if (cv) drawQrToCanvas(cv, playerState.frames[playerState.idx], playerState.pxSize);
if (playerState.onFrame) {
playerState.onFrame(playerState.idx + 1, n, true);
}
}
let scanStream = null;
let scanRaf = null;
let scanActive = false;
let multiFrameCollector = { sid: '', total: 0, map: new Map() };
function resetMultiFrameCollector() {
multiFrameCollector = { sid: '', total: 0, map: new Map() };
}
function stopCameraScanner() {
scanActive = false;
if (scanRaf) {
cancelAnimationFrame(scanRaf);
scanRaf = null;
}
if (scanStream) {
try { scanStream.getTracks().forEach(t => t.stop()); } catch (e) {}
scanStream = null;
}
}
function processScannedQrString(rawText, callbacks) {
const s = String(rawText || '').trim();
if (!s) return false;
const mf = s.match(/^TCF:(\d+)\/(\d+):([a-zA-Z0-9]+):([\s\S]+)$/);
if (mf) {
const idx = parseInt(mf[1], 10);
const total = parseInt(mf[2], 10);
const sid = mf[3];
const chunk = mf[4];
if (idx < 1 || idx > total || total > 60) return false;
if (multiFrameCollector.sid !== sid || multiFrameCollector.total !== total) {
multiFrameCollector = { sid, total, map: new Map() };
}
if (!multiFrameCollector.map.has(idx)) {
multiFrameCollector.map.set(idx, chunk);
if (typeof hapticTick === 'function') hapticTick(8);
if (callbacks && typeof callbacks.onProgress === 'function') {
callbacks.onProgress(multiFrameCollector.map.size, total);
}
}
if (multiFrameCollector.map.size >= total) {
let assembled = '';
for (let i = 1; i <= total; i++) {
assembled += multiFrameCollector.map.get(i) || '';
}
resetMultiFrameCollector();
stopCameraScanner();
if (typeof hapticTick === 'function') hapticTick(18);
if (callbacks && typeof callbacks.onComplete === 'function') {
callbacks.onComplete(assembled);
}
return true;
}
return false;
}
if (s.startsWith('TC1:') || s.includes('#share=') || s.startsWith('d1.') || s.startsWith('u1.')) {
resetMultiFrameCollector();
stopCameraScanner();
if (typeof hapticTick === 'function') hapticTick(18);
if (callbacks && typeof callbacks.onComplete === 'function') {
callbacks.onComplete(s);
}
return true;
}
return false;
}
async function startCameraScanner(videoEl, callbacks = {}) {
stopCameraScanner();
resetMultiFrameCollector();
const hasNativeDetector = typeof window.BarcodeDetector !== 'undefined';
const hasJsQr = typeof window.jsQR === 'function';
if (!hasNativeDetector && !hasJsQr) {
throw new Error('NO_DECODER');
}
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
throw new Error('NO_CAMERA_API');
}
const stream = await navigator.mediaDevices.getUserMedia({
video: { facingMode: { ideal: 'environment' }, width: { ideal: 960 }, height: { ideal: 960 } },
audio: false
});
scanStream = stream;
videoEl.srcObject = stream;
videoEl.setAttribute('playsinline', 'true');
await videoEl.play();
const detector = hasNativeDetector ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
const offCanvas = document.createElement('canvas');
const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
scanActive = true;
let lastDecodeTs = 0;
const loop = async (nowTs) => {
if (!scanActive) return;
if (nowTs - lastDecodeTs >= 95 && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
lastDecodeTs = nowTs;
try {
if (detector) {
const codes = await detector.detect(videoEl);
if (codes && codes.length) {
for (const c of codes) {
if (c.rawValue && processScannedQrString(c.rawValue, callbacks)) return;
}
}
} else if (typeof window.jsQR === 'function') {
const vw = videoEl.videoWidth;
const vh = videoEl.videoHeight;
const scale = Math.min(1, 560 / Math.max(vw, vh));
const cw = Math.round(vw * scale);
const ch = Math.round(vh * scale);
if (offCanvas.width !== cw || offCanvas.height !== ch) {
offCanvas.width = cw;
offCanvas.height = ch;
}
offCtx.drawImage(videoEl, 0, 0, cw, ch);
const imgData = offCtx.getImageData(0, 0, cw, ch);
const res = window.jsQR(imgData.data, cw, ch, { inversionAttempts: 'dontInvert' });
if (res && res.data) {
if (processScannedQrString(res.data, callbacks)) return;
}
}
} catch (e) {}
}
if (scanActive) scanRaf = requestAnimationFrame(loop);
};
scanRaf = requestAnimationFrame(loop);
return { engine: detector ? 'BarcodeDetector' : 'jsQR' };
}
async function decodeQrFromImageFile(file) {
if (!file) throw new Error('未選擇圖片');
const url = URL.createObjectURL(file);
try {
const img = await new Promise((resolve, reject) => {
const el = new Image();
el.onload = () => resolve(el);
el.onerror = () => reject(new Error('圖片讀取失敗'));
el.src = url;
});
if (typeof window.BarcodeDetector !== 'undefined') {
const det = new window.BarcodeDetector({ formats: ['qr_code'] });
const codes = await det.detect(img);
if (codes && codes[0] && codes[0].rawValue) return codes[0].rawValue;
}
if (typeof window.jsQR === 'function') {
const cv = document.createElement('canvas');
const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
cv.width = Math.round(img.width * scale);
cv.height = Math.round(img.height * scale);
const ctx = cv.getContext('2d');
ctx.drawImage(img, 0, 0, cv.width, cv.height);
const idata = ctx.getImageData(0, 0, cv.width, cv.height);
const res = window.jsQR(idata.data, cv.width, cv.height);
if (res && res.data) return res.data;
}
throw new Error('圖片中偵測不到有效的隨身旅圖 QR Code');
} finally {
URL.revokeObjectURL(url);
}
}
global.TCQr = {
encodeQrMatrix,
drawQrToCanvas,
buildQrFrames,
startQrPlayer,
stopQrPlayer,
toggleQrPlayerPause,
stepQrPlayerFrame,
startCameraScanner,
stopCameraScanner,
decodeQrFromImageFile
};
})(window);
