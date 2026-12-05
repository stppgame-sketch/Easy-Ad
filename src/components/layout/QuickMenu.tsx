import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import type { IconName } from '../ui/Icon';
import styles from './QuickMenu.module.css';

const ITEMS: { to: string; label: string; icon: IconName }[] = [
  { to: '/explore', label: '탐색', icon: 'search' },
  { to: '/write', label: '광고하기', icon: 'plus' },
  { to: '/favorites', label: '찜', icon: 'heart' },
  { to: '/my', label: 'MY', icon: 'user' },
];

// 폰 화면 하단 메뉴를 없애고, 대신 화면 중간(광고 5개 아래)에 놓이는 메뉴입니다. (PC 에서는 상단 메뉴가 있어 숨김)
export default function QuickMenu() {
  return (
    <nav className={styles.menu} aria-label="바로가기 메뉴">
      {ITEMS.map((item) => (
        <Link key={item.to} to={item.to} className={item.to === '/write' ? `${styles.item} ${styles.write}` : styles.item}>
          <span className={styles.icon}>
            <Icon name={item.icon} size={item.to === '/write' ? 26 : 24} strokeWidth={item.to === '/write' ? 2.6 : 2} />
          </span>
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
