/* ================= 開展隊時間表：跟 Full-time 一樣的週時間表，全隊共用一張 =================
   一週七天、每格 30 分鐘（5:30～23:30），分類 P 個人追求、H 家聚會、C 事奉交通、M 聚會、S 處理事務、G 傳福音、R 休息。
   一人改，其他人 20 秒內自動更新（和出訪享受材料同一個輪詢）。編輯權限：只有隊長（預設）或人人都可以，隊長切換。
   「同步到我的 Full-time」：拿自己的同步碼打開 Full-time，之後 Full-time 聯網就自動更新（單向）。 */
const FT_URL = 'https://full-time-growing.pages.dev/';
const TT_CATS = [
  { id: 'spiritual', code: 'P', zh: '個人追求', en: 'Personal pursuit', color: '#6AAF55' },
  { id: 'shepherding', code: 'H', zh: '家聚會', en: 'Home meeting', color: '#8E7CC3' },
  { id: 'cat-fellowship', code: 'C', zh: '事奉交通', en: 'Service fellowship', color: '#E8913F' },
  { id: 'meeting', code: 'M', zh: '聚會', en: 'Meeting', color: '#5B9BD5' },
  { id: 'life', code: 'S', zh: '處理事務', en: 'Errands', color: '#8F8F8F' },
  { id: 'gospel', code: 'G', zh: '傳福音', en: 'Gospel', color: '#E0B000' },
  { id: 'rest', code: 'R', zh: '休息', en: 'Rest', color: '#5E9BA6' },
];
const TT_SLOTS = 36;
Object.assign(ICON, {
  cal: svg('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 13h3M14 13h3M7 17h3"/>'),
  sync: svg('<path d="M21 12a9 9 0 0 1-15.5 6.2M3 12A9 9 0 0 1 18.5 5.8"/><path d="M18 2v4h-4M6 22v-4h4"/>'),
});
let TT = null, TT_WEEK = '', TT_DAY = 0, TT_VIEW = 'day', TT_TID = '';
const ttCat = id => TT_CATS.find(c => c.id === id) || TT_CATS[5];
const ttCatName = c => LANG === 'en' ? c.en : c.zh;
const ttTime = slot => { const m = 330 + slot * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const ttYmd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ttDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
function ttMonday(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ttYmd(x); }
const ttAddDays = (s, n) => { const d = ttDate(s); d.setDate(d.getDate() + n); return ttYmd(d); };
const ttMd = s => { const d = ttDate(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
const ttDayNames = () => LANG === 'en' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', "Lord's Day"] : ['一', '二', '三', '四', '五', '六', '主日'];
const ttDayShort = () => LANG === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'LD'] : ['一', '二', '三', '四', '五', '六', '主日'];
const ttWeekBlocks = () => (TT ? TT.blocks : []).filter(b => b.week === TT_WEEK);

/** 時間表改到開展時段（建立、改時間、刪除）：背景重新讀整隊資料，開展紀錄頁的時段列表跟著更新 */
async function ttTeamRefresh(r) {
  if (r && r.note) toast(r.note);
  if (r && r.kept) toast(window.t('ttKept', { n: r.kept }));
  if (!r || !r.sesChanged || !TEAM) return;
  try { const x = await api('team', { teamId: TEAM.team.id }); cachePut('team', { teamId: TEAM.team.id }, x); TEAM = x; } catch (e) {}
}
const ttSesOf = b => (b.sids || []).map(id => (TEAM.sessions || []).find(x => x.id === id)).filter(Boolean);
/** 開展紀錄頁上的入口 */
function ttBtn() {
  return `<button class="tt-btn" type="button" data-act="tt"><span class="tt-ic" aria-hidden="true">${ICON.cal}</span><span class="tt-tx"><b>${window.t('ttTitle')}</b><small>${window.t('ttSub')}</small></span><span class="tt-go" aria-hidden="true">›</span></button>`;
}
async function ttOpen() {
  if (!TT || TT_TID !== TEAM.team.id) {
    TT_TID = TEAM.team.id; TT = null;
    const today = new Date(), start = TEAM.team.start ? ttDate(TEAM.team.start) : null;
    TT_WEEK = ttMonday(start && start > today ? start : today);
    TT_DAY = start && start > today ? (start.getDay() + 6) % 7 : (today.getDay() + 6) % 7;
  }
  ttFlow();
  try { const r = await api('ttList', { teamId: TEAM.team.id }); if (TEAM && TEAM.team.id === TT_TID) { TT = r.tt; if (PAGE === 'tt' && !document.querySelector('.modal')) ttFlow(true); } }
  catch (e) { toast(e.message); }
}
function ttFlow(keepScroll) {
  NAV++; setNav(TAB);
  const names = ttDayNames(), list = ttWeekBlocks(), can = TT && TT.canEdit, lead = TEAM.me.perms.manage || TEAM.team.ownerId === TEAM.me.userId;
  const days = names.map((n, i) => { const date = ttAddDays(TT_WEEK, i), cnt = list.filter(b => b.day === i).length;
    return `<button type="button" class="${TT_DAY === i ? 'on' : ''}" data-act="ttDay" data-d="${i}"><b>${esc(LANG === 'en' ? ttDayShort()[i] : n)}</b><small>${ttMd(date)}</small>${cnt ? `<i>${cnt}</i>` : ''}</button>`; }).join('');
  const modeLine = !TT ? '' : lead
    ? `<label class="tt-mode"><span>${window.t('ttModeLabel')}</span><select data-tt-mode aria-label="${window.t('ttModeLabel')}"><option value="lead"${TT.mode === 'lead' ? ' selected' : ''}>${window.t('ttModeLead')}</option><option value="all"${TT.mode === 'all' ? ' selected' : ''}>${window.t('ttModeAll')}</option></select></label>`
    : `<p class="muted small tt-mode">${window.t(TT.mode === 'all' ? 'ttModeAllNote' : 'ttModeLeadNote')}</p>`;
  view(`<div class="team-wrap" style="${themeVars(themeOf(TEAM.team))}">${subbar(window.t('ui37'), window.t('ttTitle'), 'backRec')}
    <div class="panel tt">
      <div class="tt-week"><button type="button" class="tt-nav" data-act="ttWeek" data-n="-1" aria-label="${window.t('ttPrevWeek')}">‹</button>
        <div class="tt-wk"><b>${ttMd(TT_WEEK)}～${ttMd(ttAddDays(TT_WEEK, 6))}</b>${TT_WEEK !== ttMonday(new Date()) ? `<button type="button" class="link-btn" data-act="ttToday">${window.t('ttThisWeek')}</button>` : `<small>${window.t('ttThisWeek')}</small>`}</div>
        <button type="button" class="tt-nav" data-act="ttWeek" data-n="1" aria-label="${window.t('ttNextWeek')}">›</button></div>
      ${modeLine}
      <div class="seg tt-views"><button type="button" class="${TT_VIEW === 'day' ? 'on' : ''}" aria-selected="${TT_VIEW === 'day'}" data-act="ttView" data-v="day">${window.t('ttDayView')}</button><button type="button" class="${TT_VIEW === 'week' ? 'on' : ''}" aria-selected="${TT_VIEW === 'week'}" data-act="ttView" data-v="week">${window.t('ttWeekView')}</button></div>
      ${!TT ? `<div class="tt-load">${loading()}</div>` : TT_VIEW === 'day' ? `<div class="tt-days">${days}</div>${ttDayHtml(list.filter(b => b.day === TT_DAY), can)}` : ttWeekHtml(list, can)}
      <div class="tt-tools">
        <button type="button" class="btn send tt-ft" data-act="ttSync">${ICON.sync}<span>${window.t('ttSyncFt')}</span></button>
        <p class="muted small">${window.t('ttSyncHelp')}</p>
        ${TT ? `<div class="btn-row">${can ? `<button type="button" class="btn plain" data-act="ttCopy">${window.t('ttCopyNext')}</button>` : ''}<button type="button" class="btn plain" data-act="shot" data-id="tt-shot" data-name="${esc(TEAM.team.title)}-${window.t('ttTitle')}-${TT_WEEK}"><span>${window.t('ttSaveImg')}</span></button>${can && list.length ? `<button type="button" class="btn plain danger-t" data-act="ttClear">${window.t('ttClearWeek')}</button>` : ''}</div>` : ''}
      </div>
      <div class="tt-legend">${TT_CATS.map(c => `<span style="--c:${c.color}"><b>${c.code}</b>${esc(ttCatName(c))}</span>`).join('')}</div>
    </div></div>`, keepScroll);
  PAGE = 'tt'; pushBack();
}
/** 每日：從 5:30 排到 23:30，有排的顯示成一塊，空的可以點來新增 */
function ttDayHtml(list, can) {
  const rows = [];
  for (let s = 0; s < TT_SLOTS;) {
    const b = list.find(x => x.start === s);
    if (b) {
      const c = ttCat(b.cat), h = b.end - b.start;
      rows.push(`<button type="button" class="tt-blk" style="--c:${c.color};--h:${h}" data-act="ttEdit" data-id="${esc(b.id)}"><span class="tt-t">${ttTime(b.start)}<br><small>${ttTime(b.end)}</small></span><span class="tt-b"><i>${c.code}</i><b>${esc(b.title)}</b><small>${esc(ttCatName(c))}${(b.sids || []).length ? `<em class="tt-sesb">${window.t('ttSesBadge')}</em>` : ''}</small></span></button>`);
      s = b.end;
    } else {
      rows.push(can ? `<button type="button" class="tt-empty" data-act="ttAdd" data-s="${s}"><span class="tt-t">${ttTime(s)}</span><span class="tt-plus">＋</span></button>` : `<div class="tt-empty"><span class="tt-t">${ttTime(s)}</span></div>`);
      s++;
    }
  }
  return `<div class="tt-dayview" id="tt-shot"><p class="tt-shot-h">${esc(TEAM.team.title)}・${ttMd(ttAddDays(TT_WEEK, TT_DAY))}（${esc(ttDayNames()[TT_DAY])}）</p>${!list.length ? `<p class="muted small tt-none">${window.t(can ? 'ttEmptyCan' : 'ttEmpty')}</p>` : ''}${rows.join('')}</div>`;
}
/** 一週總覽：七欄，和 Full-time 的一週總覽表同一個樣子（每列 30 分鐘） */
function ttWeekHtml(list, can) {
  const covered = {}, cells = [];
  list.forEach(b => { for (let s = b.start + 1; s < b.end; s++) covered[`${b.day}:${s}`] = 1; });
  for (let s = 0; s < TT_SLOTS; s++) {
    let tr = `<tr><th>${s % 2 === 0 ? ttTime(s) : ''}</th>`;
    for (let d = 0; d < 7; d++) {
      if (covered[`${d}:${s}`]) continue;
      const b = list.find(x => x.day === d && x.start === s);
      if (b) { const c = ttCat(b.cat); tr += `<td rowspan="${b.end - b.start}" class="tt-cell" style="--c:${c.color}" data-act="ttEdit" data-id="${esc(b.id)}"><i>${c.code}</i>${(b.sids || []).length ? '<b class="tt-sesdot" aria-hidden="true">●</b>' : ''}${esc(b.title)}</td>`; }
      else tr += can ? `<td class="tt-free" data-act="ttAdd" data-s="${s}" data-d="${d}"></td>` : '<td></td>';
    }
    cells.push(tr + '</tr>');
  }
  const head = ttDayShort().map((n, i) => `<th>${esc(n)}<small>${ttMd(ttAddDays(TT_WEEK, i))}</small></th>`).join('');
  return `<div class="tt-weekwrap"><div class="tt-weekview" id="tt-shot"><p class="tt-shot-h">${esc(TEAM.team.title)}・${ttMd(TT_WEEK)}～${ttMd(ttAddDays(TT_WEEK, 6))}</p><table class="tt-grid"><thead><tr><th></th>${head}</tr></thead><tbody>${cells.join('')}</tbody></table></div></div>`;
}
/** 新增／修改一格 */
function ttEditor(b) {
  const isNew = !b.id, can = TT && TT.canEdit, c = ttCat(b.cat);
  if (!can) { // 只能看：顯示內容
    sheetBox(`<h2>${esc(b.title)}</h2><p class="muted">${esc(ttDayNames()[b.day])} ${ttMd(ttAddDays(b.week, b.day))}・${ttTime(b.start)}～${ttTime(b.end)}</p><p><span class="tt-chip" style="--c:${c.color}"><b>${c.code}</b>${esc(ttCatName(c))}</span></p>${b.by ? `<p class="muted small">${window.t('ttEditedBy', { name: esc(b.by), at: esc(b.at || '') })}</p>` : ''}${ttSesOf(b).map(x => `<button type="button" class="btn send" data-act="ttGoSes" data-id="${esc(x.id)}" style="width:100%;margin-bottom:8px">${window.t('ttGoSes')}${ttSesOf(b).length > 1 ? `：${esc(x.place || x.title || '')}` : ''}</button>`).join('')}<button type="button" class="btn plain" data-close style="width:100%">${window.t('close')}</button>`);
    return;
  }
  const linked = ttSesOf(b), canSes = TEAM.me.perms.session || TEAM.me.perms.manage;
  const opt = (from, to, sel) => Array.from({ length: to - from + 1 }, (_, i) => from + i).map(s => `<option value="${s}"${s === sel ? ' selected' : ''}>${ttTime(s)}</option>`).join('');
  const box = sheetBox(`<form class="tt-form" novalidate><h2>${window.t(isNew ? 'ttAdd' : 'ttEditTitle')}</h2>
    <label class="field"><span>${window.t('ttWhat')}</span><input name="title" maxlength="40" value="${esc(b.title || '')}" placeholder="${window.t('ttWhatPh')}" required></label>
    <div class="field"><span>${window.t('ttCat')}</span><div class="tt-cats">${TT_CATS.map(x => `<label class="tt-chip" style="--c:${x.color}"><input type="radio" name="cat" value="${x.id}"${x.id === c.id ? ' checked' : ''}><b>${x.code}</b>${esc(ttCatName(x))}</label>`).join('')}</div></div>
    <div class="row3"><label class="field"><span>${window.t('ttDayLabel')}</span><select name="day">${ttDayNames().map((n, i) => `<option value="${i}"${i === b.day ? ' selected' : ''}>${esc(n)} ${ttMd(ttAddDays(b.week, i))}</option>`).join('')}</select></label>
      <label class="field"><span>${window.t('ttStart')}</span><select name="start">${opt(0, TT_SLOTS - 1, b.start)}</select></label>
      <label class="field"><span>${window.t('ttEnd')}</span><select name="end">${opt(1, TT_SLOTS, b.end)}</select></label></div>
    ${linked.length ? `<div class="tt-link"><p>${window.t('ttLinked')}</p>${linked.map(x => `<button type="button" class="link-btn" data-act="ttGoSes" data-id="${esc(x.id)}">${esc(sesName(x))} ›</button>`).join('')}<p class="muted small">${window.t(linked.length === 1 ? 'ttLinkedHelp' : 'ttLinkedHelpMany')}</p></div>`
      : canSes ? `<label class="check tt-mk"><input type="checkbox" name="ses"${isNew && c.id === 'gospel' ? ' checked' : ''}><span><b>${window.t('ttMakeSes')}</b><small>${window.t('ttMakeSesHelp')}</small></span></label>` : ''}
    ${b.by ? `<p class="muted small">${window.t('ttEditedBy', { name: esc(b.by), at: esc(b.at || '') })}</p>` : ''}
    <button type="submit" class="btn send" style="width:100%">${window.t('save')}</button>
    <div class="btn-row" style="margin-top:8px">${isNew ? '' : `<button type="button" class="btn plain danger-t" data-act="ttDel" data-id="${esc(b.id)}">${window.t('ttDelete')}</button>`}<button type="button" class="btn plain" data-close>${window.t('cancel')}</button></div></form>`);
  const f = box.querySelector('form');
  if (isNew && f.elements.ses) f.querySelectorAll('input[name=cat]').forEach(x => x.addEventListener('change', () => { f.elements.ses.checked = f.elements.cat.value === 'gospel'; }));
  f.elements.start.addEventListener('change', () => { const s = +f.elements.start.value, e = +f.elements.end.value; if (e <= s) f.elements.end.value = String(Math.min(TT_SLOTS, s + 2)); });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const blk = { id: b.id || '', week: b.week, day: +f.elements.day.value, start: +f.elements.start.value, end: +f.elements.end.value, title: f.elements.title.value.trim(), cat: f.elements.cat.value, ses: !!(f.elements.ses && f.elements.ses.checked) };
    if (!blk.title) { toast(window.t('ttNeedWhat')); f.elements.title.focus(); return; }
    if (blk.end <= blk.start) { toast(window.t('endBeforeStart')); return; }
    const clash = ttWeekBlocks().find(x => x.id !== blk.id && x.day === blk.day && x.start < blk.end && x.end > blk.start);
    if (clash) { toast(window.t('ttOverlap', { name: clash.title })); return; }
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    try { const r = await api('ttSave', { teamId: TEAM.team.id, block: blk }); TT = r.tt; TT_DAY = blk.day; box.remove(); ttFlow(true); toast(window.t(blk.ses && !linked.length && !r.note ? 'ttSavedSes' : 'ttSaved')); ttTeamRefresh(r); }
    catch (err) { toast(err.message); btn.disabled = false; }
  });
  if (isNew) setTimeout(() => f.elements.title.focus(), 50);
}
async function ttLinkOpen() {
  try {
    const r = await api('ttLink', { teamId: TEAM.team.id });
    const url = `${FT_URL}?otFeed=${encodeURIComponent(r.token)}&otName=${encodeURIComponent(TEAM.team.title)}`;
    if (DEMO) { toast(window.t('ttDemoSync')); return; }
    if (inClient()) { await LIFF_READY; liff.openWindow({ url, external: true }); } // 在 LINE 裡用手機瀏覽器打開，才會用到 Full-time 的登入
    else window.open(url, '_blank', 'noopener');
  } catch (e) { toast(e.message); }
}
/** 其他人改了時間表：重新讀，停在時間表頁就更新畫面 */
async function ttRefresh(ver) {
  if (!TEAM || !TT || TT_TID !== TEAM.team.id || (ver && ver === TT.ver)) return;
  try { const r = await api('ttList', { teamId: TEAM.team.id }); if (TEAM && TEAM.team.id === TT_TID) { TT = r.tt; if (PAGE === 'tt' && !document.querySelector('.modal')) ttFlow(true); } } catch (e) {}
}
Object.assign(ACTS, {
  tt: () => { flushCounts && flushCounts(); ttOpen(); },
  ttDay: b => { TT_DAY = +b.dataset.d; ttFlow(true); },
  ttView: b => { TT_VIEW = b.dataset.v; ttFlow(true); },
  ttWeek: b => { TT_WEEK = ttAddDays(TT_WEEK, 7 * +b.dataset.n); ttFlow(true); },
  ttToday: () => { TT_WEEK = ttMonday(new Date()); TT_DAY = (new Date().getDay() + 6) % 7; ttFlow(true); },
  ttAdd: b => { const s = +b.dataset.s, d = b.dataset.d != null ? +b.dataset.d : TT_DAY; const used = ttWeekBlocks().filter(x => x.day === d && x.start > s).map(x => x.start); ttEditor({ week: TT_WEEK, day: d, start: s, end: Math.min(TT_SLOTS, s + 2, ...used), title: '', cat: 'gospel' }); },
  ttEdit: b => { const x = (TT ? TT.blocks : []).find(y => y.id === b.dataset.id); if (x) ttEditor(x); },
  ttDel: async b => {
    const blk = (TT ? TT.blocks : []).find(x => x.id === b.dataset.id), linked = blk && (blk.sids || []).length;
    if (!await confirmBox({ title: window.t('ttDelQ'), text: linked ? window.t('ttDelSesText') : '', ok: window.t('ttDelete') })) return;
    try { const r = await api('ttDelete', { teamId: TEAM.team.id, id: b.dataset.id }); TT = r.tt; $$('.modal').forEach(x => x.remove()); ttFlow(true); ttTeamRefresh(r); } catch (e) { toast(e.message); }
  },
  ttGoSes: b => { $$('.modal').forEach(x => x.remove()); TAB = 'rec'; SUB = b.dataset.id; renderTeam(); },
  ttCopy: async () => {
    const to = ttAddDays(TT_WEEK, 7), has = TT.blocks.some(b => b.week === to);
    if (!ttWeekBlocks().length) { toast(window.t('ttCopyNone')); return; }
    if (!await confirmBox({ title: window.t('ttCopyQ', { from: ttMd(TT_WEEK), to: ttMd(to) }), text: has ? window.t('ttCopyOverwrite') : '', ok: window.t('ttCopyOk'), danger: has })) return;
    try { const r = await api('ttCopyWeek', { teamId: TEAM.team.id, from: TT_WEEK, to }); TT = r.tt; TT_WEEK = to; ttFlow(); toast(window.t('ttCopied')); ttTeamRefresh(r); } catch (e) { toast(e.message); }
  },
  ttClear: async () => {
    if (!await confirmBox({ title: window.t('ttClearQ', { w: `${ttMd(TT_WEEK)}～${ttMd(ttAddDays(TT_WEEK, 6))}` }), text: window.t('ttClearText'), ok: window.t('ttClearWeek') })) return;
    try { const r = await api('ttClearWeek', { teamId: TEAM.team.id, week: TT_WEEK }); TT = r.tt; ttFlow(true); ttTeamRefresh(r); } catch (e) { toast(e.message); }
  },
  ttSync: () => ttLinkOpen(),
});
// 編輯權限下拉選單（change 事件）
document.addEventListener('change', async e => {
  const s = e.target.closest && e.target.closest("select[data-tt-mode]"); if (!s) return;
  try { const r = await api('ttSetMode', { teamId: TEAM.team.id, mode: s.value }); TT = r.tt; ttFlow(true); toast(window.t(s.value === 'all' ? 'ttModeAllSet' : 'ttModeLeadSet')); } catch (err) { toast(err.message); ttFlow(true); }
});

