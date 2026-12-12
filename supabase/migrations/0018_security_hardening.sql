-- 0018_security_hardening.sql : 보안 강화
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 선행: 0001~0017.

-- 1) 댓글: 남이 쓴 댓글을 고치거나 지울 수 없게 막음
--    - 수정: 원래 권한·정책이 없어 불가능하지만, 혹시 모를 권한을 명시적으로 회수
--    - 삭제: 작성자 본인만 가능 (광고 주인도 남의 댓글은 못 지움). 관리자 삭제는 0015 의 별도 정책이 처리
revoke update on public.ad_comments from anon, authenticated;

drop policy if exists ad_comments_delete_own_or_ad_owner on public.ad_comments;
drop policy if exists ad_comments_delete_own on public.ad_comments;
create policy ad_comments_delete_own on public.ad_comments
  for delete to authenticated
  using (author_id = (select auth.uid()));

-- 2) 앞으로 만들 함수는 로그인하지 않은 사람(anon)이 실행하지 못하게 기본값 변경
--    (필요한 함수는 만들 때 grant execute 를 직접 적습니다)
alter default privileges in schema public revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon;

-- 3) 로그인하지 않은 사람은 표에 쓰기 불가 (읽기 전용 표만 허용되어 있는지 재확인용)
revoke insert, update, delete, truncate on public.ads          from anon;
revoke insert, update, delete, truncate on public.ad_images    from anon;
revoke insert, update, delete, truncate on public.ad_comments  from anon;
revoke insert, update, delete, truncate on public.ad_likes     from anon;
revoke insert, update, delete, truncate on public.profiles     from anon;
revoke insert, update, delete, truncate on public.notifications from anon;
