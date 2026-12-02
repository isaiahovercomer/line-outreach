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
