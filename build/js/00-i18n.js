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

Object.assign(I18N.zh, {
  records: '開展紀錄', sessionSummary: '時段彙整', overallSummary: '累積彙整', prayerWall: '代禱牆',
  newSession: '建立時段', all: '全部', ongoingToday: '進行中、今天', upcoming: '接下來', ended: '已結束',
  street: '街頭', campus: '校園', door: '社區叩門', park: '公園', youth: '青年', event: '特別聚會', homeVisit: '家訪', other: '其他',
  today: '今天', soon: '即將', ongoing: '進行中', participants: '{count} 人參加', joined: '已加入', contactCount: '名單 {count}',
  noSessions: '還沒有開展時段。', emptySessionsOwner: '按右上角「建立時段」，填時間、地點，大家就能加入一起記錄。', emptySessionsMember: '等負責人或隊友建立開展時段後，就能加入記錄。'
});
Object.assign(I18N.en, {
  records: 'Outreach records', sessionSummary: 'Session summary', overallSummary: 'Overall summary', prayerWall: 'Prayer wall',
  newSession: 'Create session', all: 'All', ongoingToday: 'In progress and today', upcoming: 'Coming up', ended: 'Ended',
  street: 'Street', campus: 'Campus', door: 'Door knocking', park: 'Park', youth: 'Youth', event: 'Special meeting', homeVisit: 'Home visit', other: 'Other',
  today: 'Today', soon: 'Upcoming', ongoing: 'In progress', participants: '{count} participants', joined: 'Joined', contactCount: '{count} contacts',
  noSessions: 'There are no outreach sessions yet.', emptySessionsOwner: 'Select Create session and enter a time and place so everyone can join.', emptySessionsMember: 'Once an owner or team member creates a session, you can join and record your outreach.'
});
const sessionStateLabel = value => t(({ '今天': 'today', '即將': 'soon', '進行中': 'ongoing', '已結束': 'ended' })[value] || value);
const sessionColorLabel = value => t(({ home: 'homeVisit' })[value.k] || value.k);
Object.assign(I18N.zh, {inviteTeammates: '邀請隊友加入', edit: '修改', deleteSession: '刪除時段', myCounts: '我的計數', contactCards: '有效名單記名卡片', newCard: '新增記名卡片', copy: '複製', copyText: '複製文字', saveImage: '存圖', saveImageLabel: '存成圖片', cancel: '取消', confirm: '確定'});
Object.assign(I18N.en, {inviteTeammates: 'Invite teammates', edit: 'Edit', deleteSession: 'Delete session', myCounts: 'My counts', contactCards: 'Contact cards', newCard: 'Add contact card', copy: 'Copy', copyText: 'Copy text', saveImage: 'Save image', saveImageLabel: 'Save as image', cancel: 'Cancel', confirm: 'Confirm'});
Object.assign(I18N.zh, {count_contact: '接觸人數', count_visit: '叩訪戶數', count_tract: '發單張數', count_preach: '傳講人數', count_call: '呼求人數', count_valid: '有效名單', peopleUnit: '人', householdsUnit: '戶', copiesUnit: '張', recordedCards: '已記名 {count} 張', autoSaveCounts: '數字會自動儲存', removeCount: '移除{item}', decreaseCount: '{item}減一', increaseCount: '{item}加一'});
Object.assign(I18N.en, {count_contact: 'People contacted', count_visit: 'Households visited', count_tract: 'Tracts distributed', count_preach: 'People preached to', count_call: 'People calling on the Lord', count_valid: 'Contacts', peopleUnit: 'people', householdsUnit: 'households', copiesUnit: 'copies', recordedCards: '{count} contact cards', autoSaveCounts: 'Counts save automatically', removeCount: 'Remove {item}', decreaseCount: 'Decrease {item}', increaseCount: 'Increase {item}'});
Object.assign(I18N.zh, {newContact: '新的記名卡片', editContact: '編輯記名卡片', allOptional: '每一欄都可以不填', name: '姓名', gender: '身分', age: '年齡段', phone: '手機', address: '地址', openness: '敞開程度', photos: '照片', upload: '上傳', removePhoto: '移除照片', uploadPhoto: '上傳照片', contactStatus: '目前狀態（可複選，勾選後會出現在代禱牆）', urgentHelp: '迫切代禱（名字在代禱牆上會特別顯眼）', noteOptional: '備註（選填）'});
Object.assign(I18N.en, {newContact: 'New contact card', editContact: 'Edit contact card', allOptional: 'All fields are optional', name: 'Name', gender: 'Gender', age: 'Age group', phone: 'Phone', address: 'Address', openness: 'Openness', photos: 'Photos', upload: 'Upload', removePhoto: 'Remove photo', uploadPhoto: 'Upload photo', contactStatus: 'Current status (select any; shown on the prayer wall)', urgentHelp: 'Urgent prayer (highlights the name on the prayer wall)', noteOptional: 'Notes (optional)'});
const CHOICE_EN = { '男': 'Male', '女': 'Female', '年長': 'Older adult', '中壯': 'Middle-aged', '青壯': 'Young adult', '青職': 'Young professional', '大學': 'University', '中學': 'Secondary school', '兒童': 'Child', 'A 非常敞開': 'A Very open', 'B 普通不排斥': 'B Receptive', 'C 較無興趣': 'C Less interested', '福（受浸）': 'Baptism', '家（家聚會）': 'Home meeting', '排（小排）': 'Small group', '區（主日）': 'Lord’s Day meeting' };
const choiceLabel = value => LANG === 'en' ? (CHOICE_EN[value] || value) : value;
Object.assign(I18N.zh, {chooseSession: '選擇開展時段', countsSummary: '計數彙整', contactsSummary: '名單彙整', outreachWorker: '開展者', total: '合計', noParticipants: '還沒有人加入。', noContacts: '還沒有有效名單。', openContactHint: '點一列可以展開完整的記名卡片。', nameColumn: '姓名', genderColumn: '身分', ageColumn: '年齡段', openColumn: '敞開'});
Object.assign(I18N.en, {chooseSession: 'Choose a session', countsSummary: 'Count summary', contactsSummary: 'Contact summary', outreachWorker: 'Outreach worker', total: 'Total', noParticipants: 'No one has joined yet.', noContacts: 'There are no contacts yet.', openContactHint: 'Select a row to open the contact card.', nameColumn: 'Name', genderColumn: 'Gender', ageColumn: 'Age group', openColumn: 'Openness'});
Object.assign(I18N.zh, {inviteMembers: '邀請隊員', inviteHelp: '把邀請連結發到 LINE 群組，大家點了就能用 LINE 登入加入。', sendLine: '發到 LINE', copyLink: '複製連結', resetLink: '重設邀請連結', oldLinkInvalid: '（舊連結會失效）', teamSettings: '開展隊設定', editPermissions: '設定職稱與權限', me: '（我）', role: '職稱', quickApply: '快速套用：', manager: '管理者', regularMember: '一般隊員', ownerAllPermissions: '建立開展隊的人擁有所有權限。', leaveTeam: '退出這個開展隊', permissionHelpEnd: '每個人都可以記錄自己的計數和名單。', permissionHelp: '權限說明：', deleteTeamWarning: '刪除開展隊會一併刪除所有時段、計數和名單，無法復原。', deleteTeam: '刪除開展隊', teamStats: '{sessions} 個時段・{cards} 張名單', cannotCreate: '不能建時段', viewContactInfo: '看聯絡資料', editAllCards: '編輯所有卡片', noInviteAccess: '只有負責人和管理者可以發邀請連結。', closedInvites: '目前不開放加入。', enableInvites: '可以在「開展隊設定」打開。', removeMember: '把 {name} 移出開展隊'});
Object.assign(I18N.en, {inviteMembers: 'Invite members', inviteHelp: 'Share the invitation link in a LINE group so others can sign in with LINE and join.', sendLine: 'Send to LINE', copyLink: 'Copy link', resetLink: 'Reset invitation link', oldLinkInvalid: ' (the old link will stop working)', teamSettings: 'Team settings', editPermissions: 'Set role and permissions', me: ' (me)', role: 'Role', quickApply: 'Quick presets:', manager: 'Manager', regularMember: 'Member', ownerAllPermissions: 'The team creator has all permissions.', leaveTeam: 'Leave this team', permissionHelpEnd: 'Everyone can record their own counts and contacts.', permissionHelp: 'Permissions: ', deleteTeamWarning: 'Deleting this team also permanently deletes all its sessions, counts and contacts.', deleteTeam: 'Delete team', teamStats: '{sessions} sessions · {cards} contacts', cannotCreate: 'Cannot create sessions', viewContactInfo: 'View contact information', editAllCards: 'Edit all cards', noInviteAccess: 'Only owners and managers can share the invitation link.', closedInvites: 'Joining is currently closed.', enableInvites: ' You can enable it in team settings.', removeMember: 'Remove {name} from the team'});
const PERMISSION_EN = {manage: ['Manage members and settings', 'Set roles and permissions, invitation links and team settings'], session: ['Create outreach sessions', 'Create new sessions'], contacts: ['View all contact information', 'View phone numbers, LINE IDs, addresses and photos on others’ cards'], editAll: ['Edit all contact cards', 'Edit and delete contacts recorded by others']};
const permissionText = (p, field) => LANG === 'en' ? PERMISSION_EN[p.k][field === 'label' ? 0 : 1] : p[field];
Object.assign(I18N.zh, {prayerTip: '在記名卡片上勾選「福、家、排、區」，名字就會出現在相應的區塊；勾「迫切代禱」的名字會特別顯眼。點名字可以看記名卡片。', urgentCount: '迫切代禱 {count} 人：', noPeople: '還沒有人', unnamed: '（未填姓名）'});
Object.assign(I18N.en, {prayerTip: 'Select baptism, home meeting, small group or Lord’s Day meeting on a contact card to show the name in that section. Urgent prayer highlights the name. Select a name to view the card.', urgentCount: 'Urgent prayer for {count}: ', noPeople: 'No one yet', unnamed: '(No name provided)'});
const FLAG_EN = {fu: ['Baptism', 'Baptism'], jia: ['Home', 'Home meeting'], pai: ['Group', 'Small group'], qu: ['Lord’s Day', 'Lord’s Day meeting']};
const flagShort = f => LANG === 'en' ? FLAG_EN[f.k][0] : f.short;
const flagLong = f => LANG === 'en' ? FLAG_EN[f.k][1] : f.label.slice(2, -1);
