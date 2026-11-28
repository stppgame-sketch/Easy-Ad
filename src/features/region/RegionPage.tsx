import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import type {
  RegionLevel,
  RegionPick,
  RegionSelection,
} from '../../types/region';
import { fetchRegions } from './regionApi';
import { regionLabel } from './regionLabel';
import { useRegion } from './RegionContext';
import styles from './RegionPage.module.css';

type ListState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: RegionPick[] };

const TAB_LABELS: Record<RegionLevel, string> = {
  1: '시/도',
  2: '시/군/구',
  3: '읍/면/동',
};

// parentCode: null 이면 시도, 문자열이면 그 지역의 하위 목록, undefined 이면 아직 불러오지 않음
// 상위 지역이 바뀌면 이전 목록이 잠깐 보이지 않도록, 목록이 어느 지역의 것인지(key)도 함께 기억합니다.
interface Loaded {
  key: string | null;
  state: ListState;
}

function useRegionList(parentCode: string | null | undefined): ListState {
  const [loaded, setLoaded] = useState<Loaded>({
    key: null,
    state: { status: 'loading' },
  });

  useEffect(() => {
    if (parentCode === undefined) return;
    let active = true;
    fetchRegions(parentCode).then((items) => {
      if (!active) return;
      setLoaded({
        key: parentCode ?? 'root',
        state: items ? { status: 'ready', items } : { status: 'error' },
      });
    });
    return () => {
      active = false;
    };
  }, [parentCode]);

  const key = parentCode === undefined ? null : (parentCode ?? 'root');
  if (key !== null && loaded.key === key) return loaded.state;
  return { status: 'loading' };
}

export default function RegionPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { selection, setSelection } = useRegion();

  const [sido, setSido] = useState<RegionPick | null>(selection?.sido ?? null);
  const [sigungu, setSigungu] = useState<RegionPick | null>(
    selection?.sigungu ?? null,
  );
  const [dong, setDong] = useState<RegionPick | null>(selection?.dong ?? null);
  const [tab, setTab] = useState<RegionLevel>(
    selection?.sigungu ? 3 : selection ? 2 : 1,
  );
  const [query, setQuery] = useState('');

  const sidoList = useRegionList(null);
  const sigunguList = useRegionList(sido ? sido.code : undefined);
  const dongList = useRegionList(sigungu ? sigungu.code : undefined);

  const current = tab === 1 ? sidoList : tab === 2 ? sigunguList : dongList;

  function changeTab(next: RegionLevel) {
    setTab(next);
    setQuery('');
  }

  function pickSido(item: RegionPick | null) {
    setSido(item);
    setSigungu(null);
    setDong(null);
    if (item) changeTab(2);
  }

  function pickSigungu(item: RegionPick | null) {
    setSigungu(item);
    setDong(null);
    if (item) changeTab(3);
  }

  function handleDone() {
    const next: RegionSelection | null = sido
      ? {
          sido,
          ...(sigungu ? { sigungu } : {}),
          ...(sigungu && dong ? { dong } : {}),
        }
      : null;
    setSelection(next);
    // ?next=/write 처럼 돌아갈 곳이 있으면 그곳으로, 없으면 홈으로 이동합니다.
    // (이 앱 안의 주소만 허용합니다.)
    const back = params.get('next');
    navigate(back && back.startsWith('/') && !back.startsWith('//') ? back : '/');
  }

  const preview = regionLabel(
    sido
      ? {
          sido,
          ...(sigungu ? { sigungu } : {}),
          ...(sigungu && dong ? { dong } : {}),
        }
      : null,
  );

  const keyword = query.trim();
  const items =
    current.status === 'ready'
      ? keyword
        ? current.items.filter((item) => item.name.includes(keyword))
        : current.items
      : [];

  // 맨 위의 "전체" 칸: 지금 단계에서 멈추고 싶을 때 고릅니다.
  const allLabel =
    tab === 1 ? '전국 (전체)' : tab === 2 ? `${sido?.name ?? ''} 전체` : `${sigungu?.name ?? ''} 전체`;
  const allSelected = tab === 1 ? !sido : tab === 2 ? !sigungu : !dong;

  function handleAll() {
    if (tab === 1) pickSido(null);
    else if (tab === 2) pickSigungu(null);
    else setDong(null);
  }

  function isSelected(item: RegionPick): boolean {
    const target = tab === 1 ? sido : tab === 2 ? sigungu : dong;
    return target?.code === item.code;
  }

  function handlePick(item: RegionPick) {
    if (tab === 1) pickSido(item);
    else if (tab === 2) pickSigungu(item);
    else setDong(item);
  }

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>지역 선택</h1>

      <div className={styles.tabs} role="tablist" aria-label="지역 단계">
        {([1, 2, 3] as RegionLevel[]).map((level) => {
          const disabled = (level === 2 && !sido) || (level === 3 && !sigungu);
          return (
            <button
              key={level}
              type="button"
              role="tab"
              className={styles.tab}
              aria-selected={tab === level}
              disabled={disabled}
              onClick={() => changeTab(level)}
            >
              {TAB_LABELS[level]}
            </button>
          );
        })}
      </div>

      <div className={styles.search}>
        <Icon name="search" size={18} />
        <input
          className={styles.searchInput}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="지역을 검색해보세요"
          aria-label="지역 검색"
        />
      </div>

      {current.status === 'loading' && <p className={styles.info}>불러오는 중…</p>}
      {current.status === 'error' && (
        <p className={styles.info}>지역을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
      )}
      {current.status === 'ready' && current.items.length === 0 && (
        <p className={styles.info}>지역 데이터가 아직 없어요.</p>
      )}

      {current.status === 'ready' && current.items.length > 0 && (
        <ul className={styles.list}>
          {!keyword && (
            <li>
              <button
                type="button"
                className={styles.item}
                aria-pressed={allSelected}
                onClick={handleAll}
              >
                <Icon name="pin" size={18} />
                <span className={styles.itemName}>{allLabel}</span>
                {allSelected && <span className={styles.check}>✓</span>}
              </button>
            </li>
          )}
          {items.map((item) => (
            <li key={item.code}>
              <button
                type="button"
                className={styles.item}
                aria-pressed={isSelected(item)}
                onClick={() => handlePick(item)}
              >
                <Icon name="pin" size={18} />
                <span className={styles.itemName}>{item.name}</span>
                {isSelected(item) && <span className={styles.check}>✓</span>}
              </button>
            </li>
          ))}
          {keyword && items.length === 0 && (
            <li className={styles.info}>검색 결과가 없어요.</li>
          )}
        </ul>
      )}

      <button type="button" className={styles.done} onClick={handleDone}>
        {preview} 선택 완료
      </button>
    </section>
  );
}
