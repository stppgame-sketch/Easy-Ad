import { normalizeAvatarConfig } from './codec';
import {
  resolveBgTheme,
  resolveClothingColor,
  resolveEyeColor,
  resolveHairColor,
  resolveSkin,
} from './palettes';
import type {
  AvatarConfig,
  AvatarRenderOptions,
  BottomStyle,
  EyeStyle,
  EyebrowStyle,
  FaceAccessory,
  HairStyle,
  HandProp,
  HeadAccessory,
  MouthStyle,
  NoseStyle,
  TopBadge,
  TopStyle,
} from './types';

let uidCounter = 0;

function nextUid(): string {
  uidCounter = (uidCounter + 1) % 1000000;
  return `av${uidCounter}`;
}

function renderBackground(bgId: string, uid: string, mode: 'full' | 'bust'): string {
  const bg = resolveBgTheme(bgId);
  const clipRect = mode === 'bust'
    ? '<rect x="16" y="10" width="288" height="270" rx="28" fill="url(#' + uid + '-bg)"/>'
    : '<rect x="0" y="0" width="320" height="420" rx="28" fill="url(#' + uid + '-bg)"/>';

  if (bg.id === 'skyCity') {
    return `
      ${clipRect}
      <g opacity="0.28">
        <path d="M 0 265 Q 80 245 165 262 T 320 255 L 320 420 L 0 420 Z" fill="#FFFFFF"/>
        <rect x="24" y="210" width="18" height="58" rx="2" fill="#FFFFFF"/>
        <rect x="46" y="196" width="22" height="72" rx="2" fill="#FFFFFF"/>
        <rect x="250" y="192" width="20" height="76" rx="2" fill="#FFFFFF"/>
        <rect x="275" y="208" width="18" height="60" rx="2" fill="#FFFFFF"/>
        <path d="M 0 248 Q 90 220 180 248" fill="none" stroke="#FFFFFF" stroke-width="2.5"/>
      </g>
      <circle cx="268" cy="64" r="18" fill="${bg.accent}" opacity="0.28"/>
      <path d="M 262 82 L 274 62 M 274 88 L 292 75" stroke="${bg.accent}" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
    `;
  }

  return `
    ${clipRect}
    <circle cx="56" cy="62" r="34" fill="${bg.accent}" opacity="0.16"/>
    <circle cx="272" cy="88" r="22" fill="${bg.accent}" opacity="0.18"/>
  `;
}

function renderHairBack(style: HairStyle, hair: ReturnType<typeof resolveHairColor>, uid: string): string {
  const fill = `url(#${uid}-hair)`;
  switch (style) {
    case 'highBun':
      return `
        <path d="M 100 138 C 94 166 96 190 112 202 L 208 202 C 224 190 226 166 220 138 Z" fill="${hair.dark}"/>
        <g transform="translate(174, 62)">
          <ellipse cx="0" cy="0" rx="30" ry="26" fill="${fill}" stroke="${hair.dark}" stroke-width="2"/>
          <path d="M -16 -10 Q 0 -22 18 -8" fill="none" stroke="${hair.shine}" stroke-width="5" stroke-linecap="round" opacity="0.65"/>
          <path d="M -20 15 Q 0 22 20 15" fill="none" stroke="#38BDF8" stroke-width="6" stroke-linecap="round"/>
          <path d="M -16 15 Q 0 20 16 15" fill="none" stroke="#FBBF24" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 5"/>
        </g>
      `;
    case 'bob':
      return `
        <path d="M 94 128 C 84 168 88 210 112 218 C 122 220 128 212 130 204 L 190 204 C 192 212 198 220 208 218 C 232 210 236 168 226 128 C 216 86 188 76 160 76 C 132 76 104 86 94 128 Z" fill="${fill}" stroke="${hair.dark}" stroke-width="2"/>
      `;
    case 'longWave':
      return `
        <path d="M 92 126 C 78 175 76 238 94 288 C 102 296 116 290 120 278 L 200 278 C 204 290 218 296 226 288 C 244 238 242 175 228 126 C 216 82 188 74 160 74 C 132 74 104 82 92 126 Z" fill="${fill}" stroke="${hair.dark}" stroke-width="2"/>
        <path d="M 96 205 Q 84 235 96 266 M 224 205 Q 236 235 224 266" fill="none" stroke="${hair.shine}" stroke-width="4" stroke-linecap="round" opacity="0.4"/>
      `;
    case 'ponytail':
      return `
        <path d="M 192 98 C 234 96 254 142 246 210 C 243 230 226 244 216 234 C 224 196 218 148 196 122 Z" fill="${fill}" stroke="${hair.dark}" stroke-width="2"/>
        <circle cx="204" cy="108" r="8" fill="#FB7185" stroke="#FFFFFF" stroke-width="2"/>
        <path d="M 98 132 C 94 164 100 188 114 198 L 206 198 C 220 188 226 164 222 132 Z" fill="${hair.dark}"/>
      `;
    case 'twinBuns':
      return `
        <circle cx="102" cy="86" r="24" fill="${fill}" stroke="${hair.dark}" stroke-width="2"/>
        <circle cx="218" cy="86" r="24" fill="${fill}" stroke="${hair.dark}" stroke-width="2"/>
        <path d="M 92 76 Q 102 68 112 76 M 208 76 Q 218 68 228 76" fill="none" stroke="${hair.shine}" stroke-width="4" stroke-linecap="round" opacity="0.6"/>
        <path d="M 98 104 Q 112 108 118 98 M 202 98 Q 208 108 222 104" fill="none" stroke="#F43F5E" stroke-width="4.5" stroke-linecap="round"/>
      `;
    case 'curlyPerm':
      return `
        <g fill="${fill}" stroke="${hair.dark}" stroke-width="2">
          <circle cx="98" cy="128" r="24"/><circle cx="222" cy="128" r="24"/>
          <circle cx="94" cy="158" r="22"/><circle cx="226" cy="158" r="22"/>
          <circle cx="106" cy="184" r="20"/><circle cx="214" cy="184" r="20"/>
          <circle cx="122" cy="88" r="24"/><circle cx="198" cy="88" r="24"/>
          <circle cx="160" cy="78" r="28"/>
        </g>
      `;
    case 'shortFluffy':
    case 'sidePart':
    default:
      return `
        <path d="M 98 132 C 96 156 102 174 114 184 L 206 184 C 218 174 224 156 222 132 Z" fill="${hair.dark}"/>
      `;
  }
}

