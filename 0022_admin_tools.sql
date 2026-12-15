-- 0022_admin_tools.sql : 관리자 도구 — 포인트 무제한 / 아바타 아이템 가격 설정 / 회원에게 포인트 지급
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 선행: 0015~0021 (특히 0015 관리자 지정, 0020 아바타 옷장).
-- 원칙: 관리자 판단은 모두 서버(profiles.role = 'admin')가 합니다. 화면은 편의일 뿐입니다.
--       다른 사용자의 포인트를 "빼앗거나 차감"하는 기능은 만들지 않습니다(지급만 가능, 1회 1~1500P).

-- 1) 관리자 확인 도우미 (사용자 id 로 확인) -------------------------------------
create or replace function public._is_admin_uid(p_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles p where p.id = p_uid and p.role = 'admin' and not p.is_banned)
$$;
revoke all on function public._is_admin_uid(uuid) from public, anon, authenticated;

-- 2) 관리자는 포인트가 차감되지 않음 (광고 등록·끌어올리기·아이템 구매 등 _pt_spend 를 쓰는 모든 곳) ----
create or replace function public._pt_spend(p_uid uuid, p_cost int, p_reason text, p_key text) returns void
language plpgsql security definer set search_path = public as $$
declare v_bal int; v_need int := p_cost; v_take int; r record;
begin
  if _is_admin_uid(p_uid) then return; end if;                       -- 관리자: 무제한
  v_bal := _pt_lock(p_uid);
  if exists (select 1 from point_ledger where user_id = p_uid and ref_key = p_key) then return; end if;
  if v_bal < p_cost then raise exception 'insufficient_points' using errcode = 'P0001'; end if;
  for r in select id, remaining from point_lots
           where user_id = p_uid and remaining > 0 order by expires_at, id for update loop
    v_take := least(r.remaining, v_need);
    update point_lots set remaining = remaining - v_take where id = r.id;
    v_need := v_need - v_take;
    exit when v_need = 0;
  end loop;
  update point_accounts set balance = v_bal - p_cost, updated_at = now() where user_id = p_uid;
  insert into point_ledger (user_id, amount, balance_after, reason, ref_key)
  values (p_uid, -p_cost, v_bal - p_cost, p_reason, p_key);
end $$;

-- 관리자는 낸 적이 없으므로 등록 직후 삭제해도 환불 포인트를 받지 않음
create or replace function public._ads_refund() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if _rule('post_cost') > 0 and old.created_at > now() - interval '10 minutes'
     and not _is_admin_uid(old.author_id)
     and exists (select 1 from profiles where id = old.author_id) then
    begin perform _pt_grant(old.author_id, _rule('post_cost'), 'post_refund', 'refund:' || old.id); exception when others then null; end;
  end if;
  return old;
end $$;

-- 3) 관리자 화면 표시: 포인트 화면·아바타 옷장 모두 999999P (실제 잔액·내역은 그대로 두고 표시만) ---------
create or replace function public.point_status() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_bal int; v_soon int; v_next timestamptz;
begin
  if v_uid is null then raise exception 'auth' using errcode = '42501'; end if;
  if _is_admin_uid(v_uid) then
    return jsonb_build_object('balance', 999999, 'expiring_soon', 0, 'next_expire_at', null);
  end if;
  v_bal := _pt_lock(v_uid);
  select coalesce(sum(remaining), 0) into v_soon from point_lots
    where user_id = v_uid and remaining > 0 and expires_at <= now() + interval '3 days';
  select min(expires_at) into v_next from point_lots where user_id = v_uid and remaining > 0;
  return jsonb_build_object('balance', v_bal, 'expiring_soon', v_soon, 'next_expire_at', v_next);
end $$;

create or replace view public.wallets with (security_invoker = true) as
  select p.id as user_id,
         (case when public.is_admin() then 999999 else coalesce(a.balance, 0) end)::int as points
    from public.profiles p
    left join public.point_accounts a on a.user_id = p.id;
revoke all on public.wallets from anon, authenticated;
grant select on public.wallets to authenticated;

