const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const listeners = {};
const data = { stock: [] };
let saved = 0;
const form = {
  id: 'entry-form',
  querySelector(selector) {
    if (selector === 'input[name="images"]') return { files: [] };
    return null;
  }
};
const context = {
  document: {
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    querySelector() { return { classList: { remove() {} } }; }
  },
  FormData: class { constructor() { return [['name', 'Deneme'], ['count', '2'], ['price', '10']]; } },
  data, activeType: 'stock', editIndex: -1,
  showToast() {}, ensureStockCodes() {}, save() { saved++; }, render() {}, todayDisplay() { return '08.12.2026'; },
  URL, Image: function() {}, crypto: { randomUUID() { return 'test'; } },
  Array, Object, Number, String, Math, Error
};
vm.runInNewContext(fs.readFileSync(require.resolve('../stock-image-ui.js'), 'utf8'), context);
(async () => {
  await listeners.submit[0]({ target: form, preventDefault() {}, stopImmediatePropagation() {} });
  assert.equal(data.stock.length, 1);
  assert.equal(data.stock[0].name, 'Deneme');
  assert.equal(data.stock[0].image, 'stok-urunleri.png.png');
  assert.equal(saved, 1);
  data.stock.length = 0; saved = 0; context.editIndex = -1;
  const file = { name: 'urun.jpg', type: 'image/jpeg' };
  form.querySelector = selector => {
    if (selector === 'input[name="images"]') return { files: [file] };
    if (selector === '[data-github-upload-token]') return { value: 'github_pat_test123' };
    return null;
  };
  context.URL = { createObjectURL: () => 'blob:test', revokeObjectURL() {} };
  context.Image = class { constructor() { this.width = 100; this.height = 100; } set src(value) { this.onload(); } };
  context.document.createElement = () => ({ getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/webp;base64,YQ==' });
  context.fetch = async (url, options) => { assert.match(url, /^https:\/\/api\.github\.com\//); assert.equal(options.headers.Authorization, 'Bearer github_pat_test123'); return { ok: true }; };
  context.Date = Date;
  form.querySelector = selector => selector === 'input[name="images"]' ? { files: [file] } : selector === '[data-github-upload-token]' ? { value: 'hesap-parolasi' } : null;
  let sent = false;
  const mockFetch = context.fetch;
  context.fetch = async (...args) => { sent = true; return mockFetch(...args); };
  await listeners.submit[0]({ target: form, preventDefault() {}, stopImmediatePropagation() {} });
  assert.equal(sent, false);
  assert.equal(data.stock.length, 0);
  form.querySelector = selector => selector === 'input[name="images"]' ? { files: [file] } : selector === '[data-github-upload-token]' ? { value: 'github_pat_test123' } : null;
  await listeners.submit[0]({ target: form, preventDefault() {}, stopImmediatePropagation() {} });
  assert.match(data.stock[0].image, /^https:\/\/raw\.githubusercontent\.com\/muratlr91\/woodart-siparis\/main\/images\/urunler\//);
  assert.equal(JSON.stringify(data).includes('github_pat_test123'), false);
  const before = JSON.stringify(data);
  context.editIndex = 0;
  context.fetch = async () => ({ ok: false, status: 403 });
  await listeners.submit[0]({ target: form, preventDefault() {}, stopImmediatePropagation() {} });
  assert.equal(JSON.stringify(data), before);
  console.log('Görselsiz kayıt, GitHub yükleme ve hata durumunda veri koruma testleri geçti.');
})().catch(error => { console.error(error); process.exitCode = 1; });
