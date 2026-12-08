const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = require('../order-payment-core.js');

const order = { code: 'WO-TEST', customer: 'Test', amount: 100, delivered: true, status: 'Teslim edildi', items: [] };
const customer = { name: 'Test', balance: 100 };
const data = { order: [order], customer: [customer], cash: [], stock: [] };
const listeners = {};
const answers = ['25,25', '08.12.2026', '08.12.2026'];
let id = 0;
const context = {
  window: { WoodartOrderPayments: core }, data,
  document: { addEventListener(type, handler) { (listeners[type] ||= []).push(handler); }, querySelector() { return { classList: { remove() {} } }; } },
  prompt: () => answers.shift(), confirm: () => true,
  parseTurkishAmount: value => Number(value.replace(',', '.')),
  money: value => String(value), showToast() {}, save() {}, render() {},
  todayDisplay: () => '08.12.2026', crypto: { randomUUID: () => 'payment-' + ++id },
  Date, Math, Number, String, Array, Set, Error, activeType: 'bulkPayment', editIndex: 0
};
vm.runInNewContext(fs.readFileSync(require.resolve('../order-payment-ui.js'), 'utf8'), context);
function click(kind) {
  const button = { dataset: kind === 'partial' ? { orderPartial: '0' } : { orderPayment: '0' }, hasAttribute: name => name === 'data-order-partial' && kind === 'partial' };
  const event = { target: { closest: () => button }, preventDefault() {}, stopImmediatePropagation() {} };
  listeners.click[0](event);
}
click('partial');
assert.equal(customer.balance, 74.75);
assert.equal(core.remainingCents(order), 7475);
assert.equal(data.cash.length, 1);
click('full');
assert.equal(customer.balance, 0);
assert.equal(order.paymentReceived, true);
assert.equal(data.cash.length, 2);
core.reverseOrder(order, customer, data.cash);
assert.equal(customer.balance, 0);
assert.equal(data.cash.length, 0);
const bulkOrder = { code: 'WO-BULK', customer: 'Test', amount: 100, delivered: true, status: 'Teslim edildi' };
data.order = [bulkOrder]; customer.balance = 100;
core.record(bulkOrder, customer, data.cash, 20, '08.12.2026', 'existing');
const form = { id: 'entry-form', querySelectorAll: () => [{ value: '0' }], querySelector: () => ({ value: '2026-12-08' }) };
listeners.submit[0]({ target: form, preventDefault() {}, stopImmediatePropagation() {} });
assert.equal(customer.balance, 0);
assert.equal(bulkOrder.paymentReceived, true);
assert.equal(data.cash[0].amount, 80);
core.changePayment(bulkOrder, customer, data.cash, 'existing', 15, '09.12.2026');
assert.equal(customer.balance, 5);
assert.equal(bulkOrder.paymentReceived, false);
assert.equal(core.remainingCents(bulkOrder), 500);
assert.throws(() => core.changePayment(bulkOrder, customer, data.cash, 'existing', 21, '09.12.2026'));
core.deletePayment(bulkOrder, customer, data.cash, 'existing');
assert.equal(customer.balance, 20);
assert.equal(data.cash.length, 1);
assert.equal(core.remainingCents(bulkOrder), 2000);
console.log('Kısmi tahsilat, tamamlama ve sipariş iptali testleri geçti.');
