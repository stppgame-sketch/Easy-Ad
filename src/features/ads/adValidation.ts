import { BODY_MAX, CONTACT_MAX, TITLE_MAX } from './constants';

// 광고 입력값을 검사합니다. 문제가 있으면 안내 문구를, 없으면 null 을 돌려줍니다.
export function validateAdText(
  title: string,
  body: string,
  contact: string,
): string | null {
  const t = title.trim();
  const b = body.trim();
  if (t.length < 2 || t.length > TITLE_MAX) {
    return `제목은 2~${TITLE_MAX}자로 입력해 주세요.`;
  }
  if (b.length < 5 || b.length > BODY_MAX) {
    return `내용은 5~${BODY_MAX}자로 입력해 주세요.`;
  }
  if (contact.trim().length > CONTACT_MAX) {
    return `연락처는 ${CONTACT_MAX}자 이하로 입력해 주세요.`;
  }
  return null;
}
