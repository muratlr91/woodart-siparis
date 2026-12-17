-- Değişiklikten önce veritabanından okunmuş geri alma tanımı.
CREATE OR REPLACE FUNCTION public.sync_woodart_storefront() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
begin
 if new.id <> 1 then return new; end if;
 update public.products set active = false where active = true;
 with raw as (
   select item, ordinality, nullif(trim(item->>'code'), '') as raw_code
   from jsonb_array_elements(new.data->'stock') with ordinality as x(item, ordinality)
 ), source as (
   select item, ordinality,
     case when raw_code is not null and count(*) over (partition by raw_code) = 1
       then raw_code else 'WD-' || lpad(ordinality::text, 4, '0') end as stock_code
   from raw
 )
 insert into public.products (stock_code,name,unit,unit_price,quantity,critical_stock,category,image_url,flags,active)
 select stock_code,item->>'name',coalesce(nullif(item->>'unit',''),'Adet'),
   coalesce((item->>'price')::numeric,0),coalesce((item->>'count')::numeric,0),
   coalesce((item->>'criticalLevel')::numeric,0),nullif(item->>'category',''),nullif(item->>'image',''),
   jsonb_build_object('campaign',coalesce(item->>'campaign','') in ('Evet','on','true'),
     'discount',coalesce(item->>'discount','') in ('Evet','on','true'),
     'opportunity',coalesce(item->>'opportunity','') in ('Evet','on','true'),
     'newProduct',coalesce(item->>'newProduct','') in ('Evet','on','true')),true
 from source on conflict (stock_code) do update set
   name=excluded.name,unit=excluded.unit,unit_price=excluded.unit_price,
   quantity=excluded.quantity,critical_stock=excluded.critical_stock,
   category=excluded.category,image_url=excluded.image_url,flags=excluded.flags,
   active=true,updated_at=now();
 insert into public.storefront_settings(id,public_data,updated_at)
 values(1,jsonb_build_object('contactInfo',coalesce(new.data->'contactInfo','{}'::jsonb),
   'salesPlatforms',coalesce(new.data->'salesPlatforms','{}'::jsonb),
   'shippingRates',coalesce(new.data->'shippingRates','{}'::jsonb)),now())
 on conflict(id) do update set public_data=excluded.public_data,updated_at=now();
 return new;
end;
$function$;
