/* ================= 加 LINE 好友：顯示自己的 LINE QR 碼給對方掃 =================
   LINE 不提供讀取個人 QR 碼的方式，所以請使用者貼一次「我的 QR 碼」的連結（或 LINE ID），存在自己的資料裡，之後一按就顯示 */
const myFriendLink = () => (TEAM && TEAM.me && TEAM.me.friendLink) || (ME && ME.friendLink) || '';
function setMyFriendLink(v) { if (TEAM && TEAM.me) TEAM.me.friendLink = v; if (ME) ME.friendLink = v; clearCache(); }
let QR_LIB = null;
function loadQrLib() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return QR_LIB || (QR_LIB = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'lib/qrcode-generator.js';
    s.onload = () => window.qrcode ? res(window.qrcode) : rej(new Error(window.t('qrFailed')));
    s.onerror = () => { QR_LIB = null; rej(new Error(window.t('qrRetry'))); };
    document.head.appendChild(s);
  }));
}
async function qrSvg(text) {
  const qrcode = await loadQrLib();
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}
function sheetBox(inner) {
  $$('.modal.friend').forEach(x => x.remove());
  const box = document.createElement('div');
  box.className = 'modal friend on';
  box.innerHTML = `<div class="modal-panel friend-panel">${inner}</div>`;
  document.body.append(box);
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); });
  return box;
}
async function showFriendQr() {
  const link = myFriendLink();
  if (!link) return friendSetup();
  const name = (TEAM && TEAM.me && TEAM.me.name) || (ME && ME.name) || '';
  const box = sheetBox(`<div class="qr-card" id="qr-card"><p class="qr-k">${window.t('scanLine')}</p><div class="qr-img">${loading()}</div><p class="qr-name">${esc(name)}</p><p class="qr-tip">${window.t('scanLineHelp')}</p></div>
    <div class="btn-row no-shot"><button type="button" class="btn plain" data-act="shot" data-id="qr-card" data-name="${esc(name)}-LINE QR碼"><span>${window.t('saveImageLabel')}</span></button><button type="button" class="btn plain" data-act="friendSetup">${window.t('editLink')}</button></div>
    <button type="button" class="btn send" data-close style="margin-top:10px">${window.t('close')}</button>`);
  try { box.querySelector('.qr-img').innerHTML = await qrSvg(link); }
  catch (e) { box.querySelector('.qr-img').textContent = e.message; }
}
function friendSetup() {
  const box = sheetBox(`<h2>${window.t('setupQr')}</h2>
    <p class="muted small">${window.t('setupQrHelp')}</p>
    <ol class="fr-steps"><li>${window.t('qrStep1')}</li><li>${window.t('qrStep2')}</li><li>${window.t('qrStep3')}</li></ol>
    <label class="field"><span>${window.t('qrLink')}</span><input class="inp" id="fr-link" inputmode="url" autocapitalize="off" placeholder="https://line.me/ti/p/…" value="${esc(myFriendLink())}"></label>
    <p class="muted small">${window.t('qrPrivacy')}</p>
    <div class="btn-row"><button type="button" class="btn plain" data-close>${window.t('cancel')}</button><button type="button" class="btn send" id="fr-save">${window.t('saveAndShow')}</button></div>`);
  const inp = box.querySelector('#fr-link'), btn = box.querySelector('#fr-save');
  inp.focus();
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = window.t('saving');
    try { const r = await api('saveFriendLink', { link: inp.value.trim() }); setMyFriendLink(r.friendLink); box.remove(); if (r.friendLink) showFriendQr(); else toast(window.t('cleared')); }
    catch (e) { toast(e.message); btn.disabled = false; btn.textContent = window.t('saveAndShow'); }
  };
}
Object.assign(ACTS, { myQr: () => showFriendQr(), friendSetup: () => friendSetup() });

/* ================= Instagram 官網：顯示 IG 頁面的 QR 碼給對方掃、打開、複製連結 =================
   IG 網址存在開展隊的資料裡：隊裡任何一個人設定一次，全隊同步；後端還沒更新時先存在這支手機上 */