function renderHairFront(style: HairStyle, hair: ReturnType<typeof resolveHairColor>, uid: string): string {
  const fill = `url(#${uid}-hair)`;
  switch (style) {
    case 'highBun':
      return `
        <path d="M 98 138 C 96 95 124 76 160 76 C 196 76 224 95 222 138 C 216 116 206 106 196 104 C 194 122 186 128 182 126 C 178 114 176 106 172 104 C 169 124 162 129 158 128 C 154 114 152 106 148 104 C 144 123 137 128 133 126 C 130 112 126 106 122 105 C 114 116 106 126 98 138 Z" fill="${fill}" stroke="${hair.dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 102 136 Q 92 152 100 165 M 218 136 Q 228 152 220 165" fill="none" stroke="${hair.base}" stroke-width="4" stroke-linecap="round"/>
        <path d="M 122 96 Q 160 82 198 96" fill="none" stroke="${hair.shine}" stroke-width="5" stroke-linecap="round" opacity="0.55"/>
      `;
    case 'bob':
    case 'twinBuns':
      return `
        <path d="M 96 144 C 95 96 122 76 160 76 C 198 76 225 96 224 144 C 216 118 205 106 190 106 C 184 122 174 126 168 124 C 164 112 162 105 158 105 C 153 122 142 126 136 124 C 130 112 126 106 120 107 C 110 115 103 126 96 144 Z" fill="${fill}" stroke="${hair.dark}" stroke-width="1.8"/>
        <path d="M 120 96 Q 160 83 200 96" fill="none" stroke="${hair.shine}" stroke-width="5" stroke-linecap="round" opacity="0.52"/>
      `;
    case 'longWave':
    case 'ponytail':
      return `
        <path d="M 96 146 C 95 96 122 76 160 76 C 198 76 225 96 224 146 C 214 118 202 104 184 102 C 170 118 148 124 128 118 C 114 122 104 132 96 146 Z" fill="${fill}" stroke="${hair.dark}" stroke-width="1.8"/>
        <path d="M 124 94 Q 162 82 200 98" fill="none" stroke="${hair.shine}" stroke-width="5" stroke-linecap="round" opacity="0.52"/>
      `;
    case 'shortFluffy':
      return `
        <path d="M 96 136 C 94 94 120 72 160 72 C 200 72 226 94 224 136 C 216 116 208 106 196 106 C 190 120 180 124 172 118 C 166 106 160 104 152 118 C 144 124 134 120 128 108 C 116 110 106 120 96 136 Z" fill="${fill}" stroke="${hair.dark}" stroke-width="1.8"/>
        <path d="M 142 74 L 154 62 L 162 72 L 176 62 L 180 74" fill="${hair.base}" stroke="${hair.dark}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M 122 92 Q 160 80 198 92" fill="none" stroke="${hair.shine}" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
      `;
    case 'sidePart':
      return `
        <path d="M 96 138 C 94 94 122 74 160 74 C 198 74 226 94 224 138 C 214 114 200 102 182 100 C 174 116 146 124 122 110 C 112 116 104 126 96 138 Z" fill="${fill}" stroke="${hair.dark}" stroke-width="1.8"/>
        <path d="M 178 76 Q 174 92 182 100" fill="none" stroke="${hair.dark}" stroke-width="2" stroke-linecap="round"/>
        <path d="M 118 94 Q 154 82 184 92" fill="none" stroke="${hair.shine}" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
      `;
    case 'curlyPerm':
      return `
        <g fill="${fill}" stroke="${hair.dark}" stroke-width="1.8">
          <circle cx="114" cy="100" r="18"/><circle cx="142" cy="90" r="20"/>
          <circle cx="174" cy="90" r="20"/><circle cx="204" cy="100" r="18"/>
        </g>
        <path d="M 128 88 Q 160 78 192 88" fill="none" stroke="${hair.shine}" stroke-width="4.5" stroke-linecap="round" opacity="0.5"/>
      `;
  }
}

