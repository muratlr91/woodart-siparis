/* Her stok kartında o ürüne ait Excel maliyet kaydı düzenlenir. */
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    const key = 'woodart-kitap121-exact-v2';
    const defaults = { stone: .04, mdf: .55, candle: .35, retail: 2.5, online: 5 };
    const number = value => Number(String(value ?? '').replace(',', '.')) || 0;
    const format = value => Number(value || 0).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
    const money = value => '₺ ' + Number(value || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const read = () => {
      try {
        const value = JSON.parse(localStorage.getItem(key) || '{}');
        return { ...value, rates: { ...defaults, ...(value.rates || {}) }, rows: value.rows || {} };
      } catch (_) { return { rates: { ...defaults }, rows: {} }; }
    };
    const style = document.createElement('style');
    style.textContent = `
      #form-fields.stock-cost-active > :not([data-stock-cost-panel]) { display:none!important }
      #form-fields:not(.stock-cost-active) > [data-stock-cost-panel] { display:none!important }
      .stock-cost-panel { background:#f3f8f4;border:1px solid #d5e4d9;border-radius:12px;padding:16px;margin:10px 0; }
      .stock-cost-heading { display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px }
      .stock-cost-heading h3 { margin:0 0 4px;font-size:17px;color:#173b2a }
      .stock-cost-heading p,.stock-cost-hint { margin:0;font-size:12px;color:#61736a;line-height:1.45 }
      .stock-cost-grid,.stock-cost-results { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px }
      .stock-cost-grid label { display:grid;gap:5px;font-size:12px;font-weight:700;color:#53675b;min-width:0 }
      .stock-cost-grid input,.stock-cost-grid select { width:100%;min-width:0;box-sizing:border-box;font-size:16px }
      .stock-cost-grid [hidden] { display:none!important }
      .stock-cost-results { grid-template-columns:repeat(3,minmax(0,1fr));margin-top:14px }
      .stock-cost-result { background:white;border:1px solid #dce7de;border-radius:9px;padding:11px;min-width:0 }
      .stock-cost-result small { display:block;color:#61736a;font-size:12px;margin-bottom:6px }
      .stock-cost-result strong { color:#173b2a;font-size:17px;overflow-wrap:anywhere }
      #stock-cost-tabs .active { background:#173b2a;color:#fff }
      @media(max-width:600px){.stock-cost-results{grid-template-columns:1fr}.stock-cost-panel{padding:12px}}
    `;
    document.head.append(style);
    const previous = openModal;
    openModal = function(type, index = -1) {
      document.querySelector('#stock-cost-tabs')?.remove();
      document.querySelector('#form-fields')?.classList.remove('stock-cost-active');
      previous(type, index);
      if (type !== 'stock' || index < 0 || !data.stock[index]?.code) return;
      const stock = data.stock[index], stockCode = stock.code;
      const fields = document.querySelector('#form-fields');
      const form = document.querySelector('#entry-form');
      const submit = form?.querySelector('button[type="submit"]');
      if (!fields || !form) return;

      const tabs = document.createElement('div');
      tabs.id = 'stock-cost-tabs'; tabs.className = 'tools'; tabs.style.marginBottom = '12px';
      const details = document.createElement('button'), cost = document.createElement('button');
      details.type = cost.type = 'button'; details.className = 'action active'; cost.className = 'action';
      details.textContent = 'Stok bilgileri'; cost.textContent = 'Maliyet hesabı';
      tabs.append(details, cost); fields.before(tabs);

      const panel = document.createElement('section');
      panel.dataset.stockCostPanel = ''; panel.className = 'stock-cost-panel';
      panel.innerHTML = `<div class="stock-cost-heading"><div><h3>Ürün maliyet hesabı</h3><p data-product></p></div><p>Excel maliyet tablosuyla ortak</p></div>
        <div class="stock-cost-grid">
          <label>Maliyet grubu<select data-field="group"><option value="stone">Taş tozu</option><option value="mdf">MDF</option><option value="candle">Mum</option></select></label>
          <label data-material-unit>Birim malzeme fiyatı (₺)<input data-unit type="text" inputmode="decimal" autocomplete="off"><small class="stock-cost-hint">Aynı malzeme grubundaki tüm ürünlere uygulanır.</small></label>
          <label data-cast>Su çarpanı<input data-field="multiplier" type="text" inputmode="decimal"></label>
          <label data-cast>Karıştırma oranı<input data-field="mixRatio" type="text" inputmode="decimal"></label>
          <label data-cast>Kalıbın aldığı su (gr)<input data-field="mouldWater" type="text" inputmode="decimal"></label>
          <label data-mdf hidden>Ürün miktarı<input data-field="mdfAmount" type="text" inputmode="decimal"></label>
        </div>
        <p class="stock-cost-hint" data-quantity style="margin-top:12px"></p>
        <div class="stock-cost-results">
          <div class="stock-cost-result"><small>Maliyet</small><strong data-output="cost"></strong></div>
          <div class="stock-cost-result"><small>Minimum satış</small><strong data-output="minimum"></strong></div>
          <div class="stock-cost-result"><small>İnternet satış</small><strong data-output="internet"></strong></div>
        </div><p class="stock-cost-hint" data-note style="margin-top:10px"></p>`;
      panel.querySelector('[data-product]').textContent = stockCode + ' · ' + (stock.name || '');
      fields.append(panel);
      const source = stock.costFormula || stock.costParams || {};
      let workbook = read();
      const saved = workbook.rows[stockCode] || {};
      const legacyGroup = source.group === 'tas' ? 'stone' : source.group === 'mum' ? 'candle' : source.group;
      let row = { ...saved, code: stockCode, name: stock.name || saved.name || '', image: stock.image || saved.image || '',
        group: saved.group ?? legacyGroup ?? 'stone', multiplier: saved.multiplier ?? source.multiplier ?? source.factor ?? 1.46,
        mixRatio: saved.mixRatio ?? source.mixRatio ?? source.ratio ?? .35, mouldWater: saved.mouldWater ?? source.mouldWater ?? source.water ?? 240,
        mdfAmount: saved.mdfAmount ?? source.mdfAmount ?? source.quantity ?? 0 };
      const group = panel.querySelector('[data-field="group"]');
      const populate = () => panel.querySelectorAll('[data-field]').forEach(input => { input.value = input.tagName === 'SELECT' ? row[input.dataset.field] : String(row[input.dataset.field] ?? '').replace('.', ','); });
      const update = (preserveUnitInput = false) => {
        const mdf = row.group === 'mdf';
        panel.querySelectorAll('[data-cast]').forEach(node => node.hidden = mdf);
        panel.querySelector('[data-mdf]').hidden = !mdf;
        const rates = read().rates;
        const amount = mdf ? number(row.mdfAmount) : number(row.multiplier) * number(row.mouldWater);
        const water = mdf ? 0 : amount * number(row.mixRatio);
        const unit = number(rates[mdf ? 'mdf' : row.group === 'candle' ? 'candle' : 'stone']);
        const total = amount * unit;
        if (!preserveUnitInput) panel.querySelector('[data-unit]').value = String(unit).replace('.', ',');
        panel.querySelector('[data-quantity]').textContent = 'Ürün miktarı: ' + format(amount) + (mdf ? '' : ' gr') + (mdf ? '' : '  ·  Su miktarı: ' + format(water) + ' gr');
        panel.querySelector('[data-output="cost"]').textContent = money(total);
        panel.querySelector('[data-output="minimum"]').textContent = money(total * number(rates.retail));
        panel.querySelector('[data-output="internet"]').textContent = money(total * number(rates.online));
        panel.querySelector('[data-note]').textContent = 'Satış çarpanları: minimum ' + format(rates.retail) + ' · internet ' + format(rates.online) + '. Birim fiyat değişiklikleri Excel maliyet tablosuna da kaydedilir.';
      };
      let cloudTimer;
      panel.addEventListener('input', event => {
        const input = event.target.closest('[data-field], [data-unit]'); if (!input) return;
        const isUnit = input.hasAttribute('data-unit');
        const field = isUnit ? 'unit' : input.dataset.field;
        if (field !== 'group') {
          const text = input.value.trim().replace(',', '.');
          if (!text || !/^(?:\d+\.?\d*|\.\d+)$/.test(text) || !Number.isFinite(Number(text))) { input.setAttribute('aria-invalid', 'true'); return; }
          input.removeAttribute('aria-invalid');
          if (!isUnit) row[field] = Number(text);
        } else row.group = input.value;
        workbook = read();
        if (isUnit) workbook.rates[row.group === 'mdf' ? 'mdf' : row.group === 'candle' ? 'candle' : 'stone'] = Number(input.value.trim().replace(',', '.'));
        else workbook.rows[stockCode] = { ...(workbook.rows[stockCode] || {}), ...row };
        localStorage.setItem(key, JSON.stringify(workbook)); update(isUnit);
        if (location.origin !== 'null') document.querySelector('[data-cost-pane="excel"] iframe')?.contentWindow?.postMessage({ type: 'woodart-cost-changed' }, location.origin);
        clearTimeout(cloudTimer); cloudTimer = setTimeout(() => window.woodartSaveAllCostData?.(), 900);
      });
      populate(); update();
      details.onclick = () => { fields.classList.remove('stock-cost-active'); details.classList.add('active'); cost.classList.remove('active'); if (submit) submit.style.display = ''; };
      cost.onclick = () => { fields.classList.add('stock-cost-active'); details.classList.remove('active'); cost.classList.add('active'); if (submit) submit.style.display = 'none'; update(); };
    };
    const fields = document.querySelector('#form-fields');
    if (fields) new MutationObserver(() => {
      if (!fields.querySelector('[data-stock-cost-panel]')) { document.querySelector('#stock-cost-tabs')?.remove(); fields.classList.remove('stock-cost-active'); }
    }).observe(fields, { childList: true });
  }, 0);
});
