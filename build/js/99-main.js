applyI18n();
document.getElementById('language-switch').addEventListener('click', () => {
  LANG = LANG === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('lang', LANG); } catch (_) {}
  applyI18n();
  if (document.querySelector('.team-list') && HOME) renderHome();
  else if (PAGE === 'team' && TEAM) renderTeam(true);
});
main();
