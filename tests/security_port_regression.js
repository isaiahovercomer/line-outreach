// 後端安全回歸測試（移植自 audit-fix-2026-12 並改寫成適用目前 main）：
// 卡片聯絡資料保護（main 已有，這裏確認仍然有效）、計數去重與版本、不再使用的照片清理。
// 試算表公式防護改用 main 的做法（setup 把文字欄位設成純文字），不再加單引號，所以這裏不測。
// 執行：node tests/security_port_regression.js
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const url = id => 'https://lh3.googleusercontent.com/d/' + id;

function makeEnv(initialSheets = {}, driveFiles = {}) {
  const folderId = 'folder-photos';
  const tables = {}, props = {};
  for (const [k, v] of Object.entries(initialSheets)) tables[k] = v.map(r => r.slice());
  let flushCount = 0;
  // 模擬試算表：寫入時原樣存（可以檢查有沒有加單引號），讀回時像 Google 試算表一樣去掉開頭的單引號
  const read = v => typeof v === 'string' && v[0] === "'" ? v.slice(1) : v;
  function makeSheet(name) {
    if (!tables[name]) tables[name] = [[]];
    const tbl = tables[name];
    return {
      getDataRange: () => ({ getValues: () => tbl.map(r => r.map(read)) }),
      getLastRow: () => tbl.length,
      getRange: (row, col, numRows = 1, numCols = 1) => ({
        setValues: values => {
          values.forEach((vals, r) => {
            const idx = row - 1 + r;
            while (tbl.length <= idx) tbl.push([]);
            vals.forEach((v, c) => { tbl[idx][col - 1 + c] = v; });
          });
        },
        setValue: value => { const idx = row - 1; while (tbl.length <= idx) tbl.push([]); tbl[idx][col - 1] = value; },
        getValues: () => Array.from({ length: numRows }, (_, r) => Array.from({ length: numCols }, (_, c) => read((tbl[row - 1 + r] || [])[col - 1 + c]))),
      }),
      appendRow: row => { tbl.push(row.slice()); },
      deleteRow: row => { tbl.splice(row - 1, 1); },
    };
  }
  const iter = list => { let i = 0; return { hasNext: () => i < list.length, next: () => list[i++] }; };
  const files = {};
  for (const [id, spec] of Object.entries(driveFiles)) {
    const st = { id, name: spec.name || 'card-20261101-120000.jpg', description: spec.description || '',
      created: spec.created || new Date(Date.now() - 48 * 3600000), parentId: spec.parentId !== undefined ? spec.parentId : folderId,
      trashed: false, sharing: ['ANYONE_WITH_LINK', 'VIEW'] };
    files[id] = { _state: st, getId: () => st.id, getName: () => st.name, getDescription: () => st.description, getDateCreated: () => st.created,
      getParents: () => iter(st.parentId ? [{ getId: () => st.parentId }] : []), setSharing: (a, p) => { st.sharing = [a, p]; }, setTrashed: v => { st.trashed = !!v; } };
  }
  const folder = { getId: () => folderId, getFiles: () => iter(Object.values(files).filter(f => f._state.parentId === folderId && !f._state.trashed)) };
  const ctx = vm.createContext({
    console, Logger: { log: () => {} },
    SpreadsheetApp: { flush: () => { flushCount++; }, getActive: () => ({ getSheetByName: makeSheet }) },
    DriveApp: { Access: { PRIVATE: 'PRIVATE', ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' }, Permission: { NONE: 'NONE', VIEW: 'VIEW' },
      getFoldersByName: () => iter([folder]), getFileById: id => { if (!files[id]) throw new Error('not found: ' + id); return files[id]; } },
    Utilities: { formatDate: () => '2026/12/24 12:00', getUuid: () => '11111111-2222-3333-4444-555555555555' },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {}, putAll: () => {}, remove: () => {}, getAll: () => ({}) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, tryLock: () => true, releaseLock: () => {} }) },
  });
  vm.runInContext(src + `
    this.api = { SH, TM, MB, SS, CT, CD, HEADERS, cardValues, countDecision, saveCounts, photoId, unusedPhotoIds,
      trashUnusedPhotos, cleanupUnusedPhotos, saveCard, setCardFlags, markBaptized, deleteCard, deleteSessionRow, updateTeam, deleteTeam,
      deleteMyData, teamPayload, writeCardSheet };
  `, ctx);
  return { api: ctx.api, tables, files, props, flushes: () => flushCount };
}

