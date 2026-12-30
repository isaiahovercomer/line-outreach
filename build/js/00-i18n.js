/* Interface translations. Application data and server values remain untouched. */
const I18N = {
  zh: { overview: '網頁總覽', language: '切換語言', app: '開展隊記錄彙整代禱平台', help: '使用教學', home: '回到首頁', demo: '預覽模式：目前使用範例資料。', hello: '平安！', helloName: '平安，{name}！', choose: '選一個開展隊，或建立新的開展隊。', owner: '負責人', admin: '管理', platformAdmin: '平台管理', member: '隊員', noPeriod: '未設定期間', sessions: '時段', cards: '名單', members: '隊員', empty: '還沒有加入任何開展隊。', emptyHelp: '點負責人傳來的邀請連結就能加入；或自己建立一個開展隊，邀請大家一起來。', create: '建立開展隊', administration: '後台管理', administrator: '（平台管理員）', myData: '我的資料', install: '安裝到手機桌面', close: '關閉' },
  en: { overview: 'Website Overview', language: 'Change language', app: 'Outreach Records and Prayer', help: 'User guide', home: 'Go to home', demo: 'Preview mode: showing sample data.', hello: 'Greetings!', helloName: 'Greetings, {name}!', choose: 'Choose an outreach team or create a new one.', owner: 'Team owner', admin: 'Manager', platformAdmin: 'Platform administrator', member: 'Member', noPeriod: 'No dates set', sessions: 'sessions', cards: 'contacts', members: 'members', empty: 'You have not joined an outreach team yet.', emptyHelp: 'Use an invitation link from a team owner to join, or create a team and invite others.', create: 'Create outreach team', administration: 'Manage teams', administrator: ' (platform administrator)', myData: 'My profile', install: 'Install on your phone', close: 'Close' }
};
let LANG;
try { LANG = localStorage.getItem('lang'); } catch (_) {}
if (LANG !== 'zh' && LANG !== 'en') {
  const languages = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
  LANG = languages.some(language => /^zh(?:-|$)/i.test(language)) ? 'zh' : 'en';
}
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
 ['Read the guide again', 'Select the question mark whenever you want to see this guide again.'],
 ['Team timetable', 'One weekly timetable shared by the whole team (30-minute slots, like Full-time). New outreach sessions are added to it automatically, and ticking “This is an outreach session” in the timetable creates the session. Tap “Sync to my Full-time” to put it in your own Full-time timetable.'],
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
Object.assign(CHOICE_EN, {'隊長':'Team leader','副隊長':'Assistant leader','組長':'Group leader','記錄':'Records','代禱':'Prayer','隊員':'Member'});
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
const flagCh = f => LANG === 'en' ? FLAG_EN[f.k][0][0] : f.short; // 小圓章只放一個字（英文取第一個字母）
const flagLong = f => LANG === 'en' ? FLAG_EN[f.k][1] : f.label.slice(2, -1);

Object.assign(I18N.zh, {"ui0": "分類色調（選填，列表上用顏色區分，也能依分類篩選）", "ui1": "不分類", "ui2": "從建立過的時段帶入", "ui3": "點一下就填好，日期改成今天", "ui4": "時間顯示", "ui5": "24 小時制", "ui6": "上午／下午", "ui7": "再加一組時間", "ui8": "重複到", "ui9": "重複", "ui10": "名稱（選填）", "ui11": "例如：一中街掃街、社區叩門", "ui12": "地點", "ui13": "例如：一中街、中興大學、崇德路社區", "ui14": "這個時段要計數的項目", "ui15": "備註（選填）", "ui16": "集合地點、分組、要帶的東西…", "ui17": "日期與時間", "ui18": "從哪一天開始", "ui19": "日期", "ui20": "開始", "ui21": "結束", "ui22": "移除", "ui23": "將建立", "ui24": "（一次最多 60 個，請縮短重複期間）", "ui25": "還沒有記名卡片。遇到願意留資料的人，按下面的按鈕記下來。", "ui26": "退出這個時段", "ui27": "加回項目：", "ui28": "你還沒加入這個時段。加入後就能記錄計數和有效名單。", "ui29": "加入這個時段", "ui30": "迫切代禱", "ui31": "手機、LINE ID、地址只有記名的人和有權限的人看得到。", "ui32": "編輯", "ui33": "刪除", "ui34": "建立：", "ui35": "參加", "ui36": "開展者 ", "ui37": "返回", "ui38": "建立開展時段", "ui39": "修改開展時段", "ui40": "分", "ui41": "時", "ui42": "上午或下午", "ui43": "上午", "ui44": "下午", "ui45": "不重複", "ui46": "每天", "ui47": "每週", "ui48": "自訂", "ui49": "已帶入範本，日期請確認", "ui50": "至少勾選一個計數項目", "ui51": "請勾選要重複的星期", "ui52": "請選擇日期", "ui53": "一次最多建立 60 個時段", "ui54": "建立中…", "ui55": "時段建立好了，可以邀請大家加入", "ui56": "已儲存", "ui57": "上傳中…", "ui58": "上傳失敗：", "ui59": "無法讀取這張圖片", "ui60": "至少填一個欄位再儲存", "ui61": "儲存中…", "ui62": "已儲存記名卡片", "ui63": "儲存"});

