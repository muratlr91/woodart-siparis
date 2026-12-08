/* GitHub'a görsel yüklemek için anahtar yalnızca işlem sırasında kullanılır. */
(() => {
  let sessionToken = '';
  const convert = file => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      try {
        const ratio = Math.min(1, 1600 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const result = canvas.toDataURL('image/webp', 0.86);
        if (!result.startsWith('data:image/webp;base64,')) throw new Error('Tarayıcı WebP dönüşümünü desteklemiyor.');
        resolve(result.split(',')[1]);
      } catch (error) { reject(error); } finally { URL.revokeObjectURL(url); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Görsel okunamadı.')); };
    img.src = url;
  });
  const normalize = value => String(value || '').trim().replace(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i, 'https://raw.githubusercontent.com/$1/$2/$3/$4');
  const upload = async (file, token) => {
    const content = await convert(file);
    const name = 'urun-' + Date.now() + '-' + crypto.randomUUID() + '.webp';
    const path = 'images/urunler/' + name;
    const response = await fetch('https://api.github.com/repos/muratlr91/woodart-siparis/contents/' + path, {
      method: 'PUT', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: JSON.stringify({ message: 'Ürün görseli ekle', content })
    });
    if (!response.ok) throw new Error('GitHub görseli yüklenemedi (' + response.status + '). Anahtarı ve depo yetkisini kontrol edin.');
    return 'https://raw.githubusercontent.com/muratlr91/woodart-siparis/main/' + path;
  };
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (form.id !== 'entry-form' || activeType !== 'stock') return;
    event.preventDefault(); event.stopImmediatePropagation();
    const submit = form.querySelector('button[type="submit"]');
    if (submit?.disabled) return;
    const file = form.querySelector('input[name="images"]'), files = Array.from(file?.files || []);
    const token = form.querySelector('[data-github-upload-token]')?.value.trim() || sessionToken;
    const link = normalize(form.querySelector('[name="githubImageUrl"]')?.value || form.querySelector('[name="imageUrl"]')?.value);
    if (files.length > 5) return showToast('En fazla 5 görsel seçebilirsiniz.');
    if (files.length && !token) return showToast('Görsel yüklemek için GitHub erişim anahtarı girin.');
    if (files.length && !/^(?:github_pat_|ghp_)[A-Za-z0-9_]+$/.test(token)) return showToast('Geçerli bir GitHub erişim anahtarı girin; hesap parolanızı kullanmayın.');
    if (link && !/^https?:\/\//i.test(link)) return showToast('Geçerli bir görsel bağlantısı girin.');
    const originalIndex = editIndex, current = originalIndex >= 0 ? data.stock[originalIndex] : {};
    const entry = Object.fromEntries(new FormData(form));
    delete entry.images; delete entry.githubImageUrl; delete entry.imageUrl;
    if (submit) { submit.disabled = true; submit.textContent = files.length ? 'Görseller yükleniyor...' : 'Kaydediliyor...'; }
    try {
      const uploaded = [];
      for (const image of files) uploaded.push(await upload(image, token));
      if (files.length) sessionToken = token;
      if (activeType !== 'stock' || editIndex !== originalIndex || (originalIndex >= 0 && data.stock[originalIndex] !== current)) throw new Error('Stok kartı değişti; işlem yeniden başlatılmalı.');
      let images = uploaded.length ? uploaded : (current.images?.length ? current.images.slice() : [current.image].filter(Boolean));
      const linkChanged = Boolean(link && link !== current.image);
      if (!uploaded.length && linkChanged) images = [link, ...images.filter(image => image !== current.image && image !== link)].slice(0, 5);
      entry.code = current.code || '';
      entry.count = Number(entry.count) || 0; entry.price = Number(entry.price) || 0;
      entry.criticalLevel = Math.max(0, Number(entry.criticalLevel) || 10);
      entry.image = images[0] || 'stok-urunleri.png.png'; entry.images = images.length ? images : [entry.image];
      entry.thumbnails = uploaded.length || linkChanged ? [] : (current.thumbnails || []);
      entry.imagePosition = current.imagePosition || 'center';
      entry.movements = current.movements || [{ date: todayDisplay(), type: 'Giriş', qty: entry.count, note: 'Açılış miktarı' }];
      ['campaign','discount','opportunity','newProduct'].forEach(name => {
        const field = form.querySelector('[name="' + name + '"]');
        entry[name] = field && (field.type === 'checkbox' ? field.checked : field.value === 'Evet') ? 'Evet' : 'Hayır';
      });
      if (editIndex >= 0) data.stock[editIndex] = { ...current, ...entry }; else data.stock.unshift(entry);
      ensureStockCodes(); save(); render(); document.querySelector('#modal').classList.remove('show');
      showToast(editIndex >= 0 ? 'Stok kartı güncellendi.' : 'Stok kartı eklendi.'); editIndex = -1;
    } catch (error) { showToast(error.message || 'Görsel yüklenemedi; stok kartı kaydedilmedi.'); }
    finally { const tokenField = form.querySelector('[data-github-upload-token]'); if (tokenField) tokenField.value = ''; if (submit) { submit.disabled = false; submit.textContent = 'Kaydet'; } }
  }, true);
  document.addEventListener('DOMContentLoaded', () => {
    const fields = document.querySelector('#form-fields'); if (!fields) return;
    const addToken = () => {
      if (activeType !== 'stock') return;
      const file = fields.querySelector('input[name="images"]');
      if (!file || fields.querySelector('[data-github-upload-token]')) return;
      const area = document.createElement('div'); area.className = 'field'; area.style.display = file.files?.length ? 'grid' : 'none';
      const label = document.createElement('label'); label.textContent = 'GitHub erişim anahtarı (görsel yüklemek için)';
      const input = document.createElement('input'); input.type = 'text'; input.autocomplete = 'off'; input.spellcheck = false; input.style.webkitTextSecurity = 'disc'; input.setAttribute('data-form-type', 'other'); input.setAttribute('data-lpignore', 'true'); input.dataset.githubUploadToken = ''; input.placeholder = sessionToken ? 'Bu sekmede anahtar hazır' : '';
      const note = document.createElement('small'); note.textContent = 'GitHub erişim anahtarı gerekir; hesap parolanızı girmeyin. Anahtar diske kaydedilmez.';
      area.append(label, input, note); file.closest('.field')?.after(area);
      file.addEventListener('change', () => { area.style.display = file.files?.length ? 'grid' : 'none'; });
    };
    new MutationObserver(addToken).observe(fields, { childList: true, subtree: true }); addToken();
  });
})();
