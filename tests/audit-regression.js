const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

const src = fs.readFileSync('Code.gs', 'utf8');

function makeEnv(initialSheets = {}, driveFiles = {}) {
  const folderId = 'folder-photos';
  const tables = {};
  for (const [k, v] of Object.entries(initialSheets)) tables[k] = v.map(r => r.slice());
  let flushCount = 0;

  function makeSheet(name) {
    if (!tables[name]) tables[name] = [[]];
    const tbl = tables[name];
    return {
      getDataRange: () => ({ getValues: () => tbl.map(r => r.slice()) }),
      getLastRow: () => tbl.length,
      getRange: (row, col, numRows = 1, numCols = 1) => ({
        setValues: values => {
          for (let r = 0; r < values.length; r++) {
            const idx = row - 1 + r;
            while (tbl.length <= idx) tbl.push([]);
            for (let c = 0; c < values[r].length; c++) tbl[idx][col - 1 + c] = values[r][c];
          }
        },
        setValue: value => {
          const idx = row - 1;
          while (tbl.length <= idx) tbl.push([]);
          tbl[idx][col - 1] = value;
        },
        getValues: () => {
          const out = [];
          for (let r = 0; r < numRows; r++) {
            const rowData = tbl[row - 1 + r] || [];
            out.push(Array.from({ length: numCols }, (_, c) => rowData[col - 1 + c]));
          }
          return out;
        },
      }),
      appendRow: row => { tbl.push(row.slice()); },
      deleteRow: row => { tbl.splice(row - 1, 1); },
    };
  }

  function makeIter(list) {
    let i = 0;
    return { hasNext: () => i < list.length, next: () => list[i++] };
  }

  const fileObjs = {};
  for (const [id, spec] of Object.entries(driveFiles)) {
    const state = {
      id,
      name: spec.name || 'card-20261101-120000.jpg',
      description: spec.description || '',
      created: spec.created || new Date(Date.now() - 48 * 3600000),
      parentId: spec.parentId !== undefined ? spec.parentId : folderId,
      trashed: false,
      sharing: ['ANYONE_WITH_LINK', 'VIEW'],
    };
    fileObjs[id] = {
      _state: state,
      getId: () => state.id,
      getName: () => state.name,
      getDescription: () => state.description,
      getDateCreated: () => state.created,
      getParents: () => makeIter(state.parentId ? [{ getId: () => state.parentId }] : []),
      setSharing: (a, p) => { state.sharing = [a, p]; },
      setTrashed: v => { state.trashed = !!v; },
    };
  }

  const folderObj = {
    getId: () => folderId,
    getFiles: () => makeIter(Object.values(fileObjs).filter(f => f._state.parentId === folderId && !f._state.trashed)),
  };

  const ctx = vm.createContext({
    console,
    Logger: { log: () => {} },
    SpreadsheetApp: {
      flush: () => { flushCount++; },
      getActive: () => ({ getSheetByName: makeSheet }),
    },
    DriveApp: {
      Access: { PRIVATE: 'PRIVATE', ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' },
      Permission: { NONE: 'NONE', VIEW: 'VIEW' },
      getFoldersByName: () => makeIter([folderObj]),
      getFileById: id => {
        if (!fileObjs[id]) throw new Error('not found: ' + id);
        return fileObjs[id];
      },
    },
    Utilities: {
      formatDate: () => '2026/12/01 12:00',
      getUuid: () => '11111111-2222-3333-4444-555555555555',
    },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {}, getAll: () => ({}) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => '{}', setProperty: () => {} }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, tryLock: () => true, releaseLock: () => {} }) },
  });

  vm.runInContext(src + `
    this.api = {
      SH, TM, MB, SS, CT, CD, HEADERS,
      countDecision, saveCounts, photoId, unusedPhotoIds, trashUnusedPhotos,
      cleanupUnusedPhotos, saveCard, deleteCard, deleteSessionRow, updateTeam, deleteTeam, deleteMyData,
    };
  `, ctx);

  return { ctx, api: ctx.api, tables, fileObjs, getFlushCount: () => flushCount };
}

// 1. Pure helpers: countDecision, photoId, unusedPhotoIds
{
  const { api } = makeEnv();
  assert.equal(api.countDecision(2, 'old', 1, 'new'), 'conflict');
  assert.equal(api.countDecision(2, 'same', 1, 'same'), 'duplicate');
  assert.equal(api.countDecision(2, 'old', 2, 'new'), 'write');
  assert.equal(api.countDecision(0, '', 0, 'first'), 'write');
  assert.equal(api.photoId('https://lh3.googleusercontent.com/d/abc_123'), 'abc_123');
  assert.equal(api.photoId('https://lh3.googleusercontent.com/d/abc-123?x=1'), '');
  assert.equal(api.photoId('https://evil.example/d/abc_123'), '');
  assert.deepEqual(
    Array.from(api.unusedPhotoIds(
      ['https://lh3.googleusercontent.com/d/a', 'https://lh3.googleusercontent.com/d/b'],
      ['https://lh3.googleusercontent.com/d/b']
    )),
    ['a']
  );
  console.log('audit helpers regression: 8 passed');
}