Object.assign(I18N.en, {"ui0": "Category (optional; use colors to filter sessions)", "ui1": "Uncategorized", "ui2": "Use a previous session", "ui3": "Select a template; the date will be set to today", "ui4": "Time format", "ui5": "24-hour", "ui6": "AM / PM", "ui7": "Add another time", "ui8": "Repeat until", "ui9": "Repeat", "ui10": "Name (optional)", "ui11": "For example: campus outreach, door knocking", "ui12": "Location", "ui13": "For example: campus, neighborhood", "ui14": "Items to count in this session", "ui15": "Notes (optional)", "ui16": "Meeting place, groups, things to bring…", "ui17": "Date and time", "ui18": "Start date", "ui19": "Date", "ui20": "Start", "ui21": "End", "ui22": "Remove", "ui23": "Will create", "ui24": " (maximum 60 at a time; shorten the repeat period)", "ui25": "There are no contact cards yet. Use the button below to record someone’s details.", "ui26": "Leave this session", "ui27": "Add items back:", "ui28": "Join this session to record counts and contacts.", "ui29": "Join this session", "ui30": "Urgent prayer", "ui31": "Only the person who recorded this card and authorized members can see phone, LINE ID and address.", "ui32": "Edit", "ui33": "Delete", "ui34": "Created by: ", "ui35": "Participants", "ui36": "Outreach worker: ", "ui37": "Back", "ui38": "Create outreach session", "ui39": "Edit outreach session", "ui40": "Minute", "ui41": "Hour", "ui42": "AM or PM", "ui43": "AM", "ui44": "PM", "ui45": "Does not repeat", "ui46": "Daily", "ui47": "Weekly", "ui48": "Custom", "ui49": "Template applied; please check the date", "ui50": "Select at least one count item", "ui51": "Select the days to repeat", "ui52": "Select a date", "ui53": "You can create at most 60 sessions at a time", "ui54": "Creating…", "ui55": "Session created; you can invite others", "ui56": "Saved", "ui57": "Uploading…", "ui58": "Upload failed: ", "ui59": "Could not read this image", "ui60": "Fill in at least one field before saving", "ui61": "Saving…", "ui62": "Contact card saved", "ui63": "Save"});

Object.assign(I18N.zh, {timeGroup:'第 {number} 組時間', dateTime:'日期與時間', date:'日期', repeatStart:'從哪一天開始', willCreateSessions:'將建立 {count} 個時段'});
Object.assign(I18N.en, {timeGroup:'Time {number}', dateTime:'Date and time', date:'Date', repeatStart:'Start date', willCreateSessions:'Will create {count} sessions'});

Object.assign(I18N.zh, { summaryToDate:'累積到目前', sessionCounts:'各時段計數', memberCounts:'各隊員計數', totalContacts:'累積名單', noRecords:'還沒有紀錄。', participationCount:'{count} 人次', countTimes:'{count} 次', filter:'篩選：', urgent:'迫切代禱', noSessionSummary:'在「開展紀錄」建立時段、記錄之後，這裏會自動彙整。', teamCount:'{count} 個時段', templateDetails:'計數 {count} 項', hasNote:'・有備註', lastUsed:'上次 {date}・{name}', weeklyHint:'每週依每組的開始日期重複', mustJoin:'你還不是這個開展隊的隊員', requestInvite:'請向負責人索取邀請連結，點連結就能加入。', photoAlt:'{name}的照片', createdBy:'建立：{name}', participantList:'參加（{count}）：{names}', countMin:'有效名單不會少於已記名的 {count} 張', countSaved:'已儲存 {time}', countFailed:'沒有儲存成功：{message}（再按一次數字就會重試）'});
Object.assign(I18N.en, { summaryToDate:'Summary to date', sessionCounts:'Counts by session', memberCounts:'Counts by member', totalContacts:'All contacts', noRecords:'No records yet.', participationCount:'{count} attendances', countTimes:'{count} times', filter:'Filter: ', urgent:'Urgent prayer', noSessionSummary:'Create a session and add records to see a summary here.', teamCount:'{count} sessions', templateDetails:'{count} count items', hasNote:' · Notes included', lastUsed:'Last used {date} · {name}', weeklyHint:'Repeats weekly based on each start date', mustJoin:'You are not a member of this team', requestInvite:'Ask the team owner for an invitation link to join.', photoAlt:'Photo of {name}', createdBy:'Created by: {name}', participantList:'Participants ({count}): {names}', countMin:'Contacts cannot be fewer than the {count} recorded cards', countSaved:'Saved {time}', countFailed:'Could not save: {message} (change a count to retry)'});

