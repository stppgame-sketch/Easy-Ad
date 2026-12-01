import { Link } from 'react-router-dom';
import Icon from '../../../components/ui/Icon';
import { CATEGORIES } from '../data/categories';
import styles from './CategoryRow.module.css';

// 홈의 카테고리 8개. 누르면 해당 카테고리의 광고 목록(탐색)으로 이동합니다.
export default function CategoryRow() {
  return (
    <nav className={styles.row} aria-label="카테고리">
      {CATEGORIES.map((category) => (
        <Link key={category.id} to={`/explore?category=${category.id}`} className={styles.item}>
          <span className={styles.icon} style={{ background: `var(${category.tone})` }}>
            <Icon name={category.icon} size={26} />
          </span>
          <span className={styles.label}>{category.label}</span>
        </Link>
      ))}
    </nav>
  );
}
