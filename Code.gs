/**
 * LINE 開展隊紀錄與彙整建立平台 — Google Apps Script 後端
 * 貼到 Google 試算表的「擴充功能 → Apps Script」。第一次和每次更新程式後執行一次 setup()，再「部署 → 管理部署作業 → 建立新版本」。
 */

const CONFIG = {
  CHANNEL_ID: '2012412693',          // LINE Developers → LINE Login channel → Basic settings 的 Channel ID
  TZ: 'Asia/Taipei',
  PHOTO_FOLDER: '開展隊照片',         // 記名卡片的照片存在雲端硬碟這個資料夾
};

const SH = { PEOPLE: '使用者', TEAMS: '開展隊', MEMBERS: '隊員', SESSIONS: '時段', COUNTS: '計數', CARDS: '名單卡', ADMINS: '管理員' };
const HEADERS = {
  '使用者': ['LINE userId', '姓名', 'LINE名稱', '更新時間', '加好友連結'],
  '開展隊': ['隊代碼', '名稱', '說明', '開始日', '結束日', '色調', '邀請碼', '開放加入', '建立者', '建立時間', '圖片', 'IG官網', '名單試算表'],
  '隊員': ['隊代碼', 'LINE userId', '姓名', '職稱', '權限', '加入時間'],
  '時段': ['時段代碼', '隊代碼', '名稱', '日期', '開始', '結束', '地點', '計數項目', '建立者 userId', '建立者', '建立時間', '備註', '分類色調'],
  '計數': ['時段代碼', '隊代碼', 'LINE userId', '計數', '加入時間', '更新時間', '版本', '操作代碼'],
  '名單卡': ['卡片代碼', '隊代碼', '時段代碼', '開展者 userId', '開展者', '姓名', '身分', '年齡段', '手機', 'LINE ID', '地址', '敞開程度', '照片',
    '福', '家', '排', '區', '迫切代禱', '備註', '建立時間', '更新時間', '受浸日期', '受浸記錄者', '受浸前在家', '受浸記錄者ID'],
  '管理員': ['LINE userId', '名稱'],
};
const TM = { ID: 0, TITLE: 1, DESC: 2, START: 3, END: 4, THEME: 5, CODE: 6, OPEN: 7, CREATOR: 8, CREATED: 9, IMAGE: 10, IG: 11, SHEET: 12 };
const MB = { TID: 0, UID: 1, NAME: 2, TITLE: 3, PERMS: 4, JOINED: 5 };
const SS = { ID: 0, TID: 1, TITLE: 2, DATE: 3, START: 4, END: 5, PLACE: 6, ITEMS: 7, CUID: 8, CNAME: 9, CREATED: 10, NOTE: 11, COLOR: 12 };
/** 時段分類色調（前端顯示名稱與顏色） */
const SES_COLORS = ['street', 'campus', 'door', 'park', 'youth', 'event', 'home', 'other'];
function sesColor(v) { return SES_COLORS.indexOf(String(v || '')) >= 0 ? String(v) : ''; }
const CT = { SID: 0, TID: 1, UID: 2, COUNTS: 3, JOINED: 4, UPDATED: 5, VERSION: 6, OP: 7 };
const CD = { ID: 0, TID: 1, SID: 2, UID: 3, UNAME: 4, NAME: 5, GENDER: 6, AGE: 7, PHONE: 8, LINEID: 9, ADDR: 10, OPEN: 11, PHOTOS: 12,
  FU: 13, JIA: 14, PAI: 15, QU: 16, URGENT: 17, NOTE: 18, CREATED: 19, UPDATED: 20, BAPT: 21, BAPTBY: 22, PREJIA: 23, BAPTUID: 24 };

/** 計數項目（順序就是畫面上的順序） */
const ITEMS = ['contact', 'visit', 'tract', 'preach', 'call', 'valid'];
/** 權限：manage＝管理隊員與開展隊設定、session＝建立開展時段、contacts＝看所有人記名卡片的聯絡資料、editAll＝編輯／刪除別人的記名卡片 */
const PERMS = ['manage', 'session', 'contacts', 'editAll'];
const GENDERS = ['男', '女'];
const AGES = ['年長', '中壯', '青壯', '青職', '大學', '中學', '兒童'];
const OPENS = ['A', 'B', 'C'];
const THEMES = ['gospel', 'classic', 'sky', 'harvest', 'dawn', 'youth', 'kids', 'service'];

/** 建立工作表、補齊標題列。更新程式後再執行一次也安全 */
function setup() {
  bumpVersions(CACHED_TABLES); // 讓所有快取作廢
  const ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone(CONFIG.TZ);
  Object.keys(HEADERS).forEach(name => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    const h = HEADERS[name];
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  ['D:D', 'E:E', 'G:G'].forEach(c => sheet(SH.TEAMS).getRange(c).setNumberFormat('@'));
  ['D:D', 'E:E', 'F:F'].forEach(c => sheet(SH.SESSIONS).getRange(c).setNumberFormat('@'));
  ['I:I', 'J:J'].forEach(c => sheet(SH.CARDS).getRange(c).setNumberFormat('@')); // 手機、LINE ID 保留開頭的 0
  // 使用者自己打的文字欄位一律存成純文字：開頭是 = + - @ 不會變成公式，「1/2」不會被轉成日期
  ['B:C'].forEach(c => sheet(SH.TEAMS).getRange(c).setNumberFormat('@'));
  ['C:C', 'G:G', 'J:J', 'L:L'].forEach(c => sheet(SH.SESSIONS).getRange(c).setNumberFormat('@'));
  ['E:F', 'K:K', 'S:S', 'W:W'].forEach(c => sheet(SH.CARDS).getRange(c).setNumberFormat('@'));
  ['C:D'].forEach(c => sheet(SH.MEMBERS).getRange(c).setNumberFormat('@'));
  ['B:B'].forEach(c => sheet(SH.PEOPLE).getRange(c).setNumberFormat('@'));
  const def = ss.getSheetByName('工作表1') || ss.getSheetByName('Sheet1');
  if (def && def.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(def);
  sessionSheet();
  photoFolder();
  installSyncTrigger(); // 記名名單試算表每 5 分鐘自動同步
  // 每天清理沒有被任何卡片或開展隊使用、上傳超過一天的照片（取消公開並移到垃圾桶）
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'cleanupUnusedPhotos')) ScriptApp.newTrigger('cleanupUnusedPhotos').timeBased().everyDays(1).create();
  bumpVersions(CACHED_TABLES);
  try { addFirstAdmin(); } catch (e) { Logger.log(e.message); }
}

function doGet() { return json({ ok: true, msg: 'LINE 開展隊紀錄與彙整建立平台運作中' }); }

let reqDebug = false;
function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    reqDebug = !!req.debug; PERF.log.push('start:' + (Date.now() - PERF.t0));
    // 開展隊時間表同步到 Full-time：用同步碼讀，不需要 LINE 登入（同步碼只有本人拿得到，退出開展隊就失效）
    if (req.action === 'ttFeed') return json(Object.assign({ ok: true }, ttFeed(req.token)));
    // 主畫面 App 的登入交接：App 在瀏覽器登入完後，用自己產生的交接碼來領 60 天通行證（不需要 LINE 登入）
    if (req.action === 'claimLogin') return json({ ok: true, session: claimLogin(req.h) });
    const user = req.session && req.action !== 'session' ? userFromSession(req.session) : verifyIdToken(req.idToken);
    PERF.log.push('auth:' + (Date.now() - PERF.t0));
    const T = () => requireMember(user, req.teamId);
    switch (req.action) {
      case 'session':       out = { ok: true, ...createSession(user) }; break;
      case 'handoff':       handoffPut(req.h, createSession(user)); out = { ok: true }; break;
      case 'home':          out = { ok: true, me: meOf(user), teams: listTeams(user) }; break;
      case 'saveProfile':   out = { ok: true, profile: saveProfile(user, req.name) }; break;
      case 'enjoyState':    out = { ok: true, enjoy: enjoyState(T().tid), ttVer: ttVer(T().tid) }; break;
      case 'ttList':        out = Object.assign({ ok: true }, ttPayload(T())); break;
      case 'ttSave':        out = Object.assign({ ok: true }, ttSave(T(), req.block)); break;
      case 'ttDelete':      out = Object.assign({ ok: true }, ttDelete(T(), req.id)); break;
      case 'ttCopyWeek':    out = Object.assign({ ok: true }, ttCopyWeek(T(), req.from, req.to)); break;
      case 'ttClearWeek':   out = Object.assign({ ok: true }, ttClearWeek(T(), req.week)); break;
      case 'ttSetMode':     out = Object.assign({ ok: true }, ttSetMode(T(), req.mode)); break;
      case 'ttLink':        out = { ok: true, token: ttLink(T()) }; break;
      case 'enjoyPick':     out = { ok: true, enjoy: enjoyPick(T(), req.id) }; break;
      case 'enjoyReset':    out = { ok: true, enjoy: enjoyReset(T(), req.k) }; break;
      case 'exportCards':   need(T(), 'contacts'); out = Object.assign({ ok: true }, exportCards(T())); break; // 試算表有手機、地址等，只給能看聯絡資料的人
      case 'saveFriendLink': out = { ok: true, friendLink: saveFriendLink(user, req.link) }; break;
      case 'myData':        out = { ok: true, ...myData(user) }; break;
      case 'deleteMyData':  out = { ok: true, ...deleteMyData(user) }; break;
      case 'uploadImage':   out = { ok: true, url: uploadImage(user, req.data, req.mime) }; break;
      // 開展隊：任何人都能建立，建立者就是這個隊的負責人
      case 'createTeam':    out = { ok: true, team: createTeam(user, req.team || {}, req.name) }; break;
      case 'invite':        out = { ok: true, ...invitePreview(user, req.code) }; break;
      case 'joinTeam':      out = { ok: true, ...joinTeam(user, req.code, req.name) }; break;
      case 'team':          out = { ok: true, ...teamPayload(user, T()) }; break;
      case 'setTeamIg':     T(); out = { ok: true, ig: setTeamIg(req.teamId, req.link) }; break;
      case 'updateTeam':    need(T(), 'manage'); out = { ok: true, team: updateTeam(req.teamId, req.team || {}) }; break;
      case 'resetInvite':   need(T(), 'manage'); out = { ok: true, team: resetInvite(req.teamId) }; break;
      case 'deleteTeam':    needOwner(T()); deleteTeam(req.teamId); out = { ok: true }; break;
      // 後台：建立者管理自己建立的開展隊；平台管理員管理全部
      case 'adminTeams':    out = { ok: true, ...adminTeams(user) }; break;
      case 'adminUpdate':   needTeamAdmin(user, req.teamId); out = { ok: true, team: updateTeam(req.teamId, req.team || {}) }; break;
      case 'adminSetOpen':  (req.teamIds || []).forEach(id => needTeamAdmin(user, id)); (req.teamIds || []).forEach(id => setTeamOpen(id, !!req.open)); out = { ok: true, ...adminTeams(user) }; break;
      case 'adminDelete':   (req.teamIds || []).forEach(id => needTeamAdmin(user, id)); (req.teamIds || []).forEach(id => deleteTeam(id)); out = { ok: true, ...adminTeams(user) }; break;
      case 'setMember':     need(T(), 'manage'); setMember(T(), req.userId, req.title, req.perms); out = { ok: true, ...teamPayload(user, T()) }; break;
      case 'removeMember':  need(T(), 'manage'); removeMember(T(), req.userId); out = { ok: true, ...teamPayload(user, T()) }; break;
      case 'leaveTeam':     leaveTeam(T()); out = { ok: true }; break;
      // 開展時段
      case 'createSession': need(T(), 'session'); out = { ok: true, sessionId: createSessionRow(T(), req.ses || {}) }; break;
      case 'createSessions': need(T(), 'session'); out = { ok: true, ids: createSessionRows(T(), req.ses || {}, req.slots) }; Object.assign(out, teamPayload(user, T())); break;
      case 'updateSession': updateSession(T(), req.sessionId, req.ses || {}); out = { ok: true, ...teamPayload(user, T()) }; break;
      case 'deleteSession': deleteSessionRow(T(), req.sessionId); out = { ok: true, ...teamPayload(user, T()) }; break;
      case 'joinSession':   joinSession(T(), req.sessionId); out = { ok: true }; break;
      case 'addSessionParts': need(T(), 'session'); out = { ok: true, added: addSessionParts(T(), req.sessionId, req.people) }; Object.assign(out, teamPayload(user, T())); break;
      case 'leaveSession':  leaveSession(T(), req.sessionId); out = { ok: true, ...teamPayload(user, T()) }; break;
      case 'saveCounts':    out = Object.assign({ ok: true }, saveCounts(T(), req.sessionId, req.counts, req.version, req.operation)); break;
      // 記名卡片
      case 'saveCard':      out = { ok: true, card: saveCard(T(), req.card || {}) }; break;
      case 'markBaptized':  out = { ok: true, card: markBaptized(T(), req.cardId, req.on !== false) }; break;
      case 'setCardFlags':  out = { ok: true, card: setCardFlags(T(), req.cardId, req.flags || {}) }; break;
      case 'deleteCard':    deleteCard(T(), req.cardId); out = { ok: true }; break;
      default: throw new Error('未知的動作');
    }
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  if (out && reqDebug) out._perf = { ms: Date.now() - PERF.t0, log: PERF.log };
  return json(out);
}

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- 平台通行證：登入一次，60 天內不用再登入（存在隱藏的「登入」工作表） ---------- */
const SESSION_SHEET = '登入';
const SESSION_DAYS = 60;
function sessionSheet() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SESSION_SHEET);
  if (!sh) { sh = ss.insertSheet(SESSION_SHEET); sh.appendRow(['通行證', 'LINE userId', 'LINE名稱', '到期', '建立']); sh.setFrozenRows(1); sh.hideSheet(); }
  return sh;
}
function createSession(user) {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const now = new Date(), exp = new Date(now.getTime() + SESSION_DAYS * 864e5);
  withLock(() => {
    const sh = sessionSheet(), data = sh.getDataRange().getValues();
    for (let i = data.length - 1; i >= 1; i--) if (data[i][3] instanceof Date && data[i][3] < now) sh.deleteRow(i + 1);
    sh.appendRow([token, user.userId, user.displayName, exp, now]);
  });
  return { token, expires: exp.getTime() };
}
/* ---------- 主畫面 App 的登入交接 ----------
   iPhone 主畫面的 App 和 Safari 的資料是分開的，在 App 裡按 LINE 登入常會跳到 Safari／LINE 完成登入，App 拿不到通行證，
   下次打開又要登入。做法：App 產生一個隨機交接碼，開瀏覽器登入；瀏覽器登入完把新的通行證放在交接碼底下（15 分鐘），App 再用交接碼領走（只能領一次）。 */