const MESSAGE_EN = {
  "確定": "Confirm",
  "刪除": "Delete",
  "移除": "Remove",
  "退出": "Leave",
  "重設": "Reset",
  "建立": "Create",
  "刪除時段": "Delete session",
  "刪除開展隊": "Delete team",
  "已儲存": "Saved",
  "已刪除": "Deleted",
  "已刪除時段": "Session deleted",
  "已加入，開始記錄吧": "Joined. You can start recording.",
  "你在這個時段還有記名卡片，請先刪除卡片再退出": "Delete your contact cards for this session before leaving.",
  "退出這個時段？": "Leave this session?",
  "你在這個時段記的計數會刪除。": "Your counts for this session will be deleted.",
  "至少要留一個計數項目": "Keep at least one count item.",
  "大家都不會再看到、統計這個項目。之後加回來，原本記的數字還在。": "This item will no longer be shown or counted. Its recorded values will remain if it is added back.",
  "刪除後無法復原，代禱牆上的名字也會一起移除。": "This cannot be undone. The name will also be removed from the prayer wall.",
  "產生中…": "Preparing…",
  "存圖失敗：": "Could not save image: ",
  "已發出邀請": "Invitation sent",
  "已發到 LINE": "Sent to LINE",
  "已複製邀請連結": "Invitation link copied",
  "重設邀請連結？": "Reset the invitation link?",
  "舊的邀請連結會失效，已經加入的隊員不受影響。": "The old invitation link will stop working. Existing members will not be affected.",
  "已產生新的邀請連結": "New invitation link created",
  "所有時段、計數、記名卡片都會刪除，隊員也看不到了。無法復原。": "All sessions, counts and contact cards will be permanently deleted for all members.",
  "已刪除開展隊": "Team deleted",
  "退出這個開展隊？": "Leave this team?",
  "你記的名單和計數會保留在開展隊裡。之後可以用邀請連結再加入。": "Your contacts and counts will remain in the team. You can rejoin using an invitation link.",
  "他記的名單和計數會保留。之後他可以用邀請連結再加入。": "Their contacts and counts will remain. They can rejoin using an invitation link.",
  "已更新計數項目": "Count items updated",
  "已複製，可以貼給對方": "Copied; you can share it now",
  "已複製，可以貼到 LINE": "Copied; you can paste it into LINE",
  "無法複製，請長按文字自行複製": "Could not copy. Press and hold the text to copy it.",
  "截圖工具載入失敗": "Could not load the screenshot tool",
  "截圖工具載入失敗，請再試一次": "Could not load the screenshot tool. Please try again.",
  "已下載圖片": "Image downloaded",
  "這個瀏覽器不能直接分享，請長按圖片儲存": "This browser cannot share directly. Press and hold the image to save it.",
  "已發送": "Sent",
  "預覽模式：正式版會在這裡跳出 LINE 的群組、好友選單": "Preview mode: the LINE group and friend picker appears here in the live version.",
  "先登入 LINE": "Sign in to LINE first",
  "在 LINE 以外的地方打開時，要先登入 LINE 才能選群組發送。登入完回到這裡，會再問你一次要不要發送。": "Outside LINE, sign in before choosing recipients. You will be asked again after returning.",
  "登入 LINE": "Sign in to LINE",
  "無法開啟 LINE 選單，請確認 LIFF 已開啟 Share target picker": "Could not open the LINE picker. Make sure Share target picker is enabled in LIFF.",
  "已取消": "Canceled",
  "發送失敗：": "Could not send: ",
  "LINE 登入沒有完成，請再試一次": "LINE sign-in was not completed. Please try again.",
  "已登入 LINE": "Signed in to LINE",
  "要把剛剛的內容發到 LINE 嗎？": "Send the previous content to LINE?",
  "選群組發送": "Choose recipients",
  "登入已過期，正在重新登入": "Sign-in expired. Signing in again.",
  "未知的動作": "Unknown action",
  "缺少登入資訊，請在 LINE 中重新開啟": "Missing sign-in information. Reopen this page in LINE.",
  "請填寫姓名": "Enter your name.",
  "找不到這個開展隊，可能已經被刪除": "Team not found; it may have been deleted.",
  "請填寫開展隊名稱": "Enter a team name.",
  "缺少開展隊代碼": "Missing team code.",
  "你沒有這個權限，請找開展隊負責人設定": "You do not have permission. Ask the team owner.",
  "只有建立這個開展隊的人可以刪除": "Only the team creator can delete it.",
  "邀請連結已失效，請向負責人索取新的連結": "This invitation link has expired. Ask the owner for a new one.",
  "這個開展隊目前不開放加入": "This team is not currently open to new members.",
  "找不到這位隊員": "Member not found.",
  "不能移除建立開展隊的人": "The team creator cannot be removed.",
  "你是建立者，不能退出；不再使用可以刪除開展隊": "The creator cannot leave. You may delete the team if it is no longer needed.",
  "請選擇日期": "Select a date.",
  "至少勾選一個計數項目": "Select at least one count item.",
  "找不到這個開展時段，可能已經被刪除": "Session not found; it may have been deleted.",
  "一次最多建立 60 個時段": "At most 60 sessions can be created at once.",
  "只有建立這個時段的人可以修改": "Only the session creator can edit it.",
  "只有建立這個時段的人可以刪除": "Only the session creator can delete it.",
  "至少填一個欄位再儲存": "Fill in at least one field before saving.",
  "找不到這張記名卡片，可能已經被刪除": "Contact card not found; it may have been deleted.",
  "找不到這張記名卡片": "Contact card not found.",
  "只能修改自己記的名單": "You can only edit your own contacts.",
  "只能刪除自己記的名單": "You can only delete your own contacts.",
  "沒有收到照片": "No photo was received.",
  "照片太大，請換一張小一點的": "The photo is too large. Choose a smaller one.",
  "還沒有人登入過平台，請先從 LINE 打開平台一次": "No one has signed in yet. Open the platform in LINE first.",
  "看不懂這個連結，請貼上 LINE「我的 QR 碼」複製的連結（https://line.me/ti/p/…）或你的 LINE ID": "The link is invalid. Paste the link copied from your LINE QR code or enter your LINE ID."
};
function translateMessage(value) {
  const text = String(value ?? '');
  if (LANG !== 'en') return text;
  if (MESSAGE_EN[text]) return MESSAGE_EN[text];
  const rules = [
    [/^刪除「(.+)」？$/, 'Delete “$1”?'],
    [/^把 (.+) 移出開展隊？$/, 'Remove $1 from the team?'],
    [/^從這個時段移除「(.+)」？$/, 'Remove “$1” from this session?'],
    [/^已建立 (\d+) 個時段$/, 'Created $1 sessions'],
    [/^已刪除 (\d+) 個開展隊$/, 'Deleted $1 teams'],
    [/^LINE 身分驗證失敗：(.+)$/, 'LINE authentication failed: $1'],
    [/^只有建立「(.+)」的人或平台管理員可以管理$/, 'Only the creator of “$1” or a platform administrator can manage it.'],
    [/^你建立的開展隊（(.+)）還在，請先刪除這些開展隊$/, 'Delete the teams you created first: $1']
  ];
  for (const [pattern, result] of rules) if (pattern.test(text)) return text.replace(pattern, result);
  for (const [zh, en] of Object.entries(MESSAGE_EN)) if (text.startsWith(zh) && zh.endsWith('：')) return en + text.slice(zh.length);
  return text;
}

