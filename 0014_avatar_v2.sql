-- 0014_avatar_v2.sql : 새 아바타(21글자 코드) 저장 허용
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 기존 데이터는 바뀌지 않습니다.
-- 저장 모양: avatar_config = {"renderer":"modu-avatar-v2","version":2,"code":"v1_xxxxxxxxxxxxxxxxxx"}
-- 0005 의 검증 규칙(JSON 객체, 1000자 이하, 허용 키만)에 'code' 키와 코드 형식 검사를 추가합니다.
-- (예전 아바타의 키도 그대로 허용해서 기존 저장값은 계속 유효)
alter table public.profiles drop constraint if exists profiles_avatar_config_valid;
alter table public.profiles
  add constraint profiles_avatar_config_valid
  check (
    jsonb_typeof(avatar_config) = 'object'
    and octet_length(avatar_config::text) <= 1000
    and (avatar_config - array['skin','hair','outfit','eyes','mouth','accessory',
                               'blush','gender','version','renderer','code']) = '{}'::jsonb
    and (not (avatar_config ? 'code') or (avatar_config ->> 'code') ~ '^v1_[0-9a-z]{18}$')
  );
