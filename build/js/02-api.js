/* ================= 預覽模式的假資料 ================= */
const demo = (() => {
  const people = { U1: '孫學暐', U2: '簡晨光', U3: '王小明', U4: '陳怡君', U5: '林志豪', U6: '黃以琳' };
  const members = [
    { userId: 'U2', title: '隊長', perms: 'owner', joined: '2026/11/1 20:10' },
    { userId: 'U1', title: '副隊長', perms: 'manage,session,contacts,editAll', joined: '2026/11/1 20:31' },
    { userId: 'U4', title: '記錄', perms: 'session,contacts', joined: '2026/11/2 08:02' },
    { userId: 'U3', title: '隊員', perms: 'session', joined: '2026/11/2 09:15' },
    { userId: 'U5', title: '隊員', perms: 'session', joined: '2026/11/3 12:40' },
    { userId: 'U6', title: '代禱', perms: 'session', joined: '2026/11/5 21:05' },
  ];
  const all = ITEMS.map(x => x.k);
  const sessions = [
    { id: 'S1', color: 'street', title: '一中街掃街', date: '2026-11-07', start: '14:00', end: '16:30', place: '一中街', items: all, creatorId: 'U2', note: '' },
    { id: 'S2', color: 'campus', title: '大學校園', date: '2026-11-10', start: '18:30', end: '20:30', place: '中興大學', items: ['contact', 'tract', 'preach', 'call', 'valid'], creatorId: 'U1', note: '' },
    { id: 'S3', color: 'door', title: '社區叩門', date: '2026-11-14', start: '09:30', end: '11:30', place: '北屯區崇德路社區', items: ['contact', 'visit', 'tract', 'preach', 'call', 'valid'], creatorId: 'U4', note: '兩人一組，帶福音單張與小冊' },
    { id: 'S4', color: 'park', title: '公園福音', date: '2026-11-17', start: '19:00', end: '20:30', place: '文心森林公園', items: ['contact', 'tract', 'preach', 'call', 'valid'], creatorId: 'U2', note: '' },
    { id: 'S5', color: 'street', title: '一中街掃街', date: '2026-11-20', start: '14:00', end: '17:00', place: '一中街', items: all, creatorId: 'U2', note: '' },
    { id: 'S6', color: 'door', title: '週六社區叩門', date: '2026-11-21', start: '09:30', end: '11:30', place: '西屯區福科路社區', items: ['contact', 'visit', 'tract', 'preach', 'call', 'valid'], creatorId: 'U1', note: '' },
  ];
  let seed = 7; const rnd = n => { seed = (seed * 9301 + 49297) % 233280; return Math.floor(seed / 233280 * n); };
  const counts = [];
  const join = { S1: ['U2', 'U1', 'U3', 'U4'], S2: ['U1', 'U5', 'U6'], S3: ['U4', 'U2', 'U3', 'U5'], S4: ['U2', 'U1', 'U6'], S5: ['U2', 'U1', 'U3'], S6: ['U1'] };
  sessions.forEach(s => (join[s.id] || []).forEach(u => {
    const c = {};
    if (s.id !== 'S6') s.items.forEach(k => { const base = { contact: 14, visit: 6, tract: 30, preach: 8, call: 4, valid: 1 }[k]; const n = base + rnd(base + 2); if (k !== 'valid') c[k] = n; });
    if (s.id === 'S5' && u === 'U2') Object.assign(c, { contact: 9, visit: 3, tract: 22, preach: 5, call: 2 });
    counts.push({ sid: s.id, userId: u, counts: c, updated: '' });
  }));
  const C = (id, sid, uid, o) => Object.assign({ id, sessionId: sid, ownerId: uid, name: '', gender: '', age: '', phone: '', lineId: '', address: '', open: '', photos: [], fu: false, jia: false, pai: false, qu: false, urgent: false, note: '', created: '', updated: '' }, o);
  const cards = [
    C('C1', 'S1', 'U2', { name: '王大明', gender: '男', age: '青職', phone: '0912-345-678', lineId: 'daming88', open: 'A', fu: true, jia: true, urgent: true, note: '剛到台中工作，願意下週來家聚會', created: '2026/11/7 15:02' }),
    C('C2', 'S1', 'U3', { name: '李欣怡', gender: '女', age: '大學', phone: '0933-222-111', open: 'B', jia: true, created: '2026/11/7 15:30' }),
    C('C3', 'S1', 'U4', { name: '張阿姨', gender: '女', age: '年長', address: '台中市北區育才街 12 號', open: 'A', fu: true, created: '2026/11/7 16:01' }),
    C('C4', 'S1', 'U1', { name: '陳冠宇', gender: '男', age: '中學', open: 'B', pai: true, created: '2026/11/7 16:10' }),
    C('C5', 'S2', 'U5', { name: '吳哲安', gender: '男', age: '大學', lineId: 'zhean.wu', open: 'A', pai: true, qu: true, urgent: true, created: '2026/11/10 19:20' }),
    C('C6', 'S2', 'U6', { name: '劉品妤', gender: '女', age: '大學', phone: '0988-555-123', open: 'A', fu: true, pai: true, created: '2026/11/10 19:45' }),
    C('C7', 'S2', 'U1', { name: '蔡承翰', gender: '男', age: '大學', open: 'C', created: '2026/11/10 20:02' }),
    C('C8', 'S3', 'U4', { name: '林媽媽', gender: '女', age: '中壯', address: '北屯區崇德路二段 88 巷 3 號', open: 'A', jia: true, qu: true, created: '2026/11/14 10:05' }),
    C('C9', 'S3', 'U2', { name: '黃先生', gender: '男', age: '中壯', phone: '0921-000-888', open: 'B', jia: true, created: '2026/11/14 10:40' }),
    C('C10', 'S3', 'U3', { name: '小芸', gender: '女', age: '兒童', open: 'A', qu: true, note: '林媽媽的女兒', created: '2026/11/14 10:45' }),
    C('C11', 'S4', 'U6', { name: '鄭伯伯', gender: '男', age: '年長', open: 'A', fu: true, urgent: true, created: '2026/11/17 19:40' }),
    C('C12', 'S4', 'U2', { name: '許嘉玲', gender: '女', age: '青壯', lineId: 'jialing', open: 'B', jia: true, created: '2026/11/17 20:05' }),
    C('C13', 'S5', 'U2', { name: '周子豪', gender: '男', age: '中學', phone: '0955-321-654', open: 'A', pai: true, created: '2026/11/20 14:40' }),
    C('C14', 'S5', 'U1', { name: '楊雅婷', gender: '女', age: '大學', open: 'B', created: '2026/11/20 14:55' }),
  ];
  if (DEMO_MODE === 'first') { delete people.U2; }
  return {
    me: { userId: 'U2', displayName: '晨光', isAdmin: DEMO_MODE === 'admin' },
    people, members, sessions, counts, cards,
    team: { id: 'T1', title: '2026 秋季台中一中福音開展隊', desc: '每週出外開展，記錄接觸的人，一起為他們禱告。', start: '2026-11-01', end: '2026-12-20', theme: 'gospel', image: 'img/demo-team.svg', code: 'K7Q2M9XA', open: true, ownerId: 'U2', owner: '簡晨光', created: '2026/11/1' },
    teams: [{ id: 'T2', title: '寒假校園福音開展', desc: '', start: '2027-01-18', end: '2027-02-10', theme: 'sky', owner: '孫學暐', member: true, title2: '隊員', role: 'member', memberCount: 9, sessionCount: 0, lastDate: '', cardCount: 0 }],
  };
})();
/** 預覽：後台的開展隊列表（建立者只看到自己建立的；平台管理員看到全部） */
demo.extra = [
  { id: 'T2', title: '寒假校園福音開展', desc: '', start: '2027-01-18', end: '2027-02-10', theme: 'sky', open: true, owner: '孫學暐', mine: false, created: '2026/11/12', member: true, memberCount: 9, sessionCount: 0, lastDate: '', cardCount: 0, partCount: 0 },
  { id: 'T3', title: '北屯社區叩門開展', desc: '', start: '2026-10-01', end: '2026-10-31', theme: 'harvest', open: false, owner: '王小明', mine: false, created: '2026/9/28', member: false, memberCount: 7, sessionCount: 8, lastDate: '2026-10-31', cardCount: 23, partCount: 41 },
  { id: 'T4', title: '2026 夏季大專福音開展', desc: '', start: '2026-07-01', end: '2026-08-31', theme: 'youth', open: false, owner: '簡晨光', mine: true, created: '2026/6/20', member: true, memberCount: 12, sessionCount: 15, lastDate: '2026-08-29', cardCount: 46, partCount: 88 },
];
function demoAdmin() {
  const d = demo, t1 = d.team.deleted ? [] : [{ ...d.team, owner: '簡晨光', mine: true, member: true, memberCount: d.members.length, sessionCount: d.sessions.length, lastDate: '2026-11-21', cardCount: d.cards.length, partCount: d.counts.length }];
  const all = [...t1, ...d.extra];
  return { isAdmin: d.me.isAdmin, teams: d.me.isAdmin ? all : all.filter(t => t.mine) };
}
const DPERM = s => { if (s === 'owner') return { owner: true, manage: true, session: true, contacts: true, editAll: true }; const a = String(s).split(','); return { owner: false, ...Object.fromEntries(PERMS.map(p => [p.k, a.includes(p.k)])) }; };
const DPERMSTR = p => PERMS.filter(x => p && p[x.k]).map(x => x.k).join(',');

