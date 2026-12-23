'use strict';
/* 界面语言（默认 English，设置页可切换 简体中文；见 i18n.js） */
const I18n = window.QSI18n || null;
function T(s) { return I18n ? I18n.text(s) : s; }
/* =========================================================================
   QuantSync · 自研控制台前端
   纯原生 JS，无任何外部依赖；所有数据来自同源 /api → Syncthing REST API
   ========================================================================= */

/* ------------------------------ 图标库 ------------------------------ */
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.7l2 2h7.3A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/>',
  'folder-open': '<path d="M3 8a2 2 0 0 1 2-2h3.6l2 2H19a2 2 0 0 1 2 2v1.2"/><path d="M3 10.2h18l-2.1 7.6a2 2 0 0 1-1.9 1.5H6.4a2 2 0 0 1-1.9-1.4z"/>',
  devices: '<rect x="2.5" y="4" width="13.5" height="9.5" rx="2"/><path d="M6 17.5h6"/><path d="M9.2 13.5v4"/><rect x="17" y="8.5" width="4.8" height="11.5" rx="1.6"/><path d="M19.1 17.4h.6"/>',
  activity: '<path d="M3 12h3.6l2.6-7 4.6 14 2.7-7H21"/>',
  settings: '<path d="M4 6h8"/><path d="M16 6h4"/><circle cx="14" cy="6" r="2"/><path d="M4 12h2"/><path d="M10 12h10"/><circle cx="8" cy="12" r="2"/><path d="M4 18h10"/><path d="M18 18h2"/><circle cx="16" cy="18" r="2"/>',
  refresh: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V8h-4.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M5.5 15V6.2A2.2 2.2 0 0 1 7.7 4h8.8"/>',
  check: '<path d="M20 6.5 9.3 17.2 4 12"/>',
  play: '<path d="M7.5 5.2 19 12 7.5 18.8z"/>',
  pause: '<path d="M8.5 5v14M15.5 5v14"/>',
  edit: '<path d="M4 20h4.2L19.5 8.7l-4.2-4.2L4 15.8z"/><path d="M13.6 6.2l4.2 4.2"/>',
  trash: '<path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="M6.3 7 7.2 20h9.6l.9-13"/><path d="M10 11v5.5M14 11v5.5"/>',
  scan: '<path d="M3.5 12a8.5 8.5 0 0 1 14.6-5.9L20.5 8.5"/><path d="M20.5 3.8v4.7h-4.7"/><path d="M20.5 12a8.5 8.5 0 0 1-14.6 5.9L3.5 15.5"/><path d="M3.5 20.2v-4.7h4.7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  'chevron-right': '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
  alert: '<path d="M12 3.6 2.6 19.4a1 1 0 0 0 .9 1.5h17a1 1 0 0 0 .9-1.5z"/><path d="M12 10v4.4"/><path d="M12 17.6h.01"/>',
  wifi: '<path d="M2.5 9.2a14.5 14.5 0 0 1 19 0"/><path d="M5.8 12.6a9.5 9.5 0 0 1 12.4 0"/><path d="M9 16a4.8 4.8 0 0 1 6 0"/><path d="M12 19.4h.01"/>',
  'arrow-down': '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
  'arrow-up': '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.6V12l3 1.9"/>',
  info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.2"/><path d="M12 7.8h.01"/>',
  power: '<path d="M12 3.5v8.2"/><path d="M6.6 6.6a7.8 7.8 0 1 0 10.8 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M4.4 4.4l1.4 1.4M18.2 18.2l1.4 1.4M2.8 12h2M19.2 12h2M4.4 19.6l1.4-1.4M18.2 5.8l1.4-1.4"/>',
  moon: '<path d="M20.4 14.6A8.6 8.6 0 1 1 9.4 3.6a6.7 6.7 0 0 0 11 11z"/>',
  monitor: '<rect x="2.8" y="4" width="18.4" height="12.5" rx="2.2"/><path d="M8 20h8"/><path d="M12 16.5V20"/>',
  database: '<ellipse cx="12" cy="5.8" rx="7.6" ry="2.9"/><path d="M4.4 5.8v6.2c0 1.6 3.4 2.9 7.6 2.9s7.6-1.3 7.6-2.9V5.8"/><path d="M4.4 12v6.2c0 1.6 3.4 2.9 7.6 2.9s7.6-1.3 7.6-2.9V12"/>',
  inbox: '<path d="M12 3.5v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4 16.5v2.2A2.3 2.3 0 0 0 6.3 21h11.4a2.3 2.3 0 0 0 2.3-2.3v-2.2"/>',
  link: '<path d="M10 13.5a4.6 4.6 0 0 0 6.8.3l2.6-2.6a4.6 4.6 0 0 0-6.5-6.5l-1.5 1.5"/><path d="M14 10.5a4.6 4.6 0 0 0-6.8-.3l-2.6 2.6a4.6 4.6 0 0 0 6.5 6.5l1.5-1.5"/>',
  shield: '<path d="M12 3 4.8 5.8v5.4c0 4.4 3 8 7.2 9.6 4.2-1.6 7.2-5.2 7.2-9.6V5.8z"/><path d="m8.9 12 2.1 2.1 4.1-4.2"/>',
  zap: '<path d="M13 2.5 4.5 13.6h6.3L10 21.5l8.5-11.1h-6.3z"/>',
  list: '<path d="M8.5 6h12M8.5 12h12M8.5 18h12"/><path d="M3.8 6h.01M3.8 12h.01M3.8 18h.01"/>',
  upload: '<path d="M12 16V4.5"/><path d="m7 9 5-5 5 5"/><path d="M4 16.5v2.3A2.2 2.2 0 0 0 6.2 21h11.6a2.2 2.2 0 0 0 2.2-2.2v-2.3"/>',
  download: '<path d="M12 4.5V16"/><path d="m7 11 5 5 5-5"/><path d="M4 16.5v2.3A2.2 2.2 0 0 0 6.2 21h11.6a2.2 2.2 0 0 0 2.2-2.2v-2.3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  'hard-drive': '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 13.5h18"/><path d="M7 17h.01M10.5 17h.01"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.2"/><path d="M3.5 3.6v4.6h4.6"/><path d="M12 8v4.4l3 1.8"/>',
  file: '<path d="M6 3.5h7.5L19 9v11.5H6z"/><path d="M13.4 3.5V9H19"/>',
  'file-text': '<path d="M6 3.5h7.5L19 9v11.5H6z"/><path d="M13.4 3.5V9H19"/><path d="M9 12.8h6M9 16.2h4.4"/>',
  img: '<rect x="3" y="4.5" width="18" height="15" rx="2.4"/><circle cx="8.3" cy="9.7" r="1.6"/><path d="m4.6 17.4 4.6-4.3 3.5 3.1 2.4-2.2 4.3 3.9"/>',
  sheet: '<rect x="4" y="4" width="16" height="16" rx="2.4"/><path d="M4 9.4h16M4 14.6h16M10.2 4v16"/>',
  slides: '<rect x="3" y="4.5" width="18" height="12" rx="2.2"/><path d="m8.5 20.5 3.5-4 3.5 4"/><path d="M7.6 8.6h6.4M7.6 12h4.2"/>',
  music: '<path d="M9 17.6V6.4l9-1.8v11.2"/><circle cx="6.6" cy="17.6" r="2.4"/><circle cx="15.6" cy="15.8" r="2.4"/>',
  video: '<rect x="3" y="5.5" width="13" height="13" rx="2.2"/><path d="m16 10.4 5-2.8v8.8l-5-2.8z"/>',
  archive: '<rect x="4" y="3.8" width="16" height="16.4" rx="2.4"/><path d="M10.3 3.8v2.4M13.7 6.2v2.4M10.3 8.6v2.4M13.7 11v2.2"/><rect x="10.2" y="14.2" width="3.6" height="3.4" rx=".8"/>',
  code: '<path d="m8.6 8-4.4 4 4.4 4"/><path d="m15.4 8 4.4 4-4.4 4"/><path d="m13.6 5.4-3.2 13.2"/>',
  exe: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.6"/><path d="m7.4 9.6 3 2.6-3 2.6"/><path d="M12.6 15h4"/>',
  cloud: '<path d="M7 18.5a4.2 4.2 0 0 1-.4-8.4A6 6 0 0 1 18 11.6a3.6 3.6 0 0 1-.5 6.9z"/>',
  'chevron-left': '<path d="m15 5.5-6.5 6.5L15 18.5"/>',
  'folder-plus': '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.7l2 2h7.3A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/><path d="M12 10.5v5M9.5 13h5"/>',
  swap: '<path d="M4 8.5h14M15 5.5l3 3-3 3"/><path d="M20 15.5H6M9 12.5l-3 3 3 3"/>',
  layers: '<path d="M12 3.5 3.5 8l8.5 4.5 8.5-4.5z"/><path d="m3.5 12 8.5 4.5 8.5-4.5"/><path d="m3.5 16 8.5 4.5 8.5-4.5"/>',
  dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  'external': '<path d="M13 4.5h6.5V11"/><path d="M19.5 4.5 11 13"/><path d="M18 14.5v4A2 2 0 0 1 16 20.5H6A2 2 0 0 1 4 18.5v-10A2 2 0 0 1 6 6.5h4"/>',
};

function icon(name, cls) {
  return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}

/* ------------------------------ 基础工具 ------------------------------ */
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const sleep = ms => new Promise(r => setTimeout(r, ms));

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function parseTime(iso) {
  if (!iso) return NaN;
  return new Date(String(iso).replace(/(\.\d{3})\d+/, '$1')).getTime();
}
function fmtBytes(n) {
  if (n == null || isNaN(n)) return '—';
  n = Number(n);
  if (n < 0) n = 0;
  if (n < 1024) return Math.round(n) + ' B';
  const u = ['KB', 'MB', 'GB', 'TB', 'PB'];
  let i = -1;
  do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
  return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + ' ' + u[i];
}
function splitBytes(n) {
  n = Math.max(0, Number(n) || 0);
  if (n < 1024) return { v: String(Math.round(n)), u: 'B' };
  const u = ['KB', 'MB', 'GB', 'TB', 'PB'];
  let i = -1;
  do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
  return { v: n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2), u: u[i] };
}
function rateParts(bps) {
  bps = Math.max(0, Number(bps) || 0);
  if (bps < 1024) return { v: bps.toFixed(0), u: 'B/s' };
  if (bps < 1024 * 1024) return { v: (bps / 1024).toFixed(1), u: 'KB/s' };
  if (bps < 1024 * 1024 * 1024) return { v: (bps / 1048576).toFixed(2), u: 'MB/s' };
  return { v: (bps / 1073741824).toFixed(2), u: 'GB/s' };
}
function fmtUptime(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  if (I18n && I18n.isEn()) {
    if (sec < 60) return sec + ' sec';
    if (sec < 3600) return Math.floor(sec / 60) + ' min';
    if (sec < 86400) return Math.floor(sec / 3600) + ' h ' + Math.floor((sec % 3600) / 60) + ' min';
    return Math.floor(sec / 86400) + ' d ' + Math.floor((sec % 86400) / 3600) + ' h';
  }
  if (sec < 60) return sec + ' 秒';
  if (sec < 3600) return Math.floor(sec / 60) + ' 分钟';
  if (sec < 86400) return Math.floor(sec / 3600) + ' 小时 ' + Math.floor((sec % 3600) / 60) + ' 分钟';
  return Math.floor(sec / 86400) + ' 天 ' + Math.floor((sec % 86400) / 3600) + ' 小时';
}
function fmtRel(iso) {
  const t = typeof iso === 'number' ? iso : parseTime(iso);
  if (isNaN(t)) return '—';
  const d = Date.now() - t;
  if (I18n && I18n.isEn()) {
    if (d < 5000) return 'just now';
    if (d < 60000) return Math.floor(d / 1000) + 's ago';
    if (d < 3600000) return Math.floor(d / 60000) + 'm ago';
    if (d < 86400000) return Math.floor(d / 3600000) + 'h ago';
    if (d < 86400000 * 30) return Math.floor(d / 86400000) + 'd ago';
    const dt = new Date(t);
    return dt.toLocaleString('en-US', { month: 'short', day: 'numeric' });
  }
  if (d < 5000) return '刚刚';
  if (d < 60000) return Math.floor(d / 1000) + ' 秒前';
  if (d < 3600000) return Math.floor(d / 60000) + ' 分钟前';
  if (d < 86400000) return Math.floor(d / 3600000) + ' 小时前';
  if (d < 86400000 * 30) return Math.floor(d / 86400000) + ' 天前';
  const dt = new Date(t);
  return (dt.getMonth() + 1) + ' 月 ' + dt.getDate() + ' 日';
}
function fmtClock(iso) {
  const t = typeof iso === 'number' ? iso : parseTime(iso);
  if (isNaN(t)) return '';
  const d = new Date(t);
  const p = n => String(n).padStart(2, '0');
  return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}
function shortId(id) { return String(id || '').split('-')[0] || '—'; }
function baseName(p) { return String(p || '').split(/[\\/]/).filter(Boolean).pop() || ''; }
function shortPath(p, max) {
  p = String(p || '');
  if (p.length <= max) return p;
  const parts = p.split(/(?=[\\/])/);
  let tail = '';
  for (let i = parts.length - 1; i >= 0; i--) {
    if (tail && (tail + parts[i]).length > max - 8) break;
    tail = parts[i] + tail;
  }
  if (!tail) tail = p.slice(-(max - 6));
  const head = p.slice(0, Math.max(2, max - tail.length - 1));
  return head + '…' + tail;
}

const AV_COLORS = [
  ['#2B2F3A', '#454C5C'], ['#343B4A', '#525B6E'], ['#3F4654', '#616B7E'], ['#2A2E37', '#4E5565'],
  ['#474E5E', '#6B7385'], ['#30343F', '#565E70'], ['#3A4150', '#5D6678'], ['#252932', '#4A5263'],
];
function avatarStyle(seed) {
  const s = String(seed || '?');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const c = AV_COLORS[h % AV_COLORS.length];
  return 'background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')';
}
function initial(name) {
  const m = String(name || '?').trim().match(/[\u4e00-\u9fa5A-Za-z0-9]/);
  return (m ? m[0] : '?').toUpperCase();
}
function canonId(raw) {
  const s = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const parts = [];
  for (let i = 0; i < s.length; i += 7) parts.push(s.slice(i, i + 7));
  return parts.join('-');
}
function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
function cleanErr(e) {
  let m = String((e && e.message) || e || '未知错误');
  try { const j = JSON.parse(m); if (j && j.error) m = j.error; } catch (_) { /* ignore */ }
  return m.length > 320 ? m.slice(0, 320) + '…' : m;
}

/* ------------------------------ 全局状态 ------------------------------ */
const state = {
  ready: false,
  online: true,
  info: null,
  version: null,
  status: null,
  config: null,
  configJSON: '',
  configRev: 0,
  connections: null,
  statsDevice: {},
  statsFolder: {},
  discovery: {},
  pending: { devices: {}, folders: {} },
  dbStatus: {},
  events: [],
  eventCursor: 0,
  eventFilter: 'all',
  rate: { down: 0, up: 0 },
  totals: { in: 0, out: 0 },
  renderedPage: null,
  renderedRev: -1,
  renderedOnline: null,
  renderedSig: null,
  renderedTask: null,
  lastPageShown: null,
  taskId: null,
  taskView: {
    localPath: '', remotePath: '',
    localData: null, remoteData: null,
    deviceID: '', completion: null,
    search: { local: '', remote: '' },
    selected: new Set(),
    token: 0, loading: false,
  },
  jobs: [],          // 任务清单（源文件夹 → 目标文件夹），来自 /shell/jobs/list
  jobsRev: 0,        // 任务结构版本号：仅结构变化时 +1，避免高频整页重建
  jobsSig: '',
  jobStatus: {},     // 本地同步引擎进度
  jobSummary: {},    // 最近一次分析的差异汇总
};
function jobById(id) { return state.jobs.find(j => j.id === id) || null; }
function jobStateOf(id) {
  const j = jobById(id) || {};
  return { lastAnalyze: j.lastAnalyze || 0, lastSync: j.lastSync || 0 };
}
function folderIdOf(j) { return j && j.targetType === 'device' ? 'st-' + j.id : ''; }
const samples = [];
let prevTotals = null;

