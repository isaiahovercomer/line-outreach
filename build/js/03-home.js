/* ================= 入口 ================= */
let ME = null;     // { userId, name, isAdmin }
let HOME = null;   // 首頁的開展隊列表
async function main() {
  try {
    if (PARAMS.has('install')) return installFlow();
    // 從 liff.line.me 進來時，參數包在 liff.state 裡
    const st = PARAMS.get('liff.state');
    if (st) { const q = st.includes('?') ? st.slice(st.indexOf('?') + 1) : ''; new URLSearchParams(q).forEach((v, k) => PARAMS.set(k, v)); }
    // 主畫面的 App 第一次打開、還沒有通行證：用「交接登入」，在瀏覽器登入完自動帶回 App，之後 60 天不用再登入
    if (!DEMO && !getSession() && isStandalone() && !PARAMS.get('ho')) return appLoginFlow();
    if (!DEMO && !getSession()) {
      view(loading());
      await LIFF_READY;
      new URLSearchParams(location.search).forEach((v, k) => PARAMS.set(k, v));
      if (!liff.isLoggedIn()) { liff.login({ redirectUri: location.href }); return; }
      api('session').then(setSession).catch(() => {}); // 背景建立 60 天通行證
    }
    if (PARAMS.get('ho') && !DEMO) return handoffFlow(PARAMS.get('ho'));
    if (PARAMS.get('fwd') || DEMO_MODE === 'fwd') return forwardFlow(PARAMS.get('fwd') || 'invite');
    if (PARAMS.get('impses')) return importSesFlow(PARAMS.get('impses'));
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
/* ================= 主畫面 App 的登入交接 =================
   iPhone 主畫面的 App 和 Safari、LINE 的資料是分開的：在 App 裡登入 LINE 常常會跳到 Safari 或 LINE 完成，
   App 拿不到通行證，下次打開又要登入。改成：App 產生一個交接碼、用瀏覽器登入，登入完通行證存在交接碼底下，App 自動領回來。 */
const HO_KEY = 'outreach.handoff', HO_RE = /^[0-9a-f]{32}$/;
const randHex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
async function claimLogin(h) {
  try {
    const r = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'claimLogin', h }) }).then(x => x.json());
    if (r.ok && r.session && r.session.token) {
      setSession(r.session); try { localStorage.removeItem(HO_KEY); } catch (e) {}
      location.reload(); return true;
    }
  } catch (e) {}
  return false;
}
async function appLoginFlow() {
  view(loading());
  // App 自己還記得 LINE 登入：直接換一張 60 天通行證
  try { await LIFF_READY; if (liff.isLoggedIn()) { setSession(await api('session')); return main(); } } catch (e) {}
  let h = ''; try { h = localStorage.getItem(HO_KEY) || ''; } catch (e) {}
  if (!HO_RE.test(h)) { h = randHex(); try { localStorage.setItem(HO_KEY, h); } catch (e) {} }
  if (await claimLogin(h)) return; // 剛剛已經在瀏覽器登入好了
  const tid = PARAMS.get('t') || '';
  const url = `${location.origin}${location.pathname}?ho=${h}${tid ? `&t=${encodeURIComponent(tid)}` : ''}`;
  view(`<section class="solo"><div class="ticket"><div class="main"><p class="kicker">${window.t('app')}</p><h2 class="title">${window.t('appLoginTitle')}</h2>
      <p>${window.t('appLoginText')}</p></div><div class="perf"></div>
      <div class="result-msg"><a class="btn send" id="al-go" href="${esc(url)}" target="_blank" rel="noopener">${window.t('appLoginBtn')}</a>
        <p class="muted small" id="al-wait" hidden style="margin-top:12px">${window.t('appLoginWaiting')}</p>
        <button class="btn plain" type="button" id="al-here" style="margin-top:12px">${window.t('appLoginHere')}</button></div></div></section>`);
  let until = 0, timer = null;
  const tick = async () => {
    clearTimeout(timer);
    if (Date.now() > until) { $('al-wait') && ($('al-wait').hidden = true); return; }
    if (document.visibilityState === 'visible' && await claimLogin(h)) return;
    timer = setTimeout(tick, 3000);
  };
  const start = () => { until = Date.now() + 15 * 60000; if ($('al-wait')) $('al-wait').hidden = false; timer = setTimeout(tick, 3000); };
  $('al-go').onclick = start;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && until) tick(); });
  $('al-here').onclick = async () => { try { await LIFF_READY; liff.login({ redirectUri: location.href }); } catch (e) { toast(e.message); } };
}
/** 瀏覽器這邊：登入好後把通行證交給主畫面的 App */
async function handoffFlow(h) {
  view(loading());
  await api('handoff', { h });
  const tid = PARAMS.get('t') || '', back = `${location.pathname}${tid ? `?t=${encodeURIComponent(tid)}` : ''}`;
  setUrl(back);
  view(`<section class="solo"><div class="ticket"><div class="main"><p class="kicker">${window.t('app')}</p><h2 class="title">${window.t('handoffDone')}</h2>
      <p>${window.t('handoffDoneText')}</p></div><div class="perf"></div>
      <div class="result-msg"><a class="btn plain" href="${esc(back)}">${window.t(tid ? 'goTeam' : 'goPlatform')}</a></div></div></section>`);
}
Object.assign(I18N.zh, { appLoginTitle: '登入一次，60 天不用再登入', appLoginText: '這是第一次從手機主畫面打開。按下面的按鈕會開瀏覽器登入 LINE，登入完回到這裡，就會自動進去，之後 60 天打開都不用再登入。',
  appLoginBtn: '用 LINE 登入', appLoginWaiting: '登入完請回到這個 App，會自動進去…', appLoginHere: '在這個視窗登入',
  handoffDone: '登入完成', handoffDoneText: '請回到手機主畫面的 App，它會自動進去，之後 60 天不用再登入。這個視窗可以關掉。' });