function demoTeam() {
  const me = demo.me.userId, d = demo;
  const myM = d.members.find(m => m.userId === me);
  const perms = myM ? DPERM(myM.perms) : DPERM('');
  const nm = u => d.people[u] || '';
  return {
    enjoy: JSON.parse(JSON.stringify(d.enjoy || (d.enjoy = { cur: null, used: { v: [], h: [] } }))),
    team: { ...d.team },
    me: { userId: me, name: nm(me), perms, member: !!myM, isAdmin: false, friendLink: d.friendLink || '' },
    members: d.members.map(m => ({ userId: m.userId, name: nm(m.userId), title: m.title, perms: DPERM(m.perms), joined: m.joined })),
    sessions: d.sessions.map(s => ({ ...s, creator: nm(s.creatorId), parts: d.counts.filter(c => c.sid === s.id).map(c => ({ userId: c.userId, name: nm(c.userId), counts: { ...c.counts }, updated: c.updated })) })),
    cards: d.cards.map(c => {
      const x = { ...c, photos: [...c.photos], owner: nm(c.ownerId), canEdit: c.ownerId === me || perms.editAll || perms.manage };
      if (!perms.contacts && c.ownerId !== me) { x.phone = x.lineId = x.address = x.note = ''; x.photos = []; x.hidden = true; }
      return x;
    }),
  };
}
async function demoApi(action, p) {
  await sleep(PARAMS.has('slow') ? 1500 : 200);
  const d = demo, me = d.me.userId;
  const S = id => { const s = d.sessions.find(x => x.id === id); if (!s) throw new Error('找不到這個開展時段'); return s; };
  switch (action) {
    case 'home': return { ok: true, me: { ...d.me, name: d.people[me] || '' }, teams: [{ ...d.team, member: true, title2: '隊長', role: 'owner', memberCount: d.members.length, sessionCount: d.sessions.length, lastDate: '2026-11-21', cardCount: d.cards.length }, ...d.teams] };
    case 'saveProfile': if (!String(p.name || '').trim()) throw new Error('請填寫姓名'); d.people[me] = p.name.trim(); return { ok: true, profile: { name: d.people[me] } };
    case 'team': return { ok: true, ...demoTeam() };
    case 'enjoyState': return { ok: true, enjoy: demoTeam().enjoy, ttVer: d.tt ? d.tt.ver : '' };
    case 'ttList': case 'ttSave': case 'ttDelete': case 'ttCopyWeek': case 'ttClearWeek': case 'ttSetMode': case 'ttLink': return demoTt(d, me, action, p);
    case 'enjoyPick': { const st = demoTeam().enjoy, k = p.id[0]; st.cur = { id: p.id, by: d.people[me] || '', uid: me, at: new Date().toISOString() }; if (!st.used[k].includes(p.id)) st.used[k].push(p.id); d.enjoy = st; return { ok: true, enjoy: JSON.parse(JSON.stringify(st)) }; }
    case 'enjoyReset': { const st = demoTeam().enjoy; st.used[p.k] = []; d.enjoy = st; return { ok: true, enjoy: JSON.parse(JSON.stringify(st)) }; }
    case 'invite': return { ok: true, team: d.team, memberCount: d.members.length, already: DEMO_MODE !== 'join', name: d.people[me] || '' };
    case 'joinTeam': if (p.name) d.people[me] = p.name; if (!d.members.some(m => m.userId === me)) d.members.push({ userId: me, title: '隊員', perms: 'session', joined: '' }); return { ok: true, teamId: 'T1' };
    case 'createTeam': d.team = { ...d.team, ...p.team, id: 'T1' }; return { ok: true, team: d.team };
    case 'updateTeam': Object.assign(d.team, p.team); return { ok: true, team: d.team };
    case 'resetInvite': d.team.code = Math.random().toString(36).slice(2, 10).toUpperCase(); return { ok: true, team: d.team };
    case 'deleteTeam': return { ok: true };
    case 'setMember': { const m = d.members.find(x => x.userId === p.userId); if (p.title != null) m.title = p.title; if (p.perms && m.perms !== 'owner') m.perms = DPERMSTR(p.perms); return { ok: true, ...demoTeam() }; }
    case 'removeMember': d.members = d.members.filter(x => x.userId !== p.userId); return { ok: true, ...demoTeam() };
    case 'leaveTeam': return { ok: true };
    case 'createSession': { const id = 'S' + Date.now(); d.sessions.push({ ...p.ses, id, creatorId: me }); d.counts.push({ sid: id, userId: me, counts: {} }); return { ok: true, sessionId: id }; }
    case 'addSessionParts': { const ses = d.sessions.find(x => x.id === p.sessionId); let added = 0; (p.people || []).forEach(([uid, name]) => { if (!d.counts.some(c => c.sid === p.sessionId && c.userId === uid)) { d.counts.push({ sid: p.sessionId, userId: uid, counts: {} }); added++; } if (!d.members.some(m => m.userId === uid)) d.members.push({ userId: uid, name, title: '隊員', perms: 'session' }); }); return { ok: true, added, ses }; }
    case 'createSessions': { const ids = p.slots.map((sl, i) => { const id = 'S' + Date.now() + i; d.sessions.push({ ...p.ses, ...sl, id, creatorId: me }); d.counts.push({ sid: id, userId: me, counts: {} }); return id; }); return { ok: true, ids }; }
    case 'updateSession': Object.assign(S(p.sessionId), p.ses); return { ok: true };
    case 'deleteSession': d.sessions = d.sessions.filter(x => x.id !== p.sessionId); d.cards = d.cards.filter(c => c.sessionId !== p.sessionId); return { ok: true };
    case 'joinSession': if (!d.counts.some(c => c.sid === p.sessionId && c.userId === me)) d.counts.push({ sid: p.sessionId, userId: me, counts: {} }); return { ok: true };
    case 'leaveSession': d.counts = d.counts.filter(c => !(c.sid === p.sessionId && c.userId === me)); return { ok: true };
    case 'saveCounts': {
      let c = d.counts.find(x => x.sid === p.sessionId && x.userId === me); if (!c) d.counts.push(c = { sid: p.sessionId, userId: me, version: 0 });
      if (p.operation && c.op === p.operation) return { ok: true, counts: c.counts, version: c.version || 0, duplicate: true };
      c.counts = { ...p.counts }; c.version = (c.version || 0) + 1; c.op = p.operation || ''; return { ok: true, counts: c.counts, version: c.version };
    }
    case 'saveCard': {
      const c = p.card;
      if (c.id) { const x = d.cards.find(y => y.id === c.id), upd = { ...c }; if (c.hidden) ['phone', 'lineId', 'address', 'photos', 'note', 'hidden'].forEach(k => delete upd[k]); Object.assign(x, upd, { updated: '剛剛' }); return { ok: true, card: { ...x, owner: d.people[x.ownerId], canEdit: true } }; }
      const x = { ...c, id: 'C' + Date.now(), ownerId: me, created: `${md(now())} ${pad(now().getHours())}:${pad(now().getMinutes())}` };
      d.cards.push(x); return { ok: true, card: { ...x, owner: d.people[me], canEdit: true } };
    }
    case 'markBaptized': { const x = d.cards.find(y => y.id === p.cardId); if (p.on === false) { x.baptized = ''; x.baptizedBy = ''; x.fu = true; if (x.preJia != null) x.jia = x.preJia; } else { if (!x.baptized) x.preJia = !!x.jia; const n = new Date(); x.baptized = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}T10:00`; x.baptizedBy = '示範者'; x.baptizedById = me; x.fu = false; x.jia = true; } return { ok: true, card: { ...x, owner: d.people[x.ownerId], canEdit: true } }; }
    case 'setCardFlags': { const x = d.cards.find(y => y.id === p.cardId); Object.assign(x, p.flags); return { ok: true, card: { ...x, owner: d.people[x.ownerId], canEdit: true } }; }
    case 'deleteCard': d.cards = d.cards.filter(y => y.id !== p.cardId); return { ok: true };
    case 'adminTeams': return { ok: true, ...demoAdmin() };
    case 'adminUpdate': { const t = demoAdmin().teams.find(x => x.id === p.teamId); if (t.id === 'T1') Object.assign(d.team, p.team); else Object.assign(d.extra.find(x => x.id === t.id), p.team); return { ok: true, team: t }; }
    case 'adminSetOpen': p.teamIds.forEach(id => { if (id === 'T1') d.team.open = p.open; else d.extra.find(x => x.id === id).open = p.open; }); return { ok: true, ...demoAdmin() };
    case 'adminDelete': d.extra = d.extra.filter(x => !p.teamIds.includes(x.id)); if (p.teamIds.includes('T1')) d.team.deleted = true; return { ok: true, ...demoAdmin() };
    case 'saveFriendLink': { const v = String(p.link || '').trim(); d.friendLink = !v ? '' : /^https:\/\/line\.me\//.test(v) ? v : 'https://line.me/ti/p/~' + v.replace(/^[~@]/, ''); return { ok: true, friendLink: d.friendLink }; }
    case 'uploadImage': return { ok: true, url: p.data };
    case 'myData': return { ok: true, found: !!d.people[me], name: d.people[me] || '', lineName: '簡晨光 Isaiah', teams: 2, cards: d.cards.filter(c => c.ownerId === me).length };
    case 'deleteMyData': return { ok: true, cards: 0 };
  }
  throw new Error('預覽模式不支援：' + action);
}
if (DEMO) window.liff = { isInClient: () => false, closeWindow() {}, isApiAvailable: () => false, getContext: () => null, isLoggedIn: () => true };

/* ---------- LINE 程式庫在背景載入、初始化：有 60 天通行證時，畫面不用等它 ---------- */
let LIFF_OK = DEMO;
const LIFF_READY = DEMO ? Promise.resolve() : new Promise((ok, bad) => {
  if (window.liff) return ok();
  const sc = document.createElement('script');
  sc.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js';
  sc.onload = ok; sc.onerror = () => bad(new Error('LINE 程式庫載入失敗，請檢查網路'));
  document.head.append(sc);
}).then(() => liff.init({ liffId: LIFF_ID })).then(() => { LIFF_OK = true; });
LIFF_READY.catch(() => {});
/** 改網址列：LINE 登入剛回來時網址上帶著登入碼（code、liffClientId…），要等 LINE 程式庫讀完才能改，否則登入會失敗 */
/* LINE 程式庫是從網址讀登入資料的（網址的 ?liff.state、code…，以及 # 後面的 access_token、context_token）。
   有 60 天通行證時畫面不等 LINE 程式庫就先顯示；這時若先改了網址（replaceState／pushState），LINE 讀不到登入資料，
   會一直重新登入、重新導向，看起來就是「一直閃退」。所以網址上有這些登入資料時，所有改網址的動作都等 LINE 程式庫讀完再做。 */
const LOGIN_PARAMS = /[?&#](code|state|liffClientId|liffRedirectUri|liff\.state|error|access_token|context_token|feature_token|liffIsEscapedFromApp)=/;
let LAST_URL = '', BACK_PUSHED = false;
let HIST_OK = DEMO || !LOGIN_PARAMS.test(location.search + location.hash);
if (!HIST_OK) LIFF_READY.catch(() => {}).then(() => {
  HIST_OK = true;
  if (LAST_URL) history.replaceState(null, '', LAST_URL);
  try { if (TEAM && (SUB || TAB !== 'rec' || PAGE === 'enjoy' || PAGE === 'tt')) pushBack(); } catch (e) {} // 在內頁：補上返回鍵用的那一筆
});
function setUrl(u) {
  LAST_URL = u;
  if (HIST_OK) history.replaceState(history.state, '', u);
}
const inClient = () => DEMO ? false : LIFF_OK ? liff.isInClient() : /\bLine\//i.test(navigator.userAgent);
async function closeLine() { await LIFF_READY.catch(() => {}); if (LIFF_OK) liff.closeWindow(); }

/* ---------- 平台通行證：登入一次，60 天內不用再登入 ---------- */
const SESSION_KEY = 'outreach.session';
const getSession = () => { try { const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); return s && s.expires > Date.now() + 60000 ? s : null; } catch (e) { return null; } };
const setSession = s => { try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify({ token: s.token, expires: s.expires })) : localStorage.removeItem(SESSION_KEY); } catch (e) {} };

const READS = new Set(['home', 'team', 'invite', 'myData']);
async function api(action, data = {}, opt = {}) {
  if (DEMO) { const r = await demoApi(action, data); afterWrite(action); return JSON.parse(JSON.stringify(r)); }
  const body = { action, ...data };
  const s = action === 'session' ? null : getSession();
  if (s) body.session = s.token; else { await LIFF_READY; body.idToken = liff.getIDToken(); }
  const payload = JSON.stringify(body), init = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload };
  if (opt.keepalive && payload.length < 60000) init.keepalive = true; // 關掉頁面時也把計數送出去
  const r = await fetch(GAS_URL, init);
  const j = await r.json();
  if (!j.ok) {
    if (j.error === 'SESSION_EXPIRED') {
      setSession(null); await LIFF_READY;
      if (liff.isLoggedIn()) return api(action, data, opt);
      liff.login({ redirectUri: location.href }); throw new Error('登入已過期，正在重新登入');
    }
    if (j.error === 'TOKEN_EXPIRED') { await LIFF_READY; liff.logout(); liff.login({ redirectUri: location.href }); throw new Error('登入已過期，正在重新登入'); }
    throw new Error(translateMessage(j.error));
  }
  afterWrite(action);
  return j;
}

/* ---------- 加速：先用上次的資料馬上顯示，背景再向後端拿最新的 ---------- */
const CACHE_KEY = 'outreach.cache.v1';
let CACHE = {};
try { const c = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); const tk = (getSession() || {}).token || ''; CACHE = !DEMO && c.owner === tk.slice(0, 12) ? c.data || {} : {}; } catch (e) { CACHE = {}; }
let cacheTimer;
function saveCache() {
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => {
    try {
      const keys = Object.keys(CACHE); while (keys.length > 20) delete CACHE[keys.shift()];
      const str = JSON.stringify({ owner: ((getSession() || {}).token || '').slice(0, 12), data: CACHE });
      if (!DEMO && str.length < 3e6) localStorage.setItem(CACHE_KEY, str); else localStorage.removeItem(CACHE_KEY);
    } catch (e) {}
  }, 300);
}
function clearCache() { CACHE = {}; INFLIGHT.clear(); saveCache(); }
/** 寫入後：一般的修改只讓快取「過期」（畫面先用舊資料、背景馬上換新）；刪除開展隊、退出這類才整個清掉，避免看到已不存在的東西 */
const WIPE = new Set(['deleteTeam', 'leaveTeam', 'adminDelete', 'deleteMyData', 'removeMember', 'joinTeam', 'createTeam']);
function afterWrite(action) {
  if (READS.has(action) || action === 'session' || action === 'uploadImage' || action === 'saveCounts') return;
  if (WIPE.has(action)) clearCache(); else INFLIGHT.clear();
}
const cachePut = (action, data, r) => { CACHE[ckey(action, data)] = r; saveCache(); };
/** 預先在背景抓資料，點進去時就能馬上顯示 */
function prefetch(action, data) { if (CACHE[ckey(action, data)] === undefined && !INFLIGHT.has(ckey(action, data))) apiCached(action, data).catch(() => {}); }
const INFLIGHT = new Map();
const ckey = (action, data) => action + ':' + JSON.stringify(data || {});
/** 背景換新資料時發現已經不是隊員（被移除、開展隊被刪）：丟掉手機上的舊資料，重新打開，就會看到「你還不是隊員」 */
function lostAccess(e, k, data) {
  if (!e || (e.message !== 'NOT_MEMBER' && !/找不到這個開展隊/.test(e.message))) return;
  delete CACHE[k]; saveCache();
  if (data && data.teamId && TEAM && TEAM.team.id === data.teamId) { TEAM = null; location.reload(); }
}
function apiCached(action, data = {}, onFresh) {
  const k = ckey(action, data), old = CACHE[k];
  let p = INFLIGHT.get(k);
  if (!p) {
    p = api(action, data).then(r => { CACHE[k] = r; saveCache(); return r; }).finally(() => INFLIGHT.delete(k));
    INFLIGHT.set(k, p);
  }
  if (old === undefined) return p;
  p.then(r => { if (onFresh && JSON.stringify(r) !== JSON.stringify(old)) onFresh(r); }).catch(e => lostAccess(e, k, data));
  return Promise.resolve(JSON.parse(JSON.stringify(old)));
}

/* ---------- 發到 LINE ---------- */
const PENDING_KEY = 'outreach.pendingShare';
async function pickAndSend(msg, done = '已發送') {
  if (DEMO) { toast('預覽模式：正式版會在這裡跳出 LINE 的群組、好友選單'); return false; }
  try { await LIFF_READY; } catch (e) { toast(e.message); return false; }
  if (!liff.isLoggedIn()) {
    // 不是從 LINE 裡打開（例如瀏覽器、桌面捷徑）：先登入 LINE，回來後自動問要不要發送
    if (!await confirmBox({ title: '先登入 LINE', text: '在 LINE 以外的地方打開時，要先登入 LINE 才能選群組發送。登入完回到這裡，會再問你一次要不要發送。', ok: '登入 LINE', danger: false })) return false;
    try { localStorage.setItem(PENDING_KEY, JSON.stringify({ msg, done, at: Date.now() })); } catch (e) {}
    liff.login({ redirectUri: location.href });
    return false;
  }
  if (!liff.isApiAvailable('shareTargetPicker')) { toast('無法開啟 LINE 選單，請確認 LIFF 已開啟 Share target picker'); return false; }
  try { const res = await liff.shareTargetPicker([msg], { isMultiple: true }); toast(res ? done : '已取消'); return !!res; }
  catch (e) { toast('發送失敗：' + e.message); return false; }
}
/** LINE 登入回來後：剛剛要發送的內容還在，就問一次（按按鈕才能打開 LINE 的選單） */
async function resumePendingShare() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null'); } catch (e) {}
  if (!p) return;
  const clear = () => { try { localStorage.removeItem(PENDING_KEY); } catch (e) {} };
  if (Date.now() - p.at > 15 * 60000) return clear();
  try { await LIFF_READY; } catch (e) { return; }
  // LINE 登入回來時網頁可能會再自動重新整理一次，等穩定了再問（問完才清掉，才不會在重新整理時弄丟）
  await sleep(900);
  if (!liff.isLoggedIn()) { clear(); toast('LINE 登入沒有完成，請再試一次'); return; }
  const ok = await confirmBox({ title: '已登入 LINE', text: '要把剛剛的內容發到 LINE 嗎？', ok: '選群組發送', danger: false });
  clear();
  if (ok) pickAndSend(p.msg, p.done);
}
if (!DEMO) resumePendingShare();
const liffUrl = q => DEMO ? `${location.origin}${location.pathname}?demo&${q}` : `https://liff.line.me/${LIFF_ID}?${q}`;

/* ---------- 手機的返回鍵：在開展隊裡面往內點（時段、彙整、代禱牆…）時，返回鍵先回到開展紀錄列表，再按一次才離開 ---------- */
try { history.scrollRestoration = 'manual'; } catch (e) {} // 捲動位置自己管理，返回時不會被瀏覽器拉回頂端
function pushBack() { if (BACK_PUSHED || !HIST_OK) return; BACK_PUSHED = true; history.pushState({ outreachBack: 1 }, '', LAST_URL || location.href); }
/** 回到列表時收回返回鍵那一筆：只收回自己加的（不然 LINE 會把它當成「離開」直接關掉視窗） */
function popBack() {
  if (!BACK_PUSHED) return;
  BACK_PUSHED = false;
  if (history.state && history.state.outreachBack) history.back();
  else if (HIST_OK && LAST_URL) history.replaceState(null, '', LAST_URL);
}
window.addEventListener('popstate', () => {
  if (!BACK_PUSHED) { if (LAST_URL && HIST_OK) history.replaceState(null, '', LAST_URL); return; }
  BACK_PUSHED = false;
  const m = document.querySelector('.modal.on'); // 有開著的小視窗：先關小視窗
  if (m) { m.remove(); if (TEAM && (SUB || TAB !== 'rec' || (PAGE === 'enjoy' || PAGE === 'tt'))) pushBack(); return; }
  if (TEAM && (SUB || TAB !== 'rec' || (PAGE === 'enjoy' || PAGE === 'tt'))) ACTS.backRec();
});

/* 預覽用的開展隊時間表 */
function demoTt(d, me, action, p) {
  if (!d.tt) {
    const mon = (() => { const x = new Date(); x.setHours(12); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; })();
    const B = (day, start, end, title, cat) => ({ id: `B${day}${start}`, week: mon, day, start, end, title, cat, by: '簡弟兄', at: '12/20 21:30' });
    d.tt = { mode: 'lead', ver: '1', blocks: [] };
    [0, 1, 2, 3, 4, 5].forEach(i => d.tt.blocks.push(B(i, 1, 3, '晨興', 'spiritual'), B(i, 6, 8, '交通禱告', 'cat-fellowship'), B(i, 9, 15, '社區出訪', 'gospel'), B(i, 15, 17, '午餐休息', 'rest')));
    [1, 3].forEach(i => d.tt.blocks.push(B(i, 27, 31, '家聚會', 'shepherding')));
    d.tt.blocks.push(B(6, 8, 13, '主日聚會', 'meeting'));
    if (d.sessions[0]) d.tt.blocks[2].sids = [d.sessions[0].id]; // 預覽：週一出訪連著一個開展時段
  }
  const tt = d.tt, ok = () => ({ ok: true, tt: { mode: tt.mode, canEdit: true, ver: tt.ver, blocks: JSON.parse(JSON.stringify(tt.blocks)) } }), bump = () => { tt.ver = String(Date.now()); };
  if (action === 'ttLink') return { ok: true, token: 'T' + '0'.repeat(40) };
  if (action === 'ttSetMode') { tt.mode = p.mode === 'all' ? 'all' : 'lead'; bump(); }
  if (action === 'ttSave') {
    const b = p.block; if (!b.title) throw new Error('請填寫內容');
    if (tt.blocks.some(x => x.id !== b.id && x.week === b.week && x.day === b.day && x.start < b.end && x.end > b.start)) throw new Error('時間重疊了');
    const old = tt.blocks.find(x => x.id === b.id), nb = { ...b, id: b.id || 'B' + Date.now(), by: d.people[me] || '', at: '剛剛', sids: old ? old.sids || [] : [] };
    if (!nb.sids.length && b.ses) { // 預覽：建立開展時段
      const tm = x => { const m = 330 + x * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
      const dt = new Date(b.week + 'T12:00:00'); dt.setDate(dt.getDate() + b.day);
      const id = 'S' + Date.now(), date = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      d.sessions.push({ id, title: b.title, date, start: tm(b.start), end: tm(b.end), place: '', items: ['contact', 'visit', 'tract', 'preach', 'call', 'valid'], creatorId: me });
      d.counts.push({ sid: id, userId: me, counts: {} }); nb.sids = [id];
    }
    delete nb.ses;
    const i = tt.blocks.findIndex(x => x.id === b.id); if (i >= 0) tt.blocks[i] = nb; else tt.blocks.push(nb); bump();
    return { ...ok(), sesChanged: !!nb.sids.length };
  }
  if (action === 'ttDelete') { tt.blocks = tt.blocks.filter(x => x.id !== p.id); bump(); }
  if (action === 'ttCopyWeek') { tt.blocks = tt.blocks.filter(x => x.week !== p.to).concat(tt.blocks.filter(x => x.week === p.from).map((x, i) => ({ ...x, id: 'C' + Date.now() + i, week: p.to }))); bump(); }
  if (action === 'ttClearWeek') { tt.blocks = tt.blocks.filter(x => x.week !== p.week); bump(); }
  return ok();
}