function renderSingleOpenEye(cx: number, cy: number, _eyeColor: ReturnType<typeof resolveEyeColor>, uid: string, starry: boolean): string {
  return `
    <g transform="translate(${cx}, ${cy})">
      <ellipse cx="0" cy="0" rx="14.5" ry="15.5" fill="#FFFFFF" stroke="#2D1B18" stroke-width="1.8"/>
      <ellipse cx="0" cy="-10" rx="13" ry="6" fill="#E5EBF5" opacity="0.55"/>
      <circle cx="0" cy="1" r="10.2" fill="url(#${uid}-iris)"/>
      <circle cx="0" cy="1.5" r="5.3" fill="#161114"/>
      <ellipse cx="-3.8" cy="-3.8" rx="4.2" ry="3.4" fill="#FFFFFF" transform="rotate(-18 -3.8 -3.8)"/>
      <circle cx="4.5" cy="5.5" r="2" fill="#FFFFFF" opacity="0.92"/>
      ${starry ? '<path d="M 0 -5 L 1.6 -1.6 L 5 0 L 1.6 1.6 L 0 5 L -1.6 1.6 L -5 0 L -1.6 -1.6 Z" fill="#FFF7AE" transform="translate(3.8, -4.2) scale(0.75)"/>' : ''}
      <path d="M -15 -3 C -12 -16 12 -16 15 -3" fill="none" stroke="#241512" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M 13 -6 L 18 -10 M -13 -6 L -17 -9" stroke="#241512" stroke-width="2.2" stroke-linecap="round"/>
    </g>
  `;
}

function renderEyes(style: EyeStyle, eyeColor: ReturnType<typeof resolveEyeColor>, uid: string): string {
  const cy = 145;
  const lx = 132;
  const rx = 188;

  switch (style) {
    case 'wink':
      return `
        ${renderSingleOpenEye(lx, cy, eyeColor, uid, false)}
        <g transform="translate(${rx}, ${cy + 2})">
          <path d="M -14 2 Q 0 -10 14 2" fill="none" stroke="#241512" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M 11 -1 L 17 -5" stroke="#241512" stroke-width="2.3" stroke-linecap="round"/>
        </g>
      `;
    case 'happy':
      return `
        <path d="M ${lx - 13} ${cy + 4} Q ${lx} ${cy - 10} ${lx + 13} ${cy + 4}" fill="none" stroke="#241512" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M ${rx - 13} ${cy + 4} Q ${rx} ${cy - 10} ${rx + 13} ${cy + 4}" fill="none" stroke="#241512" stroke-width="3.6" stroke-linecap="round"/>
      `;
    case 'starry':
      return `
        ${renderSingleOpenEye(lx, cy, eyeColor, uid, true)}
        ${renderSingleOpenEye(rx, cy, eyeColor, uid, true)}
      `;
    case 'gentle':
      return `
        <g transform="translate(${lx}, ${cy + 2})">
          <ellipse cx="0" cy="0" rx="13" ry="12" fill="#FFFFFF" stroke="#2D1B18" stroke-width="1.6"/>
          <circle cx="0" cy="1" r="8.5" fill="url(#${uid}-iris)"/>
          <circle cx="0" cy="1.5" r="4.2" fill="#161114"/>
          <circle cx="-3.2" cy="-2.8" r="3" fill="#FFFFFF"/>
          <circle cx="3.5" cy="4.2" r="1.4" fill="#FFFFFF"/>
          <path d="M -13 -1 C -9 -12 9 -12 13 -1" fill="none" stroke="#241512" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g transform="translate(${rx}, ${cy + 2})">
          <ellipse cx="0" cy="0" rx="13" ry="12" fill="#FFFFFF" stroke="#2D1B18" stroke-width="1.6"/>
          <circle cx="0" cy="1" r="8.5" fill="url(#${uid}-iris)"/>
          <circle cx="0" cy="1.5" r="4.2" fill="#161114"/>
          <circle cx="-3.2" cy="-2.8" r="3" fill="#FFFFFF"/>
          <circle cx="3.5" cy="4.2" r="1.4" fill="#FFFFFF"/>
          <path d="M -13 -1 C -9 -12 9 -12 13 -1" fill="none" stroke="#241512" stroke-width="3" stroke-linecap="round"/>
        </g>
      `;
    case 'calm':
      return `
        <g transform="translate(${lx}, ${cy + 2})">
          <path d="M -13 -2 L 13 -2 C 13 10 -13 10 -13 -2 Z" fill="#FFFFFF" stroke="#2D1B18" stroke-width="1.6"/>
          <circle cx="0" cy="1" r="7.2" fill="url(#${uid}-iris)"/>
          <circle cx="0" cy="1.5" r="3.6" fill="#161114"/>
          <circle cx="-2.8" cy="-1.2" r="2.2" fill="#FFFFFF"/>
          <path d="M -14 -2 L 14 -2" stroke="#241512" stroke-width="3.4" stroke-linecap="round"/>
        </g>
        <g transform="translate(${rx}, ${cy + 2})">
          <path d="M -13 -2 L 13 -2 C 13 10 -13 10 -13 -2 Z" fill="#FFFFFF" stroke="#2D1B18" stroke-width="1.6"/>
          <circle cx="0" cy="1" r="7.2" fill="url(#${uid}-iris)"/>
          <circle cx="0" cy="1.5" r="3.6" fill="#161114"/>
          <circle cx="-2.8" cy="-1.2" r="2.2" fill="#FFFFFF"/>
          <path d="M -14 -2 L 14 -2" stroke="#241512" stroke-width="3.4" stroke-linecap="round"/>
        </g>
      `;
    case 'sparkle':
    default:
      return `
        ${renderSingleOpenEye(lx, cy, eyeColor, uid, false)}
        ${renderSingleOpenEye(rx, cy, eyeColor, uid, false)}
      `;
  }
}

