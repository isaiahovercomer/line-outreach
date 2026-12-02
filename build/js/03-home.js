/* ================= 入口 ================= */
let ME = null;     // { userId, name, isAdmin }
let HOME = null;   // 首頁的開展隊列表
async function main() {
  try {
    if (PARAMS.has('install')) return installFlow();
    // 從 liff.line.me 進來時，參數包在 liff.state 裡
    const st = PARAMS.get('liff.state');
    if (st) { const q = st.includes('?') ? st.slice(st.indexOf('?') + 1) : ''; new URLSearchParams(q).forEach((v, k) => PARAMS.set(k, v)); }
    if (!DEMO && !getSession()) {
      view(loading());
      await LIFF_READY;
      new URLSearchParams(location.search).forEach((v, k) => PARAMS.set(k, v));
      if (!liff.isLoggedIn()) { liff.login({ redirectUri: location.href }); return; }
      api('session').then(setSession).catch(() => {}); // 背景建立 60 天通行證
    }
    if (PARAMS.has('mydata')) return myDataFlow();
    if (PARAMS.has('admin') || DEMO_MODE === 'admin') return adminFlow();
    const join = PARAMS.get('join') || (DEMO_MODE === 'join' ? 'K7Q2M9XA' : '');
    if (join) return joinFlow(join);
    const tid = PARAMS.get('t') || (['team', 'session', 'sum', 'all', 'pray', 'mem', 'card'].includes(DEMO_MODE) ? 'T1' : '');
    if (tid) {
      const tab = { sum: 'ses', all: 'all', pray: 'pray', mem: 'mem' }[DEMO_MODE] || PARAMS.get('tab') || 'rec';
      const sub = PARAMS.get('s') || (['session', 'card'].includes(DEMO_MODE) ? 'S5' : '');
      return teamFlow(tid, tab, sub, PARAMS.get('j'));
    }
    await homeFlow();
  } catch (e) { fatal(e); }
}
function fatal(e) {
  view(`<section class="solo"><div class="ticket"><div class="main"><h2 class="title">無法開啟</h2><p>${esc(e.message)}</p><p class="muted">請關閉後從 LINE 重新開啟一次。</p></div></div>
    <button class="btn plain" style="margin-top:16px" onclick="location.href=location.pathname${DEMO ? "+'?demo'" : ''}">回到首頁</button></section>`);
}

const brandHeader = () => `<header class="top"><a class="brand home-link" href="${location.pathname}${DEMO ? "?demo" : ""}" data-act="home" aria-label="${t('home')}"><img class="logo" src="img/logo.svg" alt="" width="34" height="44"><h1>${t('app')}</h1></a><button class="help" id="help" type="button" aria-label="${t('help')}" data-act="tour">?</button></header>
  ${DEMO ? `<p class="demo-note">${t('demo')}</p>` : ''}`;
const subbar = (label, title, act = 'home') => `<div class="subbar"><button class="back" type="button" data-act="${act}">‹ ${esc(label)}</button>${title ? `<h1>${esc(title)}</h1>` : '<span></span>'}</div>`;

/* ================= 首頁：我的開展隊 ================= */
async function homeFlow() {
  setNav(null);
  document.title = t('app');
  setUrl(location.pathname + (DEMO ? '?demo' : ''));
  if (!HOME) view(`${brandHeader()}${loading()}`);
  const nav = NAV;
  const r = await apiCached('home', {}, fresh => { HOME = fresh; ME = fresh.me; if (nav === NAV && !TOUR) renderHome(); });
  HOME = r; ME = r.me;
  renderHome();
  // 背景先抓每個開展隊的資料（最多 12 隊），點進去就不用等
  setTimeout(() => (HOME.teams || []).slice(0, 12).forEach(t => prefetch('team', { teamId: t.id })), 50);
  maybeStartTour();
}
function renderHome() {
  const teams = HOME.teams || [];
  const role = t => t.role === 'owner' ? window.t('owner') : t.role === 'admin' ? window.t('admin') : t.role === 'platform' ? window.t('platformAdmin') : window.t('member');
  view(`${brandHeader()}
    <p class="hello">${ME.name ? t('helloName', {name: esc(ME.name)}) : t('hello')} ${t('choose')}</p>
    <div class="team-list">${teams.map(t => { const th = themeOf(t); return `<button class="team-card" type="button" data-act="openTeam" data-id="${esc(t.id)}" style="--tc:${th.btn};--tn:${th.notch}">
      <span class="tc-band"></span>${teamIcon(t, 'tc-img')}
      <span class="tc-main"><b>${esc(t.title)}</b><small>${esc(periodLabel(t.start, t.end) || window.t('noPeriod'))}・${esc(t.title2 || role(t))}</small>
      <span class="tc-stats"><span><b>${t.sessionCount}</b>${window.t('sessions')}</span><span><b>${t.cardCount}</b>${window.t('cards')}</span><span><b>${t.memberCount}</b>${window.t('members')}</span></span></span></button>`; }).join('')
      || `<div class="empty"><p>${t('empty')}</p><p class="muted">${t('emptyHelp')}</p></div>`}</div>
    <button class="btn send" type="button" id="new-team" data-act="newTeam" style="margin-top:18px">${ICON.plus} ${t('create')}</button>
    ${ME.isAdmin || teams.some(t => t.role === 'owner') ? `<button class="btn plain" type="button" id="to-admin" data-act="admin" style="margin-top:10px">${ICON.gear} ${t('administration')}${ME.isAdmin ? t('administrator') : ''}</button>` : ''}
    <div class="page-foot"><a class="mydata-link" href="#" data-act="mydata">${t('myData')}</a><a class="mydata-link" href="#" data-act="install">${t('install')}</a></div>`);
}

