const assert=require('node:assert/strict');
const map=require('../verified-image-map.js');
const source="https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/ST-001/1789121492043-3b546b24-32a4-48ff-ba99-4f5f4ab61d61.png";
const target="https://muratlr91.github.io/woodart-siparis/images/urunler/ST-001.webp";
const other="https://lpxexvjfxvxsdikkfctn.supabase.co/storage/v1/object/public/product-images/ST-032/1789121785190-4dce055c-7fbf-4fb2-9d13-020f3755da3e.png";
assert.equal(map.resolve(source),target);
assert.equal(map.resolve(source+'?v=1'),target);
assert.equal(map.resolve('https://example.com/product.webp'),'https://example.com/product.webp');
assert.equal(map.resolve(other),"https://muratlr91.github.io/woodart-siparis/images/urunler/ST-032.webp");
const item={image:source,images:[source,'https://example.com/extra.webp'],thumbnails:['https://supabase.co/old-thumb','https://example.com/extra-thumb'],name:'Korunacak'};
map.apply(item);
assert.equal(item.image,target);assert.equal(item.images[0],target);assert.equal(item.thumbnails[0],target);
assert.equal(item.images[1],'https://example.com/extra.webp');assert.equal(item.thumbnails[1],'https://example.com/extra-thumb');assert.equal(item.name,'Korunacak');
const changed={image:source.replace('178912','999999'),images:[]};map.apply(changed);assert.ok(changed.image.includes('999999'));
console.log('Doğrulanmış ve değişmiş görsel eşleşme kontrolleri geçti.');