function renderEyebrows(style: EyebrowStyle, hairDark: string): string {
  switch (style) {
    case 'cheerful':
      return `
        <path d="M 118 123 Q 132 115 146 122" fill="none" stroke="${hairDark}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M 174 121 Q 188 113 202 120" fill="none" stroke="${hairDark}" stroke-width="3.2" stroke-linecap="round"/>
      `;
    case 'arched':
      return `
        <path d="M 118 124 Q 133 116 146 124" fill="none" stroke="${hairDark}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M 174 124 Q 187 116 202 124" fill="none" stroke="${hairDark}" stroke-width="2.8" stroke-linecap="round"/>
      `;
    case 'thick':
      return `
        <path d="M 117 123 Q 132 119 146 123" fill="none" stroke="${hairDark}" stroke-width="4.6" stroke-linecap="round"/>
        <path d="M 174 123 Q 188 119 203 123" fill="none" stroke="${hairDark}" stroke-width="4.6" stroke-linecap="round"/>
      `;
    case 'gentle':
      return `
        <path d="M 119 124 L 145 123" fill="none" stroke="${hairDark}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M 175 123 L 201 124" fill="none" stroke="${hairDark}" stroke-width="2.8" stroke-linecap="round"/>
      `;
    case 'natural':
    default:
      return `
        <path d="M 118 124 Q 132 118 145 123" fill="none" stroke="${hairDark}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M 175 123 Q 188 118 202 124" fill="none" stroke="${hairDark}" stroke-width="3.2" stroke-linecap="round"/>
      `;
  }
}

function renderNose(style: NoseStyle, skin: ReturnType<typeof resolveSkin>): string {
  switch (style) {
    case 'button':
      return `
        <ellipse cx="160" cy="163" rx="5.2" ry="3.4" fill="${skin.shadow}" opacity="0.85"/>
        <ellipse cx="159" cy="161" rx="2.6" ry="1.5" fill="${skin.highlight}" opacity="0.9"/>
      `;
    case 'rounded':
      return `
        <path d="M 155 162 Q 160 166 165 162" fill="none" stroke="${skin.shadow}" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="159" cy="159.5" r="1.6" fill="${skin.highlight}" opacity="0.8"/>
      `;
    case 'tiny':
      return `<circle cx="160" cy="162" r="2.2" fill="${skin.shadow}"/>`;
    case 'soft':
    default:
      return `<path d="M 157 161 Q 160 164 163 161" fill="none" stroke="${skin.shadow}" stroke-width="2.2" stroke-linecap="round"/>`;
  }
}

function renderMouth(style: MouthStyle): string {
  switch (style) {
    case 'bigSmile':
      return `
        <path d="M 140 173 Q 160 177 180 173 C 179 195 169 199 160 199 C 151 199 141 195 140 173 Z" fill="#7D1D2C" stroke="#3B151A" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 143 174 Q 160 178 177 174 L 175 180 Q 160 183 145 180 Z" fill="#FFFFFF"/>
        <path d="M 148 193 Q 160 183 172 193 Q 160 199 148 193 Z" fill="#FF6B7F"/>
      `;
    case 'cheer':
      return `
        <ellipse cx="160" cy="183" rx="10" ry="11.5" fill="#7D1D2C" stroke="#3B151A" stroke-width="1.8"/>
        <ellipse cx="160" cy="189" rx="6.5" ry="4.2" fill="#FF6B7F"/>
      `;
    case 'cat':
      return `
        <path d="M 147 179 Q 153.5 186 160 179 Q 166.5 186 173 179" fill="none" stroke="#3B151A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      `;
    case 'smirk':
      return `
        <path d="M 147 181 Q 163 187 176 175" fill="none" stroke="#3B151A" stroke-width="2.8" stroke-linecap="round"/>
      `;
    case 'gentle':
      return `
        <path d="M 149 180 Q 160 186 171 180" fill="none" stroke="#3B151A" stroke-width="2.6" stroke-linecap="round"/>
      `;
    case 'smile':
    default:
      return `
        <path d="M 144 176 Q 160 191 176 176" fill="none" stroke="#3B151A" stroke-width="3" stroke-linecap="round"/>
      `;
  }
}

function renderTopBadge(badge: TopBadge): string {
  switch (badge) {
    case 'megaphone':
      return `
        <g transform="translate(174, 248) rotate(-14)">
          <polygon points="-8,-4 8,-9 8,9 -8,4" fill="#2563EB" stroke="#1E3A8A" stroke-width="1.5" stroke-linejoin="round"/>
          <rect x="-11" y="-3" width="5" height="6" rx="1.5" fill="#FBBF24"/>
          <rect x="-4" y="4" width="3.5" height="6" rx="1" fill="#1E3A8A"/>
        </g>
      `;
    case 'coffee':
      return `
        <g transform="translate(174, 248)">
          <rect x="-6" y="-5" width="12" height="12" rx="2" fill="#92400E" stroke="#451A03" stroke-width="1.4"/>
          <rect x="-7" y="-7" width="14" height="3" rx="1.5" fill="#FFFFFF"/>
          <circle cx="0" cy="1" r="2.5" fill="#FDE68A"/>
        </g>
      `;
    case 'bread':
      return `
        <g transform="translate(174, 249)">
          <ellipse cx="0" cy="0" rx="8.5" ry="6" fill="#F59E0B" stroke="#92400E" stroke-width="1.4"/>
          <path d="M -4 -3 L -1 3 M 1 -3 L 4 3" stroke="#FEF3C7" stroke-width="1.4" stroke-linecap="round"/>
        </g>
      `;
    case 'star':
      return `
        <polygon points="174,239 177,245 184,246 179,251 180,257 174,254 168,257 169,251 164,246 171,245" fill="#FBBF24" stroke="#B45309" stroke-width="1.2"/>
      `;
    case 'heart':
      return `
        <path d="M 174 256 C 174 256 164 249 164 243 C 164 239 168 237 171 239 C 173 240 174 242 174 242 C 174 242 175 240 177 239 C 180 237 184 239 184 243 C 184 249 174 256 174 256 Z" fill="#FB7185" stroke="#BE123C" stroke-width="1.2"/>
      `;
    case 'none':
    default:
      return '';
  }
}

