-- Panel ve müşteri kataloğu aynı veritabanı işlemi içinde güncellenir.
create or replace function public.sync_woodart_storefront()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  if new.id <> 1 then return new; end if;
  if jsonb_typeof(new.data->'stock') is distinct from 'array' then
    raise exception 'Stok listesi geçerli değil; müşteri kataloğu değiştirilmedi';
  end if;

  update public.products set active=false where active=true;
  with raw as (
    select item, ordinality, nullif(trim(item->>'code'),'') as raw_code
    from jsonb_array_elements(new.data->'stock') with ordinality as x(item,ordinality)
  ), source as (
    select item, ordinality,
      case when raw_code is not null and count(*) over(partition by raw_code)=1
        then raw_code else 'WD-'||lpad(ordinality::text,4,'0') end as stock_code
    from raw
  )
  insert into public.products(stock_code,name,unit,unit_price,quantity,critical_stock,category,image_url,flags,active)
  select stock_code,item->>'name',coalesce(nullif(item->>'unit',''),'Adet'),
    coalesce((item->>'price')::numeric,0),coalesce((item->>'count')::numeric,0),
    coalesce((item->>'criticalLevel')::numeric,0),nullif(item->>'category',''),nullif(item->>'image',''),
    jsonb_build_object(
      'campaign',coalesce(item->>'campaign','') in ('Evet','on','true'),
      'discount',coalesce(item->>'discount','') in ('Evet','on','true'),
      'opportunity',coalesce(item->>'opportunity','') in ('Evet','on','true'),
      'newProduct',coalesce(item->>'newProduct','') in ('Evet','on','true'),
      'images',case when jsonb_typeof(item->'images')='array' and jsonb_array_length(item->'images')>0
        then item->'images' when nullif(item->>'image','') is not null
        then jsonb_build_array(item->>'image') else '[]'::jsonb end,
      'thumbnails',case when jsonb_typeof(item->'thumbnails')='array'
        then item->'thumbnails' else '[]'::jsonb end
    ),true
  from source
  on conflict(stock_code) do update set
    name=excluded.name,unit=excluded.unit,unit_price=excluded.unit_price,
    quantity=excluded.quantity,critical_stock=excluded.critical_stock,
    category=excluded.category,image_url=excluded.image_url,
    flags=coalesce(public.products.flags,'{}'::jsonb)||excluded.flags,
    active=true,updated_at=now();

  insert into public.storefront_settings(id,public_data,updated_at)
  values(1,jsonb_build_object(
    'contactInfo',coalesce(new.data->'contactInfo','{}'::jsonb),
    'salesPlatforms',coalesce(new.data->'salesPlatforms','{}'::jsonb),
    'shippingRates',coalesce(new.data->'shippingRates','{}'::jsonb)
  ) || case when new.data ? 'storefrontAnnouncement'
    then jsonb_build_object('storefrontAnnouncement',new.data->'storefrontAnnouncement')
    else '{}'::jsonb end,now())
  on conflict(id) do update set
    public_data=coalesce(public.storefront_settings.public_data,'{}'::jsonb)||excluded.public_data,
    updated_at=now();
  return new;
end;
$function$;
