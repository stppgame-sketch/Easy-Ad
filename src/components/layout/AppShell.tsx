import { Outlet, useLocation } from 'react-router-dom';
import QuickMenu from './QuickMenu';
import SiteHeader from './SiteHeader';
import styles from './AppShell.module.css';

// 폰 화면에서 하단 메뉴 대신 바로가기 메뉴를 맨 아래에 놓는 화면들 (홈은 광고 5개 아래에 따로 있음)
const QUICK_MENU_PATHS = ['/favorites', '/my', '/alerts'];

// 모든 화면의 공통 틀: 상단 헤더(PC 항상, 모바일은 홈·탐색에서만) + 화면
export default function AppShell() {
  const { pathname } = useLocation();
  const mobileHeader = pathname === '/' || pathname.startsWith('/explore');

  return (
    <div className={styles.app}>
      <SiteHeader mobileVisible={mobileHeader} />
      <main className={styles.main}>
        <Outlet />
        {QUICK_MENU_PATHS.includes(pathname) && <QuickMenu />}
      </main>
    </div>
  );
}
