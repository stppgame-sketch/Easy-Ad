-- 0020_avatar_closet.sql : 아바타 옷장(아이템 구매) — 기존 포인트 시스템과 연결
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 선행: 0012~0019.
-- 업로드된 avatar-kit 의 supabase.sql 을 그대로 쓰지 않고, 앱의 포인트(point_accounts·유효기간·내역)에 맞춰 바꾼 버전입니다.
--  - 별도 지갑(wallets 표)·결제 충전(add_points)은 만들지 않습니다. 포인트는 하나만 씁니다.
--  - 옷장 화면이 읽는 wallets / avatars 는 "내 것만 보이는 읽기 전용 뷰"로 제공합니다.
--  - 아바타는 profiles.avatar_config 에 {"renderer":"avatar-kit","version":1,"kit":{...}} 로 저장 → 광고 카드·댓글에서도 그대로 보입니다.

-- 1) 아바타 저장 모양 검사에 'kit' 칸 허용 (예전 아바타 값은 그대로 유효)
alter table public.profiles drop constraint if exists profiles_avatar_config_valid;
alter table public.profiles
  add constraint profiles_avatar_config_valid
  check (
    jsonb_typeof(avatar_config) = 'object'
    and octet_length(avatar_config::text) <= 1000
    and (avatar_config - array['skin','hair','outfit','eyes','mouth','accessory',
                               'blush','gender','version','renderer','code','kit']) = '{}'::jsonb
    and (not (avatar_config ? 'code') or (avatar_config ->> 'code') ~ '^v1_[0-9a-z]{18}$')
    and (not (avatar_config ? 'kit') or jsonb_typeof(avatar_config -> 'kit') = 'object')
  );

-- 2) 아이템 가격표(누구나 읽기) / 내 보유 아이템(본인만 읽기) — 쓰기는 아래 함수로만
create table if not exists public.avatar_items (
  id    text primary key,
  price int  not null check (price >= 0)
);
create table if not exists public.inventory (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null references public.avatar_items (id),
  primary key (user_id, item_id)
);
alter table public.avatar_items enable row level security;
alter table public.inventory    enable row level security;
revoke all on public.avatar_items, public.inventory from anon, authenticated;
grant select on public.avatar_items to anon, authenticated;
grant select on public.inventory to authenticated;
drop policy if exists avatar_items_read on public.avatar_items;
create policy avatar_items_read on public.avatar_items for select using (true);
drop policy if exists inventory_own on public.inventory;
create policy inventory_own on public.inventory for select to authenticated using (user_id = (select auth.uid()));

insert into public.avatar_items (id, price) values ('hair_0',0),('hair_1',0),('hair_2',0),('hair_3',100),('hair_4',0),('hair_5',150),('hair_6',150),('hair_7',200),('hair_8',100),('hair_9',200),('hair_10',200),('top_0',0),('top_1',0),('top_2',0),('top_3',100),('top_4',200),('top_5',150),('top_6',150),('top_7',150),('top_8',0),('top_9',200),('top_10',150),('top_11',300),('top_12',150),('top_13',200),('top_14',300),('top_15',250),('top_16',150),('top_17',150),('top_18',300),('top_19',100),('bottom_0',0),('bottom_1',0),('bottom_2',0),('bottom_3',0),('bottom_4',150),('bottom_5',250),('bottom_6',300),('bottom_7',300),('bottom_8',150),('bottom_9',100),('bottom_10',200),('bottom_11',150),('bottom_12',250),('bottom_13',100),('shoes_0',0),('shoes_1',100),('shoes_2',150),('shoes_3',0),('shoes_4',100),('shoes_5',100),('hat_0',0),('hat_1',100),('hat_2',200),('hat_3',250),('hat_4',150),('hat_5',500),('hat_6',200),('hat_7',100),('glasses_0',0),('glasses_1',100),('glasses_2',250),('glasses_3',200),('item_0',0),('item_1',200),('item_2',150),('item_3',300),('item_4',250),('item_5',500),('eyes_0',0),('eyes_1',0),('eyes_2',100),('eyes_3',0),('mouth_0',0),('mouth_1',0),('mouth_2',100),('mouth_3',100)
on conflict (id) do update set price = excluded.price;

-- 3) 옷장 화면용 읽기 전용 뷰 (뷰 실행자 권한으로 동작 → 기존 표의 "본인만 보기" 규칙이 그대로 적용됨)
create or replace view public.wallets with (security_invoker = true) as
  select user_id, balance as points from public.point_accounts;
create or replace view public.avatars with (security_invoker = true) as
  select id as user_id, avatar_config -> 'kit' as config
    from public.profiles
   where avatar_config ->> 'renderer' = 'avatar-kit';
revoke all on public.wallets, public.avatars from anon, authenticated;
grant select on public.wallets, public.avatars to authenticated;

-- 4) 구매: 안 가진 유료 아이템만 합산 → 포인트 차감(오래된 포인트부터) → 보유 목록에 추가. 남은 포인트를 돌려줌
create or replace function public.buy_items(ids text[]) returns int
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); total int; bal int;
begin
  if uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if ids is null or cardinality(ids) > 40 then raise exception 'invalid items'; end if;
  bal := _pt_lock(uid);
  select coalesce(sum(i.price), 0) into total from avatar_items i
   where i.id = any(ids) and i.price > 0
     and not exists (select 1 from inventory v where v.user_id = uid and v.item_id = i.id);
  if total = 0 then return bal; end if;
  if bal < total then raise exception 'not enough points'; end if;
  insert into inventory (user_id, item_id)
    select uid, i.id from avatar_items i where i.id = any(ids) and i.price > 0
    on conflict do nothing;
  perform _pt_spend(uid, total, 'avatar_item', 'item:' || gen_random_uuid());
  return bal - total;
end $$;

-- 5) 저장: 슬롯별로 "무료이거나 내가 산 아이템"인지, 색이 허용 목록에 있는지 서버가 다시 확인
create or replace function public.save_avatar(cfg jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); s text; v text; clean jsonb;
begin
  if uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if jsonb_typeof(cfg) <> 'object' then raise exception 'invalid avatar'; end if;
  if not coalesce((cfg ->> 'skin') = any (array['#ffe3cf','#f8cba6','#dca47a','#a8714f']), false) then
    raise exception 'invalid skin';
  end if;
  if not coalesce((cfg ->> 'hairColor') = any (array['#4a3540','#8a5a44','#e8b25c','#ff9fbe','#a996f0','#6fc3df']), false) then
    raise exception 'invalid hair color';
  end if;
  clean := jsonb_build_object('skin', cfg ->> 'skin', 'hairColor', cfg ->> 'hairColor');
  foreach s in array array['hair','top','bottom','shoes','hat','glasses','item','eyes','mouth'] loop
    v := cfg ->> s;
    if v is null or split_part(v, '_', 1) <> s
       or not exists (select 1 from avatar_items i
                      where i.id = v and (i.price = 0
                        or exists (select 1 from inventory n where n.user_id = uid and n.item_id = v)))
    then raise exception 'item not allowed'; end if;
    clean := clean || jsonb_build_object(s, v);
  end loop;
  update profiles
     set avatar_config = jsonb_build_object('renderer', 'avatar-kit', 'version', 1, 'kit', clean),
         avatar_set_count = avatar_set_count + 1
   where id = uid;
end $$;

revoke execute on function public.buy_items(text[]), public.save_avatar(jsonb) from public, anon;
grant  execute on function public.buy_items(text[]), public.save_avatar(jsonb) to authenticated;
