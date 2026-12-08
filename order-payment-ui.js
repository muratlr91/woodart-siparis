/* Mevcut sipariş ve kasa kayıtlarına bağlı kısmi tahsilat işlemleri. */
(() => {
  const core = window.WoodartOrderPayments;
  const findOrder = button => data.order[Number(button.dataset.orderPartial ?? button.dataset.orderPayment)];
  const delivered = order => order.delivered || order.deliveredDate || order.status === 'Teslim edildi';
  const show = message => typeof showToast === 'function' ? showToast(message) : alert(message);
  const receive = (order, amount, date) => {
    const customer = data.customer.find(item => item.name === order.customer);
    if (!customer) throw new Error('Siparişin cari hesabı bulunamadı.');
    const result = core.validate(order, amount);
    if (!delivered(order) && result.remainingCents === 0) throw new Error('Son ödemeden önce siparişi teslim edildi olarak işaretleyin.');
    core.record(order, customer, data.cash, amount, date, crypto.randomUUID());
    save(); render();
    return result;
  };
  const datePrompt = (existingDate) => {
    const today = existingDate || new Date().toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul' });
    const value = prompt('Tahsilat tarihi (GG.AA.YYYY):', today);
    if (value === null) return null;
    if (!/^\d{2}\.\d{2}\.\d{4}$/.test(value)) throw new Error('Tarihi GG.AA.YYYY biçiminde girin.');
    const [d,m,y]=value.split('.').map(Number), dt=new Date(y,m-1,d);
    if(dt.getFullYear()!==y||dt.getMonth()!==m-1||dt.getDate()!==d)throw new Error('Geçerli bir tarih girin.');
    return value;
  };
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-order-partial], [data-order-payment]');
    if (!button) return;
    const order = findOrder(button);
    if (!order) return;
    // Eski tam ödeme akışına yalnızca siparişte yeni kısmi tahsilat varsa müdahale edilir.
    const partial = button.hasAttribute('data-order-partial');
    if (!partial && !Array.isArray(order.payments)) return;
    event.preventDefault(); event.stopImmediatePropagation();
    try {
      const remaining = core.remainingCents(order) / 100;
      if (!remaining) throw new Error('Bu siparişin ödemesi tamamlanmış.');
      let amount = remaining;
      if (partial) {
        const value = prompt('Alınan tutar (₺). Kalan: ' + money(remaining), '');
        if (value === null) return;
        amount = parseTurkishAmount(value);
      }
      const date = datePrompt(); if (!date) return;
      const result = receive(order, amount, date);
      show(result.remainingCents ? 'Kısmi tahsilat kaydedildi. Kalan: ' + money(result.remainingCents / 100) : 'Sipariş ödemesi tamamlandı.');
    } catch (error) { show(error.message || 'Tahsilat kaydedilemedi.'); }
  }, true);
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-delete="order"]');
    const order = button && data.order[Number(button.dataset.index)];
    if (!order || !Array.isArray(order.payments)) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (!confirm(order.code + ' siparişi ve ona ait tahsilatlar silinsin mi?')) return;
    try {
      const customer = data.customer.find(item => item.name === order.customer);
      core.reverseOrder(order, customer, data.cash);
      (order.items || []).forEach(item => {
        const stock = data.stock.find(product => product.code === item.stockCode);
        if (stock) { stock.count += Number(item.qty) || 0; stock.movements.unshift({ date: todayDisplay(), type: 'Giriş', qty: Number(item.qty) || 0, note: 'Sipariş iptali · ' + order.code }); }
      });
      data.order.splice(data.order.indexOf(order), 1); save(); render(); show('Sipariş ve ona bağlı tahsilatlar geri alındı.');
    } catch (error) { show(error.message); }
  }, true);
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-edit="order"], [data-edit-summary-order], [data-edit-customer-movement], [data-delete-customer-movement], [data-edit="cash"], [data-delete="cash"], [data-edit-order-movement]');
    if (!button) return;
    const order = button.dataset.edit === 'order' ? data.order[Number(button.dataset.index)] : button.hasAttribute('data-edit-summary-order') ? data.order[Number(button.dataset.editSummaryOrder)] : button.hasAttribute('data-edit-order-movement') ? data.order[Number(button.dataset.editOrderMovement)] : null;
    const cashIndex = button.dataset.editCustomerMovement ?? button.dataset.deleteCustomerMovement ?? ((button.dataset.edit === 'cash' || button.dataset.delete === 'cash') ? button.dataset.index : undefined);
    const cash = cashIndex === undefined ? null : data.cash[Number(cashIndex)];
    if (!Array.isArray(order?.payments) && !cash?.orderCode) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (!cash?.orderCode) { show('Kısmi tahsilatı olan siparişi düzenlemek için önce tahsilatları kaldırın.'); return; }
    try {
      const linkedOrder = data.order.find(item => item.code === cash.orderCode);
      const customer = data.customer.find(item => item.name === linkedOrder?.customer);
      if (!linkedOrder || !customer) throw new Error('Bağlı sipariş veya cari bulunamadı.');
      const remove = button.hasAttribute('data-delete-customer-movement') || button.dataset.delete === 'cash';
      if (remove) {
        if (!confirm('Bu tahsilat silinsin mi? Kalan sipariş tutarı ve cari bakiyesi güncellenecek.')) return;
        core.deletePayment(linkedOrder, customer, data.cash, cash.id);
      } else {
        const value = prompt('Tahsilat tutarı (₺):', String(cash.amount).replace('.', ','));
        if (value === null) return;
        const date = datePrompt(cash.date); if (!date) return;
        core.changePayment(linkedOrder, customer, data.cash, cash.id, parseTurkishAmount(value), date);
      }
      save(); render();
      if (button.hasAttribute('data-edit-customer-movement') || button.hasAttribute('data-delete-customer-movement')) openCustomerMovements(data.customer.indexOf(customer));
      show(remove ? 'Tahsilat silindi; cari ve sipariş güncellendi.' : 'Tahsilat güncellendi; cari ve sipariş güncellendi.');
    } catch (error) { show(error.message || 'Tahsilat güncellenemedi.'); }
  }, true);
  document.addEventListener('submit', event => {
    if (event.target.id !== 'entry-form' || activeType !== 'bulkPayment') return;
    const form = event.target, selected = Array.from(form.querySelectorAll('[name="orders"]:checked')).map(input => data.order[Number(input.value)]).filter(Boolean);
    if (!selected.some(order => Array.isArray(order.payments))) return;
    event.preventDefault(); event.stopImmediatePropagation();
    try {
      const customer = data.customer[editIndex], iso = form.querySelector('[name="date"]')?.value;
      if (!customer || !iso || !selected.length) throw new Error('Cari, tarih ve sipariş seçimi gerekli.');
      const date = iso.split('-').reverse().join('.');
      const work = selected.map(order => {
        if (order.customer !== customer.name) throw new Error('Sipariş cariyle eşleşmiyor.');
        const remaining = core.remainingCents(order);
        if (!remaining) throw new Error('Seçilen siparişlerden birinin ödemesi tamamlanmış.');
        core.validate(order, remaining / 100);
        return { order, remaining };
      });
      work.forEach(({ order, remaining }) => {
        if (!delivered(order)) { customer.balance = ((Number(customer.balance) || 0) * 100 + core.cents(order.amount)) / 100; order.delivered = true; order.deliveredDate = date; }
        core.record(order, customer, data.cash, remaining / 100, date, crypto.randomUUID());
      });
      save(); render(); document.querySelector('#modal').classList.remove('show'); document.querySelector('#modal .modal')?.classList.remove('wide'); show('Seçilen siparişlerin kalan ödemeleri alındı.');
    } catch (error) { show(error.message || 'Toplu tahsilat tamamlanamadı.'); }
  }, true);
  const decorate = () => {
    document.querySelectorAll('#order-body [data-order-summary], #unpaid-orders [data-order-summary]').forEach(summary => {
      const index = Number(summary.dataset.orderSummary), order = data.order[index], actions = summary.parentElement;
      if (!order || !actions || order.paymentReceived || order.status === 'Ödeme alındı' || actions.querySelector('[data-order-partial]')) return;
      const button = document.createElement('button'); button.type = 'button'; button.className = summary.className;
      button.dataset.orderPartial = index; button.textContent = 'Kısmi ödeme alındı'; actions.append(button);
      if (Array.isArray(order.payments)) { const label = document.createElement('small'); label.textContent = 'Kalan: ' + money(core.remainingCents(order) / 100); label.style.marginInline = '6px'; actions.append(label); }
    });
  };
  document.addEventListener('DOMContentLoaded', () => { new MutationObserver(decorate).observe(document.body, { childList: true, subtree: true }); decorate(); });
})();
