import React, { useId, useMemo, useState } from 'react';
import '../avatar/avatar.css';
import {
  DEFAULT_AVATAR,
  encodeAvatarCode,
  getAvatarPayloadStats,
  normalizeAvatarConfig,
} from '../avatar/codec';
import { downloadAvatarImage } from '../avatar/exporter';
import {
  BG_THEMES,
  BOTTOM_OPTIONS,
  CLOTHING_PALETTE,
  EYEBROW_OPTIONS,
  EYE_COLOR_PALETTE,
  EYE_OPTIONS,
  FACE_ACC_OPTIONS,
  HAIR_OPTIONS,
  HAIR_PALETTE,
  HAND_PROP_OPTIONS,
  HEAD_ACC_OPTIONS,
  MOUTH_OPTIONS,
  NOSE_OPTIONS,
  SKIN_PALETTE,
  TOP_BADGE_OPTIONS,
  TOP_OPTIONS,
} from '../avatar/palettes';
import { AVATAR_PRESETS, randomizeAvatar } from '../avatar/randomizer';
import { renderAvatarSvg } from '../avatar/renderer';
import type { AvatarConfig, AvatarViewMode } from '../avatar/types';

export interface AvatarBuilderProps {
  initialConfig?: Partial<AvatarConfig>;
  onChange?: (config: AvatarConfig, code: string) => void;
  /** false 를 돌려주면 저장 실패로 보고 "저장되었습니다" 문구를 띄우지 않습니다. */
  onSave?: (config: AvatarConfig, code: string) => void | boolean | Promise<void | boolean>;
  saving?: boolean;
}

type TabKey = 'face' | 'expression' | 'outfit' | 'props';

