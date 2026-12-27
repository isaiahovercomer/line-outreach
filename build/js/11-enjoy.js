/* ================= 出訪享受材料：出訪前一起禱讀經節、禱唱詩歌 =================
   全隊同步：任何隊員選了一段，其他隊員的手機自動跳出同一段（停在開展隊頁約 20 秒內；之後 3 小時內打開也會跳出）。
   用過的全隊一起變灰、排到後面；全部用過一輪後自動重新開始。後端沒有回應時，先記在這支手機上 */
const enjoyKey = () => `outreach.enjoy.${TEAM ? TEAM.team.id : ''}`;
const ENJOY_WINDOW = 3 * 3600 * 1000; // 3 小時內打開開展隊，還會跳出別人選的材料
function enjoyUsed() {
  if (TEAM && TEAM.enjoy) return { v: [...TEAM.enjoy.used.v], h: [...TEAM.enjoy.used.h] };
  try { const o = JSON.parse(localStorage.getItem(enjoyKey()) || '{}'); return { v: o.v || [], h: o.h || [] }; } catch (e) { return { v: [], h: [] }; }
}
function enjoySave(u) { if (TEAM && TEAM.enjoy) TEAM.enjoy.used = u; try { localStorage.setItem(enjoyKey(), JSON.stringify(u)); } catch (e) {} }
/** 後端回來的最新狀態：更新畫面上的灰階，必要時跳出別人選的材料 */
function enjoyApply(st) {
  if (!TEAM || !st) return;
  TEAM.enjoy = st;
  if (PAGE === 'enjoy' && !document.querySelector('.modal')) enjoyFlow(true);
  enjoyCheck();
}
const enjoySeenKey = () => `outreach.enjoySeen.${TEAM ? TEAM.team.id : ''}`;
const enjoySig = c => c ? `${c.id}@${c.at}` : '';
function enjoyMarkSeen(c) { try { localStorage.setItem(enjoySeenKey(), enjoySig(c)); } catch (e) {} }
/** 有別人新選的材料（3 小時內、我還沒看過）→ 跳出浮動視窗；正在編輯或已經開著視窗就等下一次 */
function enjoyCheck() {
  const c = TEAM && TEAM.enjoy && TEAM.enjoy.cur;
  if (!c || c.uid === TEAM.me.userId || Date.now() - Date.parse(c.at) > ENJOY_WINDOW) return;
  let seen = ''; try { seen = localStorage.getItem(enjoySeenKey()) || ''; } catch (e) {}
  if (seen === enjoySig(c) || busy() || TOUR) return;
  enjoyMarkSeen(c);
  enjoyOpen(c.id, c);
}
let ENJOY_TAB = 'v';
const enjoyList = k => k === 'v' ? ENJOY.verses : ENJOY.hymns;
/** 經文：多節時每節前面加小節號 */
const vPlain = x => x.vs.map(([n, t]) => (x.vs.length > 1 && n ? `${n} ` : '') + t).join('');
const vHtml = x => x.vs.map(([n, t]) => (x.vs.length > 1 && n ? `<sup>${n}</sup>` : '') + esc(t)).join('');
const isExtra = x => (x.src || []).some(s => s.startsWith('補充'));
const extraTag = x => isExtra(x) ? `<em class="ej-tag">${window.t('enjoyExtra')}</em>` : '';
const hymnUrl = h => `https://www.hymnal.net/zh/hymn/${h.book}/${h.no}`;
const hymnLabel = h => `${h.book === 'ts' ? window.t('enjoyHymnTs') : window.t('enjoyHymnCh')} ${h.no}`;

