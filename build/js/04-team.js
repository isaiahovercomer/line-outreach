/* ================= 開展隊 ================= */
let TEAM = null;   // { team, me, members, sessions, cards }
let TAB = 'rec';   // rec 開展紀錄｜ses 時段彙整｜all 累積彙整｜pray 代禱牆｜mem 隊員
let SUB = '';      // 開展紀錄裡打開的時段；時段彙整選的時段
const EDIT = {};   // 正在編輯的記名卡片：{ key: 草稿 }
let NEWN = 0;
const busy = () => Object.keys(EDIT).some(k => document.getElementById(`card-${k}`)) || !!CNT.timer || CNT.running || !!TOUR || !!document.querySelector('.modal, .member-edit');

const TABS = [
  { k: 'rec', label: '開展紀錄', icon: 'rec' },
  { k: 'ses', label: '時段彙整', icon: 'ses' },
  { k: 'all', label: '累積彙整', icon: 'all' },
  { k: 'pray', label: '代禱牆', icon: 'pray' },
  { k: 'mem', label: '隊員', icon: 'mem' },
];
function setNav(active) {
  const n = $('bnav');
  if (!active) { n.hidden = true; document.body.classList.remove('has-nav'); return; }
  n.hidden = false; document.body.classList.add('has-nav');
  n.setAttribute('style', themeVars(themeOf(TEAM.team)));
  n.innerHTML = `<div class="bn-inner">${TABS.map(t => `<button type="button" data-act="tab" data-k="${t.k}" ${t.k === active ? 'aria-current="page"' : ''}>${ICON[t.icon]}<span>${window.t(({rec: 'records', ses: 'sessionSummary', all: 'overallSummary', pray: 'prayerWall', mem: 'members'})[t.k])}</span></button>`).join('')}</div>`;
}

/* ---------- 資料小工具 ---------- */
const sesById = id => TEAM.sessions.find(s => s.id === id);
const partOf = (s, uid) => s.parts.find(p => p.userId === uid);
const cardsIn = (sid, uid) => TEAM.cards.filter(c => c.sessionId === sid && (!uid || c.ownerId === uid));
const memberName = uid => (TEAM.members.find(m => m.userId === uid) || {}).name || '';
/** 一個人在一個時段的某個計數。「有效名單」至少等於他記的卡片張數 */
function countOf(s, p, k) {
  const v = Math.max(0, +(p.counts || {})[k] || 0);
  return k === 'valid' ? Math.max(v, cardsIn(s.id, p.userId).length) : v;
}
const sesTotal = (s, k) => s.parts.reduce((n, p) => n + countOf(s, p, k), 0);
const sortSes = list => list.slice().sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
const canEditSes = s => TEAM.me.perms.manage || s.creatorId === TEAM.me.userId;

function urlFor(tab, sub) {
  const q = new URLSearchParams(); if (DEMO) q.set('demo', '');
  q.set('t', TEAM.team.id); if (tab !== 'rec') q.set('tab', tab); if (sub) q.set('s', sub);
  return `${location.pathname}?${q.toString().replace('demo=&', 'demo&')}`;
}

async function teamFlow(tid, tab, sub, joinCode) {
  TAB = tab || 'rec'; SUB = sub || '';
  if (!TEAM || TEAM.team.id !== tid) view(loading());
  const nav = NAV;
  let r;
  try {
    r = await apiCached('team', { teamId: tid }, fresh => { if (nav === NAV || (PAGE === 'team' && TEAM && TEAM.team.id === tid && !busy())) { TEAM = fresh; overlayCounts(); if (!busy()) renderTeam(true); } else if (TEAM && TEAM.team.id === tid && !busy()) { TEAM = fresh; overlayCounts(); } });
  } catch (e) {
    if (e.message === 'NOT_MEMBER') {
      if (joinCode) return joinFlow(joinCode);
      view(`${subbar(window.t('myTeams'))}<div class="panel"><h2>${window.t('mustJoin')}</h2><p class="muted">${window.t('requestInvite')}</p></div>`);
      return;
    }
    throw e;
  }
  TEAM = r;
  renderTeam();
}
async function reloadTeam(keep = true) {
  const r = await api('team', { teamId: TEAM.team.id });
  cachePut('team', { teamId: TEAM.team.id }, r);
  TEAM = r; renderTeam(keep);
}
/** 修改後端回傳的就是最新的整隊資料：直接用，不用再多問一次後端（舊版後端沒回傳時才重抓） */
function applyTeam(r, keep = false, force = false) {
  if (!r || !r.sessions || !r.team) return force || PAGE === 'team' ? reloadTeam(keep) : null;
  const { ids, ...data } = r;
  cachePut('team', { teamId: data.team.id }, data);
  TEAM = data; if (force || (PAGE === 'team' && !busy())) renderTeam(keep);
}

let REC_Y = 0, LAST_VIEW = '';
function renderTeam(keepScroll) {
  overlayCounts();
  syncDrafts();
  const here = `${TAB}:${SUB}`, atList = here === 'rec:';
  if (PAGE === 'team' && LAST_VIEW === 'rec:' && !atList) REC_Y = scrollY; // 從列表點進去：記住列表捲到哪裡
  const t = TEAM.team, me = TEAM.me, th = themeOf(t);
  if (SUB && !sesById(SUB)) SUB = '';
  document.title = t.title;
  setUrl(urlFor(TAB, SUB));
  const myTitle0 = (TEAM.members.find(m => m.userId === me.userId) || {}).title || '', myTitle = LANG === 'en' && myTitle0 === '隊員' ? window.t('member') : myTitle0;
  const body = { rec: renderRec, ses: renderSesSum, all: renderAll, pray: renderPray, mem: renderMembers }[TAB]();
  view(`<div class="team-wrap" style="${themeVars(th)}">
    <header class="team-top"><a class="back light home-link plat" href="${location.pathname}${DEMO ? '?demo' : ''}" data-act="home" aria-label="${window.t('home')}">‹ <img src="img/logo.svg" alt="" width="12" height="16"> ${window.t('app')}</a>
      <div class="tt-row">${teamIcon(t, 'tt-img')}<div><h1>${esc(t.title)}</h1><p>${esc(periodLabel(t.start, t.end))}${t.start || t.end ? '・' : ''}${esc(me.name)}${myTitle ? `（${esc(myTitle)}）` : ''}</p></div></div>
      ${isStandalone() ? '' : `<button class="tt-install no-shot" type="button" data-act="teamInstall">${ICON.phoneApp}${window.t('teamInstall')}</button>`}
      <button class="help" type="button" data-act="tour" aria-label="${window.t('help')}">?</button></header>
    ${DEMO ? `<p class="demo-note">${window.t('demo')}</p>` : ''}
    ${body}</div>`, keepScroll);
  PAGE = 'team';
  if (atList && LAST_VIEW && LAST_VIEW !== 'rec:' && !keepScroll && REC_Y) window.scrollTo(0, REC_Y); // 回到列表：回到原本捲到的位置
  LAST_VIEW = here;
  if (!atList) pushBack(); else popBack();
  setTimeout(checkCelebrate, 300); setTimeout(() => enjoyCheck(), 900);
  setNav(TAB);
  if (TAB === 'mem' && TEAM_EDIT) bindTeamForm(async team => { const r = await api('updateTeam', { teamId: t.id, team }); TEAM.team = { ...TEAM.team, ...r.team }; TEAM_EDIT = false; HOME = null; toast(window.t('ui56')); renderTeam(); });
  maybeStartTour();
}

