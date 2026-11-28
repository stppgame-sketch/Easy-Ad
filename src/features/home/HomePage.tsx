import { Link } from 'react-router-dom';
import { useState } from 'react';
import AdTypeTabs from './components/AdTypeTabs';
import CategoryGrid from './components/CategoryGrid';
import HeroBanner from './components/HeroBanner';
import HomeHeader from './components/HomeHeader';
import type { AdTypeFilter, CategoryId } from '../../types/ad';
import styles from './HomePage.module.css';

export default function HomePage() {
  const [type, setType] = useState<AdTypeFilter>('all');
  const [category, setCategory] = useState<CategoryId | null>(null);

  // 아직 광고 등록 기능이 없어서 목록은 비어 있습니다.
  // 5단계(광고 등록과 피드)에서 실제 광고 목록으로 교체합니다.

  return (
    <>
      <HomeHeader />
      <AdTypeTabs value={type} onChange={setType} />
      <HeroBanner />
      <CategoryGrid value={category} onChange={setCategory} />

      <section className={styles.list} aria-label="광고 목록">
        <div className={styles.listHead}>
          <h2 className={styles.listTitle}>우리 동네 광고</h2>
        </div>

        <div className={styles.empty}>
          <p>아직 올라온 광고가 없어요.</p>
          <Link to="/write" className={styles.emptyCta}>
            첫 광고 올리기
          </Link>
        </div>
      </section>
    </>
  );
}
