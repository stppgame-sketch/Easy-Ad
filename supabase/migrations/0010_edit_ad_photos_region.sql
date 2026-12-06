-- =====================================================================
-- 0010_edit_ad_photos_region.sql : 내가 쓴 글의 사진 수정(추가·삭제·순서 바꾸기) + 지역 수정
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 내용 : 1) replace_ad_images : 광고의 사진 목록을 "한 번에, 전부 성공하거나 전부 취소"로 바꿉니다.
--           (사진 순서 바꾸기·삭제·추가를 안전하게 처리. 내 글이 아니면 거부됩니다.)
--        2) update_ad_region : 광고의 지역을 바꿉니다. 시/도 → 시/군/구 → 읍/면/동이 서로 맞는지
--           서버가 확인하고, 내 글이 아니거나 정지된 계정이면 거부합니다.
--           (지역 칸 자체를 직접 고칠 수 있게 열지는 않습니다. 엉뚱한 조합을 막기 위해서입니다)
-- 기존 데이터는 지워지거나 바뀌지 않습니다.
-- =====================================================================

-- 1) 사진 목록 통째로 바꾸기 ---------------------------------------------
-- 권한은 호출한 사람 기준(security invoker)이라, 기존 사진 규칙(본인 글·본인 폴더 사진만)이 그대로 적용됩니다.
create or replace function public.replace_ad_images(p_ad_id uuid, p_items jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 5 then
    raise exception 'invalid photo list' using errcode = '22023';
  end if;

  delete from public.ad_images where ad_id = p_ad_id;

  insert into public.ad_images (ad_id, path, thumb_path, sort_order)
  select
    p_ad_id,
    e.value ->> 'path',
    nullif(e.value ->> 'thumb_path', ''),
    (e.ordinality - 1)::smallint
  from jsonb_array_elements(p_items) with ordinality as e(value, ordinality);
end;
$$;

revoke all on function public.replace_ad_images(uuid, jsonb) from public, anon;
grant execute on function public.replace_ad_images(uuid, jsonb) to authenticated;

-- 2) 광고 지역 바꾸기 ---------------------------------------------------
create or replace function public.update_ad_region(
  p_ad_id uuid,
  p_sido text,
  p_sigungu text,
  p_dong text,
  p_name text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
begin
  select author_id into v_author from public.ads where id = p_ad_id;
  if v_author is null or v_author is distinct from auth.uid() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not coalesce((select public.is_active_user()), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  -- 지역을 비우면(전국) 아래 코드는 모두 비웁니다.
  if p_sido is null then
    p_sigungu := null;
    p_dong := null;
  else
    if not exists (select 1 from public.regions where code = p_sido and level = 1) then
      raise exception 'invalid region' using errcode = '23503';
    end if;
    if p_sigungu is null then
      p_dong := null;
    elsif not exists (
      select 1 from public.regions where code = p_sigungu and level = 2 and parent_code = p_sido
    ) then
      raise exception 'invalid region' using errcode = '23503';
    end if;
    if p_dong is not null and not exists (
      select 1 from public.regions where code = p_dong and level = 3 and parent_code = p_sigungu
    ) then
      raise exception 'invalid region' using errcode = '23503';
    end if;
  end if;

  update public.ads
  set sido_code    = p_sido,
      sigungu_code = p_sigungu,
      region_code  = coalesce(p_dong, p_sigungu, p_sido),
      region_name  = left(coalesce(nullif(btrim(p_name), ''), '전국'), 60)
  where id = p_ad_id;
end;
$$;

revoke all on function public.update_ad_region(uuid, text, text, text, text) from public, anon;
grant execute on function public.update_ad_region(uuid, text, text, text, text) to authenticated;