Object.assign(I18N.zh,{adminOverview:'總覽', teams:'開展隊', attendances:'參與人次', openJoin:'開放加入', closeJoin:'關閉加入', closed:'不開放', adminSearch:'搜尋開展隊名稱、建立者', myCreated:'我建立的', selectAll:'全選', noMatchingTeams:'找不到符合的開展隊。', noCreatedTeams:'還沒有建立任何開展隊。', selected:'{count} 個已選', selectTeam:'選取 {name}', creator:'建立者', created:'建立', recent:'最近', enter:'進入', editTeam:'修改開展隊', adminOwnerHelp:'這裏列出你建立的開展隊，可以修改、開放／關閉加入、刪除。', adminPlatformHelp:'你是平台管理員，可以管理所有開展隊。', teamsCount:'{count} 個開展隊', teamMembersCount:'隊員 {count} 人'});
Object.assign(I18N.en,{adminOverview:'Overview', teams:'Teams', attendances:'Attendances', openJoin:'Open joining', closeJoin:'Close joining', closed:'Closed', adminSearch:'Search team name or creator', myCreated:'Created by me', selectAll:'Select all', noMatchingTeams:'No matching teams found.', noCreatedTeams:'No teams created yet.', selected:'{count} selected', selectTeam:'Select {name}', creator:'Created by', created:'Created', recent:'Latest', enter:'Open', editTeam:'Edit team', adminOwnerHelp:'Manage teams you created, including their settings and membership.', adminPlatformHelp:'You are a platform administrator and can manage all teams.', teamsCount:'{count} teams', teamMembersCount:'{count} members'});

Object.assign(I18N.zh,{inviteTitle:'邀請你加入開展隊', period:'期間', joinTeam:'加入開展隊', joining:'加入中…', joiningClosed:'這個開展隊目前不開放加入，請向負責人詢問。', joinedTeam:'已加入，一起出去開展吧！', profileName:'姓名（顯示在開展隊、記名卡片上）', qrConfigured:'已設定', qrNotConfigured:'還沒設定', setup:'設定', profileStats:'加入 {teams} 個開展隊・記了 {cards} 張名單', profileDeleteHelp:'刪除後，你的姓名、計數、你記的名單都會移除，並退出所有開展隊。你建立的開展隊要先刪除。', deleteProfile:'刪除我的資料', deleteProfileConfirm:'刪除我的資料？', deleteProfileWarning:'你的姓名、計數和你記的所有名單都會刪除，無法復原。', profileDeleted:'已刪除你的資料', scanLine:'掃我加 LINE 好友', scanLineHelp:'打開 LINE →「加入好友」→「行動條碼」掃描', editLink:'修改連結', setupQr:'設定我的 LINE QR 碼', setupQrHelp:'設定一次，之後按「加 LINE 好友」就會顯示你的 QR 碼，讓對方用 LINE 掃描加你。', qrStep1:'打開 LINE，點主頁右上角的「加入好友」圖示', qrStep2:'點「行動條碼」→ 下方的「我的 QR 碼」', qrStep3:'點「複製連結」，回到這裏貼上', qrLink:'我的 QR 碼連結（或 LINE ID）', qrPrivacy:'連結只存在平台的試算表裏，用來產生你的 QR 碼。', saveAndShow:'儲存並顯示', cleared:'已清除', cannotOpen:'無法開啟', reopenLine:'請關閉後從 LINE 重新開啟一次。'});
Object.assign(I18N.en,{inviteTitle:'You are invited to join an outreach team', period:'Dates', joinTeam:'Join team', joining:'Joining…', joiningClosed:'This team is not open to new members. Please ask the owner.', joinedTeam:'You have joined the team!', profileName:'Name (shown on the team and contact cards)', qrConfigured:'Set up', qrNotConfigured:'Not set up', setup:'Set up', profileStats:'Joined {teams} teams · Recorded {cards} contacts', profileDeleteHelp:'Deleting your data removes your name, counts and contact cards and removes you from all teams. Delete teams you created first.', deleteProfile:'Delete my data', deleteProfileConfirm:'Delete my data?', deleteProfileWarning:'Your name, counts and all contacts you recorded will be permanently deleted.', profileDeleted:'Your data has been deleted', scanLine:'Scan to add me on LINE', scanLineHelp:'In LINE, open Add friends → QR code to scan', editLink:'Edit link', setupQr:'Set up my LINE QR code', setupQrHelp:'Set this up once to show your QR code when you select Add a LINE friend.', qrStep1:'Open LINE and select Add friends at the top of the Home tab', qrStep2:'Select QR code, then My QR code', qrStep3:'Select Copy link and paste it here', qrLink:'My QR code link (or LINE ID)', qrPrivacy:'The link is stored in the platform spreadsheet and used to generate your QR code.', saveAndShow:'Save and show', cleared:'Cleared', cannotOpen:'Could not open', reopenLine:'Close this page and open it again in LINE.'});