// 2. Server saveCounts: version ordering, duplicate idempotency, conflict, validation, new row
{
  const env = makeEnv({
    '時段': [
      ['時段代碼', '隊代碼', '名稱', '日期', '開始', '結束', '地點', '計數項目', '建立者 userId', '建立者', '建立時間', '備註', '分類色調'],
      ['s1', 't1', '街頭', '2026-12-01', '10:00', '12:00', '廣場', '["contact","valid"]', 'u1', 'A', new Date(), '', ''],
    ],
    '計數': [
      ['時段代碼', '隊代碼', 'LINE userId', '計數', '加入時間', '更新時間', '版本', '操作代碼'],
      ['s1', 't1', 'u1', '{}', new Date(), new Date(), 0, ''],
    ],
  });
  const { saveCounts } = env.api;
  const r1 = saveCounts({ uid: 'u1', tid: 't1' }, 's1', { contact: 2 }, 0, 'op-one');
  assert.equal(r1.version, 1);
  assert.equal(r1.counts.contact, 2);

  // Duplicate retry returns same result without bumping version
  const rDup = saveCounts({ uid: 'u1', tid: 't1' }, 's1', { contact: 2 }, 0, 'op-one');
  assert.equal(rDup.version, 1);
  assert.equal(rDup.counts.contact, 2);

  // Stale version with new operation throws conflict and keeps server counts
  assert.throws(() => saveCounts({ uid: 'u1', tid: 't1' }, 's1', { contact: 1 }, 0, 'op-old'), /計數已在其他地方變更/);
  assert.equal(JSON.parse(env.tables['計數'][1][3]).contact, 2);

  // Invalid operation / version rejected
  assert.throws(() => saveCounts({ uid: 'u1', tid: 't1' }, 's1', { contact: 3 }, 1, '-bad-leading-dash'), /請更新平台/);
  assert.throws(() => saveCounts({ uid: 'u1', tid: 't1' }, 's1', { contact: 3 }, undefined, 'op-two'), /請更新平台/);

  // New participant row: version 0 appends 8-column row; version > 0 rejects
  assert.throws(() => saveCounts({ uid: 'u2', tid: 't1' }, 's1', { contact: 5 }, 2, 'op-u2-stale'), /計數版本不符/);
  const rNew = saveCounts({ uid: 'u2', tid: 't1' }, 's1', { contact: 5 }, 0, 'op-u2-1');
  assert.equal(rNew.version, 1);
  assert.equal(env.tables['計數'][2].length, 8);
  assert.equal(env.tables['計數'][2][6], 1);
  assert.equal(env.tables['計數'][2][7], 'op-u2-1');
  console.log('count server regression: 11 passed');
}

