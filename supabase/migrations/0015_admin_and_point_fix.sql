-- 0015_admin_and_point_fix.sql : 관리자 삭제 권한 + 기존 가입자 포인트 지급
-- 실행: Supabase SQL Editor, 1회 (여러 번 실행해도 안전). 선행: 0001~0014.
-- 주의: 관리자 계정(stppgame@gmail.com)이 앱에 구글로 한 번 이상 로그인한 뒤에 실행하세요.

-- 1) 관리자 지정 (role 칸은 앱에서 바꿀 수 없고, 여기 SQL 로만 바꿀 수 있습니다)
update public.profiles
   set role = 'admin'
 where id in (select id from auth.users where lower(email) = 'stppgame@gmail.com');

-- 2) 관리자는 남의 광고·댓글·사진 파일을 삭제할 수 있음 (is_admin() 은 0001 에 이미 있음)
drop policy if exists ads_delete_admin on public.ads;
create policy ads_delete_admin on public.ads
  for delete to authenticated
  using ((select public.is_admin()));

drop policy if exists ad_comments_delete_admin on public.ad_comments;
create policy ad_comments_delete_admin on public.ad_comments
  for delete to authenticated
  using ((select public.is_admin()));

drop policy if exists ad_images_files_delete_admin on storage.objects;
create policy ad_images_files_delete_admin on storage.objects
  for delete to authenticated
  using (bucket_id = 'ad-images' and (select public.is_admin()));

-- 3) 0012 실행 전에 가입한 계정에 가입 포인트 +300 소급 지급 (이미 받은 계정은 건너뜀)
select public._pt_grant(id, 300, 'signup', 'signup') from public.profiles;

-- 4) 확인용: 관리자 1명이 보여야 합니다. 0건이면 아직 그 이메일로 로그인한 적이 없는 것입니다.
select p.id, p.nickname, p.role from public.profiles p
  join auth.users u on u.id = p.id
 where lower(u.email) = 'stppgame@gmail.com';
