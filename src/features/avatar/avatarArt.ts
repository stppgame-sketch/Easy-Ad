// 모두의 광고 아바타 그림 v2 (SVG 글자로 만듭니다).
// 메인 화면 소녀를 기준으로: 하얀 피부·큰 눈·큰 웃음, 진한 초콜릿색 일자 앞머리,
// 헝클어진 올림머리 + 하늘색 머리끈, 하얀 후드 + 확성기 로고, (선택) 확성기 들기.
// 입력은 정해진 목록의 색·번호뿐이라(정리된 값) 외부 글자가 섞여 들어가지 않습니다.

export interface ArtParts {
  skin: string; // #rrggbb
  hair: string;
  outfit: string;
  outfitId: string;
  eyes: string;
  mouth: string;
  accessory: string;
  blush: boolean;
  girl: boolean;
}

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const target = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const mix = (c: number) => Math.round(c + (target - c) * p);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

const LASH = '#24140f';
const EYE_L = 94;
const EYE_R = 146;
const EYE_Y = 108;

function openEye(cx: number, cy: number, kind: string, uid: string): string {
  const round = kind === 'round';
  const rx = round ? 12.5 : 11.5;
  return `
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="14.5" fill="url(#${uid}E)"/>
  <ellipse cx="${cx}" cy="${cy - 1}" rx="6.2" ry="8.4" fill="#1a0f0c"/>
  <path d="M${cx - rx - 2} ${cy - 2} Q${cx - rx + 1} ${cy - 18} ${cx + 2} ${cy - 18.4} Q${cx + rx} ${cy - 18} ${cx + rx + 3} ${cy - 5}" fill="none" stroke="${LASH}" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M${cx + rx + 3} ${cy - 5} l3.6 -2.6" stroke="${LASH}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M${cx - rx + 2} ${cy + 12} Q${cx} ${cy + 17} ${cx + rx - 2} ${cy + 12}" fill="none" stroke="#b08f80" stroke-width="1.2" opacity=".55" stroke-linecap="round"/>
  <ellipse cx="${cx - 3.6}" cy="${cy - 5.5}" rx="4.4" ry="5.2" fill="#fff"/>
  <circle cx="${cx + 5}" cy="${cy + 6}" r="2.3" fill="#fff" opacity=".9"/>
  <circle cx="${cx + 7}" cy="${cy - 1}" r="1.2" fill="#fff" opacity=".8"/>
  ${
    kind === 'sparkle'
      ? `<path d="M${cx + 8} ${cy - 11} l1.5 3.2 3.2 1.5 -3.2 1.5 -1.5 3.2 -1.5 -3.2 -3.2 -1.5 3.2 -1.5Z" fill="#fff"/>`
      : ''
  }`;
}

function closedEye(cx: number, cy: number): string {
  return `
  <path d="M${cx - 12} ${cy + 3} Q${cx} ${cy - 14} ${cx + 12} ${cy + 3}" fill="none" stroke="${LASH}" stroke-width="3.8" stroke-linecap="round"/>
  <path d="M${cx + 10} ${cy - 1} l4 -2.8 M${cx + 6} ${cy - 5} l3.2 -3.2" stroke="${LASH}" stroke-width="2.2" stroke-linecap="round"/>`;
}

function eyes(kind: string, uid: string): string {
  if (kind === 'happy') return closedEye(EYE_L, EYE_Y) + closedEye(EYE_R, EYE_Y);
  if (kind === 'wink') return openEye(EYE_L, EYE_Y, 'sparkle', uid) + closedEye(EYE_R, EYE_Y);
  return openEye(EYE_L, EYE_Y, kind, uid) + openEye(EYE_R, EYE_Y, kind, uid);
}