/* ================= 建立／修改開展隊 ================= */
function teamForm(t, isNew) {
  t = t || { title: '', desc: '', start: ymd(now()), end: '', theme: 'gospel', open: true };
  const needName = isNew && !(ME && ME.name);
  return `<form class="panel" id="team-form" autocomplete="off">
    ${needName ? `<label class="field"><span data-i18n="yourName">你的姓名（隊員會看到）</span><input name="myname" maxlength="20" required></label>` : ''}
    <label class="field"><span data-i18n="teamName">開展隊名稱</span><input name="title" maxlength="40" required value="${esc(t.title)}" placeholder="例如：2026 秋季一中福音開展隊" data-i18n-placeholder="teamExample"></label>
    <label class="field"><span data-i18n="description">說明（選填）</span><textarea name="desc" maxlength="300" placeholder="目標、範圍、集合地點…" data-i18n-placeholder="descriptionExample">${esc(t.desc)}</textarea></label>
    <div class="row2"><label class="field"><span data-i18n="startDate">開始日</span><input type="date" name="start" value="${esc(t.start)}"></label><label class="field"><span data-i18n="endDate">結束日（選填）</span><input type="date" name="end" value="${esc(t.end)}"></label></div>
    <div class="field"><span data-i18n="teamImage">開展隊圖標（選填：顯示在列表、頁首和發到 LINE 的圖卡上）</span>
      <div class="img-field"><span class="img-pv" id="tf-pv" style="--tc:${themeOf(t).btn}">${t.image ? `<img src="${esc(t.image)}" alt="">` : esc((t.title || '開').slice(0, 1))}</span>
        <div class="img-btns"><label class="btn plain small">${ICON.image} <span data-i18n="uploadImage">上傳圖片</span><input type="file" accept="image/*" id="tf-file" hidden></label>
          ${t.image ? '<button type="button" class="link-btn danger" id="tf-clear" data-i18n="removeImage">移除圖片</button>' : '<button type="button" class="link-btn danger" id="tf-clear" hidden data-i18n="removeImage">移除圖片</button>'}</div></div>
      <input name="image" class="inp" type="text" inputmode="url" autocapitalize="off" placeholder="或貼上圖片網址 https://…" data-i18n-placeholder="imageUrl" value="${esc(t.image || '')}" style="margin-top:8px">
      <p class="help" id="tf-st"></p></div>
    ${isNew ? `<label class="field"><span data-i18n="yourRole">你在這個隊的職稱</span><input name="myTitle" maxlength="12" value="隊長"></label>` : ''}
    <div class="field"><span data-i18n="theme">色調</span><div class="tones" role="radiogroup">${Object.entries(THEMES).map(([k, th]) => `<button type="button" role="radio" aria-checked="${t.theme === k}" data-tone="${k}" style="--sw:${th.btn};--sw2:${th.notch}"><i></i>${window.t(`theme_${k}`)}</button>`).join('')}</div></div>
    ${isNew ? '' : `<label class="switch"><input type="checkbox" name="open" ${t.open ? 'checked' : ''}><span data-i18n="openInvites">開放用邀請連結加入</span></label>`}
    <button class="btn send" type="submit">${isNew ? window.t('create') : window.t('save')}</button>
  </form>`;
}
function bindTeamForm(onSubmit) {
  const f = $('team-form');
  f.querySelectorAll('[data-tone]').forEach(b => b.onclick = () => f.querySelectorAll('[data-tone]').forEach(x => x.setAttribute('aria-checked', x === b)));
  const pv = () => { const u = f.elements.image.value.trim(); $('tf-pv').innerHTML = isHttps(u) || /^data:|^icons\/|^img\//.test(u) ? `<img src="${esc(u)}" alt="">` : esc((f.elements.title.value || '開').slice(0, 1)); $('tf-clear').hidden = !u; };
  f.elements.image.oninput = pv;
  f.elements.title.addEventListener('input', () => { if (!f.elements.image.value.trim()) pv(); });
  $('tf-clear').onclick = () => { f.elements.image.value = ''; pv(); };
  $('tf-file').onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    $('tf-st').textContent = window.t('uploading');
    try { f.elements.image.value = (await api('uploadImage', { data: await shrinkImage(file, 800, 0.85), mime: 'image/jpeg' })).url; pv(); $('tf-st').textContent = window.t('uploaded'); }
    catch (err) { $('tf-st').textContent = ''; toast(window.t('uploadFailed') + err.message); }
  };
  f.onsubmit = async e => {
    e.preventDefault();
    const v = n => (f.elements[n] ? f.elements[n].value : '').trim();
    const theme = (f.querySelector('[data-tone][aria-checked="true"]') || {}).dataset?.tone || 'gospel';
    const btn = f.querySelector('[type=submit]'), label = btn.textContent;
    btn.disabled = true; btn.textContent = window.t('saving');
    try { await onSubmit({ title: v('title'), desc: v('desc'), start: v('start'), end: v('end'), theme, image: v('image'), myTitle: v('myTitle'), open: f.elements.open ? f.elements.open.checked : true }, v('myname')); }
    catch (err) { toast(err.message); btn.disabled = false; btn.textContent = label; }
  };
}
function newTeamFlow() {
  view(`${subbar(window.t('myTeams'), window.t('create'))}${teamForm(null, true)}<p class="caption" data-i18n="createHelp">建立後，你就是這個開展隊的負責人，可以發邀請連結給大家加入。</p>`);
  bindTeamForm(async (team, myname) => {
    const r = await api('createTeam', { team, name: myname });
    if (myname && ME) ME.name = myname;
    HOME = null; TEAM = null;
    teamFlow(r.team.id, 'mem', '');
    toast('開展隊建立好了，發邀請連結給大家吧');
  });
}

