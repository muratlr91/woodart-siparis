const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../stock-cost-tab.js'), 'utf8');
const match = source.match(/const update = \(preserveUnitInput = false\) => \{([\s\S]*?)\n      \};\n      let cloudTimer/);
assert.ok(match, 'Maliyet hesaplayıcısı bulunamadı');
function run(row, rates) {
  const nodes = new Map();
  const node = key => { if (!nodes.has(key)) nodes.set(key, { textContent: '', hidden: false }); return nodes.get(key); };
  const panel = { querySelector: node, querySelectorAll: () => [node('cast1'), node('cast2')] };
  const number = value => Number(String(value ?? '').replace(',', '.')) || 0;
  const money = value => Number(value).toFixed(2);
  const format = value => String(value);
  new Function('row', 'read', 'panel', 'number', 'money', 'format', 'preserveUnitInput', match[1])(row, () => ({ rates }), panel, number, money, format, false);
  return nodes;
}
const rates = { stone: .06, mdf: 168, candle: .35, retail: 2.5, online: 5 };
let values = run({ group: 'stone', multiplier: 1.46, mouldWater: 125, mixRatio: .35 }, rates);
assert.equal(values.get('[data-output="cost"]').textContent, '10.95');
assert.equal(values.get('[data-output="minimum"]').textContent, '27.38');
assert.equal(values.get('[data-output="internet"]').textContent, '54.75');
assert.equal(values.get('[data-unit]').value, '0,06');
assert.equal(values.get('[data-mdf]').hidden, true);
values = run({ group: 'mdf', mdfAmount: .5 }, rates);
assert.equal(values.get('[data-output="cost"]').textContent, '84.00');
assert.equal(values.get('[data-unit]').value, '168');
assert.equal(values.get('cast1').hidden, true);
assert.equal(values.get('[data-mdf]').hidden, false);
const handler = source.match(/panel\.addEventListener\('input', event => \{([\s\S]*?)\n      \}\);/);
assert.ok(handler, 'Maliyet girişi bulunamadı');
const workbook = { rates: { ...rates }, rows: { OTHER: { mouldWater: 50 } } };
const input = { value: '0,08', hasAttribute: name => name === 'data-unit', removeAttribute() {}, setAttribute() {} };
let saved;
new Function('event', 'row', 'read', 'localStorage', 'key', 'update', 'location', 'document', 'clearTimeout', 'setTimeout', 'window', `let workbook,cloudTimer,stockCode='ST-TEST';${handler[1]}`)(
  { target: { closest: () => input } }, { group: 'stone' }, () => workbook,
  { setItem: (_key, value) => { saved = JSON.parse(value); } }, 'test', () => {}, { origin: 'null' }, {}, () => {}, () => 1, {}
);
assert.equal(saved.rates.stone, .08);
assert.equal(saved.rates.mdf, 168);
assert.equal(saved.rows.OTHER.mouldWater, 50);
console.log('Taş tozu ve MDF maliyet hesapları doğrulandı.');
