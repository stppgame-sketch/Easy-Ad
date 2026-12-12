-- 0019_moderation_and_account.sql : 신고(광고·댓글) / 차단 / 관리자 처리 / 회원 탈퇴
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 선행: 0015, 0018.

-- 1) 신고 표 확장: 댓글 신고, 신고 당시 내용 보관, 처리 기록 --------------------------
alter table public.reports add column if not exists comment_id     uuid references public.ad_comments (id) on delete cascade;
alter table public.reports add column if not exists target_user_id uuid references public.profiles (id) on delete set null;
alter table public.reports add column if not exists snapshot       text;
alter table public.reports add column if not exists handled_by     uuid references public.profiles (id) on delete set null;
alter table public.reports add column if not exists handled_at     timestamptz;

alter table public.reports drop constraint if exists reports_reporter_id_ad_id_key;
create unique index if not exists reports_once
  on public.reports (reporter_id, ad_id, coalesce(comment_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists reports_status_idx on public.reports (status, created_at desc);

-- 신고는 서버 함수로만 접수 (내용 보관·하루 20건 제한)
revoke insert on public.reports from authenticated;

create or replace function public.report_content(p_ad_id uuid, p_comment_id uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_ad_author uuid; v_title text; v_target uuid; v_snap text; v_c record; v_reason text;
begin
  if v_uid is null or not coalesce((select public.is_active_user()), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  v_reason := btrim(coalesce(p_reason, ''));
  if char_length(v_reason) < 2 or char_length(v_reason) > 500 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_reason');
  end if;
  select author_id, title into v_ad_author, v_title from ads where id = p_ad_id;
  if v_ad_author is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if p_comment_id is null then
    v_target := v_ad_author; v_snap := left(v_title, 200);
  else
    select author_id, body into v_c from ad_comments where id = p_comment_id and ad_id = p_ad_id;
    if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
    v_target := v_c.author_id; v_snap := left(v_c.body, 200);
  end if;
  if v_target = v_uid then return jsonb_build_object('ok', false, 'reason', 'own'); end if;
  if (select count(*) from reports where reporter_id = v_uid and created_at > now() - interval '1 day') >= 20 then
    return jsonb_build_object('ok', false, 'reason', 'too_many');
  end if;
  insert into reports (reporter_id, ad_id, comment_id, target_user_id, snapshot, reason)
  values (v_uid, p_ad_id, p_comment_id, v_target, v_snap, v_reason)
  on conflict do nothing;
  if not found then return jsonb_build_object('ok', false, 'reason', 'already'); end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.report_content(uuid, uuid, text) from public, anon;
grant execute on function public.report_content(uuid, uuid, text) to authenticated;

-- 2) 차단: 차단한 사람의 광고·댓글은 내 화면에서 보이지 않음 (제한 정책 = 기존 정책에 "그리고"로 겹침)
drop policy if exists ads_hide_blocked on public.ads;
create policy ads_hide_blocked on public.ads
  as restrictive for select to authenticated
  using (not exists (
    select 1 from public.blocks b
    where b.blocker_id = (select auth.uid()) and b.blocked_id = ads.author_id));

drop policy if exists ad_comments_hide_blocked on public.ad_comments;
create policy ad_comments_hide_blocked on public.ad_comments
  as restrictive for select to authenticated
  using (not exists (
    select 1 from public.blocks b
    where b.blocker_id = (select auth.uid()) and b.blocked_id = ad_comments.author_id));

-- 3) 관리자 전용: 신고 목록 / 처리 ------------------------------------------------------
create or replace function public.admin_list_reports(p_status text default 'open', p_limit int default 50) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce((select public.is_admin()), false) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(t)) from (
      select r.id, r.created_at, r.reason, r.status, r.snapshot, r.ad_id, r.comment_id,
             (r.comment_id is not null) as is_comment,
             r.target_user_id, p.nickname as target_nickname, coalesce(p.is_banned, false) as target_banned,
             a.title as ad_title,
             (select count(*) from reports r2 where r2.target_user_id = r.target_user_id and r2.status = 'open') as open_against_user
      from reports r
      left join profiles p on p.id = r.target_user_id
      left join ads a on a.id = r.ad_id
      where r.status = p_status
      order by r.created_at desc
      limit least(greatest(p_limit, 1), 200)
    ) t), '[]'::jsonb);
end $$;
revoke all on function public.admin_list_reports(text, int) from public, anon;
grant execute on function public.admin_list_reports(text, int) to authenticated;

-- p_action: dismiss(문제 없음) / resolve(처리 완료) / remove(내용 삭제) / ban(작성자 정지 + 처리 완료)
create or replace function public.admin_handle_report(p_id bigint, p_action text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r record; v_admin uuid := auth.uid();
begin
  if not coalesce((select public.is_admin()), false) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into r from reports where id = p_id for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;

  if p_action = 'dismiss' then
    update reports set status = 'dismissed', handled_by = v_admin, handled_at = now() where id = p_id;
  elsif p_action = 'resolve' then
    update reports set status = 'resolved', handled_by = v_admin, handled_at = now() where id = p_id;
  elsif p_action = 'ban' then
    if r.target_user_id is null or exists (select 1 from profiles where id = r.target_user_id and role = 'admin') then
      return jsonb_build_object('ok', false, 'reason', 'not_allowed');
    end if;
    update profiles set is_banned = true where id = r.target_user_id;
    update reports set status = 'resolved', handled_by = v_admin, handled_at = now()
      where target_user_id = r.target_user_id and status = 'open';
  elsif p_action = 'remove' then
    if r.comment_id is not null then
      delete from ad_comments where id = r.comment_id;      -- 이 신고 행도 함께 사라짐
    else
      insert into purge_queue (path)
        select p from ad_images i, unnest(array[i.path, i.thumb_path]) as p
        where i.ad_id = r.ad_id and p is not null;
      delete from ads where id = r.ad_id;                   -- 댓글·사진행·신고도 함께 삭제, 파일은 크론이 지움
    end if;
  else
    return jsonb_build_object('ok', false, 'reason', 'bad_action');
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.admin_handle_report(bigint, text) from public, anon;
grant execute on function public.admin_handle_report(bigint, text) to authenticated;

-- 4) 회원 탈퇴: 내 데이터를 모두 삭제 (광고·사진·댓글·추천·알림·포인트·프로필·로그인 계정)
--    포인트 내역은 회원 연결만 끊어 익명으로 남음(0001 설계). 사진 파일은 매일 크론이 지움.
create or replace function public.delete_my_account() returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not allowed' using errcode = '42501'; end if;
  insert into purge_queue (path)
    select p from ad_images i join ads a on a.id = i.ad_id,
         unnest(array[i.path, i.thumb_path]) as p
    where a.author_id = v_uid and p is not null;
  delete from auth.users where id = v_uid;   -- profiles 이하 모든 데이터가 연쇄로 삭제됨
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