-- 4) 아바타: 관리자는 모든 아이템을 무료로 사용·저장 ---------------------------------
create or replace function public.buy_items(ids text[]) returns int
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); total int; bal int;
begin
  if uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if ids is null or cardinality(ids) > 40 then raise exception 'invalid items'; end if;
  if _is_admin_uid(uid) then                                          -- 관리자: 포인트 차감 없이 보유 처리
    insert into inventory (user_id, item_id)
      select uid, i.id from avatar_items i where i.id = any(ids) and i.price > 0
      on conflict do nothing;
    return 999999;
  end if;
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

create or replace function public.save_avatar(cfg jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); s text; v text; clean jsonb; v_admin boolean;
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
  v_admin := _is_admin_uid(uid);
  clean := jsonb_build_object('skin', cfg ->> 'skin', 'hairColor', cfg ->> 'hairColor');
  foreach s in array array['hair','top','bottom','shoes','hat','glasses','item','eyes','mouth'] loop
    v := cfg ->> s;
    if v is null or split_part(v, '_', 1) <> s
       or not exists (select 1 from avatar_items i
                      where i.id = v and (i.price = 0 or v_admin
                        or exists (select 1 from inventory n where n.user_id = uid and n.item_id = v)))
    then raise exception 'item not allowed'; end if;
    clean := clean || jsonb_build_object(s, v);
  end loop;
  update profiles
     set avatar_config = jsonb_build_object('renderer', 'avatar-kit', 'version', 1, 'kit', clean),
         avatar_set_count = avatar_set_count + 1
   where id = uid;
end $$;

-- 5) 관리자: 아이템별 가격 설정 (0~5000P). 이미 산 사람은 그대로 보유, 앞으로 사는 사람부터 새 가격 -----
create or replace function public.admin_set_item_price(p_id text, p_price int) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not _is_admin_uid(auth.uid()) then
    return jsonb_build_object('ok', false, 'reason', 'not_admin');
  end if;
  if p_price is null or p_price < 0 or p_price > 5000 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_price');
  end if;
  update avatar_items set price = p_price where id = p_id;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_item'); end if;
  return jsonb_build_object('ok', true, 'id', p_id, 'price', p_price);
end $$;
revoke all on function public.admin_set_item_price(text, int) from public, anon;
grant execute on function public.admin_set_item_price(text, int) to authenticated;

-- 6) 관리자: 회원에게 포인트 지급 (닉네임으로 지정, 1회 1~1500P). 차감 기능은 없음 -----------------------
create table if not exists public.admin_point_log (
  id         bigint generated always as identity primary key,
  admin_id   uuid references public.profiles (id) on delete set null,
  target_id  uuid references public.profiles (id) on delete set null,
  amount     int  not null,
  granted    int  not null,
  note       text,
  created_at timestamptz not null default now()
);
alter table public.admin_point_log enable row level security;
revoke all on public.admin_point_log from anon, authenticated;

create or replace function public.admin_grant_points(p_nickname text, p_amount int, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_admin uuid := auth.uid(); v_target uuid; v_nick text; v_g int; v_bal int; v_note text;
begin
  if v_admin is null or not _is_admin_uid(v_admin) then
    return jsonb_build_object('ok', false, 'reason', 'not_admin');
  end if;
  if p_amount is null or p_amount < 1 or p_amount > 1500 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_amount');
  end if;
  select id, nickname into v_target, v_nick from profiles where nickname = btrim(p_nickname);
  if v_target is null then return jsonb_build_object('ok', false, 'reason', 'no_user'); end if;
  v_note := left(nullif(btrim(coalesce(p_note, '')), ''), 100);
  v_g := _pt_grant(v_target, p_amount, 'admin_gift', 'admin:' || gen_random_uuid());
  select balance into v_bal from point_accounts where user_id = v_target;
  insert into admin_point_log (admin_id, target_id, amount, granted, note)
  values (v_admin, v_target, p_amount, v_g, v_note);
  return jsonb_build_object('ok', true, 'nickname', v_nick, 'granted', v_g, 'balance', coalesce(v_bal, 0));
end $$;
revoke all on function public.admin_grant_points(text, int, text) from public, anon;
grant execute on function public.admin_grant_points(text, int, text) to authenticated;
