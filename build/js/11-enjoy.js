/* ================= 出訪享受材料：出訪前一起禱讀經節、禱唱詩歌 =================
   同一個開展隊用過的先變灰、排到後面；全部用過一輪後自動重新開始（記在這支手機上，每隊分開） */
const enjoyKey = () => `outreach.enjoy.${TEAM ? TEAM.team.id : ''}`;
function enjoyUsed() { try { const o = JSON.parse(localStorage.getItem(enjoyKey()) || '{}'); return { v: o.v || [], h: o.h || [] }; } catch (e) { return { v: [], h: [] }; } }
function enjoySave(u) { try { localStorage.setItem(enjoyKey(), JSON.stringify(u)); } catch (e) {} }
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
function enjoyFlow() {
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
    </div></div>`);
}
function enjoyOpen(id) {
  const k = id[0], item = enjoyList(k).find(x => x.id === id); if (!item) return;
  const u = enjoyUsed(); if (!u[k].includes(id)) { u[k].push(id); enjoySave(u); }
  const src = `<p class="ej-from">${isExtra(item) ? window.t('enjoyExtraFrom') : window.t('enjoyFrom') + item.src.map(esc).join('；')}</p>`;
  const body = k === 'v'
    ? `<p class="kicker">${window.t('enjoyVerses')}</p><h2 class="ej-ref">${esc(item.ref)}<small>${esc(item.book)}</small></h2><p class="ej-text" id="ej-text">${vHtml(item)}</p>${src}
       <div class="btn-row"><button type="button" class="btn plain" data-act="enjoyCopy" data-id="${id}">${ICON.copy} ${window.t('copy')}</button><button type="button" class="btn plain" data-act="enjoyRandom">${ICON.shuffle} ${window.t('enjoyNext')}</button></div>`
    : `<p class="kicker">${window.t('enjoyHymns')}</p><h2 class="ej-ref">${esc(hymnLabel(item))}<small>${esc(item.title)}</small></h2><p class="ej-part">${window.t('enjoyPart')}${esc(item.part)}</p><p class="muted small">${window.t('enjoyHymnHelp')}</p>${src}
       <button type="button" class="btn send" data-act="openUrl" data-url="${esc(hymnUrl(item))}">${window.t('enjoyOpenLyrics')}</button>
       <div class="btn-row" style="margin-top:8px"><button type="button" class="btn plain" data-act="enjoyCopy" data-id="${id}">${ICON.copy} ${window.t('copy')}</button><button type="button" class="btn plain" data-act="enjoyRandom">${ICON.shuffle} ${window.t('enjoyNext')}</button></div>`;
  sheetBox(`<div class="ej-sheet">${body}<button type="button" class="btn plain" data-close style="margin-top:10px;width:100%">${window.t('close')}</button></div>`);
  if (PAGE !== 'team') enjoyFlow(); // 背後的列表跟著變灰
}
function enjoyRandom() {
  const k = ENJOY_TAB, list = enjoyList(k), u = enjoyUsed();
  let pool = list.filter(x => !u[k].includes(x.id));
  if (!pool.length) { u[k] = []; enjoySave(u); pool = list; toast(window.t('enjoyRestart')); }
  enjoyOpen(pool[Math.floor(Math.random() * pool.length)].id);
}
Object.assign(ACTS, {
  enjoy: () => { flushCounts && flushCounts(); enjoyFlow(); },
  enjoyTab: b => { ENJOY_TAB = b.dataset.k; enjoyFlow(); },
  enjoyOpen: b => enjoyOpen(b.dataset.id),
  enjoyRandom: () => enjoyRandom(),
  enjoyReset: () => { const u = enjoyUsed(); u[ENJOY_TAB] = []; enjoySave(u); enjoyFlow(); },
  enjoyCopy: b => {
    const id = b.dataset.id, k = id[0], x = enjoyList(k).find(y => y.id === id);
    copyText(k === 'v' ? `${x.ref}\n${vPlain(x)}` : `${hymnLabel(x)} ${x.title}（${x.part}）\n${hymnUrl(x)}`);
  },
});