Object.assign(I18N.zh,{installTitle:'開展隊',installDescription:'把「開展隊記錄彙整代禱平台」放到手機桌面，出去開展時一點就能記錄。',installed:'已經安裝好了，從桌面的圖示打開即可。',installLogin:'第一次從桌面打開時，會請你用 LINE 帳號登入一次。',goPlatform:'前往平台',iosSteps:'<li>用 <b>Safari</b> 開啟這個頁面</li><li>點下方的「分享」按鈕</li><li>往下滑，點「<b>加入主畫面</b>」</li><li>按右上角「新增」</li>',androidSteps:'<li>點上面的「安裝到手機桌面」</li><li>如果沒有反應：點瀏覽器右上角「⋮」選單</li><li>選「<b>安裝應用程式</b>」或「<b>加到主畫面</b>」</li>',sessionDeleteInfo:'這個時段所有人的計數和 {count} 張記名卡片都會一起刪除，無法復原。',removeItemsTitle:'移除「{items}」？',removeItemsInfo:'這個時段將不再記錄、統計這些項目。之後加回來，原本記的數字還在。',createMany:'一次建立 {count} 個時段？',createManyInfo:'{start} ～ {end}。之後每個時段都可以個別修改或刪除。'});
Object.assign(I18N.en,{installTitle:'Outreach teams',installDescription:'Add Outreach Records and Prayer to your home screen for quick access during outreach.',installed:'Already installed. Open it from your home screen.',installLogin:'The first time you open it from your home screen, sign in with LINE.',goPlatform:'Go to platform',iosSteps:'<li>Open this page in <b>Safari</b></li><li>Tap the Share button</li><li>Scroll down and tap <b>Add to Home Screen</b></li><li>Tap Add</li>',androidSteps:'<li>Tap Install on your phone above</li><li>If nothing happens, open the browser menu</li><li>Select <b>Install app</b> or <b>Add to Home screen</b></li>',sessionDeleteInfo:'All counts and {count} contact cards in this session will be permanently deleted.',removeItemsTitle:'Remove “{items}”?',removeItemsInfo:'These items will no longer be counted. Their existing values will remain if added back.',createMany:'Create {count} sessions?',createManyInfo:'{start} – {end}. Each session can be edited or deleted later.'});
Object.assign(I18N.zh, {adminDeleteOne:'刪除「{name}」？',adminDeleteMany:'刪除選取的 {count} 個開展隊？',adminDeleteInfo:'會一併刪除 {sessions} 個時段、所有計數和 {cards} 張記名卡片，隊員也看不到了，無法復原。', deleteContactName:'這張記名卡片', newFeatures:'新功能：{features}',showIntro:'看介紹', qrFailed:'QR 碼工具載入失敗', qrRetry:'QR 碼工具載入失敗，請再試一次', installHelp:'請依照下面的步驟，從瀏覽器選單安裝', installDone:'安裝完成，可以從桌面打開了', installCanceled:'已取消安裝', updateAvailable:'平台有新版本', update:'更新', createdTeam:'開展隊建立好了，發邀請連結給大家吧', profileRemoved:'已移除你的資料和 {count} 張名單。'});
Object.assign(I18N.en, {adminDeleteOne:'Delete “{name}”?',adminDeleteMany:'Delete {count} selected teams?',adminDeleteInfo:'This permanently deletes {sessions} sessions, all counts and {cards} contact cards for all members.', deleteContactName:'this contact card', newFeatures:'New features: {features}',showIntro:'View guide', qrFailed:'Could not load the QR code tool', qrRetry:'Could not load the QR code tool. Please try again.', installHelp:'Follow the steps below to install from your browser menu.', installDone:'Installed. You can open it from your home screen.', installCanceled:'Installation canceled', updateAvailable:'A new version is available', update:'Update', createdTeam:'Team created. Share the invitation link with others.', profileRemoved:'Your data and {count} contact cards have been removed.'});
Object.assign(I18N.zh,{imageSaveTip:'長按下面的圖片，選「儲存圖片」或「加入照片」，就會存到手機相簿；也可以直接分享到 LINE。',shareSave:'分享／儲存',download:'下載',inviteText:'邀請你加入「{name}」開展隊，點連結用 LINE 登入就能加入：\n{url}',gospelText:'送你一個 1 分鐘的小故事：「人生的奧秘」——人為甚麼被造？人生的意義在哪裏？\n{url}'});
Object.assign(I18N.en,{imageSaveTip:'Press and hold the image below to save it to your photos, or share it directly to LINE.',shareSave:'Share / Save',download:'Download',inviteText:'You are invited to join “{name}”. Sign in with LINE using this link:\n{url}',gospelText:'Here is a one-minute presentation of The Mystery of Human Life: Why was man created, and what is the meaning of human life?\n{url}'});
Object.assign(MESSAGE_EN, {'已開放加入':'Joining is open', '已關閉加入':'Joining is closed', '移出':'Remove', 'LINE 程式庫載入失敗，請檢查網路':'Could not load LINE. Check your connection.', '預覽模式不支援：':'Not supported in preview mode: ', '找不到這個開展時段':'Session not found.', '已取消安裝':'Installation canceled'});

I18N.zh.weeklyDays = '每{days}（依每組的開始日期）';
I18N.en.weeklyDays = 'Every {days} (based on each start date)';

I18N.zh.sessionFallback = '開展時段';
I18N.en.sessionFallback = 'Outreach session';