Object.assign(I18N.en, { appLoginTitle: 'Sign in once for 60 days', appLoginText: 'This is the first time you opened the app from your home screen. Tap the button to sign in with LINE in your browser, then come back here: the app opens automatically and you won’t need to sign in again for 60 days.',
  appLoginBtn: 'Sign in with LINE', appLoginWaiting: 'After signing in, come back to this app. It will open automatically…', appLoginHere: 'Sign in in this window',
  handoffDone: 'Signed in', handoffDoneText: 'Go back to the app on your home screen. It will open automatically, and you won’t need to sign in again for 60 days. You can close this window.' });

/* ================= 轉傳圖卡：從 LINE 圖卡上的「轉傳到其他群組或好友」進來 ================= */
async function forwardFlow(kind) {
  view(loading());
  const code = PARAMS.get('code') || (DEMO ? 'K7Q2M9XA' : ''), tid = PARAMS.get('t') || (DEMO ? 'T1' : ''), sid = PARAMS.get('s') || (DEMO ? 'S5' : '');
  let msg, heading = '', back = '', backLabel = window.t('home');
  if (kind === 'invite') {
    const r = await api('invite', { code });
    msg = inviteFlex({ ...r.team, code }); heading = `${window.t('inviteTitle')}・${r.team.title}`;
    if (r.already) { back = `t=${encodeURIComponent(r.team.id)}`; backLabel = window.t('backToTeam'); } else back = `join=${encodeURIComponent(code)}`;
  } else {
    try { TEAM = await apiCached('team', { teamId: tid }); }
    catch (e) {
      if (e.message !== 'NOT_MEMBER') throw e;
      const j = PARAMS.get('j');
      view(`<section class="solo"><div class="ticket"><div class="main"><h2 class="title">${window.t('forwardTitle')}</h2><p>${window.t('forwardNeedMember')}</p></div></div>
        ${j ? `<a class="btn send" style="margin-top:16px" href="${esc(`?${DEMO ? 'demo&' : ''}join=${encodeURIComponent(j)}${sid ? `&s=${encodeURIComponent(sid)}` : ''}`)}">${window.t('joinTeam')}</a>` : ''}</section>`);
      return;
    }
    const s = sesById(sid); if (!s) throw new Error('找不到這個開展時段，可能已經被刪除');
    msg = kind === 'sum' ? sumFlex(s) : sesFlex(s); heading = `${TEAM.team.title}・${sesName(s)}（${kind === 'sum' ? window.t('sessionSummary') : sesLabel(s)}）`;
    back = `t=${encodeURIComponent(tid)}&s=${encodeURIComponent(sid)}${kind === 'sum' ? '&tab=ses' : ''}`; backLabel = window.t('backToTeam');
  }
  document.title = window.t('forwardTitle');
  view(`<section class="solo">
    <div class="ticket"><div class="main"><p class="kicker">${window.t('forwardTitle')}</p><p>${window.t('forwardCardIntro')}</p><h2 class="title">${esc(heading)}</h2><p class="muted small">${window.t('forwardHelp')}</p></div>
      <div class="perf"></div>
      <div class="result-msg"><button class="btn send" type="button" id="fw-go">${ICON.send} ${window.t('forwardPick')}</button></div></div>
    <button class="btn plain" type="button" id="fw-back" style="margin-top:14px">${esc(backLabel)}</button></section>`);
  $('fw-back').onclick = () => { location.href = `${location.pathname}?${DEMO ? 'demo&' : ''}${back}`; };
  $('fw-go').onclick = () => pickAndSend(msg, window.t('forwardDone'));
  if (!DEMO) pickAndSend(msg, window.t('forwardDone')); // 一進來就直接跳出 LINE 的群組、好友選單
}
/* ================= 活動登記平台的認領表 → 開展時段：選開展隊，一鍵建立 ================= */
function parseSlot(text, year) {
  const s = String(text || '');
  const dm = s.match(/(\d{1,2})\s*[\/月]\s*(\d{1,2})\s*日?/);
  const tm = s.match(/(\d{1,2})[:：](\d{2})\s*(?:[-~～–—至到]\s*(\d{1,2})[:：](\d{2}))?/);
  if (!dm || !tm) return null;
  const p2 = n => String(n).padStart(2, '0');
  const date = `${year}-${p2(dm[1])}-${p2(dm[2])}`;
  if (!parseYmd(date)) return null;
  const rest = s.replace(dm[0], ' ').replace(tm[0], ' ').replace(/[（(]\s*[日一二三四五六天]\s*[）)]|[（(]\s*(Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*\.?\s*[）)]/i, ' ').replace(/\s+/g, ' ').trim();
  return { date, start: `${p2(tm[1])}:${tm[2]}`, end: tm[3] ? `${p2(tm[3])}:${tm[4]}` : '', place: rest.slice(0, 80) };
}
async function importSesFlow(code) {
  view(loading());
  let data;
  try { data = unb64uJson(code); } catch (e) { throw new Error('匯入連結不完整，請回活動登記平台再按一次'); }
  const year = +data.y || now().getFullYear();
  const slots = (data.s || []).map(([text, names, people]) => ({ text, names: names || [], people: people || [], p: parseSlot(text, year) }));
  HOME = await apiCached('home');
  const teams = HOME.teams || [];
  if (!teams.length) { view(`<section class="solo"><div class="ticket"><div class="main"><h2 class="title">${t('impTitle')}</h2><p>${t('impNoTeam')}</p></div></div></section>`); return; }
  let tid = PARAMS.get('t') || teams[0].id, team = null;
  const draw = async () => {
    view(loading());
    try { team = await apiCached('team', { teamId: tid }); } catch (e) { toast(e.message); team = null; }
    const has = (p, text) => team && findSlotSession(team.sessions, text, p);
    view(`<section class="solo"><div class="ticket"><div class="main">
      <p class="kicker">${t('impTitle')}</p><h2 class="title">${esc(data.t || '')}</h2><p class="muted small">${t('impHelp')}</p>
      <label class="field"><span>${t('impTeam')}</span><select id="imp-team">${teams.map(x => `<option value="${esc(x.id)}" ${x.id === tid ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
      <div class="cf-list">${slots.map((x, i) => { const bad = !x.p, dup = !!has(x.p, x.text), skip = bad || (dup && !x.people.length); return `<label class="check cf-item ${skip ? 'off' : ''}"><input type="checkbox" name="imp" value="${i}" ${skip ? '' : 'checked'} ${bad ? 'disabled' : ''}><span><b>${esc(x.p ? `${dayLabel(x.p.date)} ${x.p.start}${x.p.end ? '-' + x.p.end : ''}` : x.text)}</b><small>${esc(x.p ? x.p.place : '')}${x.names.length ? `・${esc(window.t('impNoteNames', { names: x.names.join('、') }))}` : ''}${bad ? ` ⚠ ${t('impBad')}` : dup ? ` ・${x.people.length ? t('impDupJoin') : t('impDup')}` : ''}</small></span></label>`; }).join('')}</div>
      <button class="btn send" type="button" id="imp-go"></button></div></div></section>`);
    const go = $('imp-go'), pick = () => [...document.querySelectorAll('[name=imp]:checked')].map(x => slots[+x.value]);
    const sync = () => { go.textContent = window.t('impGo', { n: pick().length }); go.disabled = !pick().length; };
    document.querySelectorAll('[name=imp]').forEach(x => x.onchange = sync); sync();
    $('imp-team').onchange = e => { tid = e.target.value; draw(); };
    go.onclick = async () => {
      const list = pick(); if (!list.length) return;
      go.disabled = true; go.textContent = t('impWorking');
      let n = 0;
      try {
        let joined = 0;
        for (const x of list) {
          let sid = (has(x.p, x.text) || {}).id;
          if (!sid) {
            const note = x.names.length ? window.t('impNoteNames', { names: x.names.join('、') }).slice(0, 300) : '';
            const r = await api('createSessions', { teamId: tid, ses: { title: '', place: x.p.place, items: ITEMS.map(i => i.k), note, color: '' }, slots: [{ date: x.p.date, start: x.p.start, end: x.p.end }] });
            sid = r.ids && r.ids[0]; n++;
          }
          // 認領的人自動加入這個開展時段（還不是隊員的會一起加成隊員）
          if (sid && x.people.length) joined += (await api('addSessionParts', { teamId: tid, sessionId: sid, people: x.people })).added || 0;
        }
        toast(window.t('impDone', { n }) + (joined ? window.t('impJoined', { n: joined }) : ''));
        afterWrite && afterWrite('createSessions');
        location.href = `${location.pathname}?${DEMO ? 'demo&' : ''}t=${encodeURIComponent(tid)}`;
      } catch (e) { toast(n ? `${window.t('impDone', { n })}；${e.message}` : e.message); go.disabled = false; sync(); }
    };
  };
  await draw();
}
function fatal(e) {
  view(`<section class="solo"><div class="ticket"><div class="main"><h2 class="title">${window.t('cannotOpen')}</h2><p>${esc(e.message)}</p><p class="muted">${window.t('reopenLine')}</p></div></div>
    <button class="btn plain" style="margin-top:16px" onclick="location.href=location.pathname${DEMO ? "+'?demo'" : ''}">${window.t('home')}</button></section>`);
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
  LANG_REFRESH = () => {
    const isNew = !!f.elements.myTitle;
    applyI18n();
    f.querySelector('[type=submit]').textContent = window.t(isNew ? 'create' : 'save');
    f.querySelectorAll('[data-tone]').forEach(button => {
      const icon = button.querySelector('i');
      button.textContent = window.t(`theme_${button.dataset.tone}`);
      if (icon) button.prepend(icon);
    });
    const bar = document.querySelector('.subbar');
    if (bar) {
      const back = bar.querySelector('.back'), heading = bar.querySelector('h1');
      if (back) back.textContent = `‹ ${window.t(isNew ? 'myTeams' : 'members')}`;
      if (heading) heading.textContent = window.t(isNew ? 'create' : 'teamSettings');
    }
  };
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
    toast(window.t('createdTeam'));
  });
}

/* ================= 用邀請連結加入 ================= */
/* 從活動登記平台認領完按「加入開展隊」來的：帶著自己認領的時段（cl），加入開展隊後自動加入這些開展時段 */
const claimInfo = () => { try { const c = PARAMS.get('cl'); return c ? unb64uJson(c) : null; } catch (e) { return null; } };
const cleanName = s => String(s || '').replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
/** 認領表上的時段文字 → 開展隊裡對應的開展時段（同日期、同開始時間；有好幾個時再比地點） */
function findSlotSession(sessions, text, p) {
  if (!p) return null;
  const c = sessions.filter(x => x.date === p.date && (x.start || '') === p.start);
  return c.find(x => slotText(x) === text) || c.find(x => x.place && String(text).includes(x.place)) || (c.length === 1 ? c[0] : null);
}
async function autoJoinClaimed(teamId) {
  const cl = claimInfo(); if (!cl || !Array.isArray(cl.s) || !cl.s.length) return 0;
  const tm = await api('team', { teamId });
  let n = 0;
  for (const text of cl.s.slice(0, 20)) {
    const s = findSlotSession(tm.sessions, text, parseSlot(text, +cl.y || now().getFullYear()));
    if (s && !s.parts.some(p => p.userId === tm.me.userId)) { await api('joinSession', { teamId, sessionId: s.id }); n++; }
  }
  if (n) toast(window.t('claimJoined', { n }));
  return n;
}
async function joinFlow(code, cached = null, draft = null) {
  if (!cached) view(loading());
  const r = cached || await api('invite', { code });
  if (r.already) { await autoJoinClaimed(r.team.id).catch(e => toast(e.message)); return teamFlow(r.team.id, 'rec', PARAMS.get('s') || ''); }
  const t = r.team, th = themeOf(t);
  document.title = `${window.t('joinTeam')}: ${t.title}`;
  view(`<section class="solo" style="${themeVars(th)}">
    <div class="ticket"><div class="main">${t.image ? `<img class="join-img" src="${esc(t.image)}" alt="">` : ''}<p class="kicker">${window.t('inviteTitle')}</p><h2 class="title">${esc(t.title)}</h2>
      <dl>${t.start || t.end ? `<dt>${window.t('period')}</dt><dd>${esc(periodLabel(t.start, t.end))}</dd>` : ''}<dt>${window.t('owner')}</dt><dd>${esc(t.owner)}</dd><dt>${window.t('members')}</dt><dd>${window.t('teamMembersCount',{count:r.memberCount})}</dd></dl>
      ${t.desc ? `<p class="desc">${esc(t.desc)}</p>` : ''}</div>
      <div class="perf"></div>
      <div class="result-msg">${t.open ? `<label class="field"><span data-i18n="yourName">你的姓名（隊員會看到）</span><input id="j-name" maxlength="20" value="${esc(r.name || cleanName((claimInfo() || {}).n))}">${claimInfo() ? `<p class="muted small">${window.t('claimJoinHint')}</p>` : ''}</label>
        <button class="btn send" type="button" id="j-go">${window.t('joinTeam')}</button>` : `<p>${window.t('joiningClosed')}</p>`}</div></div></section>`);
  if (draft !== null && $('j-name')) $('j-name').value = draft;
  LANG_REFRESH = () => joinFlow(code, r, $('j-name') ? $('j-name').value : null);
  const go = $('j-go');
  if (go) go.onclick = async () => {
    const name = $('j-name').value.trim();
    if (!name) { toast('請填寫姓名'); return; }
    go.disabled = true; go.textContent = window.t('joining');
    try { const j = await api('joinTeam', { code, name }); HOME = null; if (ME) ME.name = name; toast(window.t('joinedTeam')); await autoJoinClaimed(j.teamId).catch(e => toast(e.message)); teamFlow(j.teamId, 'rec', PARAMS.get('s') || ''); } // 從時段圖卡來的，加入後直接到那個時段
    catch (e) { toast(e.message); go.disabled = false; go.textContent = window.t('joinTeam'); }
  };
}

/* ================= 我的資料 ================= */
async function myDataFlow(cached = null, draft = null) {
  setNav(null);
  if (!cached) view(loading());
  const d = cached || await api('myData');
  if (ME) ME.friendLink = d.friendLink || '';
  view(`${subbar(window.t('ui37'), window.t('myData'))}
    <div class="panel">
      <label class="field"><span>${window.t('profileName')}</span><input id="md-name" value="${esc(d.name)}" maxlength="20"></label>
      <button class="btn send" type="button" id="md-save">${window.t('save')}</button>
      <p class="muted small" style="margin-top:14px">${window.t('addLine')} QR：${window.t(d.friendLink ? 'qrConfigured' : 'qrNotConfigured')}　<a href="#" data-act="friendSetup">${window.t(d.friendLink ? 'edit' : 'setup')}</a></p>
      <p class="muted" style="margin-top:14px">LINE：${esc(d.lineName || '')}・${window.t('profileStats',{teams:d.teams,cards:d.cards})}</p>
      <p class="muted" style="margin-top:14px">${window.t('profileDeleteHelp')}</p>
      <button class="btn cancel" type="button" id="md-del" style="margin-top:10px">${window.t('deleteProfile')}</button>
    </div>`);
  if (draft !== null) $('md-name').value = draft;
  LANG_REFRESH = () => myDataFlow(d, $('md-name').value);
  $('md-save').onclick = async () => { try { const r = await api('saveProfile', { name: $('md-name').value.trim() }); if (ME) ME.name = r.profile.name; HOME = null; toast('已儲存'); } catch (e) { toast(e.message); } };
  $('md-del').onclick = async () => {
    if (!await confirmBox({ title: window.t('deleteProfileConfirm'), text: window.t('deleteProfileWarning'), ok: '刪除' })) return;
    try { const r = await api('deleteMyData'); dropCounts(() => true); setSession(null); view(`<section class="solo"><div class="ticket"><div class="main"><h2 class="title">${window.t('profileDeleted')}</h2><p>${window.t('profileRemoved',{count:r.cards || 0})}</p></div></div></section>`); }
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
/* ---------- 只把「這個開展隊」放到手機桌面：圖示名字是開展隊名稱，點開直接進這個開展隊 ---------- */
const teamInstallUrl = t => `${location.origin}${location.pathname}?install=1&t=${encodeURIComponent(t.id)}&n=${encodeURIComponent(String(t.title || '').slice(0, 40))}`;
async function startTeamInstall() {
  const url = teamInstallUrl(TEAM.team);
  if (DEMO) { toast(url.slice(0, 90)); return; }
  if (inClient()) { await LIFF_READY; liff.openWindow({ url, external: true }); return; } // LINE 裡不能安裝，改用手機瀏覽器打開
  location.href = url;
}
/** 確認每隊的安裝設定拿得到；拿不到（例如還沒部署伺服器小程式）就在網頁裡直接產生一份 */
async function ensureTeamManifest(tid, name) {
  const link = document.querySelector('link[rel=manifest]');
  try { const r = await fetch(link.href, { cache: 'no-cache' }); if (/json/.test(r.headers.get('content-type') || '')) return; } catch (e) {}
  const base = location.origin + location.pathname, abs = u => new URL(u, base).href;
  const m = { id: abs(`./?t=${tid}`), name, short_name: name.slice(0, 12), lang: 'zh-Hant', start_url: abs(`./?t=${encodeURIComponent(tid)}&pwa=1`), scope: abs('./'), display: 'standalone', background_color: '#F7F4EC', theme_color: '#22483A',
    icons: [{ src: abs('icons/icon-192.png'), sizes: '192x192', type: 'image/png' }, { src: abs('icons/icon-512.png'), sizes: '512x512', type: 'image/png' }, { src: abs('icons/maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
  link.href = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/manifest+json' }));
}
function installFlow() {
  const tid = (PARAMS.get('t') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40), tname = (PARAMS.get('n') || '').slice(0, 40) || window.t('installTitle');
  // 從桌面圖示打開時（有些手機會存成安裝頁的網址），直接進這個開展隊
  if (tid && isStandalone()) { location.replace(`${location.pathname}?t=${encodeURIComponent(tid)}&pwa=1`); return; }
  if (tid) ensureTeamManifest(tid, tname);
  setNav(null);
  document.title = tid ? tname : window.t('install');
  const steps = `<ol class="install-steps">${window.t(isIOS() ? 'iosSteps' : 'androidSteps')}</ol>`;
  view(`<section class="solo install">
    <img class="app-icon" src="icons/icon-192.png" alt="" width="96" height="96"><h1>${tid ? esc(tname) : window.t('installTitle')}</h1>
    <p class="muted">${tid ? window.t('teamInstallDescription', { name: esc(tname) }) : window.t('installDescription')}</p>
    ${isStandalone() ? `<p class="posted">${window.t('installed')}</p>` : `<button class="btn send" id="do-install" ${isIOS() ? 'hidden' : ''}>${window.t('install')}</button>${steps}`}
    <p class="muted small">${window.t('installLogin')}</p>
    <a class="btn plain" style="margin-top:14px" href="${esc(`${location.pathname}?${tid ? `t=${encodeURIComponent(tid)}&` : ''}pwa=1`)}">${window.t(tid ? 'goTeam' : 'goPlatform')}</a></section>`);
  LANG_REFRESH = installFlow;
  const btn = $('do-install');
  if (btn) btn.onclick = async () => {
    if (!installPrompt) { toast(window.t('installHelp')); return; }
    installPrompt.prompt();
    const r = await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    toast(window.t(r && r.outcome === 'accepted' ? 'installDone' : 'installCanceled'));
  };
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  // 網頁是先用手機裡存的版本打開（比較快）；背景發現有新版時，提示使用者點一下更新
  let updShown = false;
  const askUpdate = () => { if (updShown || DEMO) return; updShown = true; notice(window.t('updateAvailable'), window.t('update'), () => location.reload()); };
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'page-updated') askUpdate(); });
  const hadCtl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl) askUpdate(); });
}
