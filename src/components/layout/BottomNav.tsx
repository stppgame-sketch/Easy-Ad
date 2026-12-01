import { NavLink } from 'react-router-dom';
import Icon from '../ui/Icon';
import type { IconName } from '../ui/Icon';
import styles from './BottomNav.module.css';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
}

const LEFT_ITEMS: NavItem[] = [
  { to: '/', label: '홈', icon: 'home', end: true },
  { to: '/explore', label: '탐색', icon: 'search' },
];

const RIGHT_ITEMS: NavItem[] = [
  { to: '/favorites', label: '찜', icon: 'heart' },
  { to: '/my', label: 'MY', icon: 'user' },
];

function Item({ to, label, icon, end }: NavItem) {
  return (
    <NavLink to={to} end={end} className={styles.item}>
      <Icon name={icon} size={24} />
      <span>{label}</span>
    </NavLink>
  );
}

// 모바일 하단 메뉴: 홈 · 탐색 · (광고하기) · 찜 · MY  (PC 에서는 상단 메뉴를 쓰므로 숨김)
export default function BottomNav() {
  return (
    <nav className={styles.nav} aria-label="주 메뉴">
      {LEFT_ITEMS.map((item) => (
        <Item key={item.to} {...item} />
      ))}
      <NavLink to="/write" className={styles.writeWrap} aria-label="광고하기">
        <span className={styles.write}>
          <Icon name="plus" size={28} strokeWidth={2.6} />
        </span>
        <span className={styles.writeLabel}>광고하기</span>
      </NavLink>
      {RIGHT_ITEMS.map((item) => (
        <Item key={item.to} {...item} />
      ))}
    </nav>
  );
}