const HANDOFF_RE = /^[0-9a-f]{32}$/;
function handoffPut(h, s) {
  if (!HANDOFF_RE.test(String(h || ''))) throw new Error('交接碼不正確，請回到主畫面的 App 重新按「登入」');
  CacheService.getScriptCache().put('ho:' + h, JSON.stringify({ token: s.token, expires: s.expires }), 900);
}
function claimLogin(h) {
  if (!HANDOFF_RE.test(String(h || ''))) return null;
  const cache = CacheService.getScriptCache(), key = 'ho:' + h, v = cache.get(key);
  if (!v) return null;
  cache.remove(key);
  return JSON.parse(v);
}
function userFromSession(token) {
  const cache = CacheService.getScriptCache(), key = 'ss:' + String(token).slice(0, 60);
  const hit = cache.get(key);
  if (hit) { const u = JSON.parse(hit); if (u.exp > Date.now()) return { userId: u.userId, displayName: u.displayName }; }
  const data = sessionSheet().getDataRange().getValues(), now = new Date();
  for (let i = 1; i < data.length; i++) if (data[i][0] === token && data[i][3] instanceof Date && data[i][3] > now) {
    const u = { userId: String(data[i][1]), displayName: String(data[i][2]) };
    cache.put(key, JSON.stringify(Object.assign({ exp: data[i][3].getTime() }, u)), 21600);
    return u;
  }
  throw new Error('SESSION_EXPIRED');
}
function deleteSessionsOf(uid) {
  const sh = sessionSheet(), data = sh.getDataRange().getValues(), cache = CacheService.getScriptCache();
  for (let i = data.length - 1; i >= 1; i--) if (String(data[i][1]) === uid) { cache.remove('ss:' + String(data[i][0]).slice(0, 60)); sh.deleteRow(i + 1); }
}
/** 向 LINE 驗證 ID token，防止有人偽造身分 */
function verifyIdToken(idToken) {
  if (!idToken) throw new Error('缺少登入資訊，請在 LINE 中重新開啟');
  const res = UrlFetchApp.fetch('https://api.line.me/oauth2/v2.1/verify', { method: 'post', payload: { id_token: idToken, client_id: CONFIG.CHANNEL_ID }, muteHttpExceptions: true });
  const d = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200) {
    const m = d.error_description || '驗證失敗';
    throw new Error(/expired/i.test(m) ? 'TOKEN_EXPIRED' : 'LINE 身分驗證失敗：' + m);
  }
  return { userId: d.sub, displayName: d.name || '' };
}

/* ---------- 工具 ---------- */
/* ---------- 加速：資料表快取 ----------
   讀試算表很慢（每張表約 0.5 秒），所以把讀到的資料表存進 CacheService（約 0.05 秒）。
   每張表有一個版本號（存在指令碼屬性）；在 withLock 裡寫過哪張表，就換掉那張表的版本號，舊快取自動作廢。
   在 withLock 裡（要寫入時）一律直接讀試算表，保證列號正確。 */