// 3. Photo cleanup: saveCard removal, shared photo preservation, foreign file safety, deleteCard, deleteSessionRow, updateTeam, deleteTeam, deleteMyData, cleanupUnusedPhotos
{
  const url = id => 'https://lh3.googleusercontent.com/d/' + id;
  const makeCardRow = (id, tid, sid, uid, photos) => {
    const r = Array(21).fill('');
    r[0] = id; r[1] = tid; r[2] = sid; r[3] = uid; r[4] = 'User';
    r[5] = 'Name'; r[12] = photos.join(' ');
    return r;
  };
  const env = makeEnv(
    {
      '使用者': [['LINE userId', '姓名', 'LINE名稱', '更新時間', '加好友連結'], ['u1', '甲', 'A', new Date(), ''], ['u2', '乙', 'B', new Date(), '']],
      '開展隊': [
        ['隊代碼', '名稱', '說明', '開始日', '結束日', '色調', '邀請碼', '開放加入', '建立者', '建立時間', '圖片'],
        ['t1', '一隊', '', '2026-12-01', '', 'gospel', 'CODE1', true, '甲 (u1)', new Date(), url('p_team1')],
        ['t2', '二隊', '', '2026-12-01', '', 'gospel', 'CODE2', true, '乙 (u2)', new Date(), url('p_shared')],
      ],
      '隊員': [['隊代碼', 'LINE userId', '姓名', '職稱', '權限', '加入時間'], ['t1', 'u1', '甲', '隊長', 'owner', new Date()], ['t2', 'u2', '乙', '隊長', 'owner', new Date()]],
      '時段': [
        ['時段代碼', '隊代碼', '名稱', '日期', '開始', '結束', '地點', '計數項目', '建立者 userId', '建立者', '建立時間', '備註', '分類色調'],
        ['s1', 't1', '時段1', '2026-12-01', '', '', '', '["contact"]', 'u1', '甲', new Date(), '', ''],
        ['s2', 't1', '時段2', '2026-12-02', '', '', '', '["contact"]', 'u1', '甲', new Date(), '', ''],
        ['s3', 't2', '時段3', '2026-12-03', '', '', '', '["contact"]', 'u2', '乙', new Date(), '', ''],
      ],
      '計數': [['時段代碼', '隊代碼', 'LINE userId', '計數', '加入時間', '更新時間', '版本', '操作代碼']],
      '名單卡': [
        Array(21).fill('h'),
        makeCardRow('c1', 't1', 's1', 'u1', [url('p_removed'), url('p_kept'), url('p_shared')]),
        makeCardRow('c2', 't1', 's2', 'u1', [url('p_ses_del')]),
        makeCardRow('c3', 't2', 's3', 'u2', [url('p_u2_card')]),
      ],
      '登入': [['通行證', 'LINE userId', 'LINE名稱', '到期', '建立']],
    },
    {
      p_removed: { description: '上傳者：甲 (u1)' },
      p_kept: { description: '上傳者：甲 (u1)' },
      p_shared: { description: '上傳者：甲 (u1)' },
      p_ses_del: { description: '上傳者：甲 (u1)' },
      p_team1: { description: '上傳者：甲 (u1)' },
      p_team1_new: { description: '上傳者：甲 (u1)' },
      p_u2_card: { description: '上傳者：乙 (u2)' },
      p_u2_orphan: { description: '上傳者：乙 (u2)', created: new Date() }, // <24h orphan, should still be deleted on deleteMyData
      p_old_orphan: { description: '上傳者：甲 (u1)', created: new Date(Date.now() - 48 * 3600000) },
      p_fresh_orphan: { description: '上傳者：甲 (u1)', created: new Date(Date.now() - 2 * 3600000) },
      p_foreign: { description: '上傳者：甲 (u1)', parentId: 'other-folder' },
    }
  );
  const { saveCard, deleteCard, deleteSessionRow, updateTeam, deleteTeam, deleteMyData, cleanupUnusedPhotos, trashUnusedPhotos } = env.api;
  const ctxU1 = { tid: 't1', uid: 'u1', name: '甲', perms: { owner: true, manage: true, contacts: true, editAll: true } };

  // Empty candidates should short-circuit without flushing
  const beforeFlush = env.getFlushCount();
  trashUnusedPhotos([]);
  assert.equal(env.getFlushCount(), beforeFlush);

  // Foreign file outside photoFolder must NEVER be trashed
  trashUnusedPhotos([url('p_foreign')]);
  assert.equal(env.fileObjs.p_foreign._state.trashed, false);

  // saveCard removing p_removed & p_shared: p_removed trashed + PRIVATE, p_shared kept (still used by t2), p_kept kept
  saveCard(ctxU1, { id: 'c1', name: 'Updated', photos: [url('p_kept')] });
  assert.equal(env.fileObjs.p_removed._state.trashed, true);
  assert.deepEqual(env.fileObjs.p_removed._state.sharing, ['PRIVATE', 'NONE']);
  assert.equal(env.fileObjs.p_shared._state.trashed, false);
  assert.equal(env.fileObjs.p_kept._state.trashed, false);

  // deleteCard trashes p_kept
  deleteCard(ctxU1, 'c1');
  assert.equal(env.fileObjs.p_kept._state.trashed, true);
  assert.deepEqual(env.fileObjs.p_kept._state.sharing, ['PRIVATE', 'NONE']);

  // deleteSessionRow trashes p_ses_del
  deleteSessionRow(ctxU1, 's2');
  assert.equal(env.fileObjs.p_ses_del._state.trashed, true);

  // updateTeam changing image trashes old team image
  updateTeam('t1', { title: '一隊改', image: url('p_team1_new') });
  assert.equal(env.fileObjs.p_team1._state.trashed, true);
  assert.equal(env.fileObjs.p_team1_new._state.trashed, false);

  // deleteTeam trashes current team image
  deleteTeam('t1');
  assert.equal(env.fileObjs.p_team1_new._state.trashed, true);

  // cleanupUnusedPhotos trashes >24h orphan, keeps <24h orphan and referenced photos
  cleanupUnusedPhotos();
  assert.equal(env.fileObjs.p_old_orphan._state.trashed, true);
  assert.deepEqual(env.fileObjs.p_old_orphan._state.sharing, ['PRIVATE', 'NONE']);
  assert.equal(env.fileObjs.p_fresh_orphan._state.trashed, false);
  assert.equal(env.fileObjs.p_u2_card._state.trashed, false);

  // deleteMyData for u2 (after deleting t2 first) trashes card photo AND unsaved orphan upload
  deleteTeam('t2');
  assert.equal(env.fileObjs.p_shared._state.trashed, true);
  assert.equal(env.fileObjs.p_u2_card._state.trashed, true);
  deleteMyData({ userId: 'u2', displayName: 'B' });
  assert.equal(env.fileObjs.p_u2_orphan._state.trashed, true);
  assert.deepEqual(env.fileObjs.p_u2_orphan._state.sharing, ['PRIVATE', 'NONE']);

  console.log('photo lifecycle regression: 19 passed');
}
