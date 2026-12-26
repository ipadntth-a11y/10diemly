import {
  Activity,
  ArrowLeftRight,
  Atom,
  BookOpen,
  ClipboardCheck,
  Compass,
  Flame,
  Gauge,
  Image as ImageIcon,
  Magnet,
  Radio,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Waves,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  resolveTheoryInteractiveConfig,
  type InteractiveLabKind,
} from '../data/theoryInteractiveRegistry';
import type { TheoryDiagramKind } from '../data/vatLi12TheoryData';
import type { TopicIllustrationInfo } from '../data/theoryVisualThemes';
import {
  CurrentBalancePaper3D,
  type ForceTargetView,
} from './labs3d/CurrentBalancePaper3D';
import { GasPistonPaper3D } from './labs3d/GasPistonPaper3D';
import { MolecularBoxPaper3D, type MolecularPhase } from './labs3d/MolecularBoxPaper3D';
import { ProjectilePaper3D } from './labs3d/ProjectilePaper3D';
import {
  TorqueEquilibriumPaper3D,
  type TorqueSubMode,
} from './labs3d/TorqueEquilibriumPaper3D';
import { TheoryDiagram } from './TheoryDiagramSvg';
import { TheoryTopicSchematic } from './TheoryTopicSchematic';

interface TheoryInteractiveLabPanelProps {
  chapterId: string;
  topicId: string;
  variantId?: string;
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
  onOpenPractice?: () => void;
}

