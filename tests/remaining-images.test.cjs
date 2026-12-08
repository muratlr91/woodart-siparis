'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const map = require('../verified-image-map.js');
const entries = [
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/b3b20a5c-6886-4bd8-895c-2c0d8a5530d3.jpg",
    "hash": "cb8cae583ad00603316aafa2789d4dbe"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/871aae5c-a668-4ede-ba0a-64608be038c5.jpg",
    "hash": "1a2d0f821faff7e16a867cf0bcc65b64"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/53044638-5a23-456c-8116-d93021224cf2.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/847700be-0485-4d92-8806-faae0ae1cf40.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/0767f7e8-94aa-4bf1-bc74-6564648b911c.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/98d1d956-a086-4757-ad1a-62efd5ec49b5.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/6dad2568-4b6c-43ee-8aaf-805016281d42.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/8325bf42-08bd-44e6-aed5-41da349e5653.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/3e64b694-0a09-4d45-b66a-ec4446ab55f7.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/c20dbb63-0d36-4e7c-ab6b-9ed1a83d8e94.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/ec8728d9-3fd6-4c72-8cec-4b6a31882d31.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/f42eb97c-a861-4a1c-a7ca-8faceb25738f.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/e0a8f92b-8ead-490d-b731-5f04077237e9.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/32e6566b-e075-49c0-8c9b-44c52821f900.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/ad937ba8-d113-42b1-9751-a970dc92827c.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  },
  {
    "url": "https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/originals/562af228-9839-41af-8a3a-9a236d2ffec0.jpg",
    "hash": "e0ced94d11385c7e9f520a954b4fa9ec"
  }
];
for (const {url, hash} of entries) {
  const file = 'verified-' + hash + '.webp';
  assert.equal(map.resolve(url), 'https://muratlr91.github.io/woodart-siparis/images/urunler/' + file);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'images', 'urunler', file)));
}
assert.equal(entries.length, 16);
console.log('16 kaynak adresi ve 3 WebP dosyası doğrulandı');

