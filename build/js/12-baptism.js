/* ================= 受浸得救了！代禱牆「福」的名字點開 → 按「受浸得救了」→ 喜慶通知 =================
   記在後端（名單卡的「受浸日期」）；全隊的人打開開展隊（或停在開展隊頁時每分鐘自動檢查）都會跳出一次慶祝視窗 */
const BAPT_VERSE = { ref: '可十六16', text: '信而受浸的必然得救，不信的必被定罪。' };
const baptSeenKey = () => `outreach.celebrated.${TEAM ? TEAM.team.id : ''}`;
function baptSeen() { try { return JSON.parse(localStorage.getItem(baptSeenKey()) || '[]'); } catch (e) { return []; } }
function baptMarkSeen(ids) { try { const s = new Set(baptSeen()); ids.forEach(i => s.add(i)); localStorage.setItem(baptSeenKey(), JSON.stringify([...s].slice(-300))); } catch (e) {} }
const baptDate = c => { const d = c.baptized ? new Date(c.baptized.replace(' ', 'T')) : null; return d && !isNaN(d) ? d : null; };
const baptDay = c => { const d = baptDate(c); return d ? `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}` : ''; };

/** 代禱牆點開名字的視窗裡：「福」還沒受浸 → 受浸得救了按鈕；已受浸 → 顯示日期和慶祝卡 */
function baptSection(c) {
  if (c.baptized) {
    return `<div class="bapt-done no-shot"><p>${ICON.party} ${window.t('baptDone', { date: baptDay(c), by: c.baptizedBy || '' })}</p>
      <div class="btn-row"><button type="button" class="btn bapt" data-act="baptShow" data-id="${esc(c.id)}">${window.t('baptCard')}</button>${c.canEdit || (c.baptizedById ? c.baptizedById === TEAM.me.userId : c.baptizedBy === TEAM.me.name) ? `<button type="button" class="btn plain" data-act="baptUndo" data-id="${esc(c.id)}">${window.t('baptUndo')}</button>` : ''}</div></div>`;
  }
  if (!c.fu) return '';
  return `<button type="button" class="btn bapt bapt-go no-shot" data-act="baptMark" data-id="${esc(c.id)}">${ICON.party} ${window.t('baptBtn')}</button>`;
}

/** 喜慶的浮動視窗（可存圖、分享到 LINE） */
function celebrate(cards) {
  if (!cards.length) return;
  document.querySelectorAll('.modal.celebr').forEach(m => m.remove());
  const names = cards.map(c => c.name || window.t('unnamed'));
  const box = document.createElement('div');
  box.className = 'modal on celebr';
  const confetti = Array.from({ length: 60 }, (_, i) => `<i style="--x:${Math.random() * 100}%;--d:${(Math.random() * 2.2 + 2.2).toFixed(2)}s;--w:${(Math.random() * 1.6).toFixed(2)}s;--r:${Math.round(Math.random() * 360)}deg;--c:${['#C0392B', '#E7B34A', '#2F6B4F', '#2C5D8F', '#E86A92', '#F2C94C'][i % 6]}"></i>`).join('');
  box.innerHTML = `<div class="confetti" aria-hidden="true">${confetti}</div>
    <div class="modal-panel celebr-panel">
      <div class="celebr-card" id="celebr-card">
        <p class="cb-k">${esc(TEAM.team.title)}</p>
        <p class="cb-hal">${window.t('baptHallelujah')}</p>
        <h2 class="cb-names">${names.map(esc).join('、')}</h2>
        <p class="cb-say">${window.t('baptSaved')}</p>
        <p class="cb-meta">${esc([...new Set(cards.map(baptDay))].join('、'))}${cards[0].owner ? `・${window.t('baptContact')}${esc([...new Set(cards.map(c => c.owner))].join('、'))}` : ''}</p>
        <blockquote class="cb-verse">${esc(BAPT_VERSE.text)}<cite>${esc(BAPT_VERSE.ref)}</cite></blockquote>
      </div>
      <div class="btn-row no-shot"><button type="button" class="btn plain" data-act="shot" data-id="celebr-card" data-name="${esc(names[0])}-受浸得救"><span>${ICON.image} ${window.t('saveImageLabel')}</span></button><button type="button" class="btn line-green" data-act="baptShare" data-ids="${esc(cards.map(c => c.id).join(','))}">${ICON.send} ${window.t('baptShare')}</button></div>
      <button class="btn plain" type="button" data-close style="margin-top:10px;width:100%">${window.t('close')}</button>
    </div>`;
  document.body.append(box);
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); });
  baptMarkSeen(cards.map(c => c.id));
}