/* ================= 傳講工具：人生的奧秘 =================
   連到韓國福音書房（KGBR）官方的「人生的奧秘」互動傳講頁；網站會依手機語言自動顯示繁體中文。
   官方網站不允許被嵌入其他網頁，所以在 LINE 裡用內建瀏覽器打開，關掉就回到平台 */
const GOSPEL = { short: 'https://gospel.kgbr.co.kr/', long: 'https://gospel.kgbr.co.kr/long/', share: 'https://gospel.kgbr.co.kr/share/', icon: 'https://gospel.kgbr.co.kr/app-icon-192.png' };
const gospelCard = compact => `<section class="gospel-card ${compact ? 'compact' : ''} no-shot" id="gospel-card">
    <div class="gc-head"><img class="gc-ic" src="${GOSPEL.icon}" alt="${t('mystery')}" width="42" height="42" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'gc-ic fb',innerHTML:ICON.book}))"><div><b>${t('mystery')}</b><small>${t('mysteryHelp')}</small></div></div>
    <div class="gc-btns"><button type="button" class="btn send small" data-act="openUrl" data-url="${GOSPEL.short}">${t('oneMinute')}</button><button type="button" class="btn plain small" data-act="openUrl" data-url="${GOSPEL.long}">${t('threeMinutes')}</button></div>
    <div class="gc-btns"><button type="button" class="btn plain small" data-act="copyGospel">${ICON.copy} ${t('shareWithThem')}</button></div>
    <div class="gc-btns gc-social"><button type="button" class="btn line-green small" data-act="myQr">${ICON.qr} ${t('addLine')}</button><button type="button" class="btn ig small" data-act="igQr">${ICON.ig} Instagram</button></div>
  </section>`;
/* ---------- 記名名單 → 「我的代禱卡．金香壇代禱卡」的「馬路」：打開代禱卡，登入後自動加進去（還沒用過的人會先請他用 LINE 登入） ---------- */
const PRAYCARD_LIFF = '2012412693-LFVpYPMf';
const PRAYCARD_CATS = ['家人', '親戚', '好友', '同事(學)', '鄰居', '聖徒', '馬路'];
function prayCardUrl(names) {
  const list = { days: PRAYCARD_CATS.map((cat, i) => ({ cat, names: i === 6 ? names : [] })) };
  const b = new TextEncoder().encode(JSON.stringify(list)); let o = ''; b.forEach(x => o += String.fromCharCode(x));
  const code = btoa(o).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `https://liff.line.me/${PRAYCARD_LIFF}?import=GIA1.${code}&from=outreach`;
}
/** 「全部加到代禱卡」旁邊的「自己選人」：跳出名單勾選要加的人 */
const prayPickBtn = ids => ids.length > 1 ? `<button class="pc-btn pray no-shot" type="button" data-act="pickPray" data-ids="${esc(ids.join(','))}" title="${t('toPrayCardHelp')}">${ICON.listCheck}${t('pickToPrayCard')}</button>` : '';
const prayBtn = (ids, label, cls = '') => `<button class="pc-btn pray no-shot ${cls}" type="button" data-act="toPrayCard" data-ids="${esc(ids.join(','))}" title="${t('toPrayCardHelp')}">${ICON.pray}${label}</button>`;
async function openUrl(url) {
  if (inClient()) { try { await LIFF_READY; liff.openWindow({ url, external: false }); return; } catch (e) {} }
  window.open(url, '_blank', 'noopener');
}

/* ================= 開展紀錄：時段列表 ================= */
/* ---------- 時段分類色調：建立時選一個，列表上用顏色區分，也能依分類篩選 ---------- */
const SES_COLORS = [
  { k: 'street', name: '街頭', c: '#2C7A55' }, { k: 'campus', name: '校園', c: '#2B5C8A' }, { k: 'door', name: '社區叩門', c: '#C0661A' }, { k: 'park', name: '公園', c: '#14837C' },
  { k: 'youth', name: '青年', c: '#6B46A3' }, { k: 'event', name: '特別聚會', c: '#B03A55' }, { k: 'home', name: '家訪', c: '#8A5A2B' }, { k: 'other', name: '其他', c: '#6B7280' },
];
const sesColorOf = s => SES_COLORS.find(x => x.k === (s && s.color)) || null;
let SES_FILTER = '';
const colorPicker = cur => `<div class="field"><span>${window.t('ui0')}</span><div class="scolors" role="radiogroup">
    <button type="button" role="radio" data-scolor="" aria-checked="${!cur}" style="--sc:var(--rule)"><i></i>${window.t('ui1')}</button>
    ${SES_COLORS.map(x => `<button type="button" role="radio" data-scolor="${x.k}" aria-checked="${cur === x.k}" style="--sc:${x.c}"><i></i>${sessionColorLabel(x)}</button>`).join('')}</div></div>`;

function renderRec() {
  if (SUB) return renderSession(sesById(SUB));
  const all = sortSes(TEAM.sessions), me = TEAM.me.userId;
  const used = SES_COLORS.filter(x => all.some(s => s.color === x.k));
  if (SES_FILTER && !used.some(x => x.k === SES_FILTER)) SES_FILTER = '';
  const list = SES_FILTER ? all.filter(s => s.color === SES_FILTER) : all;
  const filterBar = used.length ? `<div class="chips ses-filter no-shot"><button class="chip ${!SES_FILTER ? 'on' : ''}" type="button" data-act="sesFilter" data-k="">${t('all')} ${all.length}</button>${used.map(x => `<button class="chip cchip ${SES_FILTER === x.k ? 'on' : ''}" type="button" data-act="sesFilter" data-k="${x.k}" style="--sc:${x.c}"><i></i>${sessionColorLabel(x)} ${all.filter(s => s.color === x.k).length}</button>`).join('')}</div>` : '';
  const groups = [[t('ongoingToday'), list.filter(s => ['進行中', '今天'].includes(sesState(s)))], [t('upcoming'), list.filter(s => sesState(s) === '即將').reverse()], [t('ended'), list.filter(s => sesState(s) === '已結束')]];
  return `${enjoyBtn()}${ttBtn()}${gospelCard()}<div class="sec-h"><h2>${t('outreachSessions')}</h2>${TEAM.me.perms.session ? `<div class="sec-acts"><button class="btn plain small" type="button" data-act="claimForm">${ICON.copy} ${t('claimFormBtn')}</button><button class="btn send small" type="button" id="new-ses" data-act="newSes">${ICON.plus} ${t('newSession')}</button></div>` : ''}</div>
    ${filterBar}
    ${list.length ? groups.filter(g => g[1].length).map(([h, l]) => `<h3 class="grp-h">${h}</h3><div class="ses-list">${l.map(s => sesCard(s, me)).join('')}</div>`).join('')
      : `<div class="empty"><p>${t('noSessions')}</p><p class="muted">${t(TEAM.me.perms.session ? 'emptySessionsOwner' : 'emptySessionsMember')}</p></div>`}`;
}
function sesCard(s, me) {
  const d = parseYmd(s.date), st = sesState(s), joined = !!partOf(s, me), mine = cardsIn(s.id, me).length, sc = sesColorOf(s);
  return `<button class="ses-card ${sc ? 'colored' : ''}" type="button" data-act="openSes" data-id="${esc(s.id)}" ${sc ? `style="--sc:${sc.c}"` : ''}>
    <span class="date"><b>${d ? d.getDate() : ''}</b><small>${d ? LANG === 'en' ? d.toLocaleDateString('en', {month:'short', weekday:'short'}) : `${d.getMonth() + 1}月・${WD[d.getDay()]}` : ''}</small></span>
    <span class="info"><b>${esc(sesName(s))}</b><small>${esc([timeRange(s), s.title ? s.place : ''].filter(Boolean).join('・'))}</small>
      <span class="chips-row">${sc ? `<span class="state cat">${sessionColorLabel(sc)}</span>` : ''}<span class="state s-${{ 進行中: 'on', 今天: 'on', 即將: 'soon', 已結束: 'end' }[st] || 'end'}">${sessionStateLabel(st)}</span><span class="state">${t('participants', {count: s.parts.length})}</span>${joined ? `<span class="state mine">${t('joined')}${mine ? `・${t('contactCount', {count: mine})}` : ''}</span>` : ''}</span></span>
    <span class="go" aria-hidden="true">›</span></button>`;
}

