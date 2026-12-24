/* ================= 後台管理 =================
   建立開展隊的人：管理自己建立的開展隊；平台管理員（試算表「管理員」工作表）：管理全部 */
let ADM = null;                 // { isAdmin, teams }
const ADM_SEL = new Set();      // 勾選的開展隊
let ADM_Q = '', ADM_SCOPE = 'all', ADM_EDIT = '';
async function adminFlow() {
  setNav(null); TEAM = null;
  document.title = window.t('administration');
  setUrl(location.pathname + (DEMO ? '?demo=admin' : '?admin'));
  if (!ADM) view(`${subbar(window.t('myTeams'), window.t('administration'))}${loading()}`);
  const nav = NAV;
  const r = await apiCached('adminTeams', {}, fresh => { ADM = fresh; if (nav === NAV && !ADM_EDIT) renderAdmin(true); });
  ADM = r; ADM_SEL.clear(); ADM_EDIT = '';
  renderAdmin();
}
function admShown() {
  const q = ADM_Q.trim().toLowerCase();
  return ADM.teams.filter(t => (ADM_SCOPE !== 'mine' || t.mine) && (!q || `${t.title} ${t.owner} ${t.desc}`.toLowerCase().includes(q)));
}
function renderAdmin(keep) {
  if (ADM_EDIT) return renderAdminEdit(ADM.teams.find(t => t.id === ADM_EDIT));
  const shown = admShown(), sum = k => shown.reduce((n, t) => n + (t[k] || 0), 0);
  [...ADM_SEL].forEach(id => { if (!ADM.teams.some(t => t.id === id)) ADM_SEL.delete(id); });
  const allOn = shown.length && shown.every(t => ADM_SEL.has(t.id));
  view(`${subbar(window.t('myTeams'), window.t('administration'))}
    <p class="adm-who">${window.t(ADM.isAdmin ? 'adminPlatformHelp' : 'adminOwnerHelp')}</p>
    <section class="panel" id="adm-sum">
      <div class="sec-h"><h2>${window.t('adminOverview')}</h2>${tools('admin', 'adm-sum', '後台總覽')}</div>
      <div class="tiles"><div class="tile"><b>${shown.length}</b><small>${window.t('teams')}</small></div><div class="tile"><b>${sum('memberCount')}</b><small>${window.t('members')}</small></div><div class="tile"><b>${sum('sessionCount')}</b><small>${window.t('sessions')}</small></div>
        <div class="tile"><b>${sum('partCount')}</b><small>${window.t('attendances')}</small></div><div class="tile"><b>${sum('cardCount')}</b><small>${window.t('cards')}</small></div><div class="tile"><b>${shown.filter(t => t.open).length}</b><small>${window.t('openJoin')}</small></div></div>
    </section>
    <div class="adm-bar no-shot">
      <input class="inp" id="adm-q" type="search" placeholder="${window.t('adminSearch')}" value="${esc(ADM_Q)}">
      ${ADM.isAdmin ? `<div class="seg" role="tablist"><button type="button" data-act="admScope" data-k="all" aria-selected="${ADM_SCOPE === 'all'}">${window.t('all')} ${ADM.teams.length}</button><button type="button" data-act="admScope" data-k="mine" aria-selected="${ADM_SCOPE === 'mine'}">${window.t('myCreated')} ${ADM.teams.filter(t => t.mine).length}</button></div>` : ''}
    </div>
    <div class="adm-head no-shot"><label class="check-inline"><input type="checkbox" id="adm-all" ${allOn ? 'checked' : ''}><span>${window.t('selectAll')}</span></label><span class="muted small">${window.t('teamsCount',{count:shown.length})}</span></div>
    <div class="adm-list">${shown.map(admRow).join('') || `<div class="empty"><p>${window.t(ADM_Q ? 'noMatchingTeams' : 'noCreatedTeams')}</p></div>`}</div>
    ${ADM_SEL.size ? `<div class="adm-dock no-shot"><div class="inner"><span>${window.t('selected',{count:ADM_SEL.size})}</span>
      <button class="btn plain small" type="button" data-act="admBulkOpen" data-v="1">${window.t('openJoin')}</button><button class="btn plain small" type="button" data-act="admBulkOpen" data-v="0">${window.t('closeJoin')}</button>
      <button class="btn danger-fill small" type="button" data-act="admBulkDel">${window.t('ui33')}</button></div></div>` : ''}`, keep);
  const q = $('adm-q');
  q.oninput = () => { ADM_Q = q.value; const pos = q.selectionStart; renderAdmin(true); const n = $('adm-q'); n.focus(); n.setSelectionRange(pos, pos); };
  $('adm-all').onchange = e => { shown.forEach(t => e.target.checked ? ADM_SEL.add(t.id) : ADM_SEL.delete(t.id)); renderAdmin(true); };
}
function admRow(t) {
  const th = themeOf(t);
  return `<article class="adm-row ${ADM_SEL.has(t.id) ? 'sel' : ''}" style="--tc:${th.btn};--tn:${th.notch}">
    <label class="adm-check no-shot" aria-label="${window.t('selectTeam',{name:esc(t.title)})}"><input type="checkbox" data-adm-sel="${esc(t.id)}" ${ADM_SEL.has(t.id) ? 'checked' : ''}></label>
    <div class="adm-main">
      <div class="adm-t">${teamIcon(t, 'adm-img')}<b>${esc(t.title)}</b><span class="state ${t.open ? 's-on' : 's-end'}">${window.t(t.open ? 'openJoin' : 'closed')}</span></div>
      <p class="muted small">${esc(periodLabel(t.start, t.end) || window.t('noPeriod'))}・${window.t('creator')} ${esc(t.owner)}${t.mine ? window.t('me') : ''}・${window.t('created')} ${esc(t.created)}</p>
      <p class="adm-stats"><span><b>${t.memberCount}</b>${window.t('members')}</span><span><b>${t.sessionCount}</b>${window.t('sessions')}</span><span><b>${t.partCount || 0}</b> ${window.t('attendances')}</span><span><b>${t.cardCount}</b>${window.t('cards')}</span>${t.lastDate ? `<span class="muted small">${window.t('recent')} ${esc(dayLabel(t.lastDate))}</span>` : ''}</p>
      <div class="adm-acts no-shot">
        <button class="btn send small" type="button" data-act="admOpenTeam" data-id="${esc(t.id)}">${window.t('enter')}</button>
        <button class="btn plain small" type="button" data-act="admEdit" data-id="${esc(t.id)}">${window.t('edit')}</button>
        <button class="btn plain small" type="button" data-act="admToggle" data-id="${esc(t.id)}">${window.t(t.open ? 'closeJoin' : 'openJoin')}</button>
        <button class="btn cancel small" type="button" data-act="admDel" data-id="${esc(t.id)}">${window.t('ui33')}</button>
      </div></div></article>`;
}
function renderAdminEdit(t) {
  if (!t) { ADM_EDIT = ''; return renderAdmin(); }
  view(`${subbar(window.t('administration'), window.t('editTeam'), 'admBack')}${teamForm(t, false)}<p class="caption">${window.t('creator')}：${esc(t.owner)}・${window.t('teamMembersCount',{count:t.memberCount})}</p>`);
  bindTeamForm(async team => {
    await api('adminUpdate', { teamId: t.id, team });
    ADM_EDIT = ''; HOME = null; toast('已儲存');
    const r = await api('adminTeams'); ADM = r; renderAdmin();
  });
}
async function admDelete(ids) {
  const list = ADM.teams.filter(t => ids.includes(t.id));
  const cards = list.reduce((n, t) => n + t.cardCount, 0), ses = list.reduce((n, t) => n + t.sessionCount, 0);
  const title = list.length === 1 ? window.t('adminDeleteOne',{name:list[0].title}) : window.t('adminDeleteMany',{count:list.length});
  if (!await confirmBox({ title, text: `${list.length > 1 ? list.map(t => `“${t.title}”`).join(', ') + '. ' : ''}${window.t('adminDeleteInfo',{sessions:ses,cards})}`, ok: '刪除' })) return;
  const r = await api('adminDelete', { teamIds: ids });
  dropCounts(q => ids.includes(q.teamId));
  ids.forEach(id => ADM_SEL.delete(id)); ADM = r; HOME = null; TEAM = null;
  toast(`已刪除 ${list.length} 個開展隊`); renderAdmin(true);
}
async function admSetOpen(ids, open) {
  const r = await api('adminSetOpen', { teamIds: ids, open });
  ADM = r; HOME = null; toast(open ? '已開放加入' : '已關閉加入'); renderAdmin(true);
}
Object.assign(ACTS, {
  admin: () => { ADM = null; adminFlow(); },
  admBack: () => { ADM_EDIT = ''; renderAdmin(); },
  admScope: b => { ADM_SCOPE = b.dataset.k; renderAdmin(true); },
  admOpenTeam: b => teamFlow(b.dataset.id, 'rec', ''),
  admEdit: b => { ADM_EDIT = b.dataset.id; renderAdmin(); },
  admToggle: b => { const t = ADM.teams.find(x => x.id === b.dataset.id); return admSetOpen([t.id], !t.open); },
  admDel: b => admDelete([b.dataset.id]),
  admBulkDel: () => admDelete([...ADM_SEL]),
  admBulkOpen: b => admSetOpen([...ADM_SEL], b.dataset.v === '1'),
});
document.addEventListener('change', e => { const id = e.target.dataset && e.target.dataset.admSel; if (id) { e.target.checked ? ADM_SEL.add(id) : ADM_SEL.delete(id); renderAdmin(true); } });
COPY.admin = () => { const l = admShown(); return [`【開展隊後台】${l.length} 個開展隊`, ...l.map((t, i) => `${i + 1}. ${t.title}（${window.t(t.open ? 'openJoin' : 'closed')}）建立者 ${t.owner}・隊員 ${t.memberCount}・時段 ${t.sessionCount}・名單 ${t.cardCount}`)].join('\n'); };
const adminCopyZh = COPY.admin;
COPY.admin = () => LANG === 'en' ? [`${window.t('administration')}: ${window.t('teamsCount',{count:admShown().length})}`, ...admShown().map((team, i) => `${i + 1}. ${team.title} (${window.t(team.open ? 'openJoin' : 'closed')}) ${window.t('creator')}: ${team.owner} · ${window.t('members')}: ${team.memberCount} · ${window.t('sessions')}: ${team.sessionCount} · ${window.t('cards')}: ${team.cardCount}`)].join('\n') : adminCopyZh();
