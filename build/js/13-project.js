/* ================= 代禱牆一鍵投影：全螢幕、大字，可投到電視或投影機 =================
   第一頁是整面牆，接著福／家／排／區各一頁，有迫切代禱再一頁；左右鍵、點兩側或滑動換頁，也可以自動輪播 */
let PROJ = null;
function projSlides() {
  const s = [{ k: 'all' }];
  FLAGS.forEach(f => s.push({ k: f.k, f }));
  if (TEAM.cards.some(c => c.urgent)) s.push({ k: 'urgent' });
  return s;
}
const projName = (c, small) => `<span class="pj-n ${c.urgent ? 'hot' : ''} ${c.baptized ? 'bapt' : ''}">${c.baptized ? ICON.party : c.urgent ? ICON.star : ''}${esc(c.name || window.t('unnamed'))}${small ? '' : `<small>${esc(c.owner || '')}</small>`}</span>`;
function projSlideHtml(sl) {
  const head = (title, n, color) => `<div class="pj-h"><p class="pj-team">${esc(TEAM.team.title)}・${window.t('prayerWall')}</p><h1 style="${color ? `--fc:${color}` : ''}">${title}${n != null ? `<span class="pj-c">${n}</span>` : ''}</h1></div>`;
  if (sl.k === 'all') {
    return `${head(window.t('prayerWall'))}<div class="pj-all">${FLAGS.map(f => { const l = prayNames(f.k); return `<section style="--fc:${f.color}"><h2><b>${flagShort(f)}</b>${esc(flagLong(f))}<span class="pj-c">${l.length}</span></h2><div class="pj-names sm">${l.map(c => projName(c, true)).join('') || '<span class="pj-empty">—</span>'}</div></section>`; }).join('')}</div>`;
  }
  if (sl.k === 'urgent') {
    const l = sortCards(TEAM.cards.filter(c => c.urgent));
    return `${head(`${ICON.star} ${window.t('urgentPrayer')}`, l.length, '#B03A2E')}<div class="pj-names ${l.length > 24 ? 'md' : ''}">${l.map(c => projName(c)).join('')}</div>`;
  }
  const l = prayNames(sl.k);
  return `${head(`<b class="pj-ch">${flagShort(sl.f)}</b>${esc(flagLong(sl.f))}`, l.length, sl.f.color)}<div class="pj-names ${l.length > 40 ? 'sm' : l.length > 20 ? 'md' : ''}">${l.map(c => projName(c)).join('') || `<span class="pj-empty">${window.t('projEmpty')}</span>`}</div>`;
}
function projOpen(startKey) {
  projClose(true);
  const slides = projSlides();
  const box = document.createElement('div');
  box.id = 'proj'; box.className = 'proj'; box.setAttribute('role', 'dialog');
  box.style.cssText = themeVars(themeOf(TEAM.team));
  document.body.append(box);
  PROJ = { box, slides, i: Math.max(0, slides.findIndex(s => s.k === startKey)), timer: 0, tipped: false };
  projDraw();
  const el = document.documentElement;
  (box.requestFullscreen || box.webkitRequestFullscreen || (() => Promise.reject())).call(box).then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
  let sx = 0;
  box.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) projGo(dx < 0 ? 1 : -1); });
}
function projDraw() {
  if (!PROJ) return;
  const { box, slides, i } = PROJ;
  box.innerHTML = `<div class="pj-slide" key="${i}">${projSlideHtml(slides[i])}</div>
    <button class="pj-nav prev" type="button" data-act="projGo" data-d="-1" aria-label="${window.t('projPrev')}">‹</button>
    <button class="pj-nav next" type="button" data-act="projGo" data-d="1" aria-label="${window.t('projNext')}">›</button>
    <div class="pj-bar">
      <span class="pj-dots">${slides.map((s, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</span>
      <button type="button" data-act="projAuto">${PROJ.timer ? window.t('projStop') : window.t('projAuto')}</button>
      <button type="button" data-act="projFull">${window.t('projFull')}</button>
      <button type="button" data-act="projClose" aria-label="${window.t('close')}">✕</button>
    </div>
    ${PROJ.tipped ? '' : `<p class="pj-tip">${window.t('projTip')}</p>`}`;
  if (!PROJ.tipped) setTimeout(() => { if (PROJ) { PROJ.tipped = true; const tp = PROJ.box.querySelector('.pj-tip'); tp && tp.remove(); } }, 6000);
}
function projGo(d) { if (!PROJ) return; const n = PROJ.slides.length; PROJ.i = (PROJ.i + d + n) % n; PROJ.tipped = true; projDraw(); }
function projClose(silent) {
  if (!PROJ) return;
  clearInterval(PROJ.timer); PROJ.box.remove(); PROJ = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
}
document.addEventListener('keydown', e => {
  if (!PROJ) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); projGo(1); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); projGo(-1); }
  else if (e.key === 'Escape' && !document.fullscreenElement) projClose();
});
document.addEventListener('fullscreenchange', () => { /* 退出全螢幕時保留投影畫面，按 ✕ 才關閉 */ });
Object.assign(ACTS, {
  project: b => projOpen(b.dataset.k || 'all'),
  projGo: b => projGo(+b.dataset.d),
  projClose: () => projClose(),
  projFull: () => { const b = PROJ && PROJ.box; if (!b) return; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else (b.requestFullscreen || b.webkitRequestFullscreen).call(b).catch(() => toast(window.t('projNoFull'))); },
  projAuto: () => { if (!PROJ) return; if (PROJ.timer) { clearInterval(PROJ.timer); PROJ.timer = 0; } else PROJ.timer = setInterval(() => projGo(1), 12000); projDraw(); },
});