/* ================= 建立／修改開展時段 ================= */
/** 範本：這個開展隊建立過的時段（名稱、時間、地點、計數項目、備註都一樣的只算一個），新的在前 */
let TPLS = [];
function sesTemplates() {
  const seen = new Set();
  TPLS = sortSes(TEAM.sessions).filter(s => { const k = [s.title, s.place, s.start, s.end, s.items.join(), s.note, s.color].join('|'); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 12);
  if (!TPLS.length) return '';
  const th = themeOf(TEAM.team);
  return `<div class="templates"><h2>${window.t('ui2')}<small>${window.t('ui3')}</small></h2>
    <div class="tpl-row">${TPLS.map((t, i) => `<button class="tpl" type="button" data-tpl="${i}" aria-pressed="false" style="--tc:${(sesColorOf(t) || {}).c || th.btn}">
      <b>${esc(sesName(t))}</b><small>${esc([timeRange(t), t.title ? t.place : ''].filter(Boolean).join('・') || '—')}</small><small>${window.t('templateDetails', {count:t.items.length})}${t.note ? window.t('hasNote') : ''}</small><small class="saved">${window.t('lastUsed', {date:esc(dayLabel(t.date)), name:esc(t.creator)})}</small></button>`).join('')}</div></div>`;
}
/* ---------- 時間選擇：24 小時制或上午／下午（記住每個人的選擇） ---------- */
const TIME_KEY = 'outreach.time24';
let TIME24 = (() => { try { return localStorage.getItem(TIME_KEY) !== '0'; } catch (e) { return true; } })();
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));
function timePick(attr, val) {
  const m = /^(\d{2}):(\d{2})$/.exec(val || ''), h = m ? +m[1] : null, mi = m ? m[2] : '';
  const mins = mi && !MINUTES.includes(mi) ? [...MINUTES, mi].sort() : MINUTES;
  const opt = (v, l, on) => `<option value="${v}" ${on ? 'selected' : ''}>${l}</option>`;
  const minSel = `<select class="inp tp-m" aria-label="${window.t('ui40')}">${opt('', window.t('ui40'), !m)}${mins.map(x => opt(x, x, x === mi)).join('')}</select>`;
  const hid = `<input type="hidden" ${attr} value="${esc(m ? val : '')}">`;
  if (TIME24) return `<span class="tpick" data-tp>${hid}<select class="inp tp-h" aria-label="${window.t('ui41')}">${opt('', window.t('ui41'), h == null)}${Array.from({ length: 24 }, (_, i) => opt(pad(i), pad(i), h === i)).join('')}</select><b>:</b>${minSel}</span>`;
  const ap = h == null ? '' : h < 12 ? 'am' : 'pm', h12 = h == null ? null : (h % 12 || 12);
  return `<span class="tpick ampm" data-tp>${hid}<select class="inp tp-ap" aria-label="${window.t('ui42')}">${opt('', '—', !ap)}${opt('am', window.t('ui43'), ap === 'am')}${opt('pm', window.t('ui44'), ap === 'pm')}</select>
    <select class="inp tp-h" aria-label="${window.t('ui41')}">${opt('', window.t('ui41'), h12 == null)}${Array.from({ length: 12 }, (_, i) => opt(String(i + 1), String(i + 1), h12 === i + 1)).join('')}</select><b>:</b>${minSel}</span>`;
}
/** 選了時、分（上午／下午）之後，寫回隱藏的 HH:MM 欄位，並通知表單更新預覽 */
function syncTimePick(tp) {
  const h = tp.querySelector('.tp-h'), mi = tp.querySelector('.tp-m'), ap = tp.querySelector('.tp-ap'), hid = tp.querySelector('input[type=hidden]');
  let v = '';
  if (h.value !== '') {
    let hh = +h.value;
    if (ap) { if (!ap.value) ap.value = hh >= 7 && hh <= 11 ? 'am' : 'pm'; hh = (hh % 12) + (ap.value === 'pm' ? 12 : 0); }
    if (!mi.value) mi.value = '00';
    v = `${pad(hh)}:${mi.value}`;
  }
  hid.value = v;
  hid.dispatchEvent(new Event('change', { bubbles: true }));
}
const timeModeHtml = () => `<div class="time-mode"><span>${window.t('ui4')}</span><div class="seg"><button type="button" data-act="timeMode" data-v="1" aria-selected="${TIME24}">${window.t('ui5')}</button><button type="button" data-act="timeMode" data-v="0" aria-selected="${!TIME24}">${window.t('ui6')}</button></div></div>`;
function redrawTimePicks() {
  $$('[data-tp]').forEach(tp => {
    const hid = tp.querySelector('input[type=hidden]');
    const attr = hid.name ? `name="${hid.name}"` : `data-sl="${hid.dataset.sl}"`;
    tp.outerHTML = timePick(attr, hid.value);
  });
  $$('[data-act=timeMode]').forEach(b => b.setAttribute('aria-selected', (b.dataset.v === '1') === TIME24));
}

