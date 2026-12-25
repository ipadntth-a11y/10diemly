import { Check, Dice5, Loader2, Lock, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import { getNameFrameMeta, SPECIAL_NAME_FRAMES } from '../utils/mysteryRewards';
import {
  AVATAR_ACCESSORY_OPTIONS,
  AVATAR_EYE_OPTIONS,
  AVATAR_HAIR_OPTIONS,
  AVATAR_OUTFIT_OPTIONS,
  AVATAR_SKIN_OPTIONS,
  DEFAULT_STUDENT_AVATAR_CONFIG,
  randomizeAvatarConfig,
  sanitizeAvatarConfig,
  type StudentAvatarConfig,
} from '../utils/studentAvatar';
import {
  ChristmasCardSnowCap,
  ChristmasPineGarlandCorner,
} from './Christmas3DIcons';
import { ChristmasBadgeArtwork } from './ChristmasBadgeArtwork';
import {
  AvatarAccessoryPreviewSvg,
  AvatarEyePreviewSvg,
  AvatarHairPreviewSvg,
  AvatarOutfitPreviewSvg,
  StudentAvatarSvg,
} from './StudentAvatarSvg';

export type AvatarConfig = StudentAvatarConfig;

type AvatarTabId = 'hair' | 'outfit' | 'skin' | 'eyes' | 'accessory' | 'frame';
type CollectionFilter = 'all' | 'tet' | 'classic';
type HairGenderFilter = 'all' | 'female' | 'male';

interface StudentAvatarBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName: string;
  level: number;
  rankTitle: string;
  initialConfig?: StudentAvatarConfig | null;
  equippedFrameId?: string | null;
  unlockedFrameIds?: string[];
  onSave: (config: StudentAvatarConfig) => Promise<void> | void;
}

const TABS: Array<{ id: AvatarTabId; label: string; badgeIcon: string }> = [
  { id: 'hair', label: 'Tóc', badgeIcon: '💇' },
  { id: 'outfit', label: 'Áo', badgeIcon: '👕' },
  { id: 'skin', label: 'Da', badgeIcon: '🎨' },
  { id: 'eyes', label: 'Mắt', badgeIcon: '👀' },
  { id: 'accessory', label: 'Phụ kiện', badgeIcon: '🎒' },
  { id: 'frame', label: 'Khung', badgeIcon: '🖼️' },
];