function enjoyBtn() {
  return `<button class="enjoy-btn" type="button" data-act="enjoy"><span class="ej-ic" aria-hidden="true">${ICON.leaf}</span><span class="ej-tx"><b>${window.t('enjoyTitle')}</b><small>${window.t('enjoySub')}</small></span><span class="ej-go" aria-hidden="true">›</span></button>`;
}
function enjoyFlow(keepScroll) {
  NAV++; setNav(TAB);
  const used = enjoyUsed(), list = enjoyList(ENJOY_TAB), u = used[ENJOY_TAB];
  const fresh = list.filter(x => !u.includes(x.id)), done = list.filter(x => u.includes(x.id));
  const row = x => ENJOY_TAB === 'v'
    ? `<button class="ej-item" type="button" data-act="enjoyOpen" data-id="${x.id}"><b>${esc(x.ref)}${extraTag(x)}</b><span>${esc(vPlain(x))}</span></button>`
    : `<button class="ej-item" type="button" data-act="enjoyOpen" data-id="${x.id}"><b>${esc(hymnLabel(x))}${extraTag(x)}</b><span>${esc(x.title)}・${esc(x.part)}</span></button>`;
  view(`<div class="team-wrap" style="${themeVars(themeOf(TEAM.team))}">${subbar(window.t('ui37'), window.t('enjoyTitle'), 'backRec')}
    <div class="panel enjoy">
      <div class="seg ej-tabs"><button type="button" class="${ENJOY_TAB === 'v' ? 'on' : ''}" data-act="enjoyTab" data-k="v">${window.t('enjoyVerses')}<small>${ENJOY.verses.length}</small></button><button type="button" class="${ENJOY_TAB === 'h' ? 'on' : ''}" data-act="enjoyTab" data-k="h">${window.t('enjoyHymns')}<small>${ENJOY.hymns.length}</small></button></div>
      <button class="btn send ej-rand" type="button" data-act="enjoyRandom">${ICON.shuffle} ${window.t('enjoyRandom')}</button>
      <p class="muted small">${window.t('enjoyHelp', { left: fresh.length, all: list.length })}</p>
      <div class="ej-list">${fresh.map(row).join('')}</div>
      ${done.length ? `<details class="ej-used"><summary>${window.t('enjoyUsedN', { n: done.length })}</summary><div class="ej-list used">${done.map(row).join('')}</div><button class="link-btn" type="button" data-act="enjoyReset">${window.t('enjoyReset')}</button></details>` : ''}
      <p class="muted small ej-src">${window.t('enjoySrc')}</p>
    </div></div>`, keepScroll);
  PAGE = 'enjoy'; pushBack();
}
function enjoyOpen(id, from) {
  const k = id[0], item = enjoyList(k).find(x => x.id === id); if (!item) return;
  const u = enjoyUsed(); if (!u[k].includes(id)) { u[k].push(id); enjoySave(u); }
  if (!from) { // 我選的：告訴全隊
    const tid = TEAM.team.id;
    api('enjoyPick', { teamId: tid, id }).then(r => { if (TEAM && TEAM.team.id === tid) { TEAM.enjoy = r.enjoy; enjoyMarkSeen(r.enjoy.cur); } }).catch(() => {});
  }
  const who = from ? `<p class="ej-who">${ICON.leaf}<span>${window.t('enjoyPickedBy', { name: esc(from.by || '') })}</span></p>` : '';
  const src = `<p class="ej-from">${isExtra(item) ? window.t('enjoyExtraFrom') : window.t('enjoyFrom') + item.src.map(esc).join('；')}</p>`;
  const body = k === 'v'
    ? `<p class="kicker">${window.t('enjoyVerses')}</p><h2 class="ej-ref">${esc(item.ref)}<small>${esc(item.book)}</small></h2><p class="ej-text" id="ej-text">${vHtml(item)}</p>${src}
       <div class="btn-row"><button type="button" class="btn plain" data-act="enjoyCopy" data-id="${id}">${ICON.copy} ${window.t('copy')}</button><button type="button" class="btn plain" data-act="enjoyRandom">${ICON.shuffle} ${window.t('enjoyNext')}</button></div>`
    : `<p class="kicker">${window.t('enjoyHymns')}</p><h2 class="ej-ref">${esc(hymnLabel(item))}<small>${esc(item.title)}</small></h2><p class="ej-part">${window.t('enjoyPart')}${esc(item.part)}</p><p class="muted small">${window.t('enjoyHymnHelp')}</p>${src}
       <button type="button" class="btn send" data-act="openUrl" data-url="${esc(hymnUrl(item))}">${window.t('enjoyOpenLyrics')}</button>
       <div class="btn-row" style="margin-top:8px"><button type="button" class="btn plain" data-act="enjoyCopy" data-id="${id}">${ICON.copy} ${window.t('copy')}</button><button type="button" class="btn plain" data-act="enjoyRandom">${ICON.shuffle} ${window.t('enjoyNext')}</button></div>`;
  sheetBox(`<div class="ej-sheet">${who}${body}<button type="button" class="btn plain" data-close style="margin-top:10px;width:100%">${window.t('close')}</button></div>`);
  if (PAGE === 'enjoy') enjoyFlow(true); // 背後的列表跟著變灰
}
function enjoyRandom() {
  const k = ENJOY_TAB, list = enjoyList(k), u = enjoyUsed();
  let pool = list.filter(x => !u[k].includes(x.id));
  if (!pool.length) { u[k] = []; enjoySave(u); pool = list; toast(window.t('enjoyRestart')); api('enjoyReset', { teamId: TEAM.team.id, k }).catch(() => {}); }
  enjoyOpen(pool[Math.floor(Math.random() * pool.length)].id);
}
Object.assign(ACTS, {
  enjoy: () => { flushCounts && flushCounts(); enjoyFlow(); },
  enjoyTab: b => { ENJOY_TAB = b.dataset.k; enjoyFlow(); },
  enjoyOpen: b => enjoyOpen(b.dataset.id),
  enjoyRandom: () => enjoyRandom(),
  enjoyReset: () => { const u = enjoyUsed(), k = ENJOY_TAB; u[k] = []; enjoySave(u); enjoyFlow(true); api('enjoyReset', { teamId: TEAM.team.id, k }).then(r => enjoyApply(r.enjoy)).catch(() => {}); },
  enjoyCopy: b => {
    const id = b.dataset.id, k = id[0], x = enjoyList(k).find(y => y.id === id);
    copyText(k === 'v' ? `${x.ref}\n${vPlain(x)}` : `${hymnLabel(x)} ${x.title}（${x.part}）\n${hymnUrl(x)}`);
  },
});
/* 停在開展隊頁或享受材料頁時，每 20 秒問一次後端：有人選了新材料就跳出來 */
setInterval(async () => {
  if (!TEAM || document.visibilityState !== 'visible' || !(PAGE === 'team' || PAGE === 'enjoy' || PAGE === 'tt')) return;
  try { const tid = TEAM.team.id, r = await api('enjoyState', { teamId: tid }); if (TEAM && TEAM.team.id === tid) { enjoyApply(r.enjoy); if (r.ttVer) ttRefresh(r.ttVer); } } catch (e) {} // 時間表有人改了也一起更新
}, 20000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && TEAM && PAGE === 'team') api('enjoyState', { teamId: TEAM.team.id }).then(r => enjoyApply(r.enjoy)).catch(() => {}); });
