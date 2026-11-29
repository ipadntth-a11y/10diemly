import {
  Box,
  CheckCircle2,
  Compass,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Wind,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export type VirtualHtmlSimId =
  | 'virtual_sim_flux_3d'
  | 'virtual_sim_magnetic_field'
  | 'virtual_sim_gas_kinetics';

export interface VirtualHtmlSimItem {
  id: VirtualHtmlSimId;
  shortTitle: string;
  title: string;
  tag: string;
  formula: string;
  description: string;
  src: string;
  badgeColor: string;
}

export const VIRTUAL_HTML_SIMS: VirtualHtmlSimItem[] = [
  {
    id: 'virtual_sim_flux_3d',
    shortTitle: 'Mô phỏng 3D · Từ thông (Φ)',
    title: 'Mô Phỏng 3D: Từ Thông Qua Vòng Dây Kín',
    tag: 'Cảm ứng điện từ · 3D Three.js',
    formula: 'Φ = N · B · S · cos(α)',
    description:
      'Xoay góc nhìn 3D, điều chỉnh số vòng dây N, cảm ứng từ B, diện tích S, góc α hoặc bật tự quay để quan sát biến thiên từ thông và chiều dòng điện cảm ứng.',
    src: '/assets/aistudio/M__PH_NG_T__TH_NG_f5060952.html',
    badgeColor: 'text-sky-700 bg-sky-50 border-sky-200',
  },
  {
    id: 'virtual_sim_magnetic_field',
    shortTitle: 'PTN Ảo · Từ phổ & Đường sức từ',
    title: 'Phòng Thí Nghiệm Ảo: Từ Phổ & Đường Sức Từ (Bài 14)',
    tag: 'Vật lí 12 · Bài 14 · Biot–Savart',
    formula: 'Nam châm · Ống dây · Kim thử · HĐ11',
    description:
      'Rắc mạt sắt, gõ nhẹ để hiện rõ từ phổ của 6 nguồn từ khác nhau; đặt kim nam châm thử, vẽ đường sức từ, đo góc lệch kim (HĐ11) và giải thử thách Thám tử đường sức.',
    src: '/assets/aistudio/PhongThiNghiemAo_TuTruong_324faecf.html',
    badgeColor: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  },
  {
    id: 'virtual_sim_gas_kinetics',
    shortTitle: 'PTN Ảo · Chất khí & Brown (Bài 8)',
    title: 'Phòng Thí Nghiệm Ảo: Chất Khí & Chuyển Động Brown (Bài 8)',
    tag: 'Vật lí 12 · Bài 8 · Thuyết động học phân tử',
    formula: 'Va chạm đàn hồi · p, V, T · Hạt khói Brown',
    description:
      'Quan sát mô phỏng va chạm đàn hồi của các phân tử khí trong xi-lanh pít-tông, chuyển động hỗn loạn Brown, áp kế tức thời và biểu đồ phân bố tốc độ.',
    src: '/assets/aistudio/PhongThiNghiemAo._B_i_8_VLI12_5f1afe82.html',
    badgeColor: 'text-teal-700 bg-teal-50 border-teal-200',
  },
];

interface VirtualHtmlLabSectionProps {
  roleLabel: 'teacher' | 'student';
  solvedLabIds: Set<string>;
  onMarkVirtualDone: (sim: VirtualHtmlSimItem) => void;
}

export function VirtualHtmlLabSection({
  roleLabel,
  solvedLabIds,
  onMarkVirtualDone,
}: VirtualHtmlLabSectionProps) {
  const [activeId, setActiveId] = useState<VirtualHtmlSimId>('virtual_sim_flux_3d');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [theaterMode, setTheaterMode] = useState(false);

  const currentSim =
    VIRTUAL_HTML_SIMS.find((item) => item.id === activeId) || VIRTUAL_HTML_SIMS[0];
  const isCompleted = solvedLabIds.has(currentSim.id);

  useEffect(() => {
    if (!theaterMode) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTheaterMode(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [theaterMode]);

  const getSimIcon = (id: VirtualHtmlSimId) => {
    if (id === 'virtual_sim_flux_3d') return <Box className="w-4 h-4 shrink-0" />;
    if (id === 'virtual_sim_magnetic_field') return <Compass className="w-4 h-4 shrink-0" />;
    return <Wind className="w-4 h-4 shrink-0" />;
  };

  return (
    <div className="space-y-4">
      {/* Virtual Sim Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {VIRTUAL_HTML_SIMS.map((sim) => {
          const active = sim.id === activeId;
          const done = solvedLabIds.has(sim.id);
          return (
            <button
              key={sim.id}
              type="button"
              onClick={() => setActiveId(sim.id)}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                active
                  ? 'bg-[#0F4C3F] border-[#0F4C3F] text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-[#0F4C3F]/50 hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-xs sm:text-sm leading-snug">
                  {getSimIcon(sim.id)}
                  <span>{sim.shortTitle}</span>
                </div>
                {roleLabel === 'student' && done && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                      active
                        ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>+15 XP</span>
                  </span>
                )}
              </div>
              <div
                className={`text-[11px] font-mono ${
                  active ? 'text-[#E5C665]' : 'text-slate-500'
                }`}
              >
                {sim.formula}
              </div>
            </button>
          );
        })}
      </div>

      {/* Simulation Stage Wrapper (supports Theater / Fullscreen Overlay without window.open) */}
      <div
        className={
          theaterMode
            ? 'fixed inset-0 z-50 bg-slate-950 p-3 sm:p-4 flex flex-col gap-3'
            : 'rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs flex flex-col'
        }
      >
        {/* Toolbar Banner */}
        <div
          className={`px-4 py-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
            theaterMode
              ? 'rounded-xl bg-slate-900 border border-slate-700 text-white'
              : 'bg-gradient-to-r from-[#EFF7F3] via-white to-[#FDF8EB] border-b border-slate-200'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${
                  theaterMode
                    ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                    : currentSim.badgeColor
                }`}
              >
                {currentSim.tag}
              </span>
              <h2
                className={`font-serif text-base sm:text-lg font-semibold ${
                  theaterMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                {currentSim.title}
              </h2>
            </div>
            <p
              className={`text-xs leading-relaxed ${
                theaterMode ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {currentSim.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {roleLabel === 'student' && (
              <button
                type="button"
                onClick={() => onMarkVirtualDone(currentSim)}
                disabled={isCompleted}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  isCompleted
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 cursor-default'
                    : 'bg-amber-500 hover:bg-amber-600 text-slate-950 cursor-pointer shadow-2xs'
                }`}
              >
                {isCompleted ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Đã hoàn thành (+15 XP)</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Đánh dấu đã thực hành (+15 XP)</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                theaterMode
                  ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại mô phỏng</span>
            </button>

            <button
              type="button"
              onClick={() => setTheaterMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                theaterMode
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-[#0F4C3F] hover:bg-[#0A362C] text-white'
              }`}
            >
              {theaterMode ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Thu gọn (Esc)</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Phóng to toàn màn hình</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Embedded Interactive Simulation Canvas/3D Frame */}
        <div className={theaterMode ? 'flex-1 rounded-xl overflow-hidden border border-slate-700' : 'w-full'}>
          <iframe
            key={`${currentSim.id}-${reloadNonce}`}
            src={currentSim.src}
            title={currentSim.title}
            className={
              theaterMode
                ? 'w-full h-full border-0 bg-[#07101f]'
                : 'w-full h-[76vh] min-h-[640px] border-0 bg-[#07101f]'
            }
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}