let MEMO = {}, IN_LOCK = false, DIRTY = {}, VERS = null, CMETA = null;
const CACHED_TABLES = ['使用者', '開展隊', '隊員', '時段', '計數', '名單卡', '管理員'];
const CK = 'outreach:t:', CHUNK = 90000;
let SS_ = null;
function ssObj() { return SS_ || (SS_ = SpreadsheetApp.getActive()); }
/** 要寫入的工作表一律用 sheet()；在 withLock 裡會記下來，結束時讓那張表的快取作廢 */
function sheet(name) { if (IN_LOCK) DIRTY[name] = 1; return ssObj().getSheetByName(name); }
function rawSheet(name) { return ssObj().getSheetByName(name); }
function readVers() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('tableVers') || '{}'); } catch (e) { return {}; } }
function vers() {
  if (VERS) return VERS;
  VERS = readVers();
  // 有表還沒有版本號（例如剛新增）：在鎖裡補上，之後就能快取
  if (!IN_LOCK && CACHED_TABLES.some(t => !VERS[t])) {
    const l = LockService.getScriptLock();
    if (l.tryLock(3000)) {
      try {
        const v = readVers();
        CACHED_TABLES.forEach(t => { if (!v[t]) v[t] = Utilities.getUuid().slice(0, 8); });
        PropertiesService.getScriptProperties().setProperty('tableVers', JSON.stringify(v));
        VERS = v;
      } finally { l.releaseLock(); }
    }
  }
  return VERS;
}
function packCells(v) { return v.map(r => r.map(c => c instanceof Date ? { $d: c.getTime() } : c)); }
function unpackCells(v) { return v.map(r => r.map(c => c && typeof c === 'object' && '$d' in c ? new Date(c.$d) : c)); }
function cacheGet(name) {
  const ver = vers()[name];
  if (!ver) return null;
  const cache = CacheService.getScriptCache();
  if (!CMETA) CMETA = cache.getAll(CACHED_TABLES.map(t => CK + t));
  const meta = CMETA[CK + name];
  if (!meta) return null;
  try {
    const m = JSON.parse(meta);
    if (m.v !== ver) return null;
    let text = m.d;
    if (m.n) { const keys = []; for (let i = 0; i < m.n; i++) keys.push(CK + name + ':' + ver + ':' + i); const got = cache.getAll(keys); text = keys.map(k => got[k]).join(''); if (keys.some(k => got[k] == null)) return null; }
    return unpackCells(JSON.parse(text));
  } catch (e) { return null; }
}
/** 快取保留 6 小時（上限）：平台上的修改會立刻換版本號，不會看到舊資料 */
const CACHE_TTL = 21600;
function cachePut(name, values) {
  const ver = vers()[name];
  if (!ver) return;
  try {
    const text = JSON.stringify(packCells(values)), cache = CacheService.getScriptCache();
    if (text.length <= CHUNK) { cache.put(CK + name, JSON.stringify({ v: ver, n: 0, d: text }), CACHE_TTL); return; }
    const parts = {}; let n = 0;
    for (let i = 0; i < text.length; i += CHUNK) parts[CK + name + ':' + ver + ':' + (n++)] = text.slice(i, i + CHUNK);
    if (n > 40) return; // 太大就不快取
    cache.putAll(parts, CACHE_TTL);
    cache.put(CK + name, JSON.stringify({ v: ver, n: n }), CACHE_TTL);
  } catch (e) { /* 快取失敗不影響功能 */ }
}
/** 有人直接在試算表上修改（例如加管理員、改資料）時，讓那張表的快取作廢；直接在試算表上刪列這類改動最多 6 小時後才會更新，急的話在編輯器執行一次 setup */
function onEdit(e) { try { bumpVersions([e.range.getSheet().getName()]); } catch (err) {} }
/** 寫入後（在鎖裡）：換掉寫過的表的版本號 */
function bumpVersions(names) {
  if (!names.length) return;
  const p = PropertiesService.getScriptProperties();
  let v; try { v = JSON.parse(p.getProperty('tableVers') || '{}'); } catch (e) { v = {}; }
  names.forEach(n => { v[n] = Utilities.getUuid().slice(0, 8); });
  p.setProperty('tableVers', JSON.stringify(v));
  VERS = v; CMETA = null;
}
/** 同一次請求裡每張表只讀一次；不在鎖裡時先看快取 */
const PERF = { t0: Date.now(), log: [] };
function data(name) {
  if (MEMO[name]) return MEMO[name];
  const useCache = !IN_LOCK && CACHED_TABLES.indexOf(name) >= 0, t = Date.now();
  if (useCache) { const c = cacheGet(name); if (c) { PERF.log.push(name + ':hit:' + (Date.now() - t)); return (MEMO[name] = c); } }
  const v = rawSheet(name).getDataRange().getValues();
  PERF.log.push(name + ':read:' + (Date.now() - t) + (useCache ? '' : ':lock'));
  if (useCache) cachePut(name, v);
  return (MEMO[name] = v);
}
const MEMO_DATA = name => data(name);
function rows(name) { return data(name).slice(1); }
function fmt(d, p) { return Utilities.formatDate(d, CONFIG.TZ, p || 'yyyy/MM/dd HH:mm'); }
function parseJson(s, fb) { try { return JSON.parse(s); } catch (e) { return fb; } }
function isTrue(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function withLock(fn) {
  if (IN_LOCK) return fn();
  const l = LockService.getScriptLock(); l.waitLock(15000);
  IN_LOCK = true; DIRTY = {}; MEMO = {};
  try { return fn(); }
  finally {
    try { bumpVersions(Object.keys(DIRTY).filter(n => CACHED_TABLES.indexOf(n) >= 0)); } catch (e) {}
    IN_LOCK = false; DIRTY = {}; MEMO = {}; ADMIN_IDS = null; l.releaseLock();
  }
}
function str(v, n) { return String(v == null ? '' : v).trim().slice(0, n || 200); }
function ymdOf(v) { if (v instanceof Date) return fmt(v, 'yyyy-MM-dd'); const s = str(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }
function hhmm(v) { const s = v instanceof Date ? fmt(v, 'HH:mm') : str(v, 5); return /^\d{2}:\d{2}$/.test(s) ? s : ''; }
function timeStr(v) { return v instanceof Date ? fmt(v, 'yyyy/M/d HH:mm') : String(v || ''); }
function newId(prefix) { return prefix + fmt(new Date(), 'yyMMddHHmmss') + Utilities.getUuid().replace(/-/g, '').slice(0, 6); } // 同一秒建立多筆也不會撞號
function deleteRowsWhere(name, test) {
  const sh = sheet(name), data = sh.getDataRange().getValues();
  let n = 0;
  for (let i = data.length - 1; i >= 1; i--) if (test(data[i])) { sh.deleteRow(i + 1); n++; }
  return n;
}
function findRow(name, col, id) {
  const data = MEMO_DATA(name);
  for (let i = 1; i < data.length; i++) if (String(data[i][col]) === String(id)) return { row: i + 1, r: data[i] };
  return null;
}

/* ---------- 平台管理員（總管理人）：可以看、管理所有開展隊 ---------- */
let ADMIN_IDS = null;
function isAdmin(uid) { if (!ADMIN_IDS) ADMIN_IDS = rows(SH.ADMINS).map(r => String(r[0]).trim()); return ADMIN_IDS.indexOf(uid) >= 0; }

/* ---------- 使用者 ---------- */
function findPerson(uid) { return findRow(SH.PEOPLE, 0, uid); }
function nameOf(uid) { const f = findPerson(uid); return f ? String(f.r[1]) : ''; }
function meOf(user) { return { userId: user.userId, displayName: user.displayName, name: nameOf(user.userId), isAdmin: isAdmin(user.userId), friendLink: friendLinkOf(user.userId) }; }
/** 加 LINE 好友連結：「我的 QR 碼」複製的連結（https://line.me/ti/p/…），或 LINE ID */
function cleanFriendLink(v) {
  const s = str(v, 300).replace(/\s+/g, '');
  if (!s) return '';
  let m = /^https?:\/\/line\.me\/(?:R\/)?ti\/p\/([\w~@%\-.]+)\/?(?:\?.*)?$/i.exec(s);
  if (m) return 'https://line.me/ti/p/' + m[1];
  m = /^@([\w.\-]{2,40})$/.exec(s);
  if (m) return 'https://line.me/R/ti/p/@' + m[1];
  m = /^~?([\w.\-]{3,30})$/.exec(s);
  if (m) return 'https://line.me/ti/p/~' + m[1];
  throw new Error('看不懂這個連結，請貼上 LINE「我的 QR 碼」複製的連結（https://line.me/ti/p/…）或你的 LINE ID');
}
function friendLinkOf(uid) { const f = findPerson(uid); return f ? str(f.r[4], 300) : ''; }
function saveFriendLink(user, link) {
  const v = cleanFriendLink(link);
  return withLock(() => {
    const f = findPerson(user.userId);
    if (f) sheet(SH.PEOPLE).getRange(f.row, 5).setValue(v);
    else sheet(SH.PEOPLE).appendRow([user.userId, user.displayName, user.displayName, new Date(), v]);
    return v;
  });
}
/* ---------- 記名名單 Google 試算表：每個開展隊一份，建在平台雲端硬碟「開展隊匯出名單」資料夾，設成「知道連結的人都可以編輯」，連結只在開展隊裡給成員
   名單一有變動（新增、修改、刪除卡片、受浸、時段改名）就記下來，每 5 分鐘自動同步最新資料；按按鈕時也會立刻同步 ---------- */
const SHEET_HEAD = ['時段日期', '開展時段', '姓名', '照片', '身分', '年齡段', '手機', 'LINE ID', '地址', '敞開程度', '福（受浸）', '家（家聚會）', '排（小排）', '區（主日）', '迫切代禱', '受浸日期', '備註', '開展者', '建立時間'];
function cardSheetRows(tid) {
  const ses = {}; rows(SH.SESSIONS).filter(r => String(r[SS.TID]) === tid).forEach(r => { ses[String(r[SS.ID])] = r; });
  const sesDate = s => s ? (s[SS.DATE] instanceof Date ? fmt(s[SS.DATE], 'yyyy/MM/dd') : String(s[SS.DATE] || '')) : '';
  const sesKey = s => { const d = s && s[SS.DATE]; if (d instanceof Date) return fmt(d, 'yyyyMMdd'); const m = String(d || '').match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/); return m ? m[1] + m[2].padStart(2, '0') + m[3].padStart(2, '0') : ''; }; // 用真正的日期排序（12/5 在 12/15 前面）
  const sesName = s => s ? String(s[SS.TITLE] || s[SS.PLACE] || '') : '';
  const yes = v => v ? '✓' : '';
  const at = r => r[CD.CREATED] instanceof Date ? fmt(r[CD.CREATED], 'yyyyMMddHHmmss') : String(r[CD.CREATED] || '');
  return rows(SH.CARDS).filter(r => String(r[CD.TID]) === tid)
    .sort((a, b) => (sesKey(ses[String(a[CD.SID])]) + at(a)).localeCompare(sesKey(ses[String(b[CD.SID])]) + at(b))).map(rowToCard)
    .map(c => { const s = ses[c.sessionId]; return [sesDate(s), sesName(s), c.name, sheetPhoto(c.photos), c.gender, c.age, c.phone, c.lineId, c.address, c.open, yes(c.fu), yes(c.jia), yes(c.pai), yes(c.qu), yes(c.urgent), c.baptized ? c.baptized.slice(0, 10) : '', c.note, c.owner, c.created]; });
}
/** 把最新名單整份寫進那個開展隊的試算表 */
/** 記名卡片的第一張照片 → 試算表裡固定 1:1 的縮圖（Google 照片伺服器裁成正方形 300px，格子 90×90） */
const SHEET_PHOTO_COL = SHEET_HEAD.indexOf('照片');
function sheetPhoto(photos) {
  const u = String((photos || [])[0] || '');
  return /^https:\/\/lh3\.googleusercontent\.com\/d\/[A-Za-z0-9_-]+$/.test(u) ? `=IMAGE("${u}=s300-c", 1)` : '';
}
function writeCardSheet(tid, sheetId) {
  const ss = SpreadsheetApp.openById(sheetId), sh = ss.getSheets()[0], body = cardSheetRows(tid), w = SHEET_HEAD.length;
  sh.clearContents();
  // 試算表列數、欄數不夠就先補上（新建的試算表很小，直接寫會超出範圍）
  if (sh.getMaxRows() < body.length + 2) sh.insertRowsAfter(sh.getMaxRows(), body.length + 2 - sh.getMaxRows());
  if (sh.getMaxColumns() < w + 2) sh.insertColumnsAfter(sh.getMaxColumns(), w + 2 - sh.getMaxColumns());
  sh.getRange(1, 1, 1, w).setValues([SHEET_HEAD]).setFontWeight('bold').setBackground('#F3EBDD');
  if (body.length) {
    const formulas = body.map(r => [r[SHEET_PHOTO_COL]]);
    body.forEach(r => { r[SHEET_PHOTO_COL] = ''; });
    sh.getRange(2, 1, body.length, w).setNumberFormat('@').setValues(body).setVerticalAlignment('middle');
    sh.getRange(2, SHEET_PHOTO_COL + 1, body.length, 1).setNumberFormat('General').setFormulas(formulas);
    sh.setRowHeights(2, body.length, 90);
  }
  sh.setColumnWidth(SHEET_PHOTO_COL + 1, 90);
  const extra = sh.getMaxRows() - (body.length + 1); if (extra > 5) sh.deleteRows(body.length + 3, extra - 2);
  sh.setFrozenRows(1);
  ss.getSheets()[0].getRange(1, w + 2).setValue('最後同步：' + fmt(new Date(), 'yyyy/MM/dd HH:mm'));
  return body.length;
}
function markSheetDirty(tid) {
  const l = IN_LOCK ? null : LockService.getScriptLock(); // 已經在鎖裡就不要再鎖、也不要提早放掉
  try { if (l) l.waitLock(5000); const p = PropertiesService.getScriptProperties(), d = JSON.parse(p.getProperty('sheetDirty') || '{}'); d[tid] = Date.now(); p.setProperty('sheetDirty', JSON.stringify(d)); } catch (e) {} finally { try { if (l) l.releaseLock(); } catch (e) {} }
}
/** 每 5 分鐘由時間觸發器執行：有變動的開展隊才同步 */
function syncDirtySheets() {
  const p = PropertiesService.getScriptProperties(), d = JSON.parse(p.getProperty('sheetDirty') || '{}');
  const tids = Object.keys(d); if (!tids.length) return;
  const done = [];
  tids.forEach(tid => {
    const f = findRow(SH.TEAMS, TM.ID, tid), id = f && String(f.r[TM.SHEET] || '');
    if (!id) { done.push(tid); return; }
    try { writeCardSheet(tid, id); done.push(tid); } catch (e) { console.log('同步失敗 ' + tid + '：' + e.message); } // 失敗的留著，下次再同步
  });
  // 同步期間又有新變動（時間比較新）的，標記留著
  const l = LockService.getScriptLock(); l.waitLock(10000);
  try { const now = JSON.parse(p.getProperty('sheetDirty') || '{}'); done.forEach(tid => { if (now[tid] === d[tid]) delete now[tid]; }); p.setProperty('sheetDirty', JSON.stringify(now)); } finally { l.releaseLock(); }
}
/** 在編輯器執行一次：每 5 分鐘自動同步名單試算表 */
function installSyncTrigger() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncDirtySheets').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncDirtySheets').timeBased().everyMinutes(5).create();
}
/** 開展隊成員按「Google 試算表」：沒有就建立，立刻同步最新名單，設成「知道連結的人都可以編輯」，回傳連結（只給開展隊成員） */
function exportCards(ctx) {
  const f = findRow(SH.TEAMS, TM.ID, ctx.tid);
  let id = String(f.r[TM.SHEET] || ''), fresh = false;
  if (id) { try { DriveApp.getFileById(id).getName(); } catch (e) { id = ''; } }
  if (!id) {
    const ss = SpreadsheetApp.create(`${ctx.team.title} 記名名單（自動同步）`);
    ss.getSheets()[0].setName('記名名單');
    id = ss.getId(); fresh = true;
    const it = DriveApp.getFoldersByName('開展隊匯出名單'), folder = it.hasNext() ? it.next() : DriveApp.createFolder('開展隊匯出名單');
    DriveApp.getFileById(id).moveTo(folder);
    withLock(() => {
      const t = sheet(SH.TEAMS);
      if (!t.getRange(1, TM.SHEET + 1, 1, 1).getValues()[0][0]) t.getRange(1, TM.SHEET + 1, 1, 1).setValues([['名單試算表']]);
      t.getRange(findTeam(ctx.tid).row, TM.SHEET + 1, 1, 1).setValues([[id]]);
    });
  }
  const count = writeCardSheet(ctx.tid, id);
  if (fresh) { const sh0 = SpreadsheetApp.openById(id).getSheets()[0]; sh0.autoResizeColumns(1, SHEET_HEAD.length); sh0.setColumnWidth(SHEET_PHOTO_COL + 1, 90); }
  const file = DriveApp.getFileById(id);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT); // 每次都設定：第一次中途失敗，下次也會補上
  return { url: `https://docs.google.com/spreadsheets/d/${id}/edit`, title: file.getName(), count };
}
function saveProfile(user, name) {
  const nm = str(name, 20);
  if (!nm) throw new Error('請填寫姓名');
  return withLock(() => {
    const f = findPerson(user.userId), row = [user.userId, nm, user.displayName, new Date()];
    if (f) sheet(SH.PEOPLE).getRange(f.row, 1, 1, row.length).setValues([row]);
    else sheet(SH.PEOPLE).appendRow(row);
    // 隊員名單上的名字一起更新
    const sh = sheet(SH.MEMBERS), data = sh.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) if (String(data[i][MB.UID]) === user.userId) sh.getRange(i + 1, MB.NAME + 1).setValue(nm);
    return { name: nm };
  });
}

