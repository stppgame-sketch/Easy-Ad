import { useEffect, useState } from 'react';
import { fetchRegions } from '../region/regionApi';
import type { RegionPick, RegionSelection } from '../../types/region';
import styles from './InterestRegionField.module.css';

interface InterestRegionFieldProps {
  value: RegionSelection | null;
  onChange: (next: RegionSelection | null) => void;
  label?: string; // 화면 읽기용 이름 (기본: 관심)
  allowDong?: boolean; // true 이면 읍/면/동까지 고를 수 있습니다. (광고 지역 수정에서 사용)
}

interface Loaded {
  code: string;
  items: RegionPick[];
}

// 관심 지역 고르기 (시/도 → 시/군/구). 고르면 앱을 열 때 그 지역의 광고가 자동으로 먼저 보여요.
export default function InterestRegionField({
  value,
  onChange,
  label = '관심',
  allowDong = false,
}: InterestRegionFieldProps) {
  const [sidoList, setSidoList] = useState<RegionPick[]>([]);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadedDong, setLoadedDong] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const sidoCode = value?.sido.code ?? null;
  const sigunguCode = value?.sigungu?.code ?? null;

  useEffect(() => {
    let active = true;
    fetchRegions(null).then((items) => {
      if (!active) return;
      if (items) setSidoList(items);
      else setFailed(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!sidoCode) return;
    let active = true;
    fetchRegions(sidoCode).then((items) => {
      if (active) setLoaded({ code: sidoCode, items: items ?? [] });
    });
    return () => {
      active = false;
    };
  }, [sidoCode]);

  useEffect(() => {
    if (!allowDong || !sigunguCode) return;
    let active = true;
    fetchRegions(sigunguCode).then((items) => {
      if (active) setLoadedDong({ code: sigunguCode, items: items ?? [] });
    });
    return () => {
      active = false;
    };
  }, [allowDong, sigunguCode]);

  const sidoOptions = sidoList.length > 0 ? sidoList : value ? [value.sido] : [];
  const sigunguList = loaded && loaded.code === sidoCode ? loaded.items : [];
  const sigunguOptions =
    sigunguList.length > 0 ? sigunguList : value?.sigungu ? [value.sigungu] : [];
  const dongList = loadedDong && loadedDong.code === sigunguCode ? loadedDong.items : [];
  const dongOptions = dongList.length > 0 ? dongList : value?.dong ? [value.dong] : [];

  return (
    <div className={styles.wrap}>
      <select
        className={styles.select}
        aria-label={`${label} 시/도`}
        value={value?.sido.code ?? ''}
        onChange={(e) => {
          const pick = sidoList.find((item) => item.code === e.target.value);
          onChange(pick ? { sido: pick } : null);
        }}
      >
        <option value="">선택 안 함 (전국)</option>
        {sidoOptions.map((item) => (
          <option key={item.code} value={item.code}>
            {item.name}
          </option>
        ))}
      </select>

      {value && (
        <select
          className={styles.select}
          aria-label={`${label} 시/군/구`}
          value={value.sigungu?.code ?? ''}
          onChange={(e) => {
            const pick = sigunguList.find((item) => item.code === e.target.value);
            onChange(pick ? { sido: value.sido, sigungu: pick } : { sido: value.sido });
          }}
        >
          <option value="">시/군/구 전체</option>
          {sigunguOptions.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      )}

      {allowDong && value?.sigungu && (
        <select
          className={styles.select}
          aria-label={`${label} 읍/면/동`}
          value={value.dong?.code ?? ''}
          onChange={(e) => {
            const pick = dongList.find((item) => item.code === e.target.value);
            onChange(
              pick
                ? { sido: value.sido, sigungu: value.sigungu, dong: pick }
                : { sido: value.sido, sigungu: value.sigungu },
            );
          }}
        >
          <option value="">읍/면/동 전체</option>
          {dongOptions.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      )}

      {failed && <p className={styles.error}>지역 목록을 불러오지 못했어요. 새로고침해 주세요.</p>}
    </div>
  );
}
