/* ================= 所有按鈕的動作（用 data-act 統一處理） ================= */
const ACTS = {
  home: () => { flushCounts(); MEM_EDIT = ''; TEAM_EDIT = false; homeFlow(); },
  openTeam: b => teamFlow(b.dataset.id, 'rec', ''),
  newTeam: () => newTeamFlow(),
  mydata: () => myDataFlow(),
  install: () => startInstall(),
  teamInstall: () => startTeamInstall(),
  tour: () => startTour(TOUR_STEPS.filter(s => s.where === whereNow())),
  tab: b => { flushCounts(); syncDrafts(); TAB = b.dataset.k; if (TAB !== 'ses') SUB = TAB === 'rec' ? '' : SUB; MEM_EDIT = ''; TEAM_EDIT = false; renderTeam(); },
  backRec: () => { flushCounts(); TAB = 'rec'; SUB = ''; renderTeam(); },
  openSes: b => { TAB = 'rec'; SUB = b.dataset.id; renderTeam(); },
  toSum: b => { flushCounts(); TAB = 'ses'; SUB = b.dataset.id; renderTeam(); },
  newSes: () => sesFormFlow(null),
  sesFilter: b => { SES_FILTER = b.dataset.k; renderTeam(true); },
  // 「人生的奧秘」網站不能用網址指定語言，它跟著手機語言（或上次在網站選的語言）；英文介面時提醒怎麼切成英文
  openUrl: async b => {
    const url = b.dataset.url || '';
    if (LANG === 'en' && /gospel\.kgbr\.co\.kr/.test(url)) {
      let seen = false; try { seen = !!localStorage.getItem('outreach.gospelEnTip'); } catch (e) {}
      if (!seen) {
        if (!await confirmBox({ title: window.t('gospelEnTitle'), text: window.t('gospelEnTip'), ok: window.t('gospelEnOpen'), danger: false })) return;
        try { localStorage.setItem('outreach.gospelEnTip', '1'); } catch (e) {}
      }
    }
    openUrl(url);
  },
  copyGospel: () => copyText(window.t('gospelText',{url:GOSPEL.share}), '已複製，可以貼給對方'),
  timeMode: b => { TIME24 = b.dataset.v === '1'; try { localStorage.setItem(TIME_KEY, TIME24 ? '1' : '0'); } catch (e) {} redrawTimePicks(); },
  addSlot: () => { readSlots(); const last = SLOTS[SLOTS.length - 1], d = parseYmd(last.date) || now(); SLOTS.push({ date: ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)), start: SLOTS[0].start, end: SLOTS[0].end }); drawSlots(); },
  rmSlot: b => { readSlots(); SLOTS.splice(+b.dataset.i, 1); drawSlots(); },
  repeat: b => { readSlots(); REPEAT.mode = b.dataset.k; if (REPEAT.mode === 'custom' && !REPEAT.days.length) { const d = parseYmd(SLOTS[0].date); if (d) REPEAT.days = [d.getDay()]; } drawSlots(); },
  wday: b => { readSlots(); const d = +b.dataset.d; REPEAT.days = REPEAT.days.includes(d) ? REPEAT.days.filter(x => x !== d) : [...REPEAT.days, d]; drawSlots(); },
  editSes: b => sesFormFlow(sesById(b.dataset.id)),
  delSes: async b => {
    const s = sesById(b.dataset.id), n = cardsIn(s.id).length;
    if (!await confirmBox({ title: `刪除「${sesName(s)}」？`, text: window.t('sessionDeleteInfo',{count:n}), ok: '刪除時段' })) return;
    // 畫面先拿掉，背景再告訴後端；失敗就重抓回來
    const tid = TEAM.team.id; dropCounts(q => q.teamId === tid && q.sessionId === s.id); TEAM.sessions = TEAM.sessions.filter(x => x.id !== s.id); TEAM.cards = TEAM.cards.filter(c => c.sessionId !== s.id); SUB = ''; renderTeam(false); toast('已刪除時段');
    try { const r = await api('deleteSession', { teamId: tid, sessionId: s.id }); if (TEAM && TEAM.team.id === tid) await applyTeam(r, true); } catch (e) { toast(e.message); if (TEAM && TEAM.team.id === tid) reloadTeam(true).catch(() => {}); }
  },
  joinSes: async b => {
    // 先在畫面上加入，馬上可以開始記錄；後端在背景處理，失敗才退回
    const s = sesById(b.dataset.id), me = TEAM.me;
    if (!s || partOf(s, me.userId)) return;
    s.parts.push({ userId: me.userId, name: me.name, counts: {} }); toast('已加入，開始記錄吧'); renderTeam(true);
    try { await api('joinSession', { teamId: TEAM.team.id, sessionId: s.id }); }
    catch (e) { toast(e.message); s.parts = s.parts.filter(p => p.userId !== me.userId); if (!busy()) renderTeam(true); }
  },
  leaveSes: async b => {
    if (cardsIn(b.dataset.id, TEAM.me.userId).length) { toast('你在這個時段還有記名卡片，請先刪除卡片再退出'); return; }
    if (!await confirmBox({ title: '退出這個時段？', text: '你在這個時段記的計數會刪除。', ok: '退出' })) return;
    CNT.timer && clearTimeout(CNT.timer); CNT.timer = 0;
    const tid = TEAM.team.id, s = sesById(b.dataset.id); dropCounts(q => q.teamId === tid && q.sessionId === b.dataset.id); if (s) s.parts = s.parts.filter(p => p.userId !== TEAM.me.userId); SUB = ''; renderTeam(false);
    try { const r = await api('leaveSession', { teamId: tid, sessionId: b.dataset.id }); if (TEAM && TEAM.team.id === tid) await applyTeam(r, true); } catch (e) { toast(e.message); if (TEAM && TEAM.team.id === tid) reloadTeam(true).catch(() => {}); }
  },
  sendSes: b => pickAndSend(sesFlex(sesById(b.dataset.id)), '已發出邀請'),
  sendSum: b => pickAndSend(sumFlex(sesById(b.dataset.id)), '已發到 LINE'),
  inc: b => { const k = b.dataset.k, s = sesById(SUB); setCount(k, countOf(s, partOf(s, TEAM.me.userId), k) + 1); },
  dec: b => { const k = b.dataset.k, s = sesById(SUB); setCount(k, countOf(s, partOf(s, TEAM.me.userId), k) - 1); },
  rmItem: async b => {
    const s = sesById(SUB), k = b.dataset.k;
    if (s.items.length <= 1) { toast('至少要留一個計數項目'); return; }
    if (!await confirmBox({ title: `從這個時段移除「${window.t(`count_${k}`)}」？`, text: '大家都不會再看到、統計這個項目。之後加回來，原本記的數字還在。', ok: '移除' })) return;
    await saveItems(s, s.items.filter(x => x !== k));
  },
  addItem: b => { const s = sesById(SUB); saveItems(s, ITEMS.map(x => x.k).filter(k => s.items.includes(k) || k === b.dataset.k)); },
  newCard: b => { syncDrafts(); const key = 'new' + (++NEWN); EDIT[key] = blankCard(b.dataset.id); renderTeam(true); const el = $(`card-${key}`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.querySelector('input').focus({ preventScroll: true }); } },
  editCard: b => { syncDrafts(); const c = TEAM.cards.find(x => x.id === b.dataset.id); EDIT[c.id] = JSON.parse(JSON.stringify(c)); rerenderCard(c.id); },
  cancelCard: b => { delete EDIT[b.dataset.key]; b.dataset.key.startsWith('new') ? renderTeam(true) : rerenderCard(b.dataset.key); },
  saveCard: b => saveCardDraft(b.dataset.key, b),
  // 代禱牆跳出的卡片上按「編輯」：關掉小視窗，到那個時段的頁面直接打開編輯
  editCardGo: b => {
    const c = TEAM.cards.find(x => x.id === b.dataset.id); if (!c) return;
    document.querySelectorAll('.modal.on').forEach(m => m.remove());
    syncDrafts(); EDIT[c.id] = JSON.parse(JSON.stringify(c)); TAB = 'rec'; SUB = c.sessionId; renderTeam();
    const el = $(`card-${c.id}`); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
  delCard: async b => {
    const c = TEAM.cards.find(x => x.id === b.dataset.id);
    if (!c) return;
    b.closest('.modal.on') && b.closest('.modal.on').remove();
    if (!await confirmBox({ title: `刪除「${c.name || window.t('deleteContactName')}」？`, text: '刪除後無法復原，代禱牆上的名字也會一起移除。', ok: '刪除' })) return;
    try { await api('deleteCard', { teamId: TEAM.team.id, cardId: c.id }); TEAM.cards = TEAM.cards.filter(x => x.id !== c.id); toast('已刪除'); renderTeam(true); } catch (e) { toast(e.message); }
  },
  flag: async b => {
    const c = TEAM.cards.find(x => x.id === b.dataset.id), k = b.dataset.k, old = !!c[k];
    c[k] = !old; rerenderCard(c.id);
    if (TAB !== 'rec') renderTeam(true);
    try { await api('setCardFlags', { teamId: TEAM.team.id, cardId: c.id, flags: { [k]: !old } }); }
    catch (e) { c[k] = old; toast(e.message); renderTeam(true); }
  },
  flagDraft: b => { syncDrafts(); const d = EDIT[b.dataset.key], k = b.dataset.k; d[k] = !d[k]; b.setAttribute('aria-pressed', d[k]); },
  rmPhoto: b => { syncDrafts(); EDIT[b.dataset.key].photos.splice(+b.dataset.i, 1); rerenderCard(b.dataset.key); },
  // 記名名單一鍵加到代禱卡的「馬路」
  toPrayCard: b => {
    const ids = (b.dataset.ids || '').split(',').filter(Boolean);
    const names = [...new Set(ids.map(id => (TEAM.cards.find(c => c.id === id) || {}).name).map(n => String(n || '').trim().slice(0, 20)).filter(Boolean))].slice(0, 60);
    if (!names.length) return toast(t('toPrayCardNone'));
    const url = prayCardUrl(names);
    if (DEMO) { toast(`${t('toPrayCardOpening')}（${names.join('、')}）`); console.log(url); return; }
    toast(t('toPrayCardOpening'));
    if (inClient()) location.href = url; else window.open(url, '_blank', 'noopener');
  },
  // 自己勾選要加到代禱卡「馬路」的人
  pickPray: b => {
    const cards = (b.dataset.ids || '').split(',').map(id => TEAM.cards.find(c => c.id === id)).filter(c => c && c.name);
    if (!cards.length) return toast(t('toPrayCardNone'));
    const quick = [['all', t('selectAll')], ['A', 'A'], ['B', 'B'], ['C', 'C'], ['urgent', t('urgentShort')], ['none', t('selectNone')]]
      .filter(([k]) => ['all', 'none'].includes(k) || cards.some(c => k === 'urgent' ? c.urgent : c.open === k));
    const box = sheetBox(`<h2>${t('pickPrayTitle')}</h2><p class="muted small">${t('toPrayCardHelp')}</p>
      <div class="pp-quick">${quick.map(([k, l]) => `<button type="button" class="chip" data-q="${k}">${esc(l)}</button>`).join('')}</div>
      <div class="pp-list">${cards.map(c => `<label class="pp-row"><input type="checkbox" value="${esc(c.id)}"><span class="pp-nm">${c.urgent ? `<span class="star-s">${ICON.star}</span>` : ''}${esc(c.name)}${FLAGS.filter(f => c[f.k]).map(f => `<i class="fl" style="--fc:${f.color}">${flagCh(f)}</i>`).join('')}</span>${c.open ? `<span class="tag open-${c.open}">${c.open}</span>` : ''}</label>`).join('')}</div>
      <div class="btn-row"><button type="button" class="btn plain" data-close>${t('cancel')}</button><button type="button" class="btn send" id="pp-go" disabled>${t('addPickedToPray', { n: 0 })}</button></div>`);
    const boxes = [...box.querySelectorAll('.pp-list input')], go = box.querySelector('#pp-go');
    const upd = () => { const n = boxes.filter(x => x.checked).length; go.disabled = !n; go.textContent = t('addPickedToPray', { n }); };
    box.querySelector('.pp-list').addEventListener('change', upd);
    box.querySelectorAll('.pp-quick [data-q]').forEach(q => q.onclick = () => {
      const k = q.dataset.q;
      boxes.forEach((x, i) => { const c = cards[i]; if (k === 'all') x.checked = true; else if (k === 'none') x.checked = false; else if (k === 'urgent' ? c.urgent : c.open === k) x.checked = true; });
      upd();
    });
    go.onclick = () => { const ids = boxes.filter(x => x.checked).map(x => x.value); box.remove(); ACTS.toPrayCard({ dataset: { ids: ids.join(',') } }); };
  },
  claimForm: () => claimFormFlow(),
  toggleRow: b => { const id = b.dataset.id; OPEN_ROWS.has(id) ? OPEN_ROWS.delete(id) : OPEN_ROWS.add(id); renderTeam(true); },
  listFilter: b => { LIST_FILTER = b.dataset.k; renderTeam(true); },
  prayCard: b => showCardSheet(b.dataset.id),
  copy: b => { const [k, arg] = b.dataset.k.split(':'); syncDrafts(); copyText(COPY[k](arg)); },
  shot: async b => {
    const el = $(b.dataset.id); if (!el) return;
    const label = b.querySelector('span'); const old = label.textContent; label.textContent = translateMessage('產生中…'); b.disabled = true;
    try { await saveBlob(await shotElement(el, fileName(b.dataset.name)), fileName(b.dataset.name)); }
    catch (e) { toast('存圖失敗：' + e.message); }
    finally { label.textContent = old; b.disabled = false; }
  },
  // 隊員
  sendInvite: () => pickAndSend(inviteFlex(TEAM.team), '已發出邀請'),
  copyInvite: () => copyText(window.t('inviteText',{name:TEAM.team.title,url:liffUrl(`join=${TEAM.team.code}`)}), '已複製邀請連結'),
  resetInvite: async () => {
    if (!await confirmBox({ title: '重設邀請連結？', text: '舊的邀請連結會失效，已經加入的隊員不受影響。', ok: '重設' })) return;
    try { const r = await api('resetInvite', { teamId: TEAM.team.id }); TEAM.team = r.team; toast('已產生新的邀請連結'); renderTeam(true); } catch (e) { toast(e.message); }
  },
  teamEdit: () => { TEAM_EDIT = true; renderTeam(); },
  closeTeamEdit: () => { TEAM_EDIT = false; renderTeam(); },
  delTeam: async () => {
    if (!await confirmBox({ title: `刪除「${TEAM.team.title}」？`, text: '所有時段、計數、記名卡片都會刪除，隊員也看不到了。無法復原。', ok: '刪除開展隊' })) return;
    try { const tid = TEAM.team.id; await api('deleteTeam', { teamId: tid }); dropCounts(q => q.teamId === tid); TEAM = null; HOME = null; TEAM_EDIT = false; toast('已刪除開展隊'); homeFlow(); } catch (e) { toast(e.message); }
  },
  leaveTeam: async () => {
    if (!await confirmBox({ title: '退出這個開展隊？', text: '你記的名單和計數會保留在開展隊裡。之後可以用邀請連結再加入。', ok: '退出' })) return;
    try { await api('leaveTeam', { teamId: TEAM.team.id }); TEAM = null; HOME = null; homeFlow(); } catch (e) { toast(e.message); }
  },
  memEdit: b => { MEM_EDIT = b.dataset.id; renderTeam(true); },
  memCancel: () => { MEM_EDIT = ''; renderTeam(true); },
  titleChip: b => { $('me-title').value = b.dataset.v; },
  permPreset: b => { const admin = b.dataset.v === 'admin'; $$('[data-perm]').forEach(i => { i.checked = admin || i.dataset.perm === 'session'; }); },
  memSave: async b => {
    const perms = {}; $$('[data-perm]').forEach(i => { perms[i.dataset.perm] = i.checked; });
    b.disabled = true;
    try { const r = await api('setMember', { teamId: TEAM.team.id, userId: b.dataset.id, title: $('me-title').value.trim(), perms: $$('[data-perm]').length ? perms : null }); MEM_EDIT = ''; TEAM = { ...TEAM, ...r }; toast('已儲存'); renderTeam(true); }
    catch (e) { toast(e.message); b.disabled = false; }
  },
  memRemove: async b => {
    const m = TEAM.members.find(x => x.userId === b.dataset.id);
    if (!await confirmBox({ title: `把 ${m.name} 移出開展隊？`, text: '他記的名單和計數會保留。之後他可以用邀請連結再加入。', ok: '移出' })) return;
    try { const r = await api('removeMember', { teamId: TEAM.team.id, userId: m.userId }); MEM_EDIT = ''; TEAM = { ...TEAM, ...r }; renderTeam(true); toast(window.t('memberRemoved', { name: m.name })); } catch (e) { toast(e.message); }
  },
};
async function saveItems(s, items) {
  const old = s.items;
  s.items = items; renderTeam(true);
  try { await api('updateSession', { teamId: TEAM.team.id, sessionId: s.id, ses: { ...s, items } }); toast('已更新計數項目'); }
  catch (e) { s.items = old; toast(e.message); renderTeam(true); }
}
/** 代禱牆上點名字：跳出那張記名卡片 */
function showCardSheet(id) {
  const c = TEAM.cards.find(x => x.id === id); if (!c) return;
  const box = document.createElement('div');
  box.className = 'modal on';
  box.innerHTML = `<div class="modal-panel wide" style="${themeVars(themeOf(TEAM.team))}">${cardHtml(c, { showSes: true, readonly: true })}${baptSection(c)}<button class="btn plain" type="button" data-close style="margin-top:12px">${window.t('close')}</button></div>`;
  document.body.append(box);
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); });
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  if (b.tagName === 'A' || b.dataset.act === 'toggleRow') e.preventDefault();
  if (e.target.closest('a[href^="tel:"]')) return;
  const fn = ACTS[b.dataset.act];
  if (fn) Promise.resolve(fn(b, e)).catch(err => toast(err.message));
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-act]')) { e.preventDefault(); ACTS.toggleRow(e.target); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('[data-cnt]')) setCount(t.dataset.cnt, t.value);
  else if (t.matches('[data-photo]')) uploadPhoto(t);
  else if (t.id === 'sum-pick') { SUB = t.value; renderTeam(true); }
  else if (t.closest && t.closest('[data-tp]') && t.tagName === 'SELECT') syncTimePick(t.closest('[data-tp]'));
});
document.addEventListener('focusin', e => { if (e.target.matches('[data-cnt]')) e.target.select(); });