/** 分享到 LINE 的慶祝圖卡 */
function baptFlex(cards) {
  const names = cards.map(c => c.name || window.t('unnamed')).join('、');
  return { type: 'flex', altText: `${window.t('baptHallelujah')} ${names} ${window.t('baptSaved')}`.slice(0, 380),
    contents: { type: 'bubble', size: 'mega',
      header: { type: 'box', layout: 'vertical', paddingAll: '20px', backgroundColor: '#B83A2E', contents: [
        { type: 'text', text: TEAM.team.title, color: '#F8E3B5', size: 'sm' },
        { type: 'text', text: window.t('baptHallelujah'), color: '#FFFFFF', size: 'xxl', weight: 'bold', margin: 'sm' }] },
      body: { type: 'box', layout: 'vertical', paddingAll: '20px', backgroundColor: '#FFF8EC', spacing: 'md', contents: [
        { type: 'text', text: names, size: 'xxl', weight: 'bold', color: '#7A2418', wrap: true },
        { type: 'text', text: window.t('baptSaved'), size: 'lg', color: '#B83A2E', weight: 'bold' },
        { type: 'text', text: [...new Set(cards.map(baptDay))].join('、'), size: 'sm', color: '#8A6D3B' },
        { type: 'separator', color: '#E7B34A', margin: 'lg' },
        { type: 'text', text: `${BAPT_VERSE.text}（${BAPT_VERSE.ref}）`, size: 'sm', color: '#5B4A2E', wrap: true, margin: 'lg' }] },
      footer: { type: 'box', layout: 'vertical', paddingAll: '14px', backgroundColor: '#FFF8EC', contents: [
        { type: 'button', style: 'primary', color: '#B83A2E', height: 'sm', action: { type: 'uri', label: window.t('baptOpenTeam').slice(0, 20), uri: liffUrl(`t=${encodeURIComponent(TEAM.team.id)}&tab=pray`) } }] } } };
}

/** 全隊同步：開展隊資料一更新，就看看有沒有還沒慶祝過的受浸（兩週內） */
function checkCelebrate() {
  if (!TEAM || DEMO_MODE === 'nocelebr' || document.querySelector('.modal.on')) return;
  const seen = new Set(baptSeen()), since = Date.now() - 14 * 864e5;
  const fresh = TEAM.cards.filter(c => c.baptized && !seen.has(c.id) && (baptDate(c) || 0) >= since);
  if (fresh.length) celebrate(fresh);
}
/* 停在開展隊頁時，每分鐘在背景看一次有沒有新的受浸（畫面沒有在編輯時才更新） */
setInterval(async () => {
  if (DEMO || PAGE !== 'team' || !TEAM || document.visibilityState !== 'visible' || busy()) return;
  try {
    const tid = TEAM.team.id, fresh = await api('team', { teamId: tid });
    if (!TEAM || TEAM.team.id !== tid) return;
    const sig = x => x.cards.map(c => c.id + (c.baptized || '')).join('|');
    cachePut('team', { teamId: tid }, fresh);
    if (sig(fresh) !== sig(TEAM) && PAGE === 'team' && !busy()) { TEAM = fresh; renderTeam(true); }
  } catch (e) { if (TEAM) lostAccess(e, ckey('team', { teamId: TEAM.team.id }), { teamId: TEAM.team.id }); }
}, 60000);

Object.assign(ACTS, {
  baptMark: async b => {
    const c = TEAM.cards.find(x => x.id === b.dataset.id); if (!c) return;
    if (!await confirmBox({ title: window.t('baptConfirmTitle'), text: window.t('baptConfirm', { name: c.name || window.t('unnamed') }), ok: window.t('baptBtn'), danger: false })) return;
    b.disabled = true;
    try {
      const r = await api('markBaptized', { teamId: TEAM.team.id, cardId: c.id });
      Object.assign(c, r.card); cachePut('team', { teamId: TEAM.team.id }, TEAM);
      document.querySelectorAll('.modal.on').forEach(m => m.remove());
      if (PAGE === 'team') renderTeam(true);
      celebrate([c]);
    } catch (e) { toast(e.message); b.disabled = false; }
  },
  baptUndo: async b => {
    const c = TEAM.cards.find(x => x.id === b.dataset.id); if (!c) return;
    if (!await confirmBox({ title: window.t('baptUndo'), text: window.t('baptUndoConfirm', { name: c.name || window.t('unnamed') }), ok: window.t('baptUndo') })) return;
    try {
      const r = await api('markBaptized', { teamId: TEAM.team.id, cardId: c.id, on: false });
      Object.assign(c, r.card); cachePut('team', { teamId: TEAM.team.id }, TEAM);
      document.querySelectorAll('.modal.on').forEach(m => m.remove()); if (PAGE === 'team') renderTeam(true);
    } catch (e) { toast(e.message); }
  },
  baptShow: b => { const c = TEAM.cards.find(x => x.id === b.dataset.id); if (c) { document.querySelectorAll('.modal.on').forEach(m => m.remove()); celebrate([c]); } },
  baptShare: b => { const ids = b.dataset.ids.split(','); pickAndSend(baptFlex(TEAM.cards.filter(c => ids.includes(c.id))), window.t('baptShared')); },
});