function renderBottom(
  style: BottomStyle,
  colorId: string,
  skin: ReturnType<typeof resolveSkin>,
  uid: string
): string {
  const color = resolveClothingColor(colorId);
  const dark = color.dark ?? '#1E293B';
  const base = color.value;

  const shoes = `
    <g>
      <path d="M 122 374 C 122 369 138 369 148 373 C 154 375 156 384 152 387 L 122 387 C 118 387 118 378 122 374 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
      <path d="M 120 383 L 154 383 L 152 387 L 121 387 Z" fill="#3B82F6"/>
      <path d="M 198 374 C 198 369 182 369 172 373 C 166 375 164 384 168 387 L 198 387 C 202 387 202 378 198 374 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
      <path d="M 200 383 L 166 383 L 168 387 L 199 387 Z" fill="#3B82F6"/>
    </g>
  `;

  switch (style) {
    case 'skirt':
      return `
        <rect x="131" y="334" width="16" height="42" rx="7" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="1.4"/>
        <rect x="173" y="334" width="16" height="42" rx="7" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="1.4"/>
        <path d="M 124 298 L 196 298 L 210 344 Q 160 352 110 344 Z" fill="${base}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 142 300 L 136 345 M 160 300 L 160 347 M 178 300 L 184 345" stroke="${dark}" stroke-width="1.4" opacity="0.45"/>
        ${shoes}
      `;
    case 'shorts':
      return `
        <rect x="131" y="332" width="17" height="44" rx="7" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="1.4"/>
        <rect x="172" y="332" width="17" height="44" rx="7" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="1.4"/>
        <path d="M 123 298 L 197 298 L 200 340 L 166 340 L 160 322 L 154 340 L 120 340 Z" fill="${base}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        ${shoes}
      `;
    case 'cargo':
      return `
        <path d="M 123 298 L 197 298 L 198 375 L 168 375 L 160 328 L 152 375 L 122 375 Z" fill="${base}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="120" y="330" width="12" height="18" rx="3" fill="${dark}" opacity="0.35"/>
        <rect x="188" y="330" width="12" height="18" rx="3" fill="${dark}" opacity="0.35"/>
        ${shoes}
      `;
    case 'jogger':
      return `
        <path d="M 124 298 L 196 298 L 194 373 L 169 373 L 160 328 L 151 373 L 126 373 Z" fill="${base}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="125" y="367" width="27" height="7" rx="3" fill="${dark}"/>
        <rect x="168" y="367" width="27" height="7" rx="3" fill="${dark}"/>
        ${shoes}
      `;
    case 'slacks':
      return `
        <path d="M 124 298 L 196 298 L 194 375 L 168 375 L 160 324 L 152 375 L 126 375 Z" fill="${base}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 139 306 L 139 370 M 181 306 L 181 370" stroke="${dark}" stroke-width="1.2" opacity="0.35"/>
        ${shoes}
      `;
    case 'jeans':
    default:
      return `
        <path d="M 123 298 L 197 298 L 196 375 L 167 375 L 160 326 L 153 375 L 124 375 Z" fill="url(#${uid}-bottom)" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 125 304 Q 134 312 138 301 M 195 304 Q 186 312 182 301" fill="none" stroke="#FBBF24" stroke-width="1.4" opacity="0.7"/>
        ${shoes}
      `;
  }
}