/* ---------- 開展隊 ---------- */
function inviteCode() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 8; i++) s += c.charAt(Math.floor(Math.random() * c.length)); return s; }
function ownerOf(r) { const m = /\((U[0-9a-f]+)\)\s*$/.exec(String(r[TM.CREATOR] || '')); return m ? m[1] : ''; }
function rowToTeam(r) {
  return { id: String(r[TM.ID]), title: String(r[TM.TITLE]), desc: String(r[TM.DESC] || ''), start: ymdOf(r[TM.START]), end: ymdOf(r[TM.END]),
    theme: THEMES.indexOf(String(r[TM.THEME])) >= 0 ? String(r[TM.THEME]) : 'gospel', code: String(r[TM.CODE] || ''), open: isTrue(r[TM.OPEN]),
    ownerId: ownerOf(r), owner: String(r[TM.CREATOR] || '').replace(/\s*\(U[0-9a-f]+\)\s*$/, ''), created: r[TM.CREATED] instanceof Date ? fmt(r[TM.CREATED], 'yyyy/M/d') : '', image: cleanImage(r[TM.IMAGE]), ig: cleanIg(r[TM.IG]) };
}
/** 開展隊圖標：上傳到雲端硬碟的照片，或使用者貼的 https 圖片網址 */
function cleanImage(v) { const u = str(v, 600); return /^https:\/\/[^\s"'<>]+$/.test(u) ? u : ''; }
function findTeam(id) { const f = findRow(SH.TEAMS, TM.ID, id); if (!f) throw new Error('找不到這個開展隊，可能已經被刪除'); return f; }
function teamValues(input) {
  const title = str(input.title, 40);
  if (!title) throw new Error('請填寫開展隊名稱');
  const st = ymdOf(input.start), en = ymdOf(input.end);
  if (st && en && en < st) throw new Error('結束日期不能早於開始日期');
  return [title, str(input.desc, 300), st, en, THEMES.indexOf(input.theme) >= 0 ? input.theme : 'gospel'];
}
function createTeam(user, input, myName) {
  if (myName) saveProfile(user, myName);
  const nm = nameOf(user.userId) || user.displayName;
  const v = teamValues(input), id = newId('T');
  withLock(() => {
    sheet(SH.TEAMS).appendRow([id].concat(v, [inviteCode(), true, nm + ' (' + user.userId + ')', new Date(), cleanImage(input.image)]));
    sheet(SH.MEMBERS).appendRow([id, user.userId, nm, str(input.myTitle, 12) || '隊長', 'owner', new Date()]);
  });
  return rowToTeam(findTeam(id).r);
}
function updateTeam(id, input) {
  const v = teamValues(input);
  withLock(() => {
    const f = findTeam(id), oldImage = f.r[TM.IMAGE];
    sheet(SH.TEAMS).getRange(f.row, 2, 1, v.length).setValues([v]);
    if (input.open != null) sheet(SH.TEAMS).getRange(f.row, TM.OPEN + 1).setValue(!!input.open);
    if (input.image != null) {
      const nextImage = cleanImage(input.image);
      sheet(SH.TEAMS).getRange(f.row, TM.IMAGE + 1).setValue(nextImage);
      if (photoId(oldImage) && photoId(oldImage) !== photoId(nextImage)) trashUnusedPhotos([oldImage]);
    }
  });
  return rowToTeam(findTeam(id).r);
}
/** 開展隊共用的 Instagram 官網：隊裡任何人設定一次，大家就同步 */
function cleanIg(v) {
  v = String(v || '').trim(); if (!v) return '';
  const h = /^@?([A-Za-z0-9._]{1,30})$/.exec(v); if (h) return 'https://www.instagram.com/' + h[1] + '/';
  if (/^(www\.)?instagram\.com\//i.test(v)) v = 'https://' + v;
  return /^https?:\/\/(www\.)?(instagram\.com|instagr\.am)\/[^\s<>"']{1,200}$/i.test(v) ? v : '';
}
function setTeamIg(id, link) {
  const v = cleanIg(link);
  if (String(link || '').trim() && !v) throw new Error('請貼 Instagram 的網址，例如 https://www.instagram.com/帳號/，或輸入 @帳號');
  withLock(() => {
    const sh = sheet(SH.TEAMS);
    if (!sh.getRange(1, TM.IG + 1, 1, 1).getValues()[0][0]) sh.getRange(1, TM.IG + 1, 1, 1).setValues([['IG官網']]);
    sh.getRange(findTeam(id).row, TM.IG + 1).setValue(v);
  });
  return v;
}
function resetInvite(id) { withLock(() => { const f = findTeam(id); sheet(SH.TEAMS).getRange(f.row, TM.CODE + 1).setValue(inviteCode()); }); return rowToTeam(findTeam(id).r); }
function deleteTeam(id) {
  id = String(id || '');
  withLock(() => {
    const f = findTeam(id), teamImage = f.r[TM.IMAGE];
    const photos = photoCandidates(r => String(r[CD.TID]) === id);
    sheet(SH.TEAMS).deleteRow(f.row);
    deleteRowsWhere(SH.MEMBERS, r => String(r[MB.TID]) === id);
    deleteRowsWhere(SH.SESSIONS, r => String(r[SS.TID]) === id);
    deleteRowsWhere(SH.COUNTS, r => String(r[CT.TID]) === id);
    deleteRowsWhere(SH.CARDS, r => String(r[CD.TID]) === id);
    trashUnusedPhotos(photos.concat([teamImage])); // 沒有被其他卡片或開展隊使用的照片：取消公開並移到垃圾桶
  });
  try { // 指令碼屬性容量有限：一起清掉這隊的享受材料紀錄、同步標記
    const p = PropertiesService.getScriptProperties(); p.deleteProperty('enjoy.' + id); p.deleteProperty('ttmode.' + id); p.deleteProperty('ttver.' + id);
    const tsh = ssObj().getSheetByName(TT_SHEET); if (tsh) { const tv = tsh.getDataRange().getValues(); for (let i = tv.length - 1; i >= 1; i--) if (String(tv[i][0]) === id) tsh.deleteRow(i + 1); }
    const d = JSON.parse(p.getProperty('sheetDirty') || '{}'); if (d[id]) { delete d[id]; p.setProperty('sheetDirty', JSON.stringify(d)); }
  } catch (e) {}
}

/* ---------- 隊員與權限 ---------- */
function parsePerms(v) {
  const s = String(v || '');
  if (s === 'owner') return { owner: true, manage: true, session: true, contacts: true, editAll: true };
  const out = { owner: false };
  PERMS.forEach(p => { out[p] = s.split(',').indexOf(p) >= 0; });
  return out;
}
function permsStr(p) { return PERMS.filter(k => p && p[k]).join(','); }
function memberRows(tid) { return rows(SH.MEMBERS).filter(r => String(r[MB.TID]) === String(tid)); }
/** 確認是隊員（平台管理員視同負責人），回傳 { tid, team, uid, name, perms } */
const CTX_MEMO = {};
function requireMember(user, tid) {
  const key = user.userId + '|' + tid;
  return CTX_MEMO[key] || (CTX_MEMO[key] = requireMember_(user, tid));
}
function requireMember_(user, tid) {
  if (!tid) throw new Error('缺少開展隊代碼');
  const team = rowToTeam(findTeam(tid).r);
  const m = memberRows(tid).filter(r => String(r[MB.UID]) === user.userId)[0];
  if (!m && !isAdmin(user.userId)) throw new Error('NOT_MEMBER');
  const perms = m ? parsePerms(m[MB.PERMS]) : parsePerms('owner');
  if (isAdmin(user.userId)) PERMS.forEach(p => { perms[p] = true; });
  return { tid: String(tid), team, uid: user.userId, name: (m && String(m[MB.NAME])) || nameOf(user.userId) || user.displayName, perms, member: !!m };
}
function need(ctx, perm) { if (!ctx.perms[perm]) throw new Error('你沒有這個權限，請找開展隊負責人設定'); }
function needOwner(ctx) { if (!ctx.perms.owner && !isAdmin(ctx.uid)) throw new Error('只有建立這個開展隊的人可以刪除'); }
function invitePreview(user, code) {
  const t = rows(SH.TEAMS).map(rowToTeam).filter(x => x.code && x.code === str(code, 20).toUpperCase())[0];
  if (!t) throw new Error('邀請連結已失效，請向負責人索取新的連結');
  const mem = memberRows(t.id);
  return { team: { id: t.id, title: t.title, desc: t.desc, start: t.start, end: t.end, theme: t.theme, owner: t.owner, open: t.open, image: t.image, ig: t.ig },
    memberCount: mem.length, already: mem.some(r => String(r[MB.UID]) === user.userId), name: nameOf(user.userId) };
}
function joinTeam(user, code, name) {
  const pv = invitePreview(user, code);
  if (pv.already) return { teamId: pv.team.id };
  if (!pv.team.open) throw new Error('這個開展隊目前不開放加入');
  if (name) saveProfile(user, name);
  const nm = nameOf(user.userId);
  if (!nm) throw new Error('請填寫姓名');
  withLock(() => {
    if (!memberRows(pv.team.id).some(r => String(r[MB.UID]) === user.userId)) sheet(SH.MEMBERS).appendRow([pv.team.id, user.userId, nm, '隊員', 'session', new Date()]);
  });
  return { teamId: pv.team.id };
}
function setMember(ctx, uid, title, perms) {
  withLock(() => {
    const sh = sheet(SH.MEMBERS), data = sh.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][MB.TID]) !== ctx.tid || String(data[i][MB.UID]) !== String(uid)) continue;
      if (title != null) sh.getRange(i + 1, MB.TITLE + 1).setValue(str(title, 12));
      if (perms && String(data[i][MB.PERMS]) !== 'owner') sh.getRange(i + 1, MB.PERMS + 1).setValue(permsStr(perms));
      return;
    }
    throw new Error('找不到這位隊員');
  });
}
function removeMember(ctx, uid) {
  if (String(uid) === ctx.team.ownerId) throw new Error('不能移除建立開展隊的人');
  withLock(() => deleteRowsWhere(SH.MEMBERS, r => String(r[MB.TID]) === ctx.tid && String(r[MB.UID]) === String(uid)));
}
function leaveTeam(ctx) {
  if (ctx.perms.owner && ctx.member) throw new Error('你是建立者，不能退出；不再使用可以刪除開展隊');
  withLock(() => deleteRowsWhere(SH.MEMBERS, r => String(r[MB.TID]) === ctx.tid && String(r[MB.UID]) === ctx.uid));
}

