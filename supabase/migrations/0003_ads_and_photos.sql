-- =====================================================================
-- 0003_ads_and_photos.sql : 광고 등록 + 사진 저장소
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 내용
--   1) ads 표에 지역 이름·지역 코드·연락처 칸 추가, 목록 색인(인덱스) 추가
--   2) 작성자가 새 칸을 쓰고 수정할 수 있도록 권한 추가
--   3) 사진 정보 표(ad_images)의 쓰기 규칙 강화 (본인 폴더의 사진만 연결 가능)
--   4) 사진 저장소(bucket) 생성: 1MB 이하, WebP/JPEG 만 허용
--   5) 사진 파일 쓰기 규칙: 본인 폴더(내 회원번호/...)에만 올리기·수정·삭제 가능
-- =====================================================================

-- 1) ads 새 칸 ----------------------------------------------------------
alter table public.ads
  add column if not exists region_name  text check (char_length(region_name) <= 60),
  add column if not exists sido_code    text references public.regions (code),
  add column if not exists sigungu_code text references public.regions (code),
  add column if not exists contact      text check (char_length(contact) <= 100);

-- 새 광고는 시도·시군구·세부 지역이 모두 있어야 합니다. (이미 있는 광고에는 적용하지 않음)
alter table public.ads drop constraint if exists ads_region_required;
alter table public.ads
  add constraint ads_region_required
  check (sido_code is not null and sigungu_code is not null and region_code is not null)
  not valid;

-- 목록을 빠르게 불러오기 위한 색인
create index if not exists ads_created_idx
  on public.ads (created_at desc, id desc) where status = 'active';
create index if not exists ads_sido_created_idx
  on public.ads (sido_code, created_at desc, id desc) where status = 'active';
create index if not exists ads_sigungu_created_idx
  on public.ads (sigungu_code, created_at desc, id desc) where status = 'active';

-- 2) 권한: 작성자는 새 칸도 쓰고 수정할 수 있음 (status 등 관리용 칸은 여전히 불가)
grant insert (author_id, type, category_id, region_code, sido_code, sigungu_code,
              region_name, title, body, contact, lat, lng, address_text)
  on public.ads to authenticated;
grant update (type, category_id, title, body, contact, lat, lng, address_text)
  on public.ads to authenticated;

-- 3) ad_images: 광고 작성자 본인 + 본인 폴더의 사진 경로만 연결 가능
drop policy if exists ad_images_insert_own on public.ad_images;
create policy ad_images_insert_own on public.ad_images
  for insert to authenticated
  with check (
    exists (
      select 1 from public.ads a
      where a.id = ad_images.ad_id and a.author_id = (select auth.uid())
    )
    and ad_images.path like (select auth.uid())::text || '/%'
    and (ad_images.thumb_path is null
         or ad_images.thumb_path like (select auth.uid())::text || '/%')
  );

-- 4) 사진 저장소 (공개 읽기, 업로드 규칙은 아래 5번)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ad-images', 'ad-images', true, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 5) 사진 파일 규칙: 첫 폴더 이름이 내 회원번호일 때만 허용
drop policy if exists ad_images_files_insert on storage.objects;
create policy ad_images_files_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'ad-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists ad_images_files_update on storage.objects;
create policy ad_images_files_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'ad-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists ad_images_files_delete on storage.objects;
create policy ad_images_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'ad-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 6) 광고의 지역(region_code)은 등록 후 수정할 수 없도록 권한 회수
--    (지역을 바꾸려면 광고를 새로 올립니다. 시도·시군구 코드와 어긋나는 것을 막기 위함)
revoke update (region_code) on public.ads from authenticated;
