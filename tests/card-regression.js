const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src = fs.readFileSync('Code.gs', 'utf8');
const ctx = vm.createContext({console});
vm.runInContext(src + `\nthis.test = { cardValues, cardForViewer, CD };`, ctx);
const {cardValues, cardForViewer, CD} = ctx.test;
const row = Array(21).fill('');
row[CD.UID] = 'owner'; row[CD.PHONE] = 'secret'; row[CD.NOTE] = 'note';
const viewer = {uid: 'editor', perms: {editAll: true, contacts: false}};
assert.equal(cardForViewer(viewer, row).phone, '');
assert.equal(cardForViewer(viewer, row).note, '');
assert.equal(cardForViewer(viewer, row).hidden, true);
assert.equal(cardForViewer({uid: 'owner', perms: {}}, row).phone, 'secret');
assert.equal(cardValues({note: 'only note'})[13], 'only note');
console.log('card regression: 5 passed');
vm.runInContext(`
  var testRow = Array(21).fill('');
  testRow[CD.ID] = 'card'; testRow[CD.TID] = 'team'; testRow[CD.UID] = 'owner';
  testRow[CD.NAME] = 'before'; testRow[CD.PHONE] = 'secret'; testRow[CD.NOTE] = 'private';
  testRow[CD.PHOTOS] = 'https://lh3.googleusercontent.com/d/photo';
  fmt = () => "date";
  withLock = fn => fn();
  trashUnusedPhotos = () => {};
  findRow = () => ({row: 2, r: testRow.slice()});
  sheet = () => ({getRange: (row, col) => ({
    setValues: values => values[0].forEach((v, i) => { testRow[col - 1 + i] = v; }),
    setValue: value => { testRow[col - 1] = value; },
    getValues: () => [testRow.slice()]
  })});
  this.saved = saveCard({tid: 'team', uid: 'editor', perms: {editAll: true, contacts: false}},
    {id: 'card', name: 'after', phone: 'overwrite', note: 'overwrite', photos: []});
  this.testRow = testRow;
`, ctx);
assert.equal(ctx.testRow[CD.NAME], 'after');
assert.equal(ctx.testRow[CD.PHONE], 'secret');
assert.equal(ctx.testRow[CD.NOTE], 'private');
assert.equal(ctx.testRow[CD.PHOTOS], 'https://lh3.googleusercontent.com/d/photo');
assert.equal(ctx.saved.phone, '');
console.log('card save regression: 5 passed');
vm.runInContext('this.safeSheetValue = safeSheetValue;', ctx);
for (const prefix of ['=', '+', '-', '@']) assert.equal(ctx.safeSheetValue(prefix + 'text'), "'" + prefix + 'text');
assert.equal(ctx.safeSheetValue('一般文字'), '一般文字');
assert.equal(ctx.safeSheetValue(3), 3);
console.log('sheet text regression: 6 passed');
