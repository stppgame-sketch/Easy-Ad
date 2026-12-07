-- 0012_points.sql : 포인트 시스템 (적립·차감·만료·상한·추천·읽기 보상·끌올/글등록/아바타 차감)
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 선행: 0001~0011.
-- 원칙: 포인트 변경은 SECURITY DEFINER 함수에서만. 클라이언트는 표 직접 쓰기 불가.
-- 정책 상수: 상한 1500 / 유효 14일 / 글 -300 / 끌올 -150 / 아바타 재설정 -100 / 가입 +300 / 로그인 +100 / 7연속 +200 / 읽기 +15(일 150) / 추천 +1000·+500

-- 1) 스키마 -------------------------------------------------------------
alter table public.point_ledger drop constraint if exists point_ledger_amount_check; -- 0P 행 허용(키 소진 기록)
alter table public.point_ledger add column if not exists balance_after int;
alter table public.point_ledger add column if not exists ref_key text;
create unique index if not exists point_ledger_user_key_uidx
  on public.point_ledger (user_id, ref_key) where ref_key is not null;          -- 멱등 키

create table if not exists public.point_accounts (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  balance    int  not null default 0 check (balance between 0 and 1500),
  updated_at timestamptz not null default now()
);
create table if not exists public.point_lots (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  amount     int  not null check (amount > 0),
  remaining  int  not null check (remaining >= 0),
  expires_at timestamptz not null,
  reason     text not null,
  ref_key    text,
  created_at timestamptz not null default now()
);
create index if not exists point_lots_user_exp_idx
  on public.point_lots (user_id, expires_at) where remaining > 0;
create table if not exists public.login_streaks (
  user_id   uuid primary key references public.profiles (id) on delete cascade,
  last_date date not null,
  streak    int  not null default 1
);
create table if not exists public.point_daily (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kst_date    date not null,
  read_points int  not null default 0 check (read_points between 0 and 150),
  primary key (user_id, kst_date)
);
create table if not exists public.read_sessions (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  ad_id      uuid not null references public.ads (id) on delete cascade,
  kst_date   date not null,
  started_at timestamptz not null default now(),
  claimed_at timestamptz,
  primary key (user_id, ad_id, kst_date)                                        -- 동일 글 1일 1회
);

alter table public.referrals add column if not exists status text not null default 'pending'
  check (status in ('pending', 'paid', 'void'));
alter table public.referrals add column if not exists first_ad_id uuid;
alter table public.profiles  add column if not exists avatar_set_count int not null default 0;
alter table public.profiles  add column if not exists referral_code text unique
  default upper(substr(md5(gen_random_uuid()::text), 1, 8));

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('comment', 'like', 'share', 'point_expire'));

-- 2) 권한(RLS) : 읽기만 본인 것 ---------------------------------------------
alter table public.point_accounts enable row level security;
alter table public.point_lots     enable row level security;
alter table public.login_streaks  enable row level security;
alter table public.point_daily    enable row level security;
alter table public.read_sessions  enable row level security;
revoke all on public.point_accounts, public.point_lots, public.login_streaks,
              public.point_daily, public.read_sessions from anon, authenticated;
grant select on public.point_accounts, public.point_lots to authenticated;
drop policy if exists point_accounts_own on public.point_accounts;
create policy point_accounts_own on public.point_accounts for select to authenticated using (user_id = auth.uid());
drop policy if exists point_lots_own on public.point_lots;
create policy point_lots_own on public.point_lots for select to authenticated using (user_id = auth.uid());

-- 원장 불변: UPDATE/DELETE 금지 (회원 삭제 시 user_id → NULL 만 허용)
create or replace function public._ledger_immutable() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and old.user_id is not null and new.user_id is null
     and new.amount = old.amount and new.reason = old.reason then
    return new;
  end if;
  raise exception 'point_ledger is append-only' using errcode = '42501';
end $$;
drop trigger if exists point_ledger_immutable on public.point_ledger;
create trigger point_ledger_immutable before update or delete on public.point_ledger
  for each row execute function public._ledger_immutable();

-- 3) 내부 함수 (클라이언트 호출 불가) ------------------------------------------
-- 계정 행 잠금 + 만료분 정리. 잔액 반환. 모든 변경의 직렬화 지점.
create or replace function public._pt_lock(p_uid uuid) returns int
language plpgsql security definer set search_path = public as $$
declare v_bal int; v_exp int;
begin
  insert into point_accounts (user_id) values (p_uid) on conflict do nothing;
  select balance into v_bal from point_accounts where user_id = p_uid for update;
  with ex as (
    select id, remaining from point_lots
    where user_id = p_uid and remaining > 0 and expires_at <= now() for update),
  up as (
    update point_lots l set remaining = 0 from ex where l.id = ex.id returning ex.remaining as amt)
  select coalesce(sum(amt), 0) into v_exp from up;
  if v_exp > 0 then
    v_bal := v_bal - v_exp;
    update point_accounts set balance = v_bal, updated_at = now() where user_id = p_uid;
    insert into point_ledger (user_id, amount, balance_after, reason, ref_key)
    values (p_uid, -v_exp, v_bal, 'expire', 'expire:' || gen_random_uuid());
  end if;
  return v_bal;