export const AvatarBuilder: React.FC<AvatarBuilderProps> = ({
  initialConfig,
  onChange,
  onSave,
  saving = false,
}) => {
  const [config, setConfig] = useState<AvatarConfig>(() =>
    normalizeAvatarConfig(initialConfig ?? DEFAULT_AVATAR)
  );
  const [viewMode, setViewMode] = useState<AvatarViewMode>('full');
  const [activeTab, setActiveTab] = useState<TabKey>('face');
  const [statusMsg, setStatusMsg] = useState<string>('');

  const reactId = useId();
  const uid = useMemo(() => `b${reactId.replace(/[^a-zA-Z0-9]/g, '')}`, [reactId]);

  const updateConfig = (next: AvatarConfig) => {
    setConfig(next);
    onChange?.(next, encodeAvatarCode(next));
  };

  const patch = <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) => {
    updateConfig({ ...config, [key]: value });
  };

  const handleRandom = (keepIdentity = false) => {
    updateConfig(randomizeAvatar({ mode: 'balanced', keepIdentity, base: config }));
    setStatusMsg(keepIdentity ? '코디와 표정만 랜덤 변경!' : '새로운 아바타가 생성됐어요!');
  };

  const handleDownload = async () => {
    try {
      const bytes = await downloadAvatarImage(config, 'sosang-avatar.webp', viewMode);
      setStatusMsg(`WebP 저장 완료 (${(bytes / 1024).toFixed(1)} KB)`);
    } catch {
      setStatusMsg('이미지 저장 중 오류가 발생했습니다.');
    }
  };

  const handleSaveClick = async () => {
    if (!onSave) return;
    const result = await onSave(config, encodeAvatarCode(config));
    if (result !== false) setStatusMsg('프로필 아바타가 저장되었습니다!');
  };

  const svgMarkup = useMemo(
    () => renderAvatarSvg(config, { mode: viewMode, uid, includeBackground: true }),
    [config, viewMode, uid]
  );

  const stats = useMemo(() => getAvatarPayloadStats(config), [config]);

  return (
    <div className="sosang-av-root">
      <div className="sosang-av-layout">
        {/* Left: Live Preview & Actions */}
        <div className="sosang-av-preview-card">
          <div className="sosang-av-mode-row">
            <button
              type="button"
              className={`sosang-av-mode-btn ${viewMode === 'full' ? 'active' : ''}`}
              onClick={() => setViewMode('full')}
            >
              전신 (상의+하의)
            </button>
            <button
              type="button"
              className={`sosang-av-mode-btn ${viewMode === 'bust' ? 'active' : ''}`}
              onClick={() => setViewMode('bust')}
            >
              프로필 확대
            </button>
          </div>

          <div
            className={`sosang-av-stage ${viewMode === 'bust' ? 'is-bust' : ''}`}
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />

          <div className="sosang-av-action-row">
            <button
              type="button"
              className="sosang-av-btn accent flex-1"
              onClick={() => handleRandom(false)}
            >
              🎲 전체 랜덤
            </button>
            <button
              type="button"
              className="sosang-av-btn"
              onClick={() => handleRandom(true)}
              title="피부/머리는 유지하고 옷과 표정만 변경"
            >
              👕 코디만 랜덤
            </button>
          </div>

          <div className="sosang-av-action-row">
            <button type="button" className="sosang-av-btn flex-1" onClick={handleDownload}>
              📥 WebP 다운
            </button>
            {onSave && (
              <button
                type="button"
                className="sosang-av-btn primary flex-1"
                disabled={saving}
                onClick={handleSaveClick}
              >
                {saving ? '저장 중...' : '✅ 아바타 적용'}
              </button>
            )}
          </div>

          <div className="sosang-av-cost-pill">
            초경량 저장: {stats.codeBytes} Bytes (JSON {stats.jsonBytes}B) · 서버 비용 0원
          </div>
          {statusMsg && (
            <div style={{ fontSize: 12, color: '#2563eb', fontWeight: 600 }}>{statusMsg}</div>
          )}
        </div>

        {/* Right: Controls */}
        <div className="sosang-av-editor">
          {/* Quick Presets */}
          <div className="sosang-av-section">
            <div className="sosang-av-section-title">소상공인 추천 캐릭터 프리셋</div>
            <div className="sosang-av-presets">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="sosang-av-preset-chip"
                  onClick={() => {
                    updateConfig({ ...preset.config });
                    setStatusMsg(`${preset.emoji} ${preset.label} 프리셋 적용!`);
                  }}
                >
                  {preset.emoji} {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Tabs */}
          <div className="sosang-av-tabs">
            <button
              type="button"
              className={`sosang-av-tab ${activeTab === 'face' ? 'active' : ''}`}
              onClick={() => setActiveTab('face')}
            >
              피부·헤어
            </button>
            <button
              type="button"
              className={`sosang-av-tab ${activeTab === 'expression' ? 'active' : ''}`}
              onClick={() => setActiveTab('expression')}
            >
              눈·코·입
            </button>
            <button
              type="button"
              className={`sosang-av-tab ${activeTab === 'outfit' ? 'active' : ''}`}
              onClick={() => setActiveTab('outfit')}
            >
              상의·하의
            </button>
            <button
              type="button"
              className={`sosang-av-tab ${activeTab === 'props' ? 'active' : ''}`}
              onClick={() => setActiveTab('props')}
            >
              소품·배경
            </button>
          </div>

          {activeTab === 'face' && (
            <>
              <div className="sosang-av-section">
                <div className="sosang-av-section-title">피부색</div>
                <div className="sosang-av-swatches">
                  {SKIN_PALETTE.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      title={s.label}
                      className={`sosang-av-swatch ${config.skinColor === s.id ? 'active' : ''}`}
                      style={{ background: s.base }}
                      onClick={() => patch('skinColor', s.id)}
                    />
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">헤어스타일</div>
                <div className="sosang-av-options-grid">
                  {HAIR_OPTIONS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.hairStyle === h.id ? 'active' : ''}`}
                      onClick={() => patch('hairStyle', h.id)}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">머리색</div>
                <div className="sosang-av-swatches">
                  {HAIR_PALETTE.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      title={h.label}
                      className={`sosang-av-swatch ${config.hairColor === h.id ? 'active' : ''}`}
                      style={{ background: `linear-gradient(135deg, ${h.shine}, ${h.base})` }}
                      onClick={() => patch('hairColor', h.id)}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'expression' && (
            <>
              <div className="sosang-av-section">
                <div className="sosang-av-section-title">눈 모양</div>
                <div className="sosang-av-options-grid">
                  {EYE_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.eyeStyle === o.id ? 'active' : ''}`}
                      onClick={() => patch('eyeStyle', o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">눈동자 색</div>
                <div className="sosang-av-swatches">
                  {EYE_COLOR_PALETTE.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      className={`sosang-av-swatch ${config.eyeColor === c.id ? 'active' : ''}`}
                      style={{ background: c.value }}
                      onClick={() => patch('eyeColor', c.id)}
                    />
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">눈썹</div>
                <div className="sosang-av-options-grid">
                  {EYEBROW_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.eyebrowStyle === o.id ? 'active' : ''}`}
                      onClick={() => patch('eyebrowStyle', o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">코</div>
                <div className="sosang-av-options-grid">
                  {NOSE_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.noseStyle === o.id ? 'active' : ''}`}
                      onClick={() => patch('noseStyle', o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">입</div>
                <div className="sosang-av-options-grid">
                  {MOUTH_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.mouthStyle === o.id ? 'active' : ''}`}
                      onClick={() => patch('mouthStyle', o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">볼터치</div>
                <div className="sosang-av-options-grid">
                  {([
                    { id: 0, label: '없음' },
                    { id: 1, label: '은은하게' },
                    { id: 2, label: '생기 발랄' },
                  ] as const).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.blushLevel === b.id ? 'active' : ''}`}
                      onClick={() => patch('blushLevel', b.id)}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'outfit' && (
            <>
              <div className="sosang-av-section">
                <div className="sosang-av-section-title">상의 스타일</div>
                <div className="sosang-av-options-grid">
                  {TOP_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.topStyle === o.id ? 'active' : ''}`}
                      onClick={() => patch('topStyle', o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">상의 색깔</div>
                <div className="sosang-av-swatches">
                  {CLOTHING_PALETTE.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      className={`sosang-av-swatch ${config.topColor === c.id ? 'active' : ''}`}
                      style={{ background: c.value }}
                      onClick={() => patch('topColor', c.id)}
                    />
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">상의 가슴 배지</div>
                <div className="sosang-av-options-grid">
                  {TOP_BADGE_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.topBadge === o.id ? 'active' : ''}`}
                      onClick={() => patch('topBadge', o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">하의 스타일 (전신 보기에서 확인)</div>
                <div className="sosang-av-options-grid">
                  {BOTTOM_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.bottomStyle === o.id ? 'active' : ''}`}
                      onClick={() => {
                        setViewMode('full');
                        patch('bottomStyle', o.id);
                      }}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">하의 색깔</div>
                <div className="sosang-av-swatches">
                  {CLOTHING_PALETTE.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      className={`sosang-av-swatch ${config.bottomColor === c.id ? 'active' : ''}`}
                      style={{ background: c.value }}
                      onClick={() => {
                        setViewMode('full');
                        patch('bottomColor', c.id);
                      }}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'props' && (
            <>
              <div className="sosang-av-section">
                <div className="sosang-av-section-title">안경 · 얼굴 액세서리</div>
                <div className="sosang-av-options-grid">
                  {FACE_ACC_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.faceAccessory === o.id ? 'active' : ''}`}
                      onClick={() => patch('faceAccessory', o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">모자 · 머리 액세서리</div>
                <div className="sosang-av-options-grid">
                  {HEAD_ACC_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.headAccessory === o.id ? 'active' : ''}`}
                      onClick={() => patch('headAccessory', o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">손 소품 (홍보 아이템)</div>
                <div className="sosang-av-options-grid">
                  {HAND_PROP_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={`sosang-av-option-btn ${config.handProp === o.id ? 'active' : ''}`}
                      onClick={() => patch('handProp', o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sosang-av-section">
                <div className="sosang-av-section-title">배경 테마</div>
                <div className="sosang-av-swatches">
                  {BG_THEMES.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      title={b.label}
                      className={`sosang-av-swatch ${config.bgColor === b.id ? 'active' : ''}`}
                      style={{ background: `linear-gradient(180deg, ${b.top}, ${b.bottom})` }}
                      onClick={() => patch('bgColor', b.id)}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
