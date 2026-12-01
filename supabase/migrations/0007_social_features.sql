-- =====================================================================
-- 0007_social_features.sql : 추천(하트)·댓글·조회수·인기 검색어 + 카테고리 이름 변경
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 보안 원칙
--   - 추천·댓글은 본인 이름으로만 쓰고 지울 수 있음 (RLS)
--   - 추천 수·댓글 수·조회수는 사용자가 직접 바꿀 수 없고, 서버 함수/트리거만 바꿈
-- =====================================================================

-- 1) 광고에 집계 칸 추가 -------------------------------------------------
alter table public.ads
  add column if not exists like_count    integer not null default 0 check (like_count >= 0),
  add column if not exists view_count    integer not null default 0 check (view_count >= 0),
  add column if not exists comment_count integer not null default 0 check (comment_count >= 0);

create index if not exists ads_popular_idx
  on public.ads (like_count desc, view_count desc, created_at desc) where status = 'active';
create index if not exists ads_lat_lng_idx
  on public.ads (lat, lng) where status = 'active' and lat is not null;

-- 2) 추천(하트) ------------------------------------------------------------
create table if not exists public.ad_likes (
  ad_id      uuid not null references public.ads (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ad_id, user_id)
);
create index if not exists ad_likes_user_idx on public.ad_likes (user_id, created_at desc);

-- 3) 댓글 --------------------------------------------------------------------
create table if not exists public.ad_comments (
  id         uuid primary key default gen_random_uuid(),
  ad_id      uuid not null references public.ads (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists ad_comments_ad_idx on public.ad_comments (ad_id, created_at);

-- 4) 추천 수·댓글 수를 자동으로 맞추는 트리거 (사용자가 직접 바꿀 수 없음) -------
create or replace function public.bump_like_count()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.ads set like_count = like_count + 1 where id = new.ad_id;
  elsif tg_op = 'DELETE' then
    update public.ads set like_count = greatest(like_count - 1, 0) where id = old.ad_id;
  end if;
  return null;
end;
$$;

create or replace function public.bump_comment_count()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.ads set comment_count = comment_count + 1 where id = new.ad_id;
  elsif tg_op = 'DELETE' then
    update public.ads set comment_count = greatest(comment_count - 1, 0) where id = old.ad_id;
  end if;
  return null;
end;
$$;

drop trigger if exists ad_likes_count on public.ad_likes;
create trigger ad_likes_count after insert or delete on public.ad_likes
  for each row execute function public.bump_like_count();

drop trigger if exists ad_comments_count on public.ad_comments;
create trigger ad_comments_count after insert or delete on public.ad_comments
  for each row execute function public.bump_comment_count();

-- 5) 보안 규칙(RLS) ----------------------------------------------------------
alter table public.ad_likes    enable row level security;
alter table public.ad_comments enable row level security;

-- 추천: 내 추천만 보고, 내 이름으로만 추가·삭제
revoke all on table public.ad_likes from anon, authenticated;
grant select, insert, delete on public.ad_likes to authenticated;

drop policy if exists ad_likes_select_own on public.ad_likes;
create policy ad_likes_select_own on public.ad_likes
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists ad_likes_insert_own on public.ad_likes;
create policy ad_likes_insert_own on public.ad_likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select public.is_active_user())
    and exists (select 1 from public.ads a where a.id = ad_likes.ad_id)
  );

drop policy if exists ad_likes_delete_own on public.ad_likes;
create policy ad_likes_delete_own on public.ad_likes
  for delete to authenticated using (user_id = (select auth.uid()));

-- 댓글: 보이는 광고의 댓글은 누구나 읽기, 쓰기는 내 이름으로만,
--       삭제는 댓글 작성자 본인 또는 그 광고의 작성자
revoke all on table public.ad_comments from anon, authenticated;
grant select on public.ad_comments to anon, authenticated;
grant insert (ad_id, author_id, body) on public.ad_comments to authenticated;
grant delete on public.ad_comments to authenticated;

drop policy if exists ad_comments_select_visible on public.ad_comments;
create policy ad_comments_select_visible on public.ad_comments
  for select to anon, authenticated
  using (exists (select 1 from public.ads a where a.id = ad_comments.ad_id));

drop policy if exists ad_comments_insert_own on public.ad_comments;
create policy ad_comments_insert_own on public.ad_comments
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select public.is_active_user())
    and exists (select 1 from public.ads a where a.id = ad_comments.ad_id)
  );

drop policy if exists ad_comments_delete_own_or_ad_owner on public.ad_comments;
create policy ad_comments_delete_own_or_ad_owner on public.ad_comments
  for delete to authenticated
  using (
    author_id = (select auth.uid())
    or exists (
      select 1 from public.ads a
      where a.id = ad_comments.ad_id and a.author_id = (select auth.uid())
    )
  );

-- 6) 조회수: 서버 함수로만 1씩 올림 (앱이 광고당 한 번만 호출) -----------------------
create or replace function public.increment_ad_view(p_ad_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.ads set view_count = view_count + 1
  where id = p_ad_id and status = 'active';
$$;
revoke all on function public.increment_ad_view(uuid) from public;
grant execute on function public.increment_ad_view(uuid) to anon, authenticated;

-- 7) 인기 검색어: 검색어 횟수를 서버 함수로만 기록·조회 ---------------------------------
create table if not exists public.search_terms (
  term         text primary key check (char_length(term) between 2 and 20),
  search_count integer not null default 1,
  updated_at   timestamptz not null default now()
);
alter table public.search_terms enable row level security;
revoke all on table public.search_terms from anon, authenticated;  -- 표에 직접 접근 불가

create or replace function public.log_search(p_term text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  t text := lower(btrim(coalesce(p_term, '')));
begin
  if (select auth.uid()) is null then return; end if;           -- 로그인한 사람만 기록
  if char_length(t) < 2 or char_length(t) > 20 then return; end if;
  insert into public.search_terms (term) values (t)
  on conflict (term) do update
    set search_count = public.search_terms.search_count + 1, updated_at = now();
end;
$$;
revoke all on function public.log_search(text) from public, anon;
grant execute on function public.log_search(text) to authenticated;

create or replace function public.popular_searches(p_limit integer default 10)
returns table (term text, search_count integer)
language sql stable security definer set search_path = '' as $$
  select s.term, s.search_count
  from public.search_terms s
  order by s.search_count desc, s.updated_at desc
  limit least(greatest(p_limit, 1), 20);
$$;
revoke all on function public.popular_searches(integer) from public;
grant execute on function public.popular_searches(integer) to anon, authenticated;

-- 8) 카테고리 이름 (새 디자인에 맞춤. 번호와 내부 이름은 그대로 두고 표시 이름만 바꿈) ----
update public.categories set label = case id
  when 1 then '동네가게' when 2 then '중고거래' when 3 then '모임·행사' when 4 then '부동산'
  when 5 then '일자리'   when 6 then '서비스'   when 7 then '취미·재능' when 8 then '기타'
end
where id between 1 and 8;
