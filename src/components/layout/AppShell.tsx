import { Outlet, useLocation } from 'react-router-dom';
import BottomNav from './BottomNav';
import SiteHeader from './SiteHeader';
import styles from './AppShell.module.css';

// 모든 화면의 공통 틀: 상단 헤더(PC 항상, 모바일은 홈·탐색에서만) + 화면 + 모바일 하단 메뉴
export default function AppShell() {
  const { pathname } = useLocation();
  const mobileHeader = pathname === '/' || pathname.startsWith('/explore');

  return (
    <div className={styles.app}>
      <SiteHeader mobileVisible={mobileHeader} />
      <main className={styles.main}>
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