const H = {
  '使用者': ['LINE userId', '姓名', 'LINE名稱', '更新時間', '加好友連結'],
  '開展隊': ['隊代碼', '名稱', '說明', '開始日', '結束日', '色調', '邀請碼', '開放加入', '建立者', '建立時間', '圖片', 'IG官網', '名單試算表'],
  '隊員': ['隊代碼', 'LINE userId', '姓名', '職稱', '權限', '加入時間'],
  '時段': ['時段代碼', '隊代碼', '名稱', '日期', '開始', '結束', '地點', '計數項目', '建立者 userId', '建立者', '建立時間', '備註', '分類色調'],
  '計數': ['時段代碼', '隊代碼', 'LINE userId', '計數', '加入時間', '更新時間', '版本', '操作代碼'],
};
const cardRow = (id, tid, sid, uid, extra = {}) => {
  const r = Array(25).fill('');
  r[0] = id; r[1] = tid; r[2] = sid; r[3] = uid; r[4] = 'User'; r[5] = 'Name';
  Object.entries(extra).forEach(([k, v]) => { r[k] = v; });
  return r;
};
let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log('ok -', name); };

// 2. 卡片聯絡資料保護
const viewer = { tid: 't1', uid: 'editor', name: '編輯者', perms: { editAll: true, contacts: false } };
ok('只有「編輯別人卡片」權限的人修改卡片：聯絡資料保留原值，回傳的卡片不含聯絡資料', () => {
  const env = makeEnv({ '名單卡': [Array(25).fill('h'), cardRow('c1', 't1', 's1', 'owner', { 8: '+886912', 9: 'lineid', 10: '地址', 12: url('p1'), 18: '私人備註' })] },
    { p1: { description: '上傳者：甲 (owner)' } });
  const saved = env.api.saveCard(viewer, { id: 'c1', name: '新名字', phone: '', lineId: '', address: '', note: '', photos: [] });
  const row = env.tables['名單卡'][1];
  assert.equal(row[5], '新名字');
  assert.equal(row[8], '+886912'); // 原值保留
  assert.equal(row[9], 'lineid');
  assert.equal(row[10], '地址');
  assert.equal(row[12], url('p1'));
  assert.equal(row[18], '私人備註');
  assert.equal(env.files.p1._state.trashed, false);
  assert.deepEqual([saved.phone, saved.lineId, saved.address, saved.note, saved.photos.length, saved.hidden], ['', '', '', '', 0, true]);
});
ok('setCardFlags、markBaptized 回傳的卡片同樣隱藏聯絡資料', () => {
  const env = makeEnv({ '名單卡': [Array(25).fill('h'), cardRow('c1', 't1', 's1', 'owner', { 8: '0912', 13: true, 18: '私人備註' })] });
  const a = env.api.setCardFlags(viewer, 'c1', { fu: true });
  assert.equal(a.phone, ''); assert.equal(a.note, ''); assert.equal(a.hidden, true); assert.equal(a.fu, true);
  const b = env.api.markBaptized(viewer, 'c1', true);
  assert.equal(b.phone, ''); assert.equal(b.hidden, true);
});
ok('新卡片只有備註也可以儲存；照片網址只接受平台上傳的格式', () => {
  const env = makeEnv({
    '時段': [H['時段'], ['s1', 't1', 'x', '2026-12-01', '', '', '', '["contact"]', 'u1', 'A', new Date(), '', '']],
    '計數': [H['計數'], ['s1', 't1', 'u1', '{}', new Date(), new Date(), 0, '']],
    '名單卡': [Array(25).fill('h')],
  }), api = env.api;
  assert.equal(api.saveCard({ tid: 't1', uid: 'u1', name: 'A', perms: {} }, { sessionId: 's1', note: '只有備註' }).note, '只有備註');
  assert.throws(() => api.saveCard({ tid: 't1', uid: 'u1', name: 'A', perms: {} }, { sessionId: 's1' }), /至少填一個欄位/);
  assert.equal(api.cardValues({ photos: [url('ok_1'), url('x') + '?a=1', 'https://lh3.googleusercontent.com/a/b', 'https://evil.example/d/x'] })[7], url('ok_1'));
});