/* ------------------------------ API 封装 ------------------------------ */
async function api(method, path, body) {
  const res = await fetch('/api' + path, {
    method,
    cache: 'no-store',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    let msg = text || ('HTTP ' + res.status);
    try { const j = JSON.parse(text); if (j && j.error) msg = j.error; } catch (_) { /* ignore */ }
    throw new Error(msg);
  }
  return text.trim() ? JSON.parse(text) : null;
}
async function shellPost(route, body) {
  const res = await fetch('/shell/' + route, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(j.error || ('HTTP ' + res.status));
  return j;
}
async function shellGet(route) {
  const res = await fetch('/shell/' + route, { cache: 'no-store' });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(j.error || ('HTTP ' + res.status));
  return j;
}

/* ------------------------------ Toast ------------------------------ */
function toast(msg, kind = 'info', ms = 3200) {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.innerHTML = icon(kind === 'ok' ? 'check' : kind === 'err' ? 'alert' : 'info') + '<span>' + esc(msg) + '</span>';
  box.appendChild(el);
  if (I18n) I18n.apply(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 220); }, ms);
}

/* ------------------------------ 业务判断 ------------------------------ */
function isOnline(deviceID) {
  const c = state.connections && state.connections.connections && state.connections.connections[deviceID];
  return !!(c && c.connected);
}
function selfLanAddrs() {
  const out = [];
  const m = (state.status && state.status.connectionServiceStatus) || {};
  for (const k of Object.keys(m)) {
    if (!k.startsWith('tcp://')) continue;
    for (const a of (m[k].lanAddresses || [])) {
      if (a.indexOf('0.0.0.0') >= 0 || a.indexOf('[') === 0 || a.startsWith('quic')) continue;
      if (out.indexOf(a) < 0) out.push(a);
    }
  }
  return out;
}
const STATE_ZH = {
  idle: '空闲', scanning: '扫描中', syncing: '同步中', 'sync-preparing': '准备同步',
  'sync-waiting': '等待同步', 'scan-waiting': '等待扫描', error: '错误',
};
function folderStatus(f, db) {
  db = db || {};
  let key, label, tone, pulse = false;
  if (f.paused) { key = 'paused'; label = '已暂停'; tone = 'amber'; }
  else if (db.error || db.state === 'error') { key = 'error'; label = '出错'; tone = 'red'; }
  else if (db.state === 'scanning') { key = 'scanning'; label = '扫描中'; tone = 'blue'; pulse = true; }
  else if (db.state === 'syncing') { key = 'syncing'; label = '同步中'; tone = 'blue'; pulse = true; }
  else if (db.state === 'sync-preparing' || db.state === 'sync-waiting') { key = 'waiting'; label = '准备同步'; tone = 'blue'; pulse = true; }
  else if (db.state === 'scan-waiting') { key = 'waiting'; label = '等待扫描'; tone = 'gray'; }
  else if (db.state === 'idle') {
    if ((db.needTotalItems || 0) > 0) { key = 'need'; label = '等待对端'; tone = 'amber'; }
    else if ((db.globalTotalItems || 0) === 0 && (db.localTotalItems || 0) === 0) { key = 'empty'; label = '空闲'; tone = 'gray'; }
    else { key = 'ok'; label = '已同步'; tone = 'green'; }
  } else if (!db.state) { key = 'unknown'; label = '加载中'; tone = 'gray'; pulse = true; }
  else { key = 'unknown'; label = STATE_ZH[db.state] || db.state; tone = 'gray'; }

  let progress = 0;
  if (db.globalBytes > 0) progress = clamp(Math.round(((db.inSyncBytes || 0) / db.globalBytes) * 100), 0, 100);
  else if (db.state === 'idle' || db.state === 'scanning') progress = 100;

  let barTone = '';
  if (key === 'ok') barTone = 'green';
  else if (tone === 'amber') barTone = 'amber';
  else if (tone === 'red') barTone = 'red';

  let pctText = progress + '%';
  if (key === 'paused') pctText = '已暂停';
  let hint = '同步进度';
  if (key === 'scanning') hint = '正在扫描本地文件…';
  else if (key === 'syncing' || key === 'waiting') hint = '同步进度（还有 ' + (db.needTotalItems || 0) + ' 项待同步）';
  else if (key === 'ok') hint = '本机与全局索引一致';
  else if (key === 'empty') hint = '文件夹为空';
  else if (key === 'paused') hint = '暂停期间不会传输任何数据';
  else if (key === 'error') hint = '同步出现错误';

  return { key, label, tone, pulse, progress, barTone, pctText, hint };
}
const TYPE_ZH = { sendreceive: '双向同步', sendonly: '仅发送', receiveonly: '仅接收' };
const DIR_NAME = { to: '单向：源 → 目标', both: '双向：源 ↔ 目标', mirror: '镜像：源 → 目标（删除多余）' };
const DIR_SHORT = { to: '单向', both: '双向', mirror: '镜像' };

/* 任务状态：本地任务用分析快照/引擎进度，设备任务沿用 Syncthing 的 db/status */
function jobStatusOf(j) {
  const p = state.jobStatus[j.id];
  if (p && p.running) {
    const total = p.total || 0, done = p.done || 0;
    const progress = total ? clamp(Math.round(done / total * 100), 0, 100) : 100;
    return { key: 'syncing', label: '同步中', tone: 'blue', pulse: true,
             progress, barTone: '', pctText: progress + '%', hint: '正在处理 ' + done + '/' + total + ' 项' };
  }
  if (j.paused) return { key: 'paused', label: '已暂停', tone: 'amber', pulse: false,
                         progress: 0, barTone: '', pctText: '已暂停', hint: '暂停期间不会传输任何数据' };
  if (j.targetType === 'device') return folderStatus({ paused: false }, state.dbStatus[folderIdOf(j)] || {});
  const s = state.jobSummary[j.id];
  const diff = s ? (s['only-local'] || 0) + (s['only-remote'] || 0) + (s.changed || 0) + (s.conflict || 0) : 0;
  const total = s ? Object.keys(s).reduce((n, k) => n + (Number(s[k]) || 0), 0) : 0;
  const progress = total ? clamp(Math.round((total - diff) / total * 100), 0, 100) : 100;
  if (diff > 0) return { key: 'need', label: '待同步 ' + diff + ' 项', tone: 'amber', pulse: false,
                         progress, barTone: 'amber', pctText: progress + '%', hint: '存在 ' + diff + ' 项差异' };
  return { key: 'ok', label: '已同步', tone: 'green', pulse: false,
           progress: 100, barTone: 'green', pctText: '100%', hint: '源文件夹与目标文件夹一致' };
}

/* ------------------------------ 数据轮询 ------------------------------ */
async function pollCore() {
  try {
    const st = await api('GET', '/rest/system/status');
    state.status = st;
    markOnline(true);
    const folders = (state.config && state.config.folders) || [];
    const list = await Promise.all(folders.map(f =>
      api('GET', '/rest/db/status?folder=' + encodeURIComponent(f.id)).catch(() => null)));
    const map = {};
    folders.forEach((f, i) => { map[f.id] = list[i]; });
    state.dbStatus = map;
  } catch (e) {
    markOnline(false);
  }
  scheduleRender();
}
async function pollConfig() {
  try {
    const cfg = await api('GET', '/rest/config');
    const s = JSON.stringify(cfg);
    if (s !== state.configJSON) { state.config = cfg; state.configJSON = s; state.configRev++; }
  } catch (e) { /* 守护进程不可达时保留旧配置 */ }
  scheduleRender();
}
/* 任务清单由外壳维护（jobs.json），结构签名不变时只更新进度等高频值 */
async function pollJobs() {
  try {
    const r = await shellGet('jobs/list');
    const jobs = r.jobs || [];
    state.jobStatus = r.status || {};
    if (r.summary) state.jobSummary = r.summary;
    const sig = JSON.stringify(jobs);
    if (sig !== state.jobsSig) {
      state.jobs = jobs;
      state.jobsSig = sig;
      state.jobsRev++;
    }
  } catch (e) { /* 外壳暂不可用时保留旧清单 */ }
  scheduleRender();
}
async function waitJobDone(id, timeoutMs = 30000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const p = state.jobStatus[id];
    if (!p || !p.running) return p || null;
    await sleep(350);
    await pollJobs();
  }
  return state.jobStatus[id] || null;
}
async function pollSlow() {
  try {
    const [sd, sf, disc, pd, pf] = await Promise.all([
      api('GET', '/rest/stats/device').catch(() => ({})),
      api('GET', '/rest/stats/folder').catch(() => ({})),
      api('GET', '/rest/system/discovery').catch(() => ({})),
      api('GET', '/rest/cluster/pending/devices').catch(() => ({})),
      api('GET', '/rest/cluster/pending/folders').catch(() => ({})),
    ]);
    state.statsDevice = sd || {};
    state.statsFolder = sf || {};
    state.discovery = disc || {};
    state.pending = { devices: pd || {}, folders: pf || {} };
  } catch (e) { /* ignore */ }
  scheduleRender();
}
async function tickTraffic() {
  try {
    const c = await api('GET', '/rest/system/connections');
    state.connections = c;
    const t = c.total || { inBytesTotal: 0, outBytesTotal: 0 };
    if (prevTotals) {
      const down = Math.max(0, t.inBytesTotal - prevTotals.inBytesTotal);
      const up = Math.max(0, t.outBytesTotal - prevTotals.outBytesTotal);
      samples.push({ down, up });
      if (samples.length > 60) samples.shift();
      state.rate = { down, up };
    }
    prevTotals = { inBytesTotal: t.inBytesTotal, outBytesTotal: t.outBytesTotal };
    state.totals = { in: t.inBytesTotal, out: t.outBytesTotal };
    markOnline(true);
  } catch (e) { markOnline(false); }
  scheduleRender();
}

/* ------------------------------ 事件流 → 动态 ------------------------------ */
const EVENT_FILTER = [
  'StateChanged', 'DeviceConnected', 'DeviceDisconnected', 'FolderCompletion',
  'LocalIndexUpdated', 'RemoteIndexUpdated', 'ItemFinished', 'FolderErrors',
  'PendingDevicesChanged', 'PendingFoldersChanged', 'StartupComplete',
].join(',');

function eventDisplay(ev) {
  const d = ev.data || {};
  const devName = id => {
    const dv = ((state.config && state.config.devices) || []).find(x => x.deviceID === id);
    return (dv && dv.name) || shortId(id);
  };
  const folderName = id => {
    const f = ((state.config && state.config.folders) || []).find(x => x.id === id);
    return (f && (f.label || f.id)) || id;
  };
  switch (ev.type) {
    case 'StartupComplete':
      return { cat: 'sys', tone: 'blue', ico: 'zap', title: '同步服务已就绪', detail: '守护进程启动完成，正在监听局域网同步请求' };
    case 'DeviceConnected':
      return { cat: 'conn', tone: 'green', ico: 'wifi', title: devName(d.device) + ' 已连接', detail: d.addr ? '连接地址 ' + d.addr : '加密连接已建立' };
    case 'DeviceDisconnected':
      return { cat: 'conn', tone: 'amber', ico: 'link', title: devName(d.device) + ' 已断开', detail: d.err ? String(d.err) : '连接已关闭，等待重连' };
    case 'StateChanged': {
      const from = STATE_ZH[d.from] || d.from || '—';
      const to = STATE_ZH[d.to] || d.to || '—';
      return { cat: 'sync', tone: d.to === 'error' ? 'red' : d.to === 'idle' ? 'green' : 'blue', ico: 'refresh',
        title: '文件夹「' + folderName(d.folder) + '」状态变更', detail: from + ' → ' + to };
    }
    case 'FolderCompletion': {
      const p = Math.round(Number(d.completion) || 0);
      return { cat: 'sync', tone: p >= 100 ? 'green' : 'blue', ico: p >= 100 ? 'check' : 'download',
        title: '「' + folderName(d.folder) + '」同步进度 ' + p + '%', detail: '来自 ' + devName(d.device) + ' 的完成度统计' };
    }
    case 'LocalIndexUpdated':
      return { cat: 'sync', tone: 'blue', ico: 'database', title: '「' + folderName(d.folder) + '」本地索引已更新', detail: '检测到 ' + (d.items != null ? d.items : 0) + ' 处变更' };
    case 'RemoteIndexUpdated':
      return { cat: 'sync', tone: 'blue', ico: 'arrow-down', title: '收到 ' + devName(d.device) + ' 的索引更新', detail: '文件夹「' + folderName(d.folder) + '」· ' + (d.items != null ? d.items : 0) + ' 项' };
    case 'ItemFinished': {
      const act = d.action === 'delete' || d.action === 'rmdir' ? '删除' : '同步';
      return { cat: 'sync', tone: d.error ? 'red' : 'green', ico: d.action === 'delete' ? 'trash' : 'check',
        title: '文件' + act + '：' + baseName(d.item), detail: '「' + folderName(d.folder) + '」' + (d.error ? ' · 失败：' + d.error : (d.size ? ' · ' + fmtBytes(d.size) : '')) };
    }
    case 'FolderErrors': {
      const errs = Array.isArray(d.errors) ? d.errors.join('；') : String(d.errors || '同步出错');
      return { cat: 'sync', tone: 'red', ico: 'alert', title: '「' + folderName(d.folder) + '」同步出错', detail: errs };
    }
    case 'PendingDevicesChanged':
      return { cat: 'conn', tone: 'violet', ico: 'devices', title: '收到新的设备连接请求', detail: '可在「传输活动」顶部查看并一键添加' };
    case 'PendingFoldersChanged':
      return { cat: 'conn', tone: 'violet', ico: 'folder', title: '收到新的文件夹共享提议', detail: '可在「传输活动」顶部查看详情' };
    default:
      return null;
  }
}
function ingestEvents(list) {
  if (!Array.isArray(list) || !list.length) return;
  let changed = false;
  for (const ev of list) {
    if (ev.id > state.eventCursor) state.eventCursor = ev.id;
    const disp = eventDisplay(ev);
    if (!disp) continue;
    const uid = ev.time + '|' + ev.type + '|' + ev.id;
    if (state.events.some(e => e.uid === uid)) continue;
    state.events.unshift(Object.assign({ uid, type: ev.type, time: ev.time, ts: parseTime(ev.time), id: ev.id }, disp));
    changed = true;
    if (ev.type === 'DeviceConnected' || ev.type === 'DeviceDisconnected' || ev.type === 'StateChanged') {
      pollCore(); tickTraffic();
    }
    if (ev.type === 'PendingDevicesChanged' || ev.type === 'PendingFoldersChanged') pollSlow();
  }
  if (state.events.length > 150) state.events.length = 150;
  if (changed) scheduleRender();
}
async function eventsLoop() {
  while (true) {
    try {
      const evs = await api('GET', '/rest/events?since=' + state.eventCursor + '&timeout=20&limit=200&events=' + encodeURIComponent(EVENT_FILTER));
      if (Array.isArray(evs) && evs.length) ingestEvents(evs);
    } catch (e) {
      await sleep(2500);
      state.eventCursor = 0; // 守护进程可能已重启，重置游标（按 uid 去重）
    }
  }
}