end $$;

-- 적립: 멱등(키), 상한 1500 초과분 제한, lot 생성(+14일). 실제 적립액 반환
create or replace function public._pt_grant(p_uid uuid, p_amount int, p_reason text, p_key text) returns int
language plpgsql security definer set search_path = public as $$
declare v_bal int; v_g int;
begin
  v_bal := _pt_lock(p_uid);
  if exists (select 1 from point_ledger where user_id = p_uid and ref_key = p_key) then return 0; end if;
  v_g := greatest(0, least(p_amount, 1500 - v_bal));
  insert into point_ledger (user_id, amount, balance_after, reason, ref_key)
  values (p_uid, v_g, v_bal + v_g, p_reason, p_key);              -- v_g=0 이어도 키 소진
  if v_g > 0 then
    insert into point_lots (user_id, amount, remaining, expires_at, reason, ref_key)
    values (p_uid, v_g, v_g, now() + interval '14 days', p_reason, p_key);
    update point_accounts set balance = v_bal + v_g, updated_at = now() where user_id = p_uid;
  end if;
  return v_g;
end $$;

-- 차감: 멱등(키), 잔액 부족 시 예외(전체 롤백), 만료 임박 lot 부터 소진(FIFO)
create or replace function public._pt_spend(p_uid uuid, p_cost int, p_reason text, p_key text) returns void
language plpgsql security definer set search_path = public as $$
declare v_bal int; v_need int := p_cost; v_take int; r record;
begin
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

-- 추천 지급: 피추천인 첫 글이 active 이고 24h 경과 시 1회. 추천인당 30일 10건 상한(파밍 방지)
create or replace function public._settle_referrals(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record; v_first uuid; v_cnt int;
begin
  for r in select id, referrer_id, invitee_id from referrals
           where status = 'pending' and rewarded_at is null
             and (invitee_id = p_user or referrer_id = p_user) order by id limit 20 loop
    select id into v_first from ads where author_id = r.invitee_id order by created_at limit 1;
    continue when v_first is null;
    perform 1 from ads where id = v_first and status = 'active' and created_at <= now() - interval '24 hours';
    continue when not found;
    select count(*) into v_cnt from referrals
      where referrer_id = r.referrer_id and status = 'paid' and rewarded_at > now() - interval '30 days';
    continue when v_cnt >= 10;
    perform _pt_lock(least(r.referrer_id, r.invitee_id));            -- 교착 방지: 항상 작은 id 먼저
    perform _pt_lock(greatest(r.referrer_id, r.invitee_id));
    update referrals set status = 'paid', rewarded_at = now(), first_ad_id = v_first
      where id = r.id and status = 'pending' and rewarded_at is null;
    if found then
      perform _pt_grant(r.referrer_id, 1000, 'referral_referrer', 'ref:' || r.id || ':referrer');
      perform _pt_grant(r.invitee_id,   500, 'referral_invitee',   'ref:' || r.id || ':invitee');
    end if;
  end loop;
end $$;

revoke all on function public._pt_lock(uuid), public._pt_grant(uuid, int, text, text),
  public._pt_spend(uuid, int, text, text), public._settle_referrals(uuid)
  from public, anon, authenticated;

-- 4) 자동 트리거 ---------------------------------------------------------
-- 가입 +300
create or replace function public._profile_signup_bonus() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin perform _pt_grant(new.id, 300, 'signup', 'signup'); exception when others then null; end;
  return new;
end $$;
drop trigger if exists profiles_signup_bonus on public.profiles;
create trigger profiles_signup_bonus after insert on public.profiles
  for each row execute function public._profile_signup_bonus();

-- 새 글 -300 (같은 트랜잭션: 잔액 부족이면 글 저장 실패 → 'insufficient_points')
create or replace function public._ads_charge() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform _pt_spend(new.author_id, 300, 'post', 'post:' || new.id);
  return new;
end $$;
drop trigger if exists ads_charge on public.ads;
create trigger ads_charge before insert on public.ads
  for each row execute function public._ads_charge();