function mouth(kind: string): string {
  const red = '#b9485a';
  if (kind === 'smile')
    return `<path d="M106 132 Q120 146 134 132" fill="none" stroke="${red}" stroke-width="3.6" stroke-linecap="round"/>`;
  if (kind === 'small') return `<ellipse cx="120" cy="136" rx="5.5" ry="4.5" fill="#d0606a"/>`;
  if (kind === 'cat')
    return `<path d="M105 131 Q112.5 141 120 132 Q127.5 141 135 131" fill="none" stroke="${red}" stroke-width="3.4" stroke-linecap="round"/>`;
  // open (활짝 웃음): 윗니 + 분홍 혀
  return `
  <path d="M101 129 Q120 124.5 139 129 Q137 156 120 156 Q103 156 101 129Z" fill="#7d2331" stroke="#c4545f" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M108 150 Q120 139 132 150 Q120 158 108 150Z" fill="#ff8fa6"/>
  <path d="M103.4 129.6 Q120 126 136.6 129.6 L135.4 135.6 Q120 132.4 104.6 135.6Z" fill="#fff"/>`;
}

// 소녀: 가운데 가르마 일자 앞머리(올이 비치는 느낌) + 옆머리
function girlHairFront(uid: string): string {
  const left = `
  <path d="M120 46 C96 46 72 58 60 86 C58 92 58 96 60 100 C65 91 69 92 73 98 C76 88 82 85 85 92 C88 82 96 80 99 88 C102 78 108 74 112 82 C115 72 118 62 120 46Z" fill="url(#${uid}H)"/>
  <path d="M102 52 C97 62 94 72 92 82 M82 54 C77 63 74 72 73 82" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M98 50 C88 54 78 60 70 70" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M62 84 C54 108 56 138 66 160 C70 144 70 122 74 100 C72 94 68 88 62 84Z" fill="url(#${uid}H)"/>`;
  return `
  <path d="M52 108 C42 56 82 26 122 26 C162 26 200 56 190 108 L186 100 C184 70 160 47 120 46 C80 47 56 70 54 100Z" fill="url(#${uid}H)"/>
  <g>${left}</g>
  <g transform="translate(240 0) scale(-1 1)">${left}</g>`;
}

function boyHairFront(uid: string): string {
  return `
  <path d="M108 34 Q122 10 140 32Z" fill="url(#${uid}H)"/>
  <path d="M54 106 C46 54 84 28 120 28 C156 28 194 54 186 106 C184 90 178 78 170 70 C146 82 122 74 106 58 C98 72 78 80 72 88 C62 90 56 96 54 106Z" fill="url(#${uid}H)"/>
  <path d="M84 40 C100 32 122 32 136 38" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="4" stroke-linecap="round"/>`;
}

function megaphone(skin: string): string {
  return `
  <g>
    <path d="M40.9 82.3 L86.4 129.8 L73.6 150.2 L11.1 129.7Z" fill="url(#MEGA)" stroke="#aab2e8" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="26" cy="106" rx="9" ry="29" transform="rotate(32 26 106)" fill="#eef1ff" stroke="#2a5bd7" stroke-width="5"/>
    <path d="M73.5 124 L86.4 129.8 L73.6 150.2 L62.9 141Z" fill="#2f5fe0"/>
    <path d="M70 146 L58 178" stroke="#2f5fe0" stroke-width="10" stroke-linecap="round"/>
    <ellipse cx="60" cy="166" rx="13" ry="10" fill="${skin}"/>
    <path d="M50 163 Q60 170 70 163" fill="none" stroke="${shade(skin, -0.22)}" stroke-width="1.6" opacity=".7"/>
  </g>`;
}