export function StudentAvatarBuilderModal({
  isOpen,
  onClose,
  studentName,
  level,
  rankTitle,
  initialConfig,
  equippedFrameId = null,
  unlockedFrameIds = [],
  onSave,
}: StudentAvatarBuilderModalProps) {
  const { effectiveTheme } = useAppTheme();
  const isTet = effectiveTheme === 'tet';
  const isChristmas = effectiveTheme === 'christmas';

  const [activeTab, setActiveTab] = useState<AvatarTabId>('hair');
  const [collectionFilter, setCollectionFilter] = useState<CollectionFilter>(
    isTet ? 'tet' : 'all'
  );
  const [hairGenderFilter, setHairGenderFilter] = useState<HairGenderFilter>('all');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [config, setConfig] = useState<StudentAvatarConfig>(() => ({
    ...(sanitizeAvatarConfig(initialConfig) || DEFAULT_STUDENT_AVATAR_CONFIG),
    frameId:
      sanitizeAvatarConfig(initialConfig)?.frameId ?? equippedFrameId ?? null,
  }));

  useEffect(() => {
    if (!isOpen) return;
    const base = sanitizeAvatarConfig(initialConfig) || DEFAULT_STUDENT_AVATAR_CONFIG;
    setConfig({
      ...base,
      frameId: base.frameId ?? equippedFrameId ?? null,
    });
    setCollectionFilter(isTet ? 'tet' : 'all');
    setHairGenderFilter('all');
    setSaveError(null);
    setSaving(false);
  }, [isOpen, initialConfig, equippedFrameId, isTet]);

  if (!isOpen) return null;

  const unlockedSet = new Set(unlockedFrameIds);
  const equippedFrameMeta = getNameFrameMeta(
    config.frameId && unlockedSet.has(config.frameId) ? config.frameId : null
  );

  const handleRandomize = () => {
    setConfig(
      randomizeAvatarConfig(
        Array.from(unlockedSet),
        collectionFilter === 'tet' || (collectionFilter === 'all' && isTet)
      )
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await onSave(config);
      onClose();
    } catch {
      setSaveError('Không thể lưu Avatar lúc này. Em vui lòng thử lại sau ít giây.');
    } finally {
      setSaving(false);
    }
  };

  const filteredHairs = AVATAR_HAIR_OPTIONS.filter((item) => {
    if (collectionFilter !== 'all' && item.collection !== collectionFilter) return false;
    if (hairGenderFilter !== 'all' && item.genderHint && item.genderHint !== hairGenderFilter) {
      return false;
    }
    if (hairGenderFilter !== 'all' && !item.genderHint) return false;
    return true;
  });

  const filteredOutfits = AVATAR_OUTFIT_OPTIONS.filter(
    (item) => collectionFilter === 'all' || item.collection === collectionFilter
  );

  const filteredEyes = AVATAR_EYE_OPTIONS.filter(
    (item) => collectionFilter === 'all' || item.collection === collectionFilter
  );

  const filteredAccessories = AVATAR_ACCESSORY_OPTIONS.filter(
    (item) =>
      collectionFilter === 'all' ||
      item.id === 'acc_none' ||
      item.collection === collectionFilter
  );

  const showCollectionFilter =
    activeTab === 'hair' ||
    activeTab === 'outfit' ||
    activeTab === 'eyes' ||
    activeTab === 'accessory';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#1E1B4B]/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tự tạo Avatar Học sinh"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[680px] max-h-[92vh] flex flex-col rounded-[28px] overflow-hidden shadow-[0_24px_60px_-18px_rgba(120,53,15,0.45)] ${
          isTet
            ? 'border-[3px] border-[#D9A742] bg-[#FFFDF6]'
            : 'border-[3px] border-[#D9822B]/85 bg-gradient-to-b from-[#FFFDF8] via-[#FFF9EE] to-[#FDF2DF]'
        }`}
      >
        {/* Christmas decorations strictly gated under Christmas theme */}
        {isChristmas && (
          <>
            <ChristmasCardSnowCap className="absolute -top-1 left-2 w-28 sm:w-36 h-6 z-20" />
            <ChristmasCardSnowCap className="absolute -top-1 right-2 w-28 sm:w-36 h-6 z-20 -scale-x-100" />
            <ChristmasPineGarlandCorner
              side="left"
              className="absolute top-0 left-0 w-24 sm:w-28 h-16 opacity-95 z-10"
            />
            <ChristmasPineGarlandCorner
              side="right"
              className="absolute top-0 right-0 w-24 sm:w-28 h-16 opacity-95 z-10"
            />
          </>
        )}

        {/* Close Button */}
        {!isTet && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-white/90 hover:bg-amber-50 border border-amber-300/80 text-amber-900 flex items-center justify-center shadow-sm cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1">
          {isTet ? (
            /* Tết Avatar Studio Stage using user's provided frame artwork */
            <div className="relative w-full aspect-[1896/860] min-h-[220px] overflow-hidden border-b border-[#E5C57B] bg-[#FFF8E3]">
              <img
                src="/assets/aistudio/avatar_tet/studio_header_bg.jpg"
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover select-none pointer-events-none"
              />

              {/* Real clickable close button overlaid directly on the frame's gold X medallion */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                title="Đóng"
                className="absolute top-[5%] right-[2.2%] z-30 w-9 h-9 sm:w-11 sm:h-11 rounded-full cursor-pointer hover:bg-amber-500/15 transition-colors flex items-center justify-center"
              >
                <span className="sr-only">Đóng</span>
              </button>

              {/* Title floating lightly above the golden ring */}
              <div className="absolute top-[5%] left-1/2 -translate-x-1/2 z-10 text-center pointer-events-none w-[72%]">
                <h2 className="text-sm sm:text-lg font-black text-[#7C1D16] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)] truncate">
                  Tự tạo Avatar Tết Đinh Mùi
                </h2>
              </div>

              {/* Live Avatar inside the golden circular medallion (overflow-hidden only on inner circle mask) */}
              <div
                className="absolute z-10 rounded-full flex items-center justify-center"
                style={{
                  left: '50%',
                  top: '50%',
                  width: '21.8%',
                  aspectRatio: '1 / 1',
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <div
                  className="relative w-full h-full rounded-full overflow-hidden shadow-inner"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 35%, #FFFBEB 0%, #FDE68A 65%, #F59E0B 100%)',
                  }}
                >
                  <StudentAvatarSvg config={config} className="w-full h-full" />
                </div>
              </div>

              {/* Student name & rank rendered inside the cream ribbon banner at outer z-7 layer */}
              <div
                className="absolute z-[7] left-1/2 -translate-x-1/2 flex flex-col items-center justify-center text-center px-3 pointer-events-none"
                style={{ bottom: '8.5%', width: '36%', height: '14%' }}
              >
                <div className="text-[11px] sm:text-[14px] font-black text-[#6D2315] leading-tight truncate w-full">
                  {studentName}
                </div>
                <div className="text-[9px] sm:text-[11px] font-bold text-[#9C5C14] leading-tight truncate w-full">
                  Cấp {level} · {rankTitle}
                </div>
              </div>
            </div>
          ) : (
            /* Standard / Christmas Preview Stage (overflow-visible so golden ring & ribbon are never clipped) */
            <div className="relative px-4 pt-6 pb-5 bg-gradient-to-b from-[#FFFDF7] via-[#F9EED4] to-[#F3DEA9]/75 border-b border-amber-200/90 text-center overflow-visible">
              <div
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                  background:
                    'radial-gradient(circle at 50% 56%, rgba(254,240,138,0.85) 0%, rgba(253,230,138,0.28) 42%, transparent 72%)',
                }}
              />

              <div className="relative z-10 space-y-1 mb-3">
                <h2 className="text-lg sm:text-[22px] font-black text-[#4B2C0A] flex items-center justify-center gap-1.5 leading-tight">
                  <Sparkles className="w-5 h-5 text-[#D97706] shrink-0" />
                  <span>Tự tạo Avatar Học sinh của em</span>
                </h2>
                <p className="text-xs sm:text-[13px] font-medium text-[#7C5B32]">
                  Tùy chỉnh kiểu tóc, trang phục, màu da, mắt, phụ kiện &amp; bộ đồ Tết mới
                </p>
              </div>

              <div className="relative z-10 flex flex-col items-center pt-1">
                <div className="relative flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-amber-400/90 absolute -left-8 top-4 animate-pulse pointer-events-none" />
                  <Sparkles className="w-4 h-4 text-yellow-500/90 absolute -right-7 top-2 animate-pulse pointer-events-none" />
                  <Sparkles className="w-4 h-4 text-amber-300 absolute -right-9 bottom-8 pointer-events-none" />

                  <div
                    className={`relative z-[7] w-[132px] h-[132px] sm:w-[144px] sm:h-[144px] rounded-full p-[6px] shadow-[0_12px_28px_-8px_rgba(180,83,9,0.45)] transition-all overflow-visible ${
                      equippedFrameMeta
                        ? equippedFrameMeta.avatarRingClass
                        : 'ring-[3px] ring-amber-400/90'
                    }`}
                    style={{
                      background: equippedFrameMeta
                        ? `linear-gradient(135deg, #FEF08A 0%, ${equippedFrameMeta.accentHex} 50%, #FDE68A 100%)`
                        : 'linear-gradient(135deg, #FEF3C7 0%, #D99B26 48%, #FEF08A 100%)',
                    }}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden border-2 border-white/80 bg-gradient-to-b from-[#0E5238] via-[#1B6C49] to-[#0B3B28] relative shadow-inner">
                      <StudentAvatarSvg
                        config={config}
                        className="w-full h-full"
                        backdrop={
                          <div
                            className="w-full h-full opacity-50"
                            style={{
                              background:
                                'radial-gradient(circle at 22% 24%, #FEF08A 0%, transparent 16%), radial-gradient(circle at 78% 28%, #FEF08A 0%, transparent 14%), radial-gradient(circle at 82% 72%, #FDE047 0%, transparent 18%), radial-gradient(circle at 20% 76%, #FDE047 0%, transparent 14%)',
                            }}
                          />
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="relative z-[7] -mt-4 flex flex-col items-center w-[240px] sm:w-[270px]">
                  <div className="w-[152px] sm:w-[172px] h-4 rounded-[50%] bg-gradient-to-r from-[#C88B20] via-[#FFF6B8] to-[#C88B20] border border-[#B7791F]/60 shadow-inner" />
                  <div className="w-[196px] sm:w-[222px] h-5 -mt-2 rounded-[50%] bg-gradient-to-r from-[#B87B16] via-[#FFE88B] to-[#B87B16] border border-[#92400E]/40 shadow-[0_6px_14px_-4px_rgba(180,83,9,0.5)]" />
                  <div className="w-[224px] sm:w-[254px] h-5 -mt-2.5 rounded-[50%] bg-gradient-to-r from-[#9E6610] via-[#F9D45C] to-[#9E6610] shadow-[0_10px_18px_-8px_rgba(120,53,15,0.55)]" />

                  <div className="-mt-7 relative z-[7] px-4 py-1.5 rounded-xl bg-gradient-to-b from-[#FFFDF8] to-[#FAF0D7] border-2 border-[#E0A948] shadow-[0_6px_16px_-6px_rgba(146,64,14,0.38)] min-w-[164px] max-w-[238px]">
                    <div className="text-[13px] sm:text-sm font-black text-[#4B2C0A] truncate">
                      {studentName}
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-bold text-[#9A5B13] truncate">
                      Cấp {level} · {rankTitle}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Controls Panel */}
          <div className="p-4 sm:p-5 space-y-3.5 bg-[#FFFBF2]">
            {/* 6 Compact Category Tabs */}
            <div
              className="grid grid-cols-3 sm:grid-cols-6 gap-1.5"
              role="tablist"
              aria-label="Danh mục tùy chỉnh Avatar"
            >
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center justify-center gap-1 px-2 py-2 rounded-full border text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? isTet
                          ? 'bg-gradient-to-b from-[#DC2F1F] to-[#A91610] border-[#E5B856] text-[#FFFDF5] shadow-sm'
                          : 'bg-gradient-to-b from-[#FEF6E0] to-[#F7E1AC] border-[#D49A37] text-[#5B3507] shadow-[0_3px_10px_-3px_rgba(180,83,9,0.4)]'
                        : 'bg-[#FBF7EE] border-[#E5D7BF] text-[#6B5A45] hover:bg-white hover:border-[#D4B886]'
                    }`}
                  >
                    <span className="text-[13px] leading-none">{tab.badgeIcon}</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Collection Filter & Gender Sub-filter */}
            {showCollectionFilter && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4EAD5] border border-[#E6D5B4] text-[11px] font-bold">
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'tet', label: '🧧 Bộ Tết' },
                      { id: 'classic', label: 'Cơ bản' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setCollectionFilter(f.id);
                        if (f.id === 'classic') setHairGenderFilter('all');
                      }}
                      className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        collectionFilter === f.id
                          ? 'bg-white text-[#7C1D16] shadow-2xs'
                          : 'text-[#6B5439] hover:text-[#4B2C0A]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {activeTab === 'hair' && collectionFilter !== 'classic' && (
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4EAD5] border border-[#E6D5B4] text-[11px] font-bold">
                    {(
                      [
                        { id: 'all', label: 'Cả nam & nữ' },
                        { id: 'female', label: 'Nữ' },
                        { id: 'male', label: 'Nam' },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setHairGenderFilter(g.id)}
                        className={`px-2 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          hairGenderFilter === g.id
                            ? 'bg-white text-[#4B2C0A] shadow-2xs'
                            : 'text-[#6B5439] hover:text-[#4B2C0A]'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Option Selection Area */}
            <div className="rounded-2xl border border-[#EADBC2] bg-[#FFFDF8] p-3.5 sm:p-4 max-h-[268px] overflow-y-auto min-h-[156px]">
              {activeTab === 'hair' && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {filteredHairs.map((item) => {
                    const selected = config.hair === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, hair: item.id }))}
                        className={`flex flex-col items-center justify-center gap-1 p-2 rounded-2xl border-2 transition-all cursor-pointer ${
                          selected
                            ? 'bg-gradient-to-b from-[#FFFDF4] to-[#FBEBC2] border-[#C98E2A] shadow-sm'
                            : 'bg-white border-[#ECE0CB] hover:border-[#D8BF92] hover:bg-[#FFFBF2]'
                        }`}
                      >
                        <AvatarHairPreviewSvg hair={item.id} />
                        <span className="text-[10.5px] font-bold text-[#4B361F] text-center leading-tight line-clamp-2">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'outfit' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {filteredOutfits.map((item) => {
                    const selected = config.outfit === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, outfit: item.id }))}
                        className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          selected
                            ? 'bg-gradient-to-b from-[#FFFDF4] to-[#FBEBC2] border-[#C98E2A] shadow-sm'
                            : 'bg-white border-[#ECE0CB] hover:border-[#D8BF92] hover:bg-[#FFFBF2]'
                        }`}
                      >
                        <AvatarOutfitPreviewSvg outfit={item.id} />
                        <span className="text-[10.5px] font-bold text-[#4B361F] text-center leading-tight line-clamp-2">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'skin' && (
                <div className="flex flex-col items-center justify-center py-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-5">
                    {AVATAR_SKIN_OPTIONS.map((item) => {
                      const selected =
                        config.skin.toUpperCase() === item.color.toUpperCase();
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, skin: item.color }))}
                          className="flex flex-col items-center gap-1.5 cursor-pointer group"
                        >
                          <div
                            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 transition-transform ${
                              selected
                                ? 'border-[#C98E2A] scale-110 ring-4 ring-[#F5C563]/45 shadow-md'
                                : 'border-[#D9C5A3] group-hover:scale-105'
                            }`}
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-[11px] font-bold text-[#6B5439]">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'eyes' && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {filteredEyes.map((item) => {
                    const selected = config.eyes === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, eyes: item.id }))}
                        className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          selected
                            ? 'bg-gradient-to-b from-[#FFFDF4] to-[#FBEBC2] border-[#C98E2A] shadow-sm'
                            : 'bg-white border-[#ECE0CB] hover:border-[#D8BF92] hover:bg-[#FFFBF2]'
                        }`}
                      >
                        <AvatarEyePreviewSvg eyes={item.id} />
                        <span className="text-[10.5px] font-bold text-[#4B361F] text-center leading-tight">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'accessory' && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {filteredAccessories.map((item) => {
                    const selected = config.accessory === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, accessory: item.id }))}
                        className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          selected
                            ? 'bg-gradient-to-b from-[#FFFDF4] to-[#FBEBC2] border-[#C98E2A] shadow-sm'
                            : 'bg-white border-[#ECE0CB] hover:border-[#D8BF92] hover:bg-[#FFFBF2]'
                        }`}
                      >
                        <AvatarAccessoryPreviewSvg accessory={item.id} />
                        <span className="text-[10.5px] font-bold text-[#4B361F] text-center leading-tight">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'frame' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, frameId: null }))}
                    className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                      !config.frameId
                        ? 'bg-gradient-to-b from-[#FFFDF4] to-[#FBEBC2] border-[#C98E2A] shadow-sm'
                        : 'bg-white border-[#ECE0CB] hover:border-[#D8BF92]'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FDE68A] to-[#D97706] p-0.5 ring-2 ring-amber-400/70">
                      <img
                        src="/assets/aistudio/frames/profile_avatar_frame.png"
                        alt=""
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="text-[11px] font-extrabold text-[#4B361F] leading-tight">
                      Khung Vòng Nguyệt Quế
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      Mặc định
                    </span>
                  </button>

                  {SPECIAL_NAME_FRAMES.map((frame) => {
                    const unlocked = unlockedSet.has(frame.id);
                    const selected = unlocked && config.frameId === frame.id;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => setConfig((prev) => ({ ...prev, frameId: frame.id }))}
                        className={`relative flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border-2 text-center transition-all ${
                          selected
                            ? 'bg-gradient-to-b from-[#FFFDF4] to-[#FBEBC2] border-[#C98E2A] shadow-sm cursor-pointer'
                            : unlocked
                              ? 'bg-white border-[#ECE0CB] hover:border-[#D8BF92] cursor-pointer'
                              : 'bg-[#F6F1E7] border-[#E5DCCB] opacity-70 cursor-not-allowed'
                        }`}
                      >
                        <div className="relative">
                          {isTet ? (
                            <div className="w-24 h-10 flex items-center justify-center">
                              <img
                                src={frame.tetBannerUrl}
                                alt={frame.name}
                                className={`w-full h-full object-contain ${!unlocked ? 'grayscale opacity-75' : ''}`}
                              />
                            </div>
                          ) : (
                            <ChristmasBadgeArtwork
                              artworkId={frame.artworkId}
                              alt={frame.name}
                              rounded="xl"
                              locked={!unlocked}
                              className="w-11 h-11"
                            />
                          )}
                          {!unlocked && (
                            <span className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full bg-slate-700 text-white flex items-center justify-center border border-white">
                              <Lock className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-extrabold text-[#4B361F] leading-tight">
                          {frame.name}
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            unlocked ? 'text-emerald-700' : 'text-[#8C7A63]'
                          }`}
                        >
                          {unlocked ? 'Đã mở khóa' : 'Mở qua Hộp quà'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {saveError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 text-center">
                {saveError}
              </div>
            )}

            {/* Action Footer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={handleRandomize}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-white to-[#F7F1E4] border border-[#D8C5A5] text-sm font-extrabold text-[#4B361F] hover:bg-[#FEF8EC] cursor-pointer shadow-xs disabled:opacity-60"
              >
                <Dice5 className="w-4 h-4 text-[#B45309]" />
                <span>Ngẫu nhiên</span>
              </button>

              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving}
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold text-white hover:brightness-105 cursor-pointer disabled:opacity-65 ${
                  isTet
                    ? 'bg-gradient-to-r from-[#DC2F1F] via-[#B91C1C] to-[#991B1B] border border-[#E5B856] shadow-[0_8px_18px_-8px_rgba(140,18,12,0.75)]'
                    : 'bg-gradient-to-r from-[#2D7A4D] via-[#4C9A59] to-[#2B6E46] border border-[#1E5634] shadow-[0_8px_18px_-8px_rgba(30,86,52,0.75)]'
                }`}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>{saving ? 'Đang lưu...' : 'Lưu & Cập nhật Avatar ✨'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