/* ---------- 批次建立：像設定鬧鐘一樣，可以有好幾組時間，每組可重複（每天／每週／自訂星期） ---------- */
const REPEATS = [['none', '不重複'], ['daily', '每天'], ['weekly', '每週'], ['custom', '自訂']];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // 週一～主日
const WD_NAME = d => d === 0 ? '主日' : '週' + WD[d];
let SLOTS = [], REPEAT = { mode: 'none', days: [], until: '' };
function defaultUntil(from) {
  const e = parseYmd(TEAM.team.end), d = parseYmd(from) || now();
  const four = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 27);
  return ymd(e && e > d ? e : four);
}
/** 依重複規則展開成實際的日期與時間（同一天同一個開始時間只算一次），最多 60 個 */
function expandSlots() {
  const out = [], seen = new Set(), until = parseYmd(REPEAT.until);
  SLOTS.forEach(sl => {
    const d0 = parseYmd(sl.date); if (!d0) return;
    const push = d => { const k = ymd(d) + sl.start; if (!seen.has(k)) { seen.add(k); out.push({ date: ymd(d), start: sl.start, end: sl.end }); } };
    if (REPEAT.mode === 'none' || !until || until < d0) { push(d0); return; }
    for (let d = new Date(d0), n = 0; d <= until && n < 400; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), n++) {
      const ok = REPEAT.mode === 'daily' || (REPEAT.mode === 'weekly' && d.getDay() === d0.getDay()) || (REPEAT.mode === 'custom' && REPEAT.days.includes(d.getDay()));
      if (ok) push(d);
    }
  });
  return out.sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
}
function slotsHtml() {
  const list = expandSlots(), many = list.length > 60;
  return `${SLOTS.map((sl, i) => `<div class="slot" data-slot="${i}">
      <div class="slot-h"><b>${SLOTS.length > 1 ? window.t('timeGroup', {number: i + 1}) : window.t('dateTime')}</b>${i ? `<button type="button" class="link-btn danger" data-act="rmSlot" data-i="${i}">${window.t('ui22')}</button>` : ''}</div>
      <label class="field"><span>${REPEAT.mode === 'none' ? window.t('date') : window.t('repeatStart')}</span><input type="date" data-sl="date" value="${esc(sl.date)}" required></label>
      <div class="row2"><div class="field"><span>${window.t('ui20')}</span>${timePick('data-sl="start"', sl.start)}</div><div class="field"><span>${window.t('ui21')}</span>${timePick('data-sl="end"', sl.end)}</div></div>
    </div>`).join('')}
    <button type="button" class="btn plain small add-slot-btn" data-act="addSlot">${ICON.plus} ${window.t('ui7')}</button>
    <div class="field repeat"><span>${window.t('ui9')}</span><div class="seg">${REPEATS.map(([k, l]) => `<button type="button" data-act="repeat" data-k="${k}" aria-selected="${REPEAT.mode === k}">${LANG === 'en' ? ({none:'Does not repeat',daily:'Daily',weekly:'Weekly',custom:'Custom'})[k] : l}</button>`).join('')}</div>
      ${REPEAT.mode === 'custom' ? `<div class="wdays">${WEEK_ORDER.map(d => `<button type="button" class="wday" data-act="wday" data-d="${d}" aria-pressed="${REPEAT.days.includes(d)}">${LANG === 'en' ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d] : d === 0 ? '日' : WD[d]}</button>`).join('')}</div>` : ''}
      ${REPEAT.mode === 'weekly' ? `<p class="help">${window.t('weeklyDays', {days:[...new Set(SLOTS.map(sl => { const d = parseYmd(sl.date); return d ? LANG === 'en' ? ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d.getDay()] : WD_NAME(d.getDay()) : ''; }).filter(Boolean))].join(LANG === 'en' ? ', ' : '、')})}</p>` : ''}
      ${REPEAT.mode !== 'none' ? `<label class="field until"><span>${window.t('ui8')}</span><input type="date" id="rep-until" value="${esc(REPEAT.until)}"></label>` : ''}</div>
    <div class="slot-preview ${many ? 'warn' : ''}"><b>${window.t('willCreateSessions', {count: list.length})}</b>${many ? window.t('ui24') : ''}
      <div class="sp-list">${list.slice(0, 60).map(x => `<span>${esc(dayLabel(x.date))}${x.start ? ' ' + x.start : ''}</span>`).join('')}</div></div>`;
}
function drawSlots() { const el = $('slots'); if (el) el.innerHTML = slotsHtml(); }
function readSlots() {
  $$('#slots [data-slot]').forEach(row => { const sl = SLOTS[+row.dataset.slot]; row.querySelectorAll('[data-sl]').forEach(i => { sl[i.dataset.sl] = i.value; }); });
  const u = $('rep-until'); if (u) REPEAT.until = u.value;
}

function sesFormFlow(s) {
  const isNew = !s;
  s = s || { title: '', date: ymd(now()), start: '', end: '', place: '', items: ITEMS.map(x => x.k), note: '' };
  if (isNew) { SLOTS = [{ date: s.date, start: '', end: '' }]; REPEAT = { mode: 'none', days: [], until: defaultUntil(s.date) }; }
  NAV++;
  setNav(TAB);
  view(`<div class="team-wrap" style="${themeVars(themeOf(TEAM.team))}">${subbar(window.t('ui37'), isNew ? window.t('ui38') : window.t('ui39'), 'backRec')}
    ${isNew ? sesTemplates() : ''}
    <form class="panel" id="ses-form" autocomplete="off">
      <label class="field"><span>${window.t('ui10')}</span><input name="title" maxlength="40" value="${esc(s.title)}" placeholder="${window.t('ui11')}"></label>
      ${timeModeHtml()}
      ${isNew ? `<div id="slots">${slotsHtml()}</div>` : `<label class="field"><span>${window.t('ui19')}</span><input type="date" name="date" required value="${esc(s.date)}"></label>
      <div class="row2"><div class="field"><span>${window.t('ui20')}</span>${timePick('name="start"', s.start)}</div><div class="field"><span>${window.t('ui21')}</span>${timePick('name="end"', s.end)}</div></div>`}
      <label class="field"><span>${window.t('ui12')}</span><input name="place" maxlength="80" value="${esc(s.place)}" placeholder="${window.t('ui13')}"></label>
      ${colorPicker(s.color || '')}
      <div class="field"><span>${window.t('ui14')}</span><div class="checks">${ITEMS.map(x => `<label class="check"><input type="checkbox" name="items" value="${x.k}" ${s.items.includes(x.k) ? 'checked' : ''}><span>${window.t(`count_${x.k}`)}</span></label>`).join('')}</div></div>
      <label class="field"><span>${window.t('ui15')}</span><textarea name="note" maxlength="300" placeholder="${window.t('ui16')}">${esc(s.note)}</textarea></label>
      <button class="btn send" type="submit">${isNew ? window.t('newSession') : window.t('save')}</button>
    </form></div>`);
  const f = $('ses-form');
  LANG_REFRESH = () => {
    if (isNew) readSlots();
    const savedSlots = SLOTS.map(x => ({...x})), savedRepeat = {...REPEAT, days: [...REPEAT.days]};
    const values = Object.fromEntries(['title','place','note','date','start','end'].filter(n => f.elements[n]).map(n => [n, f.elements[n].value]));
    const items = [...f.querySelectorAll('[name=items]:checked')].map(x => x.value);
    const color = (f.querySelector('[data-scolor][aria-checked="true"]') || {dataset:{}}).dataset.scolor || '';
    sesFormFlow(isNew ? null : {...s, ...values, items, color});
    const next = $('ses-form');
    for (const [name, value] of Object.entries(values)) if (next.elements[name]) next.elements[name].value = value;
    next.querySelectorAll('[name=items]').forEach(x => { x.checked = items.includes(x.value); });
    next.querySelectorAll('[data-scolor]').forEach(x => x.setAttribute('aria-checked', x.dataset.scolor === color));
    if (isNew) { SLOTS = savedSlots; REPEAT = savedRepeat; drawSlots(); }
  };
  $$('[data-scolor]').forEach(b => b.onclick = () => $$('[data-scolor]').forEach(x => x.setAttribute('aria-checked', x === b)));
  if (isNew) {
    // 改了日期、時間：更新預覽（不重畫輸入框，才不會打斷輸入）
    $('slots').addEventListener('change', e => { if (e.target.matches('[data-sl], #rep-until')) { readSlots(); drawSlots(); } });
  }
  $$('[data-tpl]').forEach(b => b.onclick = () => {
    const t = TPLS[+b.dataset.tpl];
    ['title', 'place', 'note'].forEach(k => { f.elements[k].value = t[k] || ''; });
    $$('[data-scolor]').forEach(x => x.setAttribute('aria-checked', x.dataset.scolor === (t.color || '')));
    readSlots(); SLOTS.forEach(sl => { sl.start = t.start || ''; sl.end = t.end || ''; }); drawSlots();
    $$('#ses-form [name=items]').forEach(i => { i.checked = t.items.includes(i.value); });
    $$('[data-tpl]').forEach(x => x.setAttribute('aria-pressed', x === b));
    toast(window.t('ui49'));
  });
  f.onsubmit = async e => {
    e.preventDefault();
    const v = n => f.elements[n].value.trim();
    const items = $$('#ses-form [name=items]:checked').map(x => x.value);
    if (!items.length) { toast(window.t('ui50')); return; }
    const removed = isNew ? [] : s.items.filter(k => !items.includes(k));
    if (removed.length && !await confirmBox({ title: window.t('removeItemsTitle',{items:removed.map(k => window.t(`count_${k}`)).join(', ')}), text: window.t('removeItemsInfo'), ok: '移除' })) return;
    const base = { title: v('title'), place: v('place'), items, note: v('note'), color: (f.querySelector('[data-scolor][aria-checked="true"]') || { dataset: {} }).dataset.scolor || '' };
    let slots = [];
    if (isNew) {
      readSlots(); slots = expandSlots();
      if (REPEAT.mode === 'custom' && !REPEAT.days.length) { toast(window.t('ui51')); return; }
      if (!slots.length) { toast(window.t('ui52')); return; }
      if (slots.length > 60) { toast(window.t('ui53')); return; }
      if (slots.some(x => x.start && x.end && x.end < x.start)) { toast(window.t('endBeforeStart')); return; }
      if (slots.length > 1 && !await confirmBox({ title: window.t('createMany',{count:slots.length}), text: window.t('createManyInfo',{start:dayLabel(slots[0].date),end:dayLabel(slots[slots.length - 1].date)}), ok: '建立', danger: false })) return;
    }
    if (!isNew && v('start') && v('end') && v('end') < v('start')) { toast(window.t('endBeforeStart')); return; }
    const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = window.t('ui54');
    let r;
    try {
      if (isNew) {
        r = await api('createSessions', { teamId: TEAM.team.id, ses: base, slots });
        SUB = r.ids.length === 1 ? r.ids[0] : '';
        toast(r.ids.length === 1 ? window.t('ui55') : `已建立 ${r.ids.length} 個時段`);
      } else { r = await api('updateSession', { teamId: TEAM.team.id, sessionId: s.id, ses: { ...base, date: v('date'), start: v('start'), end: v('end') } }); toast(window.t('ui56')); }
      TAB = 'rec'; await applyTeam(r, false, true);
    } catch (err) { toast(err.message); btn.disabled = false; btn.textContent = isNew ? window.t('newSession') : window.t('save'); }
  };
}