function accessoryArt(kind: string, skin: string): string {
  if (kind === 'megaphone') return megaphone(skin);
  if (kind === 'glasses')
    return `
  <circle cx="${EYE_L}" cy="${EYE_Y}" r="17" fill="#ffffff" fill-opacity=".14" stroke="#3a3342" stroke-width="3"/>
  <circle cx="${EYE_R}" cy="${EYE_Y}" r="17" fill="#ffffff" fill-opacity=".14" stroke="#3a3342" stroke-width="3"/>
  <path d="M111 106 Q120 100 129 106" fill="none" stroke="#3a3342" stroke-width="3" stroke-linecap="round"/>
  <path d="M77 104 L64 100 M163 104 L176 100" stroke="#3a3342" stroke-width="3" stroke-linecap="round"/>`;
  if (kind === 'crown')
    return `
  <path d="M84 56 L88 26 L104 42 L120 18 L136 42 L152 26 L156 56 Q120 64 84 56Z" fill="#ffc93c" stroke="#e8a317" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="88" cy="26" r="3.6" fill="#ff6b8b"/><circle cx="120" cy="18" r="4" fill="#5aa7ff"/><circle cx="152" cy="26" r="3.6" fill="#ff6b8b"/>`;
  if (kind === 'cap')
    return `
  <path d="M50 88 C50 4 190 4 190 88 Q120 76 50 88Z" fill="#3f7df0"/>
  <path d="M60 66 C68 36 108 24 138 28" fill="none" stroke="#fff" stroke-width="4.5" opacity=".28" stroke-linecap="round"/>
  <path d="M134 82 C176 74 208 78 212 92 C182 98 156 96 132 90Z" fill="#2a5fc9"/>
  <circle cx="120" cy="24" r="4.5" fill="#2a5fc9"/>`;
  if (kind === 'bow')
    return `
  <g transform="translate(88 52) rotate(-14)">
    <path d="M0 0 L-24 -13 L-24 15Z" fill="#ff7aa8"/><path d="M0 0 L24 -13 L24 15Z" fill="#ff7aa8"/>
    <path d="M0 0 L-24 -13 L-24 -2Z" fill="#ff9bbf" opacity=".7"/>
    <circle r="5.5" fill="#ff5a92"/>
  </g>`;
  return '';
}