// 轉傳圖卡到其他群組／好友
Object.assign(I18N.zh, {forwardBtn: '轉傳圖卡', forwardFlexBtn: '轉傳到其他群組或好友', forwardHelp: '可以轉傳到不同的群組或個人 LINE，一次能勾選多個；之後也可以再按一次，轉到別的地方。', forwardTitle: '轉傳圖卡', forwardPick: '選擇群組或好友', forwardDone: '已轉傳', forwardNeedMember: '要先加入這個開展隊，才能轉傳時段圖卡。', forwardCardIntro: '把下面這張圖卡轉傳到其他 LINE 群組或好友：', backToTeam: '回到開展隊'});
Object.assign(I18N.en, {forwardBtn: 'Forward card', forwardFlexBtn: 'Forward to other groups or friends', forwardHelp: 'You can pick several groups or friends at once, and forward again to other places later.', forwardTitle: 'Forward card', forwardPick: 'Choose groups or friends', forwardDone: 'Forwarded', forwardNeedMember: 'Join this team first to forward its session cards.', forwardCardIntro: 'Forward this card to other LINE groups or friends:', backToTeam: 'Back to team'});

// 記名名單一鍵加到「金香壇代禱卡」的「馬路」
Object.assign(I18N.zh, {pickToPrayCard: '自己選人', pickPrayTitle: '選擇要加到代禱卡的人', selectAll: '全選', selectNone: '全不選', urgentShort: '迫切代禱', addPickedToPray: '加到代禱卡（{n} 人）', toPrayCard: '加到代禱卡', allToPrayCard: '全部加到代禱卡「馬路」', toPrayCardHelp: '加到「我的代禱卡」的「馬路」類別', toPrayCardNone: '這裏還沒有寫名字的記名卡片', toPrayCardOpening: '正在打開代禱卡…'});
Object.assign(I18N.en, {pickToPrayCard: 'Choose people', pickPrayTitle: 'Choose people to add to your prayer card', selectAll: 'All', selectNone: 'None', urgentShort: 'Urgent prayer', addPickedToPray: 'Add {n} to prayer card', toPrayCard: 'Add to prayer card', allToPrayCard: 'Add all to prayer card (Street)', toPrayCardHelp: 'Add to “Street” on My Prayer Card', toPrayCardNone: 'No named contact cards here yet', toPrayCardOpening: 'Opening the prayer card…'});

// Instagram 官網按鈕
Object.assign(I18N.zh, {igScan: '掃描追蹤 Instagram', igScanHelp: '用手機相機或 IG 掃描這個 QR 碼', igOpen: '打開 IG', igChange: '更換 IG 網址', igSetup: '設定 Instagram 官網', igSetupHelp: '貼上要分享的 IG 頁面網址（或 @帳號）。隊裡一個人設定好，全隊的人一按就會顯示同一個 QR 碼。', igSynced: '已存好，全隊同步', igLink: 'IG 頁面網址', igBad: '請貼 Instagram 的網址，例如 https://www.instagram.com/帳號/，或輸入 @帳號', igCopied: '已複製 IG 連結，可以貼到 LINE'});
Object.assign(I18N.en, {igScan: 'Scan to follow on Instagram', igScanHelp: 'Scan this QR code with the camera or Instagram', igOpen: 'Open Instagram', igChange: 'Change IG link', igSetup: 'Set up Instagram page', igSetupHelp: 'Paste the Instagram page link (or @handle). Once one member sets it, everyone on the team sees the same QR code.', igSynced: 'Saved and shared with the whole team', igLink: 'Instagram page link', igBad: 'Please paste an Instagram link like https://www.instagram.com/name/ or type @name', igCopied: 'Instagram link copied'});

// 人生的奧秘：英文介面時的提醒（該網站依手機語言顯示）
Object.assign(I18N.zh, {gospelEnTip: '人生的奧秘會依手機的語言顯示；要換語言，請點網站右上角的語言按鈕。'});
Object.assign(I18N.en, {gospelEnTitle: 'Viewing it in English', gospelEnOpen: 'Got it, open', gospelEnTip: 'The site follows your phone’s language. If it isn’t in English, tap the language button at the top right and choose English.'});

// 開展時段 ⇄ 活動登記平台的認領表
Object.assign(I18N.zh, {claimFormBtn: '認領登記表', claimFormTitle: '產生認領登記表', claimFormHelp: '勾選要讓大家認領的開展時段（最多 10 個），會帶到「LINE簡易活動登記建立平台」變成認領表，確認後就能發到群組。', claimFormNone: '目前沒有今天以後的開展時段，先建立時段吧。', claimFormEvTitle: '登記表名稱', claimFormDesc: '說明', claimFormDescDefault: '請在要參加的時段填上「姓名（區）」。', claimFormGo: '帶到活動登記平台（{n} 個時段）', claimFormPickOne: '請至少勾選一個時段', claimFormMax: '最多 10 個時段', claimFormSuffix: '開展認領',
  impTitle: '匯入開展時段', impHelp: '從活動登記平台的認領表帶來的時段。選一個開展隊，勾選要建立的時段。', impTeam: '建立到哪個開展隊', impNoTeam: '你還沒有開展隊，先建立一個開展隊再匯入。', impBad: '看不懂日期或時間', impDup: '這個開展隊已經有這個時段', impGo: '建立 {n} 個開展時段', impDone: '已建立 {n} 個開展時段', impNoteNames: '認領：{names}', impWorking: '正在建立…'});