const LAB_ICONS: Record<InteractiveLabKind, typeof Ruler> = {
  si_units: Ruler,
  error_bell: Activity,
  projectile: Compass,
  torque_suite: RotateCcw,
  energy_ramp: Gauge,
  hooke_spring: SlidersHorizontal,
  harmonic_osc: Waves,
  standing_wave: Radio,
  ohm_circuit: Zap,
  molecular_fr: Atom,
  gas_pvnrt: Flame,
  magnetic_balance: Magnet,
  nuclear_decay: Sparkles,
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
          <div className="flex flex-wrap items-center gap-1.5">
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

/* ---------------- 3. 3D Projectile Trajectory Lab ---------------- */
function ProjectileLab() {
  const [v0, setV0] = useState(20);
  const [angleDeg, setAngleDeg] = useState(45);
  const [showVectors, setShowVectors] = useState(false);

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#6B4E2E]">
          Quỹ đạo ném xiên 3D (g = 10 m/s²)
        </span>
        <ToggleChip
          active={showVectors}
          onClick={() => setShowVectors((v) => !v)}
          label={showVectors ? 'Ẩn vectơ v₀, vₓ' : 'Bảng vectơ'}
        />
      </div>

      <ProjectilePaper3D v0={v0} angleDeg={angleDeg} showVectors={showVectors} />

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

/* ---------------- 4. 3D Torque Disc / Ngẫu lực / Thanh tựa tường ---------------- */
function TorqueEquilibriumSuite() {
  const [mode, setMode] = useState<TorqueSubMode>('disc');
  const [fLeft, setFLeft] = useState(12);
  const [fRight, setFRight] = useState(12);
  const [dLeft, setDLeft] = useState(0.4);
  const [dRight, setDRight] = useState(0.4);
  const [rodAngle, setRodAngle] = useState(55);
  const [mu, setMu] = useState(0.45);
  const [showVectors, setShowVectors] = useState(false);

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <ToggleChip active={mode === 'disc'} onClick={() => setMode('disc')} label="Đĩa Moment" />
          <ToggleChip active={mode === 'couple'} onClick={() => setMode('couple')} label="Ngẫu lực" />
          <ToggleChip active={mode === 'rod'} onClick={() => setMode('rod')} label="Thanh tựa tường" />
        </div>
        <ToggleChip
          active={showVectors}
          onClick={() => setShowVectors((v) => !v)}
          label={showVectors ? 'Ẩn vectơ' : 'Bảng vectơ'}
        />
      </div>

      <TorqueEquilibriumPaper3D
        mode={mode}
        fLeft={fLeft}
        fRight={fRight}
        dLeft={dLeft}
        dRight={dRight}
        rodAngle={rodAngle}
        mu={mu}
        showVectors={showVectors}
      />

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

/* ---------------- 10. 3D Molecular Box (Three.js) + Crisp Floating F(r) Graph ---------------- */
function MolecularFrLab() {
  const [phase, setPhase] = useState<MolecularPhase>('solid');
  const [rRatio, setRRatio] = useState(1.06); // r / r0
  const [showForces, setShowForces] = useState(true);

  const handleSelectPhase = (nextPhase: MolecularPhase) => {
    setPhase(nextPhase);
    if (nextPhase === 'solid') setRRatio(1.04);
    else if (nextPhase === 'liquid') setRRatio(1.38);
    else setRRatio(2.2);
  };

  const handleSliderChange = (nextR: number) => {
    setRRatio(nextR);
    if (nextR < 1.2) {
      if (phase !== 'solid') setPhase('solid');
    } else if (nextR < 1.85) {
      if (phase !== 'liquid') setPhase('liquid');
    } else {
      if (phase !== 'gas') setPhase('gas');
    }
  };

  // Lennard-Jones inspired force curve for crisp UI overlay SVG
  const forceCurve = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const r = 0.85 + (i / 60) * 1.95; // 0.85 -> 2.8
      const rawF = Math.min(2.2, Math.max(-1.4, (1 / Math.pow(r, 7) - 1 / Math.pow(r, 4)) * 6));
      const x = 36 + (i / 60) * 204;
      const y = 78 - rawF * 28;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const currentForce = Math.min(
    2.2,
    Math.max(-1.4, (1 / Math.pow(rRatio, 7) - 1 / Math.pow(rRatio, 4)) * 6)
  );
  const dotX = 36 + ((rRatio - 0.85) / 1.95) * 204;
  const dotY = 78 - currentForce * 28;
  const eqX = 36 + ((1.12 - 0.85) / 1.95) * 204;

  const isBalanced = Math.abs(rRatio - 1.12) < 0.08;
  const forceStateLabel = isBalanced
    ? 'Cân bằng (F_hút = F_đẩy)'
    : currentForce > 0
      ? 'Lực ĐẨY chiếm ưu thế'
      : 'Lực HÚT chiếm ưu thế';
  const forceBadgeCls = isBalanced
    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
    : currentForce > 0
      ? 'bg-rose-50 border-rose-300 text-rose-800'
      : 'bg-sky-50 border-sky-300 text-sky-800';

  const sliderPct = ((rRatio - 0.9) / (2.6 - 0.9)) * 100;

  return (
    <div className="space-y-3">
      {/* Phase toggles + force vector switch */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-full bg-[#F3E6CF] p-0.5 border border-[#DFCCA8]">
          <ToggleChip active={phase === 'solid'} onClick={() => handleSelectPhase('solid')} label="Rắn" />
          <ToggleChip active={phase === 'liquid'} onClick={() => handleSelectPhase('liquid')} label="Lỏng" />
          <ToggleChip active={phase === 'gas'} onClick={() => handleSelectPhase('gas')} label="Khí" />
        </div>
        <ToggleChip
          active={showForces}
          onClick={() => setShowForces((v) => !v)}
          label={showForces ? 'Ẩn vectơ F' : 'Hiện vectơ F'}
        />
      </div>

      {/* Elevated 3D Chamber (Three.js) + Razor-Sharp Separate F(r) Graph UI */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
        <div className="sm:col-span-7 min-w-0">
          <MolecularBoxPaper3D phase={phase} rRatio={rRatio} showForces={showForces} />
        </div>

        {/* Crisp Floating F(r) Graph Card */}
        <div className="sm:col-span-5 min-w-0 rounded-2xl border border-[#E2D0B1] bg-[#FFFDF9] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_10px_24px_-14px_rgba(92,59,23,0.28)] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-extrabold text-[#5B3A1B]">
              Đồ thị lực F(r)
            </span>
            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${forceBadgeCls}`}>
              {isBalanced ? 'Cân bằng' : currentForce > 0 ? 'Đẩy' : 'Hút'}
            </span>
          </div>

          <svg
            viewBox="0 0 256 150"
            className="w-full h-auto block rounded-xl bg-[#FCF7EC] border border-[#ECE0C9]"
            aria-label="Đồ thị lực tương tác phân tử theo khoảng cách F(r)"
          >
            {/* Shaded repulsion & attraction regions */}
            <rect x="36" y="18" width="204" height="60" fill="#FEE2E2" fillOpacity="0.32" />
            <rect x="36" y="78" width="204" height="54" fill="#DBEAFE" fillOpacity="0.32" />

            {/* Axes */}
            <line x1="36" y1="78" x2="244" y2="78" stroke="#8C6D46" strokeWidth="1.4" />
            <line x1="36" y1="16" x2="36" y2="132" stroke="#8C6D46" strokeWidth="1.4" />

            {/* Equilibrium vertical marker r0 */}
            <line x1={eqX} y1="22" x2={eqX} y2="128" stroke="#059669" strokeWidth="1.2" strokeDasharray="3 3" />
            <text x={eqX} y="138" textAnchor="middle" fill="#047857" fontSize="9.5" fontWeight="800">r₀</text>

            {/* Force curve */}
            <path d={forceCurve} fill="none" stroke="#0F766E" strokeWidth="2.6" strokeLinecap="round" />

            {/* Axis & Region annotations */}
            <text x="20" y="24" textAnchor="middle" fill="#5B3A1B" fontSize="9.5" fontWeight="800">F</text>
            <text x="242" y="92" textAnchor="end" fill="#5B3A1B" fontSize="9.5" fontWeight="800">r</text>
            <text x="44" y="30" fill="#B91C1C" fontSize="9" fontWeight="700">F &gt; 0 (Đẩy)</text>
            <text x="44" y="124" fill="#1D4ED8" fontSize="9" fontWeight="700">F &lt; 0 (Hút)</text>

            {/* Live operating point */}
            <line x1={dotX} y1="78" x2={dotX} y2={dotY} stroke="#B45309" strokeWidth="1.2" strokeDasharray="2 2" />
            <circle cx={dotX} cy={dotY} r="5.5" fill={isBalanced ? '#10B981' : currentForce > 0 ? '#DC2626' : '#2563EB'} stroke="#FFFFFF" strokeWidth="2" />
          </svg>

          <div className="text-[10.5px] font-bold text-[#6B4E2E] leading-snug text-center tabular-nums">
            r / r₀ = <span className="text-[#B45309]">{rRatio.toFixed(2)}</span> · {forceStateLabel}
          </div>
        </div>
      </div>

      {/* Gradient Transition Slider Track */}
      <div className="rounded-xl border border-[#E2D0B1] bg-[#FBF6EB] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#5B3A1B]">
          <span>Khoảng cách giữa hai phân tử (r / r₀)</span>
          <span className="px-2 py-0.5 rounded-full bg-white border border-[#E2D0B1] tabular-nums text-[#B45309]">
            {rRatio.toFixed(2)} · {phase === 'solid' ? 'Rắn' : phase === 'liquid' ? 'Lỏng' : 'Khí'}
          </span>
        </div>

        <div className="relative h-7 flex items-center">
          {/* Colorful gradient transition track */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 h-2.5 rounded-full border border-[#D8C3A0]/70 shadow-inner"
            style={{
              background:
                'linear-gradient(90deg, #DC2626 0%, #F59E0B 14%, #10B981 24%, #0D9488 52%, #2563EB 84%, #EA580C 100%)',
            }}
          />
          <input
            type="range"
            min={0.9}
            max={2.6}
            step={0.02}
            value={rRatio}
            onChange={(e) => handleSliderChange(Number(e.target.value))}
            aria-label="Thanh trượt khoảng cách giữa hai phân tử"
            className="relative z-10 w-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-[#78350F] [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-[#78350F] [&::-moz-range-thumb]:shadow-md"
          />
          {/* Subtle equilibrium pip indicator */}
          <div
            aria-hidden="true"
            style={{ left: `${((1.12 - 0.9) / (2.6 - 0.9)) * 100}%` }}
            className="pointer-events-none absolute top-0 w-0.5 h-2 rounded-full bg-emerald-700 -translate-x-1/2"
          />
          <span
            aria-hidden="true"
            style={{ left: `${sliderPct}%` }}
            className="sr-only"
          />
        </div>

        <div className="flex items-center justify-between text-[10px] font-bold">
          <span className="text-rose-700">Đẩy mạnh (Rắn)</span>
          <span className="text-emerald-700">r₀ cân bằng</span>
          <span className="text-sky-700">Hút (Lỏng)</span>
          <span className="text-orange-700">Tách xa (Khí)</span>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 11. 3D Gas Laws pV = nRT Lab + Crisp 2D p-V Curve ---------------- */
function GasLawsMiniLab() {
  const [tempK, setTempK] = useState(300);
  const [volL, setVolL] = useState(4);
  const [showVectorLegend, setShowVectorLegend] = useState(false);
  const pressure = (1 * 0.082 * tempK) / volL; // atm

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const v = 1.5 + (i / 40) * 6.5;
      const p = Math.min(20, (1 * 0.082 * tempK) / v);
      const x = 34 + ((v - 1.5) / 6.5) * 204;
      const y = 130 - (p / 20) * 102;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [tempK]);

  const dotX = 34 + ((volL - 1.5) / 6.5) * 204;
  const dotY = 130 - (Math.min(20, pressure) / 20) * 102;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#6B4E2E]">
          Bình pít-tông 3D &amp; Đường đẳng nhiệt p–V
        </span>
        <ToggleChip
          active={showVectorLegend}
          onClick={() => setShowVectorLegend((v) => !v)}
          label={showVectorLegend ? 'Ẩn chú thích' : 'Bảng vectơ'}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
        <div className="sm:col-span-7 min-w-0">
          <GasPistonPaper3D
            tempK={tempK}
            volL={volL}
            pressureAtm={pressure}
            showVectorLegend={showVectorLegend}
          />
        </div>
        <div className="sm:col-span-5 min-w-0 rounded-2xl border border-[#E2D0B1] bg-[#FFFDF9] p-3 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-extrabold text-[#5B3A1B]">
              Đồ thị p–V (T = {tempK} K)
            </span>
            <span className="px-2 py-0.5 rounded-full border border-amber-200 bg-amber-50 text-[10px] font-bold text-amber-800 tabular-nums">
              {pressure.toFixed(2)} atm
            </span>
          </div>
          <svg viewBox="0 0 256 150" className="w-full h-auto block rounded-xl bg-[#FCF7EC] border border-[#ECE0C9]">
            <line x1="34" y1="130" x2="242" y2="130" stroke="#8C6D46" strokeWidth="1.4" />
            <line x1="34" y1="20" x2="34" y2="130" stroke="#8C6D46" strokeWidth="1.4" />
            <path d={curvePath} fill="none" stroke="#C2410C" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx={dotX} cy={dotY} r="5.5" fill="#0F766E" stroke="#FFFFFF" strokeWidth="2" />
            <text x="18" y="24" textAnchor="middle" fill="#5B3A1B" fontSize="9.5" fontWeight="800">p</text>
            <text x="240" y="143" textAnchor="end" fill="#5B3A1B" fontSize="9.5" fontWeight="800">V (L)</text>
          </svg>
          <div className="text-[10.5px] font-bold text-[#6B4E2E] text-center tabular-nums">
            p·V = nRT ≈ {(pressure * volL).toFixed(1)} atm·L
          </div>
        </div>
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

/* ---------------- 12. 3D Current Balance (Cân dòng điện) ---------------- */
function MagneticBalanceLab({ initialFocus }: { initialFocus?: string }) {
  const [magnetOn, setMagnetOn] = useState(true);
  const [currentOn, setCurrentOn] = useState(true);
  const [reversedI, setReversedI] = useState(false);
  const [forceTarget, setForceTarget] = useState<ForceTargetView>('wire');
  const [showVectorLegend, setShowVectorLegend] = useState(() => initialFocus === 'field');
  const [currentA, setCurrentA] = useState(2.5);
  const [fieldT, setFieldT] = useState(0.5);

  const lengthM = 0.1;
  const forceN = magnetOn && currentOn ? currentA * fieldT * lengthM : 0;
  const magnetReactionSign = reversedI ? 1 : -1;
  const deltaMassG = magnetOn && currentOn ? ((forceN / 9.8) * 1000) * (-magnetReactionSign) : 0;
  const scaleReading = Math.max(0, (magnetOn ? 120 : 0) + deltaMassG);

  return (
    <div className="space-y-3 min-w-0">
      {/* Independent apparatus switches + Force target view mode */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <ToggleChip
            active={magnetOn}
            onClick={() => setMagnetOn((v) => !v)}
            label={magnetOn ? 'Nam châm: BẬT' : 'Nam châm: TẮT'}
          />
          <ToggleChip
            active={currentOn}
            onClick={() => setCurrentOn((v) => !v)}
            label={currentOn ? 'Dòng điện: BẬT' : 'Dòng điện: TẮT'}
          />
          <ToggleChip
            active={reversedI}
            onClick={() => setReversedI((v) => !v)}
            label={reversedI ? 'Chiều I: Đảo (−)' : 'Chiều I: Thuận (+)'}
          />
        </div>
        <ToggleChip
          active={showVectorLegend}
          onClick={() => setShowVectorLegend((v) => !v)}
          label={showVectorLegend ? 'Ẩn bảng vectơ' : 'Bảng vectơ'}
        />
      </div>

      {/* View Mode Selector: Lực lên dòng điện vs Lực lên nam châm */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] px-3 py-2">
        <span className="text-[11px] font-bold text-[#5B3A1B]">
          Chế độ xem lực:
        </span>
        <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#F2E6D0] p-0.5 border border-[#DFCCA8]">
          <button
            type="button"
            onClick={() => setForceTarget('wire')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
              forceTarget === 'wire'
                ? 'bg-[#0F766E] text-white shadow-2xs'
                : 'text-[#6B4E2E] hover:text-[#3E240D]'
            }`}
          >
            Lực từ lên dòng điện
          </button>
          <button
            type="button"
            onClick={() => setForceTarget('magnet')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
              forceTarget === 'magnet'
                ? 'bg-[#E11D48] text-white shadow-2xs'
                : 'text-[#6B4E2E] hover:text-[#3E240D]'
            }`}
          >
            Phản lực từ lên nam châm
          </button>
        </div>
      </div>

      {/* Separate 3D WebGL Canvas */}
      <CurrentBalancePaper3D
        magnetOn={magnetOn}
        currentOn={currentOn}
        reversedI={reversedI}
        currentA={currentA}
        fieldT={fieldT}
        forceTarget={forceTarget}
        showVectorLegend={showVectorLegend}
      />

      {/* Crisp 2D Summary Strip + Sliders */}
      <div className="rounded-xl border border-[#E6D7BC] bg-[#FFFDF9] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#4A2611] tabular-nums">
          Cân điện tử: <span className="text-emerald-700 font-extrabold font-mono">{scaleReading.toFixed(2)} g</span>
        </span>
        <span className="font-semibold text-[#6B4E2E] tabular-nums">
          F = B·I·l = {(forceN * 1000).toFixed(1)} mN (l = 0,10 m)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E6D7BC] bg-[#FBF6EB] p-3">
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between">
            <span>Cường độ I</span>
            <span className="tabular-nums font-bold text-[#B45309]">
              {currentOn ? `${currentA.toFixed(1)} A` : '0.0 A (Ngắt)'}
            </span>
          </div>
          <input type="range" min={0.5} max={5} step={0.5} value={currentA} onChange={(e) => setCurrentA(Number(e.target.value))} className="w-full accent-[#B45309] cursor-pointer" />
        </label>
        <label className="space-y-1 text-xs font-semibold text-[#5B3A1B]">
          <div className="flex justify-between">
            <span>Cảm ứng từ B</span>
            <span className="tabular-nums font-bold text-[#6D28D9]">
              {magnetOn ? `${fieldT.toFixed(2)} T` : '0.00 T (Tắt)'}
            </span>
          </div>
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
    <div className="space-y-3 min-w-0">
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
  variantId,
  topicTitle,
  topicSummary,
  diagramKind,
  illustration,
  failedImage = false,
  onZoomIllustration,
  onOpenPractice,
}: TheoryInteractiveLabPanelProps) {
  const config = useMemo(
    () => resolveTheoryInteractiveConfig(topicId, variantId),
    [topicId, variantId]
  );
  const [viewMode, setViewMode] = useState<'sim' | 'diagram'>('sim');
  const [showInlinePreview, setShowInlinePreview] = useState(false);

  useEffect(() => {
    setViewMode('sim');
    setShowInlinePreview(false);
  }, [topicId, variantId, diagramKind]);

  const handleViewArticleImage = () => {
    if (illustration && !failedImage && onZoomIllustration) {
      onZoomIllustration({
        src: illustration.imageSrc,
        alt: illustration.alt,
        title: illustration.captionTitle,
        subtitle: illustration.captionSubtitle,
      });
      return;
    }
    if (diagramKind) {
      setViewMode('diagram');
      return;
    }
    setShowInlinePreview((v) => !v);
  };

  // Explicit unmapped state: strictly NO silent fallback to another lesson's simulation
  if (!config) {
    return (
      <div className="space-y-3 min-w-0">
        {viewMode === 'diagram' && diagramKind ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#5B3A1B]">
                Sơ đồ minh họa kiến thức
              </span>
              <button
                type="button"
                onClick={() => setViewMode('sim')}
                className="px-2.5 py-1 rounded-full bg-[#F5E7CE] border border-[#DEC9A5] text-[11px] font-bold text-[#5B3A1B] cursor-pointer"
              >
                Quay lại
              </button>
            </div>
            <div className="rounded-xl border border-[#E6D7BC] bg-white p-2 overflow-x-hidden">
              <TheoryDiagram kind={diagramKind} />
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#D9C39D] bg-[#FAF4E8] p-5 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-[#FEF3C7] border border-[#F5D08A] text-[#B45309] flex items-center justify-center mx-auto">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-extrabold text-[#4A2611]">
                Đang cập nhật mô phỏng tương tác cho mục này
              </div>
              <p className="text-xs text-[#6B4E2E] max-w-md mx-auto leading-relaxed">
                Nội dung <strong>&ldquo;{topicTitle}&rdquo;</strong> không dùng chéo mô phỏng của bài khác để đảm bảo chính xác kiến thức. Bạn có thể xem minh họa bài hoặc luyện tập ngay bên dưới.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleViewArticleImage}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#DFCFAF] hover:bg-[#FFFDF8] text-xs font-bold text-[#5B3A1B] shadow-2xs cursor-pointer transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#B45309]" />
                <span>Xem ảnh bài</span>
              </button>
              {onOpenPractice && (
                <button
                  type="button"
                  onClick={onOpenPractice}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B45309] hover:bg-[#92400E] text-white text-xs font-extrabold shadow-2xs cursor-pointer transition-colors"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Luyện tập ngay</span>
                </button>
              )}
            </div>

            {showInlinePreview && (
              <div className="pt-2 text-left">
                <TheoryTopicSchematic
                  chapterId={chapterId}
                  captionTitle={topicTitle}
                  captionSubtitle={topicSummary}
                />
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const LabIcon = LAB_ICONS[config.kind];

  return (
    <div className="space-y-3 min-w-0 overflow-x-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#FEF3C7] border border-[#F5D08A] text-[#B45309] flex items-center justify-center shrink-0">
            <LabIcon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#5B3A1B] truncate">{config.title}</div>
            <div className="text-[10px] font-semibold text-[#8C6D46] flex flex-wrap items-center gap-1.5">
              <span
                className={`px-1.5 py-0.2 rounded border text-[9.5px] font-bold ${
                  config.mode === '3d'
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-sky-50 border-sky-200 text-sky-800'
                }`}
              >
                {config.mode === '3d' ? 'Chế độ 3D' : 'Chế độ 2D'}
              </span>
              <span>{config.badge}</span>
            </div>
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
        <div className="rounded-xl border border-[#E6D7BC] bg-white p-2 overflow-x-hidden">
          <TheoryDiagram kind={diagramKind} />
        </div>
      ) : (
        <div key={`${config.lessonId}_${config.variantId}`} className="min-w-0">
          {config.kind === 'si_units' && <SiUnitAndSafetyLab />}
          {config.kind === 'error_bell' && <ErrorBellLab />}
          {config.kind === 'projectile' && <ProjectileLab />}
          {config.kind === 'torque_suite' && <TorqueEquilibriumSuite />}
          {config.kind === 'energy_ramp' && <EnergyRampLab />}
          {config.kind === 'hooke_spring' && <HookeSpringLab />}
          {config.kind === 'harmonic_osc' && <HarmonicOscLab />}
          {config.kind === 'standing_wave' && <StandingWaveLab />}
          {config.kind === 'ohm_circuit' && <OhmCircuitLab />}
          {config.kind === 'molecular_fr' && <MolecularFrLab />}
          {config.kind === 'gas_pvnrt' && <GasLawsMiniLab />}
          {config.kind === 'magnetic_balance' && (
            <MagneticBalanceLab initialFocus={config.initialFocus} />
          )}
          {config.kind === 'nuclear_decay' && <NuclearDecayLab />}
        </div>
      )}
    </div>
  );
}
