-- 0017_attendance_likes_bump.sql : 끌올 150P / 출석 상태 조회 / 좋아요 알림 묶음
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 선행: 0009, 0012~0016.

-- 1) 끌어올리기 -150P (24시간 1회 제한은 bump_ad 가 이미 적용)
update public.point_rules set value = 150 where key = 'bump_cost';

-- 2) 출석 상태 조회 (포인트 지급 없음) — 홈의 출석체크 버튼 표시용
create or replace function public.attendance_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'Asia/Seoul')::date;
        v_last date; v_streak int;
begin
  if v_uid is null then return jsonb_build_object('checked_today', false, 'streak', 0); end if;
  select last_date, streak into v_last, v_streak from login_streaks where user_id = v_uid;
  return jsonb_build_object(
    'checked_today', coalesce(v_last = v_today, false),
    'streak', case when coalesce(v_last = v_today, false) or coalesce(v_last = v_today - 1, false)
                   then coalesce(v_streak, 0) else 0 end);
end $$;
revoke all on function public.attendance_status() from public, anon;
grant execute on function public.attendance_status() to authenticated;

-- 3) 좋아요 알림 묶음: 아직 읽지 않은 같은 글의 좋아요 알림이 있으면 새 알림을 만들지 않고
--    그 알림의 인원수만 늘립니다. (같은 사람이 취소·재클릭해도 한 번만 셉니다)
alter table public.notifications add column if not exists merged_count int not null default 1;
alter table public.notifications add column if not exists actor_ids uuid[] not null default '{}';

create or replace function public.notify_on_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
  v_title  text;
  v_allow  boolean;
  v_nick   text;
  v_nid    bigint;
begin
  begin
    select author_id, title into v_author, v_title from public.ads where id = new.ad_id;
    if v_author is null or v_author = new.user_id then return new; end if;

    select notify_like into v_allow from public.profiles where id = v_author;
    if coalesce(v_allow, true) is not true then return new; end if;

    -- 이미 센 사람이면 건너뜀
    if exists (
      select 1 from public.notifications
      where user_id = v_author and ad_id = new.ad_id and kind = 'like'
        and (actor_id = new.user_id or new.user_id = any(actor_ids))
    ) then
      return new;
    end if;

    -- 안 읽은 묶음 알림이 있으면 인원만 늘리고 맨 위로 올림
    select id into v_nid from public.notifications
      where user_id = v_author and ad_id = new.ad_id and kind = 'like' and read_at is null
      order by created_at desc limit 1 for update;

    if v_nid is not null then
      update public.notifications
         set merged_count = merged_count + 1,
             actor_ids = actor_ids || new.user_id,
             created_at = now()
       where id = v_nid;
    else
      select nickname into v_nick from public.profiles where id = new.user_id;
      insert into public.notifications (user_id, actor_id, ad_id, kind, ad_title, actor_nickname, actor_ids)
      values (v_author, new.user_id, new.ad_id, 'like', coalesce(v_title, ''), coalesce(v_nick, ''), array[new.user_id]);
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;