Object.assign(I18N.en, {claimFormBtn: 'Sign-up form', claimFormTitle: 'Make a sign-up form', claimFormHelp: 'Pick the sessions people can sign up for (up to 10). They go to the LINE sign-up platform as a claim form, ready to post to a group.', claimFormNone: 'No sessions from today on yet. Create a session first.', claimFormEvTitle: 'Form title', claimFormDesc: 'Description', claimFormDescDefault: 'Write “Name (district)” under the sessions you will join.', claimFormGo: 'Open in the sign-up platform ({n})', claimFormPickOne: 'Pick at least one session', claimFormMax: 'Up to 10 sessions', claimFormSuffix: ' sign-up',
  impTitle: 'Import sessions', impHelp: 'Sessions from a sign-up form. Choose a team and tick the sessions to create.', impTeam: 'Create in team', impNoTeam: 'You have no team yet. Create a team first.', impBad: 'Date or time not recognised', impDup: 'This team already has this session', impGo: 'Create {n} sessions', impDone: '{n} sessions created', impNoteNames: 'Signed up: {names}', impWorking: 'Creating…'});

Object.assign(I18N.zh, {impDupJoin: '已有這個時段，會把認領的人加入', impJoined: '，{n} 人自動加入時段'});
Object.assign(I18N.en, {impDupJoin: 'Session exists; claimants will be added', impJoined: ', {n} people added to sessions'});

Object.assign(I18N.zh, {claimJoined: '已自動加入你認領的 {n} 個開展時段', claimJoinHint: '加入後，會自動幫你加入在登記表認領的開展時段。'});
Object.assign(I18N.en, {claimJoined: 'Added you to the {n} sessions you signed up for', claimJoinHint: 'After joining, you will be added to the sessions you signed up for.'});
Object.assign(I18N.zh, {claimFormJoinLine: '加入開展隊：'}); Object.assign(I18N.en, {claimFormJoinLine: 'Join the outreach team: '});

// 出訪享受材料
Object.assign(I18N.zh, {enjoyTitle: '出訪享受材料', enjoySub: '出訪前一起禱讀經節、禱唱詩歌', enjoyVerses: '禱讀經節', enjoyHymns: '禱唱詩歌', enjoyRandom: '隨機選取', enjoyNext: '再抽一個', enjoyHelp: '這一輪全隊還有 {left}／{all} 個沒用過。你點開的，全隊的手機也會一起跳出來；用過的全隊一起變灰排到後面，全部用過會重新開始。', enjoyUsedN: '已用過 {n} 個', enjoyReset: '全部重新開始', enjoyRestart: '全部都用過了，重新開始', enjoyFrom: '出處：', enjoySrc: '經節取自「出外訪人追求信息」（2011–2012）的讀經與引用經節，並補充同負擔的經節；經文取自聖經恢復本。詩歌是信息提到的，加上同負擔的福音詩歌。', enjoyHymnCh: '詩歌', enjoyHymnTs: '補充本', enjoyPart: '建議選唱：', enjoyHymnHelp: '按下面的按鈕打開歌詞，一起唱。', enjoyOpenLyrics: '打開歌詞', copy: '複製'});
Object.assign(I18N.en, {enjoyTitle: 'Before we go out', enjoySub: 'Pray-read verses and pray-sing hymns together', enjoyVerses: 'Pray-read verses', enjoyHymns: 'Pray-sing hymns', enjoyRandom: 'Pick one at random', enjoyNext: 'Pick another', enjoyHelp: '{left} of {all} not used by the team this round. What you open pops up on every team member’s phone; used items turn grey for everyone, and the list starts over when all are used.', enjoyUsedN: '{n} used', enjoyReset: 'Start over', enjoyRestart: 'All used — starting over', enjoyFrom: 'From: ', enjoySrc: 'Verses from the 2011–2012 outreach study messages plus related verses (Recovery Version, Chinese); hymns mentioned in the messages plus related gospel hymns.', enjoyHymnCh: 'Hymns', enjoyHymnTs: 'Supplement', enjoyPart: 'Suggested: ', enjoyHymnHelp: 'Open the lyrics below and sing together.', enjoyOpenLyrics: 'Open lyrics', copy: 'Copy'});
Object.assign(I18N.zh, {enjoyExtra: '補充', enjoyExtraFrom: '補充：與出訪信息同負擔'}); Object.assign(I18N.en, {enjoyExtra: 'Added', enjoyExtraFrom: 'Added: same burden as the outreach messages'});

// 受浸得救了
Object.assign(I18N.zh, {baptBtn: '受浸得救了', baptConfirmTitle: '受浸得救了！', baptConfirm: '確定 {name} 已經受浸得救了嗎？按下去會通知全隊一起歡喜，名字會從「福」移到「家」，繼續為他帶家聚會禱告。', baptDone: '{date} 受浸得救了（{by} 記錄）', baptCard: '慶祝卡', baptUndo: '取消受浸標記', baptUndoConfirm: '要取消 {name} 的受浸標記嗎？', baptHallelujah: '哈利路亞！', baptSaved: '受浸得救了！', baptContact: '接觸者：', baptShare: '分享到 LINE', baptShared: '已分享喜訊', baptOpenTeam: '一起為他禱告'});
Object.assign(I18N.en, {baptBtn: 'Baptized and saved!', baptConfirmTitle: 'Baptized and saved!', baptConfirm: 'Has {name} been baptized? The whole team will be notified to rejoice together, and the name moves from “Gospel” to “Home meeting”.', baptDone: 'Baptized on {date} (recorded by {by})', baptCard: 'Celebration card', baptUndo: 'Undo baptism mark', baptUndoConfirm: 'Remove the baptism mark for {name}?', baptHallelujah: 'Hallelujah!', baptSaved: 'baptized and saved!', baptContact: 'Contacted by ', baptShare: 'Share to LINE', baptShared: 'Good news shared', baptOpenTeam: 'Pray for them together'});