// 3. 計數：操作代碼去重、版本號（選用）、舊版前端相容
const countEnv = () => makeEnv({
  '時段': [H['時段'], ['s1', 't1', '街頭', '2026-12-01', '10:00', '12:00', '廣場', '["contact","valid"]', 'u1', 'A', new Date(), '', '']],
  '計數': [H['計數'], ['s1', 't1', 'u1', '{}', new Date(), new Date(), '', '']],
});
ok('countDecision', () => {
  const { api } = makeEnv();
  assert.equal(api.countDecision(2, 'old', 1, 'new'), 'conflict');
  assert.equal(api.countDecision(2, 'same', 1, 'same'), 'duplicate');
  assert.equal(api.countDecision(2, 'old', 2, 'new'), 'write');
  assert.equal(api.countDecision(2, 'old', undefined, 'new'), 'write');
});
ok('同一個操作代碼重送只寫一次，版本號不會再加', () => {
  const env = countEnv(), ctx = { uid: 'u1', tid: 't1' };
  const r1 = env.api.saveCounts(ctx, 's1', { contact: 2 }, undefined, 'op-1');
  assert.equal(r1.version, 1); assert.equal(r1.counts.contact, 2);
  const r2 = env.api.saveCounts(ctx, 's1', { contact: 2 }, undefined, 'op-1');
  assert.equal(r2.version, 1); assert.equal(r2.duplicate, true);
  assert.equal(env.tables['計數'][1][6], 1); assert.equal(env.tables['計數'][1][7], 'op-1');
});
ok('帶版本號時，舊版本不會蓋掉別的裝置剛寫的數字', () => {
  const env = countEnv(), ctx = { uid: 'u1', tid: 't1' };
  env.api.saveCounts(ctx, 's1', { contact: 5 }, 0, 'op-a');
  assert.throws(() => env.api.saveCounts(ctx, 's1', { contact: 1 }, 0, 'op-b'), /計數已在其他地方變更/);
  assert.equal(JSON.parse(env.tables['計數'][1][3]).contact, 5);
  assert.equal(env.api.saveCounts(ctx, 's1', { contact: 6 }, 1, 'op-c').version, 2);
});
ok('舊版前端（沒有版本號、沒有操作代碼）照舊可以儲存', () => {
  const env = countEnv(), ctx = { uid: 'u1', tid: 't1' };
  const r = env.api.saveCounts(ctx, 's1', { contact: 3, valid: -2, bogus: 9 });
  assert.deepEqual(JSON.parse(JSON.stringify(r.counts)), { contact: 3 });
  assert.equal(env.api.saveCounts(ctx, 's1', { contact: 4 }).version, 2);
});
ok('不正確的操作代碼或版本號會被拒絕；還沒加入的人新增 8 欄的計數列', () => {
  const env = countEnv();
  assert.throws(() => env.api.saveCounts({ uid: 'u1', tid: 't1' }, 's1', {}, undefined, '=cmd'), /操作代碼不正確/);
  assert.throws(() => env.api.saveCounts({ uid: 'u1', tid: 't1' }, 's1', {}, '1', 'op'), /版本不符/);
  assert.throws(() => env.api.saveCounts({ uid: 'u2', tid: 't1' }, 's1', {}, 3, 'op'), /版本不符/);
  const r = env.api.saveCounts({ uid: 'u2', tid: 't1' }, 's1', { contact: 1 }, undefined, 'op-u2');
  assert.equal(r.version, 1);
  const row = env.tables['計數'][2];
  assert.equal(row.length, 8); assert.equal(row[6], 1); assert.equal(row[7], 'op-u2');
});

