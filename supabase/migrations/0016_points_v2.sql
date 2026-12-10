-- 0016_points_v2.sql : 포인트 정책 v2 (0012 함수 교체, 값은 point_rules 표에서 읽음)
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 선행: 0012~0015.
-- 정책: 가입 +200 / 프로필완성 +100 / 출석 +50 / 7일연속 +60 / 랜덤보너스(70P·100P, 확률은 서버 비공개)
--       추천인 +1000·추천가입인 +500 (피추천인 프로필 완성 또는 첫 광고 시) / 글 열람 버튼 +4P(일 20P·글당 1회·진입 3초 후)
--       광고등록 -300 / 끌올·수정·아바타 0P / 유효 14일·상한 1500 유지
-- 원칙: 다른 사용자의 포인트를 차감·이전하는 기능 없음 (모든 변경은 본인 계정에만 적용).
-- 확장: 요금·확률·한도는 point_rules 에서만 바꿈. 충전·유료 부스트는 _pt_grant/_pt_spend 를 그대로 호출하는 새 RPC 로 추가.

-- 1) 규칙 표 ---------------------------------------------------------------
create table if not exists public.point_rules (
  key   text primary key,
  value int  not null check (value >= 0)
);
alter table public.point_rules enable row level security;
revoke all on public.point_rules from anon, authenticated;

insert into public.point_rules (key, value) values
  ('signup', 200), ('profile_complete', 100),
  ('login', 50), ('streak7', 60),
  ('lucky_small', 70), ('lucky_small_denom', 60),
  ('lucky_big', 100),  ('lucky_big_denom', 500),
  ('referral_referrer', 1000), ('referral_invitee', 500), ('referral_monthly_cap', 10),
  ('read_click', 4), ('read_daily_cap', 20), ('read_min_sec', 3),
  ('post_cost', 300), ('bump_cost', 0), ('avatar_cost', 0),
  ('ttl_days', 14)
on conflict (key) do update set value = excluded.value;

create or replace function public._rule(p_key text) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select value from point_rules where key = p_key), 0)
$$;
revoke all on function public._rule(text) from public, anon, authenticated;

-- 2) 적립: 유효기간을 규칙(ttl_days)에서 읽도록 교체 -----------------------------
create or replace function public._pt_grant(p_uid uuid, p_amount int, p_reason text, p_key text) returns int
language plpgsql security definer set search_path = public as $$
declare v_bal int; v_g int;
begin
  v_bal := _pt_lock(p_uid);
  if exists (select 1 from point_ledger where user_id = p_uid and ref_key = p_key) then return 0; end if;
  v_g := greatest(0, least(p_amount, 1500 - v_bal));
  insert into point_ledger (user_id, amount, balance_after, reason, ref_key)
  values (p_uid, v_g, v_bal + v_g, p_reason, p_key);
  if v_g > 0 then
    insert into point_lots (user_id, amount, remaining, expires_at, reason, ref_key)
    values (p_uid, v_g, v_g, now() + make_interval(days => _rule('ttl_days')), p_reason, p_key);
    update point_accounts set balance = v_bal + v_g, updated_at = now() where user_id = p_uid;
  end if;
  return v_g;
end $$;
revoke all on function public._pt_grant(uuid, int, text, text) from public, anon, authenticated;

-- 3) 가입 +200 ---------------------------------------------------------------
create or replace function public._profile_signup_bonus() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin perform _pt_grant(new.id, _rule('signup'), 'signup', 'signup'); exception when others then null; end;
  return new;
end $$;

-- 4) 프로필 완성 +100 (이름 + 관심분야 1개 이상) ---------------------------------
create or replace function public._profile_complete(p public.profiles) returns boolean
language sql immutable as $$
  select btrim(coalesce(p.nickname, '')) <> ''
     and btrim(coalesce(p.name, '')) <> ''
     and coalesce(cardinality(p.interests), 0) >= 1
$$;