// uid: 한 화면에 아바타가 여러 개여도 그라데이션 이름이 겹치지 않게 하는 고유 글자
export function buildAvatarSvg(p: ArtParts, uid: string): string {
  const navy = p.outfitId === 'navy';
  const showBun = p.girl && p.accessory !== 'cap' && p.accessory !== 'crown';
  const outfitDark = shade(p.outfit, -0.12);
  const cord = navy ? '#fff' : shade(p.outfit, -0.22);
  const hairDark = shade(p.hair, -0.2);

  const body = navy
    ? `
  <path d="M30 280 C30 206 68 178 120 178 C172 178 210 206 210 280Z" fill="url(#${uid}O)"/>
  <path d="M98 178 L120 210 L142 178Z" fill="#fff"/>
  <path d="M84 180 L120 238 L98 244 L66 202Z" fill="${outfitDark}"/>
  <path d="M156 180 L120 238 L142 244 L174 202Z" fill="${outfitDark}"/>
  <circle cx="120" cy="250" r="3.2" fill="#cdd5e6"/>`
    : `
  <ellipse cx="120" cy="180" rx="60" ry="21" fill="${outfitDark}"/>
  <path d="M30 280 C30 206 68 178 120 178 C172 178 210 206 210 280Z" fill="url(#${uid}O)"/>
  <path d="M52 214 C44 236 44 258 48 280 M188 214 C196 236 196 258 192 280" fill="none" stroke="${outfitDark}" stroke-width="2" opacity=".5" stroke-linecap="round"/>
  <path d="M107 200 C105 212 104 222 103 232 M133 200 C135 212 136 222 137 232" stroke="${cord}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="100.6" y="230" width="5" height="9" rx="2.4" fill="${cord}"/><rect x="134.4" y="230" width="5" height="9" rx="2.4" fill="${cord}"/>
  <g transform="translate(142 232)">
    <path d="M2 7 L20 -1 V20 L2 14Z" fill="#fff" stroke="#2a6df4" stroke-width="3" stroke-linejoin="round"/>
    <rect x="-5" y="6" width="9" height="9" rx="2.5" fill="#fff" stroke="#2a6df4" stroke-width="2.6"/>
    <circle cx="19" cy="10" r="4.4" fill="#ffb829"/>
  </g>`;

  const neck = `
  <rect x="103" y="148" width="34" height="42" rx="15" fill="${shade(p.skin, -0.07)}"/>
  <ellipse cx="120" cy="164" rx="23" ry="9" fill="${shade(p.skin, -0.2)}" opacity=".4"/>`;
  const collar = navy
    ? ''
    : `<path d="M74 184 Q120 220 166 184" fill="none" stroke="${outfitDark}" stroke-width="15" stroke-linecap="round"/>
  <path d="M80 182 Q120 214 160 182" fill="none" stroke="${shade(p.outfit, 0.4)}" stroke-width="3" opacity=".7" stroke-linecap="round"/>`;

  const hairBack = p.girl
    ? `<path d="M48 104 C38 58 80 24 122 24 C164 24 204 58 194 104 C198 130 190 152 176 164 C182 146 178 130 174 118 L66 118 C62 130 58 146 64 164 C50 152 44 128 48 104Z" fill="url(#${uid}H)"/>`
    : '';
  const bun = showBun
    ? `<g>
    <circle cx="148" cy="30" r="21" fill="url(#${uid}H)"/>
    <path d="M132 22 Q146 8 164 18" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/>
    <path d="M130 34 C134 22 146 16 160 20 M138 44 C150 40 162 34 166 24" fill="none" stroke="${hairDark}" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M166 12 C174 8 180 14 178 22 M128 14 C122 12 118 18 122 24" fill="none" stroke="${p.hair}" stroke-width="2" stroke-linecap="round"/>
  </g>`
    : '';
  const tie = showBun
    ? `<g transform="rotate(-38 144 44)"><ellipse cx="144" cy="44" rx="15" ry="5.5" fill="#8fd0ff"/><circle cx="137" cy="44" r="1.9" fill="#ffd45a"/><circle cx="144" cy="45" r="1.9" fill="#ffd45a"/><circle cx="151" cy="44" r="1.9" fill="#ffd45a"/></g>`
    : '';

  const blush = p.blush
    ? `<ellipse cx="78" cy="128" rx="15" ry="9" fill="url(#${uid}B)"/><ellipse cx="162" cy="128" rx="15" ry="9" fill="url(#${uid}B)"/>`
    : '';

  const browColor = shade(p.hair, -0.1);
  const brows = `
  <path d="M82 88 Q93 80 106 85" fill="none" stroke="${browColor}" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M134 85 Q147 80 158 88" fill="none" stroke="${browColor}" stroke-width="3.6" stroke-linecap="round"/>`;

  const svg = `
<defs>
  <radialGradient id="${uid}S" cx=".4" cy=".3" r=".85">
    <stop offset="0" stop-color="${shade(p.skin, 0.4)}"/>
    <stop offset=".55" stop-color="${p.skin}"/>
    <stop offset="1" stop-color="${shade(p.skin, -0.09)}"/>
  </radialGradient>
  <linearGradient id="${uid}H" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${shade(p.hair, 0.22)}"/>
    <stop offset=".45" stop-color="${p.hair}"/>
    <stop offset="1" stop-color="${shade(p.hair, -0.22)}"/>
  </linearGradient>
  <linearGradient id="${uid}O" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${shade(p.outfit, 0.45)}"/>
    <stop offset=".5" stop-color="${p.outfit}"/>
    <stop offset="1" stop-color="${shade(p.outfit, -0.1)}"/>
  </linearGradient>
  <radialGradient id="${uid}B">
    <stop offset="0" stop-color="#ff8aa0" stop-opacity=".62"/>
    <stop offset="1" stop-color="#ff8aa0" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="${uid}E" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2b1a14"/>
    <stop offset="1" stop-color="#9a6238"/>
  </linearGradient>
  <linearGradient id="${uid}M" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ffffff"/>
    <stop offset="1" stop-color="#cfd3f2"/>
  </linearGradient>
</defs>
<ellipse cx="120" cy="274" rx="74" ry="6" fill="#1b2a41" opacity=".1"/>
${hairBack}
${bun}
${body}
${neck}
${collar}
<path d="M58 100 C58 58 88 44 120 44 C152 44 182 58 182 100 C182 136 156 160 120 160 C84 160 58 136 58 100Z" fill="url(#${uid}S)"/>
${blush}
<path d="M117 124 Q120 128 124 124" fill="none" stroke="${shade(p.skin, -0.3)}" stroke-width="2" stroke-linecap="round" opacity=".75"/>
<ellipse cx="119" cy="121" rx="2.4" ry="1.4" fill="#fff" opacity=".55"/>
${eyes(p.eyes, uid)}
${mouth(p.mouth)}
${p.girl ? girlHairFront(uid) : boyHairFront(uid)}
${brows}
${tie}
${accessoryArt(p.accessory, p.skin)}`;

  return svg.replace(/url\(#MEGA\)/g, `url(#${uid}M)`);
}