/* ================= 用邀請連結加入 ================= */
async function joinFlow(code) {
  view(loading());
  const r = await api('invite', { code });
  if (r.already) return teamFlow(r.team.id, 'rec', '');
  const t = r.team, th = themeOf(t);
  document.title = `加入「${t.title}」`;
  view(`<section class="solo" style="${themeVars(th)}">
    <div class="ticket"><div class="main">${t.image ? `<img class="join-img" src="${esc(t.image)}" alt="">` : ''}<p class="kicker">邀請你加入開展隊</p><h2 class="title">${esc(t.title)}</h2>
      <dl>${t.start || t.end ? `<dt>期間</dt><dd>${esc(periodLabel(t.start, t.end))}</dd>` : ''}<dt>負責人</dt><dd>${esc(t.owner)}</dd><dt>隊員</dt><dd>${r.memberCount} 人</dd></dl>
      ${t.desc ? `<p class="desc">${esc(t.desc)}</p>` : ''}</div>
      <div class="perf"></div>
      <div class="result-msg">${t.open ? `<label class="field"><span data-i18n="yourName">你的姓名（隊員會看到）</span><input id="j-name" maxlength="20" value="${esc(r.name)}"></label>
        <button class="btn send" type="button" id="j-go">加入開展隊</button>` : '<p>這個開展隊目前不開放加入，請向負責人詢問。</p>'}</div></div></section>`);
  const go = $('j-go');
  if (go) go.onclick = async () => {
    const name = $('j-name').value.trim();
    if (!name) { toast('請填寫姓名'); return; }
    go.disabled = true; go.textContent = '加入中…';
    try { const j = await api('joinTeam', { code, name }); HOME = null; if (ME) ME.name = name; toast('已加入，一起出去開展吧！'); teamFlow(j.teamId, 'rec', ''); }
    catch (e) { toast(e.message); go.disabled = false; go.textContent = '加入開展隊'; }
  };
}