/* ------------------------------ 折线图 ------------------------------ */
function drawTrafficChart(canvas, data) {
  if (!canvas || !canvas.clientWidth) return;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const css = getComputedStyle(document.documentElement);
  const cDown = css.getPropertyValue('--chart-down').trim() || '#1E2128';
  const cUp = css.getPropertyValue('--chart-up').trim() || '#8C94A3';
  const cGrid = css.getPropertyValue('--chart-grid').trim() || 'rgba(102,110,124,.16)';

  const N = 60;
  const arr = data.slice(-N);
  while (arr.length < N) arr.unshift({ down: 0, up: 0 });
  const maxV = Math.max(1024, ...arr.map(s => Math.max(s.down, s.up))) * 1.15;
  const padT = 6, padB = 4, padX = 2;

  // 横向网格线
  ctx.strokeStyle = cGrid;
  ctx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    const y = Math.round(padT + (h - padT - padB) * (i / 4)) + 0.5;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  const drawSeries = (key, color) => {
    const pts = arr.map((s, i) => ({
      x: padX + (w - padX * 2) * (i / (N - 1)),
      y: h - padB - (Math.max(0, s[key]) / maxV) * (h - padT - padB),
    }));
    // 平滑曲线
    const path = new Path2D();
    path.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1], p1 = pts[i];
      const mx = (p0.x + p1.x) / 2;
      path.bezierCurveTo(mx, p0.y, mx, p1.y, p1.x, p1.y);
    }
    // 渐变填充
    const fill = new Path2D(path);
    fill.lineTo(pts[pts.length - 1].x, h - padB);
    fill.lineTo(pts[0].x, h - padB);
    fill.closePath();
    const g = ctx.createLinearGradient(0, padT, 0, h);
    g.addColorStop(0, color + '44');
    g.addColorStop(1, color + '00');
    ctx.fillStyle = g;
    ctx.fill(fill);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(path);
    // 末端圆点
    const last = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(last.x - 1, last.y, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  drawSeries('down', cDown);
  drawSeries('up', cUp);
}

/* ------------------------------ 弹窗 ------------------------------ */
let modalState = null;
function openModal(html, opts) {
  opts = opts || {};
  $('#modalRoot').innerHTML = '<div class="modal-backdrop" data-backdrop="1"><div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div></div>';
  if (I18n) I18n.apply($('#modalRoot'));
  modalState = opts;
  setTimeout(() => {
    const f = $('#modalRoot input:not([disabled]):not([type=checkbox]), #modalRoot textarea');
    if (f) f.focus();
  }, 40);
}
function closeModal() {
  const st = modalState;
  modalState = null;
  $('#modalRoot').innerHTML = '';
  if (st && typeof st.onClose === 'function') st.onClose();
}
function confirmDialog(opts) {
  return new Promise(resolve => {
    openModal(
      '<div class="modal-head"><div><h3>' + esc(opts.title) + '</h3></div><button class="icon-btn" data-act="modal-close">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="confirm-msg">' + opts.html + '</div></div>' +
      '<div class="modal-foot"><button class="btn ghost" data-act="modal-close">取消</button><button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" id="cfOk">' + esc(opts.okText || '确定') + '</button></div>',
      { onClose: () => resolve(false) }
    );
    $('#cfOk').addEventListener('click', () => {
      modalState.onClose = null;
      closeModal();
      resolve(true);
    });
  });
}

/* ------------------------------ 小工具动作 ------------------------------ */
async function copyText(text, label) {
  if (!text) return;
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (_) { /* fallback */ }
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); ok = true;
    } catch (_) { /* ignore */ }
  }
  toast(ok ? '已复制' + (label || '') + '到剪贴板' : '复制失败，请手动选择文本复制', ok ? 'ok' : 'err');
}
async function shellOpen(path) {
  if (!path) return;
  try { await shellPost('open', { path }); }
  catch (e) { toast(cleanErr(e), 'err'); }
}
async function folderScan(id) { return analyzeTask(id); }
/* ---- GoodSync 式两阶段：分析（只比较）/ 同步（执行差异项） ---- */
function commitSig() {
  const cfg = state.config || { folders: [], devices: [] };
  const others = (cfg.devices || []).filter(d => d.deviceID !== (state.status && state.status.myID));
  state.renderedSig = contentSignature(currentPage(), cfg, others);
}
function refreshTaskInPlace(cfg) {
  if (currentPage() === 'task') {
    updateTaskSummary(cfg);
    updateTaskStatusBar();
    commitSig();
  } else {
    render(true);
  }
}
async function analyzeTask(id, quiet) {
  const j = jobById(id);
  if (!j) return;
  const r = await shellPost('jobs/analyze', { id });
  if (r.summary) state.jobSummary[id] = r.summary;
  await pollJobs(); await pollCore();
  if (currentPage() === 'task' && currentTaskId() === id) {
    paintLoading();
    await loadTaskFiles();
  }
  refreshTaskInPlace(state.config || { folders: [], devices: [] });
  if (!quiet) {
    const n = r.summary ? (r.summary['only-local'] + r.summary['only-remote'] + r.summary.changed + r.summary.conflict) : 0;
    toast(r.device ? '分析完成：已重新扫描远端索引' : '分析完成：发现 ' + n + ' 项差异', 'ok', 2200);
  }
}
async function syncTask(id, quiet) {
  const j = jobById(id);
  if (!j) return;
  const r = await shellPost('jobs/sync', { id });
  await pollJobs(); await pollCore();
  if (currentPage() === 'task' && currentTaskId() === id) {
    paintLoading();
    await loadTaskFiles();
  }
  refreshTaskInPlace(state.config || { folders: [], devices: [] });
  if (!quiet) {
    toast(r.device ? '已开始同步「' + j.name + '」（由 Syncthing 内核持续传输）'
                   : '已开始同步「' + j.name + '」：' + (r.total || 0) + ' 项差异', 'ok', 2400);
  }
  if (!r.device) {
    const p = await waitJobDone(id);
    await pollJobs();
    if (currentPage() === 'task' && currentTaskId() === id) await loadTaskFiles();
    refreshTaskInPlace(state.config || { folders: [], devices: [] });
    if (p && p.errors && p.errors.length) toast('同步完成，但有 ' + p.errors.length + ' 项出错：' + p.errors[0], 'err', 5000);
    else if (p && !quiet) toast('同步完成：复制 ' + (p.copied || 0) + ' 项，删除 ' + (p.deleted || 0) + ' 项', 'ok', 2600);
  }
}
async function analyzeAll() {
  const jobs = state.jobs.slice();
  if (!jobs.length) { toast('还没有同步任务', 'info'); return; }
  for (const j of jobs) { try { await analyzeTask(j.id, true); } catch (e) { /* 单个任务失败不影响其余 */ } }
  render(true);
  toast('全部分析完成：共 ' + jobs.length + ' 个任务', 'ok');
}
async function syncAll() {
  const jobs = state.jobs.slice();
  if (!jobs.length) { toast('还没有同步任务', 'info'); return; }
  for (const j of jobs) { try { await syncTask(j.id, true); } catch (e) { /* 单个任务失败不影响其余 */ } }
  render(true);
  toast('已触发全部 ' + jobs.length + ' 个任务的同步', 'ok');
}
function syncCheckboxes() {
  const v = state.taskView;
  $$('.fcheck:not(.all)').forEach(c => {
    const want = v.selected.has(c.dataset.key);
    if (c.checked !== want) c.checked = want;
    const row = c.closest('.file-row');
    if (row) row.classList.toggle('f-sel', want);
  });
  ['local', 'remote'].forEach(side => {
    const all = $('.fcheck.all[data-side="' + side + '"]');
    if (!all) return;
    const rows = $$('#pane-body-' + side + ' .fcheck:not(.all)');
    all.checked = rows.length > 0 && rows.every(c => c.checked);
    all.indeterminate = !all.checked && rows.some(c => c.checked);
  });
}
function selectDiff() {
  const v = state.taskView;
  ['local', 'remote'].forEach(side => {
    const d = side === 'local' ? v.localData : v.remoteData;
    if (!d) return;
    d.entries.forEach(e => { if (e.diff && e.diff !== 'same') v.selected.add(side + '|' + e.path); });
  });
  syncCheckboxes();
  updateTaskStatusBar();
}
function selectClear() {
  state.taskView.selected.clear();
  syncCheckboxes();
  updateTaskStatusBar();
}
async function syncSelected() {
  if (!state.taskView.selected.size) { toast('请先勾选要同步的差异项，或使用「全选差异项」', 'info'); return; }
  const id = currentTaskId(), j = jobById(id);
  if (!j) return;
  const keys = Array.from(state.taskView.selected);
  const r = await shellPost('jobs/sync', { id, keys });
  if (j.targetType === 'device') {
    toast('远端设备任务由 Syncthing 内核持续同步，将处理该任务全部差异项', 'ok', 4200);
  } else {
    toast('已开始同步勾选的 ' + (r.total || 0) + ' 项差异', 'ok', 2200);
  }
  await pollJobs();
  if (j.targetType !== 'device') {
    const p = await waitJobDone(id);
    await pollJobs();
    if (p && p.errors && p.errors.length) toast('同步完成，但有 ' + p.errors.length + ' 项出错：' + p.errors[0], 'err', 5000);
    else if (p) toast('同步完成：复制 ' + (p.copied || 0) + ' 项，删除 ' + (p.deleted || 0) + ' 项', 'ok', 2600);
  }
  if (currentPage() === 'task' && currentTaskId() === id) { paintLoading(); await loadTaskFiles(); }
  selectClear();
  refreshTaskInPlace(state.config || { folders: [], devices: [] });
}

async function folderTogglePause(id) {
  const j = jobById(id);
  if (!j) return;
  await shellPost('jobs/pause', { id, paused: !j.paused });
  toast(!j.paused ? '已暂停「' + j.name + '」' : '已恢复「' + j.name + '」', 'ok');
  await pollJobs(); await pollConfig(); await pollCore();
}
async function folderDelete(id) {
  const j = jobById(id);
  if (!j) return;
  const ok = await confirmDialog({
    title: '删除同步任务？',
    html: '将从任务清单中移除 <b>「' + esc(j.name) + '」</b>。<br><br>源文件夹（' + esc(j.source) +
      '）与目标位置的文件<b>都不会被删除</b>，仅停止该任务的同步。',
    okText: '删除任务', danger: true,
  });
  if (!ok) return;
  await shellPost('jobs/delete', { id });
  toast('已删除任务「' + j.name + '」', 'ok');
  if (currentPage() === 'task' && currentTaskId() === id) location.hash = '#/dashboard';
  await pollJobs(); await pollConfig(); await pollCore();
}
async function deviceTogglePause(id) {
  const d = ((state.config && state.config.devices) || []).find(x => x.deviceID === id);
  if (!d) return;
  await api('PATCH', '/rest/config/devices/' + encodeURIComponent(id), { paused: !d.paused });
  toast(!d.paused ? '已暂停与「' + (d.name || shortId(id)) + '」的连接' : '已恢复与「' + (d.name || shortId(id)) + '」的连接', 'ok');
  await pollConfig(); await pollCore();
}
async function deviceDelete(id) {
  const d = ((state.config && state.config.devices) || []).find(x => x.deviceID === id);
  if (!d) return;
  const ok = await confirmDialog({
    title: '移除此设备？',
    html: '将不再与设备 <b>' + esc(d.name || shortId(id)) + '</b> 同步任何文件夹，并断开当前连接。<br><br>本机文件不受影响；对方设备上的数据也不会被删除。',
    okText: '移除设备', danger: true,
  });
  if (!ok) return;
  await api('DELETE', '/rest/config/devices/' + encodeURIComponent(id));
  toast('已移除设备「' + (d.name || shortId(id)) + '」', 'ok');
  await pollConfig(); await pollCore();
}