-- 5) 추천 지급: 피추천인이 프로필을 완성했거나 첫 광고를 올렸을 때 즉시. 추천인당 30일 N건 상한
create or replace function public._settle_referrals(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record; v_first uuid; v_done boolean; v_cnt int;
begin
  for r in select id, referrer_id, invitee_id from referrals
           where status = 'pending' and rewarded_at is null
             and (invitee_id = p_user or referrer_id = p_user) order by id limit 20 loop
    select id into v_first from ads where author_id = r.invitee_id order by created_at limit 1;
    select _profile_complete(p) into v_done from profiles p where p.id = r.invitee_id;
    continue when v_first is null and not coalesce(v_done, false);
    select count(*) into v_cnt from referrals
      where referrer_id = r.referrer_id and status = 'paid' and rewarded_at > now() - interval '30 days';
    continue when v_cnt >= _rule('referral_monthly_cap');
    perform _pt_lock(least(r.referrer_id, r.invitee_id));
    perform _pt_lock(greatest(r.referrer_id, r.invitee_id));
    update referrals set status = 'paid', rewarded_at = now(), first_ad_id = v_first
      where id = r.id and status = 'pending' and rewarded_at is null;
    if found then
      perform _pt_grant(r.referrer_id, _rule('referral_referrer'), 'referral_referrer', 'ref:' || r.id || ':referrer');
      perform _pt_grant(r.invitee_id,  _rule('referral_invitee'),  'referral_invitee',  'ref:' || r.id || ':invitee');
    end if;
  end loop;
end $$;
revoke all on function public._settle_referrals(uuid) from public, anon, authenticated;

create or replace function public._profile_complete_bonus() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if _profile_complete(new) then
    begin
      perform _pt_grant(new.id, _rule('profile_complete'), 'profile_complete', 'profile_complete');
      perform _settle_referrals(new.id);
    exception when others then null;
    end;
  end if;
  return new;
end $$;
drop trigger if exists profiles_complete_bonus on public.profiles;
create trigger profiles_complete_bonus after insert or update of nickname, name, interests on public.profiles
  for each row execute function public._profile_complete_bonus();

create or replace function public._ads_settle_referral() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin perform _settle_referrals(new.author_id); exception when others then null; end;
  return new;
end $$;
drop trigger if exists ads_settle_referral on public.ads;
create trigger ads_settle_referral after insert on public.ads
  for each row execute function public._ads_settle_referral();

create or replace function public._referral_settle_on_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin perform _settle_referrals(new.invitee_id); exception when others then null; end;
  return new;
end $$;
drop trigger if exists referrals_settle_insert on public.referrals;
create trigger referrals_settle_insert after insert on public.referrals
  for each row execute function public._referral_settle_on_insert();

-- 6) 출석 +50, 7일 연속 +60, 랜덤 보너스(서버에서만 추첨) -------------------------
create or replace function public.daily_login() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'Asia/Seoul')::date;
        v_last date; v_streak int; v_login int; v_bonus int := 0; v_lucky int := 0;
begin
  if v_uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform _settle_referrals(v_uid);
  perform _pt_lock(v_uid);
  select last_date, streak into v_last, v_streak from login_streaks where user_id = v_uid;
  if v_last = v_today then return jsonb_build_object('claimed', false, 'streak', v_streak); end if;
  v_streak := case when v_last = v_today - 1 then coalesce(v_streak, 0) + 1 else 1 end;
  insert into login_streaks (user_id, last_date, streak) values (v_uid, v_today, v_streak)
    on conflict (user_id) do update set last_date = excluded.last_date, streak = excluded.streak;
  v_login := _pt_grant(v_uid, _rule('login'), 'login', 'login:' || v_today);
  if v_streak % 7 = 0 then
    v_bonus := _pt_grant(v_uid, _rule('streak7'), 'login_bonus', 'bonus:' || v_today);
  end if;
  if random() < 1.0 / greatest(_rule('lucky_big_denom'), 1) then
    v_lucky := _pt_grant(v_uid, _rule('lucky_big'), 'login_lucky', 'lucky:' || v_today);
  elsif random() < 1.0 / greatest(_rule('lucky_small_denom'), 1) then
    v_lucky := _pt_grant(v_uid, _rule('lucky_small'), 'login_lucky', 'lucky:' || v_today);
  end if;
  return jsonb_build_object('claimed', true, 'streak', v_streak, 'login', v_login, 'bonus', v_bonus, 'lucky', v_lucky);
end $$;

-- 7) 글 열람 포인트 버튼: +4P, 일 20P, 같은 글 1회, 진입 후 3초 이상 -----------------
create or replace function public.read_start(p_ad_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'Asia/Seoul')::date;
        v_rp int := 0; v_done boolean;
begin
  if v_uid is null then raise exception 'auth' using errcode = '42501'; end if;
  if not exists (select 1 from ads where id = p_ad_id and status = 'active'
                 and expires_at > now() and author_id <> v_uid) then
    return jsonb_build_object('ok', false);
  end if;
  insert into read_sessions (user_id, ad_id, kst_date) values (v_uid, p_ad_id, v_today) on conflict do nothing;
  select read_points into v_rp from point_daily where user_id = v_uid and kst_date = v_today;
  v_done := exists (select 1 from point_ledger where user_id = v_uid
                    and ref_key like 'read:' || p_ad_id::text || '%');
  return jsonb_build_object('ok', true,
    'claimable', not v_done and coalesce(v_rp, 0) < _rule('read_daily_cap'),
    'reason', case when v_done then 'already' when coalesce(v_rp, 0) >= _rule('read_daily_cap') then 'daily_limit' end);