// 4. 刪除時段：時段代碼不是字串時，計數和卡片也要一起刪
ok('deleteSessionRow 用陣列或數字形式的代碼時，不會留下孤兒卡片', () => {
  const env = makeEnv({
    '時段': [H['時段'], ['S1', 't1', 'x', '2026-12-01', '', '', '', '["contact"]', 'u1', 'A', new Date(), '', '']],
    '計數': [H['計數'], ['S1', 't1', 'u1', '{}', new Date(), new Date(), 0, '']],
    '名單卡': [Array(25).fill('h'), cardRow('c1', 't1', 'S1', 'u1', { 8: '0912' })],
    '開展隊': [H['開展隊']],
  });
  env.api.deleteSessionRow({ tid: 't1', uid: 'u1', perms: { manage: true } }, ['S1']);
  assert.equal(env.tables['時段'].length, 1);
  assert.equal(env.tables['計數'].length, 1);
  assert.equal(env.tables['名單卡'].length, 1);
});

// 5. 照片清理
ok('照片清理：只清掉沒人使用、在平台資料夾裏的照片', () => {
  const env = makeEnv({
    '使用者': [H['使用者'], ['u1', '甲', 'A', new Date(), ''], ['u2', '乙', 'B', new Date(), '']],
    '開展隊': [H['開展隊'],
      ['t1', '一隊', '', '', '', 'gospel', 'C1', true, '甲 (u1)', new Date(), url('p_team1'), '', ''],
      ['t2', '二隊', '', '', '', 'gospel', 'C2', true, '乙 (u2)', new Date(), url('p_shared'), '', '']],
    '隊員': [H['隊員'], ['t1', 'u1', '甲', '隊長', 'owner', new Date()], ['t2', 'u2', '乙', '隊長', 'owner', new Date()], ['t2', 'u1', '甲', '隊員', 'session', new Date()]],
    '時段': [H['時段'],
      ['s1', 't1', '1', '2026-12-01', '', '', '', '["contact"]', 'u1', '甲', new Date(), '', ''],
      ['s2', 't1', '2', '2026-12-02', '', '', '', '["contact"]', 'u1', '甲', new Date(), '', ''],
      ['s3', 't2', '3', '2026-12-03', '', '', '', '["contact"]', 'u2', '乙', new Date(), '', '']],
    '計數': [H['計數']],
    '名單卡': [Array(25).fill('h'),
      cardRow('c1', 't1', 's1', 'u1', { 12: [url('p_removed'), url('p_kept'), url('p_shared')].join(' ') }),
      cardRow('c2', 't1', 's2', 'u1', { 12: url('p_ses_del') }),
      cardRow('c3', 't2', 's3', 'u2', { 12: url('p_u2_card') }),
      cardRow('c4', 't2', 's3', 'u1', { 12: url('p_u1_in_t2') })],
    '登入': [['通行證', 'LINE userId', 'LINE名稱', '到期', '建立']],
  }, {
    p_removed: { description: '上傳者：甲 (u1)' }, p_kept: { description: '上傳者：甲 (u1)' }, p_shared: { description: '上傳者：甲 (u1)' },
    p_ses_del: { description: '上傳者：甲 (u1)' }, p_team1: { description: '上傳者：甲 (u1)' }, p_team1_new: { description: '上傳者：甲 (u1)' },
    p_u2_card: { description: '上傳者：乙 (u2)' }, p_u1_in_t2: { description: '上傳者：甲 (u1)' },
    p_u2_orphan: { description: '上傳者：乙 (u2)', created: new Date() },
    p_old_orphan: { description: '上傳者：甲 (u1)' }, p_fresh_orphan: { description: '上傳者：甲 (u1)', created: new Date(Date.now() - 2 * 3600000) },
    p_foreign: { description: '上傳者：甲 (u1)', parentId: 'other-folder' },
  });
  const a = env.api, f = env.files, owner = { tid: 't1', uid: 'u1', name: '甲', perms: { owner: true, manage: true, contacts: true, editAll: true } };
  const n = env.flushes(); a.trashUnusedPhotos([]); assert.equal(env.flushes(), n);
  a.trashUnusedPhotos([url('p_foreign')]); assert.equal(f.p_foreign._state.trashed, false);
  a.saveCard(owner, { id: 'c1', name: '改', photos: [url('p_kept')] });
  assert.equal(f.p_removed._state.trashed, true); assert.deepEqual(f.p_removed._state.sharing, ['PRIVATE', 'NONE']);
  assert.equal(f.p_shared._state.trashed, false); // 二隊的圖片還在用
  assert.equal(f.p_kept._state.trashed, false);
  a.deleteCard(owner, 'c1'); assert.equal(f.p_kept._state.trashed, true);
  a.deleteSessionRow(owner, 's2'); assert.equal(f.p_ses_del._state.trashed, true);
  a.updateTeam('t1', { title: '一隊改', image: url('p_team1_new') });
  assert.equal(f.p_team1._state.trashed, true); assert.equal(f.p_team1_new._state.trashed, false);
  a.deleteTeam('t1'); assert.equal(f.p_team1_new._state.trashed, true);
  a.cleanupUnusedPhotos();
  assert.equal(f.p_old_orphan._state.trashed, true); assert.equal(f.p_fresh_orphan._state.trashed, false);
  assert.equal(f.p_u2_card._state.trashed, false); assert.equal(f.p_shared._state.trashed, false);
  // u1 刪除自己的資料：自己在二隊的卡片照片、沒存進卡片的上傳都清掉；名單試算表標記要重新同步
  a.deleteMyData({ userId: 'u1', displayName: 'A' });
  assert.equal(f.p_u1_in_t2._state.trashed, true);
  assert.equal(f.p_fresh_orphan._state.trashed, true);
  assert.equal(f.p_shared._state.trashed, false); // 還是二隊圖片
  assert.equal(f.p_u2_card._state.trashed, false); // 別人的卡片照片
  assert.ok(JSON.parse(env.props.sheetDirty).t2);
  assert.equal(f.p_u2_orphan._state.trashed, false); // 別人沒存進卡片的上傳不受影響
});
ok('teamPayload 帶出計數版本號，並隱藏別人卡片的聯絡資料', () => {
  const env = makeEnv({
    '使用者': [H['使用者']], '開展隊': [H['開展隊']], '隊員': [H['隊員']], '管理員': [['LINE userId', '名稱']],
    '時段': [H['時段'], ['s1', 't1', 'x', '2026-12-01', '', '', '', '["contact"]', 'u1', 'A', new Date(), '', '']],
    '計數': [H['計數'], ['s1', 't1', 'u1', '{"contact":1}', new Date(), new Date(), 4, 'op']],
    '名單卡': [Array(25).fill('h'), cardRow('c1', 't1', 's1', 'owner', { 8: '0912' })],
  });
  const p = env.api.teamPayload({ userId: 'editor' }, { tid: 't1', uid: 'editor', name: 'E', perms: { editAll: true }, member: true, team: { open: true, code: 'X' } });
  assert.equal(p.sessions[0].parts[0].version, 4);
  assert.equal(p.cards[0].phone, ''); assert.equal(p.cards[0].hidden, true);
});
console.log(`security port regression: ${passed} passed`);
