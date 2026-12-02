applyI18n();
document.getElementById('language-switch').addEventListener('click', () => {
  LANG = LANG === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('lang', LANG); } catch (_) {}
  applyI18n();
  const friend = document.querySelector('.modal.friend');
  if (friend) { const input = friend.querySelector('#fr-link'); const draft = input && input.value; if (input) { friendSetup(); document.getElementById('fr-link').value = draft; } else showFriendQr(); }
  if (LANG_REFRESH) LANG_REFRESH();
  else if (document.querySelector('#adm-q') && ADM) renderAdmin(true);
  else if (TOUR) { if (whereNow() === 'home' && HOME) renderHome(); tourGo(TOUR.i, 1); }
  else if (document.querySelector('.team-list') && HOME) renderHome();
  else if (PAGE === 'team' && TEAM) renderTeam(true);
});
main();
