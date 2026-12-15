/* avatar-kit.js : 아바타 전체(아이템+그림+옷장 화면). 아이템 추가 시 RAW 목록과 DB items 테이블을 함께 수정 */
(function(){
// 아이템 목록. 한 줄 = 아이템 하나: 이름|가격(0=무료)|모양|색|무늬
// id는 저장에 쓰이므로, 새 아이템은 반드시 각 목록의 "맨 아래"에 추가
const RAW = {
hair:`단정 앞머리|0|full|short
옆가르마|0|side|short
똑단발|0|full|bob
물결 단발|100|wavy|bob
긴 생머리|0|part|long
공주 롱헤어|150|wavy|long
양갈래|150|full|twin
만두머리|200|wavy|buns
포니테일|100|side|pony
뽀글머리|200|wavy|curly
땋은머리|200|part|braid`,
top:`흰 티|0|tee|#fff|
하트 티|0|tee|#ffb3cd|heart
줄무늬 티|0|long|#8fd3ff|stripe
별 맨투맨|100|long|#ffd866|star
곰돌이 후드|200|hood|#c99a6e|bear
민트 후드|150|hood|#8fe3c2|
라벤더 후드|150|hood|#b9a4ff|heart
체리 니트|150|long|#ff6f7d|dot
민소매|0|vest|#ffe08a|
꽃 블라우스|200|shirt|#fff0f5|flower
교복 셔츠|150|shirt|#fff|tie
세일러|300|shirt|#eaf4ff|sailor
딸기 티|150|tee|#ff8f9f|dot
구름 니트|200|long|#bfe3ff|cloud
네이비 재킷|300|shirt|#46558f|tie
무지개 티|250|tee|#fff|rainbow
복숭아 니트|150|long|#ffc4a3|heart
체크 셔츠|150|shirt|#9ed39a|stripe
별밤 후드|300|hood|#4b4380|star
수박 민소매|100|vest|#7fd68a|dot`,
bottom:`청바지|0|pants|#6c93d6|
베이지 바지|0|pants|#d9bd93|
검정 반바지|0|shorts|#555066|
핑크 치마|0|skirt|#ff9ec1|
체크 치마|150|skirt|#c9566b|stripe
튀튀 치마|250|tutu|#d9c2ff|
멜빵바지|300|overall|#5f86c9|
당근 멜빵|300|overall|#ff9f5a|
와이드 팬츠|150|wide|#8a78c9|
트레이닝|100|pants|#9aa0ae|side
물방울 치마|200|skirt|#7cc7f2|dot
하트 반바지|150|shorts|#ff7da8|heart
별 치마|250|skirt|#3f3a70|star
잔디 반바지|100|shorts|#79c98c|`,
shoes:`흰 운동화|0|#fff
빨간 구두|100|#f0556a
노란 장화|150|#ffd23f
검정 구두|0|#44405a
핑크 운동화|100|#ff9ec1
민트 운동화|100|#7fd9c4`,
hat:`없음|0|none
리본|100|ribbon
고양이 귀|200|cat
토끼 귀|250|bunny
비니|150|beanie
왕관|500|crown
베레모|200|beret
꽃핀|100|pin`,
glasses:`없음|0|none
동글 안경|100|round
하트 안경|250|heart
선글라스|200|sun`,
item:`없음|0|none
책가방|200|bag
풍선|150|balloon
곰인형|300|doll
요술봉|250|wand
천사 날개|500|wings`,
eyes:`초롱초롱|0|shine
웃는 눈|0|smile
윙크|100|wink
콕 점눈|0|dot`,
mouth:`방긋|0|smile
활짝|0|open
고양이 입|100|cat
메롱|100|tongue`
};
const SLOTS = {hair:'머리',top:'상의',bottom:'하의',shoes:'신발',hat:'모자',glasses:'안경',item:'소품',eyes:'눈',mouth:'입'};
const CATALOG = {};
for (const s in RAW) CATALOG[s] = RAW[s].split('\n').map((line, i) => {
  const [name, price, a, b, c] = line.split('|');
  return { id: s + '_' + i, name, price: +price, a, b, c };
});
const SKINS = ['#ffe3cf','#f8cba6','#dca47a','#a8714f'];
const HAIRCOLORS = ['#4a3540','#8a5a44','#e8b25c','#ff9fbe','#a996f0','#6fc3df'];
// 캐릭터를 SVG로 그림(직접 그린 원본 도형). 모든 옷이 같은 몸 좌표를 써서 핏이 맞음
const LINE = '#5a4266';
const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const C = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${LINE}" stroke-width="2.5"/>`;
const E = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${LINE}" stroke-width="2.5"/>`;
const HEART = (x, y, f) => P(`M${x} ${y+9}C${x-16} ${y-2} ${x-6} ${y-12} ${x} ${y-3}C${x+6} ${y-12} ${x+16} ${y-2} ${x} ${y+9}Z`, f);
const STAR = (x, y, f) => P(`M${x} ${y-10}L${x+3} ${y-3}H${x+10}L${x+5} ${y+2}L${x+7} ${y+9}L${x} ${y+5}L${x-7} ${y+9}L${x-5} ${y+2}L${x-10} ${y-3}H${x-3}Z`, f);
const pick = (slot, cfg) => CATALOG[slot].find(i => i.id === cfg[slot]) || CATALOG[slot][0];

function hairBack(type, c) {
  const big = 'M36 90C30 8 170 8 164 90';
  return ({
    short: '',
    bob: P(big + 'L170 132Q150 148 128 130H72Q50 148 30 132Z', c),
    long: P(big + 'L172 200Q136 216 100 196Q64 216 28 200Z', c),
    twin: E(34,130,18,36,c) + E(166,130,18,36,c),
    buns: C(52,36,21,c) + C(148,36,21,c),
    pony: `<g transform="rotate(-22 165 95)">${E(166,100,21,48,c)}</g>`,
    curly: [[46,55],[36,85],[40,115],[154,55],[164,85],[160,115],[72,34],[100,28],[128,34]].map(p => C(p[0],p[1],21,c)).join(''),
    braid: [110,130,150,168].map((y,i) => C(40,y,13-i,c) + C(160,y,13-i,c)).join('')
  })[type];
}
function hairFront(type, c) {
  const top = 'C34 40 66 22 100 22S166 40 160 94';
  return P(({
    full: `M40 94${top}Q152 70 146 64Q100 80 54 64Q48 72 40 94Z`,
    side: `M40 94${top}Q156 66 138 50Q108 82 54 78Q46 84 40 94Z`,
    part: `M40 100${top}Q148 58 102 42Q88 68 40 100Z`,
    wavy: `M40 94${top}Q148 82 142 64Q128 82 114 64Q100 82 86 64Q72 82 58 64Q50 82 40 94Z`
  })[type], c);
}
function eyes(t) {
  const one = (x, kind) => kind === 'smile' ? P(`M${x-9} 98Q${x} 86 ${x+9} 98`, 'none')
    : kind === 'dot' ? C(x,95,4.5,LINE)
    : E(x,95,8,10,LINE) + `<circle cx="${x+3}" cy="91" r="3.5" fill="#fff"/><circle cx="${x-3}" cy="100" r="1.8" fill="#fff"/>`;
  return t === 'wink' ? one(76,'shine') + one(124,'smile') : one(76,t) + one(124,t);
}
const MOUTH = {
  smile: P('M91 112Q100 121 109 112', 'none'),
  open: P('M89 110H111Q109 126 100 126T89 110Z', '#ff7a8a'),
  cat: P('M88 112Q94 120 100 112Q106 120 112 112', 'none'),
  tongue: P('M96 116Q96 128 103 126T108 115', '#ff8fa3') + P('M89 113Q100 119 111 113', 'none')
};
function deco(kind, y) {
  const w = 'stroke="#fff" stroke-width="4" stroke-linecap="round"';
  switch (kind) {
    case 'heart': return HEART(100, y, '#ff5f8f');
    case 'star': return STAR(100, y, '#fff3a0');
    case 'stripe': return `<path d="M80 ${y-9}H120M78 ${y+4}H122" ${w}/>`;
    case 'dot': return [[86,-8],[112,-5],[98,6],[84,14],[116,12]].map(p => `<circle cx="${p[0]}" cy="${y+p[1]}" r="3" fill="#fff"/>`).join('');
    case 'bear': return C(90,y-8,5,'#8d6344') + C(110,y-8,5,'#8d6344') + C(100,y,11,'#f4d9b8') + C(96,y-2,1,LINE) + C(104,y-2,1,LINE);
    case 'flower': case 'cloud': return [[-7,0],[7,0],[0,-7],[0,7]].map(p => C(100+p[0]*(kind==='cloud'?1.6:1),y+p[1]*(kind==='cloud'?.6:1),6,kind==='cloud'?'#fff':'#ff8fb8')).join('') + C(100,y,4,kind==='cloud'?'#fff':'#ffd866');
    case 'tie': return P(`M86 144L100 158L114 144`, '#fff') + P(`M100 158L93 186L100 195L107 186Z`, '#ff5f7f');
    case 'sailor': return P('M78 144L100 174L122 144L112 143L100 157L88 143Z', '#46558f') + HEART(100, 175, '#ff5f7f');
    case 'rainbow': return ['#ff6f7d','#ffc24d','#6fc3df'].map((c,i) => `<path d="M${84+i*4} ${y+8}A${16-i*4} ${16-i*4} 0 0 1 ${116-i*4} ${y+8}" fill="none" stroke="${c}" stroke-width="4"/>`).join('');
    default: return '';
  }
}
function arm(side, skin, top) {
  const [x1,y1,x2,y2] = side < 0 ? [80,155,57,194] : [120,155,143,194];
  const seg = (t, col, w) => `<path d="M${x1} ${y1}L${x1+(x2-x1)*t} ${y1+(y2-y1)*t}" stroke="${LINE}" stroke-width="${w+5}" stroke-linecap="round"/><path d="M${x1} ${y1}L${x1+(x2-x1)*t} ${y1+(y2-y1)*t}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  const len = { tee: .4, shirt: .85, long: .85, hood: .85, vest: 0 }[top.a];
  return seg(1, skin, 13) + (len ? seg(len, top.b, 17) : '');
}
function topArt(t) {
  const hood = t.a === 'hood' ? P('M72 140Q100 176 128 140Q100 132 72 140Z', t.b) : '';
  return P('M82 142Q100 152 118 142L128 156L131 204Q100 214 69 204L72 156Z', t.b) + hood + deco(t.c, 180);
}
function bottomArt(b, skin) {
  const c = b.b;
  const pants = (end, w = 0) => P(`M72 196H128L${128+w} ${end}H104L100 218L96 ${end}H${72-w}Z`, c);
  if (b.a === 'skirt') return P('M74 196H126L142 236Q100 248 58 236Z', c) + deco(b.c, 222);
  if (b.a === 'tutu') return P('M74 196H126L146 228Q135 240 123 232Q112 244 100 234Q88 244 77 232Q65 240 54 228Z', c);
  if (b.a === 'shorts') return pants(228, 2) + deco(b.c, 208);
  if (b.a === 'wide') return pants(260, 10);
  return pants(260) + (b.c === 'side' ? '<path d="M77 204V255M123 204V255" stroke="#fff" stroke-width="4"/>' : '');
}
function overallBib(b) {
  return b.a !== 'overall' ? '' : P('M82 170H118V206H82Z', b.b) + P('M82 172L78 148M118 172L122 148', 'none') + C(86,175,3,'#ffe066') + C(114,175,3,'#ffe066');
}
const HATS = {
  none: '',
  ribbon: `<g transform="translate(140 42) rotate(20)">${P('M0 0L-24 -14V14ZM0 0L24 -14V14Z','#ff6f9c')}${C(0,0,7,'#ff9ec1')}</g>`,
  cat: P('M50 50L48 6L86 32ZM150 50L152 6L114 32Z','#ffb3cd'),
  bunny: `<g>${E(76,22,13,32,'#fff')}${E(124,22,13,32,'#fff')}${E(76,22,6,22,'#ffb3cd')}${E(124,22,6,22,'#ffb3cd')}</g>`,
  beanie: P('M48 60Q52 8 100 10T152 60Q100 40 48 60Z','#ff8a65') + C(100,10,11,'#fff'),
  crown: P('M72 34L68 4L86 18L100 0L114 18L132 4L128 34Q100 26 72 34Z','#ffd23f') + C(100,23,4,'#ff5f8f'),
  beret: E(90,34,50,22,'#d94f70') + P('M90 12V3','none'),
  pin: [[0,-9],[9,-2],[5,8],[-5,8],[-9,-2]].map(p => C(56+p[0],56+p[1],7,'#fff')).join('') + C(56,56,6,'#ffd23f')
};
const GLASSES = {
  none: '',
  round: `<g>${C(76,96,15,'#ffffff30')}${C(124,96,15,'#ffffff30')}${P('M91 94Q100 88 109 94','none')}</g>`,
  heart: HEART(76,97,'#ff5f8f66') + HEART(124,97,'#ff5f8f66') + P('M85 93H115','none'),
  sun: P('M58 86H95Q94 110 77 110T58 86ZM105 86H142Q140 110 123 110T105 86ZM95 90H105','#3d3552')
};
const BEHIND = {
  bag: P('M56 150Q56 140 70 140H130Q144 140 144 150V202H56Z','#ffb347'),
  wings: P('M76 165C30 110 -4 140 20 168C2 186 34 212 76 186ZM124 165C170 110 204 140 180 168C198 186 166 212 124 186Z','#fff')
};
const HELD = {
  bag: P('M82 146L78 190M118 146L122 190','none'),
  balloon: P('M143 196Q180 170 172 132','none') + E(172,108,22,26,'#ff6f7d'),
  doll: C(46,190,7,'#b98560') + C(66,190,7,'#b98560') + E(56,218,13,14,'#c99a6e') + C(56,200,14,'#c99a6e') + C(51,198,1.5,LINE) + C(61,198,1.5,LINE) + E(56,205,6,4,'#f4d9b8'),
  wand: P('M143 196L168 160','none') + STAR(172,152,'#ffe066')
};
function avatarSVG(cfg, viewBox = '0 -12 200 302') {
  const g = k => pick(k, cfg);
  const skin = SKINS.includes(cfg.skin) ? cfg.skin : SKINS[0];
  const hc = HAIRCOLORS.includes(cfg.hairColor) ? cfg.hairColor : HAIRCOLORS[0];
  const hair = g('hair'), top = g('top'), bottom = g('bottom'), shoes = g('shoes'), item = g('item').a;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="아바타">`
    + (BEHIND[item] || '') + hairBack(hair.b, hc)
    + P('M80 198H97V262H80ZM103 198H120V262H103Z', skin)
    + E(85,267,17,10,shoes.a) + E(115,267,17,10,shoes.a)
    + P('M90 132H110V150H90Z', skin)
    + bottomArt(bottom, skin) + topArt(top) + overallBib(bottom)
    + arm(-1, skin, top) + arm(1, skin, top)
    + C(42,95,11,skin) + C(158,95,11,skin) + E(100,87,60,55,skin)
    + eyes(g('eyes').a)
    + '<ellipse cx="62" cy="112" rx="10" ry="6" fill="#ff7f9f" opacity=".45"/><ellipse cx="138" cy="112" rx="10" ry="6" fill="#ff7f9f" opacity=".45"/>'
    + MOUTH[g('mouth').a] + hairFront(hair.a, hc) + GLASSES[g('glasses').a] + HATS[g('hat').a] + (HELD[item] || '') + '</svg>';
}
const BOX = {top:'40 125 120 100', bottom:'45 180 110 100', shoes:'55 210 90 80', item:'0 40 200 240'};
const defaults = () => { const c = {skin:SKINS[0], hairColor:HAIRCOLORS[0]}; for (const s in CATALOG) c[s] = CATALOG[s][0].id; return c; };
const CSS = `:host{display:block;max-width:480px;margin:auto;font-family:inherit;color:#4b3766;background:#f1ebff;border-radius:24px;padding:12px}
svg{display:block;width:100%;height:100%}.stage{height:320px;background:#e4d9ff;border-radius:24px;padding:8px}
.row{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0}
button{font:inherit;color:inherit;background:#fff;border:2px solid #d9ccf5;border-radius:99px;padding:7px 12px;cursor:pointer}
button[aria-pressed=true]{background:#ffd3e4;border-color:#ff7fae}button:disabled{opacity:.5}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;max-height:340px;overflow:auto}
.card{border-radius:16px;padding:4px}.card svg{height:72px}small{display:block}.dot{width:30px;height:30px;padding:0}`;
class AvatarCloset extends HTMLElement {
  constructor() {
    super(); this.attachShadow({mode:'open'});
    this.cfg = defaults(); this.owned = []; this.points = 0; this.tab = 'top'; this.msg = ''; this.busy = false; this.ready = false;
    this.shadowRoot.addEventListener('click', e => this.click(e.target.closest('button')));
  }
  connectedCallback() { if (this.hasAttribute('demo')) { this.points = 1000; this.ready = true; } this.render(); }
  set supabase(client) { this.db = client; this.load(); }
  async load() {
    this.ready = false; this.msg = '불러오는 중…'; this.render();
    try {
      const { data: { user } } = await this.db.auth.getUser();
      if (!user) throw new Error('로그인이 필요해요.');
      const res = await Promise.all([
        this.db.from('wallets').select('points').eq('user_id', user.id).maybeSingle(),
        this.db.from('inventory').select('item_id').eq('user_id', user.id),
        this.db.from('avatars').select('config').eq('user_id', user.id).maybeSingle()]);
      const bad = res.find(r => r.error); if (bad) throw bad.error;
      this.points = res[0].data?.points ?? 0;
      this.owned = res[1].data.map(r => r.item_id);
      this.cfg = {...defaults(), ...res[2].data?.config};
      this.ready = true; this.msg = '';
    } catch (err) { this.msg = '불러오지 못했어요: ' + err.message; }
    this.render();
  }
  has(it) { return it.price === 0 || this.owned.includes(it.id); }
  locked() { return Object.keys(CATALOG).map(s => pick(s, this.cfg)).filter(it => !this.has(it)); }
  async click(b) {
    if (!b || this.busy || !this.ready) return;
    const d = b.dataset, any = a => a[Math.floor(Math.random() * a.length)];
    this.msg = '';
    if (d.tab) this.tab = d.tab;
    else if (d.item) this.cfg[this.tab] = d.item;
    else if (d.k) this.cfg[d.k] = d.v;
    else if (d.act === 'random') { for (const s in CATALOG) this.cfg[s] = any(CATALOG[s]).id; this.cfg.skin = any(SKINS); this.cfg.hairColor = any(HAIRCOLORS); }
    else if (d.act === 'reset') this.cfg = defaults();
    else if (d.act === 'buy') await this.buy();
    else if (d.act === 'save') await this.save();
    this.render();
  }
  async buy() {
    const need = this.locked(), sum = need.reduce((a, i) => a + i.price, 0);
    if (sum > this.points) return void (this.msg = '포인트가 모자라요.');
    if (this.db) {
      this.busy = true; this.render();
      const { data, error } = await this.db.rpc('buy_items', { ids: need.map(i => i.id) });
      this.busy = false;
      if (error) return void (this.msg = '구매하지 못했어요: ' + error.message);
      this.points = data;
    } else this.points -= sum;
    this.owned.push(...need.map(i => i.id)); this.msg = '구매했어요!';
  }
  async save() {
    if (this.locked().length) return void (this.msg = '먼저 아이템을 구매해 주세요.');
    if (this.db) {
      this.busy = true; this.render();
      const { error } = await this.db.rpc('save_avatar', { cfg: this.cfg });
      this.busy = false;
      if (error) return void (this.msg = '저장하지 못했어요: ' + error.message);
    }
    this.msg = '프로필에 적용했어요!';
    this.dispatchEvent(new CustomEvent('avatar-saved', { detail: {...this.cfg}, bubbles: true }));
  }
  render() {
    const need = this.locked(), sum = need.reduce((a, i) => a + i.price, 0), off = this.busy || !this.ready ? 'disabled' : '';
    const btn = (attr, on, label, cls = '') => `<button type="button" class="${cls}" ${attr} aria-pressed="${on}" ${off}>${label}</button>`;
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="row"><b>${this.points}P</b></div><div class="stage">${avatarSVG(this.cfg)}</div>
<div class="row">${btn('data-act="random"', false, '랜덤')}${btn('data-act="reset"', false, '초기화')}${btn('data-act="save"', false, '프로필에 적용')}${need.length ? btn('data-act="buy"', false, `${need.length}개 구매 (${sum}P)`) : ''}</div>
<div class="row" role="status">${this.msg.replace(/[<>&]/g, '')}</div>
<div class="row">${Object.entries(SLOTS).map(([k, v]) => btn(`data-tab="${k}"`, k === this.tab, v)).join('')}</div>
${[['skin', SKINS], ['hairColor', HAIRCOLORS]].map(([k, list]) => `<div class="row">${list.map(c => btn(`data-k="${k}" data-v="${c}" style="background:${c}" aria-label="${k === 'skin' ? '피부색' : '머리색'} ${c}"`, this.cfg[k] === c, '', 'dot')).join('')}</div>`).join('')}
<div class="grid">${CATALOG[this.tab].map(it => btn(`data-item="${it.id}"`, this.cfg[this.tab] === it.id, `${avatarSVG({...this.cfg, [this.tab]: it.id}, BOX[this.tab] || '20 -12 160 160')}<b>${it.name}</b><small>${this.has(it) ? '보유' : it.price + 'P'}</small>`, 'card')).join('')}</div>`;
  }
}
window.AvatarKit = { svg: cfg => avatarSVG({...defaults(), ...cfg}), face: cfg => avatarSVG({...defaults(), ...cfg}, '24 -2 152 152') };
if (!customElements.get('avatar-closet')) customElements.define('avatar-closet', AvatarCloset);
})();