/* ---------- 開展時段 ---------- */
function cleanItems(list) { const a = (Array.isArray(list) ? list : []).filter(k => ITEMS.indexOf(k) >= 0); return ITEMS.filter(k => a.indexOf(k) >= 0); }
function sessionValues(input) {
  const date = ymdOf(input.date);
  if (!date) throw new Error('請選擇日期');
  const items = cleanItems(input.items);
  if (!items.length) throw new Error('至少勾選一個計數項目');
  const st = hhmm(input.start), en = hhmm(input.end);
  if (st && en && en < st) throw new Error('結束時間不能早於開始時間');
  return [str(input.title, 40), date, st, en, str(input.place, 80), JSON.stringify(items)];
}
function findSession(ctx, sid) {
  const f = findRow(SH.SESSIONS, SS.ID, sid);
  if (!f || String(f.r[SS.TID]) !== ctx.tid) throw new Error('找不到這個開展時段，可能已經被刪除');
  return f;
}
function canEditSession(ctx, f) { return ctx.perms.manage || String(f.r[SS.CUID]) === ctx.uid; }
function createSessionRow(ctx, input) {
  const v = sessionValues(input), id = newId('S'), now = new Date();
  withLock(() => {
    sheet(SH.SESSIONS).appendRow([id, ctx.tid].concat(v, [ctx.uid, ctx.name, now, str(input.note, 300), sesColor(input.color)]));
    sheet(SH.COUNTS).appendRow([id, ctx.tid, ctx.uid, '{}', now, now]); // 建立者自動加入
    ttLinkSessions(ctx, [{ id, title: v[0], date: v[1], start: v[2], end: v[3], place: v[4] }]); // 自動放進開展隊時間表
  });
  return id;
}
/** 一次建立多個時段（批次／重複），最多 60 個；共用名稱、地點、計數項目、備註 */
function createSessionRows(ctx, base, slots) {
  slots = (Array.isArray(slots) ? slots : []).slice(0, 61);
  if (!slots.length) throw new Error('請選擇日期');
  if (slots.length > 60) throw new Error('一次最多建立 60 個時段');
  const rowsS = [], rowsC = [], ids = [], now = new Date();
  slots.forEach((sl, i) => {
    const v = sessionValues(Object.assign({}, base, { date: sl.date, start: sl.start, end: sl.end }));
    const id = 'S' + fmt(now, 'yyMMddHHmmss') + String(100 + i) + Utilities.getUuid().replace(/-/g, '').slice(0, 4);
    ids.push(id);
    rowsS.push([id, ctx.tid].concat(v, [ctx.uid, ctx.name, now, str(base.note, 300), sesColor(base.color)]));
    rowsC.push([id, ctx.tid, ctx.uid, '{}', now, now]);
  });
  withLock(() => {
    const ss = sheet(SH.SESSIONS), cs = sheet(SH.COUNTS);
    ss.getRange(ss.getLastRow() + 1, 1, rowsS.length, rowsS[0].length).setValues(rowsS);
    cs.getRange(cs.getLastRow() + 1, 1, rowsC.length, rowsC[0].length).setValues(rowsC);
    ttLinkSessions(ctx, rowsS.map(r => ({ id: r[SS.ID], title: r[SS.TITLE], date: r[SS.DATE], start: r[SS.START], end: r[SS.END], place: r[SS.PLACE] }))); // 自動放進開展隊時間表
  });
  return ids;
}
function updateSession(ctx, sid, input) {
  markSheetDirty(ctx.tid);
  const f = findSession(ctx, sid);
  if (!canEditSession(ctx, f)) throw new Error('只有建立這個時段的人可以修改');
  const v = sessionValues(input);
  withLock(() => {
    const g = findSession(ctx, sid);
    sheet(SH.SESSIONS).getRange(g.row, SS.TITLE + 1, 1, v.length).setValues([v]);
    sheet(SH.SESSIONS).getRange(g.row, SS.NOTE + 1, 1, 2).setValues([[str(input.note, 300), sesColor(input.color)]]);
    ttSyncSession(ctx, { id: sid, title: v[0], date: v[1], start: v[2], end: v[3], place: v[4] }); // 時間表上那一格跟著改
  });
}
function deleteSessionRow(ctx, sid) {
  sid = String(sid || '');
  markSheetDirty(ctx.tid);
  const f = findSession(ctx, sid);
  if (!canEditSession(ctx, f)) throw new Error('只有建立這個時段的人可以刪除');
  if (!ctx.perms.editAll && !ctx.perms.manage && rows(SH.CARDS).some(r => String(r[CD.SID]) === sid && String(r[CD.UID]) !== ctx.uid))
    throw new Error('這個時段裡有別人記的名單卡片，請先請他們刪除，或請負責人刪除這個時段');
  withLock(() => {
    const g = findSession(ctx, sid), photos = photoCandidates(r => String(r[CD.SID]) === sid);
    sheet(SH.SESSIONS).deleteRow(g.row);
    ttUnlinkSession(ctx.tid, sid, true); // 時間表上只為這個時段排的那一格一起拿掉
    deleteRowsWhere(SH.COUNTS, r => String(r[CT.SID]) === sid);
    deleteRowsWhere(SH.CARDS, r => String(r[CD.SID]) === sid);
    trashUnusedPhotos(photos);
  });
}
function joinSession(ctx, sid) {
  findSession(ctx, sid);
  withLock(() => {
    if (!rows(SH.COUNTS).some(r => String(r[CT.SID]) === sid && String(r[CT.UID]) === ctx.uid)) sheet(SH.COUNTS).appendRow([sid, ctx.tid, ctx.uid, '{}', new Date(), new Date()]);
  });
}
/** 活動登記平台的認領表匯入：認領的人自動加入開展隊（還不是隊員就加成隊員）並加入這個開展時段 */
function addSessionParts(ctx, sid, people) {
  findSession(ctx, sid);
  const list = (Array.isArray(people) ? people : []).slice(0, 60)
    .map(p => ({ uid: String((p && p[0]) || ''), name: str(p && p[1], 20) }))
    .filter(p => /^U[0-9a-f]{32}$/.test(p.uid) && p.name);
  if (!list.length) return 0;
  let added = 0;
  withLock(() => {
    const now = new Date();
    const people = new Set(rows(SH.PEOPLE).map(r => String(r[0])));
    const members = new Set(memberRows(ctx.tid).map(r => String(r[MB.UID])));
    const parts = new Set(rows(SH.COUNTS).filter(r => String(r[CT.SID]) === sid).map(r => String(r[CT.UID])));
    list.forEach(p => {
      if (!members.has(p.uid)) {
        if (!ctx.perms.manage) return; // 只有能管理隊員的人才能直接把人加進開展隊；其他人只能把已經是隊員的人排進時段
        if (!people.has(p.uid)) { sheet(SH.PEOPLE).appendRow([p.uid, p.name, '', now]); people.add(p.uid); }
        sheet(SH.MEMBERS).appendRow([ctx.tid, p.uid, p.name, '隊員', 'session', now]); members.add(p.uid);
      }
      if (!parts.has(p.uid)) { sheet(SH.COUNTS).appendRow([sid, ctx.tid, p.uid, '{}', now, now]); parts.add(p.uid); added++; }
    });
  });
  return added;
}
function leaveSession(ctx, sid) {
  findSession(ctx, sid);
  if (rows(SH.CARDS).some(r => String(r[CD.SID]) === sid && String(r[CD.UID]) === ctx.uid)) throw new Error('你在這個時段還有記名卡片，請先刪除卡片再退出');
  withLock(() => deleteRowsWhere(SH.COUNTS, r => String(r[CT.SID]) === sid && String(r[CT.UID]) === ctx.uid));
}
/** 計數寫入判斷：同一個操作代碼重送（例如網路斷掉後重試）只算一次；有帶版本號時，版本不符代表別的裝置已經改過 */
function countDecision(current, lastOp, version, op) {
  if (op && op === lastOp) return 'duplicate';
  if (version == null) return 'write'; // 沒有帶版本號：照舊直接寫入
  return Number(version) === Number(current || 0) ? 'write' : 'conflict';
}
function saveCounts(ctx, sid, counts, version, operation) {
  sid = String(sid || '');
  const op = operation == null || operation === '' ? '' : String(operation);
  if (op && !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(op)) throw new Error('計數操作代碼不正確，請重新整理');
  if (version != null && (!Number.isSafeInteger(version) || version < 0)) throw new Error('計數版本不符，請重新整理');
  const f = findSession(ctx, sid), items = parseJson(f.r[SS.ITEMS], ITEMS) || ITEMS, clean = {};
  ITEMS.filter(k => items.indexOf(k) >= 0).forEach(k => { const n = Math.floor(Number(counts && counts[k])); if (n > 0) clean[k] = Math.min(n, 99999); }); // 只收這個時段有的計數項目
  return withLock(() => {
    const sh = sheet(SH.COUNTS), data = sh.getDataRange().getValues(), now = new Date();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][CT.SID]) === sid && String(data[i][CT.UID]) === ctx.uid) {
        const current = Number(data[i][CT.VERSION]) || 0;
        const decision = countDecision(current, String(data[i][CT.OP] || ''), version, op);
        if (decision === 'duplicate') return { counts: parseJson(data[i][CT.COUNTS], {}) || {}, version: current, duplicate: true };
        if (decision === 'conflict') throw new Error('計數已在其他地方變更，請重新整理並核對數字');
        sh.getRange(i + 1, CT.COUNTS + 1, 1, 5).setValues([[JSON.stringify(clean), data[i][CT.JOINED], now, current + 1, op]]);
        return { counts: clean, version: current + 1 };
      }
    }
    if (version != null && version !== 0) throw new Error('計數版本不符，請重新整理');
    sh.appendRow([sid, ctx.tid, ctx.uid, JSON.stringify(clean), now, now, 1, op]); // 還沒加入就直接加入
    return { counts: clean, version: 1 };
  });
}