-- 등록 10분 안에 삭제(등록 실패 정리 포함)하면 -300 환불. 그 외 삭제·숨김은 환불 없음
create or replace function public._ads_refund() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.created_at > now() - interval '10 minutes'
     and exists (select 1 from profiles where id = old.author_id) then
    begin perform _pt_grant(old.author_id, 300, 'post_refund', 'refund:' || old.id); exception when others then null; end;
  end if;
  return old;
end $$;
drop trigger if exists ads_refund on public.ads;
create trigger ads_refund after delete on public.ads
  for each row execute function public._ads_refund();

-- 5) 클라이언트 호출 RPC -------------------------------------------------
create or replace function public.point_status() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_bal int; v_soon int; v_next timestamptz;
begin
  if v_uid is null then raise exception 'auth' using errcode = '42501'; end if;
  v_bal := _pt_lock(v_uid);
  select coalesce(sum(remaining), 0) into v_soon from point_lots
    where user_id = v_uid and remaining > 0 and expires_at <= now() + interval '3 days';
  select min(expires_at) into v_next from point_lots where user_id = v_uid and remaining > 0;
  return jsonb_build_object('balance', v_bal, 'expiring_soon', v_soon, 'next_expire_at', v_next);
end $$;

-- 일일 로그인 +100, 7일 연속 +200 (보너스 랜덤: v_bonus := 200 + floor(random()*301)::int)
create or replace function public.daily_login() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'Asia/Seoul')::date;
        v_last date; v_streak int; v_login int; v_bonus int := 0;
begin
  if v_uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform _settle_referrals(v_uid);                                    -- 락 순서상 먼저
  perform _pt_lock(v_uid);
  select last_date, streak into v_last, v_streak from login_streaks where user_id = v_uid;
  if v_last = v_today then return jsonb_build_object('claimed', false, 'streak', v_streak); end if;
  v_streak := case when v_last = v_today - 1 then coalesce(v_streak, 0) + 1 else 1 end;
  insert into login_streaks (user_id, last_date, streak) values (v_uid, v_today, v_streak)
    on conflict (user_id) do update set last_date = excluded.last_date, streak = excluded.streak;
  v_login := _pt_grant(v_uid, 100, 'login', 'login:' || v_today);
  if v_streak % 7 = 0 then v_bonus := _pt_grant(v_uid, 200, 'login_bonus', 'bonus:' || v_today); end if;
  return jsonb_build_object('claimed', true, 'streak', v_streak, 'login', v_login, 'bonus', v_bonus);
end $$;

