-- =====================================================================
-- 0009_notifications_and_sale.sql : 알림 + "할인이벤트" 카테고리
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 내용 : 1) 카테고리 9번 "할인이벤트" 추가 (기존 1~8번과 이름은 그대로)
--        2) 프로필에 알림 설정 칸 3개 추가 (댓글 / 공유 / 좋아요, 기본값은 모두 켬)
--        3) 알림 표(notifications) 만들기 : 내 글에 댓글·좋아요·공유가 생기면 글쓴이에게 알림이 쌓입니다.
--           알림은 서버(트리거·함수)만 만들 수 있고, 사람은 자기 알림만 읽고 "읽음" 표시만 할 수 있습니다.
-- 기존 데이터는 지워지거나 바뀌지 않습니다.
-- =====================================================================

-- 1) 카테고리: 할인이벤트 (번호 9) -------------------------------------
insert into public.categories (id, slug, label, sort_order)
values (9, 'sale', '할인이벤트', 9)
on conflict (id) do nothing;

-- 2) 프로필 알림 설정 ---------------------------------------------------
alter table public.profiles add column if not exists notify_comment boolean not null default true;
alter table public.profiles add column if not exists notify_like    boolean not null default true;
alter table public.profiles add column if not exists notify_share   boolean not null default true;
grant update (notify_comment, notify_like, notify_share) on public.profiles to authenticated;

-- 3) 알림 표 -------------------------------------------------------------
create table if not exists public.notifications (
  id             bigint generated always as identity primary key,
  user_id        uuid not null references public.profiles (id) on delete cascade,  -- 알림 받는 사람(글쓴이)
  actor_id       uuid references public.profiles (id) on delete set null,          -- 댓글·좋아요·공유한 사람
  ad_id          uuid references public.ads (id) on delete cascade,
  kind           text not null check (kind in ('comment', 'like', 'share')),
  ad_title       text not null default '',
  actor_nickname text not null default '',
  snippet        text not null default '',
  created_at     timestamptz not null default now(),
  read_at        timestamptz
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;
revoke all on table public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated using (user_id = auth.uid());

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists notifications_delete_own on public.notifications;
create policy notifications_delete_own on public.notifications
  for delete to authenticated using (user_id = auth.uid());

-- 4) 좋아요 → 알림 -------------------------------------------------------
-- (알림을 만들다 문제가 생겨도 좋아요 자체는 항상 성공하도록 감쌉니다)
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
begin
  begin
    select author_id, title into v_author, v_title from public.ads where id = new.ad_id;
    if v_author is null or v_author = new.user_id then return new; end if;

    select notify_like into v_allow from public.profiles where id = v_author;
    if coalesce(v_allow, true) is not true then return new; end if;

    -- 같은 사람이 같은 글에 좋아요를 반복해서 눌러도 알림은 한 번만
    if exists (
      select 1 from public.notifications
      where user_id = v_author and actor_id = new.user_id and ad_id = new.ad_id and kind = 'like'
    ) then
      return new;
    end if;

    select nickname into v_nick from public.profiles where id = new.user_id;
    insert into public.notifications (user_id, actor_id, ad_id, kind, ad_title, actor_nickname)
    values (v_author, new.user_id, new.ad_id, 'like', coalesce(v_title, ''), coalesce(v_nick, ''));
  exception when others then
    null;
  end;
  return new;
end;
$$;

drop trigger if exists ad_likes_notify on public.ad_likes;
create trigger ad_likes_notify after insert on public.ad_likes
  for each row execute function public.notify_on_like();

-- 5) 댓글 → 알림 ---------------------------------------------------------
create or replace function public.notify_on_comment()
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
begin
  begin
    select author_id, title into v_author, v_title from public.ads where id = new.ad_id;
    if v_author is null or v_author = new.author_id then return new; end if;

    select notify_comment into v_allow from public.profiles where id = v_author;
    if coalesce(v_allow, true) is not true then return new; end if;

    select nickname into v_nick from public.profiles where id = new.author_id;
    insert into public.notifications (user_id, actor_id, ad_id, kind, ad_title, actor_nickname, snippet)
    values (v_author, new.author_id, new.ad_id, 'comment', coalesce(v_title, ''), coalesce(v_nick, ''), left(new.body, 60));
  exception when others then
    null;
  end;
  return new;
end;
$$;

drop trigger if exists ad_comments_notify on public.ad_comments;
create trigger ad_comments_notify after insert on public.ad_comments
  for each row execute function public.notify_on_comment();

-- 6) 공유 → 알림 (앱에서 공유 버튼을 누르면 이 함수를 부릅니다) ------------------
create or replace function public.log_ad_share(p_ad_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_author uuid;
  v_title  text;
  v_allow  boolean;
  v_nick   text;
begin
  if v_uid is null then return; end if;
  select author_id, title into v_author, v_title from public.ads where id = p_ad_id and status = 'active';
  if v_author is null or v_author = v_uid then return; end if;

  select notify_share into v_allow from public.profiles where id = v_author;
  if coalesce(v_allow, true) is not true then return; end if;

  -- 같은 사람이 같은 글을 하루에 여러 번 공유해도 알림은 한 번만
  if exists (
    select 1 from public.notifications
    where user_id = v_author and actor_id = v_uid and ad_id = p_ad_id and kind = 'share'
      and created_at > now() - interval '1 day'
  ) then
    return;
  end if;

  select nickname into v_nick from public.profiles where id = v_uid;
  insert into public.notifications (user_id, actor_id, ad_id, kind, ad_title, actor_nickname)
  values (v_author, v_uid, p_ad_id, 'share', coalesce(v_title, ''), coalesce(v_nick, ''));
end;
$$;

revoke all on function public.log_ad_share(uuid) from public, anon;
grant execute on function public.log_ad_share(uuid) to authenticated;
