// avatar-kit.js 가 window 에 달아 두는 그림 만들기 함수 (원본 파일은 수정하지 않음)
export interface AvatarKitApi {
  svg: (cfg: Record<string, string>) => string; // 전신
  face: (cfg: Record<string, string>) => string; // 얼굴(동그란 프로필용)
}

declare global {
  interface Window {
    AvatarKit?: AvatarKitApi;
  }
}
