import { Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell';
import LoginPage from './features/auth/LoginPage';
import NativeAuthListener from './features/auth/NativeAuthListener';
import AvatarEditPage from './features/avatar/AvatarEditPage';
import ExplorePage from './features/explore/ExplorePage';
import FavoritesPage from './features/favorites/FavoritesPage';
import HomePage from './features/home/HomePage';
import PointsPage from './features/points/PointsPage';
import InterestRegionSync from './features/region/InterestRegionSync';
import RegionPage from './features/region/RegionPage';
import AdDetailPage from './features/ads/AdDetailPage';
import AdEditPage from './features/ads/AdEditPage';
import MyAdsPage from './features/ads/MyAdsPage';
import WritePage from './features/ads/WritePage';
import AlertsPage from './features/notifications/AlertsPage';
import AdminAvatarPricesPage from './features/moderation/AdminAvatarPricesPage';
import AdminPage from './features/moderation/AdminPage';
import AdminPointsPage from './features/moderation/AdminPointsPage';
import BlocksPage from './features/moderation/BlocksPage';
import DeleteAccountPage from './features/moderation/DeleteAccountPage';
import MyPage from './features/profile/MyPage';
import ProfileEditPage from './features/profile/ProfileEditPage';

// 화면 주소(경로)와 화면을 연결하는 곳입니다.
// 새 화면이 생기면 여기에 한 줄만 추가합니다.
export default function App() {
  return (
    <>
      <NativeAuthListener />
      <InterestRegionSync />
      <Routes>
      {/* 로그인 화면은 하단 메뉴 없이 전체 화면으로 보여줍니다. */}
      <Route path="login" element={<LoginPage />} />

      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="favorites" element={<FavoritesPage />} />
        <Route path="region" element={<RegionPage />} />
        <Route path="write" element={<WritePage />} />
        <Route path="ads/:id" element={<AdDetailPage />} />
        <Route path="ads/:id/edit" element={<AdEditPage />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route path="my" element={<MyPage />} />
        <Route path="my/edit" element={<ProfileEditPage />} />
        <Route path="my/ads" element={<MyAdsPage />} />
        <Route path="my/avatar" element={<AvatarEditPage />} />
        <Route path="my/points" element={<PointsPage />} />
        <Route path="my/blocks" element={<BlocksPage />} />
        <Route path="my/delete" element={<DeleteAccountPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="admin/points" element={<AdminPointsPage />} />
        <Route path="admin/avatar-prices" element={<AdminAvatarPricesPage />} />
        <Route path="*" element={<HomePage />} />
      </Route>
      </Routes>
    </>
  );
}