/* ================= 我的資料 ================= */
async function myDataFlow() {
  setNav(null);
  view(loading());
  const d = await api('myData');
  if (ME) ME.friendLink = d.friendLink || '';
  view(`${subbar('返回', '我的資料')}
    <div class="panel">
      <label class="field"><span>姓名（顯示在開展隊、記名卡片上）</span><input id="md-name" value="${esc(d.name)}" maxlength="20"></label>
      <button class="btn send" type="button" id="md-save">儲存</button>
      <p class="muted small" style="margin-top:14px">加 LINE 好友的 QR 碼：${d.friendLink ? '已設定' : '還沒設定'}　<a href="#" data-act="friendSetup">${d.friendLink ? '修改' : '設定'}</a></p>
      <p class="muted" style="margin-top:14px">LINE：${esc(d.lineName || '')}・加入 ${d.teams} 個開展隊・記了 ${d.cards} 張名單</p>
      <p class="muted" style="margin-top:14px">刪除後，你的姓名、計數、你記的名單都會移除，並退出所有開展隊。你建立的開展隊要先刪除。</p>
      <button class="btn cancel" type="button" id="md-del" style="margin-top:10px">刪除我的資料</button>
    </div>`);
  $('md-save').onclick = async () => { try { const r = await api('saveProfile', { name: $('md-name').value.trim() }); if (ME) ME.name = r.profile.name; HOME = null; toast('已儲存'); } catch (e) { toast(e.message); } };
  $('md-del').onclick = async () => {
    if (!await confirmBox({ title: '刪除我的資料？', text: '你的姓名、計數和你記的所有名單都會刪除，無法復原。', ok: '刪除' })) return;
    try { const r = await api('deleteMyData'); setSession(null); view(`<section class="solo"><div class="ticket"><div class="main"><h2 class="title">已刪除你的資料</h2><p>已移除你的資料${r.cards ? `和 ${r.cards} 張名單` : ''}。</p></div></div></section>`); }
    catch (e) { toast(e.message); }
  };
}

/* ================= 安裝到手機桌面（PWA） ================= */
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function startInstall() {
  if (inClient()) { await LIFF_READY; liff.openWindow({ url: `${location.origin}${location.pathname}?install=1`, external: true }); return; }
  installFlow();
}
function installFlow() {
  setNav(null);
  document.title = '安裝「開展隊」';
  const steps = isIOS()
    ? `<ol class="install-steps"><li>用 <b>Safari</b> 開啟這個頁面</li><li>點下方的「分享」按鈕</li><li>往下滑，點「<b>加入主畫面</b>」</li><li>按右上角「新增」</li></ol>`
    : `<ol class="install-steps"><li>點上面的「安裝到手機桌面」</li><li>如果沒有反應：點瀏覽器右上角「⋮」選單</li><li>選「<b>安裝應用程式</b>」或「<b>加到主畫面</b>」</li></ol>`;
  view(`<section class="solo install">
    <img class="app-icon" src="icons/icon-192.png" alt="" width="96" height="96"><h1>開展隊</h1>
    <p class="muted">把「開展隊記錄彙整代禱平台」放到手機桌面，出去開展時一點就能記錄。</p>
    ${isStandalone() ? '<p class="posted">已經安裝好了，從桌面的圖示打開即可。</p>' : `<button class="btn send" id="do-install" ${isIOS() ? 'hidden' : ''}>安裝到手機桌面</button>${steps}`}
    <p class="muted small">第一次從桌面打開時，會請你用 LINE 帳號登入一次。</p>
    <button class="btn plain" style="margin-top:14px" onclick="location.href='${location.pathname}?pwa=1'">前往平台</button></section>`);
  const btn = $('do-install');
  if (btn) btn.onclick = async () => {
    if (!installPrompt) { toast('請依照下面的步驟，從瀏覽器選單安裝'); return; }
    installPrompt.prompt();
    const r = await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    toast(r && r.outcome === 'accepted' ? '安裝完成，可以從桌面打開了' : '已取消安裝');
  };
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  // 網頁是先用手機裡存的版本打開（比較快）；背景發現有新版時，提示使用者點一下更新
  let updShown = false;
  const askUpdate = () => { if (updShown || DEMO) return; updShown = true; notice('平台有新版本', '更新', () => location.reload()); };
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'page-updated') askUpdate(); });
  const hadCtl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl) askUpdate(); });
}