function renderTop(
  style: TopStyle,
  colorId: string,
  badge: TopBadge,
  skin: ReturnType<typeof resolveSkin>,
  uid: string
): string {
  const color = resolveClothingColor(colorId);
  const dark = color.dark ?? '#CBD5E1';
  const base = color.value;

  // Arms behind/around torso
  const arms = `
    <path d="M 116 226 C 95 234 88 258 92 276" fill="none" stroke="${base}" stroke-width="20" stroke-linecap="round"/>
    <path d="M 116 226 C 95 234 88 258 92 276" fill="none" stroke="${dark}" stroke-width="20" stroke-linecap="round" opacity="0.16"/>
    <circle cx="92" cy="279" r="10" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="1.6"/>
    <path d="M 204 226 C 224 236 234 256 236 270" fill="none" stroke="${base}" stroke-width="20" stroke-linecap="round"/>
    <circle cx="237" cy="272" r="10" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="1.6"/>
  `;

  let torso = '';
  switch (style) {
    case 'hoodie':
      torso = `
        <path d="M 114 222 C 122 214 198 214 206 222 L 204 302 C 180 307 140 307 116 302 Z" fill="url(#${uid}-top)" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 134 218 Q 160 238 186 218" fill="none" stroke="${dark}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M 149 230 L 147 254 M 171 230 L 173 254" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="147" cy="255" r="2.2" fill="${dark}"/><circle cx="173" cy="255" r="2.2" fill="${dark}"/>
        <path d="M 132 272 L 188 272 L 194 297 L 126 297 Z" fill="${dark}" opacity="0.22" stroke="${dark}" stroke-width="1.2"/>
      `;
      break;
    case 'apron':
      torso = `
        <path d="M 116 222 C 126 214 194 214 204 222 L 201 302 L 119 302 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
        <path d="M 132 232 L 188 232 L 194 308 L 126 308 Z" fill="url(#${uid}-top)" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 136 218 L 136 234 M 184 218 L 184 234" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>
        <rect x="142" y="264" width="36" height="22" rx="4" fill="${dark}" opacity="0.22"/>
      `;
      break;
    case 'blazer':
      torso = `
        <path d="M 114 222 C 124 214 196 214 206 222 L 202 302 L 118 302 Z" fill="url(#${uid}-top)" stroke="${dark}" stroke-width="1.8"/>
        <polygon points="142,217 178,217 160,264" fill="#FFFFFF"/>
        <polygon points="142,217 154,252 135,244" fill="${dark}" opacity="0.35"/>
        <polygon points="178,217 166,252 185,244" fill="${dark}" opacity="0.35"/>
        <circle cx="160" cy="274" r="2.5" fill="#FBBF24"/><circle cx="160" cy="288" r="2.5" fill="#FBBF24"/>
      `;
      break;
    case 'chefCoat':
      torso = `
        <path d="M 115 222 C 124 214 196 214 205 222 L 202 304 L 118 304 Z" fill="url(#${uid}-top)" stroke="${dark}" stroke-width="1.8"/>
        <path d="M 140 218 L 160 236 L 180 218" fill="none" stroke="${dark}" stroke-width="2.2"/>
        <path d="M 164 234 L 164 302" stroke="${dark}" stroke-width="1.6" opacity="0.5"/>
        <circle cx="153" cy="248" r="2.2" fill="${dark}"/><circle cx="153" cy="264" r="2.2" fill="${dark}"/>
        <circle cx="173" cy="248" r="2.2" fill="${dark}"/><circle cx="173" cy="264" r="2.2" fill="${dark}"/>
      `;
      break;
    case 'knit':
      torso = `
        <path d="M 115 222 C 124 214 196 214 205 222 L 201 302 L 119 302 Z" fill="url(#${uid}-top)" stroke="${dark}" stroke-width="1.8"/>
        <path d="M 138 218 Q 160 234 182 218" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>
        <path d="M 120 294 L 200 294" stroke="${dark}" stroke-width="6" opacity="0.35"/>
      `;
      break;
    case 'tshirt':
    default:
      torso = `
        <path d="M 116 222 C 125 215 195 215 204 222 L 200 302 L 120 302 Z" fill="url(#${uid}-top)" stroke="${dark}" stroke-width="1.8"/>
        <path d="M 140 218 Q 160 232 180 218" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>
      `;
      break;
  }

  return `${arms}${torso}${renderTopBadge(badge)}`;
}

function renderFaceAccessory(acc: FaceAccessory): string {
  switch (acc) {
    case 'roundGlasses':
      return `
        <g stroke="#2B303A" stroke-width="2.6" fill="#FFFFFF" fill-opacity="0.16">
          <circle cx="132" cy="146" r="19"/>
          <circle cx="188" cy="146" r="19"/>
          <path d="M 151 146 Q 160 142 169 146" fill="none"/>
          <path d="M 102 142 L 113 145 M 207 145 L 218 142" fill="none"/>
        </g>
      `;
    case 'squareGlasses':
      return `
        <g stroke="#1E293B" stroke-width="3" fill="#FFFFFF" fill-opacity="0.14">
          <rect x="112" y="130" width="38" height="30" rx="7"/>
          <rect x="170" y="130" width="38" height="30" rx="7"/>
          <path d="M 150 144 L 170 144" fill="none"/>
        </g>
      `;
    case 'sunglasses':
      return `
        <g>
          <rect x="111" y="131" width="40" height="28" rx="9" fill="#1E293B" stroke="#0F172A" stroke-width="2.4"/>
          <rect x="169" y="131" width="40" height="28" rx="9" fill="#1E293B" stroke="#0F172A" stroke-width="2.4"/>
          <path d="M 151 142 L 169 142" stroke="#0F172A" stroke-width="3"/>
          <path d="M 118 137 L 128 153 M 176 137 L 186 153" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.35"/>
        </g>
      `;
    case 'blushHeart':
      return `
        <path d="M 117 170 C 117 170 111 166 111 162 C 111 160 113 158.5 115 160 C 116 160.5 117 162 117 162 C 117 162 118 160.5 119 160 C 121 158.5 123 160 123 162 C 123 166 117 170 117 170 Z" fill="#FB7185"/>
      `;
    case 'none':
    default:
      return '';
  }
}