/* ================= 使用教學（金框導覽） =================
   之後加功能時：新步驟標上 since: 新版本號，並把 TOUR_VERSION 加 1 */
const TOUR_KEY = 'outreach.tour';
const TOUR_VERSION = 9;
const q1 = sel => document.querySelector(sel);
const TOUR_STEPS = [
  // ---- 首頁 ----
  { since: 1, where: 'home', target: () => q1('#new-team'), title: '建立開展隊', text: '任何人都能建立開展隊（例如一次福音開展活動），建立的人就是負責人，可以發邀請連結給大家加入。' },
  { since: 1, where: 'home', target: () => q1('.team-card'), title: '我的開展隊', text: '加入的開展隊都在這裡，點進去就能記錄、看彙整和代禱牆。' },
  { since: 2, where: 'home', target: () => q1('#to-admin'), title: '後台管理', text: '建立開展隊的人可以在後台一次管理自己建立的開展隊：搜尋、勾選、修改、開放或關閉加入、刪除。平台管理員看得到所有開展隊。' },
  { since: 1, where: 'home', target: () => q1('header.top .help'), title: '隨時重看教學', text: '之後想再看一次，按右上角的「？」就可以。' },
  // ---- 開展隊 ----
  { since: 1, where: 'team', tab: 'rec', target: () => q1('#bnav .bn-inner'), title: '五個分頁', text: '下面切換：開展紀錄（出去記錄）、時段彙整、累積彙整、代禱牆、隊員。' },
  { since: 1, where: 'team', tab: 'rec', target: () => q1('#new-ses') || q1('.ses-card'), title: '建立開展時段', text: '每次出去開展先建立一個時段：名稱、日期時間、地點、分類色調、要計數的項目。可以一次建立多個（像設定鬧鐘：每天／每週／自訂星期），建立過的時段也會變成範本，點一下就帶入。' },
  { since: 7, where: 'team', tab: 'rec', target: () => q1('.ses-filter'), title: '依分類看時段', text: '時段卡片的顏色是分類色調；點上面的分類，只看那一類的時段。' },
  { since: 5, where: 'team', tab: 'rec', target: () => q1('#gospel-card'), title: '人生的奧秘 傳講版', text: '跟人說話時，打開「人生的奧秘」1 分鐘或 3 分鐘版一起看，最後帶他禱告；按「傳給對方」可以把連結傳給他。' },
  { since: 6, where: 'team', tab: 'rec', target: () => q1('[data-act=myQr]'), title: '加 LINE 好友', text: '顯示你的 LINE QR 碼給對方掃。第一次要貼上 LINE「我的 QR 碼」的連結，之後一按就出現。' },
  { since: 1, where: 'team', tab: 'rec', sub: true, target: () => q1('#counters') || q1('#join-ses'), title: '加入時段、計數', text: '點進一個時段，按「加入這個時段」就有自己的計數器：按＋－記錄接觸、叩訪、發單、傳講、呼求、有效名單，也可以直接點數字輸入，會自動儲存。' },
  { since: 1, where: 'team', tab: 'rec', sub: true, target: () => q1('#new-card'), title: '記名卡片', text: '遇到願意留資料的人，就新增一張記名卡片，每一欄都可以不填，可以隨時再新增一張。' },
  { since: 1, where: 'team', tab: 'rec', sub: true, target: () => q1('#my-cards .pcard .pc-flags'), title: '福、家、排、區', text: '在卡片上勾這個人目前的狀態（可複選），名字就會出現在代禱牆相應的區塊；勾「迫切代禱」，名字會特別顯眼。' },
  { since: 1, where: 'team', tab: 'rec', sub: true, target: () => q1('#my-rec .tools') || q1('#ses-head .tools'), title: '一鍵複製、存成圖片', text: '每個頁面和卡片右上角都有「複製」和「存圖」，可以貼到 LINE 或存到手機相簿。' },
  { since: 1, where: 'team', tab: 'ses', target: () => q1('#sum-ses .tiles'), title: '時段彙整', text: '選一個時段，看所有人的計數合計、每人的計數表和名單表；點名單的一列可以展開完整的記名卡片，也能把彙整發到 LINE。' },
  { since: 1, where: 'team', tab: 'all', target: () => q1('#sum-all .tiles'), title: '累積彙整', text: '整個開展期間的總數，下面還有每個時段、每位隊員的計數，和可以篩選的累積名單。' },
  { since: 1, where: 'team', tab: 'pray', target: () => q1('.pblock'), title: '代禱牆', text: '依福（受浸）、家（家聚會）、排（小排）、區（主日）分區，名字後面括號是接觸的人；點名字可以看記名卡片。' },
  { since: 1, where: 'team', tab: 'mem', target: () => q1('#invite'), title: '邀請與管理隊員', text: '把邀請連結發到 LINE 群組讓大家加入；負責人可以幫每位隊員設定職稱和權限，也可以修改開展隊設定。' },
  { since: 1, where: 'team', tab: 'rec', target: () => q1('.team-top .help'), title: '隨時重看教學', text: '之後想再看一次，按右上角的「？」就可以。' },
  { since: 9, where: 'team', tab: 'rec', target: () => q1('.tt-btn'), title: '開展隊時間表', text: '全隊共用一份週時間表（跟 Full-time 一樣每格 30 分鐘），一人排好全隊同步。建立開展時段會自動排進時間表；在時間表勾「這是開展時段」，也會自動建立開展時段。按「同步到我的 Full-time」，就會放進自己的 Full-time 時間表。' },
];
/** 首頁和開展隊頁各有一段教學，第一次進去時各看一次 */
const whereNow = () => TEAM && $app.querySelector('.team-wrap') ? 'team' : 'home';
const tourSeen = w => { try { return parseInt(localStorage.getItem(`${TOUR_KEY}.${w}`) || '0', 10) || 0; } catch (e) { return TOUR_VERSION; } };
const markTour = w => { try { localStorage.setItem(`${TOUR_KEY}.${w}`, String(TOUR_VERSION)); } catch (e) {} };
function maybeStartTour() {
  if (PARAMS.has('notour') || TOUR) return;
  const w = whereNow(), seen = tourSeen(w);
  if (!seen) { if (w === 'home' ? HOME && HOME.teams.length : TAB === 'rec' && !SUB) startTour(TOUR_STEPS.filter(s => s.where === w)); return; }
  if (seen >= TOUR_VERSION) return;
  markTour(w);
  const fresh = TOUR_STEPS.filter(s => s.since > seen && s.where === w);
  if (fresh.length) notice(window.t('newFeatures',{features:fresh.map(s => LANG === 'en' ? TOUR_EN[TOUR_STEPS.indexOf(s)][0] : s.title).join(', ')}), window.t('showIntro'), () => startTour(fresh));
}
function notice(text, action, fn) {
  const n = $('notice');
  $('notice-text').textContent = text; $('notice-go').textContent = action; n.hidden = false;
  const close = () => { n.hidden = true; };
  $('notice-go').onclick = () => { close(); fn(); };
  $('notice-x').onclick = close;
  setTimeout(close, 15000);
}
let TOUR = null;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function startTour(steps) {
  if (TOUR || !steps.length) return;
  markTour(whereNow());
  const el = document.createElement('div');
  el.className = 'tour';
  el.innerHTML = `<div class="tour-catch"></div><div class="tour-hole" aria-hidden="true"></div>
    <div class="tour-bubble" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">
      <div class="tour-head"><h2 id="tour-title"></h2><span class="tour-count"></span></div><p id="tour-text"></p>
      <div class="tour-btns"><button type="button" class="tour-skip" data-i18n="skip"></button><button type="button" class="tour-prev" data-i18n="previous"></button><button type="button" class="tour-next"></button></div></div>`;
  document.body.append(el);
  applyI18n(el);
  TOUR = { el, steps, i: -1, from: { tab: TAB, sub: SUB } };
  el.querySelector('.tour-catch').addEventListener('click', e => e.stopPropagation());
  el.querySelector('.tour-skip').onclick = endTour;
  el.querySelector('.tour-prev').onclick = () => tourGo(TOUR.i - 1, -1);
  el.querySelector('.tour-next').onclick = () => tourGo(TOUR.i + 1, 1);
  addEventListener('keydown', tourKey, true);
  addEventListener('resize', placeTour);
  addEventListener('scroll', placeTour, true);
  requestAnimationFrame(() => el.classList.add('on'));
  tourGo(0, 1);
}
function tourKey(e) { if (TOUR && e.key === 'Escape') { e.preventDefault(); endTour(); } }
/** 教學示範用的時段：自己加入的優先，其次是已開始的，最後是任何一個 */
function tourSession() {
  const list = sortSes(TEAM.sessions);
  const x = list.find(s => partOf(s, TEAM.me.userId)) || list.find(s => sesState(s) !== '即將') || list[0];
  return x ? x.id : '';
}
async function tourGo(i, dir) {
  const t = TOUR;
  if (!t || t.busy || i < 0) return;
  if (i >= t.steps.length) return endTour();
  const s = t.steps[i];
  t.busy = true;
  if (s.where === 'team' && TEAM) {
    const wantSub = s.sub ? (SUB && s.tab === 'rec' ? SUB : tourSession()) : (s.tab === 'ses' ? SUB : '');
    if (TAB !== s.tab || (s.tab === 'rec' && SUB !== wantSub)) { TAB = s.tab; SUB = wantSub; renderTeam(); }
  }
  let el = null;
  for (let n = 0; n < 8 && !el; n++) { el = s.target(); if (!el) await sleep(50); } // 畫面是當下畫好的，等太久只會讓「下一步」卡住
  t.busy = false;
  if (TOUR !== t) return;
  if (!el) return tourGo(i + dir, dir);
  t.i = i; t.target = el;
  const tall = el.getBoundingClientRect().height > innerHeight * 0.45;
  if (!el.closest('#bnav')) el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
  const copy = LANG === 'en' ? TOUR_EN[TOUR_STEPS.indexOf(s)] : null;
  t.el.querySelector('#tour-title').textContent = copy ? copy[0] : s.title;
  t.el.querySelector('#tour-text').textContent = copy ? copy[1] : s.text;
  t.el.querySelector('.tour-count').textContent = `${i + 1} / ${t.steps.length}`;
  t.el.querySelector('.tour-prev').disabled = i === 0;
  t.el.querySelector('.tour-next').textContent = window.t(i === t.steps.length - 1 ? 'finish' : 'next');
  placeTour();
  await sleep(reducedMotion() ? 0 : 380);
  placeTour();
  t.el.querySelector('.tour-next').focus({ preventScroll: true });
}
function placeTour() {
  const t = TOUR; if (!t || !t.target) return;
  const PAD = 6, GAP = 14, EDGE = 12, r = t.target.getBoundingClientRect();
  const x = Math.max(r.left - PAD, 4), y = Math.max(r.top - PAD, 4);
  const w = Math.min(r.right + PAD, innerWidth - 4) - x;
  // 太高的區塊只框住上半部，留位置給說明
  const h = Math.min(Math.min(r.bottom + PAD, innerHeight - 4) - y, Math.round(innerHeight * 0.45));
  const hole = t.el.querySelector('.tour-hole');
  hole.style.width = `${Math.max(0, w)}px`; hole.style.height = `${Math.max(0, h)}px`; hole.style.transform = `translate(${x}px, ${y}px)`;
  const b = t.el.querySelector('.tour-bubble'), bw = b.offsetWidth, bh = b.offsetHeight;
  let by;
  if (innerHeight - (y + h) - GAP - EDGE >= bh) by = y + h + GAP; else if (y - GAP - EDGE >= bh) by = y - GAP - bh; else by = innerHeight - EDGE - bh;
  const bx = Math.min(Math.max(x + w / 2 - bw / 2, EDGE), innerWidth - EDGE - bw);
  b.style.transform = `translate(${bx}px, ${Math.max(EDGE, by)}px)`;
}
function endTour() {
  const t = TOUR; if (!t) return;
  TOUR = null;
  removeEventListener('keydown', tourKey, true); removeEventListener('resize', placeTour); removeEventListener('scroll', placeTour, true);
  t.el.classList.remove('on'); setTimeout(() => t.el.remove(), 220);
  if (TEAM && $app.querySelector('.team-wrap')) { TAB = t.from.tab; SUB = t.from.sub; renderTeam(); }
}
