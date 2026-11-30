import { CATEGORIES } from '../data/categories';
import type { CategoryId } from '../../../types/ad';
import styles from './CategoryChips.module.css';

interface CategoryChipsProps {
  value: CategoryId | null;
  onChange: (value: CategoryId | null) => void;
}

// 카테고리를 옆으로 넘겨 고르는 한 줄 칩. 같은 칩을 다시 누르면 선택이 풀립니다.
export default function CategoryChips({ value, onChange }: CategoryChipsProps) {
  return (
    <div className={styles.row} role="group" aria-label="카테고리">
      {CATEGORIES.map((category) => {
        const selected = value === category.id;
        return (
          <button
            key={category.id}
            type="button"
            className={styles.chip}
            aria-pressed={selected}
            onClick={() => onChange(selected ? null : category.id)}
          >
            {category.label}
          </button>
        );
      })}
    </div>
  );
}