end $$;

create or replace function public.read_claim(p_ad_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'Asia/Seoul')::date;
        s record; v_rp int; v_pay int; v_g int; v_cap int := _rule('read_daily_cap');
begin
  if v_uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform _pt_lock(v_uid);
  select * into s from read_sessions
    where user_id = v_uid and ad_id = p_ad_id and kst_date = v_today for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_session'); end if;
  if s.claimed_at is not null
     or exists (select 1 from point_ledger where user_id = v_uid and ref_key like 'read:' || p_ad_id::text || '%') then
    return jsonb_build_object('ok', false, 'reason', 'already');
  end if;
  if now() - s.started_at < make_interval(secs => _rule('read_min_sec')) then
    return jsonb_build_object('ok', false, 'reason', 'too_early');
  end if;
  if not exists (select 1 from ads where id = p_ad_id and status = 'active'
                 and expires_at > now() and author_id <> v_uid) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  insert into point_daily (user_id, kst_date) values (v_uid, v_today) on conflict do nothing;
  select read_points into v_rp from point_daily where user_id = v_uid and kst_date = v_today for update;
  if v_rp >= v_cap then return jsonb_build_object('ok', false, 'reason', 'daily_limit'); end if;
  v_pay := least(_rule('read_click'), v_cap - v_rp);
  update read_sessions set claimed_at = now()
    where user_id = v_uid and ad_id = p_ad_id and kst_date = v_today;
  v_g := _pt_grant(v_uid, v_pay, 'read', 'read:' || p_ad_id);
  update point_daily set read_points = read_points + v_g where user_id = v_uid and kst_date = v_today;
  return jsonb_build_object('ok', true, 'granted', v_g);
end $$;

-- 8) 비용: 광고등록 -300, 끌올·아바타는 규칙값(현재 0P). 수정은 항상 무료 -------------
create or replace function public._ads_charge() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if _rule('post_cost') > 0 then
    perform _pt_spend(new.author_id, _rule('post_cost'), 'post', 'post:' || new.id);
  end if;
  return new;
end $$;

create or replace function public._ads_refund() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if _rule('post_cost') > 0 and old.created_at > now() - interval '10 minutes'
     and exists (select 1 from profiles where id = old.author_id) then
    begin perform _pt_grant(old.author_id, _rule('post_cost'), 'post_refund', 'refund:' || old.id); exception when others then null; end;
  end if;
  return old;
end $$;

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
  if _rule('bump_cost') > 0 then
    begin
      perform _pt_spend(v_author, _rule('bump_cost'), 'bump', 'bump:' || p_ad_id || ':' || floor(extract(epoch from v_now))::bigint);
    exception when sqlstate 'P0001' then
      return jsonb_build_object('ok', false, 'reason', 'no_points');
    end;
  end if;
  update public.ads set bumped_at = v_now, expires_at = v_now + public.ad_ttl() where id = p_ad_id;
  return jsonb_build_object('ok', true, 'bumped_at', v_now, 'expires_at', v_now + public.ad_ttl());
end $$;

create or replace function public.set_avatar(p_config jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_cnt int;
begin
  if v_uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform _pt_lock(v_uid);
  select avatar_set_count into v_cnt from profiles where id = v_uid for update;
  if v_cnt >= 1 and _rule('avatar_cost') > 0 then
    begin
      perform _pt_spend(v_uid, _rule('avatar_cost'), 'avatar', 'avatar:' || (v_cnt + 1));
    exception when sqlstate 'P0001' then
      return jsonb_build_object('ok', false, 'reason', 'no_points');
    end;
  end if;
  update profiles set avatar_config = p_config, avatar_set_count = v_cnt + 1 where id = v_uid;
  return jsonb_build_object('ok', true, 'charged', v_cnt >= 1 and _rule('avatar_cost') > 0);
end $$;

-- 9) 기존 회원 중 프로필을 이미 완성한 계정에 +100 소급 (이미 받았으면 건너뜀)
select public._pt_grant(p.id, public._rule('profile_complete'), 'profile_complete', 'profile_complete')
  from public.profiles p where public._profile_complete(p);