function renderHeadAccessory(acc: HeadAccessory): string {
  switch (acc) {
    case 'cap':
      return `
        <g>
          <path d="M 96 116 C 98 76 128 66 160 66 C 192 66 222 76 224 116 Z" fill="#2563EB" stroke="#1E3A8A" stroke-width="2"/>
          <path d="M 90 114 Q 160 100 240 118 Q 210 126 160 120 Q 112 118 90 114 Z" fill="#1D4ED8" stroke="#1E3A8A" stroke-width="1.8"/>
          <circle cx="160" cy="65" r="4" fill="#FBBF24"/>
        </g>
      `;
    case 'chefHat':
      return `
        <g>
          <path d="M 116 96 C 102 82 108 58 130 58 C 138 42 182 42 190 58 C 212 58 218 82 204 96 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
          <rect x="118" y="92" width="84" height="16" rx="4" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.8"/>
        </g>
      `;
    case 'beret':
      return `
        <g transform="rotate(-10 160 88)">
          <ellipse cx="160" cy="84" rx="64" ry="24" fill="#E11D48" stroke="#9F1239" stroke-width="2"/>
          <path d="M 158 60 L 162 52" stroke="#9F1239" stroke-width="3.5" stroke-linecap="round"/>
        </g>
      `;
    case 'headband':
      return `
        <g>
          <path d="M 103 118 C 110 74 210 74 217 118" fill="none" stroke="#FB7185" stroke-width="7" stroke-linecap="round"/>
          <g transform="translate(194, 78) rotate(18)">
            <ellipse cx="-10" cy="0" rx="10" ry="6" fill="#F43F5E" stroke="#BE123C" stroke-width="1.5"/>
            <ellipse cx="10" cy="0" rx="10" ry="6" fill="#F43F5E" stroke="#BE123C" stroke-width="1.5"/>
            <circle cx="0" cy="0" r="4.5" fill="#FFE4E6" stroke="#BE123C" stroke-width="1.4"/>
          </g>
        </g>
      `;
    case 'headset':
      return `
        <g>
          <path d="M 96 140 C 96 76 224 76 224 140" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>
          <rect x="86" y="132" width="14" height="32" rx="7" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
          <rect x="220" y="132" width="14" height="32" rx="7" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
          <path d="M 93 162 Q 108 182 134 184" fill="none" stroke="#334155" stroke-width="3" stroke-linecap="round"/>
          <circle cx="136" cy="184" r="4" fill="#38BDF8"/>
        </g>
      `;
    case 'none':
    default:
      return '';
  }
}

function renderHandProp(prop: HandProp): string {
  switch (prop) {
    case 'megaphone':
      return `
        <g transform="translate(88, 258) rotate(-22)">
          <rect x="0" y="10" width="10" height="22" rx="4" fill="#1D4ED8" stroke="#1E3A8A" stroke-width="1.8"/>
          <path d="M -28 -16 L 16 -4 L 16 14 L -28 24 Z" fill="#F8FAFC" stroke="#2563EB" stroke-width="2.4" stroke-linejoin="round"/>
          <ellipse cx="-28" cy="4" rx="9" ry="20" fill="#2563EB" stroke="#1E3A8A" stroke-width="2"/>
          <ellipse cx="-26" cy="4" rx="5" ry="12" fill="#60A5FA"/>
          <rect x="14" y="-3" width="11" height="16" rx="4" fill="#2563EB" stroke="#1E3A8A" stroke-width="1.8"/>
        </g>
      `;
    case 'coffee':
      return `
        <g transform="translate(88, 258)">
          <polygon points="-12,-14 12,-14 9,18 -9,18" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.8" stroke-linejoin="round"/>
          <polygon points="-11,-4 11,-4 10,8 -10,8" fill="#B45309"/>
          <rect x="-14" y="-19" width="28" height="6" rx="2.5" fill="#334155"/>
          <circle cx="0" cy="2" r="3" fill="#FEF3C7"/>
        </g>
      `;
    case 'baguette':
      return `
        <g transform="translate(86, 256) rotate(-25)">
          <rect x="-9" y="-6" width="20" height="32" rx="3" fill="#E7C28B" stroke="#B45309" stroke-width="1.6"/>
          <ellipse cx="0" cy="-16" rx="8" ry="18" fill="#F59E0B" stroke="#92400E" stroke-width="1.6"/>
          <path d="M -3 -24 L 3 -20 M -3 -16 L 3 -12" stroke="#FEF3C7" stroke-width="2" stroke-linecap="round"/>
        </g>
      `;
    case 'shopBag':
      return `
        <g transform="translate(86, 286)">
          <path d="M -8 -14 C -8 -24 8 -24 8 -14" fill="none" stroke="#BE123C" stroke-width="2.5"/>
          <rect x="-15" y="-14" width="30" height="34" rx="4" fill="#FB7185" stroke="#BE123C" stroke-width="1.8"/>
          <circle cx="0" cy="3" r="5" fill="#FFF1F2" opacity="0.9"/>
        </g>
      `;
    case 'phone':
      return `
        <g transform="translate(88, 260) rotate(-12)">
          <rect x="-11" y="-18" width="22" height="36" rx="4" fill="#1E293B" stroke="#0F172A" stroke-width="1.8"/>
          <rect x="-8.5" y="-13" width="17" height="26" rx="2" fill="#38BDF8"/>
          <circle cx="0" cy="-1" r="4" fill="#FFFFFF" opacity="0.85"/>
        </g>
      `;
    case 'none':
    default:
      return '';
  }
}

/**
 * Renders the avatar to a self-contained crisp SVG string.
 * Safe for web, React dangerouslySetInnerHTML, Android WebView, and Canvas->WebP export.
 */
