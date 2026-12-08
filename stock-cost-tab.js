/* Stok düzenleme ekranında aynı Excel maliyet kaydını ürün bazında gösterir. */
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    const previous = openModal;
    openModal = function(type, index = -1) {
      document.querySelector('#stock-cost-tabs')?.remove();
      previous(type, index);
      if (type !== 'stock' || index < 0 || !data.stock[index]?.code) return;
      const stockCode = data.stock[index].code;
      const fields = document.querySelector('#form-fields');
      const form = document.querySelector('#entry-form');
      const submit = form?.querySelector('button[type="submit"]');
      if (!fields || !form) return;
      const tabs = document.createElement('div');
      tabs.id = 'stock-cost-tabs';
      tabs.className = 'tools';
      tabs.style.marginBottom = '12px';
      const details = document.createElement('button');
      const cost = document.createElement('button');
      details.type = cost.type = 'button';
      details.className = cost.className = 'action';
      details.textContent = 'Stok bilgileri';
      cost.textContent = 'Maliyet hesabı';
      tabs.append(details, cost);
      fields.before(tabs);
      const existing = Array.from(fields.children).map(node => ({ node, display: node.style.display }));
      const frame = document.createElement('iframe');
      frame.dataset.stockCostFrame = '';
      frame.title = 'Bu ürünün maliyet hesabı';
      frame.style.cssText = 'display:none;width:100%;height:60vh;min-height:360px;border:0';
      fields.append(frame);
      details.onclick = () => {
        existing.forEach(({ node, display }) => { node.style.display = display; });
        frame.style.display = 'none';
        if (submit) submit.style.display = '';
      };
      cost.onclick = () => {
        existing.forEach(({ node }) => { node.style.display = 'none'; });
        frame.style.display = 'block';
        if (submit) submit.style.display = 'none';
        if (!frame.getAttribute('src')) frame.src = 'maliyet.html?stock=' + encodeURIComponent(stockCode);
      };
    };
    const fields = document.querySelector('#form-fields');
    if (fields) new MutationObserver(() => {
      if (!fields.querySelector('[data-stock-cost-frame]')) document.querySelector('#stock-cost-tabs')?.remove();
    }).observe(fields, { childList: true });
  }, 0);
});
