const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../stock-cost-tab.js'), 'utf8');
const match = source.match(/const update = \(\) => \{([\s\S]*?)\n      \};\n      let cloudTimer/);
assert.ok(match, 'Maliyet hesaplayıcısı bulunamadı');
function run(row, rates) {
  const nodes = new Map();
  const node = key => { if (!nodes.has(key)) nodes.set(key, { textContent: '', hidden: false }); return nodes.get(key); };
  const panel = { querySelector: node, querySelectorAll: () => [node('cast1'), node('cast2')] };
  const number = value => Number(String(value ?? '').replace(',', '.')) || 0;
  const money = value => Number(value).toFixed(2);
  const format = value => String(value);
  new Function('row', 'read', 'panel', 'number', 'money', 'format', match[1])(row, () => ({ rates }), panel, number, money, format);
  return nodes;
}
const rates = { stone: .06, mdf: 168, candle: .35, retail: 2.5, online: 5 };
let values = run({ group: 'stone', multiplier: 1.46, mouldWater: 125, mixRatio: .35 }, rates);
assert.equal(values.get('[data-output="cost"]').textContent, '10.95');
assert.equal(values.get('[data-output="minimum"]').textContent, '27.38');
assert.equal(values.get('[data-output="internet"]').textContent, '54.75');
assert.equal(values.get('[data-mdf]').hidden, true);
values = run({ group: 'mdf', mdfAmount: .5 }, rates);
assert.equal(values.get('[data-output="cost"]').textContent, '84.00');
assert.equal(values.get('cast1').hidden, true);
assert.equal(values.get('[data-mdf]').hidden, false);
console.log('Taş tozu ve MDF maliyet hesapları doğrulandı.');