/* ================= 一個開展時段：我的計數＋記名卡片 ================= */
function renderSession(s) {
  const me = TEAM.me.userId, part = partOf(s, me), st = sesState(s), editable = canEditSes(s);
  const scol = sesColorOf(s);
  const head = `<section class="panel ses-head ${scol ? 'colored' : ''}" id="ses-head" ${scol ? `style="--sc:${scol.c}"` : ''}>
    <div class="ph-row">${scol ? `<span class="state cat">${sessionColorLabel(scol)}</span>` : ''}<span class="state s-${{ 進行中: 'on', 今天: 'on', 即將: 'soon', 已結束: 'end' }[st] || 'end'}">${sessionStateLabel(st)}</span>${tools(`sesinfo:${s.id}`, 'ses-head', `${sesName(s)}-時段`)}</div>
    <h2 class="ses-title">${esc(sesName(s))}</h2>
    <p class="ses-when">${esc(sesLabel(s))}</p>
    ${s.note ? `<p class="ses-note">${esc(s.note)}</p>` : ''}
    <p class="ses-people"><span>${window.t('createdBy',{name:esc(s.creator)})}</span><span>${window.t('participantList',{count:s.parts.length,names:s.parts.map(p => esc(p.name)).join('、') || '—'})}</span></p>
    <div class="act-row no-shot">
      <button class="btn plain small" type="button" data-act="sendSes" data-id="${esc(s.id)}">${ICON.send} ${t('inviteTeammates')}</button>
      <button class="btn plain small" type="button" data-act="toSum" data-id="${esc(s.id)}">${t('sessionSummary')} ›</button>
      ${editable ? `<button class="btn plain small" type="button" data-act="editSes" data-id="${esc(s.id)}">${t('edit')}</button><button class="btn cancel small" type="button" data-act="delSes" data-id="${esc(s.id)}">${t('deleteSession')}</button>` : ''}
    </div></section>`;
  if (!part) return `${subbar(window.t('records'), '', 'backRec')}${head}
    <div class="join-box"><p>${window.t('ui28')}</p><button class="btn send" type="button" id="join-ses" data-act="joinSes" data-id="${esc(s.id)}">${window.t('ui29')}</button></div>
    ${TEAM.cards.some(c => c.sessionId === s.id && EDIT[c.id]) ? `<section class="panel"><div class="pcards">${TEAM.cards.filter(c => c.sessionId === s.id && EDIT[c.id]).map(c => cardEditHtml(c.id, EDIT[c.id])).join('')}</div></section>` : ''}`;
  const mine = cardsIn(s.id, me), missing = ITEMS.filter(x => !s.items.includes(x.k));
  const editing = Object.entries(EDIT).filter(([k, d]) => k.startsWith('new') && d.sessionId === s.id);
  // 從代禱牆或彙整按「編輯」別人記的卡片：也要在這裡打開編輯框，不然會看不到又卡住
  const others = TEAM.cards.filter(c => c.sessionId === s.id && c.ownerId !== me && EDIT[c.id]);
  return `${subbar(window.t('records'), '', 'backRec')}${head}${gospelCard(true)}
    <section class="panel" id="my-rec">
      <div class="sec-h"><h2>${t('myCounts')}</h2>${tools(`rec:${s.id}`, 'my-rec', `${sesName(s)}-${TEAM.me.name}`)}</div>
      <p class="shot-only shot-cap">${esc(TEAM.me.name)}・${esc(sesLabel(s))}</p>
      <div class="counters" id="counters">${s.items.map(k => counterHtml(s, part, k, editable)).join('')}</div>
      ${editable && missing.length ? `<div class="add-items no-shot"><span>${window.t('ui27')}</span>${missing.map(x => `<button class="chip" type="button" data-act="addItem" data-k="${x.k}">+ ${window.t(`count_${x.k}`)}</button>`).join('')}</div>` : ''}
      <p class="cnt-state no-shot" id="cnt-state" aria-live="polite">${CNT.msg || t('autoSaveCounts')}</p>
      <div class="sec-h cards-h"><h2>${t('contactCards')}<span class="n">${mine.length}</span></h2>${mine.some(c => c.name) ? `<span class="pray-btns">${prayPickBtn(mine.filter(c => c.name).map(c => c.id))}${prayBtn(mine.filter(c => c.name).map(c => c.id), t('allToPrayCard'))}</span>` : ''}</div>
      <div class="pcards" id="my-cards">${mine.map(c => EDIT[c.id] ? cardEditHtml(c.id, EDIT[c.id]) : cardHtml(c)).join('')}${others.map(c => cardEditHtml(c.id, EDIT[c.id])).join('')}${editing.map(([k, d]) => cardEditHtml(k, d)).join('')}
        ${!mine.length && !editing.length && !others.length ? `<p class="muted empty-cards">${window.t('ui25')}</p>` : ''}</div>
      <button class="btn plain add-card no-shot" type="button" id="new-card" data-act="newCard" data-id="${esc(s.id)}">${ICON.plus} ${t('newCard')}</button>
    </section>
    <p class="leave"><a href="#" data-act="leaveSes" data-id="${esc(s.id)}">${window.t('ui26')}</a></p>`;
}
function counterHtml(s, part, k, editable) {
  const x = ITEM[k], v = countOf(s, part, k), cards = k === 'valid' ? cardsIn(s.id, part.userId).length : 0;
  return `<div class="counter" data-k="${k}">
    <div class="c-top"><span>${t(`count_${k}`)}</span>${editable ? `<button class="c-x no-shot" type="button" data-act="rmItem" data-k="${k}" aria-label="${t('removeCount', {item: t(`count_${k}`)})}">×</button>` : ''}</div>
    <div class="c-row"><button class="c-btn no-shot" type="button" data-act="dec" data-k="${k}" aria-label="${t('decreaseCount', {item: t(`count_${k}`)})}">${ICON.minus}</button>
      <input class="c-num" inputmode="numeric" pattern="[0-9]*" data-cnt="${k}" value="${v}" aria-label="${t(`count_${k}`)}">
      <button class="c-btn plus no-shot" type="button" data-act="inc" data-k="${k}" aria-label="${t('increaseCount', {item: t(`count_${k}`)})}">${ICON.plus}</button></div>
    <small>${k === 'valid' ? t('recordedCards', {count: cards}) : t(x.unit === '戶' ? 'householdsUnit' : x.unit === '張' ? 'copiesUnit' : 'peopleUnit')}</small></div>`;
}

