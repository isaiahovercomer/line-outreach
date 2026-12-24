/* ================= 記名名單 Google 試算表（全隊共用、自動同步） =================
   每個開展隊一份試算表，放在平台的雲端硬碟；開展隊成員按一下就同步最新名單並打開。
   試算表設成「知道連結的人都可以編輯」，連結只在開展隊裡出現；名單之後有變動，後端每 5 分鐘自動同步 */
function exportBtn() {
  return TEAM && TEAM.me.perms.contacts ? `<button type="button" class="tool sheet-btn" data-act="exportSheet">${ICON.sheet}<span>${window.t('exportSheet')}</span></button>` : '';
}
async function exportSheetFlow() {
  const box = sheetBox(`<h2>${window.t('exportSheetTitle')}</h2><p class="muted small">${window.t('exportSheetHelp')}</p><div class="ex-wait">${loading()}<p class="muted small">${window.t('exportWorking')}</p></div>`);
  try {
    const r = DEMO ? { url: 'https://docs.google.com/spreadsheets/', title: `${TEAM.team.title} 記名名單（自動同步）`, count: TEAM.cards.length } : await api('exportCards', { teamId: TEAM.team.id });
    if (!box.isConnected) return;
    box.querySelector('.modal-panel').innerHTML = `<h2>${window.t('exportDone')}</h2>
      <p class="muted">${esc(r.title)}<br>${window.t('exportDoneHelp', { n: r.count })}</p>
      <button type="button" class="btn send" data-act="openUrl" data-url="${esc(r.url)}" style="width:100%">${ICON.sheet} ${window.t('exportOpen')}</button>
      <div class="btn-row" style="margin-top:8px"><button type="button" class="btn plain" data-act="exportCopy" data-url="${esc(r.url)}">${ICON.copy} ${window.t('copyLink')}</button><button type="button" class="btn plain" data-close>${window.t('close')}</button></div>
      <p class="muted small" style="margin-top:12px">${window.t('exportShareTip')}</p>`;
  } catch (e) { box.remove(); toast(e.message); }
}
Object.assign(ACTS, {
  exportSheet: () => exportSheetFlow(),
  exportCopy: b => copyText(b.dataset.url, window.t('exportCopied')),
});