Object.assign(I18N.zh, {
  ttTitle: '開展隊時間表', ttSaved: '已儲存', ttDelete: '刪除', ttSavedSes: '已儲存，也建立了開展時段',
  ttSesBadge: '開展時段', ttGoSes: '前往開展時段', ttLinked: '這一格連著開展時段：', ttLinkedHelp: '在這裏改日期、時間、內容，開展時段會跟著改；開展時段那邊改了，這裏也會跟著改。', ttLinkedHelpMany: '這一格連著好幾個同時間的開展時段；在開展時段那邊改時間，會各自排開。',
  ttMakeSes: '這是開展時段', ttMakeSesHelp: '儲存後自動在開展紀錄建立這個開展時段（你自動加入），之後兩邊的時間會一起改。', ttKept: '有 {n} 個開展時段已經有紀錄，保留在開展紀錄裏。',
  ttDelSesText: '這一格連著開展時段：時段還沒有任何紀錄的會一起刪除；已經有名單卡片或計數的會保留在開展紀錄。', ttSub: '全隊共用的週時間表，可同步到 Full-time', ttPrevWeek: '上一週', ttNextWeek: '下一週', ttThisWeek: '本週',
  ttModeLabel: '誰可以編輯', ttModeLead: '只有隊長', ttModeAll: '人人都可以', ttModeLeadNote: '這份時間表只有隊長可以編輯，你可以查看，也可以同步到自己的 Full-time。', ttModeAllNote: '這份時間表人人都可以編輯，改了全隊會一起更新。',
  ttModeAllSet: '已改成人人都可以編輯', ttModeLeadSet: '已改成只有隊長可以編輯',
  ttDayView: '每日', ttWeekView: '一週總覽', ttEmpty: '這一天還沒有排。', ttEmptyCan: '這一天還沒有排，點時間就可以新增。',
  ttSyncFt: '同步到我的 Full-time', ttSyncHelp: '按一次就好：時間表會放進你 Full-time 的時間表，之後這裏有改，Full-time 聯網時會自動更新。還沒登入 Full-time 的，會先請你登入。',
  ttCopyNext: '複製這週到下週', ttSaveImg: '存圖', ttClearWeek: '清空這週', ttAdd: '新增時段', ttEditTitle: '修改時段',
  ttWhat: '內容', ttWhatPh: '例如：晨興、出訪、交通禱告', ttCat: '分類', ttDayLabel: '哪一天', ttStart: '開始', ttEnd: '結束', ttNeedWhat: '請填寫內容',
  ttOverlap: '和「{name}」的時間重疊了', ttEditedBy: '{name} 最後修改（{at}）', ttDelQ: '刪除這個時段？', ttCopyNone: '這週還沒有排任何時段',
  ttCopyQ: '把 {from} 這週複製到 {to} 那週？', ttCopyOverwrite: '那一週已經排的會先清掉，換成這週的。', ttCopyOk: '複製', ttCopied: '已複製到下週',
  ttClearQ: '清空 {w} 這週？', ttClearText: '這週排的時段會全部刪除，全隊的時間表都會一起清掉。連著的開展時段：還沒有紀錄的一起刪除，已經有紀錄的保留在開展紀錄。', ttDemoSync: '正式版會打開 Full-time，把這份時間表同步到你的時間表',
});
Object.assign(I18N.en, {
  ttTitle: 'Team timetable', ttSaved: 'Saved', ttDelete: 'Delete', ttSavedSes: 'Saved, and the outreach session was created',
  ttSesBadge: 'Outreach session', ttGoSes: 'Open the outreach session', ttLinked: 'This block is linked to an outreach session:', ttLinkedHelp: 'Changing the date, time or content here also changes the session, and changes to the session update this block.', ttLinkedHelpMany: 'This block is linked to several sessions at the same time; changing a session’s time there gives it its own block.',
  ttMakeSes: 'This is an outreach session', ttMakeSesHelp: 'When saved, the session is created in the outreach records (you join it automatically), and later time changes stay in sync on both sides.', ttKept: '{n} outreach session(s) already have records and were kept in the outreach records.',
  ttDelSesText: 'This block is linked to an outreach session: sessions with no records are deleted too; those with contact cards or counts are kept in the outreach records.', ttSub: 'A weekly timetable shared by the team; syncs to Full-time', ttPrevWeek: 'Previous week', ttNextWeek: 'Next week', ttThisWeek: 'This week',
  ttModeLabel: 'Who can edit', ttModeLead: 'Leaders only', ttModeAll: 'Everyone', ttModeLeadNote: 'Only the team leaders can edit this timetable. You can view it and sync it to your Full-time.', ttModeAllNote: 'Everyone can edit this timetable; changes update for the whole team.',
  ttModeAllSet: 'Everyone can now edit', ttModeLeadSet: 'Only leaders can edit now',
  ttDayView: 'Day', ttWeekView: 'Week', ttEmpty: 'Nothing scheduled for this day.', ttEmptyCan: 'Nothing scheduled yet. Tap a time to add.',
  ttSyncFt: 'Sync to my Full-time', ttSyncHelp: 'Tap once: the timetable goes into your Full-time timetable, and later changes here update automatically whenever Full-time is online. You will be asked to sign in to Full-time first if needed.',
  ttCopyNext: 'Copy this week to next week', ttSaveImg: 'Save image', ttClearWeek: 'Clear this week', ttAdd: 'Add a time block', ttEditTitle: 'Edit time block',
  ttWhat: 'What', ttWhatPh: 'e.g. morning revival, visiting, prayer', ttCat: 'Category', ttDayLabel: 'Day', ttStart: 'Start', ttEnd: 'End', ttNeedWhat: 'Please fill in what it is',
  ttOverlap: 'This overlaps “{name}”', ttEditedBy: 'Last edited by {name} ({at})', ttDelQ: 'Delete this time block?', ttCopyNone: 'Nothing scheduled this week yet',
  ttCopyQ: 'Copy the week of {from} to the week of {to}?', ttCopyOverwrite: 'What is already in that week will be replaced.', ttCopyOk: 'Copy', ttCopied: 'Copied to next week',
  ttClearQ: 'Clear the week of {w}?', ttClearText: 'All time blocks this week will be deleted for the whole team. Linked outreach sessions with no records are deleted too; those with records are kept.', ttDemoSync: 'The live version opens Full-time and syncs this timetable to yours',
});