// 代禱牆投影
Object.assign(I18N.zh, {project: '投影', projPrev: '上一頁', projNext: '下一頁', projAuto: '自動輪播', projStop: '停止輪播', projFull: '全螢幕', projNoFull: '這個瀏覽器不能全螢幕，可以把手機橫放', projEmpty: '還沒有名字', urgentPrayer: '迫切代禱', projTip: '左右滑動或按兩側換頁。要投到電視或投影機：打開手機的「螢幕鏡像／投放螢幕」，或在接投影機的電腦打開開展隊。'});
Object.assign(I18N.en, {project: 'Project', projPrev: 'Previous', projNext: 'Next', projAuto: 'Auto play', projStop: 'Stop', projFull: 'Full screen', projNoFull: 'Full screen is not available here; turn the phone sideways', projEmpty: 'No names yet', urgentPrayer: 'Urgent prayer', projTip: 'Swipe or tap the sides to change pages. To show on a TV or projector, use your phone’s screen mirroring / cast, or open the team on the computer connected to the projector.'});

// 記名名單 Google 試算表（全隊共用、自動同步）
Object.assign(I18N.zh, {exportSheet: 'Google 試算表', exportSheetTitle: '記名名單 Google 試算表', exportSheetHelp: '整個開展隊的記名名單（含聯絡資料）放在一份 Google 試算表，有「看所有聯絡資料」權限的隊員才能打開；名單有變動會自動同步。', exportWorking: '正在同步最新名單…', exportDone: '試算表同步好了', exportDoneHelp: '共 {n} 筆，已是最新資料；之後名單有變動，每 5 分鐘自動同步。名單以平台為準：要修改請到平台的記名卡片改，直接在試算表裡改的內容，下次同步會被蓋掉。', exportOpen: '打開試算表', exportCopied: '已複製試算表連結', exportShareTip: '打開後要存到自己的 Google：用 Google 帳號登入，按右上角「共用」或「加到雲端硬碟」。試算表有個資，連結只給開展隊成員。'});
Object.assign(I18N.en, {exportSheet: 'Google Sheet', exportSheetTitle: 'Contact list Google Sheet', exportSheetHelp: 'The whole team’s contact list (with contact details) is kept in one Google Sheet, available to members who can see contact details; changes sync automatically.', exportWorking: 'Syncing the latest list…', exportDone: 'Sheet is up to date', exportDoneHelp: '{n} rows, up to date. Later changes sync every 5 minutes. The platform is the source of truth: edit contact cards in the platform; edits made directly in the sheet are overwritten at the next sync.', exportOpen: 'Open the sheet', exportCopied: 'Sheet link copied', exportShareTip: 'To keep it in your own Google account, sign in to Google and use “Share” or “Add to Drive”. It contains personal data; share the link only with team members.'});
// 只把這個開展隊放到手機桌面
Object.assign(I18N.zh, {teamInstall: '放到手機桌面', teamInstallDescription: '把「{name}」放到手機桌面，以後點桌面圖示就直接進這個開展隊，隨時看時段、加入新的時段、記錄開展。', goTeam: '回到開展隊'});
Object.assign(I18N.en, {teamInstall: 'Add to home screen', teamInstallDescription: 'Put “{name}” on your home screen. Tap the icon anytime to open this team, see sessions, join new ones and record outreach.', goTeam: 'Back to the team'});
// 認領表：已在時段裡的隊員先列在接龍上
Object.assign(I18N.zh, {claimFormPre: '已在時段裡的隊員先列在接龍上', claimFormPreHelp: '發到群組時，接龍上就先有這些名字，大家更有空氣繼續認領。', claimFormHave: '已有：{names}'});
Object.assign(I18N.en, {claimFormPre: 'List members already in the sessions', claimFormPreHelp: 'Their names appear on the sign-up list when posted, encouraging others to join.', claimFormHave: 'Already: {names}'});
// 記名卡片照片
Object.assign(I18N.zh, {photoAdd: '拍照／上傳', photoHelp: '加一張照片，下次更容易記得是誰（最多 3 張，會自動壓縮）。'});
Object.assign(I18N.en, {photoAdd: 'Take / upload', photoHelp: 'Add a photo so it is easier to remember who this is (up to 3, compressed automatically).'});
// 出訪享受材料全隊同步
Object.assign(I18N.zh, {enjoyPickedBy: '{name} 選了這段，大家一起享受'});
Object.assign(I18N.en, {enjoyPickedBy: '{name} picked this — let’s enjoy it together'});
// 體檢修正的提示
Object.assign(I18N.zh, {memberRemoved: '已把 {name} 移出開展隊', countNumberOnly: '請輸入數字', endBeforeStart: '結束時間不能早於開始時間', periodEndBeforeStart: '結束日期不能早於開始日期', hiddenContactsKept: '你沒有「看所有聯絡資料」的權限：手機、LINE、地址、照片、備註會保留原本的內容，不會被改到。'});
Object.assign(I18N.en, {memberRemoved: '{name} was removed from the team', countNumberOnly: 'Please enter a number', endBeforeStart: 'The end time cannot be earlier than the start time', periodEndBeforeStart: 'The end date cannot be earlier than the start date', hiddenContactsKept: 'You cannot view contact details, so the phone, LINE ID, address, photos and note are kept as they are.'});
// 計數依序送出、重送只算一次
Object.assign(MESSAGE_EN, { '計數已在其他地方變更，請重新整理並核對數字': 'The counts were changed elsewhere. Refresh and check the numbers.', '計數版本不符，請重新整理': 'The counts are out of date. Please refresh.', '計數操作代碼不正確，請重新整理': 'Invalid count request. Please refresh.' });
