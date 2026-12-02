/* Interface translations. Application data and server values remain untouched. */
const I18N = {
  zh: { language: '切換語言', app: '開展隊記錄彙整代禱平台', help: '使用教學', home: '回到首頁', demo: '預覽模式：目前使用範例資料。', hello: '平安！', helloName: '平安，{name}！', choose: '選一個開展隊，或建立新的開展隊。', owner: '負責人', admin: '管理', platformAdmin: '平台管理', member: '隊員', noPeriod: '未設定期間', sessions: '時段', cards: '名單', members: '隊員', empty: '還沒有加入任何開展隊。', emptyHelp: '點負責人傳來的邀請連結就能加入；或自己建立一個開展隊，邀請大家一起來。', create: '建立開展隊', administration: '後台管理', administrator: '（平台管理員）', myData: '我的資料', install: '安裝到手機桌面', close: '關閉' },
  en: { language: 'Change language', app: 'Outreach Records and Prayer', help: 'User guide', home: 'Go to home', demo: 'Preview mode: showing sample data.', hello: 'Greetings!', helloName: 'Greetings, {name}!', choose: 'Choose an outreach team or create a new one.', owner: 'Team owner', admin: 'Manager', platformAdmin: 'Platform administrator', member: 'Member', noPeriod: 'No dates set', sessions: 'sessions', cards: 'contacts', members: 'members', empty: 'You have not joined an outreach team yet.', emptyHelp: 'Use an invitation link from a team owner to join, or create a team and invite others.', create: 'Create outreach team', administration: 'Manage teams', administrator: ' (platform administrator)', myData: 'My profile', install: 'Install on your phone', close: 'Close' }
};
let LANG;
try { LANG = localStorage.getItem('lang'); } catch (_) {}
if (LANG !== 'zh' && LANG !== 'en') LANG = /^en\b/i.test(navigator.language || '') ? 'en' : 'zh';
function t(key, args = {}) {
  return (I18N[LANG][key] || I18N.zh[key] || key).replace(/\{(\w+)\}/g, (_, k) => args[k] ?? '');
}
window.t = t;
function applyI18n(root = document) {
  document.documentElement.lang = LANG === 'en' ? 'en' : 'zh-Hant';
  for (const [attribute, target] of [['data-i18n', 'textContent'], ['data-i18n-placeholder', 'placeholder'], ['data-i18n-title', 'title'], ['data-i18n-aria-label', 'aria-label']]) {
    root.querySelectorAll(`[${attribute}]`).forEach(el => {
      const value = t(el.getAttribute(attribute));
      if (target === 'textContent') el.textContent = value; else el.setAttribute(target, value);
    });
  }
}