-- 읽기 보상 1단계: 글 열 때 호출 (서버 시각 기록)
create or replace function public.read_start(p_ad_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if v_uid is null then raise exception 'auth' using errcode = '42501'; end if;
  if not exists (select 1 from ads where id = p_ad_id and status = 'active' and author_id <> v_uid) then
    return jsonb_build_object('ok', false);
  end if;
  insert into read_sessions (user_id, ad_id, kst_date) values (v_uid, p_ad_id, v_today) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

-- 읽기 보상 2단계: 10초 이상 경과 후 호출. +15P, 일 150P 상한
create or replace function public.read_claim(p_ad_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'Asia/Seoul')::date;
        s record; v_rp int; v_pay int; v_g int := 0;
begin
  if v_uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform _pt_lock(v_uid);
  select * into s from read_sessions
    where user_id = v_uid and ad_id = p_ad_id and kst_date = v_today for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_session'); end if;
  if s.claimed_at is not null then return jsonb_build_object('ok', false, 'reason', 'already'); end if;
  if now() - s.started_at < interval '10 seconds' then return jsonb_build_object('ok', false, 'reason', 'too_early'); end if;
  if not exists (select 1 from ads where id = p_ad_id and status = 'active' and author_id <> v_uid) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  insert into point_daily (user_id, kst_date) values (v_uid, v_today) on conflict do nothing;
  select read_points into v_rp from point_daily where user_id = v_uid and kst_date = v_today for update;
  update read_sessions set claimed_at = now()
    where user_id = v_uid and ad_id = p_ad_id and kst_date = v_today;
  v_pay := least(15, 150 - v_rp);
  if v_pay > 0 then
    v_g := _pt_grant(v_uid, v_pay, 'read', 'read:' || p_ad_id || ':' || v_today);
    update point_daily set read_points = read_points + v_g where user_id = v_uid and kst_date = v_today;
  end if;
  return jsonb_build_object('ok', true, 'granted', v_g);
end $$;

-- 추천 코드 등록 (가입 7일 이내, 1회, 본인 코드 불가)
create or replace function public.register_referral(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_ref uuid;
begin
  if v_uid is null then raise exception 'auth' using errcode = '42501'; end if;
  select id into v_ref from profiles where referral_code = upper(btrim(p_code));
  if v_ref is null then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if v_ref = v_uid then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  if not exists (select 1 from profiles where id = v_uid and created_at > now() - interval '7 days') then
    return jsonb_build_object('ok', false, 'reason', 'too_late');
  end if;
  insert into referrals (referrer_id, invitee_id) values (v_ref, v_uid) on conflict (invitee_id) do nothing;
  return jsonb_build_object('ok', found, 'reason', case when found then null else 'already' end);
end $$;

-- 아바타: 최초 무료, 이후 -100. avatar_config 는 이 함수로만 변경 (직접 수정 권한 회수)
create or replace function public.set_avatar(p_config jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_cnt int;
begin
  if v_uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform _pt_lock(v_uid);
  select avatar_set_count into v_cnt from profiles where id = v_uid for update;
  begin
    if v_cnt >= 1 then perform _pt_spend(v_uid, 100, 'avatar', 'avatar:' || (v_cnt + 1)); end if;
  exception when sqlstate 'P0001' then
    return jsonb_build_object('ok', false, 'reason', 'no_points');
  end;
  update profiles set avatar_config = p_config, avatar_set_count = v_cnt + 1 where id = v_uid;
  return jsonb_build_object('ok', true, 'charged', v_cnt >= 1);
end $$;
revoke update (avatar_config) on public.profiles from authenticated;

-- 끌올: 기존 bump_ad(0011)에 -150 추가. 광고 행 잠금 → 쿨다운 검사 → 차감 → 갱신 (한 트랜잭션)
create or replace function public.bump_ad(p_ad_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_author uuid; v_status text; v_created timestamptz; v_bumped timestamptz;
        v_next timestamptz; v_now timestamptz := now();
begin
  select author_id, status, created_at, bumped_at into v_author, v_status, v_created, v_bumped
    from public.ads where id = p_ad_id for update;
  if v_author is null or v_author is distinct from auth.uid()
     or not coalesce((select public.is_active_user()), false) then
    return jsonb_build_object('ok', false, 'reason', 'not_allowed');
  end if;
  if v_status <> 'active' then return jsonb_build_object('ok', false, 'reason', 'hidden'); end if;
  v_next := greatest(v_created, v_bumped) + interval '24 hours';
  if v_now < v_next then return jsonb_build_object('ok', false, 'reason', 'too_soon', 'next_at', v_next); end if;
  begin
    perform _pt_spend(v_author, 150, 'bump', 'bump:' || p_ad_id || ':' || floor(extract(epoch from v_now))::bigint);
  exception when sqlstate 'P0001' then
    return jsonb_build_object('ok', false, 'reason', 'no_points');
  end;
  update public.ads set bumped_at = v_now where id = p_ad_id;
  return jsonb_build_object('ok', true, 'bumped_at', v_now);
end $$;

grant execute on function public.point_status(), public.daily_login(), public.read_start(uuid),
  public.read_claim(uuid), public.register_referral(text), public.set_avatar(jsonb),
  public.bump_ad(uuid) to authenticated;
revoke all on function public.point_status(), public.daily_login(), public.read_start(uuid),
  public.read_claim(uuid), public.register_referral(text), public.set_avatar(jsonb)
  from public, anon;

-- 6) 유지보수 (pg_cron 하루 1회): 만료 정리, D-3 만료 예정 알림, 추천 지급 점검, 30일 경과 pending 추천 void
create or replace function public.run_point_maintenance() returns void
language plpgsql security definer set search_path = public as $$
declare u record;
begin
  for u in select distinct user_id as uid from point_lots
           where remaining > 0 and expires_at <= now() + interval '3 days' loop
    perform _pt_lock(u.uid);
    insert into notifications (user_id, kind, snippet)
    select u.uid, 'point_expire',
           sum(remaining) || 'P가 곧 만료돼요 (' || to_char(min(expires_at) at time zone 'Asia/Seoul', 'MM/DD') || ')'
    from point_lots
    where user_id = u.uid and remaining > 0 and expires_at > now() and expires_at <= now() + interval '3 days'
    having sum(remaining) > 0
       and not exists (select 1 from notifications n where n.user_id = u.uid
                       and n.kind = 'point_expire' and n.created_at > now() - interval '1 day');
  end loop;
  for u in select distinct invitee_id as uid from referrals where status = 'pending' loop
    perform _settle_referrals(u.uid);
  end loop;
  update referrals set status = 'void' where status = 'pending' and created_at < now() - interval '30 days';
end $$;
revoke all on function public.run_point_maintenance() from public, anon, authenticated;
-- select cron.schedule('point-maint', '10 15 * * *', $$select public.run_point_maintenance()$$);  -- 매일 00:10 KST
-- (선택) 기존 가입자 소급 +300: select public._pt_grant(id, 300, 'signup', 'signup') from public.profiles;