export function renderAvatarSvg(
  rawConfig: Partial<AvatarConfig> | AvatarConfig,
  options: AvatarRenderOptions = {}
): string {
  const config = normalizeAvatarConfig(rawConfig);
  const mode = options.mode ?? 'full';
  const uid = options.uid ?? nextUid();
  const includeBg = options.includeBackground ?? true;
  const ariaLabel = options.ariaLabel ?? '소상공인 캐릭터 아바타';

  const skin = resolveSkin(config.skinColor);
  const hair = resolveHairColor(config.hairColor);
  const eyeColor = resolveEyeColor(config.eyeColor);
  const topColor = resolveClothingColor(config.topColor);
  const bottomColor = resolveClothingColor(config.bottomColor);
  const bg = resolveBgTheme(config.bgColor);

  const viewBox = mode === 'bust' ? '16 10 288 270' : '0 0 320 420';
  const widthAttr = options.size !== undefined ? `width="${options.size}"` : '';
  const heightAttr = options.size !== undefined ? `height="${options.size}"` : '';

  const blushOpacity = config.blushLevel === 0 ? 0 : config.blushLevel === 1 ? 0.32 : 0.58;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${widthAttr} ${heightAttr} role="img" aria-label="${ariaLabel}">
  <defs>
    <linearGradient id="${uid}-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bg.top}"/>
      <stop offset="100%" stop-color="${bg.bottom}"/>
    </linearGradient>
    <radialGradient id="${uid}-skin" cx="48%" cy="38%" r="62%">
      <stop offset="0%" stop-color="${skin.highlight}"/>
      <stop offset="55%" stop-color="${skin.base}"/>
      <stop offset="100%" stop-color="${skin.shadow}"/>
    </radialGradient>
    <radialGradient id="${uid}-blush" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${skin.blush}" stop-opacity="${blushOpacity}"/>
      <stop offset="100%" stop-color="${skin.blush}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${uid}-hair" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${hair.shine}"/>
      <stop offset="32%" stop-color="${hair.base}"/>
      <stop offset="100%" stop-color="${hair.dark}"/>
    </linearGradient>
    <radialGradient id="${uid}-iris" cx="50%" cy="38%" r="60%">
      <stop offset="0%" stop-color="${eyeColor.light ?? eyeColor.value}"/>
      <stop offset="55%" stop-color="${eyeColor.value}"/>
      <stop offset="100%" stop-color="${eyeColor.dark ?? eyeColor.value}"/>
    </radialGradient>
    <linearGradient id="${uid}-top" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${topColor.light ?? topColor.value}"/>
      <stop offset="45%" stop-color="${topColor.value}"/>
      <stop offset="100%" stop-color="${topColor.dark ?? topColor.value}"/>
    </linearGradient>
    <linearGradient id="${uid}-bottom" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bottomColor.value}"/>
      <stop offset="100%" stop-color="${bottomColor.dark ?? bottomColor.value}"/>
    </linearGradient>
  </defs>

  ${includeBg ? renderBackground(config.bgColor, uid, mode) : ''}
  ${mode === 'full' ? '<ellipse cx="160" cy="390" rx="54" ry="11" fill="#0F172A" opacity="0.14"/>' : ''}

  ${renderHairBack(config.hairStyle, hair, uid)}

  <!-- Bottom & Shoes (full mode) -->
  ${mode === 'full' ? renderBottom(config.bottomStyle, config.bottomColor, skin, uid) : ''}

  <!-- Neck & Chin Shadow -->
  <rect x="147" y="194" width="26" height="30" rx="10" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="1.4"/>
  <path d="M 147 201 Q 160 212 173 201 L 173 208 Q 160 217 147 208 Z" fill="${skin.shadow}" opacity="0.65"/>

  <!-- Top & Arms -->
  ${renderTop(config.topStyle, config.topColor, config.topBadge, skin, uid)}

  <!-- Ears -->
  <ellipse cx="99" cy="151" rx="11" ry="14" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="1.6"/>
  <path d="M 96 146 Q 102 151 97 157" fill="none" stroke="${skin.shadow}" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="221" cy="151" rx="11" ry="14" fill="${skin.base}" stroke="${skin.shadow}" stroke-width="1.6"/>
  <path d="M 224 146 Q 218 151 223 157" fill="none" stroke="${skin.shadow}" stroke-width="2" stroke-linecap="round"/>

  <!-- Face Base (Soft 3D Shading) -->
  <path d="M 102 142 C 102 98 128 86 160 86 C 192 86 218 98 218 142 C 218 184 192 206 160 206 C 128 206 102 184 102 142 Z" fill="url(#${uid}-skin)" stroke="${skin.shadow}" stroke-width="1.8"/>

  <!-- Cheek Blush -->
  ${blushOpacity > 0 ? `
    <ellipse cx="122" cy="166" rx="16" ry="10" fill="url(#${uid}-blush)"/>
    <ellipse cx="198" cy="166" rx="16" ry="10" fill="url(#${uid}-blush)"/>
  ` : ''}

  <!-- Facial Features -->
  ${renderEyes(config.eyeStyle, eyeColor, uid)}
  ${renderNose(config.noseStyle, skin)}
  ${renderMouth(config.mouthStyle)}
  ${renderEyebrows(config.eyebrowStyle, hair.dark)}
  ${renderFaceAccessory(config.faceAccessory)}

  <!-- Front Hair & Bangs -->
  ${renderHairFront(config.hairStyle, hair, uid)}

  <!-- Head Accessory -->
  ${renderHeadAccessory(config.headAccessory)}

  <!-- Hand Prop -->
  ${renderHandProp(config.handProp)}
</svg>`;
}