/* ---------- 記名卡片 ---------- */
const FLAGS = ['fu', 'jia', 'pai', 'qu'];
const FLAG_COL = { fu: CD.FU, jia: CD.JIA, pai: CD.PAI, qu: CD.QU };
function rowToCard(r) {
  return { id: String(r[CD.ID]), sessionId: String(r[CD.SID]), ownerId: String(r[CD.UID]), owner: String(r[CD.UNAME]),
    name: String(r[CD.NAME] || ''), gender: String(r[CD.GENDER] || ''), age: String(r[CD.AGE] || ''), phone: String(r[CD.PHONE] || ''),
    lineId: String(r[CD.LINEID] || ''), address: String(r[CD.ADDR] || ''), open: String(r[CD.OPEN] || ''),
    photos: String(r[CD.PHOTOS] || '').split(/\s+/).filter(u => /^https:\/\//.test(u)),
    fu: isTrue(r[CD.FU]), jia: isTrue(r[CD.JIA]), pai: isTrue(r[CD.PAI]), qu: isTrue(r[CD.QU]), urgent: isTrue(r[CD.URGENT]),
    note: String(r[CD.NOTE] || ''), created: timeStr(r[CD.CREATED]), updated: timeStr(r[CD.UPDATED]),
    baptized: r[CD.BAPT] instanceof Date ? fmt(r[CD.BAPT], "yyyy-MM-dd'T'HH:mm") : String(r[CD.BAPT] || ''), baptizedBy: String(r[CD.BAPTBY] || ''), baptizedById: String(r[CD.BAPTUID] || '') };
}
function canEditCard(ctx, r) { return String(r[CD.UID]) === ctx.uid || ctx.perms.editAll || ctx.perms.manage; }
function cardPhotos(r) { return String(r[CD.PHOTOS] || '').split(/\s+/).filter(Boolean); }
function cardValues(c) {
  const pick = (v, list) => list.indexOf(String(v || '')) >= 0 ? String(v) : '';
  const photos = (Array.isArray(c.photos) ? c.photos : []).filter(u => photoId(u)).slice(0, 3);
  return [str(c.name, 30), pick(c.gender, GENDERS), pick(c.age, AGES), str(c.phone, 30), str(c.lineId, 40), str(c.address, 120), pick(c.open, OPENS), photos.join(' '),
    !!c.fu, !!c.jia, !!c.pai, !!c.qu, !!c.urgent, str(c.note, 300)];
}
function saveCard(ctx, c) {
  markSheetDirty(ctx.tid);
  const v = cardValues(c), now = new Date();
  const filled = v => v.slice(0, 8).some(x => x) || !!v[CD.NOTE - CD.NAME]; // 姓名、身分、年齡段、手機、LINE ID、地址、敞開程度、照片或備註，任一個有填
  const empty = !filled(v); // 看不到聯絡資料的人改別人卡片時，空白的聯絡欄位會保留原值，等下面確認過再擋
  return withLock(() => {
    const sh = sheet(SH.CARDS);
    if (c.id) {
      const f = findRow(SH.CARDS, CD.ID, c.id);
      if (!f || String(f.r[CD.TID]) !== ctx.tid) throw new Error('找不到這張記名卡片，可能已經被刪除');
      if (!canEditCard(ctx, f.r)) throw new Error('只能修改自己記的名單');
      // 看不到聯絡資料的人（例如只有「編輯所有卡片」）改別人的卡片：手機、LINE、地址、照片、備註他看不到，保留原本的，不要被空白蓋掉
      const hide = !ctx.perms.contacts && String(f.r[CD.UID]) !== ctx.uid;
      if (hide) [CD.PHONE, CD.LINEID, CD.ADDR, CD.PHOTOS, CD.NOTE].forEach(col => { v[col - CD.NAME] = f.r[col]; });
      if (!filled(v)) throw new Error('至少填一個欄位再儲存');
      const removed = cardPhotos(f.r).filter(u => String(v[CD.PHOTOS - CD.NAME] || '').split(/\s+/).indexOf(u) < 0); // 這次拿掉的照片
      sh.getRange(f.row, CD.NAME + 1, 1, v.length).setValues([v]);
      sh.getRange(f.row, CD.UPDATED + 1).setValue(now);
      if (removed.length) trashUnusedPhotos(removed);
      const out = Object.assign(rowToCard(sh.getRange(f.row, 1, 1, HEADERS['名單卡'].length).getValues()[0]), { canEdit: true });
      if (hide) { out.phone = out.lineId = out.address = out.note = ''; out.photos = []; out.hidden = true; }
      return out;
    }
    if (empty) throw new Error('至少填一個欄位再儲存');
    findSession(ctx, c.sessionId);
    if (!rows(SH.COUNTS).some(r => String(r[CT.SID]) === c.sessionId && String(r[CT.UID]) === ctx.uid)) sheet(SH.COUNTS).appendRow([c.sessionId, ctx.tid, ctx.uid, '{}', now, now]);
    const row = [newId('C'), ctx.tid, c.sessionId, ctx.uid, ctx.name].concat(v, [now, now]);
    sh.appendRow(row);
    return Object.assign(rowToCard(row), { canEdit: true }); // 建立者可以繼續編輯、刪除
  });
}
function setCardFlags(ctx, id, flags) {
  markSheetDirty(ctx.tid);
  return withLock(() => {
    const f = findRow(SH.CARDS, CD.ID, id), sh = sheet(SH.CARDS);
    if (!f || String(f.r[CD.TID]) !== ctx.tid) throw new Error('找不到這張記名卡片');
    if (!canEditCard(ctx, f.r)) throw new Error('只能修改自己記的名單');
    FLAGS.forEach(k => { if (flags[k] != null) sh.getRange(f.row, FLAG_COL[k] + 1).setValue(!!flags[k]); });
    if (flags.urgent != null) sh.getRange(f.row, CD.URGENT + 1).setValue(!!flags.urgent);
    sh.getRange(f.row, CD.UPDATED + 1).setValue(new Date());
    const c = Object.assign(rowToCard(sh.getRange(f.row, 1, 1, HEADERS['名單卡'].length).getValues()[0]), { canEdit: true });
    if (!ctx.perms.contacts && c.ownerId !== ctx.uid) { c.phone = c.lineId = c.address = c.note = ''; c.photos = []; c.hidden = true; }
    return c;
  });
}
/** 代禱牆「福」：帶他受浸得救了！從「福」移到「家」（已在「家」就合併）；隊裡任何人都可以按；取消只有按的人、記名者或管理者可以（取消時放回「福」） */
function markBaptized(ctx, id, on) {
  markSheetDirty(ctx.tid);
  return withLock(() => {
    const f = findRow(SH.CARDS, CD.ID, id), sh = sheet(SH.CARDS);
    if (!f || String(f.r[CD.TID]) !== ctx.tid) throw new Error('找不到這張記名卡片');
    if (!sh.getRange(1, CD.BAPTUID + 1, 1, 1).getValues()[0][0]) sh.getRange(1, CD.BAPT + 1, 1, 4).setValues([['受浸日期', '受浸記錄者', '受浸前在家', '受浸記錄者ID']]);
    if (on) {
      if (!isTrue(f.r[CD.FU]) && !(f.r[CD.BAPT] instanceof Date)) throw new Error('只有代禱牆「福」上的名字可以標記受浸得救');
      if (!(f.r[CD.BAPT] instanceof Date)) sh.getRange(f.row, CD.BAPT + 1, 1, 4).setValues([[new Date(), ctx.name || nameOf(ctx.uid), isTrue(f.r[CD.JIA]), ctx.uid]]); // 記下原本有沒有在「家」，取消時照原樣放回
      sh.getRange(f.row, CD.FU + 1).setValue(false);
      sh.getRange(f.row, CD.JIA + 1).setValue(true);
    } else {
      const byId = String(f.r[CD.BAPTUID] || ''), mine = byId ? byId === ctx.uid : String(f.r[CD.BAPTBY]) === (ctx.name || nameOf(ctx.uid)); // 用 userId 比對，同名的人不會互通
      if (!mine && !canEditCard(ctx, f.r)) throw new Error('只有記錄的人、記名者或管理者可以取消');
      sh.getRange(f.row, CD.BAPT + 1, 1, 4).setValues([['', '', '', '']]);
      sh.getRange(f.row, CD.FU + 1).setValue(true);
      if (f.r[CD.PREJIA] !== '' && f.r[CD.PREJIA] != null) sh.getRange(f.row, CD.JIA + 1).setValue(isTrue(f.r[CD.PREJIA]));
    }
    sh.getRange(f.row, CD.UPDATED + 1).setValue(new Date());
    const c = rowToCard(sh.getRange(f.row, 1, 1, HEADERS['名單卡'].length).getValues()[0]);
    c.canEdit = canEditCard(ctx, f.r);
    if (!ctx.perms.contacts && c.ownerId !== ctx.uid) { c.phone = c.lineId = c.address = c.note = ''; c.photos = []; c.hidden = true; }
    return c;
  });
}
function deleteCard(ctx, id) {
  markSheetDirty(ctx.tid);
  withLock(() => {
    const f = findRow(SH.CARDS, CD.ID, id);
    if (!f || String(f.r[CD.TID]) !== ctx.tid) throw new Error('找不到這張記名卡片，可能已經被刪除');
    if (!canEditCard(ctx, f.r)) throw new Error('只能刪除自己記的名單');
    const photos = cardPhotos(f.r);
    sheet(SH.CARDS).deleteRow(f.row);
    trashUnusedPhotos(photos);
  });
}

/* ---------- 一次拿到開展隊的全部資料（彙整、代禱牆都在前端算） ---------- */
function teamPayload(user, ctx) {
  const names = {};
  rows(SH.PEOPLE).forEach(r => { names[String(r[0])] = String(r[1]); });
  const members = memberRows(ctx.tid).map(r => {
    const p = parsePerms(r[MB.PERMS]);
    return { userId: String(r[MB.UID]), name: names[String(r[MB.UID])] || String(r[MB.NAME]), title: String(r[MB.TITLE] || ''), perms: p, joined: timeStr(r[MB.JOINED]) };
  });
  const counts = rows(SH.COUNTS).filter(r => String(r[CT.TID]) === ctx.tid);
  const sessions = rows(SH.SESSIONS).filter(r => String(r[SS.TID]) === ctx.tid).map(r => {
    const sid = String(r[SS.ID]);
    return { id: sid, title: String(r[SS.TITLE] || ''), date: ymdOf(r[SS.DATE]), start: hhmm(r[SS.START]), end: hhmm(r[SS.END]), place: String(r[SS.PLACE] || ''),
      items: cleanItems(parseJson(r[SS.ITEMS], ITEMS)), creatorId: String(r[SS.CUID]), creator: names[String(r[SS.CUID])] || String(r[SS.CNAME]),
      created: timeStr(r[SS.CREATED]), note: String(r[SS.NOTE] || ''), color: sesColor(r[SS.COLOR]),
      parts: counts.filter(c => String(c[CT.SID]) === sid).map(c => ({ userId: String(c[CT.UID]), name: names[String(c[CT.UID])] || '', counts: parseJson(c[CT.COUNTS], {}) || {}, version: Number(c[CT.VERSION]) || 0, updated: timeStr(c[CT.UPDATED]) })) };
  });
  // 沒有「看聯絡資料」權限的人：別人卡片上的手機、LINE ID、地址、照片、備註不送到手機上
  const cards = rows(SH.CARDS).filter(r => String(r[CD.TID]) === ctx.tid).map(r => {
    const c = rowToCard(r);
    c.owner = names[c.ownerId] || c.owner;
    c.canEdit = canEditCard(ctx, r);
    if (!ctx.perms.contacts && c.ownerId !== ctx.uid) { c.phone = c.lineId = c.address = c.note = ''; c.photos = []; c.hidden = true; }
    return c;
  });
  const team = ctx.team;
  if (!ctx.perms.manage) team.code = ctx.team.open ? team.code : '';
  return { team, me: { userId: ctx.uid, name: ctx.name, perms: ctx.perms, member: ctx.member, isAdmin: isAdmin(ctx.uid), friendLink: friendLinkOf(ctx.uid) }, members, sessions, cards, enjoy: enjoyState(ctx.tid) };
}

/** 後台：建立者看自己建立的，平台管理員看全部 */
function needTeamAdmin(user, id) {
  const t = rowToTeam(findTeam(id).r);
  if (t.ownerId !== user.userId && !isAdmin(user.userId)) throw new Error('只有建立「' + t.title + '」的人或平台管理員可以管理');
  return t;
}
function setTeamOpen(id, open) { withLock(() => { const f = findTeam(id); sheet(SH.TEAMS).getRange(f.row, TM.OPEN + 1).setValue(open); }); }
function adminTeams(user) {
  const admin = isAdmin(user.userId), names = {};
  rows(SH.PEOPLE).forEach(r => { names[String(r[0])] = String(r[1]); });
  const mem = rows(SH.MEMBERS), ses = rows(SH.SESSIONS), cards = rows(SH.CARDS), cnt = rows(SH.COUNTS);
  const teams = rows(SH.TEAMS).map(rowToTeam).filter(t => admin || t.ownerId === user.userId).map(t => {
    const ss = ses.filter(r => String(r[SS.TID]) === t.id).map(r => ymdOf(r[SS.DATE])).sort();
    return { id: t.id, title: t.title, desc: t.desc, start: t.start, end: t.end, theme: t.theme, open: t.open, code: t.code, image: t.image, ig: t.ig,
      owner: names[t.ownerId] || t.owner, mine: t.ownerId === user.userId, created: t.created,
      member: mem.some(r => String(r[MB.TID]) === t.id && String(r[MB.UID]) === user.userId),
      memberCount: mem.filter(r => String(r[MB.TID]) === t.id).length, sessionCount: ss.length, lastDate: ss[ss.length - 1] || '',
      cardCount: cards.filter(r => String(r[CD.TID]) === t.id).length, partCount: cnt.filter(r => String(r[CT.TID]) === t.id).length };
  }).reverse();
  return { isAdmin: admin, teams };
}

function listTeams(user) {
  const admin = isAdmin(user.userId), mem = rows(SH.MEMBERS), ses = rows(SH.SESSIONS), cards = rows(SH.CARDS);
  return rows(SH.TEAMS).map(rowToTeam).map(t => {
    const m = mem.filter(r => String(r[MB.TID]) === t.id), mine = m.filter(r => String(r[MB.UID]) === user.userId)[0];
    if (!mine) return null; // 首頁只列自己加入的；平台管理員在「後台」看全部
    const ss = ses.filter(r => String(r[SS.TID]) === t.id).map(r => ymdOf(r[SS.DATE])).sort();
    return { id: t.id, title: t.title, desc: t.desc, start: t.start, end: t.end, theme: t.theme, owner: t.owner, image: t.image, ig: t.ig,
      member: !!mine, title2: mine ? String(mine[MB.TITLE] || '') : '', role: mine ? (String(mine[MB.PERMS]) === 'owner' ? 'owner' : (parsePerms(mine[MB.PERMS]).manage ? 'admin' : 'member')) : 'platform',
      memberCount: m.length, sessionCount: ss.length, lastDate: ss[ss.length - 1] || '', cardCount: cards.filter(r => String(r[CD.TID]) === t.id).length };
  }).filter(Boolean).reverse();
}

/* ---------- 照片 ---------- */
function photoFolder() { const it = DriveApp.getFoldersByName(CONFIG.PHOTO_FOLDER); return it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.PHOTO_FOLDER); }
/* 不再使用的照片：取消公開並移到垃圾桶（只處理平台照片資料夾裏、沒有被任何卡片或開展隊圖片使用的檔案） */
function photoId(url) { const m = /^https:\/\/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)$/.exec(String(url || '')); return m ? m[1] : ''; }
function unusedPhotoIds(candidates, references) {
  const used = new Set(references.map(photoId).filter(Boolean));
  return Array.from(new Set(candidates.map(photoId).filter(id => id && !used.has(id))));
}
function photoCandidates(test) { return rawSheet(SH.CARDS).getDataRange().getValues().slice(1).filter(test).flatMap(cardPhotos); }
function photoReferences() {
  return rawSheet(SH.CARDS).getDataRange().getValues().slice(1).flatMap(cardPhotos)
    .concat(rawSheet(SH.TEAMS).getDataRange().getValues().slice(1).map(r => String(r[TM.IMAGE] || '')));
}
function trashUnusedPhotos(candidates) {
  if (!(candidates || []).some(photoId)) return;
  SpreadsheetApp.flush();
  const ids = unusedPhotoIds(candidates, photoReferences());
  if (!ids.length) return;
  const folderId = photoFolder().getId();
  ids.forEach(id => {
    try {
      const file = DriveApp.getFileById(id), parents = file.getParents(); let ours = false;
      while (parents.hasNext()) if (parents.next().getId() === folderId) ours = true;
      if (!ours) return;
      try { file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (e) { Logger.log('取消照片公開失敗：' + id + ' ' + e.message); }
      file.setTrashed(true);
    } catch (e) { Logger.log('照片清理失敗：' + id + ' ' + e.message); }
  });
}
/** 每天由時間觸發器執行（setup 會建立）：上傳超過一天、卻沒有存進任何卡片或開展隊的照片 */
function cleanupUnusedPhotos() {
  withLock(() => {
    const files = photoFolder().getFiles(), candidates = [], cutoff = Date.now() - 24 * 3600000;
    while (files.hasNext()) {
      const f = files.next();
      if (/^card-\d{8}-\d{6}\.jpg$/.test(f.getName()) && String(f.getDescription() || '').indexOf('上傳者：') === 0 && f.getDateCreated().getTime() < cutoff) candidates.push('https://lh3.googleusercontent.com/d/' + f.getId());
    }
    trashUnusedPhotos(candidates);
  });
}
function uploadImage(user, data, mime) {
  mime = /^image\/(jpeg|png)$/.test(mime) ? mime : 'image/jpeg';
  const b64 = String(data || '').replace(/^data:[^,]+,/, '');
  if (!b64) throw new Error('沒有收到照片');
  if (b64.length > 7000000) throw new Error('照片太大，請換一張小一點的');
  const file = photoFolder().createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, 'card-' + fmt(new Date(), 'yyyyMMdd-HHmmss') + '.jpg'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  file.setDescription('上傳者：' + user.displayName + ' (' + user.userId + ')');
  return 'https://lh3.googleusercontent.com/d/' + file.getId();
}

/* ---------- 我的資料 ---------- */
function myData(user) {
  const f = findPerson(user.userId);
  const teams = rows(SH.MEMBERS).filter(r => String(r[MB.UID]) === user.userId).length;
  const cards = rows(SH.CARDS).filter(r => String(r[CD.UID]) === user.userId).length;
  return { found: !!f, name: f ? String(f.r[1]) : '', lineName: user.displayName, teams, cards, friendLink: f ? str(f.r[4], 300) : '' };
}
function deleteMyData(user) {
  return withLock(() => {
    const owned = rows(SH.TEAMS).map(rowToTeam).filter(t => t.ownerId === user.userId);
    if (owned.length) throw new Error('你建立的開展隊（' + owned.map(t => t.title).join('、') + '）還在，請先刪除這些開展隊');
    const mine = r => String(r[CD.UID]) === user.userId;
    rows(SH.CARDS).filter(mine).forEach(r => markSheetDirty(String(r[CD.TID]))); // 名單試算表也要移除這些卡片
    const photos = photoCandidates(mine);
    const cards = deleteRowsWhere(SH.CARDS, mine);
    deleteRowsWhere(SH.COUNTS, r => String(r[CT.UID]) === user.userId);
    deleteRowsWhere(SH.MEMBERS, r => String(r[MB.UID]) === user.userId);
    deleteRowsWhere(SH.PEOPLE, r => String(r[0]) === user.userId);
    deleteSessionsOf(user.userId);
    // 自己上傳、已不再被任何卡片或開展隊使用的照片也一起移除
    if (user.userId) {
      const files = photoFolder().getFiles(), tail = ' (' + user.userId + ')';
      while (files.hasNext()) {
        const f = files.next(), desc = String(f.getDescription() || '');
        if (desc.indexOf('上傳者：') === 0 && desc.endsWith(tail)) photos.push('https://lh3.googleusercontent.com/d/' + f.getId());
      }
    }
    trashUnusedPhotos(photos);
    return { cards };
  });
}

/** 第一次設定用：管理員還沒有人時，把最早從 LINE 登入平台的人設為平台管理員。只有試算表擁有者能在 Apps Script 執行 */
function addFirstAdmin() {
  const adm = sheet(SH.ADMINS);
  if (adm.getLastRow() > 1) { Logger.log('已經有管理員了'); return; }
  const s = rows(SESSION_SHEET)[0];
  if (!s) throw new Error('還沒有人登入過平台，請先從 LINE 打開平台一次');
  const uid = String(s[1]);
  adm.appendRow([uid, nameOf(uid) || String(s[2])]);
  bumpVersions(['管理員']);
  Logger.log('已設為管理員：' + uid);
}

/* ---------- 出訪享受材料：全隊同步（一人選了，其他隊員自動跳出；用過的全隊一起變灰） ----------
   記在指令碼屬性 enjoy.<隊代碼>：{ cur: { id, by, uid, at }, used: { v: [...], h: [...] } }，不動試算表、不影響快取 */
function enjoyState(tid) {
  try { const o = JSON.parse(PropertiesService.getScriptProperties().getProperty('enjoy.' + tid) || '{}'); return { cur: o.cur || null, used: { v: (o.used && o.used.v) || [], h: (o.used && o.used.h) || [] } }; }
  catch (e) { return { cur: null, used: { v: [], h: [] } }; }
}
function enjoySaveState(tid, st) { PropertiesService.getScriptProperties().setProperty('enjoy.' + tid, JSON.stringify(st)); return st; }
function enjoyPick(ctx, id) {
  id = String(id || '');
  if (!/^[vh][0-9a-z]{1,6}$/.test(id)) throw new Error('材料代碼不正確');
  return withLock(() => {
    const st = enjoyState(ctx.tid), k = id[0];
    st.cur = { id, by: ctx.name, uid: ctx.uid, at: new Date().toISOString() };
    if (st.used[k].indexOf(id) < 0) st.used[k].push(id);
    st.used[k] = st.used[k].slice(-300);
    return enjoySaveState(ctx.tid, st);
  });
}
function enjoyReset(ctx, k) {
  if (k !== 'v' && k !== 'h') throw new Error('材料類別不正確');
  return withLock(() => { const st = enjoyState(ctx.tid); st.used[k] = []; return enjoySaveState(ctx.tid, st); });
}

/* ---------- 開展隊時間表：跟 Full-time 一樣的週時間表（一週七天、每格 30 分鐘、5:30～23:00），全隊共用一張 ----------
   每一格：週一日期（yyyy-MM-dd）、星期（0=週一…6=主日）、開始格／結束格（0＝5:30，36＝23:30）、標題、類別。
   編輯權限：指令碼屬性 ttmode.<隊代碼> = lead（只有隊長：建立者與有「管理」權限的人，預設）或 all（人人都可以）。
   版本：ttver.<隊代碼>，有人改就換新，前端每 20 秒比對，不一樣才重新讀。
   同步到 Full-time：每人每隊一組同步碼（時間表同步工作表），Full-time 拿同步碼來讀（ttFeed），單向、唯讀。 */
const TT_SHEET = '時間表', TT_SUB = '時間表同步';
const TT_HEAD = ['隊代碼', '區塊ID', '週一日期', '星期', '開始格', '結束格', '標題', '類別', '更新者', '更新時間', '開展時段'];
const TT_SUB_HEAD = ['同步碼', '隊代碼', 'LINE userId', '建立時間'];
const TB = { TID: 0, ID: 1, WEEK: 2, DAY: 3, START: 4, END: 5, TITLE: 6, CAT: 7, BY: 8, AT: 9, SIDS: 10 };
const TT_CATS = ['spiritual', 'shepherding', 'cat-fellowship', 'meeting', 'life', 'gospel', 'rest']; // P H C M S G R（和 Full-time 的全時間時間表分類同一組 id）
const TT_SLOTS = 36, TT_HEAD_OK = {};
function ttSheet(name, head) {
  let sh = ssObj().getSheetByName(name);
  if (!sh) { sh = ssObj().insertSheet(name); sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); sh.getRange('C:C').setNumberFormat('@'); sh.getRange('G:G').setNumberFormat('@'); sh.getRange('K:K').setNumberFormat('@'); }
  else if (head.length > 10 && !TT_HEAD_OK[name]) { // 舊的時間表工作表補上新欄位標題
    if (!sh.getRange(1, head.length).getValue()) { sh.getRange(1, head.length).setValue(head[head.length - 1]).setFontWeight('bold'); sh.getRange('K:K').setNumberFormat('@'); }
    TT_HEAD_OK[name] = true;
  }
  return sh;
}
function ttProp(k, v) { const p = PropertiesService.getScriptProperties(); if (v === undefined) return p.getProperty(k) || ''; p.setProperty(k, v); return v; }
function ttVer(tid) { return ttProp('ttver.' + tid); }
function ttBump(tid) { const old = Number(ttVer(tid)) || 0; return ttProp('ttver.' + tid, String(Math.max(Date.now(), old + 1))); } // 一定換新，同一毫秒改兩次也不會一樣
function ttMode(tid) { return ttProp('ttmode.' + tid) === 'all' ? 'all' : 'lead'; }
function ttCanEdit(ctx) { return ttMode(ctx.tid) === 'all' || !!ctx.perms.manage || ctx.team.ownerId === ctx.uid; }
function ttWeekOf(v) {
  const s = v instanceof Date ? fmt(v, 'yyyy-MM-dd') : str(v, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error('週的日期不正確');
  const d = new Date(s + 'T12:00:00Z');
  if (isNaN(d) || d.getUTCDay() !== 1) throw new Error('週要從週一開始');
  return s;
}
function ttRowToBlock(r) {
  return { id: String(r[TB.ID]), week: r[TB.WEEK] instanceof Date ? fmt(r[TB.WEEK], 'yyyy-MM-dd') : String(r[TB.WEEK]), day: Number(r[TB.DAY]) || 0,
    start: Number(r[TB.START]) || 0, end: Number(r[TB.END]) || 0, title: String(r[TB.TITLE] || ''), cat: TT_CATS.indexOf(String(r[TB.CAT])) >= 0 ? String(r[TB.CAT]) : 'gospel',
    by: String(r[TB.BY] || ''), at: r[TB.AT] instanceof Date ? fmt(r[TB.AT], 'yyyy/M/d HH:mm') : String(r[TB.AT] || ''), sids: ttSids(r) };
}
function ttRows(tid) { const sh = ttSheet(TT_SHEET, TT_HEAD), v = sh.getDataRange().getValues(); const out = []; for (let i = 1; i < v.length; i++) if (String(v[i][TB.TID]) === tid) out.push({ row: i + 1, r: v[i] }); return out; }
function ttBlocks(tid) { return ttRows(tid).map(x => ttRowToBlock(x.r)).sort((a, b) => (a.week + a.day + String(100 + a.start)).localeCompare(b.week + b.day + String(100 + b.start))); }
function ttPayload(ctx) { return { tt: { mode: ttMode(ctx.tid), canEdit: ttCanEdit(ctx), ver: ttVer(ctx.tid), blocks: ttBlocks(ctx.tid) } }; }
function ttClean(b) {
  b = b || {};
  const week = ttWeekOf(b.week), day = Math.floor(Number(b.day)), start = Math.floor(Number(b.start)), end = Math.floor(Number(b.end));
  if (!(day >= 0 && day <= 6)) throw new Error('星期不正確');
  if (!(start >= 0 && end <= TT_SLOTS && end > start)) throw new Error('結束時間要晚於開始時間');
  const title = str(b.title, 40);
  if (!title) throw new Error('請填寫內容');
  const cat = TT_CATS.indexOf(String(b.cat)) >= 0 ? String(b.cat) : 'gospel';
  return { id: str(b.id, 40), week, day, start, end, title, cat, ses: b.ses === true };
}
function ttSave(ctx, input) {
  if (!ttCanEdit(ctx)) throw new Error('這個開展隊的時間表只有隊長可以編輯');
  const b = ttClean(input);
  return withLock(() => {
    const sh = ttSheet(TT_SHEET, TT_HEAD), list = ttRows(ctx.tid);
    const clash = list.find(x => String(x.r[TB.ID]) !== b.id && ttRowToBlock(x.r).week === b.week && Number(x.r[TB.DAY]) === b.day && Number(x.r[TB.START]) < b.end && Number(x.r[TB.END]) > b.start);
    if (clash) throw new Error(`和「${String(clash.r[TB.TITLE])}」的時間重疊了`);
    const f = b.id ? list.find(x => String(x.r[TB.ID]) === b.id) : null;
    if (b.id && !f) throw new Error('這一格已經被刪除了');
    let sids = f ? ttSids(f.r) : [], note = '';
    if (sids.length === 1) ttSessionFromBlock(ctx, sids[0], b); // 已經連著開展時段：時段的日期、時間、名稱跟著改
    else if (!sids.length && b.ses) { // 新排的開展時段：自動建立在開展紀錄
      if (ctx.perms.session || ctx.perms.manage) sids = [ttNewSession(ctx, b)];
      else note = '你沒有建立開展時段的權限，只排進了時間表';
    }
    const row = [ctx.tid, b.id || newId('B'), b.week, b.day, b.start, b.end, b.title, b.cat, ctx.name || '', new Date(), sids.join(',')];
    if (f) sh.getRange(f.row, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
    ttBump(ctx.tid);
    return Object.assign(ttPayload(ctx), { note, sesChanged: !!sids.length });
  });
}
function ttDelete(ctx, id) {
  if (!ttCanEdit(ctx)) throw new Error('這個開展隊的時間表只有隊長可以編輯');
  return withLock(() => {
    const f = ttRows(ctx.tid).find(x => String(x.r[TB.ID]) === String(id));
    let kept = 0, removed = 0;
    if (f) {
      ttSheet(TT_SHEET, TT_HEAD).deleteRow(f.row);
      ttSids(f.r).forEach(sid => { if (ttDropSession(ctx, sid)) removed++; else kept++; }); // 連著的開展時段：還沒有紀錄的一起刪，有紀錄的保留
      ttBump(ctx.tid);
    }
    return Object.assign(ttPayload(ctx), { kept, removed, sesChanged: kept + removed > 0 });
  });
}
/** 把某一週整週複製到另一週（目標週原本有的會先清掉） */
function ttCopyWeek(ctx, from, to) {
  if (!ttCanEdit(ctx)) throw new Error('這個開展隊的時間表只有隊長可以編輯');
  from = ttWeekOf(from); to = ttWeekOf(to);
  if (from === to) throw new Error('來源和目標是同一週');
  return withLock(() => {
    const sh = ttSheet(TT_SHEET, TT_HEAD), list = ttRows(ctx.tid);
    const src = list.map(x => ttRowToBlock(x.r)).filter(b => b.week === from);
    if (!src.length) throw new Error('那一週還沒有排任何時段');
    const old = list.filter(x => ttRowToBlock(x.r).week === to);
    old.map(x => x.row).sort((a, b) => b - a).forEach(r => sh.deleteRow(r));
    old.forEach(x => ttSids(x.r).forEach(sid => ttDropSession(ctx, sid)));
    const now = new Date(), canSes = ctx.perms.session || ctx.perms.manage;
    const out = src.map(b => [ctx.tid, newId('B'), to, b.day, b.start, b.end, b.title, b.cat, ctx.name || '', now,
      b.sids.length && canSes ? ttNewSession(ctx, { week: to, day: b.day, start: b.start, end: b.end, title: b.title }) : '']); // 原本是開展時段的，下週也建立開展時段
    sh.getRange(sh.getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
    ttBump(ctx.tid);
    return Object.assign(ttPayload(ctx), { sesChanged: out.some(r => r[10]) });
  });
}
function ttClearWeek(ctx, week) {
  if (!ttCanEdit(ctx)) throw new Error('這個開展隊的時間表只有隊長可以編輯');
  week = ttWeekOf(week);
  return withLock(() => {
    const sh = ttSheet(TT_SHEET, TT_HEAD);
    const old = ttRows(ctx.tid).filter(x => ttRowToBlock(x.r).week === week);
    old.map(x => x.row).sort((a, b) => b - a).forEach(r => sh.deleteRow(r));
    let kept = 0, removed = 0;
    old.forEach(x => ttSids(x.r).forEach(sid => { if (ttDropSession(ctx, sid)) removed++; else kept++; }));
    ttBump(ctx.tid);
    return Object.assign(ttPayload(ctx), { kept, removed, sesChanged: kept + removed > 0 });
  });
}
function ttSetMode(ctx, mode) {
  if (!ctx.perms.manage && ctx.team.ownerId !== ctx.uid) throw new Error('只有隊長可以改時間表的編輯權限');
  ttProp('ttmode.' + ctx.tid, mode === 'all' ? 'all' : 'lead');
  ttBump(ctx.tid);
  return ttPayload(ctx);
}
/** 我的同步碼（每人每隊一組，重複按拿到同一組） */
function ttLink(ctx) {
  return withLock(() => {
    const sh = ttSheet(TT_SUB, TT_SUB_HEAD), v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (String(v[i][1]) === ctx.tid && String(v[i][2]) === ctx.uid) return String(v[i][0]);
    const token = 'T' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    sh.appendRow([token, ctx.tid, ctx.uid, new Date()]);
    return token;
  });
}
/** Full-time 拿同步碼來讀時間表：同步碼要存在、開展隊還在、本人還是隊員 */
function ttFeed(token) {
  token = str(token, 80);
  if (!/^T[0-9a-f]{40}$/.test(token)) throw new Error('TT_INVALID');
  const v = ttSheet(TT_SUB, TT_SUB_HEAD).getDataRange().getValues();
  let sub = null;
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === token) { sub = v[i]; break; }
  if (!sub) throw new Error('TT_INVALID');
  const tid = String(sub[1]), uid = String(sub[2]);
  const f = findRow(SH.TEAMS, TM.ID, tid);
  if (!f) throw new Error('TT_GONE');
  if (!memberRows(tid).some(r => String(r[MB.UID]) === uid)) throw new Error('TT_NOT_MEMBER');
  const team = rowToTeam(f.r);
  return { team: { id: tid, title: team.title }, ver: ttVer(tid), blocks: ttBlocks(tid).map(b => ({ id: b.id, week: b.week, day: b.day, start: b.start, end: b.end, title: b.title, cat: b.cat })) };
}

/* ---------- 開展時段 ⇄ 開展隊時間表：建立開展時段就排進時間表；在時間表排「開展時段」就建立開展時段 ---------- */
function ttSids(r) { return String(r[TB.SIDS] || '').split(',').map(x => x.trim()).filter(Boolean); }
/** 'HH:mm' → 格（0＝5:30）；開始取整格往前、結束往後補滿 */
function ttSlotOf(t, up) { const m = /^(\d{2}):(\d{2})$/.exec(String(t || '')); if (!m) return -1; const v = (Number(m[1]) * 60 + Number(m[2]) - 330) / 30; return up ? Math.ceil(v) : Math.floor(v); }
function ttTimeOf(slot) { const m = 330 + slot * 30; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
function ttYmd(d) { return d instanceof Date ? fmt(d, 'yyyy-MM-dd') : String(d || '').slice(0, 10); }
/** 時段的日期、時間 → 時間表的週、星期、格（沒有開始時間、或整段在 5:30 前 23:30 後就不排） */
function ttRangeOf(date, start, end) {
  const ymd = ttYmd(date); if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  let a = ttSlotOf(start, false); if (a === -1 && !/^\d{2}:\d{2}$/.test(String(start || ''))) return null;
  let b = /^\d{2}:\d{2}$/.test(String(end || '')) ? ttSlotOf(end, true) : a + 2;
  if (b <= a) b = a + 1;
  a = Math.max(0, a); b = Math.min(TT_SLOTS, b);
  if (b <= a) return null;
  const d = new Date(ymd + 'T12:00:00Z'), day = (d.getUTCDay() + 6) % 7, mon = new Date(d.getTime() - day * 86400000);
  return { week: mon.toISOString().slice(0, 10), day, start: a, end: b };
}
function ttSesTitle(s) { return str(s.title || s.place || '開展', 40); }
/** 新的開展時段放進時間表：同一個時間已經有開展時段那一格就併進去；跟別的格重疊就不排（時段照樣建立） */
function ttLinkSessions(ctx, list) {
  const sh = ttSheet(TT_SHEET, TT_HEAD), rowsTT = ttRows(ctx.tid), now = new Date();
  let n = 0;
  list.forEach(s => {
    const g = ttRangeOf(s.date, s.start, s.end); if (!g) return;
    const same = rowsTT.find(x => { const b = ttRowToBlock(x.r); return b.week === g.week && b.day === g.day && b.start === g.start && b.end === g.end && b.sids.length; });
    if (same) { const ids = ttSids(same.r).concat([s.id]); same.r[TB.SIDS] = ids.join(','); sh.getRange(same.row, TB.SIDS + 1).setValue(same.r[TB.SIDS]); n++; return; }
    if (rowsTT.some(x => { const b = ttRowToBlock(x.r); return b.week === g.week && b.day === g.day && b.start < g.end && b.end > g.start; })) return;
    const row = [ctx.tid, newId('B'), g.week, g.day, g.start, g.end, ttSesTitle(s), 'gospel', ctx.name || '', now, s.id];
    sh.appendRow(row);
    rowsTT.push({ row: sh.getLastRow(), r: row });
    n++;
  });
  if (n) ttBump(ctx.tid);
}
/** 開展時段改了日期、時間、名稱：時間表那一格跟著改（那一格只連這個時段時；改到會撞到別的格就不動） */
function ttSyncSession(ctx, s) {
  const sh = ttSheet(TT_SHEET, TT_HEAD), list = ttRows(ctx.tid);
  const f = list.find(x => ttSids(x.r).indexOf(s.id) >= 0);
  if (!f) { ttLinkSessions(ctx, [s]); return; }
  const sids = ttSids(f.r);
  if (sids.length > 1) { // 那一格還連著別的時段：把這個時段拆出來另外排
    sh.getRange(f.row, TB.SIDS + 1).setValue(sids.filter(x => x !== s.id).join(','));
    ttLinkSessions(ctx, [s]);
    return;
  }
  const g = ttRangeOf(s.date, s.start, s.end);
  if (!g) return;
  const clash = list.some(x => x.row !== f.row && (() => { const b = ttRowToBlock(x.r); return b.week === g.week && b.day === g.day && b.start < g.end && b.end > g.start; })());
  if (clash) return;
  sh.getRange(f.row, TB.WEEK + 1, 1, 5).setValues([[g.week, g.day, g.start, g.end, ttSesTitle(s)]]);
  ttBump(ctx.tid);
}
/** 開展時段刪掉了：時間表上那一格拿掉這個時段；那一格只為它排的就整格刪 */
function ttUnlinkSession(tid, sid, dropEmpty) {
  const sh = ssObj().getSheetByName(TT_SHEET); if (!sh) return;
  const v = sh.getDataRange().getValues();
  for (let i = v.length - 1; i >= 1; i--) {
    if (String(v[i][TB.TID]) !== tid) continue;
    const ids = ttSids(v[i]); if (ids.indexOf(sid) < 0) continue;
    const rest = ids.filter(x => x !== sid);
    if (!rest.length && dropEmpty) sh.deleteRow(i + 1); else sh.getRange(i + 1, TB.SIDS + 1).setValue(rest.join(','));
  }
  ttBump(tid);
}
/** 從時間表建立開展時段（建立者自動加入；計數項目全部勾） */
function ttNewSession(ctx, b) {
  const id = newId('S'), now = new Date(), date = ttAddDaysYmd(b.week, b.day);
  sheet(SH.SESSIONS).appendRow([id, ctx.tid, str(b.title, 40), date, ttTimeOf(b.start), ttTimeOf(b.end), '', JSON.stringify(ITEMS), ctx.uid, ctx.name, now, '', sesColor('')]);
  sheet(SH.COUNTS).appendRow([id, ctx.tid, ctx.uid, '{}', now, now]);
  delete MEMO[SH.SESSIONS]; delete MEMO[SH.COUNTS]; // 同一次請求後面還要讀，丟掉舊的暫存
  return id;
}
function ttAddDaysYmd(ymd, n) { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
/** 時間表那一格改了：連著的開展時段日期、時間、名稱跟著改 */
function ttSessionFromBlock(ctx, sid, b) {
  const f = findRow(SH.SESSIONS, SS.ID, sid); if (!f || String(f.r[SS.TID]) !== ctx.tid) return;
  sheet(SH.SESSIONS).getRange(f.row, SS.TITLE + 1, 1, 4).setValues([[str(b.title, 40), ttAddDaysYmd(b.week, b.day), ttTimeOf(b.start), ttTimeOf(b.end)]]);
}
/** 時間表刪掉連著開展時段的那一格：時段還沒有任何紀錄（沒有名單卡片、沒有計數、只有建立者）就一起刪；有紀錄的保留在開展紀錄 */
function ttDropSession(ctx, sid) {
  const f = findRow(SH.SESSIONS, SS.ID, sid); if (!f || String(f.r[SS.TID]) !== ctx.tid) return true;
  const parts = rows(SH.COUNTS).filter(r => String(r[CT.SID]) === sid);
  const used = rows(SH.CARDS).some(r => String(r[CD.SID]) === sid) || parts.length > 1 ||
    parts.some(r => { try { const c = JSON.parse(r[CT.COUNTS] || '{}'); return Object.keys(c).some(k => Number(c[k]) > 0); } catch (e) { return false; } });
  if (used) return false;
  sheet(SH.SESSIONS).deleteRow(f.row);
  deleteRowsWhere(SH.COUNTS, r => String(r[CT.SID]) === sid);
  delete MEMO[SH.SESSIONS]; delete MEMO[SH.COUNTS]; // 列號變了，丟掉舊的暫存
  return true;
}

