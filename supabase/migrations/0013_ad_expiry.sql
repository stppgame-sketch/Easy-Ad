-- 0013_ad_expiry.sql : 글 만료(10일) · 끌올 연장 · 만료 후 30일 정리
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 선행: 0011, 0012 (read_start/read_claim/bump_ad 를 교체함).
-- 정책: 노출 = status='active' AND expires_at > now(). 만료는 상태 변경 없이 시각으로 판정(파생).
--       작성/끌올 시 expires_at = now() + 10일. 만료 글은 상세 링크로는 열리되 읽기 전용(댓글·추천·읽기보상 차단).
--       만료 후 30일 경과분은 완전 삭제(사진 경로는 purge_queue → Worker 가 Storage 에서 삭제).

-- 1) 기간 상수 (바꾸려면 여기만 + 앱 constants.ts 의 AD_TTL_DAYS) ---------------
create or replace function public.ad_ttl() returns interval language sql immutable as $$ select interval '10 days' $$;

-- 2) ads.expires_at ----------------------------------------------------------
alter table public.ads add column if not exists expires_at timestamptz;
update public.ads set expires_at = now() + public.ad_ttl() where expires_at is null;   -- 기존 글 유예: 적용 시점부터 10일
alter table public.ads alter column expires_at set default now() + public.ad_ttl();
alter table public.ads alter column expires_at set not null;
create index if not exists ads_expires_idx on public.ads (expires_at);

-- 등록 시 클라이언트 값과 무관하게 서버가 고정
create or replace function public._ads_set_expiry() returns trigger language plpgsql as $$
begin
  new.expires_at := now() + public.ad_ttl();
  return new;
end $$;
drop trigger if exists ads_set_expiry on public.ads;
create trigger ads_set_expiry before insert on public.ads
  for each row execute function public._ads_set_expiry();

-- 3) 만료 글 상호작용 차단 (댓글·추천 등록). 작성자 본인은 허용
create or replace function public._block_expired_interaction() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_exp timestamptz; v_author uuid; v_actor uuid;
begin
  select expires_at, author_id into v_exp, v_author from ads where id = new.ad_id;
  v_actor := coalesce(to_jsonb(new) ->> 'author_id', to_jsonb(new) ->> 'user_id')::uuid;
  if v_exp is not null and v_exp <= now() and v_actor is distinct from v_author then
    raise exception 'ad_expired' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists ad_comments_expired_guard on public.ad_comments;
create trigger ad_comments_expired_guard before insert on public.ad_comments
  for each row execute function public._block_expired_interaction();
drop trigger if exists ad_likes_expired_guard on public.ad_likes;
create trigger ad_likes_expired_guard before insert on public.ad_likes
  for each row execute function public._block_expired_interaction();

-- 4) 끌올: expires_at 연장 추가 (0012 bump_ad 교체). 광고 행 잠금 → 쿨다운 → -150 차감 → bumped_at·expires_at 갱신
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
  update public.ads set bumped_at = v_now, expires_at = v_now + public.ad_ttl() where id = p_ad_id;  -- 만료 글도 재노출
  return jsonb_build_object('ok', true, 'bumped_at', v_now, 'expires_at', v_now + public.ad_ttl());
end $$;

-- 5) 읽기 보상: 만료 글 제외 (0012 read_start / read_claim 교체)
create or replace function public.read_start(p_ad_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if v_uid is null then raise exception 'auth' using errcode = '42501'; end if;
  if not exists (select 1 from ads where id = p_ad_id and status = 'active'
                 and expires_at > now() and author_id <> v_uid) then
    return jsonb_build_object('ok', false);
  end if;
  insert into read_sessions (user_id, ad_id, kst_date) values (v_uid, p_ad_id, v_today) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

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
  if not exists (select 1 from ads where id = p_ad_id and status = 'active'
                 and expires_at > now() and author_id <> v_uid) then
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

-- 6) 정리: 만료 후 30일 경과분 완전 삭제 (service_role 전용; Worker 크론이 호출)
create table if not exists public.purge_queue (
  id         bigint generated always as identity primary key,
  bucket     text not null default 'ad-images',
  path       text not null,
  created_at timestamptz not null default now()
);
alter table public.purge_queue enable row level security;
revoke all on public.purge_queue from anon, authenticated;

create or replace function public.purge_expired_ads(p_limit int default 500) returns int
language plpgsql security definer set search_path = public as $$
declare v_ids uuid[];
begin
  with c as (
    select id from ads where expires_at < now() - interval '30 days'
    order by expires_at limit p_limit for update skip locked)   -- 동시 끌올과 경합 시 건너뜀
  select array_agg(id) into v_ids from c;
  if v_ids is null then return 0; end if;
  insert into purge_queue (path)
    select p from ad_images i, unnest(array[i.path, i.thumb_path]) as p
    where i.ad_id = any (v_ids) and p is not null;
  delete from ads where id = any (v_ids);                      -- 댓글·추천·읽기세션·알림·사진행은 FK 로 함께 삭제
  return array_length(v_ids, 1);
end $$;
revoke all on function public.purge_expired_ads(int) from public, anon, authenticated;
grant execute on function public.purge_expired_ads(int) to service_role;
grant execute on function public.run_point_maintenance() to service_role;   -- Worker 크론에서 함께 호출 (pg_cron 불필요)
