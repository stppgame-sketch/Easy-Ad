import React, { useId, useMemo, useState } from "react";
import "./avatar-maker.css";

/**
 * Anyone Ad Avatar Maker
 * React component. No image assets or external libraries required.
 * Props:
 *   initialAvatar: partial avatar config
 *   onSave(avatar): called with serializable avatar config
 */
const CATALOG = {
  skin: [
    { id: "ivory", label: "밝은 피부", color: "#F7D6C2" },
    { id: "peach", label: "복숭아", color: "#EFB99E" },
    { id: "tan", label: "따뜻한 피부", color: "#C98768" },
    { id: "deep", label: "짙은 피부", color: "#87553F" }
  ],
  hair: [
    { id: "black", label: "블랙", color: "#302B35" },
    { id: "brown", label: "브라운", color: "#754B3A" },
    { id: "blonde", label: "골드", color: "#D6A45E" },
    { id: "pink", label: "핑크", color: "#DB8DAF" },
    { id: "blue", label: "블루", color: "#718DBD" }
  ],
  outfit: [
    { id: "cream", label: "크림 후드", color: "#F2E9DD" },
    { id: "lavender", label: "라벤더 후드", color: "#A99AE8" },
    { id: "mint", label: "민트 후드", color: "#8BCBB8" },
    { id: "navy", label: "네이비 재킷", color: "#394765" }
  ],
  eyes: [
    { id: "sparkle", label: "반짝 눈" },
    { id: "round", label: "동그란 눈" },
    { id: "happy", label: "웃는 눈" },
    { id: "wink", label: "윙크" }
  ],
  mouth: [
    { id: "smile", label: "미소" },
    { id: "open", label: "활짝 웃음" },
    { id: "small", label: "작은 입" },
    { id: "cat", label: "고양이 입" }
  ],
  accessory: [
    { id: "none", label: "없음" },
    { id: "glasses", label: "동그란 안경" },
    { id: "crown", label: "왕관" },
    { id: "cap", label: "캡 모자" },
    { id: "bow", label: "리본" }
  ]
};

const DEFAULT_AVATAR = {
  skin: "ivory", hair: "black", outfit: "cream",
  eyes: "sparkle", mouth: "open", accessory: "none",
  blush: true, gender: "boy"
};

function pick(group, id) {
  return CATALOG[group].find(x => x.id === id) || CATALOG[group][0];
}

