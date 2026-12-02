import { supabase } from '../../lib/supabase';
import { parseRegionSelection } from '../region/regionParse';
import type { MyProfile, ProfileUpdate } from '../../types/profile';
import type { RegionSelection } from '../../types/region';

const BASE_COLUMNS = 'nickname, name, interests, avatar_config';

// 내 프로필 읽기 (필요한 항목만 요청)
// 관심 지역 칸(interest_region)은 SQL 0008 을 실행한 뒤에만 있습니다.
// 아직 없으면 그 칸 없이 다시 읽어서, 프로필 화면이 멈추지 않게 합니다.
export async function fetchMyProfile(userId: string): Promise<MyProfile | null> {
  if (!supabase) return null;

  let result = await supabase
    .from('profiles')
    .select(`${BASE_COLUMNS}, interest_region`)
    .eq('id', userId)
    .maybeSingle();
  if (result.error?.code === '42703') {
    result = await supabase.from('profiles').select(BASE_COLUMNS).eq('id', userId).maybeSingle();
  }

  const { data, error } = result;
  if (error || !data) return null;
  return {
    nickname: data.nickname,
    name: data.name ?? '',
    interests: data.interests ?? [],
    interestRegion: parseRegionSelection(data.interest_region),
    avatarConfig: data.avatar_config,
  };
}

// 내 관심 지역만 읽기 (앱을 열 때 자동으로 그 지역 광고를 보여주기 위해). 없거나 실패하면 null
export async function fetchInterestRegion(userId: string): Promise<RegionSelection | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('interest_region')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return parseRegionSelection(data.interest_region);
}

// 내 프로필 저장. 문제가 있을 때만 안내 문구를 돌려줍니다. (성공하면 null)
export async function updateMyProfile(
  userId: string,
  changes: ProfileUpdate,
): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  if (Object.keys(changes).length === 0) return null; // 바뀐 게 없으면 요청하지 않음

  const { interestRegion, ...rest } = changes;
  const payload: Record<string, unknown> = { ...rest };
  if (interestRegion !== undefined) payload.interest_region = interestRegion;

  const { error } = await supabase.from('profiles').update(payload).eq('id', userId);

  if (!error) return null;
  if (error.code === '23505') return '이미 사용 중인 닉네임이에요.';
  if (error.code === '23514') return '입력한 내용이 규칙에 맞지 않아요.';
  if (error.message.includes('interest_region')) {
    return '관심 지역을 저장하려면 먼저 DB 설정(SQL 0008)을 실행해야 해요.';
  }
  return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
}
