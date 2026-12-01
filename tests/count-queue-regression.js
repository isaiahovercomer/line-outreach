const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const src = fs.readFileSync('build/js/04-team.js', 'utf8');

function makeCountEnv(apiImpl) {
  const idbData = new Map();
  const indexedDB = {
    open() {
      const req = {};
      queueMicrotask(() => {
        req.result = {
          objectStoreNames: { contains: () => true },
          createObjectStore: () => {},
          transaction() {
            const tx = {};
            return {
              objectStore: () => ({
                getAll: () => {
                  const r = { result: Array.from(idbData.values()).map(v => JSON.parse(JSON.stringify(v))) };
                  queueMicrotask(() => tx.oncomplete && tx.oncomplete());
                  return r;
                },
                put: v => {
                  idbData.set(v.key, JSON.parse(JSON.stringify(v)));
                  queueMicrotask(() => tx.oncomplete && tx.oncomplete());
                  return {};
                },
                delete: k => {
                  idbData.delete(k);
                  queueMicrotask(() => tx.oncomplete && tx.oncomplete());
                  return {};
                },
              }),
              set oncomplete(fn) { tx.oncomplete = fn; },
              set onerror(fn) { tx.onerror = fn; },
              set onabort(fn) { tx.onabort = fn; },
            };
          },
        };
        req.onsuccess && req.onsuccess();
      });
      return req;
    },
  };

  let opSeq = 0;
  const ctx = vm.createContext({
    console,
    Promise,
    Set,
    Map,
    JSON,
    Math,
    Number,
    String,
    Object,
    Array,
    Date,
    Error,
    RegExp,
    crypto: { randomUUID: () => 'op-' + (++opSeq) },
    indexedDB,
    DEMO: false,
    ME: null, // Intentionally null to test direct team URL (?t=...)
    PAGE: 'team',
    TAB: 'rec',
    SUB: 'S1',
    CACHE: {},
    ckey: (a, d) => a + ':' + JSON.stringify(d),
    saveCache: () => {},
    ITEMS: [{ k: 'contact', label: '接觸人數' }, { k: 'valid', label: '有效名單' }],
    ITEM: { contact: { k: 'contact', label: '接觸人數' }, valid: { k: 'valid', label: '有效名單' } },
    esc: s => String(s ?? ''),
    pad: n => String(n).padStart(2, '0'),
    now: () => new Date(2026, 11, 1, 14, 5),
    toast: () => {},
    $: () => null,
    document: {
      querySelector: () => null,
      addEventListener: () => {},
      visibilityState: 'visible',
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {},
    setInterval: () => 1,
    api: apiImpl,
  });

  const blockStart = src.indexOf('/* ---------- 計數自動儲存 ---------- */');
  const blockEnd = src.indexOf('/* ================= 記名卡片 ================= */', blockStart);
  assert.ok(blockStart >= 0 && blockEnd > blockStart, 'count section found');

  vm.runInContext(`
    var TEAM = {
      team: { id: 'T1' },
      me: { userId: 'U1', name: '甲' },
      sessions: [{ id: 'S1', items: ['contact', 'valid'], parts: [{ userId: 'U1', name: '甲', counts: {}, version: 0 }] }],
      cards: [],
    };
    const sesById = id => TEAM.sessions.find(s => s.id === id);
    const partOf = (s, uid) => s.parts.find(p => p.userId === uid);
    const cardsIn = () => [];
    const renderTeam = () => {};
    const busy = () => false;
    ${src.slice(blockStart, blockEnd)}
    this.exp = {
      CNT, countUid, countKey, countQueueUpdate, countQueueAck, countStatus,
      restoreCounts, overlayCounts, clearQueuedCounts, setCount, sendCount, retryCounts, flushCounts,
    };
  `, ctx);

  return { ctx, exp: ctx.exp, idbData };
}

(async () => {
  // 1. Pure queue state transitions
  {
    const { exp } = makeCountEnv(async () => ({ ok: true, counts: { version: 1 } }));
    const first = exp.countQueueUpdate(null, { contact: 1 }, 3, 'first');
    const second = exp.countQueueUpdate(first, { contact: 2 }, 3, 'second');
    assert.equal(first.inflight.operation, 'first');
    assert.equal(second.inflight.counts.contact, 1);
    assert.equal(second.pending.contact, 2);
    assert.equal(second.inflight.version, 3);

    const wrongAck = exp.countQueueAck(second, 4, 'other');
    assert.equal(wrongAck.inflight.operation, 'first');

    const promoted = exp.countQueueAck(second, 4, 'first');
    assert.equal(promoted.inflight.counts.contact, 2);
    assert.equal(promoted.inflight.version, 4);
    assert.equal(promoted.pending, null);

    const cleared = exp.countQueueAck(promoted, 5, promoted.inflight.operation);
    assert.equal(cleared, null);
    console.log('count queue unit regression: 9 passed');
  }

  // 2. Serialization + direct team URL (ME === null) + cache update
  {
    const sent = [];
    let inflightCount = 0, maxConcurrent = 0;
    let releaseFirst;
    const firstStarted = new Promise(r => { releaseFirst = r; });
    let resolveApi1;
    const api1Gate = new Promise(r => { resolveApi1 = r; });

    const env = makeCountEnv(async (action, data) => {
      assert.equal(action, 'saveCounts');
      inflightCount++;
      maxConcurrent = Math.max(maxConcurrent, inflightCount);
      sent.push({ counts: { ...data.counts }, version: data.version, op: data.operation });
      if (sent.length === 1) {
        releaseFirst();
        await api1Gate;
      }
      inflightCount--;
      return { ok: true, counts: { counts: data.counts, version: data.version + 1 } };
    });

    const key = env.exp.countKey('U1', 'T1', 'S1');
    env.ctx.CACHE['team:{"teamId":"T1"}'] = {
      sessions: [{ id: 'S1', parts: [{ userId: 'U1', counts: {}, version: 0 }] }],
    };

    // Rapid tap 1 -> flush starts request 1
    env.exp.setCount('contact', 1);
    await env.exp.CNT.chain;
    const sendPromise = env.exp.sendCount(key);
    await firstStarted;

    // While request 1 is in flight, tap 2 and tap 3 + try concurrent sendCount
    env.exp.setCount('contact', 2);
    env.exp.setCount('contact', 3);
    await env.exp.CNT.chain;
    await env.exp.sendCount(key); // Must no-op due to CNT.running

    resolveApi1();
    await sendPromise;

    assert.equal(maxConcurrent, 1, 'requests must be strictly serialized');
    assert.equal(sent.length, 2, 'coalesces pending updates into 2nd serialized request');
    assert.equal(sent[0].counts.contact, 1);
    assert.equal(sent[0].version, 0);
    assert.equal(sent[1].counts.contact, 3);
    assert.equal(sent[1].version, 1);
    assert.equal(env.idbData.size, 0, 'queue cleared from IndexedDB after sync');
    assert.equal(env.ctx.TEAM.sessions[0].parts[0].version, 2);
    assert.equal(env.ctx.CACHE['team:{"teamId":"T1"}'].sessions[0].parts[0].version, 2);
    console.log('count serialization regression: 9 passed');
  }

  // 3. Offline failure -> durable retry with SAME operation -> recovery, plus conflict & dead session handling
  {
    let failNext = true;
    const ops = [];
    const env = makeCountEnv(async (action, data) => {
      ops.push({ op: data.operation, version: data.version, counts: { ...data.counts } });
      if (failNext) throw new Error('Failed to fetch');
      if (data.counts.contact === 99) throw new Error('計數已在其他地方變更，請重新整理並核對尚未同步的數字');
      if (data.counts.contact === 88) throw new Error('找不到這個開展時段，可能已經被刪除');
      return { ok: true, counts: { counts: data.counts, version: data.version + 1 } };
    });

    const key = env.exp.countKey('U1', 'T1', 'S1');
    env.exp.setCount('contact', 7);
    await env.exp.CNT.chain;
    await env.exp.sendCount(key);
    assert.equal(env.idbData.size, 1, 'persisted after failure');
    assert.equal(env.exp.countStatus(key).unsynced, true);

    // Retry succeeds with IDENTICAL operation ID (idempotent)
    failNext = false;
    await env.exp.sendCount(key);
    assert.equal(ops[0].op, ops[1].op);
    assert.equal(ops[0].version, ops[1].version);
    assert.equal(env.idbData.size, 0);
    assert.equal(env.exp.countStatus(key).unsynced, false);

    // Conflict marks entry.conflict and retryCounts skips it
    env.exp.setCount('contact', 99);
    await env.exp.CNT.chain;
    await env.exp.sendCount(key);
    assert.equal(env.exp.CNT.entries[key].conflict, true);
    assert.equal(env.exp.countStatus(key).conflict, true);
    const beforeSkip = ops.length;
    env.exp.retryCounts();
    assert.equal(ops.length, beforeSkip, 'retryCounts skips conflicted entry');

    // clearQueuedCounts clears both memory and IndexedDB
    await env.exp.clearQueuedCounts(e => e.key === key);
    assert.equal(env.idbData.size, 0);
    assert.equal(env.exp.CNT.entries[key], undefined);

    // Dead session error removes dead entry
    env.exp.setCount('contact', 88);
    await env.exp.CNT.chain;
    await env.exp.sendCount(key);
    assert.equal(env.idbData.size, 0);
    assert.equal(env.exp.CNT.entries[key], undefined);
    console.log('count retry & conflict regression: 12 passed');
  }

  // 4. restoreCounts & overlayCounts even when server hasn't recorded join yet
  {
    const env = makeCountEnv(async () => { throw new Error('offline'); });
    const key = env.exp.countKey('U1', 'T1', 'S1');
    env.idbData.set(key, {
      key, mode: 'live', uid: 'U1', teamId: 'T1', sessionId: 'S1',
      inflight: { counts: { contact: 4 }, version: 0, operation: 'op-restored' },
      pending: { contact: 6 }, conflict: false,
    });
    env.ctx.TEAM.sessions[0].parts = []; // user not in parts yet
    await env.exp.restoreCounts('U1');
    assert.equal(env.ctx.TEAM.sessions[0].parts.length, 1);
    assert.equal(env.ctx.TEAM.sessions[0].parts[0].counts.contact, 6);
    console.log('count restore regression: 2 passed');
  }
})().catch(e => { console.error(e); process.exit(1); });