/* ---------- 計數自動儲存 ----------
   一次只送一筆、照順序送（不會因為網路快慢讓舊數字蓋掉新數字）；每筆有操作代碼，網路斷掉重送時後端只算一次。
   還沒送成功的數字留在 CNT.queue，重新整理資料時先蓋回畫面，連線恢復或再按一次數字就重送。 */
const CNT = { timer: 0, sid: '', msg: '', queue: {}, running: false };
const countQKey = (teamId, sessionId) => teamId + '|' + sessionId;
const countOp = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));
/** 還沒送成功的計數：重新抓到的整隊資料先蓋回自己的數字 */
function overlayCounts() {
  if (!TEAM || !TEAM.me) return;
  Object.values(CNT.queue).filter(q => q.teamId === TEAM.team.id && q.uid === TEAM.me.userId).forEach(q => {
    const s = TEAM.sessions.find(x => x.id === q.sessionId); if (!s) return;
    const p = partOf(s, q.uid);
    if (p) p.counts = { ...q.counts }; else s.parts.push({ userId: q.uid, name: TEAM.me.name, counts: { ...q.counts } });
  });
}
/** 退出時段、刪除時段或開展隊時：丟掉還沒送出的計數，免得之後重送又把人加回去 */
function dropCounts(match) { Object.keys(CNT.queue).forEach(k => { if (match(CNT.queue[k])) delete CNT.queue[k]; }); }
function setCount(k, val) {
  const s = sesById(SUB), p = partOf(s, TEAM.me.userId);
  const cards = k === 'valid' ? cardsIn(s.id, p.userId).length : 0;
  if (String(val).trim() !== '' && !/^\d+$/.test(String(val).trim())) { toast(window.t('countNumberOnly')); renderTeam(true); return; } // 打錯字不要默默變成 0
  let v = Math.max(0, Math.min(99999, Math.floor(+val || 0)));
  if (k === 'valid' && v < cards) { v = cards; toast(window.t('countMin', {count: cards})); }
  p.counts = { ...p.counts, [k]: v };
  const inp = document.querySelector(`[data-cnt="${k}"]`); if (inp) inp.value = v;
  CNT.sid = s.id;
  stateMsg(window.t('ui61'));
  clearTimeout(CNT.timer);
  CNT.timer = setTimeout(flushCounts, 700);
}
function stateMsg(m) { CNT.msg = m; const el = $('cnt-state'); if (el) el.textContent = m; }
function flushCounts(opt) {
  if (CNT.timer) {
    clearTimeout(CNT.timer); CNT.timer = 0;
    const s = TEAM && sesById(CNT.sid), p = s && partOf(s, TEAM.me.userId);
    if (p) CNT.queue[countQKey(TEAM.team.id, s.id)] = { teamId: TEAM.team.id, sessionId: s.id, uid: TEAM.me.userId, counts: { ...p.counts }, operation: countOp() };
  }
  return sendCounts(opt);
}
async function sendCounts(opt) {
  if (CNT.running) return;
  CNT.running = true;
  try {
    for (let k = Object.keys(CNT.queue)[0]; k; k = Object.keys(CNT.queue)[0]) {
      const q = CNT.queue[k];
      const uid = (TEAM && TEAM.me && TEAM.me.userId) || (ME && ME.userId) || '';
      if (!uid) return; // 還不知道是誰登入：先不送
      if (q.uid !== uid) { delete CNT.queue[k]; continue; } // 換了帳號就不送別人的
      try { await api('saveCounts', { teamId: q.teamId, sessionId: q.sessionId, counts: q.counts, operation: q.operation }, opt); }
      catch (e) {
        if (/找不到這個開展時段|找不到這個開展隊|^(Session|Team) not found|NOT_MEMBER/.test(String(e && e.message)) && CNT.queue[k] === q) delete CNT.queue[k];
        stateMsg(window.t('countFailed', {message:e.message})); return;
      }
      if (CNT.queue[k] === q) delete CNT.queue[k]; // 送出途中又改了數字：留著下一圈送新的
      delete CACHE[ckey('team', { teamId: q.teamId })]; saveCache();
    }
    const t = now(); stateMsg(window.t('countSaved', {time: `${pad(t.getHours())}:${pad(t.getMinutes())}`}));
  } finally { CNT.running = false; }
}
addEventListener('pagehide', () => flushCounts({ keepalive: true }));
addEventListener('online', () => flushCounts());

