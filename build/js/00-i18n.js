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

// Guide copy follows the stable order of TOUR_STEPS; no application data is translated.
const TOUR_EN = [
 ['Create an outreach team', 'Anyone can create a team for an outreach. The creator can invite others to join.'],
 ['My outreach teams', 'Open a team to record outreach, view summaries and visit the prayer wall.'],
 ['Manage teams', 'Team owners can search and manage their teams here. Platform administrators can see all teams.'],
 ['Read the guide again', 'Select the question mark whenever you want to see this guide again.'],
 ['Five tabs', 'Use the tabs below for outreach records, session summaries, overall summaries, the prayer wall and members.'],
 ['Create an outreach session', 'Set the name, date, time, location, category and items to count. Create recurring sessions or reuse a previous session as a template.'],
 ['Filter sessions', 'Select a category to show only sessions in that category.'],
 ['The Mystery of Human Life', 'Open the one-minute or three-minute presentation to read with someone and lead them to pray. Share the link with them as well.'],
 ['Add a LINE friend', 'Show your LINE QR code for the other person to scan. Set up the link to your QR code the first time.'],
 ['Join a session and count', 'Join a session to record counts. Use the plus and minus buttons or enter a number; changes are saved automatically.'],
 ['Contact cards', 'Add a card for someone who wishes to leave their details. Every field is optional.'],
 ['Gospel, home, small group and district', 'Select the person’s current status to show their name on the prayer wall. Mark urgent prayer to make the name stand out.'],
 ['Copy or save an image', 'Use the buttons at the top of a page or card to copy its text or save an image.'],
 ['Session summary', 'Choose a session to see totals, individual counts and contacts. Open a contact row for its card or share the summary.'],
 ['Overall summary', 'View totals for the outreach, counts by session and member, and a filterable contact list.'],
 ['Prayer wall', 'Contacts are grouped by baptism, home meetings, small groups and Lord’s Day meetings. Select a name to view the card.'],
 ['Invite and manage members', 'Share the invitation link on LINE. Owners can set members’ roles and permissions and edit team settings.'],
 ['Read the guide again', 'Select the question mark whenever you want to see this guide again.']
];
Object.assign(I18N.zh, { skip: '跳過', previous: '上一步', next: '下一步', finish: '完成' });
Object.assign(I18N.en, { skip: 'Skip', previous: 'Previous', next: 'Next', finish: 'Done' });

Object.assign(I18N.zh, { yourName: '你的姓名（隊員會看到）', teamName: '開展隊名稱', teamExample: '例如：2026 秋季一中福音開展隊', description: '說明（選填）', descriptionExample: '目標、範圍、集合地點…', startDate: '開始日', endDate: '結束日（選填）', teamImage: '開展隊圖標（選填：顯示在列表、頁首和發到 LINE 的圖卡上）', uploadImage: '上傳圖片', removeImage: '移除圖片', imageUrl: '或貼上圖片網址 https://…', yourRole: '你在這個隊的職稱', theme: '色調', openInvites: '開放用邀請連結加入', save: '儲存', uploading: '上傳中…', uploaded: '已上傳', uploadFailed: '上傳失敗：', saving: '儲存中…' });
Object.assign(I18N.en, { yourName: 'Your name (visible to members)', teamName: 'Team name', teamExample: 'For example: Autumn gospel outreach', description: 'Description (optional)', descriptionExample: 'Goal, area, meeting place…', startDate: 'Start date', endDate: 'End date (optional)', teamImage: 'Team image (optional; shown on the list, header and LINE cards)', uploadImage: 'Upload image', removeImage: 'Remove image', imageUrl: 'Or paste an image URL https://…', yourRole: 'Your role in this team', theme: 'Theme', openInvites: 'Allow people to join using an invitation link', save: 'Save', uploading: 'Uploading…', uploaded: 'Uploaded', uploadFailed: 'Upload failed: ', saving: 'Saving…' });

Object.assign(I18N.zh, { myTeams: '我的開展隊', createHelp: '建立後，你就是這個開展隊的負責人，可以發邀請連結給大家加入。', theme_gospel: '福音綠', theme_classic: '海軍藍', theme_sky: '晴空藍', theme_harvest: '禾場金', theme_dawn: '晨曦紅', theme_youth: '青年紫', theme_kids: '兒童橘', theme_service: '湖水綠' });
Object.assign(I18N.en, { myTeams: 'My outreach teams', createHelp: 'As the team owner, you can invite others to join after creating the team.', theme_gospel: 'Gospel green', theme_classic: 'Navy', theme_sky: 'Sky blue', theme_harvest: 'Harvest gold', theme_dawn: 'Dawn red', theme_youth: 'Youth purple', theme_kids: 'Children’s orange', theme_service: 'Lake green' });

Object.assign(I18N.zh, { mystery: '人生的奧秘', mysteryHelp: '傳講版・跟對方一起看，最後帶他禱告', oneMinute: '1 分鐘版', threeMinutes: '3 分鐘版', shareWithThem: '傳給對方', addLine: '加 LINE 好友' });
Object.assign(I18N.en, { mystery: 'The Mystery of Human Life', mysteryHelp: 'Read together and lead them to pray', oneMinute: '1-minute version', threeMinutes: '3-minute version', shareWithThem: 'Share with them', addLine: 'Add a LINE friend' });

Object.assign(I18N.zh, { outreachSessions: '開展時段' });
Object.assign(I18N.en, { outreachSessions: 'Outreach sessions' });
