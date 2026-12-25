import {
  Activity,
  ArrowLeftRight,
  Atom,
  Compass,
  Eye,
  Flame,
  Gauge,
  Magnet,
  Maximize2,
  Radio,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Waves,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { TheoryDiagramKind } from '../data/vatLi12TheoryData';
import type { TopicIllustrationInfo } from '../data/theoryVisualThemes';
import { TheoryDiagram } from './TheoryDiagramSvg';
import { TheoryTopicSchematic } from './TheoryTopicSchematic';

type LabKind =
  | 'si_units'
  | 'error_bell'
  | 'projectile'
  | 'torque_suite'
  | 'energy_ramp'
  | 'hooke_spring'
  | 'harmonic_osc'
  | 'standing_wave'
  | 'ohm_circuit'
  | 'molecular_fr'
  | 'gas_pvnrt'
  | 'magnetic_balance'
  | 'nuclear_decay'
  | 'schematic';

interface TheoryInteractiveLabPanelProps {
  chapterId: string;
  topicId: string;
  topicTitle: string;
  topicSummary: string;
  diagramKind?: TheoryDiagramKind;
  illustration?: TopicIllustrationInfo | null;
  failedImage?: boolean;
  onImageError?: (src: string) => void;
  onZoomIllustration?: (payload: {
    src: string;
    alt: string;
    title: string;
    subtitle: string;
  }) => void;
}

function resolveLabKind(topicId: string, chapterId: string): LabKind {
  // Grade 10
  if (topicId === 'vl10_ch1_t1_phuongphap') return 'si_units';
  if (topicId === 'vl10_ch1_t2_saiso' || chapterId === 'vl10_ch1_modau') return 'error_bell';
  if (chapterId === 'vl10_ch2_donghoc') return 'projectile';
  if (topicId === 'vl10_ch3_t3_moment' || chapterId === 'vl10_ch3_dongluchoc') {
    return 'torque_suite';
  }
  if (chapterId === 'vl10_ch4_nangluong' || chapterId === 'vl10_ch5_dongluong') {
    return 'energy_ramp';
  }
  if (chapterId === 'vl10_ch6_trondeu_chatluu') return 'hooke_spring';

  // Grade 11
  if (chapterId === 'vl11_ch1_daodong') return 'harmonic_osc';
  if (chapterId === 'vl11_ch2_song') return 'standing_wave';
  if (chapterId === 'vl11_ch3_dientruong' || chapterId === 'vl11_ch4_dongdien') {
    return 'ohm_circuit';
  }

  // Grade 12
  if (topicId === 'ch1_t1_cautruc' || chapterId === 'ch1_nhiet') return 'molecular_fr';
  if (chapterId === 'ch2_khi') return 'gas_pvnrt';
  if (chapterId === 'ch3_tutruong') return 'magnetic_balance';
  if (chapterId === 'ch4_hatnhan') return 'nuclear_decay';

  return 'schematic';
}

const LAB_META: Record<LabKind, { label: string; badge: string; icon: typeof Ruler }> = {
  si_units: { label: 'Mô phỏng đổi đơn vị SI & An toàn', badge: 'Tương tác', icon: Ruler },
  error_bell: { label: 'Phân bố sai số ngẫu nhiên', badge: 'Đồ thị động', icon: Activity },
  projectile: { label: 'Mô phỏng quỹ đạo ném xiên', badge: 'Động học', icon: Compass },
  torque_suite: { label: 'Moment lực · Ngẫu lực · Thanh tựa tường', badge: 'Cân bằng', icon: RotateCcw },
  energy_ramp: { label: 'Chuyển hóa Động năng – Thế năng', badge: 'Bảo toàn', icon: Gauge },
  hooke_spring: { label: 'Định luật Hooke & Lực đàn hồi', badge: 'Lò xo', icon: SlidersHorizontal },
  harmonic_osc: { label: 'Dao động điều hòa & Đường tròn pha', badge: 'Pha quay', icon: Waves },
  standing_wave: { label: 'Sóng dừng trên dây', badge: 'Bụng & Nút', icon: Radio },
  ohm_circuit: { label: 'Mạch điện toàn phần (E, r, R)', badge: 'Đo dòng', icon: Zap },
  molecular_fr: { label: 'Hộp phân tử & Đồ thị F(r)', badge: 'Nhiệt học', icon: Atom },
  gas_pvnrt: { label: 'Bình pít-tông & Đường đẳng nhiệt', badge: 'Khí lí tưởng', icon: Flame },
  magnetic_balance: { label: 'Cân dòng điện & Lực từ', badge: 'Từ trường', icon: Magnet },
  nuclear_decay: { label: 'Phóng xạ & Chu kì bán rã', badge: 'Hạt nhân', icon: Sparkles },
  schematic: { label: 'Minh họa trực quan chủ đề', badge: 'Sơ đồ', icon: Eye },
};

function ToggleChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${
        active
          ? 'bg-[#B45309] border-[#B45309] text-white shadow-2xs'
          : 'bg-[#FFFDF8] border-[#DFCFAF] text-[#6B4E2E] hover:bg-[#FAF1E0]'
      }`}
    >
      {label}
    </button>
  );
}

/* ---------------- 1. SI Unit Converter + Safety Schematic ---------------- */
function SiUnitAndSafetyLab() {
  const [unitGroup, setUnitGroup] = useState<'length' | 'mass' | 'time'>('length');
  const [sliderVal, setSliderVal] = useState(1);
  const [showSafetyLabels, setShowSafetyLabels] = useState(true);

  const conversion = useMemo(() => {
    if (unitGroup === 'length') {
      const m = sliderVal * 1000;
      const cm = m * 100;
      return {
        a: { val: sliderVal.toFixed(sliderVal % 1 === 0 ? 0 : 1), unit: 'km' },
        b: { val: Math.round(m).toLocaleString('vi-VN'), unit: 'm' },
        c: { val: `10^${Math.round(Math.log10(Math.max(1, cm)))}`, raw: `${Math.round(cm).toLocaleString('vi-VN')}`, unit: 'cm' },
        min: 0.1,
        max: 5,
        step: 0.1,
      };
    }
    if (unitGroup === 'mass') {
      const g = sliderVal * 1000;
      const mg = g * 1000;
      return {
        a: { val: sliderVal.toFixed(sliderVal % 1 === 0 ? 0 : 1), unit: 'kg' },
        b: { val: Math.round(g).toLocaleString('vi-VN'), unit: 'g' },
        c: { val: Math.round(mg).toLocaleString('vi-VN'), raw: `${Math.round(mg).toLocaleString('vi-VN')}`, unit: 'mg' },
        min: 0.1,
        max: 5,
        step: 0.1,
      };
    }
    const min = sliderVal * 60;
    const sec = min * 60;
    return {
      a: { val: sliderVal.toFixed(sliderVal % 1 === 0 ? 0 : 1), unit: 'h' },
      b: { val: Math.round(min).toLocaleString('vi-VN'), unit: 'phút' },
      c: { val: Math.round(sec).toLocaleString('vi-VN'), raw: `${Math.round(sec).toLocaleString('vi-VN')}`, unit: 's' },
      min: 0.5,
      max: 4,
      step: 0.5,
    };
  }, [unitGroup, sliderVal]);

  const handleGroupChange = (g: 'length' | 'mass' | 'time') => {
    setUnitGroup(g);
    setSliderVal(1);
  };

  return (
    <div className="space-y-3">
      {/* Unit Converter Box */}
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8B5A2B]">
            Mô phỏng đổi đơn vị SI
          </span>
          <div className="flex items-center gap-1.5">
            <ToggleChip active={unitGroup === 'length'} onClick={() => handleGroupChange('length')} label="Chiều dài" />
            <ToggleChip active={unitGroup === 'mass'} onClick={() => handleGroupChange('mass')} label="Khối lượng" />
            <ToggleChip active={unitGroup === 'time'} onClick={() => handleGroupChange('time')} label="Thời gian" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-sm font-bold text-[#4A2E14] tabular-nums">
          <span className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DFCFAF] shadow-2xs">
            {conversion.a.val} <span className="text-[#B45309]">{conversion.a.unit}</span>
          </span>
          <span className="text-[#9C7A54]">=</span>
          <span className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DFCFAF] shadow-2xs">
            {conversion.b.val} <span className="text-[#0F766E]">{conversion.b.unit}</span>
          </span>
          <span className="text-[#9C7A54]">=</span>
          <span className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DFCFAF] shadow-2xs">
            {conversion.c.raw} <span className="text-[#1D4ED8]">{conversion.c.unit}</span>
          </span>
        </div>

        <div className="space-y-1.5">
          <input
            type="range"
            min={conversion.min}
            max={conversion.max}
            step={conversion.step}
            value={sliderVal}
            onChange={(e) => setSliderVal(Number(e.target.value))}
            aria-label="Thanh trượt đổi giá trị đơn vị SI"
            className="w-full accent-[#C26A27] cursor-pointer"
          />
          {/* Crisp ruler ticks */}
          <div className="flex items-end justify-between px-0.5 h-3.5 pointer-events-none" aria-hidden="true">
            {Array.from({ length: 25 }).map((_, i) => (
              <span
                key={i}
                className={`w-[2px] rounded-full ${
                  i % 4 === 0 ? 'h-3.5 bg-[#B88954]' : 'h-2 bg-[#DEC9A8]'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Lab Safety Schematic */}
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#6B4E2E]">
            Sơ đồ kiểm tra an toàn phòng thực hành
          </span>
          <ToggleChip
            active={showSafetyLabels}
            onClick={() => setShowSafetyLabels((v) => !v)}
            label={showSafetyLabels ? 'Ẩn chú thích' : 'Hiện chú thích'}
          />
        </div>
        <div className="rounded-lg overflow-hidden border border-[#ECE1CB] bg-gradient-to-b from-[#F4EFE4] to-[#EDE3D0]">
          <svg viewBox="0 0 380 175" className="w-full h-auto block" aria-label="Sơ đồ an toàn mạch điện và nhiệt phòng thí nghiệm">
            {/* Lab table surface */}
            <rect x="0" y="138" width="380" height="37" fill="#E4D4BA" />
            <line x1="0" y1="138" x2="380" y2="138" stroke="#C8B08A" strokeWidth="2" />

            {/* Power supply unit (DC/AC) */}
            <rect x="24" y="64" width="68" height="78" rx="8" fill="#5D6F82" stroke="#3C4A59" strokeWidth="2" />
            <rect x="33" y="75" width="50" height="22" rx="4" fill="#E2E8F0" />
            <text x="58" y="90" textAnchor="middle" fill="#1E293B" fontSize="9" fontWeight="700">6V DC</text>
            <circle cx="44" cy="116" r="6" fill="#EF4444" />
            <circle cx="72" cy="116" r="6" fill="#3B82F6" />

            {/* Wires */}
            <path d="M 44 122 L 44 150 L 185 150 L 185 124" fill="none" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 72 122 L 72 144 L 130 144 L 130 42 L 235 42 L 235 104 L 258 104" fill="none" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 322 104 L 340 104 L 340 156 L 195 156 L 195 124" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />

            {/* Resistor symbol */}
            <path d="M 102 42 L 108 35 L 114 49 L 120 35 L 126 49 L 132 42" fill="none" stroke="#B91C1C" strokeWidth="2.5" strokeLinejoin="round" />

            {/* Beaker with thermometer */}
            <rect x="160" y="74" width="58" height="66" rx="6" fill="#DBEAFE" fillOpacity="0.82" stroke="#64748B" strokeWidth="2" />
            <rect x="162" y="96" width="54" height="42" rx="4" fill="#7DD3FC" fillOpacity="0.7" />
            <rect x="184" y="42" width="10" height="72" rx="5" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
            <rect x="187" y="78" width="4" height="32" rx="2" fill="#EF4444" />
            <circle cx="189" cy="112" r="5" fill="#EF4444" />

            {/* Ammeter */}
            <rect x="256" y="76" width="68" height="64" rx="8" fill="#64748B" stroke="#334155" strokeWidth="2" />
            <path d="M 266 112 A 24 24 0 0 1 314 112 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1="290" y1="112" x2="303" y2="94" stroke="#B91C1C" strokeWidth="2.2" strokeLinecap="round" />
            <text x="290" y="130" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="800">A</text>

            {/* Safety status badges */}
            <g>
              <circle cx="232" cy="84" r="10" fill="#16A34A" />
              <path d="M 227 84 L 231 88 L 237 80" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="190" cy="148" r="9" fill="#16A34A" />
              <path d="M 186 148 L 189 151 L 194 144" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              {/* Warning triangle */}
              <polygon points="300,32 320,64 280,64" fill="#FDE047" stroke="#9A3412" strokeWidth="2" strokeLinejoin="round" />
              <text x="300" y="59" textAnchor="middle" fill="#7C2D12" fontSize="16" fontWeight="900">!</text>
            </g>

            {showSafetyLabels && (
              <g fontSize="9.5" fontWeight="700">
                <text x="58" y="56" textAnchor="middle" fill="#475569">Nguồn điện an toàn</text>
                <text x="189" y="34" textAnchor="middle" fill="#0F766E">Nhiệt kế chuẩn</text>
                <text x="300" y="24" textAnchor="middle" fill="#9A3412">Cảnh báo nhiệt/điện</text>
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 2. Gaussian Measurement Error Lab ---------------- */
function ErrorBellLab() {
  const [sigma, setSigma] = useState(24);
  const [showBand, setShowBand] = useState(true);
  const meanX = 185;
  const baseY = 148;
  const pathD = useMemo(() => {
    const pts: string[] = [];
    for (let x = 25; x <= 345; x += 4) {
      const z = (x - meanX) / sigma;
      const y = baseY - 108 * Math.exp(-0.5 * z * z);
      pts.push(`${x === 25 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [sigma]);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#6B4E2E]">Đường cong phân bố sai số</span>
          <ToggleChip active={showBand} onClick={() => setShowBand((v) => !v)} label="Vùng ±Δx" />
        </div>
        <svg viewBox="0 0 370 175" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          {showBand && (
            <rect
              x={Math.max(25, meanX - sigma)}
              y="26"
              width={Math.min(320, sigma * 2)}
              height={baseY - 26}
              fill="#F59E0B"
              fillOpacity="0.18"
            />
          )}
          <line x1="20" y1={baseY} x2="350" y2={baseY} stroke="#9C7A54" strokeWidth="1.5" />
          <line x1={meanX} y1="24" x2={meanX} y2={baseY} stroke="#B45309" strokeWidth="2" strokeDasharray="4 4" />
          <path d={pathD} fill="none" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" />
          <circle cx={meanX} cy="40" r="4.5" fill="#B45309" />
          <text x={meanX} y="18" textAnchor="middle" fill="#78350F" fontSize="11" fontWeight="700">
            Ā = 10,00 ± {(sigma / 48).toFixed(2)} (đv)
          </text>
          <text x={meanX} y="165" textAnchor="middle" fill="#6B4E2E" fontSize="10" fontWeight="600">
            Sai số tỉ đối δA ≈ {((sigma / 48 / 10) * 100).toFixed(1)}%
          </text>
        </svg>
      </div>
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3 space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold text-[#5B3A1B]">
          <span>Độ phân tán phép đo (Δx)</span>
          <span className="tabular-nums font-bold text-[#B45309]">±{(sigma / 48).toFixed(2)}</span>
        </div>
        <input
          type="range"
          min={12}
          max={60}
          value={sigma}
          onChange={(e) => setSigma(Number(e.target.value))}
          className="w-full accent-[#0F766E] cursor-pointer"
        />
      </div>
    </div>
  );
}

/* ---------------- 3. Projectile Trajectory Lab ---------------- */
function ProjectileLab() {
  const [v0, setV0] = useState(20);
  const [angleDeg, setAngleDeg] = useState(45);
  const [showVectors, setShowVectors] = useState(true);
  const g = 10;
  const rad = (angleDeg * Math.PI) / 180;
  const vx = v0 * Math.cos(rad);
  const vy = v0 * Math.sin(rad);
  const maxH = (vy * vy) / (2 * g);
  const rangeL = (v0 * v0 * Math.sin(2 * rad)) / g;
  const tFlight = (2 * vy) / g;

  const scale = 3.2;
  const ox = 34;
  const oy = 148;
  const pathPoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = (tFlight * i) / 40;
      const x = vx * t;
      const y = vy * t - 0.5 * g * t * t;
      const sx = ox + x * scale;
      const sy = oy - y * scale;
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [vx, vy, tFlight]);

  const apexX = ox + (rangeL / 2) * scale;
  const apexY = oy - maxH * scale;

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#6B4E2E]">Quỹ đạo ném xiên (g = 10 m/s²)</span>
          <ToggleChip active={showVectors} onClick={() => setShowVectors((v) => !v)} label="Vectơ v₀, vₓ" />
        </div>
        <svg viewBox="0 0 380 175" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          <line x1={ox} y1={oy} x2="360" y2={oy} stroke="#9C7A54" strokeWidth="1.5" />
          <line x1={ox} y1={oy} x2={ox} y2="18" stroke="#9C7A54" strokeWidth="1.5" />
          <path d={pathPoints} fill="none" stroke="#C2410C" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx={Math.min(350, apexX)} cy={Math.max(20, apexY)} r="4" fill="#0F766E" />
          {showVectors && (
            <>
              <line
                x1={ox}
                y1={oy}
                x2={ox + Math.cos(rad) * 44}
                y2={oy - Math.sin(rad) * 44}
                stroke="#2563EB"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <line
                x1={Math.min(340, apexX)}
                y1={Math.max(20, apexY)}
                x2={Math.min(365, apexX + 26)}
                y2={Math.max(20, apexY)}
                stroke="#0F766E"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <text x={Math.min(330, apexX)} y={Math.max(14, apexY - 8)} textAnchor="middle" fill="#0F766E" fontSize="9.5" fontWeight="700">
                vₓ = {vx.toFixed(1)} m/s
              </text>
            </>
          )}
          <text x="190" y="166" textAnchor="middle" fill="#5B3A1B" fontSize="10" fontWeight="700">
            H_max = {maxH.toFixed(1)} m · Tầm xa L = {rangeL.toFixed(1)} m · t = {tFlight.toFixed(2)} s
          </text>
        </svg>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3">
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between">
            <span>Tốc độ đầu v₀</span>
            <span className="tabular-nums font-bold text-[#B45309]">{v0} m/s</span>
          </div>
          <input type="range" min={10} max={30} value={v0} onChange={(e) => setV0(Number(e.target.value))} className="w-full accent-[#C2410C] cursor-pointer" />
        </label>
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between">
            <span>Góc ném α</span>
            <span className="tabular-nums font-bold text-[#0F766E]">{angleDeg}°</span>
          </div>
          <input type="range" min={15} max={75} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} className="w-full accent-[#0F766E] cursor-pointer" />
        </label>
      </div>
    </div>
  );
}

/* ---------------- 4. Torque Disc / Ngẫu lực / Thanh tựa tường ---------------- */
function TorqueEquilibriumSuite() {
  const [mode, setMode] = useState<'disc' | 'couple' | 'rod'>('disc');
  const [fLeft, setFLeft] = useState(12);
  const [fRight, setFRight] = useState(12);
  const [dLeft, setDLeft] = useState(0.4);
  const [dRight, setDRight] = useState(0.4);
  const [rodAngle, setRodAngle] = useState(55);
  const [mu, setMu] = useState(0.45);
  const [showVectors, setShowVectors] = useState(true);

  const mLeft = fLeft * dLeft;
  const mRight = fRight * dRight;
  const netM = mRight - mLeft; // + clockwise
  const discTilt = Math.max(-22, Math.min(22, netM * 3.5));

  const rodRad = (rodAngle * Math.PI) / 180;
  const minMuNeeded = 1 / (2 * Math.tan(rodRad));
  const rodSlips = mu < minMuNeeded;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <ToggleChip active={mode === 'disc'} onClick={() => setMode('disc')} label="Đĩa Moment" />
          <ToggleChip active={mode === 'couple'} onClick={() => setMode('couple')} label="Ngẫu lực" />
          <ToggleChip active={mode === 'rod'} onClick={() => setMode('rod')} label="Thanh tựa tường" />
        </div>
        <ToggleChip active={showVectors} onClick={() => setShowVectors((v) => !v)} label="Vectơ lực" />
      </div>

      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3">
        {mode === 'disc' && (
          <svg viewBox="0 0 380 185" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
            <g transform={`translate(190, 92) rotate(${discTilt})`}>
              <circle cx="0" cy="0" r="64" fill="#FDE68A" fillOpacity="0.45" stroke="#B45309" strokeWidth="2.5" />
              <line x1="-60" y1="0" x2="60" y2="0" stroke="#92400E" strokeWidth="2" strokeDasharray="3 3" />
              {/* Left force */}
              {showVectors && (
                <>
                  <line x1={-dLeft * 110} y1="0" x2={-dLeft * 110} y2={20 + fLeft * 1.4} stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
                  <polygon points={`${-dLeft * 110},${24 + fLeft * 1.4} ${-dLeft * 110 - 5},${15 + fLeft * 1.4} ${-dLeft * 110 + 5},${15 + fLeft * 1.4}`} fill="#2563EB" />
                  <text x={-dLeft * 110 - 8} y="30" textAnchor="end" fill="#1D4ED8" fontSize="9.5" fontWeight="700">F₁={fLeft}N</text>
                  {/* Right force */}
                  <line x1={dRight * 110} y1="0" x2={dRight * 110} y2={20 + fRight * 1.4} stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
                  <polygon points={`${dRight * 110},${24 + fRight * 1.4} ${dRight * 110 - 5},${15 + fRight * 1.4} ${dRight * 110 + 5},${15 + fRight * 1.4}`} fill="#DC2626" />
                  <text x={dRight * 110 + 8} y="30" fill="#B91C1C" fontSize="9.5" fontWeight="700">F₂={fRight}N</text>
                </>
              )}
              <circle cx="0" cy="0" r="6" fill="#4A2E14" />
            </g>
            <text x="190" y="20" textAnchor="middle" fill={Math.abs(netM) < 0.05 ? '#047857' : '#B45309'} fontSize="11" fontWeight="800">
              {Math.abs(netM) < 0.05
                ? 'CÂN BẰNG QUAY (M₁ = M₂)'
                : netM > 0
                  ? `Quay thuận chiều kim · ΔM = +${netM.toFixed(1)} N·m`
                  : `Quay ngược chiều kim · ΔM = ${netM.toFixed(1)} N·m`}
            </text>
            <text x="190" y="176" textAnchor="middle" fill="#6B4E2E" fontSize="10" fontWeight="600">
              M₁ = {mLeft.toFixed(1)} N·m · M₂ = {mRight.toFixed(1)} N·m
            </text>
          </svg>
        )}

        {mode === 'couple' && (
          <svg viewBox="0 0 380 185" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
            <g transform="translate(190, 92) rotate(12)">
              <rect x="-86" y="-8" width="172" height="16" rx="8" fill="#E6C99E" stroke="#92400E" strokeWidth="2" />
              <circle cx="0" cy="0" r="5" fill="#4A2E14" />
              {showVectors && (
                <>
                  <line x1={-dLeft * 150} y1="0" x2={-dLeft * 150} y2={-48} stroke="#DC2626" strokeWidth="3.2" strokeLinecap="round" />
                  <polygon points={`${-dLeft * 150},-54 ${-dLeft * 150 - 5},-44 ${-dLeft * 150 + 5},-44`} fill="#DC2626" />
                  <text x={-dLeft * 150} y="-60" textAnchor="middle" fill="#B91C1C" fontSize="10" fontWeight="700">F = {fLeft} N</text>

                  <line x1={dLeft * 150} y1="0" x2={dLeft * 150} y2="48" stroke="#2563EB" strokeWidth="3.2" strokeLinecap="round" />
                  <polygon points={`${dLeft * 150},54 ${dLeft * 150 - 5},44 ${dLeft * 150 + 5},44`} fill="#2563EB" />
                  <text x={dLeft * 150} y="68" textAnchor="middle" fill="#1D4ED8" fontSize="10" fontWeight="700">−F = {fLeft} N</text>
                </>
              )}
            </g>
            <text x="190" y="20" textAnchor="middle" fill="#7C2D12" fontSize="11" fontWeight="800">
              Moment ngẫu lực: M = F · d = {(fLeft * dLeft * 2).toFixed(1)} N·m
            </text>
            <text x="190" y="176" textAnchor="middle" fill="#6B4E2E" fontSize="10" fontWeight="600">
              Hợp lực = 0 nhưng vẫn tạo chuyển động quay thuần túy (d = {(dLeft * 2).toFixed(2)} m)
            </text>
          </svg>
        )}

        {mode === 'rod' && (
          <svg viewBox="0 0 380 185" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
            {/* Wall & floor */}
            <rect x="78" y="20" width="14" height="132" fill="#D4C2A6" stroke="#8C6D46" strokeWidth="1.5" />
            <rect x="78" y="150" width="245" height="12" fill="#C9B28F" stroke="#8C6D46" strokeWidth="1.5" />
            {(() => {
              const len = 112;
              const bx = 92 + len * Math.cos(rodRad);
              const by = 150;
              const tx = 92;
              const ty = 150 - len * Math.sin(rodRad);
              const mx = (tx + bx) / 2;
              const my = (ty + by) / 2;
              return (
                <>
                  <line x1={tx} y1={ty} x2={bx} y2={by} stroke={rodSlips ? '#DC2626' : '#0F766E'} strokeWidth="8" strokeLinecap="round" />
                  {showVectors && (
                    <>
                      {/* Weight P */}
                      <line x1={mx} y1={my} x2={mx} y2={Math.min(148, my + 38)} stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
                      <text x={mx + 6} y={my + 26} fill="#92400E" fontSize="9.5" fontWeight="700">P</text>
                      {/* Friction */}
                      <line x1={bx} y1={by} x2={bx - 36} y2={by} stroke="#2563EB" strokeWidth="2.8" strokeLinecap="round" />
                      <text x={bx - 38} y={by - 7} textAnchor="end" fill="#1D4ED8" fontSize="9.5" fontWeight="700">F_ms</text>
                      {/* Wall normal */}
                      <line x1={tx} y1={ty} x2={tx + 34} y2={ty} stroke="#7C3AED" strokeWidth="2.5" strokeLinecap="round" />
                      <text x={tx + 38} y={ty + 4} fill="#6D28D9" fontSize="9.5" fontWeight="700">N₁</text>
                    </>
                  )}
                  <text x="230" y="34" textAnchor="middle" fill={rodSlips ? '#B91C1C' : '#047857'} fontSize="11" fontWeight="800">
                    {rodSlips ? 'CẢNH BÁO: THANH BỊ TRƯỢT NGÃ!' : 'THANH ĐỨNG CÂN BẰNG AN TOÀN'}
                  </text>
                  <text x="230" y="50" textAnchor="middle" fill="#6B4E2E" fontSize="10" fontWeight="600">
                    Cần μ ≥ cot({rodAngle}°)/2 ≈ {minMuNeeded.toFixed(2)} (đang có μ = {mu.toFixed(2)})
                  </text>
                </>
              );
            })()}
          </svg>
        )}
      </div>

      {mode === 'rod' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3">
          <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
            <div className="flex justify-between"><span>Góc nghiêng θ</span><span className="tabular-nums font-bold text-[#B45309]">{rodAngle}°</span></div>
            <input type="range" min={25} max={80} value={rodAngle} onChange={(e) => setRodAngle(Number(e.target.value))} className="w-full accent-[#B45309] cursor-pointer" />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
            <div className="flex justify-between"><span>Hệ số ma sát μ</span><span className="tabular-nums font-bold text-[#0F766E]">{mu.toFixed(2)}</span></div>
            <input type="range" min={0.1} max={1.0} step={0.05} value={mu} onChange={(e) => setMu(Number(e.target.value))} className="w-full accent-[#0F766E] cursor-pointer" />
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3">
          <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
            <div className="flex justify-between"><span>Lực F₁ / Cánh tay d₁</span><span className="tabular-nums font-bold text-[#2563EB]">{fLeft}N · {dLeft.toFixed(2)}m</span></div>
            <input type="range" min={4} max={24} value={fLeft} onChange={(e) => setFLeft(Number(e.target.value))} className="w-full accent-[#2563EB] cursor-pointer" />
            <input type="range" min={0.2} max={0.5} step={0.05} value={dLeft} onChange={(e) => setDLeft(Number(e.target.value))} className="w-full accent-[#2563EB] cursor-pointer" />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
            <div className="flex justify-between"><span>Lực F₂ / Cánh tay d₂</span><span className="tabular-nums font-bold text-[#DC2626]">{fRight}N · {dRight.toFixed(2)}m</span></div>
            <input type="range" min={4} max={24} value={fRight} onChange={(e) => setFRight(Number(e.target.value))} className="w-full accent-[#DC2626] cursor-pointer" />
            <input type="range" min={0.2} max={0.5} step={0.05} value={dRight} onChange={(e) => setDRight(Number(e.target.value))} className="w-full accent-[#DC2626] cursor-pointer" />
          </label>
        </div>
      )}
    </div>
  );
}

/* ---------------- 5. Energy Conservation Ramp Lab ---------------- */
function EnergyRampLab() {
  const [heightPct, setHeightPct] = useState(70);
  const [withFriction, setWithFriction] = useState(false);
  const totalE = 100;
  const lostE = withFriction ? Math.round((100 - heightPct) * 0.25) : 0;
  const pe = heightPct;
  const ke = Math.max(0, totalE - pe - lostE);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#6B4E2E]">Phân bố cơ năng (W = 100 J)</span>
          <ToggleChip active={withFriction} onClick={() => setWithFriction((v) => !v)} label={withFriction ? 'Có ma sát' : 'Bỏ qua ma sát'} />
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1 text-center">
          <div className="p-2 rounded-lg bg-[#FEF3C7] border border-[#FCD34D]">
            <div className="text-[10px] font-bold text-[#92400E]">Thế năng Wₜ</div>
            <div className="text-lg font-extrabold text-[#B45309] tabular-nums">{pe} J</div>
            <div className="mt-1.5 h-2 rounded-full bg-white/80 overflow-hidden"><div className="h-full bg-[#D97706] rounded-full transition-all" style={{ width: `${pe}%` }} /></div>
          </div>
          <div className="p-2 rounded-lg bg-[#DBEAFE] border border-[#93C5FD]">
            <div className="text-[10px] font-bold text-[#1E3A8A]">Động năng Wđ</div>
            <div className="text-lg font-extrabold text-[#1D4ED8] tabular-nums">{ke} J</div>
            <div className="mt-1.5 h-2 rounded-full bg-white/80 overflow-hidden"><div className="h-full bg-[#2563EB] rounded-full transition-all" style={{ width: `${ke}%` }} /></div>
          </div>
          <div className="p-2 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1]">
            <div className="text-[10px] font-bold text-[#475569]">Hao phí Q</div>
            <div className="text-lg font-extrabold text-[#64748B] tabular-nums">{lostE} J</div>
            <div className="mt-1.5 h-2 rounded-full bg-white/80 overflow-hidden"><div className="h-full bg-[#64748B] rounded-full transition-all" style={{ width: `${lostE}%` }} /></div>
          </div>
        </div>
      </div>
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3 space-y-1">
        <div className="flex justify-between text-xs font-semibold text-[#5B3A1B]">
          <span>Độ cao vị trí vật h / h_max</span>
          <span className="tabular-nums font-bold text-[#B45309]">{heightPct}%</span>
        </div>
        <input type="range" min={0} max={100} value={heightPct} onChange={(e) => setHeightPct(Number(e.target.value))} className="w-full accent-[#D97706] cursor-pointer" />
      </div>
    </div>
  );
}

/* ---------------- 6. Hooke Spring Lab ---------------- */
function HookeSpringLab() {
  const [k, setK] = useState(50);
  const [dlCm, setDlCm] = useState(8);
  const force = k * (dlCm / 100);
  const stretchPx = 40 + dlCm * 8;

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3">
        <svg viewBox="0 0 380 140" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          <rect x="20" y="38" width="14" height="64" fill="#9C7A54" />
          <path
            d={`M 34 70 ${Array.from({ length: 8 })
              .map((_, i) => `L ${34 + ((stretchPx * (i + 0.5)) / 8).toFixed(1)} ${i % 2 === 0 ? 52 : 88}`)
              .join(' ')} L ${34 + stretchPx} 70`}
            fill="none"
            stroke="#0F766E"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect x={34 + stretchPx} y="48" width="44" height="44" rx="6" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
          <text x={56 + stretchPx} y="74" textAnchor="middle" fill="#78350F" fontSize="11" fontWeight="800">m</text>
          <text x="190" y="24" textAnchor="middle" fill="#7C2D12" fontSize="11.5" fontWeight="800">
            F_đh = k · |Δl| = {force.toFixed(1)} N
          </text>
          <text x="190" y="126" textAnchor="middle" fill="#6B4E2E" fontSize="10" fontWeight="600">
            Độ cứng k = {k} N/m · Độ giãn Δl = {dlCm} cm
          </text>
        </svg>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3">
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Độ cứng k</span><span className="tabular-nums font-bold text-[#0F766E]">{k} N/m</span></div>
          <input type="range" min={20} max={120} step={5} value={k} onChange={(e) => setK(Number(e.target.value))} className="w-full accent-[#0F766E] cursor-pointer" />
        </label>
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Độ biến dạng Δl</span><span className="tabular-nums font-bold text-[#B45309]">{dlCm} cm</span></div>
          <input type="range" min={1} max={18} value={dlCm} onChange={(e) => setDlCm(Number(e.target.value))} className="w-full accent-[#B45309] cursor-pointer" />
        </label>
      </div>
    </div>
  );
}

/* ---------------- 7. Harmonic Oscillation Phasor Lab ---------------- */
function HarmonicOscLab() {
  const [amp, setAmp] = useState(40);
  const [phaseDeg, setPhaseDeg] = useState(45);
  const [showCircle, setShowCircle] = useState(true);
  const rad = (phaseDeg * Math.PI) / 180;
  const xVal = amp * Math.cos(rad);

  const sinePath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 50; i++) {
      const x = 150 + i * 4.2;
      const y = 84 - amp * Math.cos(rad + (i / 50) * Math.PI * 2);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [amp, rad]);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#6B4E2E]">x = A cos(ωt + φ)</span>
          <ToggleChip active={showCircle} onClick={() => setShowCircle((v) => !v)} label="Đường tròn pha" />
        </div>
        <svg viewBox="0 0 380 165" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          {showCircle && (
            <g>
              <circle cx="72" cy="84" r={amp} fill="none" stroke="#B45309" strokeWidth="2" />
              <line x1="20" y1="84" x2="124" y2="84" stroke="#9C7A54" strokeWidth="1" />
              <line
                x1="72"
                y1="84"
                x2={72 + amp * Math.cos(rad)}
                y2={84 - amp * Math.sin(rad)}
                stroke="#2563EB"
                strokeWidth="2.5"
              />
              <circle cx={72 + amp * Math.cos(rad)} cy={84 - amp * Math.sin(rad)} r="4.5" fill="#DC2626" />
            </g>
          )}
          <line x1="148" y1="84" x2="365" y2="84" stroke="#9C7A54" strokeWidth="1.2" />
          <path d={sinePath} fill="none" stroke="#0F766E" strokeWidth="2.6" />
          <circle cx="150" cy={84 - xVal} r="4.5" fill="#DC2626" />
          <text x="255" y="152" textAnchor="middle" fill="#5B3A1B" fontSize="10" fontWeight="700">
            Biên độ A = {(amp / 10).toFixed(1)} cm · Li độ x ≈ {(xVal / 10).toFixed(2)} cm
          </text>
        </svg>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3">
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Biên độ A</span><span className="tabular-nums font-bold text-[#B45309]">{(amp / 10).toFixed(1)} cm</span></div>
          <input type="range" min={18} max={52} value={amp} onChange={(e) => setAmp(Number(e.target.value))} className="w-full accent-[#B45309] cursor-pointer" />
        </label>
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Pha φ</span><span className="tabular-nums font-bold text-[#0F766E]">{phaseDeg}°</span></div>
          <input type="range" min={0} max={360} value={phaseDeg} onChange={(e) => setPhaseDeg(Number(e.target.value))} className="w-full accent-[#0F766E] cursor-pointer" />
        </label>
      </div>
    </div>
  );
}

/* ---------------- 8. Standing Wave Lab ---------------- */
function StandingWaveLab() {
  const [harmonics, setHarmonics] = useState(3);
  const [showNodes, setShowNodes] = useState(true);
  const wPath = (sign: 1 | -1) => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const x = 30 + u * 320;
      const y = 84 + sign * 42 * Math.sin(u * harmonics * Math.PI);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#6B4E2E]">Sóng dừng hai đầu cố định (l = k·λ/2)</span>
          <ToggleChip active={showNodes} onClick={() => setShowNodes((v) => !v)} label="Nút sóng" />
        </div>
        <svg viewBox="0 0 380 165" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          <line x1="30" y1="84" x2="350" y2="84" stroke="#C5B091" strokeWidth="1.2" strokeDasharray="4 4" />
          <path d={wPath(1)} fill="none" stroke="#2563EB" strokeWidth="2.5" />
          <path d={wPath(-1)} fill="none" stroke="#0F766E" strokeWidth="2.2" strokeDasharray="5 3" />
          {showNodes &&
            Array.from({ length: harmonics + 1 }).map((_, idx) => (
              <circle key={idx} cx={30 + (idx / harmonics) * 320} cy="84" r="4.5" fill="#B45309" />
            ))}
          <text x="190" y="152" textAnchor="middle" fill="#5B3A1B" fontSize="10.5" fontWeight="700">
            Số bụng: {harmonics} · Số nút: {harmonics + 1}
          </text>
        </svg>
      </div>
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3 space-y-1">
        <div className="flex justify-between text-xs font-semibold text-[#5B3A1B]">
          <span>Số bó sóng (k)</span>
          <span className="tabular-nums font-bold text-[#2563EB]">k = {harmonics}</span>
        </div>
        <input type="range" min={1} max={6} value={harmonics} onChange={(e) => setHarmonics(Number(e.target.value))} className="w-full accent-[#2563EB] cursor-pointer" />
      </div>
    </div>
  );
}

/* ---------------- 9. Ohm's Law Circuit Lab ---------------- */
function OhmCircuitLab() {
  const [emf, setEmf] = useState(12);
  const [res, setRes] = useState(4);
  const internalR = 2;
  const current = emf / (res + internalR);
  const uOut = current * res;

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3">
        <svg viewBox="0 0 380 155" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          <rect x="64" y="34" width="252" height="84" rx="10" fill="none" stroke="#475569" strokeWidth="3" />
          {/* Battery */}
          <rect x="150" y="106" width="80" height="24" fill="#FAF5EB" />
          <line x1="182" y1="100" x2="182" y2="136" stroke="#B45309" strokeWidth="4" />
          <line x1="198" y1="108" x2="198" y2="128" stroke="#1E293B" strokeWidth="3" />
          <text x="190" y="148" textAnchor="middle" fill="#78350F" fontSize="10" fontWeight="700">E = {emf}V, r = {internalR}Ω</text>
          {/* Resistor */}
          <rect x="148" y="20" width="84" height="28" rx="6" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2.5" />
          <text x="190" y="38" textAnchor="middle" fill="#1E3A8A" fontSize="11" fontWeight="800">R = {res} Ω</text>
          <text x="190" y="80" textAnchor="middle" fill="#0F766E" fontSize="13" fontWeight="800">
            I = {current.toFixed(2)} A · U = {uOut.toFixed(2)} V
          </text>
        </svg>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3">
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Suất điện động E</span><span className="tabular-nums font-bold text-[#B45309]">{emf} V</span></div>
          <input type="range" min={3} max={24} value={emf} onChange={(e) => setEmf(Number(e.target.value))} className="w-full accent-[#B45309] cursor-pointer" />
        </label>
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Điện trở ngoài R</span><span className="tabular-nums font-bold text-[#1D4ED8]">{res} Ω</span></div>
          <input type="range" min={1} max={16} value={res} onChange={(e) => setRes(Number(e.target.value))} className="w-full accent-[#1D4ED8] cursor-pointer" />
        </label>
      </div>
    </div>
  );
}

/* ---------------- 10. Molecular Box + F(r) Graph ---------------- */
function MolecularFrLab() {
  const [phase, setPhase] = useState<'solid' | 'liquid' | 'gas'>('solid');
  const [rRatio, setRRatio] = useState(1.2); // r / r0
  const [showForces, setShowForces] = useState(true);

  const particles = useMemo(() => {
    if (phase === 'solid') {
      return [
        [34, 40], [66, 40], [98, 40],
        [34, 72], [66, 72], [98, 72],
        [34, 104], [66, 104], [98, 104],
      ];
    }
    if (phase === 'liquid') {
      return [
        [28, 86], [56, 74], [84, 88], [108, 72],
        [40, 108], [68, 102], [96, 110],
        [52, 54], [90, 52],
      ];
    }
    return [
      [28, 30], [104, 34], [68, 60], [26, 98], [108, 106], [66, 118],
    ];
  }, [phase]);

  // Lennard-Jones inspired force curve for display
  const forceCurve = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 50; i++) {
      const r = 0.85 + (i / 50) * 1.95; // 0.85 -> 2.8
      const rawF = Math.min(2.2, Math.max(-1.4, (1 / Math.pow(r, 7) - 1 / Math.pow(r, 4)) * 6));
      const x = 158 + (i / 50) * 204;
      const y = 78 - rawF * 28;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const currentForce = Math.min(2.2, Math.max(-1.4, (1 / Math.pow(rRatio, 7) - 1 / Math.pow(rRatio, 4)) * 6));
  const dotX = 158 + ((rRatio - 0.85) / 1.95) * 204;
  const dotY = 78 - currentForce * 28;
  const forceStateLabel =
    Math.abs(rRatio - 1.12) < 0.08
      ? 'Cân bằng (F_hút = F_đẩy)'
      : currentForce > 0
        ? 'Lực ĐẨY chiếm ưu thế'
        : 'Lực HÚT chiếm ưu thế';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <ToggleChip active={phase === 'solid'} onClick={() => setPhase('solid')} label="Rắn" />
          <ToggleChip active={phase === 'liquid'} onClick={() => setPhase('liquid')} label="Lỏng" />
          <ToggleChip active={phase === 'gas'} onClick={() => setPhase('gas')} label="Khí" />
        </div>
        <ToggleChip active={showForces} onClick={() => setShowForces((v) => !v)} label="Lực hút/đẩy" />
      </div>

      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3">
        <svg viewBox="0 0 380 155" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          {/* Molecular box */}
          <rect x="14" y="20" width="120" height="114" rx="10" fill="#EFF6FF" stroke="#64748B" strokeWidth="2" />
          {particles.map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={phase === 'gas' ? 7 : 9}
              fill={phase === 'solid' ? '#0284C7' : phase === 'liquid' ? '#0D9488' : '#EA580C'}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          ))}
          <text x="74" y="147" textAnchor="middle" fill="#475569" fontSize="9.5" fontWeight="700">
            Hộp phân tử ({phase === 'solid' ? 'Rắn' : phase === 'liquid' ? 'Lỏng' : 'Khí'})
          </text>

          {/* F(r) graph */}
          <line x1="158" y1="78" x2="365" y2="78" stroke="#9C7A54" strokeWidth="1.3" />
          <line x1="158" y1="20" x2="158" y2="132" stroke="#9C7A54" strokeWidth="1.3" />
          <path d={forceCurve} fill="none" stroke="#0F766E" strokeWidth="2.6" />
          {showForces && (
            <>
              <text x="166" y="30" fill="#B91C1C" fontSize="9" fontWeight="700">F &gt; 0 (Đẩy)</text>
              <text x="166" y="126" fill="#1D4ED8" fontSize="9" fontWeight="700">F &lt; 0 (Hút)</text>
            </>
          )}
          <circle cx={dotX} cy={dotY} r="5" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="262" y="147" textAnchor="middle" fill="#78350F" fontSize="9.5" fontWeight="700">
            r / r₀ = {rRatio.toFixed(2)} · {forceStateLabel}
          </text>
        </svg>
      </div>

      <div className="rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3 space-y-1">
        <div className="flex justify-between text-xs font-semibold text-[#5B3A1B]">
          <span>Khoảng cách giữa hai phân tử (r / r₀)</span>
          <span className="tabular-nums font-bold text-[#B45309]">{rRatio.toFixed(2)}</span>
        </div>
        <input
          type="range"
          min={0.9}
          max={2.6}
          step={0.05}
          value={rRatio}
          onChange={(e) => setRRatio(Number(e.target.value))}
          className="w-full accent-[#0F766E] cursor-pointer"
        />
      </div>
    </div>
  );
}

/* ---------------- 11. Gas Laws pV = nRT Lab ---------------- */
function GasLawsMiniLab() {
  const [tempK, setTempK] = useState(300);
  const [volL, setVolL] = useState(4);
  const pressure = (1 * 0.082 * tempK) / volL; // atm

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const v = 1.5 + (i / 40) * 6.5;
      const p = Math.min(20, (1 * 0.082 * tempK) / v);
      const x = 148 + ((v - 1.5) / 6.5) * 208;
      const y = 132 - (p / 20) * 102;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [tempK]);

  const dotX = 148 + ((volL - 1.5) / 6.5) * 208;
  const dotY = 132 - (Math.min(20, pressure) / 20) * 102;

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3">
        <svg viewBox="0 0 380 155" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          {/* Cylinder */}
          <rect x="24" y="28" width="84" height="106" rx="6" fill="#E0F2FE" stroke="#475569" strokeWidth="2" />
          <rect x="26" y={134 - volL * 11} width="80" height="8" fill="#64748B" />
          <line x1="66" y1="16" x2="66" y2={134 - volL * 11} stroke="#475569" strokeWidth="4" />
          <text x="66" y="147" textAnchor="middle" fill="#475569" fontSize="9.5" fontWeight="700">V = {volL.toFixed(1)} L</text>
          {/* p-V curve */}
          <line x1="148" y1="132" x2="360" y2="132" stroke="#9C7A54" strokeWidth="1.3" />
          <line x1="148" y1="24" x2="148" y2="132" stroke="#9C7A54" strokeWidth="1.3" />
          <path d={curvePath} fill="none" stroke="#C2410C" strokeWidth="2.6" />
          <circle cx={dotX} cy={dotY} r="5" fill="#0F766E" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="255" y="18" textAnchor="middle" fill="#78350F" fontSize="10.5" fontWeight="800">
            p = nRT/V ≈ {pressure.toFixed(2)} atm
          </text>
        </svg>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3">
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Nhiệt độ T</span><span className="tabular-nums font-bold text-[#C2410C]">{tempK} K</span></div>
          <input type="range" min={200} max={500} step={10} value={tempK} onChange={(e) => setTempK(Number(e.target.value))} className="w-full accent-[#C2410C] cursor-pointer" />
        </label>
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Thể tích V</span><span className="tabular-nums font-bold text-[#0F766E]">{volL.toFixed(1)} L</span></div>
          <input type="range" min={2} max={7.5} step={0.5} value={volL} onChange={(e) => setVolL(Number(e.target.value))} className="w-full accent-[#0F766E] cursor-pointer" />
        </label>
      </div>
    </div>
  );
}

/* ---------------- 12. Current Balance (Cân dòng điện) ---------------- */
function MagneticBalanceLab() {
  const [currentA, setCurrentA] = useState(2.0);
  const [fieldT, setFieldT] = useState(0.5);
  const [reversedI, setReversedI] = useState(false);
  const [swappedPoles, setSwappedPoles] = useState(false);
  const [showVectors, setShowVectors] = useState(true);

  const lengthM = 0.1;
  const forceN = currentA * fieldT * lengthM;
  const sign = (reversedI ? -1 : 1) * (swappedPoles ? -1 : 1);
  const deltaMassG = (forceN / 9.8) * 1000 * sign;
  const scaleReading = 120 + deltaMassG;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <ToggleChip active={reversedI} onClick={() => setReversedI((v) => !v)} label="Đảo chiều I" />
        <ToggleChip active={swappedPoles} onClick={() => setSwappedPoles((v) => !v)} label="Đổi cực N/S" />
        <ToggleChip active={showVectors} onClick={() => setShowVectors((v) => !v)} label="Vectơ F, B" />
      </div>
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3">
        <svg viewBox="0 0 380 165" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          {/* Digital scale */}
          <rect x="88" y="114" width="204" height="36" rx="8" fill="#475569" stroke="#1E293B" strokeWidth="2" />
          <rect x="130" y="122" width="120" height="20" rx="4" fill="#0F172A" />
          <text x="190" y="136" textAnchor="middle" fill="#4ADE80" fontSize="12" fontWeight="800" fontFamily="monospace">
            {scaleReading.toFixed(2)} g
          </text>
          {/* U-Magnet poles */}
          <rect x="118" y="54" width="38" height="60" rx="4" fill={swappedPoles ? '#2563EB' : '#DC2626'} />
          <text x="137" y="88" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800">{swappedPoles ? 'S' : 'N'}</text>
          <rect x="224" y="54" width="38" height="60" rx="4" fill={swappedPoles ? '#DC2626' : '#2563EB'} />
          <text x="243" y="88" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800">{swappedPoles ? 'N' : 'S'}</text>
          {/* Wire */}
          <line x1="156" y1="84" x2="224" y2="84" stroke="#B45309" strokeWidth="5" />
          <circle cx="190" cy="84" r="6" fill="#FDE68A" stroke="#78350F" strokeWidth="2" />
          {showVectors && (
            <>
              <line
                x1="190"
                y1="84"
                x2="190"
                y2={sign > 0 ? 112 : 42}
                stroke="#0F766E"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text x="200" y={sign > 0 ? 105 : 48} fill="#0F766E" fontSize="10.5" fontWeight="800">
                F = {forceN.toFixed(2)} N
              </text>
              <line x1="162" y1="68" x2="218" y2="68" stroke="#7C3AED" strokeWidth="2" strokeDasharray="3 3" />
              <text x="190" y="62" textAnchor="middle" fill="#6D28D9" fontSize="9.5" fontWeight="700">B = {fieldT.toFixed(2)} T</text>
            </>
          )}
          <text x="190" y="22" textAnchor="middle" fill="#5B3A1B" fontSize="10.5" fontWeight="800">
            Cân dòng điện · F = B·I·l = {forceN.toFixed(3)} N ({sign > 0 ? 'hướng xuống' : 'hướng lên'})
          </text>
        </svg>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3">
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Cường độ I</span><span className="tabular-nums font-bold text-[#B45309]">{currentA.toFixed(1)} A</span></div>
          <input type="range" min={0.5} max={5} step={0.5} value={currentA} onChange={(e) => setCurrentA(Number(e.target.value))} className="w-full accent-[#B45309] cursor-pointer" />
        </label>
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between"><span>Cảm ứng từ B</span><span className="tabular-nums font-bold text-[#6D28D9]">{fieldT.toFixed(2)} T</span></div>
          <input type="range" min={0.1} max={1.2} step={0.05} value={fieldT} onChange={(e) => setFieldT(Number(e.target.value))} className="w-full accent-[#6D28D9] cursor-pointer" />
        </label>
      </div>
    </div>
  );
}

/* ---------------- 13. Nuclear Decay Lab ---------------- */
function NuclearDecayLab() {
  const [halfLives, setHalfLives] = useState(2);
  const remainPct = 100 * Math.pow(0.5, halfLives);
  const curve = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const k = (i / 40) * 5;
      const x = 36 + (i / 40) * 314;
      const y = 132 - Math.pow(0.5, k) * 98;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);
  const dotX = 36 + (halfLives / 5) * 314;
  const dotY = 132 - Math.pow(0.5, halfLives) * 98;

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] p-3">
        <svg viewBox="0 0 380 155" className="w-full h-auto block rounded-lg bg-[#FAF5EB] border border-[#ECE1CB]">
          <line x1="36" y1="132" x2="355" y2="132" stroke="#9C7A54" strokeWidth="1.3" />
          <line x1="36" y1="24" x2="36" y2="132" stroke="#9C7A54" strokeWidth="1.3" />
          <path d={curve} fill="none" stroke="#7C3AED" strokeWidth="2.8" />
          <circle cx={dotX} cy={dotY} r="5" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="190" y="20" textAnchor="middle" fill="#5B3A1B" fontSize="11" fontWeight="800">
            t = {halfLives}T → Còn lại {remainPct.toFixed(1)}% hạt nhân
          </text>
          <text x="195" y="148" textAnchor="middle" fill="#6B4E2E" fontSize="9.5" fontWeight="600">
            N(t) = N₀ · 2^(−t/T)
          </text>
        </svg>
      </div>
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3 space-y-1">
        <div className="flex justify-between text-xs font-semibold text-[#5B3A1B]">
          <span>Số chu kì bán rã (t / T)</span>
          <span className="tabular-nums font-bold text-[#7C3AED]">{halfLives} T</span>
        </div>
        <input type="range" min={0} max={5} step={0.5} value={halfLives} onChange={(e) => setHalfLives(Number(e.target.value))} className="w-full accent-[#7C3AED] cursor-pointer" />
      </div>
    </div>
  );
}

export function TheoryInteractiveLabPanel({
  chapterId,
  topicId,
  topicTitle,
  topicSummary,
  diagramKind,
  illustration,
  failedImage = false,
  onImageError,
  onZoomIllustration,
}: TheoryInteractiveLabPanelProps) {
  const labKind = useMemo(() => resolveLabKind(topicId, chapterId), [topicId, chapterId]);
  const [viewMode, setViewMode] = useState<'sim' | 'diagram'>('sim');

  useEffect(() => {
    setViewMode('sim');
  }, [topicId, diagramKind]);

  const meta = LAB_META[labKind];
  const LabIcon = meta.icon;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#FEF3C7] border border-[#F5D08A] text-[#B45309] flex items-center justify-center shrink-0">
            <LabIcon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#5B3A1B] truncate">{meta.label}</div>
            <div className="text-[10px] font-semibold text-[#8C6D46]">{meta.badge} · Tách riêng lớp đồ họa &amp; chữ sắc nét</div>
          </div>
        </div>

        {diagramKind && (
          <div className="flex items-center gap-1 rounded-full bg-[#F2E6D0] p-0.5 border border-[#E0CFAF] shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('sim')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                viewMode === 'sim' ? 'bg-[#FFFDF8] text-[#78350F] shadow-2xs' : 'text-[#7C5F3B]'
              }`}
            >
              Mô phỏng
            </button>
            <button
              type="button"
              onClick={() => setViewMode('diagram')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                viewMode === 'diagram' ? 'bg-[#FFFDF8] text-[#78350F] shadow-2xs' : 'text-[#7C5F3B]'
              }`}
            >
              <ArrowLeftRight className="w-3 h-3" />
              Sơ đồ bài
            </button>
          </div>
        )}
      </div>

      {viewMode === 'diagram' && diagramKind ? (
        <div className="rounded-xl border border-[#E6D7BC] bg-white p-2 overflow-x-auto">
          <TheoryDiagram kind={diagramKind} />
        </div>
      ) : (
        <>
          {labKind === 'si_units' && <SiUnitAndSafetyLab />}
          {labKind === 'error_bell' && <ErrorBellLab />}
          {labKind === 'projectile' && <ProjectileLab />}
          {labKind === 'torque_suite' && <TorqueEquilibriumSuite />}
          {labKind === 'energy_ramp' && <EnergyRampLab />}
          {labKind === 'hooke_spring' && <HookeSpringLab />}
          {labKind === 'harmonic_osc' && <HarmonicOscLab />}
          {labKind === 'standing_wave' && <StandingWaveLab />}
          {labKind === 'ohm_circuit' && <OhmCircuitLab />}
          {labKind === 'molecular_fr' && <MolecularFrLab />}
          {labKind === 'gas_pvnrt' && <GasLawsMiniLab />}
          {labKind === 'magnetic_balance' && <MagneticBalanceLab />}
          {labKind === 'nuclear_decay' && <NuclearDecayLab />}
          {labKind === 'schematic' && (
            illustration && !failedImage ? (
              <div className="relative rounded-xl overflow-hidden border border-[#E6D7BC] group">
                <img
                  src={illustration.imageSrc}
                  alt={illustration.alt}
                  referrerPolicy="no-referrer"
                  onError={() => onImageError?.(illustration.imageSrc)}
                  className="w-full h-52 object-cover"
                />
                {onZoomIllustration && (
                  <button
                    type="button"
                    onClick={() =>
                      onZoomIllustration({
                        src: illustration.imageSrc,
                        alt: illustration.alt,
                        title: illustration.captionTitle,
                        subtitle: illustration.captionSubtitle,
                      })
                    }
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/70 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Phóng to</span>
                  </button>
                )}
              </div>
            ) : (
              <TheoryTopicSchematic
                chapterId={chapterId}
                captionTitle={topicTitle}
                captionSubtitle={topicSummary}
              />
            )
          )}
        </>
      )}
    </div>
  );
}
