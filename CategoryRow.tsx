import { Link } from 'react-router-dom';
import { CATEGORIES } from '../data/categories';
import type { CategoryId } from '../../../types/ad';
import styles from './CategoryRow.module.css';

// 시안의 3D 아이콘 그림 (public/home/cat-*.webp)
const ICON_FILE: Record<CategoryId, string> = {
  food: 'store',
  market: 'bag',
  job: 'job',
  realty: 'realty',
  travel: 'event',
  edu: 'service',
  hobby: 'hobby',
  etc: 'etc',
  sale: 'sale',
};

// 홈의 카테고리 8개. 누르면 해당 카테고리의 광고 목록(탐색)으로 이동합니다.
export default function CategoryRow() {
  return (
    <nav className={styles.row} aria-label="카테고리">
      {CATEGORIES.map((category) => (
        <Link key={category.id} to={`/explore?category=${category.id}`} className={styles.item}>
          <img className={styles.icon} src={`/home/cat-${ICON_FILE[category.id]}.webp`} alt="" loading="lazy" />
          <span className={styles.label}>{category.label}</span>
        </Link>
      ))}
    </nav>
  );
}
