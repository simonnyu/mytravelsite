(function (global) {
'use strict';
function escapeHtmlInline(str) {
return String(str || '')
.replace(/&/g, '&amp;')
.replace(/</g, '&lt;')
.replace(/>/g, '&gt;')
.replace(/"/g, '&quot;')
.replace(/'/g, '&#39;');
}
function escapeJsQuote(str) {
return String(str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}
function sanitizeSafeUrl(rawUrl, fallback = '') {
const s = String(rawUrl || '').trim();
if (!s) return fallback;
if (/^(?:https?:\/\/|tel:|mailto:)/i.test(s)) {
return s.replace(/["'<>\s]/g, (c) => encodeURIComponent(c));
}
return fallback;
}
const TCStorage = (() => {
const PREFIX = 'LZ1:';
const BASE = 256;
const EOS = 256;
const APP_KEY_RE = /^(?:tc_|trip|adsbdb|live_flight|flight_live)/i;
function strToUtf8Bytes(str) {
if (typeof TextEncoder !== 'undefined') {
return new TextEncoder().encode(str);
}
const out = [];
for (let i = 0; i < str.length; i++) {
let c = str.charCodeAt(i);
if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
const c2 = str.charCodeAt(++i);
c = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
}
if (c < 0x80) out.push(c);
else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 0x3F), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
}
return new Uint8Array(out);
}
function utf8BytesToStr(bytes) {
if (typeof TextDecoder !== 'undefined') {
return new TextDecoder('utf-8').decode(bytes);
}
let out = '';
for (let i = 0; i < bytes.length;) {
const b0 = bytes[i++];
if (b0 < 0x80) { out += String.fromCharCode(b0); }
else if ((b0 & 0xE0) === 0xC0) { out += String.fromCharCode(((b0 & 0x1F) << 6) | (bytes[i++] & 0x3F)); }
else if ((b0 & 0xF0) === 0xE0) { out += String.fromCharCode(((b0 & 0x0F) << 12) | ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F)); }
else {
let cp = ((b0 & 0x07) << 18) | ((bytes[i++] & 0x3F) << 12) | ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F);
cp -= 0x10000;
out += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 0x3FF));
}
}
return out;
}
function compressUTF16(text) {
const b = strToUtf8Bytes(String(text || ''));
if (!b.length) return '';
const dict = new Map();
let dictSize = 257;
let codeWidth = 9;
let bitBuf = 0;
let bitLen = 0;
const outChars = [];
const pushCode = (code) => {
bitBuf = (bitBuf << codeWidth) | code;
bitLen += codeWidth;
while (bitLen >= 15) {
bitLen -= 15;
outChars.push(String.fromCharCode(BASE + ((bitBuf >> bitLen) & 0x7FFF)));
bitBuf &= (1 << bitLen) - 1;
}
};
let w = String.fromCharCode(b[0]);
for (let i = 1; i < b.length; i++) {
const k = String.fromCharCode(b[i]);
const wk = w + k;
if (dict.has(wk)) {
w = wk;
} else {
pushCode(w.length === 1 ? w.charCodeAt(0) : dict.get(w));
if (dictSize < 32767) {
dict.set(wk, dictSize++);
if (dictSize > (1 << codeWidth) && codeWidth < 15) codeWidth++;
}
w = k;
}
}
pushCode(w.length === 1 ? w.charCodeAt(0) : dict.get(w));
pushCode(EOS);
if (bitLen > 0) {
outChars.push(String.fromCharCode(BASE + ((bitBuf << (15 - bitLen)) & 0x7FFF)));
}
return outChars.join('');
}
function decompressUTF16(encoded) {
if (!encoded) return '';
const dict = [];
for (let i = 0; i < 256; i++) dict.push([i]);
dict.push([]);
let dictSize = 257;
let codeWidth = 9;
let bitBuf = 0;
let bitLen = 0;
let pos = 0;
const n = encoded.length;
const readCode = () => {
while (bitLen < codeWidth) {
if (pos >= n) return EOS;
const val = encoded.charCodeAt(pos++) - BASE;
bitBuf = (bitBuf << 15) | (val & 0x7FFF);
bitLen += 15;
}
bitLen -= codeWidth;
const code = (bitBuf >> bitLen) & ((1 << codeWidth) - 1);
bitBuf &= (1 << bitLen) - 1;
return code;
};
const first = readCode();
if (first === EOS || !dict[first]) return '';
let w = dict[first];
const outBytes = w.slice();
while (true) {
if (dictSize >= (1 << codeWidth) && codeWidth < 15) codeWidth++;
const k = readCode();
if (k === EOS) break;
let entry;
if (k < dict.length) {
entry = dict[k];
} else if (k === dict.length) {
entry = w.concat(w[0]);
} else {
throw new Error('TCStorage: corrupt LZ stream');
}
for (let j = 0; j < entry.length; j++) outBytes.push(entry[j]);
if (dictSize < 32767) {
dict.push(w.concat(entry[0]));
dictSize++;
}
w = entry;
}
return utf8BytesToStr(new Uint8Array(outBytes));
}
function getJson(key, fallback = null) {
try {
const raw = localStorage.getItem(key);
if (raw === null || raw === '') return fallback;
const jsonStr = raw.startsWith(PREFIX) ? decompressUTF16(raw.slice(PREFIX.length)) : raw;
return JSON.parse(jsonStr);
} catch (e) {
return fallback;
}
}
function setJson(key, obj) {
const jsonStr = JSON.stringify(obj);
let toStore = jsonStr;
if (jsonStr.length >= 480) {
try {
const comp = PREFIX + compressUTF16(jsonStr);
if (comp.length < jsonStr.length) toStore = comp;
} catch (e) {}
}
localStorage.setItem(key, toStore);
return { rawChars: jsonStr.length, storedChars: toStore.length, compressed: toStore.startsWith(PREFIX) };
}
function getAppStorageStats() {
let appBytes = 0;
let rawEstBytes = 0;
let appKeyCount = 0;
let compressedKeyCount = 0;
let otherOriginBytes = 0;
try {
for (let i = 0; i < localStorage.length; i++) {
const k = localStorage.key(i);
const v = localStorage.getItem(k) || '';
const b = (k.length + v.length) * 2;
if (APP_KEY_RE.test(k)) {
appKeyCount++;
appBytes += b;
if (v.startsWith(PREFIX)) {
compressedKeyCount++;
try {
rawEstBytes += decompressUTF16(v.slice(PREFIX.length)).length * 2;
} catch (e) {
rawEstBytes += b * 2;
}
} else {
rawEstBytes += b;
}
} else {
otherOriginBytes += b;
}
}
} catch (e) {}
const savedPct = rawEstBytes > appBytes ? Math.round((1 - appBytes / rawEstBytes) * 100) : 0;
return {
appKb: Math.max(1, Math.round(appBytes / 1024)),
rawKb: Math.max(1, Math.round(rawEstBytes / 1024)),
savedPct,
appKeyCount,
compressedKeyCount,
otherOriginKb: Math.round(otherOriginBytes / 1024)
};
}
function bytesToBase64Url(bytes) {
let bin = '';
const chunkSize = 0x8000;
for (let i = 0; i < bytes.length; i += chunkSize) {
bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
}
return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function base64UrlToBytes(b64url) {
let b64 = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
while (b64.length % 4) b64 += '=';
const bin = atob(b64);
const out = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
return out;
}
async function encodeSharePayload(obj) {
const jsonStr = JSON.stringify(obj);
const rawBytes = strToUtf8Bytes(jsonStr);
if (typeof CompressionStream !== 'undefined') {
try {
const cs = new CompressionStream('deflate-raw');
const writer = cs.writable.getWriter();
writer.write(rawBytes);
writer.close();
const buf = await new Response(cs.readable).arrayBuffer();
return 'd1.' + bytesToBase64Url(new Uint8Array(buf));
} catch (e) {}
}
return 'u1.' + bytesToBase64Url(rawBytes);
}
async function decodeSharePayload(token) {
const clean = String(token || '').trim();
if (!clean) throw new Error('分享資料為空');
if (clean.startsWith('d1.')) {
if (typeof DecompressionStream === 'undefined') {
throw new Error('此瀏覽器版本不支援連結解壓縮，請改用 .json 檔案匯入');
}
const compBytes = base64UrlToBytes(clean.slice(3));
const ds = new DecompressionStream('deflate-raw');
const writer = ds.writable.getWriter();
writer.write(compBytes);
writer.close();
const buf = await new Response(ds.readable).arrayBuffer();
return JSON.parse(utf8BytesToStr(new Uint8Array(buf)));
}
if (clean.startsWith('u1.')) {
const rawBytes = base64UrlToBytes(clean.slice(3));
return JSON.parse(utf8BytesToStr(rawBytes));
}
throw new Error('無法辨識的分享連結格式');
}
return {
PREFIX,
APP_KEY_RE,
compressUTF16,
decompressUTF16,
getJson,
setJson,
getAppStorageStats,
encodeSharePayload,
decodeSharePayload
};
})();
global.TCStorage = TCStorage;
global.escapeHtmlInline = escapeHtmlInline;
global.escapeJsQuote = escapeJsQuote;
global.sanitizeSafeUrl = sanitizeSafeUrl;
})(window);