/* ================= 記名卡片 ================= */
const blankCard = sid => ({ sessionId: sid, name: '', gender: '', age: '', phone: '', lineId: '', address: '', open: '', photos: [], fu: false, jia: false, pai: false, qu: false, urgent: false, note: '' });
const cardTags = c => [c.gender, c.age].filter(Boolean).map(x => `<span class="tag">${esc(choiceLabel(x))}</span>`).join('') + (c.open ? `<span class="tag open-${c.open}">${esc(choiceLabel(openLabel(c.open)))}</span>` : '');
function cardHtml(c, opt = {}) {
  const s = sesById(c.sessionId) || {}, can = c.canEdit && !opt.readonly, sheetCan = c.canEdit && opt.readonly;
  const info = [[window.t('phone'), c.phone ? `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}">${esc(c.phone)}</a>` : ''], ['LINE ID', esc(c.lineId)], [window.t('address'), esc(c.address)], [window.t('noteOptional'), esc(c.note)]].filter(x => x[1]);
  return `<article class="pcard ${c.urgent ? 'urgent' : ''}" id="card-${esc(c.id)}">
    <div class="pc-head">${c.photos && c.photos.length ? `<img class="pc-avatar" src="${esc(c.photos[0])}" alt="${window.t('photoAlt', {name:esc(c.name)})}" loading="lazy" decoding="async" crossorigin="anonymous">` : ''}<div class="pc-name"><b>${esc(c.name) || `<span class="muted">${window.t('unnamed')}</span>`}</b>${c.urgent ? `<span class="urgent-mark">${ICON.star}${window.t('urgent')}</span>` : ''}<div class="tags">${cardTags(c)}</div></div>
      ${tools(`card:${c.id}`, `card-${c.id}`, `${c.name || '記名卡片'}`)}</div>
    <div class="pc-flags">${FLAGS.map(f => `<button class="flag" type="button" style="--fc:${f.color}" aria-pressed="${!!c[f.k]}" ${can ? `data-act="flag" data-id="${esc(c.id)}" data-k="${f.k}"` : 'disabled'} title="${choiceLabel(f.label)}">${flagShort(f)}</button>`).join('')}
      <button class="flag star" type="button" aria-pressed="${!!c.urgent}" ${can ? `data-act="flag" data-id="${esc(c.id)}" data-k="urgent"` : 'disabled'}>${ICON.star}<span>${window.t('ui30')}</span></button></div>
    ${info.length ? `<dl class="pc-info">${info.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
    ${c.hidden ? `<p class="muted small">${window.t('ui31')}</p>` : ''}
    ${c.photos && c.photos.length > 1 ? `<div class="pc-photos">${c.photos.slice(1).map(u => `<img src="${esc(u)}" alt="${window.t('photoAlt', {name:esc(c.name)})}" loading="lazy" decoding="async" crossorigin="anonymous">`).join('')}</div>` : ''}
    <div class="pc-foot"><span>${window.t('outreachWorker')} ${esc(c.owner)}${opt.showSes && s.date ? `・${esc(dayLabel(s.date))} ${esc(s.place || '')}` : ''}</span>
      ${c.name || can || sheetCan ? `<span class="pc-acts no-shot">${c.name ? prayBtn([c.id], t('toPrayCard')) : ''}${can || sheetCan ? `<button class="pc-btn" type="button" data-act="${sheetCan ? 'editCardGo' : 'editCard'}" data-id="${esc(c.id)}">${ICON.edit}${window.t('edit')}</button><button class="pc-btn danger" type="button" data-act="delCard" data-id="${esc(c.id)}">${ICON.trash}${window.t('ui33')}</button>` : ''}</span>` : ''}</div>
  </article>`;
}
function cardEditHtml(key, d) {
  const isNew = key.startsWith('new');
  const sel = (f, list, label) => `<label class="field"><span>${label}</span><select class="inp" data-f="${f}"><option value="">—</option>${list.map(o => { const v = o.v || o, l = o.label || o; return `<option value="${esc(v)}" ${d[f] === v ? 'selected' : ''}>${esc(choiceLabel(l))}</option>`; }).join('')}</select></label>`;
  return `<article class="pcard editing${d.hidden ? ' hidden-c' : ''}" id="card-${esc(key)}" data-key="${esc(key)}">
    <p class="pc-edit-h">${t(isNew ? 'newContact' : 'editContact')}<small>${t('allOptional')}</small></p>${d.hidden ? `<p class="help">${window.t('hiddenContactsKept')}</p>` : ''}
    <label class="field"><span>${t('name')}</span><input data-f="name" maxlength="30" value="${esc(d.name)}"></label>
    <div class="row2">${sel('gender', GENDERS, t('gender'))}${sel('age', AGES, t('age'))}</div>
    <div class="row2 ct"><label class="field"><span>${t('phone')}</span><input data-f="phone" type="tel" inputmode="tel" maxlength="30" value="${esc(d.phone)}"></label>
      <label class="field"><span>LINE ID</span><input data-f="lineId" maxlength="40" autocapitalize="off" value="${esc(d.lineId)}"></label></div>
    <label class="field ct"><span>${t('address')}</span><input data-f="address" maxlength="120" value="${esc(d.address)}"></label>
    ${sel('open', OPENS, t('openness'))}
    <div class="field ct"><span>${t('photos')}</span><div class="photos">${(d.photos || []).map((u, i) => `<div class="ph"><img src="${esc(u)}" alt=""><button type="button" data-act="rmPhoto" data-key="${esc(key)}" data-i="${i}" aria-label="${t('removePhoto')}">×</button></div>`).join('')}
      ${(d.photos || []).length < 3 ? `<label class="ph add" aria-label="${t('uploadPhoto')}">${ICON.image}<span>${t('photoAdd')}</span><input type="file" accept="image/*" data-photo="${esc(key)}" hidden></label>` : ''}</div><p class="help" id="ph-st-${esc(key)}">${(d.photos || []).length ? '' : t('photoHelp')}</p></div>
    <div class="field"><span>${t('contactStatus')}</span><div class="pc-flags">${FLAGS.map(f => `<button class="flag" type="button" style="--fc:${f.color}" aria-pressed="${!!d[f.k]}" data-act="flagDraft" data-key="${esc(key)}" data-k="${f.k}">${choiceLabel(f.label)}</button>`).join('')}</div></div>
    <div class="pc-flags"><button class="flag star" type="button" aria-pressed="${!!d.urgent}" data-act="flagDraft" data-key="${esc(key)}" data-k="urgent">${ICON.star}<span>${t('urgentHelp')}</span></button></div>
    <label class="field ct"><span>${t('noteOptional')}</span><textarea data-f="note" maxlength="300" rows="2">${esc(d.note)}</textarea></label>
    <div class="btn-row"><button class="btn plain" type="button" data-act="cancelCard" data-key="${esc(key)}">${t('cancel')}</button><button class="btn send" type="button" data-act="saveCard" data-key="${esc(key)}">${t('save')}</button></div>
  </article>`;
}
/** 把輸入框的內容收回草稿（重畫畫面前呼叫，才不會弄丟正在打的字） */
function syncDrafts() {
  $$('.pcard.editing').forEach(el => {
    const d = EDIT[el.dataset.key]; if (!d) return;
    el.querySelectorAll('[data-f]').forEach(i => { d[i.dataset.f] = i.value.trim(); });
  });
}
function rerenderCard(key) {
  syncDrafts();
  const el = $(`card-${key}`); if (!el) return renderTeam(true);
  const c = TEAM.cards.find(x => x.id === key);
  el.outerHTML = EDIT[key] ? cardEditHtml(key, EDIT[key]) : c ? cardHtml(c, { showSes: TAB !== 'rec' }) : '';
}
async function uploadPhoto(inp) {
  const key = inp.dataset.photo, file = (inp.files || [])[0], d = EDIT[key];
  inp.value = '';
  if (!file || !d) return;
  const st = $(`ph-st-${key}`); if (st) st.textContent = window.t('ui57');
  try {
    const dataUrl = await shrinkImage(file, 1080, 0.8); // 上傳前先壓縮（長邊 1080px），省流量也省雲端空間
    syncDrafts();
    d.photos = [...(d.photos || []), (await api('uploadImage', { data: dataUrl, mime: 'image/jpeg' })).url].slice(0, 3);
    rerenderCard(key);
  } catch (e) { if (st) st.textContent = ''; toast(window.t('ui58') + e.message); }
}
function shrinkImage(file, maxW, quality) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxW / img.naturalWidth);
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error(window.t('ui59')));
    img.src = URL.createObjectURL(file);
  });
}
async function saveCardDraft(key, btn) {
  syncDrafts();
  const d = EDIT[key];
  const card = { ...d, id: key.startsWith('new') ? '' : key };
  const filled = ['name', 'gender', 'age', 'phone', 'lineId', 'address', 'open', 'note'].some(f => card[f]) || (card.photos || []).length || card.hidden; // 隱藏的聯絡資料由後端保留
  if (!filled) { toast(window.t('ui60')); return; }
  btn.disabled = true; btn.textContent = window.t('ui61');
  try {
    const r = await api('saveCard', { teamId: TEAM.team.id, card });
    const i = TEAM.cards.findIndex(x => x.id === r.card.id);
    const saved = { ...r.card, canEdit: true, owner: r.card.owner || TEAM.me.name }; // 剛存好的卡片：建立者可以繼續編輯、刪除
    if (i >= 0) TEAM.cards[i] = { ...TEAM.cards[i], ...saved }; else TEAM.cards.push(saved);
    cachePut('team', { teamId: TEAM.team.id }, TEAM);
    const s = sesById(r.card.sessionId);
    if (s && !partOf(s, TEAM.me.userId)) s.parts.push({ userId: TEAM.me.userId, name: TEAM.me.name, counts: {} });
    delete EDIT[key];
    toast(window.t('ui62'));
    renderTeam(true);
  } catch (e) { toast(e.message); btn.disabled = false; btn.textContent = window.t('ui63'); }
}


/* ================= 開展時段 → 「LINE簡易活動登記建立平台」的認領表 =================
   勾選近期的開展時段，帶到活動登記平台變成「認領表模式」的新活動草稿（每個時段一題，大家在底下填名字） */
const SIGNUP_LIFF = '2012412693-a7phfbWa';
const b64uJson = o => { const b = new TextEncoder().encode(JSON.stringify(o)); let s = ''; b.forEach(x => s += String.fromCharCode(x)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64uJson = c => { const s = atob(String(c).replace(/-/g, '+').replace(/_/g, '/')); return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, ch => ch.charCodeAt(0)))); };
/** 認領表上每個時段的文字，例如「12/12（六）11:00-12:00 東海大學-路思易」 */
function slotText(s) {
  const d = parseYmd(s.date);
  const day = d ? `${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）` : '';
  const time = s.start ? `${s.start}${s.end ? '-' + s.end : ''}` : '';
  const where = [s.place, s.title && s.title !== s.place ? s.title : ''].filter(Boolean).join(' ');
  return `${day}${time} ${where}`.trim();
}
function claimFormFlow() {
  const today = ymd(now());
  const list = TEAM.sessions.filter(s => s.date >= today).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))).slice(0, 40);
  NAV++; setNav(TAB);
  view(`<div class="team-wrap" style="${themeVars(themeOf(TEAM.team))}">${subbar(window.t('ui37'), t('claimFormTitle'), 'backRec')}
    <form class="panel" id="cf-form" autocomplete="off">
      <p class="muted small">${t('claimFormHelp')}</p>
      ${list.length ? `<div class="cf-list">${list.map((s, i) => `<label class="check cf-item"><input type="checkbox" name="ses" value="${esc(s.id)}" ${i < 5 ? 'checked' : ''}><span><b>${esc(dayLabel(s.date))} ${esc(timeRange(s))}</b><small>${esc([s.place, s.title && s.title !== s.place ? s.title : ''].filter(Boolean).join('・') || sesName(s))}</small>${s.parts.length ? `<small class="cf-names">${t('claimFormHave', { names: esc(s.parts.map(p => p.name).join('、')) })}</small>` : ''}</span></label>`).join('')}</div>` : `<p class="muted">${t('claimFormNone')}</p>`}
      <label class="field"><span>${t('claimFormEvTitle')}</span><input name="title" maxlength="60" value="${esc(TEAM.team.title + t('claimFormSuffix'))}"></label>
      <label class="field"><span>${t('claimFormDesc')}</span><textarea name="desc" maxlength="300">${esc(t('claimFormDescDefault'))}</textarea></label>
      ${list.some(s => s.parts.length) ? `<label class="check cf-pre"><input type="checkbox" name="pre" checked><span><b>${t('claimFormPre')}</b><small>${t('claimFormPreHelp')}</small></span></label>` : ''}
      ${list.length ? `<button class="btn send" type="submit" id="cf-go"></button>` : ''}
    </form></div>`);
  const f = $('cf-form'), go = $('cf-go');
  const picked = () => [...f.querySelectorAll('[name=ses]:checked')].map(x => x.value);
  const sync = () => { if (go) go.textContent = window.t('claimFormGo', { n: picked().length }); };
  f.onchange = e => { if (e.target.name === 'ses' && picked().length > 10) { e.target.checked = false; toast(t('claimFormMax')); } sync(); };
  sync();
  f.onsubmit = e => {
    e.preventDefault();
    const ids = picked(); if (!ids.length) return toast(t('claimFormPickOne'));
    const ses = list.filter(s => ids.includes(s.id));
    const first = ses[0], last = ses[ses.length - 1];
    const dt = (d, tm) => d ? `${d}T${tm || '00:00'}` : '';
    const join = TEAM.team.code && TEAM.team.open ? `\n${t('claimFormJoinLine')}https://liff.line.me/${LIFF_ID}?join=${TEAM.team.code}` : '';
    // 已在時段裡的隊員：[名字, LINE userId, [時段序號...]]，活動登記平台發送時先列在接龍上
    const pre = new Map();
    if (f.elements.pre && f.elements.pre.checked) ses.forEach((s, i) => s.parts.forEach(p => { const k = p.userId || p.name; if (!pre.has(k)) pre.set(k, [String(p.name || '').slice(0, 40), p.userId || '', []]); pre.get(k)[2].push(i); }));
    const data = { title: f.elements.title.value.trim(), desc: (f.elements.desc.value.trim() + join).trim(), place: '', slots: ses.map(slotText),
      start: dt(first.date, first.start), end: dt(last.date, last.end || last.start), pre: [...pre.values()].filter(x => x[0]).slice(0, 80) };
    const url = `https://liff.line.me/${SIGNUP_LIFF}?prefill=${b64uJson(data)}`;
    if (DEMO) { console.log(url); return toast(window.t('claimFormGo', { n: ses.length })); }
    if (inClient()) location.href = url; else window.open(url, '_blank', 'noopener');
  };
}
