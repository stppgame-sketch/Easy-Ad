# supabase 폴더

데이터베이스 변경 기록과 기본 데이터를 보관하는 곳입니다.

| 파일 | 설명 |
|---|---|
| `migrations/0001_init.sql` | 표, 보안 규칙(RLS), 기본 카테고리 |
| `migrations/0002_profile_validation.sql` | 닉네임·관심 분야 입력값 검증 규칙 |
| `migrations/0003_ads_and_photos.sql` | 광고 칸 추가, 목록 색인, 사진 저장소와 업로드 규칙 |
| `migrations/0004_ad_location.sql` | 광고 위치(위도·경도) 입력값 검증 규칙 |
| `migrations/0005_avatar_validation.sql` | 아바타 저장값(avatar_config) 검증 규칙 (표 구조 변경 없음) |
| `migrations/0006_ad_region_optional.sql` | 광고 지역을 선택 사항으로 변경 (시도·시군구 없이도 등록) |
| `migrations/0007_social_features.sql` | 추천(하트)·댓글·조회수·인기 검색어, 카테고리 표시 이름 변경 |
| `seed/regions.csv` | 전국 지역 데이터 5,339행 (출처: docs/data-sources.md) |
| `checks/rls_check.sql` | 보안 규칙 확인용 (읽기 전용) |
| `checks/ads_check.sql` | 광고·사진 저장소 설정 확인용 (읽기 전용) |

- SQL 은 번호 순서대로 SQL Editor 에 붙여넣어 실행합니다.
- 이미 실행한 파일은 수정하지 않습니다. 바꿀 내용은 `0008_...sql` 처럼 새 파일로 만듭니다.
- seed 의 CSV 는 Table Editor 의 `regions` 표에서 Insert → Import Data from CSV 로 넣습니다.
- 무료 플랜에는 자동 백업이 없으므로, 이 폴더가 "DB 구조와 기본 데이터의 백업"입니다.