function AvatarSVG({ avatar, size = 280, className = "" }) {
  const skin = pick("skin", avatar.skin).color;
  const hair = pick("hair", avatar.hair).color;
  const outfit = pick("outfit", avatar.outfit).color;
  const isGirl = avatar.gender === "girl";
  // [누구나 광고 수정] 한 화면에 아바타가 여러 개일 때 SVG 그라데이션 id 가 겹쳐
  // 의상 색이 서로 섞이는 것을 막기 위해, 아바타마다 고유한 id 를 사용합니다.
  const shirtId = "avatarShirt" + useId().replace(/:/g, "");

  return (
    <svg className={className} width={size} height={size} viewBox="0 0 240 280"
      role="img" aria-label="사용자 아바타" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={shirtId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={outfit}/>
          <stop offset="1" stopColor={outfit} stopOpacity=".78"/>
        </linearGradient>
      </defs>
      {/* shadow */}
      <ellipse cx="120" cy="263" rx="66" ry="9" fill="#342C4B" opacity=".10"/>
      {/* legs and shoes */}
      <path d="M91 211 L89 248 Q88 256 101 256 L112 256 L116 216Z" fill="#343443"/>
      <path d="M126 216 L130 256 L144 256 Q153 254 149 246 L145 211Z" fill="#343443"/>
      <path d="M88 247 Q101 244 115 251 L116 261 Q112 267 88 263 Q77 259 88 247Z" fill="#FFF" stroke="#343443" strokeWidth="3"/>
      <path d="M128 251 Q141 244 151 247 Q162 259 149 263 Q132 267 128 261Z" fill="#FFF" stroke="#343443" strokeWidth="3"/>
      {/* body */}
      <path d="M77 137 Q120 119 163 137 L174 213 Q170 229 151 230 L88 230 Q69 227 66 213Z"
        fill={`url(#${shirtId})`} stroke="#393343" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M94 143 L120 164 L146 143" fill="none" stroke="#D8D0C8" strokeWidth="4" strokeLinecap="round"/>
      <path d="M116 165 L120 180 L124 165" fill="none" stroke="#D8D0C8" strokeWidth="3"/>
      <path d="M120 180 L120 212" stroke="#D8D0C8" strokeWidth="2" opacity=".8"/>
      {/* arms */}
      <path d="M75 151 Q59 161 58 190 Q58 201 68 201 Q77 200 79 188 L91 166Z"
        fill={outfit} stroke="#393343" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M164 151 Q180 161 181 190 Q181 201 171 201 Q162 200 160 188 L149 166Z"
        fill={outfit} stroke="#393343" strokeWidth="4" strokeLinejoin="round"/>
      <ellipse cx="67" cy="198" rx="9" ry="11" fill={skin} stroke="#393343" strokeWidth="3"/>
      <ellipse cx="172" cy="198" rx="9" ry="11" fill={skin} stroke="#393343" strokeWidth="3"/>
      {/* neck */}
      <path d="M105 126 L105 148 Q120 161 135 148 L135 126Z" fill={skin}/>
      {/* ears */}
      <ellipse cx="62" cy="96" rx="13" ry="19" fill={skin} stroke="#393343" strokeWidth="3"/>
      <ellipse cx="178" cy="96" rx="13" ry="19" fill={skin} stroke="#393343" strokeWidth="3"/>
      {/* face */}
      <path d="M65 72 Q66 31 120 31 Q174 31 175 75 L169 119 Q162 150 120 153 Q78 150 71 119Z"
        fill={skin} stroke="#393343" strokeWidth="4" strokeLinejoin="round"/>
      {/* face details: nose */}
      <path d="M119 101 Q115 108 120 109" fill="none" stroke="#B97867" strokeWidth="2.5" strokeLinecap="round"/>
      {/* eyes */}
      {avatar.eyes === "happy" ? <>
        <path d="M86 91 Q96 80 106 91" fill="none" stroke="#393343" strokeWidth="5" strokeLinecap="round"/>
        <path d="M135 91 Q145 80 155 91" fill="none" stroke="#393343" strokeWidth="5" strokeLinecap="round"/>
      </> : avatar.eyes === "wink" ? <>
        <ellipse cx="96" cy="91" rx="8" ry="11" fill="#393343"/>
        <path d="M135 92 Q145 82 155 92" fill="none" stroke="#393343" strokeWidth="5" strokeLinecap="round"/>
      </> : <>
        <ellipse cx="96" cy="91" rx={avatar.eyes === "round" ? 10 : 9} ry="12" fill="#393343"/>
        <ellipse cx="145" cy="91" rx={avatar.eyes === "round" ? 10 : 9} ry="12" fill="#393343"/>
        <ellipse cx="93" cy="87" rx="3.5" ry="4.5" fill="#FFF"/>
        <ellipse cx="142" cy="87" rx="3.5" ry="4.5" fill="#FFF"/>
        {avatar.eyes === "sparkle" && <>
          <path d="M103 98 l3 5 5 2 -5 2 -3 5 -2 -5 -5 -2 5 -2Z" fill="#FFF"/>
          <path d="M152 98 l3 5 5 2 -5 2 -3 5 -2 -5 -5 -2 5 -2Z" fill="#FFF"/>
        </>}
      </>}
      {/* blush */}
      {avatar.blush && <>
        <ellipse cx="81" cy="113" rx="12" ry="6" fill="#F18E9C" opacity=".35"/>
        <ellipse cx="159" cy="113" rx="12" ry="6" fill="#F18E9C" opacity=".35"/>
      </>}
      {/* mouth */}
      {avatar.mouth === "smile" && <path d="M108 122 Q120 133 132 122" fill="none" stroke="#9D4F55" strokeWidth="4" strokeLinecap="round"/>}
      {avatar.mouth === "open" && <path d="M108 119 Q120 116 132 119 Q130 138 120 138 Q110 136 108 119Z" fill="#9D4658" stroke="#743D4A" strokeWidth="2"/>}
      {avatar.mouth === "small" && <ellipse cx="120" cy="126" rx="5" ry="4" fill="#9D4F55"/>}
      {avatar.mouth === "cat" && <path d="M108 121 Q114 127 120 121 Q126 127 132 121" fill="none" stroke="#9D4F55" strokeWidth="3.5" strokeLinecap="round"/>}
      {/* hair back and fringe */}
      <path d="M61 91 Q48 42 83 23 Q120 1 157 22 Q193 42 179 96 L166 76 Q150 64 140 52 Q121 70 96 62 Q82 77 68 101Z"
        fill={hair} stroke="#393343" strokeWidth="4" strokeLinejoin="round"/>
      <path d={isGirl
        ? "M65 80 Q66 27 120 24 Q175 25 176 81 Q163 67 155 58 Q145 84 127 77 Q105 69 92 84 Q79 73 65 80Z"
        : "M65 80 Q60 33 104 24 Q144 15 171 47 Q181 61 176 83 Q161 72 150 56 Q135 78 116 66 Q94 56 81 87Z"}
        fill={hair} stroke="#393343" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M78 53 Q91 37 111 39 M132 36 Q151 39 162 54" fill="none" stroke="#FFFFFF" strokeOpacity=".13" strokeWidth="4" strokeLinecap="round"/>
      {/* accessories */}
      {avatar.accessory === "glasses" && <>
        <circle cx="96" cy="94" r="16" fill="none" stroke="#51445A" strokeWidth="3.5"/>
        <circle cx="145" cy="94" r="16" fill="none" stroke="#51445A" strokeWidth="3.5"/>
        <path d="M112 94 L129 94" stroke="#51445A" strokeWidth="3"/>
      </>}
      {avatar.accessory === "crown" && <g transform="translate(90 12)">
        <path d="M0 25 L6 4 L20 17 L31 0 L43 17 L57 4 L63 25Z" fill="#FFC94F" stroke="#8D642C" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M4 26 H59 V33 H4Z" fill="#F6B83E" stroke="#8D642C" strokeWidth="2"/>
      </g>}
      {avatar.accessory === "cap" && <path d="M67 62 Q77 18 126 22 Q160 24 171 58 Q133 45 94 58 Q79 66 67 62Z" fill="#7D75C8" stroke="#393343" strokeWidth="4"/>}
      {avatar.accessory === "bow" && <g fill="#F28DB1" stroke="#393343" strokeWidth="2.5">
        <path d="M155 40 Q133 22 135 43 Q136 60 157 49Z"/>
        <path d="M158 40 Q181 21 181 43 Q180 59 158 49Z"/>
        <circle cx="157" cy="45" r="5" fill="#FFD4E2"/>
      </g>}
    </svg>
  );
}

export default function AvatarMaker({ initialAvatar = {}, onSave = () => {} }) {
  const [avatar, setAvatar] = useState({ ...DEFAULT_AVATAR, ...initialAvatar });
  const [tab, setTab] = useState("face");
  const update = (key, value) => setAvatar(prev => ({ ...prev, [key]: value }));
  const tabs = [
    ["face", "얼굴"], ["hair", "헤어"], ["outfit", "의상"], ["accessory", "액세서리"]
  ];
  const save = () => onSave({ ...avatar, version: 1, renderer: "anyone-ad-svg" });

  return (
    <section className="aa-maker">
      <header className="aa-header">
        <div><span className="aa-kicker">MY CHARACTER</span><h2>나만의 아바타 만들기</h2>
          <p>마음에 드는 스타일을 골라 나를 표현해 보세요.</p></div>
        <span className="aa-sparkle" aria-hidden="true">✦</span>
      </header>
      <div className="aa-layout">
        <div className="aa-preview">
          <div className="aa-preview-stage"><AvatarSVG avatar={avatar} size={270}/></div>
          <div className="aa-preview-caption"><strong>나만의 캐릭터</strong><span>언제든지 자유롭게 변경할 수 있어요</span></div>
          <button className="aa-save" onClick={save}>아바타 저장하기</button>
        </div>
        <div className="aa-editor">
          <nav className="aa-tabs" aria-label="아바타 꾸미기 카테고리">
            {tabs.map(([id, label]) => <button key={id} className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}>{label}</button>)}
          </nav>
          {tab === "face" && <div className="aa-section">
            <h3>캐릭터 타입</h3><div className="aa-options">
              {[["boy","소년"],["girl","소녀"]].map(([id,label]) => <button key={id}
                className={avatar.gender===id?"selected":""} onClick={()=>update("gender",id)}>{label}</button>)}
            </div>
            <h3>피부색</h3><div className="aa-swatches">{CATALOG.skin.map(x=><button key={x.id}
              title={x.label} aria-label={x.label} className={avatar.skin===x.id?"selected":""}
              style={{"--swatch":x.color}} onClick={()=>update("skin",x.id)}/>)}</div>
            <h3>눈 모양</h3><div className="aa-options">{CATALOG.eyes.map(x=><button key={x.id}
              className={avatar.eyes===x.id?"selected":""} onClick={()=>update("eyes",x.id)}>{x.label}</button>)}</div>
            <h3>입 모양</h3><div className="aa-options">{CATALOG.mouth.map(x=><button key={x.id}
              className={avatar.mouth===x.id?"selected":""} onClick={()=>update("mouth",x.id)}>{x.label}</button>)}</div>
            <label className="aa-check"><input type="checkbox" checked={avatar.blush}
              onChange={e=>update("blush",e.target.checked)}/> 볼터치 표시</label>
          </div>}
          {tab === "hair" && <div className="aa-section">
            <h3>머리 색상</h3><div className="aa-swatches">{CATALOG.hair.map(x=><button key={x.id}
              title={x.label} aria-label={x.label} className={avatar.hair===x.id?"selected":""}
              style={{"--swatch":x.color}} onClick={()=>update("hair",x.id)}/>)}</div>
            <p className="aa-hint">기본 헤어 실루엣을 사용합니다. 추가 헤어 디자인은 hair 레이어로 확장할 수 있습니다.</p>
          </div>}
          {tab === "outfit" && <div className="aa-section">
            <h3>상의 스타일과 색상</h3><div className="aa-options aa-tall">{CATALOG.outfit.map(x=><button key={x.id}
              className={avatar.outfit===x.id?"selected":""} onClick={()=>update("outfit",x.id)}>
              <i style={{background:x.color}}/>{x.label}</button>)}</div>
          </div>}
          {tab === "accessory" && <div className="aa-section">
            <h3>포인트 액세서리</h3><div className="aa-options">{CATALOG.accessory.map(x=><button key={x.id}
              className={avatar.accessory===x.id?"selected":""} onClick={()=>update("accessory",x.id)}>{x.label}</button>)}</div>
          </div>}
          <div className="aa-bottom-note">선택 즉시 미리보기에 반영됩니다.</div>
        </div>
      </div>
    </section>
  );
}

export { AvatarSVG, CATALOG, DEFAULT_AVATAR };
