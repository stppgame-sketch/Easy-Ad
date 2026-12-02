import type { AvatarPart, AvatarPartGroup } from '../../components/avatar/AvatarMaker';

// 아바타 부품 목록 (새 그림용). 예전 부품 번호(id)는 그대로 두고, 메인 화면 소녀에 맞는 새 부품을 앞에 추가했습니다.
// 저장 칸(avatar_config)은 번호만 저장하므로 DB 변경은 없습니다.
export const CATALOG: Record<AvatarPartGroup, AvatarPart[]> = {
  skin: [
    { id: 'porcelain', label: '하얀 피부', color: '#FDE8DC' },
    { id: 'ivory', label: '밝은 피부', color: '#F7D6C2' },
    { id: 'peach', label: '복숭아', color: '#EFB99E' },
    { id: 'tan', label: '따뜻한 피부', color: '#C98768' },
    { id: 'deep', label: '짙은 피부', color: '#87553F' },
  ],
  hair: [
    { id: 'chocolate', label: '초콜릿', color: '#4A2F24' },
    { id: 'brown', label: '브라운', color: '#754B3A' },
    { id: 'black', label: '블랙', color: '#302B35' },
    { id: 'blonde', label: '골드', color: '#D6A45E' },
    { id: 'pink', label: '핑크', color: '#DB8DAF' },
    { id: 'blue', label: '블루', color: '#718DBD' },
  ],
  outfit: [
    { id: 'white', label: '하얀 후드', color: '#F7F6FC' },
    { id: 'cream', label: '크림 후드', color: '#F2E9DD' },
    { id: 'lavender', label: '라벤더 후드', color: '#A99AE8' },
    { id: 'mint', label: '민트 후드', color: '#8BCBB8' },
    { id: 'navy', label: '네이비 재킷', color: '#394765' },
  ],
  eyes: [
    { id: 'wink', label: '윙크' },
    { id: 'sparkle', label: '반짝 눈' },
    { id: 'round', label: '동그란 눈' },
    { id: 'happy', label: '웃는 눈' },
  ],
  mouth: [
    { id: 'open', label: '활짝 웃음' },
    { id: 'smile', label: '미소' },
    { id: 'small', label: '작은 입' },
    { id: 'cat', label: '고양이 입' },
  ],
  accessory: [
    { id: 'none', label: '없음' },
    { id: 'megaphone', label: '확성기' },
    { id: 'glasses', label: '동그란 안경' },
    { id: 'crown', label: '왕관' },
    { id: 'cap', label: '캡 모자' },
    { id: 'bow', label: '리본' },
  ],
};
