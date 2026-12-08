export type AvatarViewMode = 'full' | 'bust';

export type EyeStyle =
  | 'sparkle'      // 큰 반짝이 눈 (기본 3D 카툰)
  | 'wink'         // 윙크 (첨부 이미지 시그니처!)
  | 'happy'        // 반달 웃는 눈
  | 'calm'         // 차분한 눈
  | 'starry'       // 별빛 초롱눈
  | 'gentle';      // 부드러운 순한 눈

export type EyebrowStyle =
  | 'natural'
  | 'arched'
  | 'thick'
  | 'gentle'
  | 'cheerful';

export type NoseStyle =
  | 'button'       // 입체 동글 코 (첨부 이미지 스타일)
  | 'soft'         // 은은한 음영 코
  | 'tiny'         // 작은 점 코
  | 'rounded';     // 살짝 도톰한 코

export type MouthStyle =
  | 'bigSmile'     // 환하게 웃는 입 (첨부 이미지 스타일)
  | 'smile'        // 상큼한 미소
  | 'cat'          // 고양이 입 (ω)
  | 'cheer'        // 와! 감탄 입
  | 'smirk'        // 자신감 미소
  | 'gentle';      // 잔잔한 미소

export type HairStyle =
  | 'highBun'      // 올림머리 당고 + 앞머리 (첨부 이미지 스타일!)
  | 'bob'          // 단발 C컬
  | 'longWave'     // 긴 웨이브
  | 'ponytail'     // 포니테일
  | 'shortFluffy'  // 볼륨 숏컷
  | 'sidePart'     // 댄디 가르마
  | 'twinBuns'     // 양갈래 만두머리
  | 'curlyPerm';   // 복슬 펌

export type TopStyle =
  | 'hoodie'       // 후드티 (첨부 이미지 스타일!)
  | 'apron'        // 사장님 앞치마 + 티셔츠
  | 'tshirt'       // 라운드 반팔티
  | 'blazer'       // 깔끔 자켓/정장
  | 'chefCoat'     // 셰프복
  | 'knit';        // 포근한 니트

export type TopBadge =
  | 'none'
  | 'megaphone'    // 확성기 배지 (첨부 이미지 스타일!)
  | 'coffee'       // 커피잔 배지
  | 'bread'        // 베이커리 배지
  | 'star'         // 별 배지
  | 'heart';       // 하트 배지

export type BottomStyle =
  | 'jeans'        // 데님 청바지
  | 'slacks'       // 깔끔 슬랙스
  | 'skirt'        // 플레어 스커트
  | 'shorts'       // 캐주얼 반바지
  | 'cargo'        // 워크 카고 팬츠
  | 'jogger';      // 편한 조거 팬츠

export type FaceAccessory =
  | 'none'
  | 'roundGlasses' // 동그란 안경
  | 'squareGlasses'// 뿔테 안경
  | 'sunglasses'   // 선글라스
  | 'blushHeart';  // 볼 하트 스티커

export type HeadAccessory =
  | 'none'
  | 'cap'          // 볼캡 모자
  | 'chefHat'      // 셰프 모자
  | 'beret'        // 베레모
  | 'headband'     // 토끼/귀여운 헤어밴드
  | 'headset';     // 상담/배달 헤드셋

export type HandProp =
  | 'none'
  | 'megaphone'    // 파란 확성기 (첨부 이미지 스타일!)
  | 'coffee'       // 테이크아웃 커피
  | 'baguette'     // 바게트/빵 봉투
  | 'shopBag'      // 쇼핑백
  | 'phone';       // 스마트폰 홍보

export interface AvatarConfig {
  /** Schema version for forward compatibility */
  v: 1;
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  eyeStyle: EyeStyle;
  eyeColor: string;
  eyebrowStyle: EyebrowStyle;
  noseStyle: NoseStyle;
  mouthStyle: MouthStyle;
  blushLevel: 0 | 1 | 2;
  topStyle: TopStyle;
  topColor: string;
  topBadge: TopBadge;
  bottomStyle: BottomStyle;
  bottomColor: string;
  faceAccessory: FaceAccessory;
  headAccessory: HeadAccessory;
  handProp: HandProp;
  bgColor: string;
}

export interface AvatarRenderOptions {
  /** 'full' shows top + bottom + shoes; 'bust' zooms into face & shoulders for profile circles */
  mode?: AvatarViewMode;
  /** Unique prefix for SVG <defs> IDs to prevent collisions when rendering lists */
  uid?: string;
  /** Width/height CSS or SVG dimensions */
  size?: number | string;
  /** Optional accessible label */
  ariaLabel?: string;
  /** Include backdrop rounded rect/circle inside SVG */
  includeBackground?: boolean;
}
