import { Link } from 'react-router-dom';
import Icon from '../../../components/ui/Icon';
import { useRegion } from '../../region/RegionContext';
import { regionLabel } from '../../region/regionLabel';
import styles from './HomeHeader.module.css';

interface HomeHeaderProps {
  searchOpen: boolean;
  onToggleSearch: () => void;
}

// 상단 영역: 지역 선택 + 검색 + 알림
export default function HomeHeader({ searchOpen, onToggleSearch }: HomeHeaderProps) {
  const { selection } = useRegion();

  return (
    <header className={styles.header}>
      <Link to="/region" className={styles.region} aria-label="지역 선택">
        <Icon name="pin" size={20} />
        <span className={styles.regionName}>{regionLabel(selection)}</span>
        <Icon name="chevronDown" size={18} />
      </Link>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="검색"
          aria-pressed={searchOpen}
          onClick={onToggleSearch}
        >
          <Icon name="search" size={22} />
        </button>
        <Link to="/alerts" className={styles.iconButton} aria-label="알림">
          <Icon name="bell" size={22} />
        </Link>
      </div>
    </header>
  );
}