const IG_OFFICIAL = '';
const IG_KEY = 'outreach.igLink';
const myIgLink = () => { if (TEAM && TEAM.team && TEAM.team.ig) return TEAM.team.ig; try { return localStorage.getItem(IG_KEY) || IG_OFFICIAL; } catch (e) { return IG_OFFICIAL; } };
function normIg(v) {
  v = String(v || '').trim(); if (!v) return '';
  const h = v.match(/^@?([A-Za-z0-9._]{1,30})$/); if (h) return `https://www.instagram.com/${h[1]}/`;
  if (/^(www\.)?instagram\.com\//i.test(v)) v = 'https://' + v;
  if (/^https?:\/\/(www\.)?(instagram\.com|instagr\.am)\//i.test(v)) return v;
  return null;
}
async function showIgQr() {
  const link = myIgLink();
  if (!link) return igSetup();
  const handle = (link.match(/instagram\.com\/([^/?#]+)/i) || [])[1] || 'Instagram';
  const box = sheetBox(`<div class="qr-card ig-card" id="ig-card"><p class="qr-k">${window.t('igScan')}</p><div class="qr-img">${loading()}</div><p class="qr-name">@${esc(handle)}</p><p class="qr-tip">${window.t('igScanHelp')}</p></div>
    <div class="btn-row no-shot"><button type="button" class="btn ig" data-act="openUrl" data-url="${esc(link)}">${ICON.ig} ${window.t('igOpen')}</button><button type="button" class="btn plain" data-act="igCopy">${ICON.copy} ${window.t('copyLink')}</button></div>
    <div class="btn-row no-shot" style="margin-top:8px"><button type="button" class="btn plain" data-act="shot" data-id="ig-card" data-name="${esc(handle)}-IG QR碼">${ICON.image} ${window.t('saveImageLabel')}</button><button type="button" class="btn plain" data-act="igSetup">${window.t('igChange')}</button></div>
    <button type="button" class="btn send" data-close style="margin-top:10px">${window.t('close')}</button>`);
  try { box.querySelector('.qr-img').innerHTML = await qrSvg(link); }
  catch (e) { box.querySelector('.qr-img').textContent = e.message; }
}
function igSetup() {
  const box = sheetBox(`<h2>${window.t('igSetup')}</h2>
    <p class="muted small">${window.t('igSetupHelp')}</p>
    <label class="field"><span>${window.t('igLink')}</span><input class="inp" id="ig-link" inputmode="url" autocapitalize="off" placeholder="https://www.instagram.com/… 或 @帳號" value="${esc(myIgLink())}"></label>
    <div class="btn-row"><button type="button" class="btn plain" data-close>${window.t('cancel')}</button><button type="button" class="btn ig" id="ig-save">${window.t('saveAndShow')}</button></div>`);
  const inp = box.querySelector('#ig-link');
  inp.focus();
  const btn = box.querySelector('#ig-save');
  btn.onclick = async () => {
    const v = normIg(inp.value);
    if (v === null) return toast(window.t('igBad'));
    try { v ? localStorage.setItem(IG_KEY, v) : localStorage.removeItem(IG_KEY); } catch (e) {}
    if (TEAM && TEAM.team && !DEMO) {
      btn.disabled = true; btn.textContent = window.t('saving');
      try { const r = await api('setTeamIg', { teamId: TEAM.team.id, link: v }); TEAM.team.ig = r.ig; cachePut('team', { teamId: TEAM.team.id }, TEAM); toast(window.t('igSynced')); }
      catch (e) { if (!/未知的動作/.test(e.message)) { toast(e.message); btn.disabled = false; btn.textContent = window.t('saveAndShow'); return; } TEAM.team.ig = v; }
    } else if (TEAM && TEAM.team) TEAM.team.ig = v;
    box.remove(); if (myIgLink()) showIgQr(); else toast(window.t('cleared'));
  };
}
Object.assign(ACTS, { igQr: () => showIgQr(), igSetup: () => igSetup(), igCopy: () => copyText(myIgLink(), window.t('igCopied')) });
