/* Kuruş üzerinden sipariş tahsilatı hesapları. Tarayıcı ve testlerde kullanılır. */
(function(root) {
  'use strict';
  const cents = value => {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) throw new Error('Geçersiz tutar.');
    return Math.round(n * 100);
  };
  const paidCents = order => {
    if (Array.isArray(order.payments)) return order.payments.reduce((sum, p) => sum + cents(p.amount), 0);
    return order.paymentReceived || order.status === 'Ödeme alındı' ? cents(order.amount) : 0;
  };
  const remainingCents = order => Math.max(0, cents(order.amount) - paidCents(order));
  const validate = (order, amount) => {
    if (!order) throw new Error('Sipariş bulunamadı.');
    const amountCents = cents(amount), remaining = remainingCents(order);
    if (amountCents <= 0) throw new Error('Tahsilat sıfırdan büyük olmalı.');
    if (amountCents > remaining) throw new Error('Tahsilat kalan tutardan fazla olamaz.');
    return { amountCents, remainingCents: remaining - amountCents };
  };
  const record = (order, customer, cash, amount, date, id) => {
    if (!customer || !Array.isArray(cash) || !date || !id) throw new Error('Tahsilat bilgileri eksik.');
    const result = validate(order, amount);
    if (!Array.isArray(order.payments)) order.payments = [];
    const payment = { id, date, amount: result.amountCents / 100 };
    order.payments.push(payment);
    customer.balance = (Math.round((Number(customer.balance) || 0) * 100) - result.amountCents) / 100;
    customer.kind = customer.balance >= 0 ? 'Alacaklı' : 'Borçlu';
    cash.unshift({ id, orderCode: order.code, date, description: customer.name + ' · ' + order.code + ' tahsilatı', type: 'Tahsilat', amount: payment.amount });
    if (result.remainingCents === 0) {
      order.paymentReceived = true;
      order.paymentDate = date;
      order.status = 'Ödeme alındı';
    }
    return result;
  };
  const reverseOrder = (order, customer, cash) => {
    if (!Array.isArray(order.payments)) throw new Error('Eski siparişin tahsilatı otomatik geri alınamaz.');
    const ids = new Set(order.payments.map(p => p.id));
    const matched = cash.filter(c => ids.has(c.id) && c.orderCode === order.code && c.type === 'Tahsilat');
    if (matched.length !== ids.size || matched.reduce((sum, p) => sum + cents(p.amount), 0) !== paidCents(order)) throw new Error('Tahsilat kayıtları eşleşmedi; silme işlemi durduruldu.');
    if (customer) {
      const delivery = order.delivered || order.deliveredDate || order.status === 'Teslim edildi' ? cents(order.amount) : 0;
      customer.balance = (Math.round((Number(customer.balance) || 0) * 100) - delivery + paidCents(order)) / 100;
      customer.kind = customer.balance >= 0 ? 'Alacaklı' : 'Borçlu';
    }
    for (let i = cash.length - 1; i >= 0; i--) if (ids.has(cash[i].id) && cash[i].orderCode === order.code) cash.splice(i, 1);
  };
  const changePayment = (order, customer, cash, id, amount, date) => {
    if (!order || !customer || !Array.isArray(order.payments) || !Array.isArray(cash)) throw new Error('Tahsilat kaydı bulunamadı.');
    const payment = order.payments.find(item => item.id === id);
    const matches = cash.filter(item => item.id === id && item.orderCode === order.code && item.type === 'Tahsilat');
    if (!payment || matches.length !== 1 || cents(matches[0].amount) !== cents(payment.amount)) throw new Error('Tahsilat kayıtları eşleşmiyor.');
    const before = cents(payment.amount), after = cents(amount);
    if (!after) throw new Error('Tahsilat sıfırdan büyük olmalı.');
    const newPaid = paidCents(order) - before + after;
    if (newPaid > cents(order.amount)) throw new Error('Toplam tahsilat sipariş tutarını aşamaz.');
    if (newPaid === cents(order.amount) && !(order.delivered || order.deliveredDate || order.status === 'Teslim edildi' || order.status === 'Ödeme alındı')) throw new Error('Son ödemeden önce siparişi teslim edildi olarak işaretleyin.');
    if (!date) throw new Error('Tahsilat tarihi gerekli.');
    payment.amount = after / 100; payment.date = date;
    matches[0].amount = payment.amount; matches[0].date = date;
    customer.balance = (Math.round((Number(customer.balance) || 0) * 100) + before - after) / 100;
    customer.kind = customer.balance >= 0 ? 'Alacaklı' : 'Borçlu';
    order.paymentReceived = newPaid === cents(order.amount);
    order.status = order.paymentReceived ? 'Ödeme alındı' : (order.delivered || order.deliveredDate ? 'Teslim edildi' : (order.status === 'Ödeme alındı' ? 'Onay bekliyor' : order.status));
    if (order.paymentReceived) order.paymentDate = date; else delete order.paymentDate;
  };
  const deletePayment = (order, customer, cash, id) => {
    if (!order || !customer || !Array.isArray(order.payments) || !Array.isArray(cash)) throw new Error('Tahsilat kaydı bulunamadı.');
    const index = order.payments.findIndex(item => item.id === id), matches = cash.filter(item => item.id === id && item.orderCode === order.code && item.type === 'Tahsilat');
    if (index < 0 || matches.length !== 1 || cents(matches[0].amount) !== cents(order.payments[index].amount)) throw new Error('Tahsilat kayıtları eşleşmiyor.');
    const old = cents(order.payments[index].amount);
    order.payments.splice(index, 1); cash.splice(cash.indexOf(matches[0]), 1);
    customer.balance = (Math.round((Number(customer.balance) || 0) * 100) + old) / 100;
    customer.kind = customer.balance >= 0 ? 'Alacaklı' : 'Borçlu';
    order.paymentReceived = false; delete order.paymentDate;
    if (order.status === 'Ödeme alındı') order.status = order.delivered || order.deliveredDate ? 'Teslim edildi' : 'Onay bekliyor';
  };
  const api = { cents, paidCents, remainingCents, validate, record, reverseOrder, changePayment, deletePayment };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WoodartOrderPayments = api;
})(globalThis);
