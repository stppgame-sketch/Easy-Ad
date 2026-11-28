import { supabase } from '../../lib/supabase';
import type { RegionPick } from '../../types/region';

// 지역 목록은 거의 바뀌지 않으므로 한 번 받으면 기기에 저장해 두고 다시 요청하지 않습니다.
// (데이터가 바뀌면 CACHE_PREFIX 의 v1 을 v2 로 올립니다.)
const CACHE_PREFIX = 'modu-ad:regions:v1:';
const memory = new Map<string, RegionPick[]>();

function readStored(key: string): RegionPick[] | null {
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RegionPick[]) : null;
  } catch {
    return null;
  }
}

function writeStored(key: string, list: RegionPick[]): void {
  try {
    window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(list));
  } catch {
    // 저장 공간이 없어도 앱은 계속 동작합니다.
  }
}

// 한 단계 아래 지역 목록을 가져옵니다.
// parentCode 가 null 이면 시도 목록, 아니면 그 지역의 하위 목록입니다.
// 실패하면 null 을 돌려줍니다.
export async function fetchRegions(
  parentCode: string | null,
): Promise<RegionPick[] | null> {
  const key = parentCode ?? 'root';

  const cached = memory.get(key) ?? readStored(key);
  if (cached && cached.length > 0) {
    memory.set(key, cached);
    return cached;
  }

  if (!supabase) return null;

  // 필요한 항목(code, name)만 요청합니다.
  const base = supabase.from('regions').select('code, name');
  const filtered =
    parentCode === null ? base.eq('level', 1) : base.eq('parent_code', parentCode);
  const { data, error } = await filtered.order('code');
  if (error || !data) return null;

  const list: RegionPick[] = data.map((row) => ({
    code: String(row.code),
    name: String(row.name),
  }));
  if (list.length > 0) {
    memory.set(key, list);
    writeStored(key, list);
  }
  return list;
}
