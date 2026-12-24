/* ================= 隊員：邀請、職稱、權限、開展隊設定 ================= */
let MEM_EDIT = '';   // 正在設定的隊員 userId
let TEAM_EDIT = false;
const permBadges = p => p.owner ? `<span class="tag gold">${t('owner')}</span>` : PERMS.filter(x => p[x.k] && x.k !== 'session').map(x => `<span class="tag">${t({ manage: 'admin', contacts: 'viewContactInfo', editAll: 'editAllCards' }[x.k])}</span>`).join('') + (p.session ? '' : `<span class="tag muted-tag">${t('cannotCreate')}</span>`);
function renderMembers() {
  const t = TEAM.team, me = TEAM.me, can = me.perms.manage;
  if (TEAM_EDIT && can) return `${subbar(window.t('members'), window.t('teamSettings'), 'closeTeamEdit')}${teamForm(t, false)}
    ${me.perms.owner ? `<div class="danger-zone"><p>${window.t('deleteTeamWarning')}</p><button class="btn cancel" type="button" data-act="delTeam">${window.t('deleteTeam')}</button></div>` : ''}`;
  const stats = uid => { const n = TEAM.sessions.filter(s => partOf(s, uid)).length, c = TEAM.cards.filter(x => x.ownerId === uid).length; return window.t('teamStats', {sessions: n, cards: c}); };
  const members = TEAM.members.slice().sort((a, b) => (b.perms.owner - a.perms.owner) || (b.perms.manage - a.perms.manage));
  return `<section class="panel invite" id="invite">
      <h2>${window.t('inviteMembers')}</h2>
      ${t.code && t.open ? `<p class="muted small">${window.t('inviteHelp')}</p>
        <div class="invite-link"><code>${esc(liffUrl(`join=${t.code}`))}</code></div>
        <div class="btn-row"><button class="btn send" type="button" data-act="sendInvite">${ICON.send} ${window.t('forwardBtn')}</button><button class="btn plain" type="button" data-act="copyInvite">${ICON.copy} ${window.t('copyLink')}</button></div>
        <p class="muted small">${window.t('forwardHelp')}</p>
        ${can ? `<p class="small"><a href="#" data-act="resetInvite">${window.t('resetLink')}</a>${window.t('oldLinkInvalid')}</p>` : ''}`
      : `<p class="muted">${window.t(t.open ? 'noInviteAccess' : 'closedInvites')}${can ? window.t('enableInvites') : ''}</p>`}
    </section>
    <div class="sec-h"><h2>${window.t('members')}<span class="n">${TEAM.members.length}</span></h2>${tools('members', 'mem-list', `${t.title}-隊員`, can ? `<button class="btn plain small" type="button" data-act="teamEdit">${window.t('teamSettings')}</button>` : '')}</div>
    <ul class="members" id="mem-list">${members.map(m => `<li>
      <div class="line1"><span class="nm">${esc(m.name)}${m.userId === me.userId ? `<small>${window.t('me')}</small>` : ''}</span><span class="ttl">${esc(LANG === 'en' && (!m.title || m.title === '隊員') ? 'Member' : (m.title || '隊員'))}</span></div>
      <div class="line2"><span class="badges">${permBadges(m.perms)}</span><span class="muted small">${stats(m.userId)}</span></div>
      ${can && MEM_EDIT !== m.userId ? `<button class="link-btn no-shot" type="button" data-act="memEdit" data-id="${esc(m.userId)}">${window.t('editPermissions')}</button>` : ''}
      ${MEM_EDIT === m.userId ? memberEditor(m) : ''}</li>`).join('')}</ul>
    <p class="muted small perm-help">${window.t('permissionHelp')}${PERMS.map(p => `<b>${permissionText(p, 'label')}</b>＝${permissionText(p, 'help')}`).join('；')}。${window.t('permissionHelpEnd')}</p>
    ${me.perms.owner && me.member ? '' : `<p class="leave"><a href="#" data-act="leaveTeam">${window.t('leaveTeam')}</a></p>`}`;
}
function memberEditor(m) {
  const owner = m.perms.owner;
  return `<div class="member-edit no-shot" id="mem-edit">
    <label class="field"><span>${window.t('role')}</span><input id="me-title" maxlength="12" value="${esc(m.title)}"></label>
    <div class="chips">${TITLE_CHIPS.map(x => `<button class="chip" type="button" data-act="titleChip" data-v="${x}">${choiceLabel(x)}</button>`).join('')}</div>
    ${owner ? `<p class="muted small">${t('ownerAllPermissions')}</p>` : `<div class="perm-presets"><span>${window.t('quickApply')}</span><button class="chip" type="button" data-act="permPreset" data-v="admin">${window.t('manager')}</button><button class="chip" type="button" data-act="permPreset" data-v="member">${window.t('regularMember')}</button></div>
    <div class="checks">${PERMS.map(p => `<label class="check"><input type="checkbox" data-perm="${p.k}" ${m.perms[p.k] ? 'checked' : ''}><span>${permissionText(p, 'label')}<small>${permissionText(p, 'help')}</small></span></label>`).join('')}</div>`}
    <div class="btn-row"><button class="btn plain" type="button" data-act="memCancel">${t('cancel')}</button><button class="btn send" type="button" data-act="memSave" data-id="${esc(m.userId)}">${t('save')}</button></div>
    ${owner || m.userId === TEAM.me.userId ? '' : `<button class="link-btn danger" type="button" data-act="memRemove" data-id="${esc(m.userId)}">${t('removeMember', {name: esc(m.name)})}</button>`}
  </div>`;
}
COPY.members = () => [`【${TEAM.team.title}】隊員 ${TEAM.members.length} 人`, ...TEAM.members.map((m, i) => `${i + 1}. ${m.name}（${m.title || '隊員'}）`)].join('\n');
const membersCopyZh = COPY.members;
COPY.members = () => LANG === 'en' ? [`${window.t('members')}: ${TEAM.team.title} (${TEAM.members.length})`, ...TEAM.members.map((m, i) => `${i + 1}. ${m.name} (${!m.title || m.title === '隊員' ? window.t('member') : m.title})`)].join('\n') : membersCopyZh();