/* ------------------------------ 页面骨架 ------------------------------ */
function routePath() {
  return (location.hash || '').replace(/^#\/?/, '').split('?')[0];
}
function currentPage() {
  const p = routePath();
  if (p.indexOf('task/') === 0) return 'task';
  return ['dashboard', 'devices', 'activity', 'settings'].indexOf(p) >= 0 ? p : 'dashboard';
}
function currentTaskId() {
  const p = routePath();
  if (p.indexOf('task/') !== 0) return '';
  try { return decodeURIComponent(p.slice(5)); } catch (_) { return p.slice(5); }
}
function currentTask() {
  return jobById(currentTaskId());
}

/* 只在 HTML 真正变化时才写 DOM：相同内容不重写可避免重绘闪烁、丢失焦点/滚动位置 */
const htmlCache = new WeakMap();
function setHTML(el, html) {
  if (!el || htmlCache.get(el) === html) return;
  el.innerHTML = html;
  htmlCache.set(el, html);
  if (I18n) I18n.apply(el);
}

/* 在线状态加迟滞：单次请求抖动不触发整页「连接中断」横幅闪现 */
let onlineFails = 0;
function markOnline(ok) {
  if (ok) { onlineFails = 0; state.online = true; }
  else if (++onlineFails >= 3) state.online = false;
}

let renderPending = false;
function scheduleRender() {
  if (renderPending) return;
  renderPending = true;
  requestAnimationFrame(() => { renderPending = false; render(); });
}

/* 影响 DOM 结构的低频状态签名；速率/累计流量/运行时长等高频值走定点更新 */
function contentSignature(page, cfg, others) {
  const st = state.status || {};
  const db = Object.keys(state.dbStatus).sort().map(id => {
    const d = state.dbStatus[id] || {};
    return [id, d.state, d.localFiles, d.localBytes, d.globalFiles, d.globalBytes,
      d.needTotalItems, d.inSyncBytes, d.error || ''];
  });
  const conns = state.connections || {};
  const conn = Object.keys(conns.connections || {}).sort().map(id => {
    const c = conns.connections[id] || {};
    return [id, !!c.connected, c.address || '', c.type || ''];
  });
  const stats = Object.keys(state.statsDevice || {}).sort().map(id =>
    [id, (state.statsDevice[id] || {}).lastSeen || '']);
  return JSON.stringify([
    page, currentTaskId(), state.configRev, state.jobsRev, state.online, st.myID,
    others.map(d => [d.deviceID, d.name, !!d.paused]),
    db, conn, stats, Object.keys(state.statsFolder || {}).sort(),
    state.events.slice(0, 20).map(e => e.uid),
    Object.keys(state.pending.devices || {}).sort(), Object.keys(state.pending.folders || {}).sort(),
    Object.keys(state.discovery || {}).length,
    state.eventFilter,
  ]);
}

/* 高频数值的定点刷新，不重建页面 */
function updateLiveValues() {
  const st = state.status || {};
  const sub = $('#daemonCard #daemonSub');
  if (sub && state.online) {
    setHTML(sub, '同步内核 ' + esc((state.version && state.version.version) || '') +
      '<br>已运行 ' + fmtUptime(st.uptime || 0));
  }
  const rate = state.rate || { down: 0, up: 0 };
  const d = rateParts(rate.down), u = rateParts(rate.up);
  const jp = $('#jobProgress');
  if (jp) {
    const running = Object.keys(state.jobStatus).filter(id => state.jobStatus[id].running);
    const txt = running.length
      ? T('正在同步 ' + running.length + ' 个任务 · ' + (state.jobStatus[running[0]].done || 0) + '/' + (state.jobStatus[running[0]].total || 0))
      : '';
    if (jp.textContent !== txt) jp.textContent = txt;
  }
  if (currentPage() === 'dashboard') {
    const jr = $('#jobRate');
    if (jr) {
      const txt = '↓ ' + d.v + ' ' + d.u + '/s · ↑ ' + u.v + ' ' + u.u + '/s';
      if (jr.textContent !== txt) jr.textContent = txt;
    }
  }
  if (currentPage() !== 'dashboard') return;
  const vals = $$('.rate-card .rate-val');
  if (vals[0]) setHTML(vals[0], d.v + '<small>' + d.u + '</small>');
  if (vals[1]) setHTML(vals[1], u.v + '<small>' + u.u + '</small>');
  const foot = $('.rate-foot > span');
  if (foot) setHTML(foot, '累计 ↓ ' + fmtBytes(state.totals.in) + ' · ↑ ' + fmtBytes(state.totals.out));
  const cv = $('#rateChart');
  if (cv) drawTrafficChart(cv, samples);
}

function render(force) {
  if (!state.ready) return;
  const page = currentPage();
  const taskId = currentTaskId();
  const cfg = state.config || { folders: [], devices: [] };
  const others = (cfg.devices || []).filter(d => d.deviceID !== (state.status && state.status.myID));
  const content = $('#content');
  content.classList.toggle('task-mode', page === 'task');
  state.taskId = taskId;
  updateSidebar(page, cfg, others);
  updateTopbar(page, cfg, others);

  const sig = contentSignature(page, cfg, others);
  // 任务工作台：状态变化时只更新顶部摘要，避免打断文件清单的浏览交互
  if (page === 'task' && !force && state.renderedPage === 'task' && state.renderedTask === taskId) {
    updateTaskSummary(cfg);
    updateTaskStatusBar();
    updateLiveValues();
    state.renderedSig = sig;
    return;
  }
  if (!force && sig === state.renderedSig) {
    updateLiveValues();
    return;
  }

  if (page === 'task' && state.renderedTask !== taskId) resetTaskView();

  let html = '';
  if (!state.online) {
    html += '<div class="offline-banner">' + icon('alert') + '<span>与同步内核的连接中断，正在自动重连… 如果长时间无法恢复，可在「设置」中重启守护进程或查看日志。</span></div>';
  }
  if (page === 'task') html += renderTask(cfg, others, taskId);
  else if (page === 'dashboard') html += renderDashboard(cfg, others);
  else if (page === 'devices') html += renderDevices(cfg, others);
  else if (page === 'activity') html += renderActivity();
  else if (page === 'settings') html += renderSettings(cfg);

  const key = page + '::' + taskId;
  const pageChanged = state.lastPageShown !== key;
  content.innerHTML = '<div class="page' + (pageChanged ? ' anim' : '') + '">' + html + '</div>';
  if (I18n) I18n.apply(content);
  if (pageChanged) content.scrollTop = 0;
  state.lastPageShown = key;
  state.renderedPage = page;
  state.renderedTask = page === 'task' ? taskId : null;
  state.renderedRev = state.configRev;
  state.renderedOnline = state.online;
  state.renderedSig = sig;

  if (page === 'dashboard') {
    const cv = $('#rateChart');
    if (cv) drawTrafficChart(cv, samples);
  }
  if (page === 'task') {
    updateTaskSummary(cfg);
    updateTaskStatusBar();
    loadTaskFiles();
  }
  updateLiveValues();
}

/* ------------------------ 侧边栏：任务清单 ------------------------ */
function renderTaskList(cfg, activeId) {
  const box = $('#taskList'), cnt = $('#taskCount');
  if (!box) return;
  const jobs = state.jobs;
  if (cnt) cnt.textContent = String(jobs.length);
  if (!jobs.length) {
    setHTML(box, '<div class="task-empty">还没有同步任务<br>点击上方「新建任务」开始</div>');
    return;
  }
  setHTML(box, jobs.map(j => {
    const inf = jobStatusOf(j);
    const dot = inf.tone === 'green' ? 'ok' : inf.tone === 'blue' ? 'busy' : inf.tone === 'amber' || inf.tone === 'red' ? 'warn' : 'off';
    return '<div class="task-item' + (activeId === j.id ? ' active' : '') + '" data-act="open-task" data-id="' + esc(j.id) + '" title="' + esc(j.name) + '">' +
      '<span class="task-ico">' + icon(j.direction === 'to' || j.direction === 'mirror' ? 'upload' : 'swap') + '</span>' +
      '<div class="task-main"><div class="task-name">' + esc(j.name) + '</div>' +
      '<div class="task-sub"><i class="task-dot ' + dot + '"></i>' + esc(inf.label) + ' · ' +
      (j.targetType === 'local' ? '本机文件夹' : '远端设备') + '</div></div>' +
      '<button class="icon-btn task-more" data-act="task-menu" data-id="' + esc(j.id) + '" title="任务管理">' + icon('dots') + '</button>' +
      '</div>';
  }).join(''));
}

function updateSidebar(page, cfg, others) {
  $$('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.nav === page));
  renderTaskList(cfg, currentTaskId());
  const nf = $('#navFolders'), nd = $('#navDevices'), na = $('#navActivity');
  if (nf) nf.textContent = (cfg.folders || []).length ? String(cfg.folders.length) : '';
  if (nd) nd.textContent = others.length ? String(others.length) : '';
  if (na) {
    const pend = Object.keys(state.pending.devices || {}).length + Object.keys(state.pending.folders || {}).length;
    na.classList.toggle('show', pend > 0);
  }
  const card = $('#daemonCard');
  if (!card) return;
  if (state.online) {
    setHTML(card,
      '<div class="daemon-row"><span class="pulse-dot ok"></span><div><div class="daemon-title">守护进程运行中</div>' +
      '<div class="daemon-sub" id="daemonSub"></div></div></div>' +
      '<button class="btn soft sm w100" data-act="open-datadir">' + icon('folder-open') + ' 打开数据目录</button>');
  } else {
    setHTML(card,
      '<div class="daemon-row"><span class="pulse-dot bad"></span><div><div class="daemon-title">连接中断</div>' +
      '<div class="daemon-sub">正在尝试重新连接守护进程…</div></div></div>' +
      '<button class="btn soft sm w100" data-act="refresh">' + icon('refresh') + ' 立即重试</button>');
  }
}

function updateTopbar(page, cfg, others) {
  const meta = {
    task: { t: () => { const j = currentTask(); return j ? j.name : '任务不存在'; }, s: () => {
      const j = currentTask();
      if (!j) return '该任务已被移除，请在左侧任务清单中选择其它任务';
      const inf = jobStatusOf(j);
      return '源文件夹 ' + dirArrow(j) + ' ' + (j.targetType === 'local' ? '目标文件夹' : '目标设备') +
        ' · ' + DIR_NAME[j.direction] + ' · ' + inf.label;
    } },
    dashboard: { t: '同步任务', s: () => {
      return '源文件夹 → 目标文件夹　·　目标可为本机任意文件夹，或局域网/互联网上的远端设备　·　' +
        (state.online ? '同步服务运行中' : '同步服务未连接');
    } },
    devices: { t: '设备管理', s: () => '通过设备 ID 建立加密连接，局域网与互联网均可，无需账号或中心服务器' },
    activity: { t: '传输活动', s: () => '实时记录连接、同步与索引事件，最近保留 150 条' },
    settings: { t: '设置', s: () => '设备名称、网络发现、限速与维护选项' },
  }[page];
  const ttl = typeof meta.t === 'function' ? meta.t() : meta.t;
  $('#pageTitle').textContent = T(ttl);
  const sub = $('#pageSub');
  const s = T(meta.s());
  if (sub.textContent !== s) sub.textContent = s;

  const refreshBtn = '<button class="btn soft icon" data-act="refresh" title="立即刷新">' + icon('refresh') + '</button>';
  let actions = '';
  if (page === 'task') actions = refreshBtn +
    '<button class="btn soft" data-act="task-menu" data-id="' + esc(currentTaskId()) + '">' + icon('settings') + ' 任务管理</button>';
  else if (page === 'dashboard' || page === 'folders') actions = '';
  else if (page === 'devices') actions = refreshBtn + '<button class="btn primary" data-act="add-device">' + icon('plus') + ' 添加设备</button>';
  else if (page === 'activity') actions = refreshBtn;
  const ta = $('#topActions');
  const akey = page + '::' + currentTaskId();
  if (ta.dataset.key !== akey) {
    ta.dataset.key = akey;
    ta.dataset.page = page;
    setHTML(ta, actions);
  }
}

/* ------------------------------ 总览页 ------------------------------ */
function kpiCard(opts) {
  return '<section class="card kpi"><div class="kpi-top"><span class="kpi-label">' + esc(opts.label) + '</span>' +
    '<span class="kpi-ico tone-' + opts.tone + '">' + icon(opts.ico) + '</span></div>' +
    '<div class="kpi-val">' + opts.val + '</div><div class="kpi-sub">' + esc(opts.sub) + '</div></section>';
}
function feedItem(e, compact) {
  return '<div class="feed-item"><div class="feed-ico tone-' + e.tone + '">' + icon(e.ico) + '</div>' +
    '<div><div class="feed-title">' + esc(e.title) + '</div>' + (e.detail ? '<div class="feed-detail">' + esc(e.detail) + '</div>' : '') + '</div>' +
    '<div class="feed-time" title="' + esc(fmtClock(e.ts)) + '">' + fmtRel(e.ts) + '</div></div>';
}
function idleDevLine(d) {
  const conn = (state.connections && state.connections.connections && state.connections.connections[d.deviceID]) || {};
  const online = isOnline(d.deviceID) && !d.paused;
  const stat = state.statsDevice[d.deviceID] || {};
  const lastSeenOk = stat.lastSeen && parseTime(stat.lastSeen) > 0;
  const name = d.name || shortId(d.deviceID);
  let pill = d.paused ? '<span class="pill tone-amber">已暂停</span>' :
    online ? '<span class="pill tone-green pulse"><i></i>在线</span>' : '<span class="pill tone-gray"><i></i>离线</span>';
  return '<div class="dev-line"><div class="avatar" style="' + avatarStyle(d.deviceID) + '">' + esc(initial(name)) + '</div>' +
    '<div class="dev-main"><div class="dev-name">' + esc(name) + '</div>' +
    '<div class="dev-sub">' + (online && conn.address ? esc(conn.address) : (lastSeenOk ? '最近在线 ' + fmtRel(stat.lastSeen) : '尚未连接过')) + '</div></div>' +
    '<div class="dev-side">' + pill + '</div></div>';
}

function renderDashboard(cfg, others) {
  const jobs = state.jobs;
  const rate = state.rate || { down: 0, up: 0 };
  const rpDown = rateParts(rate.down), rpUp = rateParts(rate.up);

  /* GoodSync 式主工具栏 */
  let html = '<section class="job-toolbar">' +
    '<div class="jt-left">' +
      '<button class="btn soft" data-act="analyze-all">' + icon('search') + ' 全部分析</button>' +
      '<button class="btn soft" data-act="sync-all">' + icon('swap') + ' 全部同步</button>' +
    '</div>' +
    '<div class="jt-right"><span class="jt-hint">源文件夹 → 目标文件夹　·　支持本机不同文件夹，也支持局域网/互联网远端设备</span>' +
      '<button class="btn soft icon" data-act="refresh" title="刷新">' + icon('refresh') + '</button></div>' +
    '</section>';

  html += '<section class="card job-table"><div class="job-thead job-grid">' +
    '<div>任务名称</div><div>源文件夹</div><div class="tc">方向</div>' +
    '<div>目标文件夹</div><div>状态</div><div>上次分析 / 同步</div><div class="tc">操作</div>' +
    '</div>';
  if (!jobs.length) {
    html += '<div class="job-empty">' + icon('layers') +
      '<h3>还没有同步任务</h3><p>在左侧任务清单点「新建任务」，指定「源文件夹」与「目标文件夹」。<br>目标可以是本机另一个文件夹（无需网络），也可以是远端设备上的同步目录。</p></div>';
  } else {
    html += jobs.map(j => jobRowHtml(j, cfg)).join('');
  }
  html += '</section>';

  const totalNeed = jobs.reduce((a, j) => {
    const s = state.jobSummary[j.id];
    if (s) return a + (s['only-local'] || 0) + (s['only-remote'] || 0) + (s.changed || 0) + (s.conflict || 0);
    return a + ((state.dbStatus[folderIdOf(j)] || {}).needTotalItems || 0);
  }, 0);
  const idleCount = jobs.filter(j => jobStatusOf(j).key === 'ok').length;
  html += '<div class="job-statusbar" id="jobStatusBar">' +
    '<span>' + icon('layers') + ' 共 <b>' + jobs.length + '</b> 个任务</span><span class="js-sep"></span>' +
    '<span>已同步 <b class="ok">' + idleCount + '</b></span>' +
    '<span>待同步 <b class="warn">' + totalNeed + '</b> 项</span>' +
    '<span id="jobProgress"></span><span class="grow"></span>' +
    '<span id="jobRate">↓ ' + rpDown.v + ' ' + rpDown.u + '/s · ↑ ' + rpUp.v + ' ' + rpUp.u + '/s</span>' +
    '<span>累计 ' + fmtBytes(state.totals.in + state.totals.out) + '</span></div>';
  return html;
}

function jobRowHtml(j, cfg) {
  const inf = jobStatusOf(j);
  const js = jobStateOf(j.id);
  const dot = inf.tone === 'green' ? 'ok' : inf.tone === 'blue' ? 'busy' : inf.tone === 'amber' || inf.tone === 'red' ? 'warn' : 'off';
  const last = js.lastAnalyze ? ('分析 ' + fmtClock(js.lastAnalyze)) : '—';
  const tgt = targetLabel(j);
  return '<div class="job-row job-grid' + (j.paused ? ' paused' : '') + '" data-job="' + esc(j.id) + '">' +
    '<div class="job-name-cell"><span class="task-dot ' + dot + '"></span>' +
      '<div class="job-name-main"><div class="job-name" data-act="open-task" data-id="' + esc(j.id) + '" title="打开任务">' + esc(j.name) + '</div>' +
      '<div class="job-sub">' + esc(j.id) + ' · ' + esc(DIR_SHORT[j.direction]) + ' · ' +
      (j.targetType === 'local' ? '本机文件夹' : '远端设备') + '</div></div></div>' +
    '<div class="job-path" title="' + esc(j.source) + '"><span class="jp-side">源</span>' + esc(j.source) + '</div>' +
    '<div class="job-dir tc" title="' + esc(DIR_NAME[j.direction]) + '"><span class="dir-ico">' + esc(dirArrow(j)) + '</span></div>' +
    '<div class="job-path" title="' + esc(tgt) + '"><span class="jp-side right">目标</span>' + esc(tgt) + '</div>' +
    '<div class="job-status"><span class="pill tone-' + inf.tone + (inf.pulse ? ' pulse' : '') + '"><i></i>' + esc(inf.label) + '</span>' +
      (j.paused ? '' : '<span class="job-pct">' + esc(inf.pctText) + '</span>') + '</div>' +
    '<div class="job-time">' + esc(last) + (js.lastSync ? '<br>同步 ' + esc(fmtClock(js.lastSync)) : '') + '</div>' +
    '<div class="job-ops tc">' +
      '<button class="btn soft sm" data-act="analyze-task" data-id="' + esc(j.id) + '" title="分析：只比较差异">' + icon('search') + ' 分析</button>' +
      '<button class="btn primary sm" data-act="sync-task" data-id="' + esc(j.id) + '" title="同步：把差异项从源同步到目标">' + icon('swap') + ' 同步</button>' +
      '<button class="icon-btn" data-act="folder-pause" data-id="' + esc(j.id) + '" title="' + (j.paused ? '恢复' : '暂停') + '">' + icon(j.paused ? 'play' : 'pause') + '</button>' +
      '<button class="icon-btn" data-act="task-menu" data-id="' + esc(j.id) + '" title="任务管理">' + icon('dots') + '</button>' +
    '</div></div>';
}

/* ------------------------------ 文件夹页 ------------------------------ */
function folderCard(f, cfg) {
  const db = state.dbStatus[f.id] || {};
  const inf = folderStatus(f, db);
  const st = state.statsFolder[f.id] || {};
  const shared = (f.devices || []).map(x => x.deviceID).filter(id => id !== (state.status && state.status.myID));
  const devOf = id => (cfg.devices || []).find(d => d.deviceID === id);
  let shareHtml = '仅本机使用';
  if (shared.length) {
    shareHtml = shared.slice(0, 4).map(id => {
      const d = devOf(id); const nm = (d && d.name) || shortId(id);
      return '<span class="mini-av" style="' + avatarStyle(id) + '" title="' + esc(nm) + '">' + esc(initial(nm)) + '</span>';
    }).join('') + '<span>共享给 ' + shared.length + ' 台设备</span>';
  }
  const lastScan = st.lastScan && parseTime(st.lastScan) > 0 ? fmtRel(st.lastScan) : '—';
  const noData = f.paused && !db.state;
  const localFilesTxt = noData ? '—' : (db.localFiles != null ? String(db.localFiles) : '—');
  const localBytesTxt = noData ? '—' : fmtBytes(db.localBytes);
  const needTxt = noData ? '—' : (db.needTotalItems != null ? db.needTotalItems + ' 项' : '—');
  return '<section class="card fcard' + (f.paused ? ' paused' : '') + '">' +
    '<div class="fcard-head"><div class="folder-ico">' + icon(f.type === 'receiveonly' ? 'download' : f.type === 'sendonly' ? 'upload' : 'folder') + '</div>' +
    '<div class="fcard-title"><div class="fcard-name"><span>' + esc(f.label || f.id) + '</span>' +
    '<span class="pill tone-' + inf.tone + (inf.pulse ? ' pulse' : '') + '"><i></i>' + esc(inf.label) + '</span></div>' +
    '<div class="fcard-id">' + esc(f.id) + ' · ' + esc(TYPE_ZH[f.type] || f.type) + '</div></div></div>' +
    '<div class="fcard-path"><span title="' + esc(f.path) + '">' + esc(shortPath(f.path, 46)) + '</span>' +
    '<button class="icon-btn accent" data-act="open-path" data-path="' + esc(f.path) + '" title="在资源管理器中打开">' + icon('folder-open') + '</button></div>' +
    (db.error ? '<div class="fcard-err">' + icon('alert') + '<span>' + esc(db.error) + '</span></div>' : '') +
    '<div class="fcard-progress"><div class="fcard-progress-top"><span>' + esc(inf.hint) + '</span><b>' + esc(inf.pctText) + '</b></div>' +
    '<div class="bar ' + inf.barTone + '"><i style="width:' + inf.progress + '%"></i></div></div>' +
    '<div class="fcard-stats">' +
    '<div class="fstat"><div class="k">本地文件</div><div class="v">' + localFilesTxt + '</div></div>' +
    '<div class="fstat"><div class="k">本地大小</div><div class="v">' + localBytesTxt + '</div></div>' +
    '<div class="fstat"><div class="k">待同步</div><div class="v">' + needTxt + '</div></div>' +
    '<div class="fstat"><div class="k">上次扫描</div><div class="v" title="' + (st.lastScan ? esc(fmtClock(st.lastScan)) : '') + '">' + lastScan + '</div></div>' +
    '</div>' +
    '<div class="fcard-foot"><div class="fcard-share">' + shareHtml + '</div><div class="fcard-actions">' +
    '<button class="icon-btn accent" data-act="open-task" data-id="' + esc(f.id) + '" title="打开任务">' + icon('folder-open') + '</button>' +
    '<button class="icon-btn accent" data-act="folder-scan" data-id="' + esc(f.id) + '" title="立即扫描">' + icon('scan') + '</button>' +
    '<button class="icon-btn accent" data-act="folder-pause" data-id="' + esc(f.id) + '" title="' + (f.paused ? '恢复同步' : '暂停同步') + '">' + icon(f.paused ? 'play' : 'pause') + '</button>' +
    '<button class="icon-btn accent" data-act="folder-edit" data-id="' + esc(f.id) + '" title="编辑设置">' + icon('edit') + '</button>' +
    '<button class="icon-btn danger" data-act="folder-delete" data-id="' + esc(f.id) + '" title="删除任务">' + icon('trash') + '</button>' +
    '</div></div></section>';
}
function renderFolders(cfg) {
  const folders = cfg.folders || [];
  if (!folders.length) {
    return '<div class="card"><div class="empty"><div class="empty-ico">' + icon('folder') + '</div>' +
      '<h3>还没有同步任务</h3><p>为任意一个本机目录新建任务，QuantSync 会持续跟踪其中的改动，并在你信任的设备之间保持完全一致。支持多级子目录与断点续传。</p>' +
      '<div class="btn-row"><button class="btn primary" data-act="add-folder">' + icon('plus') + ' 新建任务</button></div></div></div>';
  }
  return '<div class="folder-grid">' + folders.map(f => folderCard(f, cfg)).join('') + '</div>';
}

/* ------------------------------ 设备页 ------------------------------ */
function deviceRow(d) {
  const st = state.status || {};
  const conn = (state.connections && state.connections.connections && state.connections.connections[d.deviceID]) || {};
  const online = isOnline(d.deviceID) && !d.paused;
  const stat = state.statsDevice[d.deviceID] || {};
  const disc = state.discovery[d.deviceID] || [];
  const name = d.name || shortId(d.deviceID);
  const lastSeenOk = stat.lastSeen && parseTime(stat.lastSeen) > 0;
  let pill = d.paused ? '<span class="pill tone-amber">已暂停</span>' :
    online ? '<span class="pill tone-green pulse"><i></i>在线</span>' : '<span class="pill tone-gray"><i></i>离线</span>';
  let addr = '';
  if (online && conn.address) addr = conn.address;
  else if (disc.length) addr = String(disc[0]);
  else addr = (d.addresses || []).join(', ');

  let meta = '';
  meta += '<span title="连接地址">' + icon('link') + esc(addr || '由发现服务解析') + '</span>';
  meta += '<span title="最近一次在线时间">' + icon('clock') + (lastSeenOk ? '最近在线 ' + fmtRel(stat.lastSeen) : '尚未连接过') + '</span>';
  if (conn.inBytesTotal != null || conn.outBytesTotal != null) {
    meta += '<span title="累计流量">' + icon('arrow-down') + fmtBytes(conn.inBytesTotal || 0) + ' · ' + icon('arrow-up') + fmtBytes(conn.outBytesTotal || 0) + '</span>';
  }
  return '<section class="card drow' + (d.paused ? ' paused' : '') + '">' +
    '<div class="avatar lg" style="' + avatarStyle(d.deviceID) + '">' + esc(initial(name)) + '</div>' +
    '<div class="drow-main"><div class="drow-name-row"><span class="drow-name">' + esc(name) + '</span>' + pill + '</div>' +
    '<div class="drow-id">' + esc(d.deviceID) + '</div><div class="drow-meta">' + meta + '</div></div>' +
    '<div class="drow-actions">' +
    '<button class="btn soft sm" data-act="device-pause" data-id="' + esc(d.deviceID) + '">' + icon(d.paused ? 'play' : 'pause') + (d.paused ? '恢复' : '暂停') + '</button>' +
    '<button class="icon-btn accent" data-act="device-edit" data-id="' + esc(d.deviceID) + '" title="编辑设备">' + icon('edit') + '</button>' +
    '<button class="icon-btn danger" data-act="device-delete" data-id="' + esc(d.deviceID) + '" title="移除设备">' + icon('trash') + '</button>' +
    '</div></section>';
}
function renderDevices(cfg, others) {
  const st = state.status || {};
  const myDev = (cfg.devices || []).find(d => d.deviceID === st.myID) || {};
  const lan = selfLanAddrs();
  let html = '';
  html += '<section class="card self-card"><div class="self-top"><div class="avatar lg" style="' + avatarStyle(st.myID || 'self') + '">' + esc(initial(myDev.name || '本')) + '</div>' +
    '<div style="flex:1;min-width:0"><div class="self-title">' + esc(myDev.name || '本机设备') + ' <span class="pill tone-blue" style="vertical-align:2px;margin-left:4px">本机</span></div>' +
    '<div class="self-sub">其他设备需要填入下方设备 ID 才能与本机建立连接</div></div>' +
    '<button class="btn ghost sm" data-act="goto" data-to="#/settings">' + icon('edit') + ' 修改名称</button></div>' +
    '<div class="id-box"><div class="id-text">' + esc(st.myID || '—') + '</div>' +
    '<button class="btn primary sm" data-act="copy" data-copy="' + esc(st.myID || '') + '" data-label="设备 ID">' + icon('copy') + ' 复制 ID</button></div>' +
    '<div class="id-foot">' +
    (lan.length ? lan.map(a => '<span class="tag">' + icon('wifi') + esc(a) + '</span>').join('') : '<span class="tag subtle">' + icon('wifi') + ' 正在获取本机局域网地址…</span>') +
    '<span class="tag subtle">' + icon('info') + ' 同一局域网内会自动发现，无需手动填地址</span></div></section>';

  html += '<div class="section-head"><h2>' + icon('devices') + ' 已配对的其他设备 <span class="count">' + others.length + '</span></h2>' +
    '<button class="btn soft sm" data-act="add-device">' + icon('plus') + ' 添加设备</button></div>';
  if (others.length) {
    html += '<div class="dev-list">' + others.map(deviceRow).join('') + '</div>';
  } else {
    html += '<div class="card"><div class="empty"><div class="empty-ico">' + icon('devices') + '</div>' +
      '<h3>还没有添加其他设备</h3><p>在另一台电脑上也运行 QuantSync，复制它的设备 ID，然后点击下方按钮填入。双方互相添加后，连接会自动建立。</p>' +
      '<div class="btn-row"><button class="btn primary" data-act="add-device">' + icon('plus') + ' 添加设备</button>' +
      '<button class="btn soft" data-act="copy" data-copy="' + esc(st.myID || '') + '" data-label="本机设备 ID">' + icon('copy') + ' 复制本机 ID</button></div></div></div>';
  }
  return html;
}

/* ------------------------------ 传输活动页 ------------------------------ */
function renderActivity() {
  const pending = state.pending || { devices: {}, folders: {} };
  const pd = Object.entries(pending.devices || {});
  const pf = Object.entries(pending.folders || {});
  let html = '';

  if (pd.length || pf.length) {
    html += '<section class="card pending-box"><div class="card-head"><div class="card-title">' + icon('zap') + ' 待处理的共享请求 <span class="count">' + (pd.length + pf.length) + '</span></div>' +
      '<span class="card-sub">对方正在等待你的确认</span></div>';
    pd.forEach(([id, info]) => {
      const nm = (info && info.name) || shortId(id);
      html += '<div class="pending-row"><div class="avatar" style="' + avatarStyle(id) + '">' + esc(initial(nm)) + '</div>' +
        '<div class="pending-main"><div class="dev-name">' + esc(nm) + ' 请求连接本机</div><div class="dev-sub">' + esc(id) + '</div></div>' +
        '<button class="btn soft sm" data-act="copy" data-copy="' + esc(id) + '" data-label="设备 ID">' + icon('copy') + ' 复制</button>' +
        '<button class="btn primary sm" data-act="add-pending-device" data-id="' + esc(id) + '" data-name="' + esc(nm) + '">' + icon('plus') + ' 添加为设备</button></div>';
    });
    pf.forEach(([id, info]) => {
      const fname = ((state.config && state.config.folders) || []).find(x => x.id === id);
      html += '<div class="pending-row"><div class="folder-ico">' + icon('folder') + '</div>' +
        '<div class="pending-main"><div class="dev-name">收到共享文件夹提议「' + esc((info && info.label) || id) + '」</div>' +
        '<div class="dev-sub">提供方设备 ' + esc(shortId(info && info.offeredBy)) + ' · 文件夹 ID ' + esc(id) + '</div></div>' +
        (fname ? '<span class="pill tone-green"><i></i>已存在</span>' :
          '<button class="btn primary sm" data-act="add-folder" data-folder-label="' + esc((info && info.label) || id) + '">' + icon('plus') + ' 添加为任务</button>') + '</div>';
    });
    html += '</section>';
  }

  const mapped = state.events;
  const counts = { all: mapped.length, conn: 0, sync: 0, sys: 0 };
  mapped.forEach(e => { counts[e.cat] = (counts[e.cat] || 0) + 1; });
  const flt = state.eventFilter || 'all';
  const chips = [
    ['all', '全部', counts.all], ['sync', '同步', counts.sync], ['conn', '连接', counts.conn], ['sys', '系统', counts.sys],
  ].map(([k, label, n]) => '<button class="chip' + (flt === k ? ' active' : '') + '" data-act="event-filter" data-filter="' + k + '">' + label + ' <span class="n">' + n + '</span></button>').join('');
  html += '<div class="chips">' + chips + '</div>';

  const list = flt === 'all' ? mapped : mapped.filter(e => e.cat === flt);
  if (!list.length) {
    html += '<div class="card"><div class="empty" style="padding:36px 20px"><div class="empty-ico">' + icon('list') + '</div>' +
      '<h3>' + (mapped.length ? '该分类下暂无事件' : '暂无传输动态') + '</h3><p>连接设备、扫描或同步文件时，事件会实时出现在这里。</p></div></div>';
    return html;
  }
  html += '<div class="card" style="padding:10px 12px"><div class="tl">' + list.map(e => feedItem(e)).join('') + '</div></div>';
  return html;
}

/* ------------------------------ 设置页 ------------------------------ */
function toggleRow(name, desc, opt, val, iconName) {
  return '<div class="set-row"><div class="set-info"><div class="set-name">' + esc(name) + '</div><div class="set-desc">' + esc(desc) + '</div></div>' +
    '<div class="set-ctrl"><button class="switch' + (val ? ' on' : '') + '" data-act="toggle-opt" data-opt="' + esc(opt) + '" data-val="' + (val ? '0' : '1') + '" aria-label="' + esc(name) + '"></button></div></div>';
}
function renderSettings(cfg) {
  const opt = cfg.options || {};
  const st = state.status || {};
  const ver = state.version || {};
  const myDev = (cfg.devices || []).find(d => d.deviceID === st.myID) || {};
  let html = '<div class="settings-wrap">';

  /* 界面语言 */
  html += '<section class="card set-card"><div class="set-head">' + icon('dashboard') + ' 界面语言</div>' +
    '<div class="set-row"><div class="set-info"><div class="set-name">显示语言</div><div class="set-desc">切换后立即生效；默认 English，选择会被记住。</div></div>' +
    '<div class="set-ctrl"><select class="select" id="langSelect" style="min-width:150px">' +
    (I18n ? I18n.LANGS.map(l => '<option value="' + l[0] + '"' + (l[0] === I18n.lang ? ' selected' : '') + '>' + l[1] + '</option>').join('') : '') +
    '</select></div></div></section>';

  /* 常规 */
  html += '<section class="card set-card"><div class="set-head">' + icon('monitor') + ' 常规</div>' +
    '<div class="set-row"><div class="set-info"><div class="set-name">本机设备名称</div><div class="set-desc">显示在其他已配对设备的列表中，建议改成容易辨认的名字。</div></div>' +
    '<div class="set-ctrl"><input class="input w-md" id="setName" value="' + esc(myDev.name || '') + '" maxlength="40" placeholder="例如：办公室电脑" autocomplete="off">' +
    '<button class="btn primary sm" data-act="save-name">保存</button></div></div>' +
    '</section>';

  /* 网络 */
  html += '<section class="card set-card"><div class="set-head">' + icon('wifi') + ' 网络与发现</div>' +
    toggleRow('局域网发现', '通过组播在同一局域网内自动发现已配对设备，纯内网环境即可完成连接，无需访问外网。', 'localAnnounceEnabled', opt.localAnnounceEnabled !== false) +
    toggleRow('全局发现', '借助公共发现服务器在互联网上定位已配对设备，适合设备处于不同网络的情况。', 'globalAnnounceEnabled', opt.globalAnnounceEnabled !== false) +
    toggleRow('中继转发', '双方无法直连（如严格 NAT）时，经由加密中继转发流量。中继服务器无法解密内容，速度可能低于直连。', 'relaysEnabled', opt.relaysEnabled !== false) +
    toggleRow('NAT 穿透', '尝试通过 UPnP / NAT-PMP 在路由器上自动映射端口，提高公网直连成功率。', 'natEnabled', opt.natEnabled !== false) +
    '</section>';

  /* 限速 */
  html += '<section class="card set-card"><div class="set-head">' + icon('activity') + ' 传输限速</div>' +
    '<div class="set-row"><div class="set-info"><div class="set-name">最大上传 / 下载速率</div><div class="set-desc">单位 KB/s，0 表示不限制。局域网传输同样受此限制，可避免同步占满带宽。</div></div>' +
    '<div class="set-ctrl"><input class="input w-sm" id="limSend" type="number" min="0" value="' + (Number(opt.maxSendKbps) || 0) + '" title="最大上传 KB/s">' +
    '<span style="color:var(--muted)">/</span>' +
    '<input class="input w-sm" id="limRecv" type="number" min="0" value="' + (Number(opt.maxRecvKbps) || 0) + '" title="最大下载 KB/s">' +
    '<button class="btn primary sm" data-act="save-limits">保存</button></div></div>' +
    '<div class="set-row"><div class="set-info"><div class="set-name">监听地址</div><div class="set-desc">Syncthing 接收其他设备连接的地址，默认同时启用 TCP 与 QUIC。</div></div>' +
    '<div class="set-ctrl"><span class="tag">' + esc((opt.listenAddresses || []).join('  ')) + '</span></div></div>' +
    '</section>';

  /* 关于 */
  html += '<section class="card set-card"><div class="set-head">' + icon('info') + ' 关于与维护</div>' +
    '<div class="about-grid">' +
    '<div class="about-item"><div class="k">控制台版本</div><div class="v">QuantSync v' + esc((state.info && state.info.appVersion) || '1.0.0') + '</div></div>' +
    '<div class="about-item"><div class="k">内置同步内核</div><div class="v">' + esc(ver.longVersion || ('Syncthing ' + (ver.version || ''))) + '</div></div>' +
    '<div class="about-item"><div class="k">本机设备 ID</div><div class="v mono">' + esc(st.myID || '—') + '</div></div>' +
    '<div class="about-item"><div class="k">程序数据目录（便携）</div><div class="v mono">' + esc((state.info && state.info.dataDir) || '—') + '</div></div>' +
    '</div>' +
    '<div class="set-foot">' +
    '<button class="btn soft sm" data-act="open-datadir">' + icon('folder-open') + ' 打开数据目录</button>' +
    '<button class="btn soft sm" data-act="open-log">' + icon('list') + ' 查看运行日志</button>' +
    '<button class="btn soft sm" data-act="restart-daemon">' + icon('refresh') + ' 重启守护进程</button>' +
    '<button class="btn danger sm" data-act="quit-app" style="margin-left:auto">' + icon('power') + ' 退出程序</button>' +
    '</div>' +
    '<div class="banner" style="margin-bottom:16px">' + icon('shield') + '<span>便携化改造：所有配置、证书、索引和日志都保存在程序目录的 <b>data</b> 文件夹内，不写入系统注册表；已关闭自动升级、崩溃上报与使用统计；Web 管理接口仅监听 127.0.0.1 的随机端口并由本控制台代理访问。</span></div>' +
    '</section>';

  html += '</div>';
  return html;
}

/* =========================================================================
   任务工作台：左侧本地文件清单 / 右侧远端文件清单（联动同一相对目录）
   ========================================================================= */
const DIFF_LABEL = { 'only-local': '源独有', 'only-remote': '目标独有', changed: '内容不同', conflict: '类型冲突', same: '已一致' };
/* 方向语义：左=源文件夹，右=目标文件夹 */
const DIR_ARROW = { to: '→', both: '↔', mirror: '⇢' };
const DIR_ZH = { to: '源 → 目标', both: '源 ↔ 目标', mirror: '源 → 目标（镜像）' };
function dirArrow(j) { return DIR_ARROW[(j && j.direction) || 'to'] || '→'; }
function dirZh(j) { return DIR_ZH[(j && j.direction) || 'to'] || '源 → 目标'; }
function deviceName(id) {
  const d = ((state.config && state.config.devices) || []).find(x => x.deviceID === id);
  return (d && d.name) || shortId(id) || '未知设备';
}
function targetLabel(j) {
  if (!j) return '—';
  if (j.targetType === 'local') return j.targetPath || '未设置目标文件夹';
  return '设备：' + deviceName(j.deviceID);
}
/* 该差异项在指定方向下的动作（GoodSync 结果列） */
function diffAction(j, diff, side) {
  const dir = (j && j.direction) || 'to';
  if (diff === 'same' || !diff) return '';
  if (diff === 'only-local') return side === 'local' ? '→ 复制到目标' : '等待源端';
  if (diff === 'only-remote') {
    if (dir === 'mirror') return side === 'remote' ? '✕ 删除目标' : '跳过';
    if (dir === 'both') return side === 'remote' ? '← 复制回源' : '等待目标';
    return '跳过';
  }
  if (diff === 'conflict') return '需手动处理';
  if (dir === 'both') return side === 'local' ? '较新者覆盖' : '较新者覆盖';
  return side === 'local' ? '→ 覆盖目标' : '等待源端';
}

function taskRemoteDevices(j) {
  if (!j || j.targetType !== 'device' || !j.deviceID) return [];
  const d = ((state.config && state.config.devices) || []).find(x => x.deviceID === j.deviceID) || {};
  return [{ id: j.deviceID, name: d.name || shortId(j.deviceID), paused: !!d.paused,
            online: isOnline(j.deviceID) && !d.paused }];
}

function resetTaskView() {
  const v = state.taskView;
  v.localPath = ''; v.remotePath = '';
  v.localData = null; v.remoteData = null;
  v.completion = null; v.deviceID = '';
  v.search = { local: '', remote: '' };
  v.selected.clear();
  v.token++;
}

function renderTask(cfg, others, taskId) {
  const j = jobById(taskId);
  if (!j) {
    return '<section class="task-view"><div class="pane-msg">' + icon('alert') +
      '该任务不存在或已被移除。<br><br><button class="btn soft" data-act="goto" data-to="#/dashboard">返回任务列表</button></div></section>';
  }
  const devs = taskRemoteDevices(j);
  const v = state.taskView;
  v.deviceID = devs.length ? devs[0].id : '';
  const devOpts = devs.length
    ? devs.map(d => '<option value="' + esc(d.id) + '"' + (d.id === v.deviceID ? ' selected' : '') + '>' +
        esc(d.name) + (d.online ? '（在线）' : '（离线）') + '</option>').join('')
    : '<option value="">本机文件夹目标</option>';

  const pane = side => {
    const source = side === 'local';
    const desc = source ? j.source : (j.targetType === 'local' ? j.targetPath : '远端设备全局索引 · ' + deviceName(j.deviceID));
    const bar = source
      ? '<div class="pane-devbar"><span>数据源</span><span class="devbar-tag">本机磁盘 · 实时读取</span>' +
        '<span class="grow"></span><span class="hint">' + esc(DIR_SHORT[j.direction]) + '</span></div>'
      : (j.targetType === 'local'
        ? '<div class="pane-devbar"><span>目标位置</span><span class="devbar-tag">本机磁盘 · 可读写</span>' +
          '<span class="grow"></span><span id="devCompletion" class="hint">同步引擎就绪</span></div>'
        : '<div class="pane-devbar"><span>目标设备</span>' +
          '<select class="select sm-select" id="taskRemoteDevice" data-act="remote-device">' + devOpts + '</select>' +
          '<span class="grow"></span><span id="devCompletion" class="hint">完成度 —</span></div>');
    return '<section class="file-pane" data-side="' + side + '">' +
      '<div class="pane-head"><div class="pane-title">' +
        '<span class="pane-ico ' + side + '">' + icon(source ? 'monitor' : (j.targetType === 'local' ? 'hard-drive' : 'cloud')) + '</span>' +
        '<div class="pane-head-main"><div class="pane-name">' + (source ? '源文件夹' : '目标文件夹') + '</div>' +
        '<div class="pane-desc" title="' + esc(desc) + '">' + esc(desc) + '</div></div>' +
        '<div class="pane-status" id="pane-status-' + side + '"></div>' +
      '</div></div>' + bar +
      '<div class="pane-toolbar">' +
        '<button class="icon-btn" data-act="pane-up" data-side="' + side + '" title="返回上级">' + icon('chevron-left') + '</button>' +
        '<div class="crumbs" id="crumbs-' + side + '"></div>' +
        '<input class="pane-search" id="search-' + side + '" data-side="' + side + '" placeholder="筛选文件…" spellcheck="false">' +
        '<button class="icon-btn" data-act="pane-refresh" data-side="' + side + '" title="刷新清单">' + icon('refresh') + '</button>' +
      '</div>' +
      '<div class="file-colhead"><span class="fch-check"><input type="checkbox" class="fcheck all" data-side="' + side + '" data-key="all:' + side + '" title="全选/取消"></span>' +
        '<span></span><span>名称</span><span class="tr">大小</span><span>修改时间</span><span class="tr">状态</span></div>' +
      '<div class="pane-body" id="pane-body-' + side + '"><div class="pane-msg">' + icon('refresh') + '正在读取文件清单…</div></div>' +
      '<div class="pane-foot" id="pane-foot-' + side + '"></div>' +
      '</section>';
  };

  return '<section class="task-view">' +
    '<div class="job-header" id="taskSummary"></div>' +
    '<div class="task-cols">' + pane('local') + pane('remote') + '</div>' +
    '<div class="task-statusbar" id="taskStatusBar"></div>' +
    '</section>';
}

function updateTaskSummary(cfg) {
  const el = $('#taskSummary');
  if (!el) return;
  const j = currentTask();
  if (!j) return;
  const inf = jobStatusOf(j);
  const js = jobStateOf(j.id);
  const s = state.jobSummary[j.id];
  const diff = s ? (s['only-local'] || 0) + (s['only-remote'] || 0) + (s.changed || 0) + (s.conflict || 0)
                 : ((state.dbStatus[folderIdOf(j)] || {}).needTotalItems || 0);
  const fileCount = s ? Object.keys(s).reduce((n, k) => n + (Number(s[k]) || 0), 0)
                      : (state.dbStatus[folderIdOf(j)] || {}).localFiles || 0;
  const tgt = targetLabel(j);
  setHTML(el,
    '<div class="jh-title"><div class="jh-name">' + esc(j.name) +
      ' <span class="pill tone-' + inf.tone + (inf.pulse ? ' pulse' : '') + '"><i></i>' + esc(inf.label) + '</span>' +
      ' <span class="pill tone-gray">' + esc(DIR_SHORT[j.direction]) + '</span></div>' +
      '<div class="jh-meta">' + esc(j.id) + ' · ' + esc(dirZh(j)) + ' · ' +
      (js.lastAnalyze ? '上次分析 ' + esc(fmtClock(js.lastAnalyze)) : '尚未分析') + '</div></div>' +
    '<div class="jh-paths">' +
      '<div class="jh-path" title="' + esc(j.source) + '"><span class="jp-side">源</span><span class="jh-path-txt">' + esc(j.source) + '</span></div>' +
      '<div class="jh-dir" title="' + esc(dirZh(j)) + '">' + esc(dirArrow(j)) + '</div>' +
      '<div class="jh-path" title="' + esc(tgt) + '"><span class="jp-side right">目标</span><span class="jh-path-txt">' + esc(tgt) + '</span></div>' +
    '</div>' +
    '<div class="jh-stats">' +
      '<div class="jh-stat"><div class="v">' + diff + '</div><div class="k">待同步项</div></div>' +
      '<div class="jh-stat"><div class="v">' + fileCount + '</div><div class="k">源端条目</div></div>' +
      '<div class="jh-bar"><div class="lbl"><span>完成度</span><b>' + esc(inf.pctText) + '</b></div>' +
        '<div class="bar ' + inf.barTone + '"><i style="width:' + inf.progress + '%"></i></div></div>' +
    '</div>' +
    '<div class="jh-actions">' +
      '<button class="btn soft sm" data-act="analyze-task" data-id="' + esc(j.id) + '" title="分析：只比较差异">' + icon('search') + ' 分析</button>' +
      '<button class="btn primary sm" data-act="sync-task" data-id="' + esc(j.id) + '" title="同步：把差异项从源同步到目标">' + icon('swap') + ' 同步</button>' +
      '<button class="btn soft sm icon" data-act="folder-pause" data-id="' + esc(j.id) + '" title="' + (j.paused ? '恢复' : '暂停') + '">' + icon(j.paused ? 'play' : 'pause') + '</button>' +
    '</div>');
}

function isoTime(v) {
  if (typeof v === 'number' && v > 0) return new Date(v * 1000).toISOString();
  return v || '';
}
function normalizeSide(r) {
  if (!r || r.error || r.ok === false) {
    return { error: (r && r.error) || '无法读取文件夹', entries: [], exists: r ? r.exists !== false : false };
  }
  return {
    error: null, exists: r.exists !== false,
    entries: (r.entries || []).map(e => ({
      name: e.name, isDir: !!e.isDir, size: Number(e.size) || 0,
      mtime: isoTime(e.mtime), path: e.path || e.name, diff: e.diff || 'same',
    })),
  };
}

function paneAbs(j, side, rel) {
  const p = String((side === 'local' ? j.source : j.targetPath) || '');
  if (!p) return '';
  const sep = p.indexOf('\\') >= 0 ? '\\' : '/';
  return p.replace(/[\\/]+$/, '') + sep + String(rel || '').replace(/\//g, sep);
}
const FILE_KIND_EXT = [
  ['img', 'png jpg jpeg gif webp bmp svg tif tiff heic heif psd ai raw cr2 nef'],
  ['file-text', 'txt md markdown pdf doc docx rtf odt wps log'],
  ['sheet', 'xls xlsx csv tsv ods numbers'],
  ['slides', 'ppt pptx key odp'],
  ['music', 'mp3 wav flac aac ogg m4a wma ape opus mid midi'],
  ['video', 'mp4 mkv avi mov wmv flv webm m4v mpg mpeg ts mts'],
  ['archive', 'zip rar 7z tar gz tgz bz2 xz zst cab iso'],
  ['code', 'js mjs cjs ts tsx jsx json html htm css scss less py java go rs c h cpp hpp cs php rb sh bat ps1 cmd xml yml yaml toml sql vue svelte ini cfg conf env'],
  ['exe', 'exe msi dll so dylib app apk deb rpm com scr'],
];
const FILE_KIND_MAP = {};
FILE_KIND_EXT.forEach(pair => pair[1].split(' ').forEach(x => { FILE_KIND_MAP[x] = pair[0]; }));
function fileKind(name) {
  const m = /\.([a-z0-9]+)$/i.exec(String(name || ''));
  return (m && FILE_KIND_MAP[m[1].toLowerCase()]) || 'file';
}
function fileRowHtml(e, side, j) {
  const dir = e.isDir;
  const tag = e.diff
    ? '<span class="file-tag ' + e.diff + '">' + (DIFF_LABEL[e.diff] || '') + '</span>' : '';
  const act = diffAction(j, e.diff, side);
  const key = side + '|' + e.path;
  const checked = state.taskView.selected.has(key) ? ' checked' : '';
  const canOpen = dir && (side === 'local' || j.targetType === 'local');
  const openBtn = canOpen
    ? '<button class="icon-btn inline-open" data-act="open-path" data-path="' + esc(paneAbs(j, side, e.path)) + '" title="在资源管理器中打开">' + icon('folder-open') + '</button>'
    : '';
  return '<div class="file-row' + (dir ? ' dir' : '') +
    (e.diff === 'only-local' || e.diff === 'only-remote' ? ' f-new' : '') + (checked ? ' f-sel' : '') + '"' +
    (dir ? ' data-act="pane-enter" data-side="' + side + '" data-path="' + esc(e.path) + '"' : '') + '>' +
    '<span class="fcheck-wrap"><input type="checkbox" class="fcheck" data-key="' + esc(key) + '"' + checked + ' title="选择此项"></span>' +
    (function () { const kind = dir ? 'folder' : fileKind(e.name); return '<span class="file-ico' + (dir ? ' d' : '') + '" data-kind="' + kind + '">' + icon(kind) + '</span>'; })() +
    '<span class="file-name" title="' + esc(e.name) + '">' + esc(e.name) + openBtn + '</span>' +
    '<span class="file-size">' + (dir ? '—' : fmtBytes(e.size)) + '</span>' +
    '<span class="file-time">' + (e.mtime ? esc(fmtRel(e.mtime)) : '—') + '</span>' +
    '<span class="file-state">' + tag + (act ? '<span class="file-act ' + (e.diff || '') + '">' + esc(act) + '</span>' : '') + '</span>' +
    '</div>';
}
function filterPaneRows(side) {
  const q = String((state.taskView.search[side] || '')).toLowerCase();
  $$('#pane-body-' + side + ' .file-row').forEach(row => {
    const n = $('.file-name', row);
    row.style.display = !q || (n && n.textContent.toLowerCase().indexOf(q) >= 0) ? '' : 'none';
  });
}
function paintLoading() {
  ['local', 'remote'].forEach(side => {
    const el = $('#pane-body-' + side);
    setHTML(el, '<div class="pane-msg">' + icon('refresh') + '正在读取文件清单…</div>');
  });
}

function paintPanes(j) {
  const v = state.taskView;
  if (!v.localData || !v.remoteData) return;
  ['local', 'remote'].forEach(side => {
    const data = side === 'local' ? v.localData : v.remoteData;
    const path = side === 'local' ? v.localPath : v.remotePath;
    const body = $('#pane-body-' + side), foot = $('#pane-foot-' + side), crumbs = $('#crumbs-' + side);
    if (!body) return;
    const segs = path ? path.split('/').filter(Boolean) : [];
    setHTML(crumbs, '<span class="crumb' + (segs.length ? '' : ' cur') + '" data-act="pane-crumb" data-side="' + side + '" data-path="">根目录</span>' +
      segs.map((s, i) => '<span class="crumb-sep">/</span><span class="crumb' + (i === segs.length - 1 ? ' cur' : '') +
        '" data-act="pane-crumb" data-side="' + side + '" data-path="' + esc(segs.slice(0, i + 1).join('/')) +
        '" title="' + esc(s) + '">' + esc(s) + '</span>').join(''));
    if (data.error) {
      setHTML(body, '<div class="pane-msg err">' + icon('alert') + esc(data.error) + '</div>');
    } else if (!data.entries.length) {
      setHTML(body, '<div class="pane-msg">' + icon('folder-open') +
        (side === 'local' && !data.exists ? '本地目录尚未创建或不可访问' : '此目录为空') + '</div>');
    } else {
      setHTML(body, '<div class="file-list">' + data.entries.map(e => fileRowHtml(e, side, j)).join('') + '</div>');
    }
    const files = data.entries.filter(e => !e.isDir);
    const bytes = files.reduce((s, e) => s + (e.size || 0), 0);
    const cnt = k => data.entries.filter(e => e.diff === k).length;
    setHTML(foot, '<span>' + data.entries.length + ' 项 · ' + (data.entries.length - files.length) +
      ' 个文件夹 · ' + fmtBytes(bytes) + '</span><span class="grow"></span>' +
      '<span class="pane-legend">' +
        '<span class="lg"><i style="background:var(--blue)"></i>源独有 ' + cnt('only-local') + '</span>' +
        '<span class="lg"><i style="background:var(--amber)"></i>目标独有 ' + cnt('only-remote') + '</span>' +
        '<span class="lg"><i style="background:var(--green)"></i>已一致 ' + cnt('same') + '</span>' +
      '</span>');
    filterPaneRows(side);
  });
  updatePaneStatus(j);
  updateTaskStatusBar();
}

/* GoodSync 分析结果底栏：选择集 + 差异汇总 + 同步所选 */
function updateTaskStatusBar() {
  const el = $('#taskStatusBar');
  if (!el) return;
  const v = state.taskView;
  const count = k => ['local', 'remote'].reduce((n, side) => {
    const d = side === 'local' ? v.localData : v.remoteData;
    return n + (d ? d.entries.filter(e => e.diff === k).length : 0);
  }, 0);
  const diffTotal = count('only-local') + count('only-remote') + count('changed') + count('conflict');
  const sel = v.selected.size;
  const js = jobStateOf(currentTaskId());
  const p = state.jobStatus[currentTaskId()];
  const running = p && p.running
    ? '<span class="tsb-item">同步中 ' + (p.done || 0) + '/' + (p.total || 0) + '</span>' : '';
  setHTML(el,
    '<span class="tsb-item">已选择 <b>' + sel + '</b> 项</span><span class="js-sep"></span>' +
    '<span class="tsb-item">差异 <b class="warn">' + diffTotal + '</b> 项</span>' +
    '<span class="tsb-item">源独有 ' + count('only-local') + ' · 目标独有 ' + count('only-remote') +
      ' · 不同 ' + count('changed') + (count('conflict') ? ' · 冲突 ' + count('conflict') : '') + '</span>' +
    '<span class="tsb-item">上次分析 ' + (js.lastAnalyze ? esc(fmtClock(js.lastAnalyze)) : '—') + '</span>' +
    running + '<span class="grow"></span>' +
    '<button class="btn soft sm" data-act="select-diff">' + icon('check') + ' 全选差异项</button>' +
    '<button class="btn soft sm" data-act="select-clear">清除选择</button>' +
    '<button class="btn primary sm" data-act="sync-selected">' + icon('swap') + ' 同步所选</button>');
}

function updatePaneStatus(j) {
  const ls = $('#pane-status-local'), rs = $('#pane-status-remote');
  setHTML(ls, '<span class="pill tone-blue"><i></i>源</span>');
  if (j.targetType === 'local') {
    setHTML(rs, '<span class="pill tone-violet"><i></i>目标</span>');
    const dc = $('#devCompletion');
    if (dc) {
      const p = state.jobStatus[j.id];
      dc.textContent = p && p.running ? T('正在同步 ' + (p.done || 0) + '/' + (p.total || 0)) : T('本地同步引擎就绪');
    }
    return;
  }
  const cur = taskRemoteDevices(j).find(d => d.id === state.taskView.deviceID);
  setHTML(rs, '<span class="pill tone-' + (cur && cur.online ? 'green' : 'gray') + '"><i></i>' +
    (cur ? (cur.online ? '在线' : '离线') : '无设备') + '</span>');
  const dc = $('#devCompletion');
  if (dc) {
    const c = state.taskView.completion;
    dc.textContent = typeof c === 'number'
      ? T('该设备完成度 ' + (Math.round(c * 10) / 10) + '%') : T('完成度 —');
  }
}

async function loadTaskFiles() {
  if (currentPage() !== 'task') return;
  const j = currentTask();
  if (!j) return;
  const v = state.taskView;
  const token = ++v.token;
  const r = await shellPost('jobs/tree', { id: j.id, path: v.localPath, deviceID: v.deviceID })
    .catch(e => ({ error: cleanErr(e), local: { error: cleanErr(e) }, remote: { error: cleanErr(e) } }));
  if (token !== v.token || currentPage() !== 'task' || !currentTask()) return;
  v.localData = normalizeSide(r.local);
  v.remoteData = normalizeSide(r.remote);
  v.completion = r.completion;
  paintPanes(j);
}

function navigatePane(side, path) {
  const v = state.taskView;
  v.localPath = path || ''; v.remotePath = path || '';
  v.search = { local: '', remote: '' };
  const sl = $('#search-local'), sr = $('#search-remote');
  if (sl) sl.value = '';
  if (sr) sr.value = '';
  paintLoading();
  loadTaskFiles();
}

/* ------------------------------ 任务管理弹窗 ------------------------------ */
function openTaskMenu(id) {
  const j = jobById(id);
  if (!j) return;
  const item = (act, ico, title, desc, extra) =>
    '<button class="task-menu-item' + (act === 'folder-delete' ? ' danger' : '') + '" data-act="' + act + '" ' + (extra || '') + '>' +
    icon(ico) + '<div><div class="tmi-t">' + title + '</div><div class="tmi-d">' + esc(desc) + '</div></div></button>';
  openModal(
    '<div class="modal-head"><div><h3>任务管理</h3><p>' + esc(j.name) + ' · ' + esc(DIR_NAME[j.direction]) +
      ' · ' + (j.targetType === 'local' ? '本机文件夹' : '远端设备') + '</p></div>' +
    '<button class="icon-btn" data-act="modal-close">' + icon('x') + '</button></div>' +
    '<div class="modal-body task-menu-list">' +
      item('folder-scan', 'scan', '立即分析', '重新比较源文件夹与目标文件夹的差异', 'data-id="' + esc(id) + '"') +
      item('folder-pause', j.paused ? 'play' : 'pause', j.paused ? '恢复任务' : '暂停任务', '暂停期间不会传输任何数据', 'data-id="' + esc(id) + '"') +
      item('folder-edit', 'edit', '编辑任务', '修改任务名称、源/目标文件夹、同步方向', 'data-id="' + esc(id) + '"') +
      item('copy', 'copy', '复制任务 ID', '任务 ID：' + j.id, 'data-copy="' + esc(id) + '" data-label="任务 ID"') +
      item('open-path', 'folder-open', '打开源文件夹', j.source, 'data-path="' + esc(j.source) + '"') +
      (j.targetType === 'local'
        ? item('open-path', 'folder-open', '打开目标文件夹', j.targetPath, 'data-path="' + esc(j.targetPath) + '"')
        : '') +
      item('folder-delete', 'trash', '删除任务', '停止同步，磁盘文件不会被删除', 'data-id="' + esc(id) + '"') +
    '</div>' +
    '<div class="modal-foot"><button class="btn ghost" data-act="modal-close">关闭</button>' +
    '<button class="btn primary" data-act="task-open" data-id="' + esc(id) + '">打开任务</button></div>'
  );
}

/* ------------------------------ 弹窗：任务 ------------------------------ */
function openFolderModal(id, prefill) {
  const cfg = state.config || {};
  const editing = id ? jobById(id) : null;
  const others = (cfg.devices || []).filter(d => d.deviceID !== (state.status && state.status.myID));
  const j = editing || {
    id: '', name: (prefill && prefill.label) || '', source: '', targetType: 'local',
    targetPath: '', deviceID: '', direction: 'to',
  };
  const devOpts = others.length
    ? others.map(d => '<option value="' + esc(d.deviceID) + '"' + (d.deviceID === j.deviceID ? ' selected' : '') + '>' +
        esc(d.name || shortId(d.deviceID)) + '</option>').join('')
    : '<option value="">（尚无设备，请先在「设备管理」中添加）</option>';

  openModal(
    '<div class="modal-head"><div><h3>' + (editing ? '编辑任务' : '新建同步任务') + '</h3>' +
    '<p>' + (editing ? '修改任务名称、源/目标文件夹与同步方向。' : '目标可以是本机另一个文件夹，也可以是远端设备。') + '</p></div>' +
    '<button class="icon-btn" data-act="modal-close">' + icon('x') + '</button></div>' +
    '<form class="modal-body" id="folderForm" novalidate autocomplete="off">' +
    '<div class="field"><label>任务名称</label><input class="input" id="fLabel" value="' + esc(j.name) + '" placeholder="例如：工作文档备份" maxlength="60"></div>' +
    '<div class="field"><label>源文件夹 <em>数据的来源</em></label><div class="input-row">' +
    '<input class="input mono" id="fPath" value="' + esc(j.source) + '" placeholder="例如 D:\\Sync\\工作文档" spellcheck="false">' +
    '<button type="button" class="btn soft" data-act="pick-folder" data-target="fPath" id="fPick">' + icon('folder-open') + ' 浏览…</button></div>' +
    '<div class="hint">源文件夹需要已存在；同步时只读取这里的内容。</div></div>' +
    '<div class="field"><label>目标类型</label><div class="seg" id="fTargetSeg">' +
      '<button type="button" class="seg-btn' + (j.targetType === 'local' ? ' on' : '') + '" data-act="target-type" data-type="local">' + icon('hard-drive') + ' 本机文件夹</button>' +
      '<button type="button" class="seg-btn' + (j.targetType === 'device' ? ' on' : '') + '" data-act="target-type" data-type="device">' + icon('cloud') + ' 远端设备</button>' +
    '</div><div class="hint">本机文件夹：不依赖网络，可在本机不同磁盘/目录之间同步。远端设备：局域网或互联网均可，按设备 ID 连接。</div></div>' +
    '<div class="field" id="fLocalWrap"><label>目标文件夹</label><div class="input-row">' +
    '<input class="input mono" id="fTarget" value="' + esc(j.targetPath) + '" placeholder="例如 E:\\Backup\\工作文档" spellcheck="false">' +
    '<button type="button" class="btn soft" data-act="pick-folder" data-target="fTarget" id="fPickTarget">' + icon('folder-open') + ' 浏览…</button></div>' +
    '<div class="hint">目录不存在时会自动创建；不能与源文件夹相同或互相嵌套。</div></div>' +
    '<div class="field" id="fDeviceWrap"><label>目标设备</label><select class="select" id="fDevice">' + devOpts + '</select>' +
    '<div class="hint">目标设备上的文件夹由 Syncthing 内核管理；连接不限局域网，互联网通过设备 ID 直连或中继。</div></div>' +
    '<div class="field"><label>同步方向</label><select class="select" id="fDirection">' +
    '<option value="to"' + (j.direction === 'to' ? ' selected' : '') + '>单向：源 → 目标（只新增/覆盖，不删除目标多余文件）</option>' +
    '<option value="both"' + (j.direction === 'both' ? ' selected' : '') + '>双向：源 ↔ 目标（较新者覆盖较旧者，不删除）</option>' +
    '<option value="mirror"' + (j.direction === 'mirror' ? ' selected' : '') + '>镜像：源 → 目标（删除目标中源端已不存在的文件）</option>' +
    '</select></div>' +
    '<div class="banner warn" id="fMirrorWarn">' + icon('alert') +
      '<span>镜像模式会<b>删除目标文件夹中源端已不存在的文件</b>，请确认目标位置选择正确。</span></div>' +
    '<div class="hint err" id="fErr" style="display:none"></div>' +
    '</form>' +
    '<div class="modal-foot"><button class="btn ghost" data-act="modal-close">取消</button>' +
    '<button class="btn primary" id="fSubmit">' + (editing ? '保存修改' : '创建任务') + '</button></div>',
    { wide: true }
  );

  const syncVisible = () => {
    const t = ($('#fTargetSeg .seg-btn.on') || {}).dataset ? $('#fTargetSeg .seg-btn.on').dataset.type : 'local';
    $('#fLocalWrap').style.display = t === 'local' ? '' : 'none';
    $('#fDeviceWrap').style.display = t === 'device' ? '' : 'none';
    const warn = $('#fMirrorWarn');
    if (warn) warn.style.display = $('#fDirection').value === 'mirror' ? '' : 'none';
  };
  syncVisible();
  $('#fDirection').addEventListener('change', syncVisible);

  const btn = $('#fSubmit');
  btn.addEventListener('click', async () => {
    const errEl = $('#fErr');
    const fail = m => { errEl.textContent = T(m); errEl.style.display = 'block'; };
    errEl.style.display = 'none';
    const t = $('#fTargetSeg .seg-btn.on').dataset.type;
    const payload = {
      id: editing ? editing.id : '',
      name: ($('#fLabel').value || '').trim() || baseName($('#fPath').value) || '未命名任务',
      source: ($('#fPath').value || '').trim(),
      targetType: t,
      targetPath: ($('#fTarget').value || '').trim(),
      deviceID: ($('#fDevice').value || '').trim(),
      direction: $('#fDirection').value,
    };
    btn.disabled = true; btn.textContent = T('正在保存…');
    try {
      const r = await shellPost('jobs/save', payload);
      closeModal();
      toast(editing ? '任务设置已更新' : '任务「' + r.job.name + '」已创建', 'ok');
      await pollJobs(); await pollConfig(); await pollCore();
      if (!editing) location.hash = '#/task/' + encodeURIComponent(r.job.id);
      render(true);
    } catch (err) {
      btn.disabled = false; btn.textContent = T(editing ? '保存修改' : '创建任务');
      fail('保存失败：' + cleanErr(err));
    }
  });
}

async function pickFolderIntoModal(el) {
  el.disabled = true;
  try {
    const target = el.dataset.target || 'fPath';
    const input = $('#' + target);
    const cur = input ? input.value.trim() : '';
    const r = await shellPost('pick-folder', { current: cur });
    if (r.path && input) {
      input.value = r.path;
      if (target === 'fPath' && $('#fLabel') && !$('#fLabel').value.trim()) $('#fLabel').value = baseName(r.path);
    }
  } catch (e) {
    toast('无法打开文件夹选择框：' + cleanErr(e), 'err');
  } finally {
    el.disabled = false;
  }
}

/* ------------------------------ 弹窗：设备 ------------------------------ */
function openDeviceModal(id, prefill) {
  const cfg = state.config || {};
  const editing = id ? (cfg.devices || []).find(d => d.deviceID === id) : null;
  const d = editing || {
    deviceID: (prefill && prefill.deviceID) || '', name: (prefill && prefill.name) || '',
    addresses: ['dynamic'], autoAcceptFolders: false, paused: false,
  };
  const addr = ((d.addresses || []).filter(a => a !== 'dynamic')[0]) || '';
  openModal(
    '<div class="modal-head"><div><h3>' + (editing ? '编辑设备' : '添加远程设备') + '</h3>' +
    '<p>' + (editing ? '修改设备名称、连接地址或文件夹接受策略。' : '填入对方设备的 ID。双方互相添加后，加密连接会自动建立。') + '</p></div>' +
    '<button class="icon-btn" data-act="modal-close">' + icon('x') + '</button></div>' +
    '<form class="modal-body" id="deviceForm" novalidate autocomplete="off">' +
    '<div class="field"><label>设备 ID <em>共 8 组，每组 7 位字符</em></label>' +
    '<textarea id="dId" class="mono" rows="2" placeholder="例如：MFZWI3D-BONSGYC-YLTMRWG-C43ENR5-QXGZDMM-FZWI3DP-BONSGYY-LTMRWAD" spellcheck="false"' + (editing ? ' disabled style="opacity:.65"' : '') + '>' + esc(d.deviceID) + '</textarea>' +
    '<div class="hint" id="dIdHint">可从对方控制台「设备」页点击“复制 ID”获得。</div></div>' +
    '<div class="form-grid">' +
    '<div class="field"><label>设备名称</label><input class="input" id="dName" value="' + esc(d.name || '') + '" placeholder="例如：家里的笔记本" maxlength="60"></div>' +
    '<div class="field"><label>连接地址 <em>默认自动发现</em></label><input class="input mono" id="dAddr" value="' + esc(addr) + '" placeholder="留空 = 自动发现" spellcheck="false"></div>' +
    '</div>' +
    '<label class="check-row"><input type="checkbox" id="dAuto"' + (d.autoAcceptFolders ? ' checked' : '') + '><span class="box">' + icon('check') + '</span>' +
    '<span><span class="t">自动接受该设备共享的文件夹</span><br><span class="d">开启后对方共享的文件夹会自动创建到本机数据目录下；建议只在信任的设备上开启</span></span></label>' +
    '<div class="banner">' + icon('info') + '<span>设备 ID 由设备证书公钥生成，相当于设备的“身份证号”，不包含隐私信息，可放心通过微信、邮件等方式发给对方。</span></div>' +
    '<div class="hint err" id="dErr" style="display:none"></div>' +
    '</form>' +
    '<div class="modal-foot"><button class="btn ghost" data-act="modal-close">取消</button>' +
    '<button class="btn primary" id="dSubmit">' + (editing ? '保存修改' : '添加设备') + '</button></div>',
    { wide: true }
  );

  const idEl = $('#dId'), hint = $('#dIdHint');
  if (!editing && idEl) {
    idEl.addEventListener('input', () => {
      const raw = idEl.value.replace(/[^A-Za-z0-9]/g, '');
      if (!raw) { hint.textContent = T('可从对方控制台「设备」页点击“复制 ID”获得。'); hint.className = 'hint'; return; }
      const c = canonId(raw);
      if (raw.length === 56) { hint.textContent = T('格式正确：' + c.slice(0, 23) + '…'); hint.className = 'hint ok'; }
      else { hint.textContent = T('已输入 ' + raw.length + ' / 56 位字符，粘贴完整 ID 后会自动校验'); hint.className = 'hint'; }
    });
  }

  const btn = $('#dSubmit');
  btn.addEventListener('click', async () => {
    const errEl = $('#dErr');
    const fail = m => { errEl.textContent = T(m); errEl.style.display = 'block'; };
    errEl.style.display = 'none';
    let canon = editing ? editing.deviceID : canonId($('#dId').value);
    const raw = $('#dId').value.replace(/[^A-Za-z0-9]/g, '');
    if (!editing) {
      if (!raw) return fail('请填写对方设备的 ID。');
      if (raw.length !== 56) return fail('设备 ID 长度不正确：应为 56 位字符（8 组 × 7 位）。');
      if (canon === state.status.myID) return fail('这是本机自己的设备 ID，请填写对方设备的 ID。');
      if ((cfg.devices || []).some(x => x.deviceID === canon)) return fail('该设备已在列表中，无需重复添加。');
    }
    const name = ($('#dName').value || '').trim() || shortId(canon);
    const addr = ($('#dAddr').value || '').trim();
    const payload = {
      name,
      addresses: [addr || 'dynamic'],
      autoAcceptFolders: $('#dAuto').checked,
    };
    btn.disabled = true; btn.textContent = T('正在保存…');
    try {
      if (editing) {
        await api('PATCH', '/rest/config/devices/' + encodeURIComponent(editing.deviceID), payload);
        toast('设备信息已更新', 'ok');
      } else {
        await api('POST', '/rest/config/devices', Object.assign({ deviceID: canon, paused: false }, payload));
        toast('已添加设备「' + name + '」，正在尝试连接…', 'ok');
      }
      closeModal();
      await pollConfig(); await pollCore(); pollSlow();
      render(true);
    } catch (err) {
      btn.disabled = false; btn.textContent = T(editing ? '保存修改' : '添加设备');
      fail('保存失败：' + cleanErr(err));
    }
  });
}

/* ------------------------------ 设置动作 ------------------------------ */
async function saveDeviceName(btn) {
  const name = ($('#setName').value || '').trim();
  if (!name) { toast('设备名称不能为空', 'err'); return; }
  btn.disabled = true;
  try {
    await api('PATCH', '/rest/config/devices/' + encodeURIComponent(state.status.myID), { name });
    toast('设备名称已更新为「' + name + '」', 'ok');
    await pollConfig(); render(true);
  } finally { btn.disabled = false; }
}
async function toggleOption(el) {
  const opt = el.dataset.opt, val = el.dataset.val === '1';
  el.disabled = true;
  try {
    await api('PATCH', '/rest/config/options', { [opt]: val });
    await pollConfig();
    toast('设置已保存', 'ok', 1600);
    render(true);
  } catch (e) {
    toast('保存失败：' + cleanErr(e), 'err');
    el.disabled = false;
  }
}
async function saveLimits(btn) {
  const send = Math.max(0, parseInt($('#limSend').value || '0', 10) || 0);
  const recv = Math.max(0, parseInt($('#limRecv').value || '0', 10) || 0);
  btn.disabled = true;
  try {
    await api('PATCH', '/rest/config/options', { maxSendKbps: send, maxRecvKbps: recv });
    toast(send || recv ? '限速已生效：上传 ' + send + ' KB/s，下载 ' + recv + ' KB/s' : '已取消限速', 'ok');
    await pollConfig(); render(true);
  } catch (e) {
    toast('保存失败：' + cleanErr(e), 'err');
  } finally { btn.disabled = false; }
}
async function restartDaemon() {
  const ok = await confirmDialog({
    title: '重启守护进程？',
    html: '重启期间同步会短暂中断（约 2–5 秒），正在进行的传输会自动续传，已建立的连接需要稍候片刻重新建立。',
    okText: '立即重启',
  });
  if (!ok) return;
  toast('正在重启同步服务…', 'info', 2200);
  try {
    const r = await shellPost('restart-daemon', {});
    if (state.info && r.port) state.info.port = r.port;
    state.online = false; prevTotals = null; samples.length = 0;
    state.rate = { down: 0, up: 0 }; state.totals = { in: 0, out: 0 };
    state.eventCursor = 0;
    await sleep(900);
    await pollConfig(); await pollCore(); pollSlow(); tickTraffic();
    render(true);
    toast('同步服务已重启', 'ok');
  } catch (e) {
    toast('重启失败：' + cleanErr(e), 'err');
  }
}
async function quitApp() {
  const ok = await confirmDialog({
    title: '退出 QuantSync？',
    html: '退出后会停止本机的同步服务，正在进行的传输将中断。下次启动会自动恢复全部同步配置。',
    okText: '退出程序', danger: true,
  });
  if (!ok) return;
  try { await shellPost('quit', {}); } catch (e) { /* 窗口即将关闭 */ }
}

/* ------------------------------ 事件委托 ------------------------------ */
document.addEventListener('click', async e => {
  const bk = e.target.closest('[data-backdrop]');
  if (bk && e.target === bk) { closeModal(); return; }
  if (e.target.closest('.fcheck')) return; // 复选框由 change 事件处理，避免触发目录进入
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  // 任务管理弹窗中的动作：先关闭弹窗，再执行对应命令
  const inMenu = !!el.closest('#modalRoot');
  if (inMenu && ['folder-scan', 'folder-pause', 'folder-edit', 'folder-delete', 'copy', 'open-path', 'goto', 'task-open'].indexOf(act) >= 0) closeModal();
  try {
    switch (act) {
      case 'goto': location.hash = el.dataset.to; break;
      case 'refresh': {
        el.disabled = true;
        await Promise.all([pollConfig(), pollCore(), pollJobs(), pollSlow(), tickTraffic()]);
        el.disabled = false;
        if (currentPage() === 'task') loadTaskFiles();
        toast(state.online ? '数据已刷新' : '守护进程暂未响应', state.online ? 'ok' : 'err', 1600);
        break;
      }
      case 'open-task': location.hash = '#/task/' + encodeURIComponent(el.dataset.id); break;
      case 'task-open': location.hash = '#/task/' + encodeURIComponent(el.dataset.id); break;
      case 'task-menu': openTaskMenu(el.dataset.id); break;
      case 'pane-enter': navigatePane(el.dataset.side, el.dataset.path); break;
      case 'pane-crumb': navigatePane(el.dataset.side, el.dataset.path); break;
      case 'pane-up': {
        const v = state.taskView;
        const cur = (el.dataset.side === 'local' ? v.localPath : v.remotePath) || '';
        const segs = cur.split('/').filter(Boolean);
        segs.pop();
        navigatePane(el.dataset.side, segs.join('/'));
        break;
      }
      case 'pane-refresh': paintLoading(); await loadTaskFiles(); break;
      case 'copy': await copyText(el.dataset.copy, el.dataset.label); break;
      case 'add-folder': openFolderModal(null, { label: el.dataset.folderLabel || '' }); break;
      case 'folder-edit': openFolderModal(el.dataset.id); break;
      case 'add-device': openDeviceModal(null); break;
      case 'device-edit': openDeviceModal(el.dataset.id); break;
      case 'add-pending-device': openDeviceModal(null, { deviceID: el.dataset.id, name: el.dataset.name || '' }); break;
      case 'folder-scan': await folderScan(el.dataset.id); break;
      case 'analyze-task': await analyzeTask(el.dataset.id); break;
      case 'sync-task': await syncTask(el.dataset.id); break;
      case 'analyze-all': await analyzeAll(); break;
      case 'sync-all': await syncAll(); break;
      case 'select-diff': selectDiff(); break;
      case 'select-clear': selectClear(); break;
      case 'sync-selected': await syncSelected(); break;
      case 'folder-pause': await folderTogglePause(el.dataset.id); break;
      case 'folder-delete': await folderDelete(el.dataset.id); break;
      case 'device-pause': await deviceTogglePause(el.dataset.id); break;
      case 'device-delete': await deviceDelete(el.dataset.id); break;
      case 'open-path': await shellOpen(el.dataset.path); break;
      case 'open-datadir': await shellOpen(state.info && state.info.dataDir); break;
      case 'open-log': await shellOpen(state.info && state.info.logFile); break;
      case 'save-name': await saveDeviceName(el); break;
      case 'toggle-opt': await toggleOption(el); break;
      case 'save-limits': await saveLimits(el); break;
      case 'restart-daemon': await restartDaemon(); break;
      case 'quit-app': await quitApp(); break;
      case 'event-filter': state.eventFilter = el.dataset.filter; render(true); break;
      case 'modal-close': closeModal(); break;
      case 'pick-folder': await pickFolderIntoModal(el); break;
      case 'target-type': {
        $$('#fTargetSeg .seg-btn').forEach(b => b.classList.toggle('on', b === el));
        const t = el.dataset.type;
        const lw = $('#fLocalWrap'), dw = $('#fDeviceWrap');
        if (lw) lw.style.display = t === 'local' ? '' : 'none';
        if (dw) dw.style.display = t === 'device' ? '' : 'none';
        const warn = $('#fMirrorWarn');
        if (warn && $('#fDirection')) warn.style.display = $('#fDirection').value === 'mirror' ? '' : 'none';
        break;
      }
      default: break;
    }
  } catch (err) {
    toast(cleanErr(err), 'err');
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalState) { closeModal(); return; }
  if (e.key === 'Enter' && modalState) {
    const t = e.target;
    if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON')) return;
    const submit = $('#fSubmit') || $('#dSubmit') || $('#cfOk');
    if (submit) { e.preventDefault(); submit.click(); }
  }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t && t.classList && t.classList.contains('pane-search')) {
    state.taskView.search[t.dataset.side] = t.value || '';
    filterPaneRows(t.dataset.side);
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t && t.id === 'langSelect') {
    if (I18n && I18n.setLang(t.value)) location.reload();
    return;
  }
  if (t && t.id === 'taskRemoteDevice') {
    state.taskView.deviceID = t.value;
    const f = currentTask();
    if (f) { updatePaneStatus(f); loadTaskFiles(); }
  } else if (t && t.classList && t.classList.contains('fcheck')) {
    const v = state.taskView;
    if (t.classList.contains('all')) {
      const on = t.checked;
      $$('#pane-body-' + t.dataset.side + ' .fcheck:not(.all)').forEach(c => {
        if (on) v.selected.add(c.dataset.key); else v.selected.delete(c.dataset.key);
      });
    } else if (t.checked) v.selected.add(t.dataset.key);
    else v.selected.delete(t.dataset.key);
    syncCheckboxes();
    updateTaskStatusBar();
  }
});

window.addEventListener('hashchange', () => { render(true); });
window.addEventListener('resize', () => { if (currentPage() === 'dashboard') { const cv = $('#rateChart'); if (cv) drawTrafficChart(cv, samples); } });

/* ------------------------------ 启动 ------------------------------ */
async function init() {
  if (I18n) { I18n.init(); I18n.apply(document.body); }
  $$('[data-ico]').forEach(el => { el.innerHTML = icon(el.dataset.ico); });
  try {
    const r = await fetch('/shell/info');
    state.info = await r.json();
    $('#appVersion').textContent = 'v' + (state.info.appVersion || '1.0.0');
  } catch (_) { /* 非外壳环境（直接打开静态文件）时忽略 */ }

  try { state.version = await api('GET', '/rest/system/version'); } catch (_) { /* ignore */ }

  await Promise.all([pollConfig(), pollCore(), pollJobs()]);
  state.ready = true;
  render(true);

  setInterval(pollCore, 2000);
  setInterval(pollJobs, 2000);
  setInterval(pollConfig, 4000);
  setInterval(pollSlow, 6000);
  setInterval(tickTraffic, 1000);
  // 低频整页刷新：只更新「xx 分钟前」这类相对时间，任务/设置页不重建以免打断输入
  setInterval(() => {
    if (['dashboard', 'folders', 'devices', 'activity'].indexOf(currentPage()) >= 0) render(true);
  }, 60000);
  tickTraffic();
  pollSlow();
  eventsLoop();
}

init();
