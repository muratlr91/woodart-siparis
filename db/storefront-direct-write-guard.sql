-- Eski sekmelerin panelden bağımsız katalog ve ayar yazmasını engeller.
-- Ürün indirim ekranı yalnız indirim alanlarını değiştirebilir.
create or replace function public.woodart_guard_panel_revision()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $f$
declare expected timestamptz;
begin
  if not (new.data ? '_woodartBaseRevision') then
    raise exception 'Eski uygulama sürümü; yönetim panelini yenileyin';
  end if;
  expected=(new.data->>'_woodartBaseRevision')::timestamptz;
  if expected is distinct from old.updated_at then
    raise exception 'Kayıt başka bir cihazda değişti; paneli yenileyin';
  end if;
  new.data=new.data-'_woodartBaseRevision';
  return new;
end;
$f$;
create trigger woodart_protect_panel_revision before update on public.panel_state
for each row execute function public.woodart_guard_panel_revision();

create or replace function public.woodart_guard_product_write()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $f$
declare current_product public.products%rowtype;
begin
  if pg_trigger_depth()>1 then return new; end if;
  select * into current_product from public.products where stock_code=new.stock_code;
  if not found then
    raise exception 'Ürünler yönetim panelinden kaydedilmelidir';
  end if;
  if row(new.name,new.unit,new.unit_price,new.quantity,new.critical_stock,new.category,new.image_url,new.active)
       is distinct from
     row(current_product.name,current_product.unit,current_product.unit_price,current_product.quantity,current_product.critical_stock,current_product.category,current_product.image_url,current_product.active)
     or (coalesce(new.flags,'{}'::jsonb)-'discount'-'discountRate') is distinct from
        (coalesce(current_product.flags,'{}'::jsonb)-'discount'-'discountRate') then
    raise exception 'Ürün değişti; yönetim panelini yenileyin';
  end if;
  new.updated_at=clock_timestamp();
  return new;
end;
$f$;
create trigger woodart_protect_product_write before insert or update on public.products
for each row execute function public.woodart_guard_product_write();

create or replace function public.woodart_guard_storefront_write()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $f$
declare current_settings jsonb;
begin
  if pg_trigger_depth()>1 then return new; end if;
  select public_data into current_settings from public.storefront_settings where id=new.id;
  if not found or new.public_data is distinct from current_settings then
    raise exception 'Müşteri ayarları yönetim panelinden kaydedilmelidir';
  end if;
  return null;
end;
$f$;
create trigger woodart_protect_storefront_write before insert or update on public.storefront_settings
for each row execute function public.woodart_guard_storefront_write();
