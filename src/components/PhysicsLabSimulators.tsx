import {
  Activity,
  ClipboardPlus,
  Flame,
  Gauge,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

export type LabSimId =
  | 'specific_heat'
  | 'latent_fusion'
  | 'latent_vapor'
  | 'internal_energy'
  | 'gas_laws';

export const LAB_SIM_META: Array<{
  id: LabSimId;
  shortTitle: string;
  title: string;
  tag: string;
  formulaLabel: string;
  goal: string;
}> = [
  {
    id: 'specific_heat',
    shortTitle: 'Mô phỏng 2 · Nhiệt dung riêng',
    title: 'Mô phỏng 2: Đo nhiệt dung riêng của nước',
    tag: 'Vật lí 12 · Vật lí nhiệt',
    formulaLabel: 'c = P·Δt / (m·ΔT)',
    goal: 'Khảo sát sự tăng nhiệt độ của nước theo thời gian khi đun bằng dây điện trở, ghi bảng số liệu và tính nhiệt dung riêng c.',
  },
  {
    id: 'latent_fusion',
    shortTitle: 'Mô phỏng 3 · Nhiệt nóng chảy riêng',
    title: 'Mô phỏng 3: Đo nhiệt nóng chảy riêng của nước đá',
    tag: 'Vật lí 12 · Vật lí nhiệt',
    formulaLabel: 'λ = P·Δt / Δm',
    goal: 'Quan sát giai đoạn đẳng nhiệt 0 °C khi đá tan và phương pháp hai phễu A/B bù trừ nhiệt lượng từ môi trường.',
  },
  {
    id: 'latent_vapor',
    shortTitle: 'Mô phỏng 4 · Nhiệt hoá hơi riêng',
    title: 'Mô phỏng 4: Đo nhiệt hoá hơi riêng của nước',
    tag: 'Vật lí 12 · Vật lí nhiệt',
    formulaLabel: 'L = P·(τQ − τP) / (mP − mQ)',
    goal: 'Đo độ giảm khối lượng nước trên cân điện tử khi nước đang sôi ở 100 °C để xác định nhiệt hoá hơi riêng L.',
  },
  {
    id: 'internal_energy',
    shortTitle: 'Mô phỏng 5 · Nội năng & Nút bấc',
    title: 'Mô phỏng 5: Biến thiên nội năng & Định luật I NĐLH',
    tag: 'Vật lí 12 · Định luật I Nhiệt động lực học',
    formulaLabel: 'ΔU = Q + A',
    goal: 'Hơ nóng ống nghiệm kín bằng đèn cồn để quan sát động năng phân tử tăng và áp suất khí đẩy bật nút bấc.',
  },
  {
    id: 'gas_laws',
    shortTitle: 'Mô phỏng 6 · Định luật Boyle & Charles',
    title: 'Mô phỏng 6: Kiểm chứng Định luật Boyle & Charles',
    tag: 'Vật lí 12 · Khí lí tưởng',
    formulaLabel: 'p·V = const (Đẳng nhiệt) · V/T = const (Đẳng áp)',
    goal: 'Thay đổi thể tích hoặc nhiệt độ xi-lanh pít-tông để vẽ trực tiếp đường đẳng nhiệt và đường đẳng áp.',
  },
];

/* -------------------------------------------------------------------------- */
/* SIM 1: ĐO NHIỆT DUNG RIÊNG CỦA NƯỚC                                        */
/* -------------------------------------------------------------------------- */
function SpecificHeatSim() {
  const [massGrams, setMassGrams] = useState(150);
  const [powerW, setPowerW] = useState(24);
  const [initTemp, setInitTemp] = useState(27);
  const [heatLossEnabled, setHeatLossEnabled] = useState(true);
  const [stirring, setStirring] = useState(true);
  const [speedMult, setSpeedMult] = useState<1 | 10 | 30>(10);
  const [running, setRunning] = useState(false);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [tempC, setTempC] = useState(27);
  const [history, setHistory] = useState<Array<{ t: number; temp: number }>>([
    { t: 0, temp: 27 },
  ]);
  const [records, setRecords] = useState<
    Array<{ idx: number; t: number; temp: number; power: number }>
  >([]);

  const lastTickRef = useRef<number>(performance.now());

  const resetSim = (newInitTemp = initTemp) => {
    setRunning(false);
    setElapsedSec(0);
    setTempC(newInitTemp);
    setHistory([{ t: 0, temp: newInitTemp }]);
    setRecords([]);
  };

  useEffect(() => {
    if (!running) return;
    lastTickRef.current = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dtReal = Math.min((now - lastTickRef.current) / 1000, 0.15);
      lastTickRef.current = now;
      const dtSim = dtReal * speedMult;

      setElapsedSec((prevT) => {
        const nextT = prevT + dtSim;
        const mKg = massGrams / 1000;
        const cTrue = 4180;
        const efficiency = heatLossEnabled ? 0.92 : 1.0;
        const stirFactor = stirring ? 1.0 : 0.85;
        const dTemp = (powerW * efficiency * stirFactor * dtSim) / (mKg * cTrue);

        setTempC((prevTemp) => {
          const nextTemp = Math.min(99.5, prevTemp + dTemp);
          setHistory((prevHist) => {
            const last = prevHist[prevHist.length - 1];
            if (!last || nextT - last.t >= 12) {
              return [...prevHist.slice(-60), { t: nextT, temp: nextTemp }];
            }
            return prevHist;
          });
          return nextTemp;
        });
        return nextT;
      });
    }, 60);

    return () => window.clearInterval(timer);
  }, [running, speedMult, massGrams, powerW, heatLossEnabled, stirring]);

  const handleLogPoint = () => {
    setRecords((prev) => [
      ...prev,
      {
        idx: prev.length + 1,
        t: Math.round(elapsedSec),
        temp: Number(tempC.toFixed(2)),
        power: powerW,
      },
    ]);
  };

  const measuredC = useMemo(() => {
    if (records.length < 2) return null;
    const first = records[0];
    const last = records[records.length - 1];
    const dt = last.t - first.t;
    const dTemp = last.temp - first.temp;
    if (dt <= 0 || dTemp <= 0.05) return null;
    const avgP = records.reduce((s, r) => s + r.power, 0) / records.length;
    return (avgP * dt) / ((massGrams / 1000) * dTemp);
  }, [records, massGrams]);

  // SVG chart coordinates
  const chartGeom = useMemo(() => {
    const w = 340;
    const h = 145;
    const padL = 34;
    const padR = 14;
    const padT = 14;
    const padB = 24;
    const maxT = Math.max(180, Math.ceil((elapsedSec + 20) / 60) * 60);
    const minY = Math.floor(initTemp / 5) * 5;
    const maxY = Math.max(minY + 15, Math.ceil((tempC + 2) / 5) * 5);

    const pts = history.map((p) => {
      const x = padL + (p.t / maxT) * (w - padL - padR);
      const y = padT + (1 - (p.temp - minY) / (maxY - minY)) * (h - padT - padB);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return { w, h, padL, padR, padT, padB, maxT, minY, maxY, pts: pts.join(' ') };
  }, [history, elapsedSec, initTemp, tempC]);

  const coilGlow = running ? Math.min(1, powerW / 40) : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left Interactive Lab Stage */}
      <div className="xl:col-span-7 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-4 space-y-3">
          {/* Live Readout Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Oát kế (P)</div>
              <div className="font-mono text-base font-bold text-amber-700 tabular-nums">
                {running ? `${powerW.toFixed(1)} W` : '0.0 W'}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Thời gian đun (t)</div>
              <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                {Math.round(elapsedSec)} s
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Nhiệt kế điện tử</div>
              <div className="font-mono text-base font-bold text-rose-700 tabular-nums">
                {tempC.toFixed(2)} °C
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Cân điện tử (m)</div>
              <div className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                {massGrams.toFixed(1)} g
              </div>
            </div>
          </div>

          {/* Interactive SVG Bench */}
          <svg
            viewBox="0 0 640 285"
            className="w-full h-auto rounded-xl border border-slate-200/80 bg-[#F8FAFC]"
            role="img"
            aria-label="Mô phỏng bộ thí nghiệm đo nhiệt dung riêng của nước"
          >
            {/* Lab bench */}
            <rect x="0" y="248" width="640" height="37" fill="#E2E8F0" />
            <line x1="0" y1="248" x2="640" y2="248" stroke="#94A3B8" strokeWidth="2" />

            {/* (1) Power Supply */}
            <g transform="translate(26, 128)">
              <rect x="0" y="0" width="136" height="120" rx="10" fill="#F1F5F9" stroke="#475569" strokeWidth="2" />
              <rect x="12" y="14" width="112" height="22" rx="4" fill="#0F172A" />
              <text x="68" y="29" textAnchor="middle" fill="#38BDF8" fontSize="11" fontFamily="monospace" fontWeight="bold">
                AC-DC {powerW}W
              </text>
              <circle cx="44" cy="70" r="18" fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
              <line
                x1="44"
                y1="70"
                x2={44 + Math.cos(((powerW - 10) / 40) * 2.4 - 2.1) * 14}
                y2={70 + Math.sin(((powerW - 10) / 40) * 2.4 - 2.1) * 14}
                stroke="#0F172A"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="102" cy="68" r="8" fill={running ? '#10B981' : '#EF4444'} />
              <text x="102" y="88" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="600">
                {running ? 'BẬT' : 'TẮT'}
              </text>
              <text x="68" y="110" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="bold">
                (1) Biến áp nguồn
              </text>
            </g>

            {/* (2) Wattmeter */}
            <g transform="translate(186, 152)">
              <rect x="0" y="0" width="122" height="96" rx="10" fill="#FFFBEB" stroke="#B45309" strokeWidth="2" />
              <rect x="12" y="12" width="98" height="36" rx="5" fill="#1E293B" />
              <text x="61" y="27" textAnchor="middle" fill="#FBBF24" fontSize="11" fontFamily="monospace" fontWeight="bold">
                {running ? `${powerW.toFixed(1)} W` : '0.0 W'}
              </text>
              <text x="61" y="42" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="monospace">
                t = {Math.round(elapsedSec)} s
              </text>
              <text x="61" y="84" textAnchor="middle" fill="#92400E" fontSize="10" fontWeight="bold">
                (2) Oát kế &amp; t
              </text>
            </g>

            {/* Connecting wires */}
            <path d="M 162 204 C 174 204, 174 204, 186 204" fill="none" stroke="#DC2626" strokeWidth="3" />
            <path d="M 308 190 C 365 190, 365 100, 412 100" fill="none" stroke="#DC2626" strokeWidth="2.5" />
            <path d="M 308 212 C 378 212, 378 100, 488 100" fill="none" stroke="#2563EB" strokeWidth="2.5" />

            {/* (5) Electronic Scale under calorimeter */}
            <g transform="translate(364, 224)">
              <rect x="0" y="0" width="172" height="24" rx="6" fill="#CBD5E1" stroke="#475569" strokeWidth="1.8" />
              <rect x="46" y="4" width="80" height="16" rx="3" fill="#0F172A" />
              <text x="86" y="15.5" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace" fontWeight="bold">
                {massGrams.toFixed(1)} g
              </text>
            </g>

            {/* (4) Calorimeter cutaway */}
            <g transform="translate(378, 86)">
              {/* Foam outer shell */}
              <rect x="0" y="16" width="144" height="122" rx="12" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
              {/* Inner cup */}
              <rect x="14" y="22" width="116" height="106" rx="6" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
              {/* Water level scales softly with mass */}
              <rect
                x="15"
                y={Math.max(36, 95 - (massGrams / 300) * 52)}
                width="114"
                height={127 - Math.max(36, 95 - (massGrams / 300) * 52)}
                rx="4"
                fill={tempC > 60 ? '#FCA5A5' : '#38BDF8'}
                fillOpacity="0.45"
              />
              {/* Heating resistor coil */}
              <path
                d="M 34 14 L 34 108 L 46 98 L 58 112 L 70 98 L 82 112 L 94 98 L 106 108 L 106 14"
                fill="none"
                stroke={coilGlow > 0 ? '#EA580C' : '#475569'}
                strokeWidth={running ? 3.5 : 2.5}
              />
              {running && (
                <>
                  <circle cx="52" cy="86" r="2.5" fill="#FFFFFF" fillOpacity="0.8">
                    <animate attributeName="cy" values="98;56" dur="1.1s" repeatCount="indefinite" />
                  </circle>
                  <circle cx="78" cy="78" r="2" fill="#FFFFFF" fillOpacity="0.8">
                    <animate attributeName="cy" values="96;52" dur="0.9s" repeatCount="indefinite" />
                  </circle>
                </>
              )}
              {/* Lid */}
              <rect x="-4" y="8" width="152" height="14" rx="4" fill="#334155" />

              {/* Stirrer rod */}
              <g>
                <line x1="102" y1="-16" x2="102" y2="96" stroke="#0F172A" strokeWidth="2.5" />
                <ellipse cx="102" cy="96" rx="14" ry="4" fill="none" stroke="#0F172A" strokeWidth="2" />
                {running && stirring && (
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    values="0,0; 0,-10; 0,0"
                    dur="0.7s"
                    repeatCount="indefinite"
                  />
                )}
              </g>

              {/* (3) Digital Thermometer */}
              <line x1="46" y1="-26" x2="46" y2="92" stroke="#0F172A" strokeWidth="3" />
              <rect x="20" y="-66" width="62" height="42" rx="6" fill="#0F172A" stroke="#64748B" strokeWidth="1.5" />
              <text x="51" y="-42" textAnchor="middle" fill="#FB7185" fontSize="12" fontFamily="monospace" fontWeight="bold">
                {tempC.toFixed(1)}°C
              </text>
              <text x="51" y="-30" textAnchor="middle" fill="#94A3B8" fontSize="8">
                (3) Nhiệt kế
              </text>

              <text x="72" y="154" textAnchor="middle" fill="#854D0E" fontSize="10" fontWeight="bold">
                (4) Nhiệt lượng kế · (5) Cân
              </text>
            </g>

            {/* Heat loss visual arrows if enabled */}
            {running && heatLossEnabled && (
              <g fill="none" stroke="#F97316" strokeWidth="1.6" strokeDasharray="3 2" opacity="0.8">
                <path d="M 526 140 Q 550 132 560 118" />
                <path d="M 372 150 Q 350 142 340 128" />
                <text x="546" y="112" fill="#C2410C" fontSize="9" fontWeight="bold" stroke="none">
                  Hao phí ~8%
                </text>
              </g>
            )}
          </svg>

          {/* Live T-t Graph */}
          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-rose-600" />
                Đồ thị thời gian thực T(°C) theo t(s)
              </span>
              <span className="text-[11px] text-slate-500 tabular-nums">
                Độ dốc ΔT/Δt = {(powerW * (heatLossEnabled ? 0.92 : 1) / ((massGrams / 1000) * 4180)).toFixed(4)} °C/s
              </span>
            </div>
            <svg viewBox={`0 0 ${chartGeom.w} ${chartGeom.h}`} className="w-full h-36">
              <line
                x1={chartGeom.padL}
                y1={chartGeom.padT}
                x2={chartGeom.padL}
                y2={chartGeom.h - chartGeom.padB}
                stroke="#64748B"
                strokeWidth="1.5"
              />
              <line
                x1={chartGeom.padL}
                y1={chartGeom.h - chartGeom.padB}
                x2={chartGeom.w - chartGeom.padR}
                y2={chartGeom.h - chartGeom.padB}
                stroke="#64748B"
                strokeWidth="1.5"
              />
              <text x={chartGeom.padL - 5} y={chartGeom.padT + 4} textAnchor="end" fontSize="9" fill="#475569">
                {chartGeom.maxY}°
              </text>
              <text
                x={chartGeom.padL - 5}
                y={chartGeom.h - chartGeom.padB}
                textAnchor="end"
                fontSize="9"
                fill="#475569"
              >
                {chartGeom.minY}°
              </text>
              <text
                x={chartGeom.w - chartGeom.padR}
                y={chartGeom.h - 6}
                textAnchor="end"
                fontSize="9"
                fill="#475569"
              >
                t = {chartGeom.maxT}s
              </text>
              {history.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#E11D48"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  points={chartGeom.pts}
                />
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Right Control & Concept Deck */}
      <div className="xl:col-span-5 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                running
                  ? 'bg-amber-600 text-white hover:bg-amber-700'
                  : 'bg-[#0F4C3F] text-white hover:bg-[#0A362C]'
              }`}
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? 'Tạm dừng nguồn' : 'Bật nguồn điện'}</span>
            </button>

            <button
              type="button"
              onClick={handleLogPoint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-300 bg-sky-50 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
            >
              <ClipboardPlus className="w-3.5 h-3.5" />
              <span>Ghi số liệu</span>
            </button>

            <button
              type="button"
              onClick={() => resetSim(initTemp)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-800 tabular-nums">
                <span>Khối lượng nước m</span>
                <span>{massGrams} g ({(massGrams / 1000).toFixed(3)} kg)</span>
              </div>
              <input
                type="range"
                min={100}
                max={300}
                step={10}
                disabled={running || elapsedSec > 0}
                value={massGrams}
                onChange={(e) => setMassGrams(Number(e.target.value))}
                className="w-full accent-[#0F4C3F]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-800 tabular-nums">
                <span>Công suất dây điện trở P = U·I</span>
                <span>{powerW} W</span>
              </div>
              <input
                type="range"
                min={10}
                max={50}
                step={2}
                value={powerW}
                onChange={(e) => setPowerW(Number(e.target.value))}
                className="w-full accent-amber-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-800 tabular-nums">
                <span>Nhiệt độ ban đầu T₀</span>
                <span>{initTemp} °C</span>
              </div>
              <input
                type="range"
                min={20}
                max={65}
                step={1}
                disabled={running || elapsedSec > 0}
                value={initTemp}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setInitTemp(val);
                  resetSim(val);
                }}
                className="w-full accent-rose-600"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={stirring}
                  onChange={(e) => setStirring(e.target.checked)}
                  className="rounded accent-[#0F4C3F]"
                />
                <span>Khuấy đều liên tục</span>
              </label>

              <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={heatLossEnabled}
                  onChange={(e) => setHeatLossEnabled(e.target.checked)}
                  className="rounded accent-amber-600"
                />
                <span>Có hao phí nhiệt (8%)</span>
              </label>
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
              <span className="font-semibold text-slate-700">Tốc độ mô phỏng:</span>
              <div className="flex gap-1.5">
                {([1, 10, 30] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeedMult(s)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      speedMult === s
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recorded Data & Computed Result */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900">Bảng số liệu thực hành ({records.length} lần ghi)</span>
            {records.length > 0 && (
              <button
                type="button"
                onClick={() => setRecords([])}
                className="text-[11px] text-rose-700 hover:underline cursor-pointer"
              >
                Xóa bảng
              </button>
            )}
          </div>

          {records.length === 0 ? (
            <p className="text-xs text-slate-500">
              Bấm <strong>Bật nguồn điện</strong> rồi bấm <strong>Ghi số liệu</strong> ít nhất 2 thời điểm để máy tính tự động tính nhiệt dung riêng $c$.
            </p>
          ) : (
            <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-2.5 py-1.5">Lần</th>
                    <th className="px-2.5 py-1.5">t (s)</th>
                    <th className="px-2.5 py-1.5">T (°C)</th>
                    <th className="px-2.5 py-1.5">P (W)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {records.map((r) => (
                    <tr key={r.idx}>
                      <td className="px-2.5 py-1.5 font-semibold">{r.idx}</td>
                      <td className="px-2.5 py-1.5">{r.t}</td>
                      <td className="px-2.5 py-1.5">{r.temp.toFixed(2)}</td>
                      <td className="px-2.5 py-1.5">{r.power}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {measuredC !== null && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1 text-emerald-950">
              <div className="font-bold">
                Kết quả tính được: c = {Math.round(measuredC)} J/(kg.K)
              </div>
              <div className="text-[11px] leading-relaxed">
                Giá trị chuẩn: 4180 J/(kg.K) (sai lệch{' '}
                {(((measuredC - 4180) / 4180) * 100).toFixed(1)}%).{' '}
                {heatLossEnabled
                  ? 'Do bỏ qua hao phí nhiệt ra vỏ bình và môi trường nên giá trị c đo được lớn hơn thực tế.'
                  : 'Khi không có hao phí, kết quả gần như trùng khớp lí thuyết.'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SIM 2: ĐO NHIỆT NÓNG CHẢY RIÊNG CỦA NƯỚC ĐÁ                                */
/* -------------------------------------------------------------------------- */
function LatentFusionSim() {
  const [mode, setMode] = useState<'calorimeter' | 'two_funnels'>('calorimeter');
  const [powerW, setPowerW] = useState(24);
  const [iceGrams, setIceGrams] = useState(25);
  const [speedMult, setSpeedMult] = useState<1 | 10 | 30>(10);
  const [running, setRunning] = useState(false);

  // State for Calorimeter mode
  const [elapsedSec, setElapsedSec] = useState(0);
  const [tempC, setTempC] = useState(-5);
  const [meltedGrams, setMeltedGrams] = useState(0);
  const [history, setHistory] = useState<Array<{ t: number; temp: number }>>([
    { t: 0, temp: -5 },
  ]);

  // State for Two Funnels mode
  const [cupA, setCupA] = useState(0);
  const [cupB, setCupB] = useState(0);

  const lastTickRef = useRef(performance.now());

  const resetSim = () => {
    setRunning(false);
    setElapsedSec(0);
    setTempC(-5);
    setMeltedGrams(0);
    setHistory([{ t: 0, temp: -5 }]);
    setCupA(0);
    setCupB(0);
  };

  useEffect(() => {
    if (!running) return;
    lastTickRef.current = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dtReal = Math.min((now - lastTickRef.current) / 1000, 0.15);
      lastTickRef.current = now;
      const dtSim = dtReal * speedMult;

      setElapsedSec((prev) => {
        const nextT = prev + dtSim;

        if (mode === 'calorimeter') {
          const mKg = iceGrams / 1000;
          const qStep = powerW * dtSim;
          const cIce = 2100;
          const lambdaIce = 334000;
          const cWater = 4200;

          setTempC((prevTemp) => {
            if (prevTemp < 0) {
              const qToZero = mKg * cIce * (0 - prevTemp);
              if (qStep < qToZero) {
                const nt = prevTemp + qStep / (mKg * cIce);
                setHistory((h) => [...h.slice(-60), { t: nextT, temp: nt }]);
                return nt;
              }
              const remQ = qStep - qToZero;
              const meltG = Math.min(iceGrams, (remQ / lambdaIce) * 1000);
              setMeltedGrams(meltG);
              setHistory((h) => [...h.slice(-60), { t: nextT, temp: 0 }]);
              return 0;
            }
            return prevTemp;
          });

          setMeltedGrams((prevMelt) => {
            // Only advance melting/water warming when T >= 0
            return prevMelt;
          });
        } else {
          // Two funnels mode: ambient melt rate ~0.02 g/s, heater adds P / 334 g/s
          const ambientRateGps = 0.02;
          const heaterRateGps = powerW / 334;
          setCupB((b) => b + ambientRateGps * dtSim);
          setCupA((a) => a + (ambientRateGps + heaterRateGps) * dtSim);
        }

        return nextT;
      });
    }, 70);

    return () => window.clearInterval(timer);
  }, [running, speedMult, mode, powerW, iceGrams]);

  // Cleaner deterministic calculation from total energy Q = P * elapsedSec in calorimeter mode!
  const caloState = useMemo(() => {
    const mKg = iceGrams / 1000;
    const totalQ = powerW * elapsedSec;
    const qHeatIce = mKg * 2100 * 5;
    const qMelt = mKg * 334000;

    if (totalQ <= qHeatIce) {
      return {
        temp: -5 + totalQ / (mKg * 2100),
        meltedPct: 0,
        phaseText: 'Đang làm nóng nước đá từ −5 °C lên 0 °C',
      };
    }
    if (totalQ <= qHeatIce + qMelt) {
      const pct = ((totalQ - qHeatIce) / qMelt) * 100;
      return {
        temp: 0,
        meltedPct: pct,
        phaseText: 'Đang nóng chảy đẳng nhiệt tại 0,0 °C (nhiệt độ không đổi!)',
      };
    }
    const qWarmWater = totalQ - qHeatIce - qMelt;
    const tWater = Math.min(40, qWarmWater / (mKg * 4200));
    return {
      temp: tWater,
      meltedPct: 100,
      phaseText: 'Nước đá đã tan hoàn toàn — nước bắt đầu tăng nhiệt độ',
    };
  }, [iceGrams, powerW, elapsedSec]);

  // Build exact calorimeter curve points up to elapsedSec
  const caloGraphPoints = useMemo(() => {
    const mKg = iceGrams / 1000;
    const t1 = (mKg * 2100 * 5) / powerW;
    const t2 = t1 + (mKg * 334000) / powerW;
    const maxT = Math.max(t2 + 40, elapsedSec + 20);
    const w = 320;
    const h = 135;
    const padL = 34;
    const padR = 14;
    const padT = 14;
    const padB = 22;

    const mapX = (t: number) => padL + (t / maxT) * (w - padL - padR);
    const mapY = (T: number) => padT + (1 - (T + 5) / 25) * (h - padT - padB);

    const pts: Array<[number, number]> = [[0, -5]];
    if (elapsedSec > 0) {
      if (elapsedSec <= t1) {
        pts.push([elapsedSec, caloState.temp]);
      } else if (elapsedSec <= t2) {
        pts.push([t1, 0], [elapsedSec, 0]);
      } else {
        pts.push([t1, 0], [t2, 0], [elapsedSec, Math.min(20, caloState.temp)]);
      }
    }
    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      t1,
      t2,
      maxT,
      yZero: mapY(0),
      polyline: pts.map(([t, T]) => `${mapX(t).toFixed(1)},${mapY(T).toFixed(1)}`).join(' '),
    };
  }, [iceGrams, powerW, elapsedSec, caloState.temp]);

  const twoFunnelLambda = useMemo(() => {
    const dmKg = (cupA - cupB) / 1000;
    if (elapsedSec < 5 || dmKg <= 0.0005) return null;
    return (powerW * elapsedSec) / dmKg;
  }, [cupA, cupB, elapsedSec, powerW]);

  void tempC;
  void meltedGrams;
  void history;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-7 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-4 space-y-3">
          {/* Sub-mode switch */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 gap-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('calorimeter');
                  resetSim();
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  mode === 'calorimeter'
                    ? 'bg-white text-[#0F4C3F] shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                Chế độ A: Nhiệt lượng kế T(t)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('two_funnels');
                  resetSim();
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  mode === 'two_funnels'
                    ? 'bg-white text-[#0F4C3F] shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                Chế độ B: 2 Phễu A/B bù trừ môi trường
              </button>
            </div>

            <div className="font-mono text-xs font-bold text-slate-700 tabular-nums">
              t = {Math.round(elapsedSec)} s · P = {powerW} W
            </div>
          </div>

          {mode === 'calorimeter' ? (
            <>
              <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-950 flex items-center justify-between gap-2">
                <span>{caloState.phaseText}</span>
                <span className="font-mono tabular-nums">
                  Tan: {caloState.meltedPct.toFixed(0)}%
                </span>
              </div>

              <svg
                viewBox="0 0 600 220"
                className="w-full h-auto rounded-xl border border-slate-200 bg-[#F8FAFC]"
                role="img"
                aria-label="Mô phỏng nước đá nóng chảy trong nhiệt lượng kế"
              >
                {/* Calorimeter */}
                <rect x="70" y="34" width="160" height="156" rx="14" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
                <rect x="86" y="42" width="128" height="136" rx="8" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />

                {/* Liquid water grows as ice melts */}
                <rect
                  x="87"
                  y={177 - Math.max(18, caloState.meltedPct * 0.9)}
                  width="126"
                  height={Math.max(18, caloState.meltedPct * 0.9)}
                  rx="4"
                  fill="#38BDF8"
                  fillOpacity="0.48"
                />

                {/* Shrinking ice block */}
                {caloState.meltedPct < 100 && (
                  <g
                    transform={`translate(150, ${118}) scale(${Math.max(0.18, 1 - caloState.meltedPct / 115)})`}
                  >
                    <rect
                      x="-32"
                      y="-32"
                      width="64"
                      height="64"
                      rx="10"
                      fill="#FFFFFF"
                      stroke="#38BDF8"
                      strokeWidth="2.5"
                    />
                    <text x="0" y="4" textAnchor="middle" fontSize="11" fill="#0369A1" fontWeight="bold">
                      ĐÁ
                    </text>
                  </g>
                )}

                {/* Heater coil */}
                <path
                  d="M 105 26 L 105 162 L 195 162 L 195 26"
                  fill="none"
                  stroke={running ? '#EA580C' : '#64748B'}
                  strokeWidth="3"
                />

                {/* Thermometer box */}
                <rect x="275" y="45" width="290" height="142" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
                <text x="292" y="68" fontSize="12" fontWeight="bold" fill="#0F172A">
                  Đồ thị thực nghiệm T(°C) — t(s)
                </text>
                <g transform="translate(268, 56)">
                  <line
                    x1={caloGraphPoints.padL}
                    y1={caloGraphPoints.padT}
                    x2={caloGraphPoints.padL}
                    y2={caloGraphPoints.h - caloGraphPoints.padB}
                    stroke="#64748B"
                    strokeWidth="1.2"
                  />
                  <line
                    x1={caloGraphPoints.padL}
                    y1={caloGraphPoints.yZero}
                    x2={caloGraphPoints.w - caloGraphPoints.padR}
                    y2={caloGraphPoints.yZero}
                    stroke="#94A3B8"
                    strokeDasharray="3 3"
                  />
                  <text x={caloGraphPoints.padL - 5} y={caloGraphPoints.yZero + 3} textAnchor="end" fontSize="9" fill="#475569">
                    0°C
                  </text>
                  <polyline
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    points={caloGraphPoints.polyline}
                  />
                </g>
                <text x="292" y="176" fontSize="12" fontFamily="monospace" fontWeight="bold" fill="#0369A1">
                  Nhiệt độ hiện tại: {caloState.temp.toFixed(1)} °C
                </text>
              </svg>
            </>
          ) : (
            <svg
              viewBox="0 0 600 245"
              className="w-full h-auto rounded-xl border border-slate-200 bg-[#F8FAFC]"
              role="img"
              aria-label="Thí nghiệm hai phễu A và B đo nhiệt nóng chảy riêng"
            >
              {/* Funnel A (Heater ON) */}
              <g transform="translate(80, 22)">
                <text x="85" y="12" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0F4C3F">
                  Bộ (1) Có máy đun {powerW}W
                </text>
                <polygon points="35,24 135,24 95,88 75,88" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
                {/* Ice cubes */}
                <rect x="58" y="30" width="24" height="22" rx="4" fill="#FFFFFF" stroke="#38BDF8" />
                <rect x="85" y="34" width="22" height="20" rx="4" fill="#FFFFFF" stroke="#38BDF8" />
                {/* Immersion heater */}
                <line x1="85" y1="16" x2="85" y2="72" stroke={running ? '#EA580C' : '#64748B'} strokeWidth="4" />
                {/* Falling droplet */}
                {running && (
                  <circle cx="85" cy="100" r="3.5" fill="#0284C7">
                    <animate attributeName="cy" values="92;140" dur="0.45s" repeatCount="indefinite" />
                  </circle>
                )}
                {/* Beaker A */}
                <rect x="52" y="124" width="66" height="58" rx="4" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
                <rect
                  x="54"
                  y={180 - Math.min(50, cupA * 0.5)}
                  width="62"
                  height={Math.min(50, cupA * 0.5)}
                  fill="#38BDF8"
                  fillOpacity="0.55"
                />
                <text x="85" y="156" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0F172A">
                  Cốc A
                </text>
                {/* Scale A */}
                <rect x="30" y="184" width="110" height="28" rx="6" fill="#1E293B" />
                <text x="85" y="202" textAnchor="middle" fill="#34D399" fontSize="12" fontFamily="monospace" fontWeight="bold">
                  m₁ = {cupA.toFixed(1)} g
                </text>
              </g>

              {/* Funnel B (Control - Ambient only) */}
              <g transform="translate(340, 22)">
                <text x="85" y="12" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#475569">
                  Bộ (2) Đối chứng (Không bật nguồn)
                </text>
                <polygon points="35,24 135,24 95,88 75,88" fill="#E0F2FE" stroke="#64748B" strokeWidth="2" />
                <rect x="58" y="30" width="24" height="22" rx="4" fill="#FFFFFF" stroke="#94A3B8" />
                <rect x="85" y="34" width="22" height="20" rx="4" fill="#FFFFFF" stroke="#94A3B8" />
                {running && (
                  <circle cx="85" cy="100" r="2.8" fill="#64748B">
                    <animate attributeName="cy" values="92;140" dur="1.3s" repeatCount="indefinite" />
                  </circle>
                )}
                <rect x="52" y="124" width="66" height="58" rx="4" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
                <rect
                  x="54"
                  y={180 - Math.min(50, cupB * 0.5)}
                  width="62"
                  height={Math.min(50, cupB * 0.5)}
                  fill="#94A3B8"
                  fillOpacity="0.45"
                />
                <text x="85" y="156" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0F172A">
                  Cốc B
                </text>
                <rect x="30" y="184" width="110" height="28" rx="6" fill="#1E293B" />
                <text x="85" y="202" textAnchor="middle" fill="#FBBF24" fontSize="12" fontFamily="monospace" fontWeight="bold">
                  m₂ = {cupB.toFixed(1)} g
                </text>
              </g>
            </svg>
          )}
        </div>
      </div>

      {/* Right Control Deck */}
      <div className="xl:col-span-5 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                running
                  ? 'bg-amber-600 text-white hover:bg-amber-700'
                  : 'bg-[#0F4C3F] text-white hover:bg-[#0A362C]'
              }`}
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? 'Tạm dừng' : 'Bắt đầu thí nghiệm'}</span>
            </button>

            <button
              type="button"
              onClick={resetSim}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-800 tabular-nums">
                <span>Công suất dây nung P</span>
                <span>{powerW} W</span>
              </div>
              <input
                type="range"
                min={14}
                max={60}
                step={2}
                value={powerW}
                onChange={(e) => setPowerW(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </label>

            {mode === 'calorimeter' && (
              <label className="block space-y-1">
                <div className="flex justify-between font-semibold text-slate-800 tabular-nums">
                  <span>Khối lượng nước đá m</span>
                  <span>{iceGrams} g</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={60}
                  step={5}
                  disabled={running || elapsedSec > 0}
                  value={iceGrams}
                  onChange={(e) => setIceGrams(Number(e.target.value))}
                  className="w-full accent-[#0F4C3F]"
                />
              </label>
            )}

            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
              <span className="font-semibold text-slate-700">Tốc độ mô phỏng:</span>
              <div className="flex gap-1.5">
                {([1, 10, 30] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeedMult(s)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      speedMult === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {mode === 'two_funnels' ? (
            <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs space-y-1.5 text-sky-950">
              <div className="font-bold">Công thức bù trừ nhiệt môi trường:</div>
              <div className="font-mono text-[11px] bg-white p-2 rounded-lg border border-sky-100 tabular-nums">
                Δm_điện = m₁ − m₂ = {(cupA - cupB).toFixed(2)} g
              </div>
              {twoFunnelLambda !== null && (
                <div className="font-bold text-[#0F4C3F] tabular-nums">
                  λ = P·t / (m₁ − m₂) = {(twoFunnelLambda / 1e5).toFixed(2)}·10⁵ J/kg
                </div>
              )}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs space-y-1 text-sky-950">
              <div className="font-bold">Ghi chú lí thuyết quan sát được:</div>
              <p className="leading-relaxed">
                Trong suốt đoạn nằm ngang tại <strong>0,0 °C</strong> (từ {Math.round(caloGraphPoints.t1)}s đến {Math.round(caloGraphPoints.t2)}s), điện trở vẫn tỏa nhiệt liên tục nhưng nhiệt độ không tăng vì toàn bộ nhiệt dùng để phá vỡ liên kết tinh thể nước đá (λ = 3,34·10⁵ J/kg).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SIM 3: ĐO NHIỆT HÓA HƠI RIÊNG CỦA NƯỚC                                     */
/* -------------------------------------------------------------------------- */
function LatentVaporSim() {
  const [powerW, setPowerW] = useState(500);
  const [initMassG, setInitMassG] = useState(600);
  const [efficiencyPct, setEfficiencyPct] = useState(100);
  const [speedMult, setSpeedMult] = useState<1 | 10 | 30>(10);
  const [running, setRunning] = useState(false);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [massG, setMassG] = useState(600);
  const [pointP, setPointP] = useState<{ t: number; m: number } | null>(null);
  const [pointQ, setPointQ] = useState<{ t: number; m: number } | null>(null);

  const lastTickRef = useRef(performance.now());

  const resetSim = (newMass = initMassG) => {
    setRunning(false);
    setElapsedSec(0);
    setMassG(newMass);
    setPointP(null);
    setPointQ(null);
  };

  useEffect(() => {
    if (!running) return;
    lastTickRef.current = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dtReal = Math.min((now - lastTickRef.current) / 1000, 0.15);
      lastTickRef.current = now;
      const dtSim = dtReal * speedMult;

      setElapsedSec((prevT) => {
        const nextT = prevT + dtSim;
        const lTrue = 2.3e6; // J/kg
        const dmKg = (powerW * (efficiencyPct / 100) * dtSim) / lTrue;
        setMassG((prevM) => Math.max(50, prevM - dmKg * 1000));
        return nextT;
      });
    }, 65);

    return () => window.clearInterval(timer);
  }, [running, speedMult, powerW, efficiencyPct]);

  const measuredL = useMemo(() => {
    if (!pointP || !pointQ) return null;
    const dt = pointQ.t - pointP.t;
    const dmKg = (pointP.m - pointQ.m) / 1000;
    if (dt <= 0 || dmKg <= 0) return null;
    return (powerW * dt) / dmKg;
  }, [pointP, pointQ, powerW]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-7 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Nhiệt độ sôi (không đổi)</div>
              <div className="font-mono text-base font-bold text-rose-700 tabular-nums">
                100.0 °C
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Số chỉ cân điện tử</div>
              <div className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                {massG.toFixed(2)} g
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Đồng hồ bấm giờ</div>
              <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                {Math.round(elapsedSec)} s
              </div>
            </div>
          </div>

          <svg
            viewBox="0 0 600 245"
            className="w-full h-auto rounded-xl border border-slate-200 bg-[#F8FAFC]"
            role="img"
            aria-label="Mô phỏng đo nhiệt hóa hơi riêng của nước đang sôi trên cân điện tử"
          >
            {/* Lab table */}
            <rect x="0" y="216" width="600" height="29" fill="#E2E8F0" />

            {/* Steam particles rising when boiling */}
            {running && (
              <g fill="#CBD5E1" opacity="0.75">
                <circle cx="145" cy="56" r="8">
                  <animate attributeName="cy" values="70;18" dur="1.4s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.8;0" dur="1.4s" repeatCount="indefinite" />
                </circle>
                <circle cx="172" cy="60" r="10">
                  <animate attributeName="cy" values="72;14" dur="1.8s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.7;0" dur="1.8s" repeatCount="indefinite" />
                </circle>
                <circle cx="196" cy="52" r="7">
                  <animate attributeName="cy" values="68;16" dur="1.2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.8;0" dur="1.2s" repeatCount="indefinite" />
                </circle>
              </g>
            )}

            {/* Open Beaker on Electronic Scale */}
            <g transform="translate(88, 68)">
              {/* Beaker */}
              <path d="M 20 8 L 20 118 L 140 118 L 140 8" fill="#E0F2FE" fillOpacity="0.4" stroke="#0284C7" strokeWidth="2.5" />
              {/* Boiling water height */}
              <rect
                x="22"
                y={116 - Math.max(16, (massG / initMassG) * 84)}
                width="116"
                height={Math.max(16, (massG / initMassG) * 84)}
                fill="#0EA5E9"
                fillOpacity="0.45"
              />
              {/* Immersion heater */}
              <path d="M 62 0 L 62 104 L 98 104 L 98 0" fill="none" stroke={running ? '#EA580C' : '#475569'} strokeWidth="4" />
              {/* Scale base */}
              <rect x="6" y="120" width="148" height="28" rx="6" fill="#1E293B" />
              <text x="80" y="138" textAnchor="middle" fill="#34D399" fontSize="13" fontFamily="monospace" fontWeight="bold">
                {massG.toFixed(1)} g
              </text>
            </g>

            {/* Right panel: m(t) Linear drop chart */}
            <g transform="translate(278, 32)">
              <rect x="0" y="0" width="295" height="168" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
              <text x="16" y="24" fontSize="12" fontWeight="bold" fill="#0F172A">
                Đồ thị m(g) giảm đều theo thời gian τ(s)
              </text>
              <line x1="42" y1="42" x2="42" y2="140" stroke="#64748B" strokeWidth="1.3" />
              <line x1="42" y1="140" x2="275" y2="140" stroke="#64748B" strokeWidth="1.3" />

              <line
                x1="42"
                y1="52"
                x2={Math.min(265, 42 + elapsedSec * 0.45)}
                y2={Math.min(134, 52 + (initMassG - massG) * 0.75)}
                stroke="#0284C7"
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              {pointP && (
                <g>
                  <circle
                    cx={Math.min(265, 42 + pointP.t * 0.45)}
                    cy={Math.min(134, 52 + (initMassG - pointP.m) * 0.75)}
                    r="4.5"
                    fill="#D97706"
                  />
                  <text
                    x={Math.min(265, 42 + pointP.t * 0.45)}
                    y={Math.min(134, 52 + (initMassG - pointP.m) * 0.75) - 8}
                    fontSize="10"
                    fontWeight="bold"
                    fill="#B45309"
                  >
                    P
                  </text>
                </g>
              )}

              {pointQ && (
                <g>
                  <circle
                    cx={Math.min(265, 42 + pointQ.t * 0.45)}
                    cy={Math.min(134, 52 + (initMassG - pointQ.m) * 0.75)}
                    r="4.5"
                    fill="#059669"
                  />
                  <text
                    x={Math.min(265, 42 + pointQ.t * 0.45)}
                    y={Math.min(134, 52 + (initMassG - pointQ.m) * 0.75) - 8}
                    fontSize="10"
                    fontWeight="bold"
                    fill="#047857"
                  >
                    Q
                  </text>
                </g>
              )}
            </g>
          </svg>
        </div>
      </div>

      {/* Right Control Deck */}
      <div className="xl:col-span-5 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                running ? 'bg-amber-600 text-white' : 'bg-[#0F4C3F] text-white'
              }`}
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? 'Tạm dừng' : 'Đun sôi hóa hơi'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPointP({ t: Math.round(elapsedSec), m: Number(massG.toFixed(2)) })}
              className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              Chốt điểm P
            </button>

            <button
              type="button"
              onClick={() => setPointQ({ t: Math.round(elapsedSec), m: Number(massG.toFixed(2)) })}
              className="px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
            >
              Chốt điểm Q
            </button>

            <button
              type="button"
              onClick={() => resetSim(initMassG)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-800 tabular-nums">
                <span>Công suất máy đun P</span>
                <span>{powerW} W</span>
              </div>
              <input
                type="range"
                min={100}
                max={1000}
                step={50}
                value={powerW}
                onChange={(e) => setPowerW(Number(e.target.value))}
                className="w-full accent-amber-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-800 tabular-nums">
                <span>Hiệu suất truyền nhiệt vào nước</span>
                <span>{efficiencyPct}%</span>
              </div>
              <input
                type="range"
                min={80}
                max={100}
                step={5}
                value={efficiencyPct}
                onChange={(e) => setEfficiencyPct(Number(e.target.value))}
                className="w-full accent-[#0F4C3F]"
              />
            </label>

            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
              <span className="font-semibold text-slate-700">Tốc độ mô phỏng:</span>
              <div className="flex gap-1.5">
                {([1, 10, 30] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeedMult(s)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      speedMult === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <div className="font-bold text-slate-900">2 Mốc tọa độ đo L:</div>
            <div className="grid grid-cols-2 gap-2 tabular-nums">
              <div className="p-2 rounded-lg bg-white border border-amber-200">
                <div className="text-[11px] text-amber-800 font-bold">Điểm P</div>
                <div>{pointP ? `τ=${pointP.t}s · m=${pointP.m}g` : 'Chưa chốt'}</div>
              </div>
              <div className="p-2 rounded-lg bg-white border border-emerald-200">
                <div className="text-[11px] text-emerald-800 font-bold">Điểm Q</div>
                <div>{pointQ ? `τ=${pointQ.t}s · m=${pointQ.m}g` : 'Chưa chốt'}</div>
              </div>
            </div>
            {measuredL !== null && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-950 font-bold tabular-nums">
                L_đo = P(τQ − τP)/(mP − mQ) = {(measuredL / 1e6).toFixed(2)}·10⁶ J/kg
                {efficiencyPct < 100 && (
                  <span className="block text-[11px] font-normal mt-0.5">
                    Lớn hơn giá trị thực (2,30·10⁶ J/kg) vì có {100 - efficiencyPct}% hao phí nhiệt ra môi trường!
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SIM 4: ỐNG NGHIỆM - NÚT BẤC - ĐÈN CỒN (ĐỊNH LUẬT I NĐLH)                   */
/* -------------------------------------------------------------------------- */
function InternalEnergyTubeSim() {
  const [heating, setHeating] = useState(false);
  const [tempC, setTempC] = useState(25);
  const [popped, setPopped] = useState(false);
  const [corkOffset, setCorkOffset] = useState(0);
  const [tickPhase, setTickPhase] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTickPhase((p) => p + 1);
      if (heating && !popped) {
        setTempC((prev) => {
          const next = prev + 1.8;
          if (next >= 115) {
            setPopped(true);
            return 115;
          }
          return next;
        });
      }
      if (popped) {
        setCorkOffset((off) => Math.min(130, off + 9));
      }
    }, 60);

    return () => window.clearInterval(timer);
  }, [heating, popped]);

  const pressureAtm = Number((((tempC + 273) / 298) * (popped ? 0.85 : 1.0)).toFixed(2));

  const resetTube = () => {
    setHeating(false);
    setPopped(false);
    setCorkOffset(0);
    setTempC(25);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Nhiệt độ khí</div>
              <div className="font-mono text-base font-bold text-rose-700 tabular-nums">
                {tempC.toFixed(0)} °C ({(tempC + 273).toFixed(0)} K)
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Áp suất trong ống</div>
              <div className="font-mono text-base font-bold text-amber-700 tabular-nums">
                {pressureAtm.toFixed(2)} atm
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">Trạng thái nút bấc</div>
              <div className={`text-xs font-bold mt-1 ${popped ? 'text-emerald-700' : 'text-slate-800'}`}>
                {popped ? 'Đã bật văng ra ngoài!' : 'Đang đậy kín ống'}
              </div>
            </div>
          </div>

          <svg
            viewBox="0 0 600 265"
            className="w-full h-auto rounded-xl border border-slate-200 bg-[#F8FAFC]"
            role="img"
            aria-label="Thí nghiệm đun nóng ống nghiệm làm nút bấc bật ra"
          >
            {/* Lab Stand */}
            <rect x="70" y="232" width="170" height="14" rx="4" fill="#334155" />
            <rect x="115" y="45" width="10" height="190" fill="#475569" />
            <rect x="125" y="102" width="82" height="8" rx="3" fill="#64748B" />

            {/* Tilted Test Tube */}
            <g transform="translate(260, 128) rotate(-24)">
              <rect
                x="-105"
                y="-22"
                width="210"
                height="44"
                rx="22"
                fill={tempC > 70 ? '#FEE2E2' : '#E0F2FE'}
                fillOpacity="0.55"
                stroke="#0284C7"
                strokeWidth="2.5"
              />
              {/* Animated air molecules */}
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                const speed = 0.08 + ((tempC - 20) / 100) * 0.25;
                const cx = -75 + ((i * 23 + Math.sin(tickPhase * speed + i) * 18) % 155);
                const cy = Math.cos(tickPhase * (speed * 1.3) + i * 2) * 12;
                return (
                  <circle
                    key={i}
                    cx={cx}
                    cy={cy}
                    r="3.8"
                    fill={tempC > 75 ? '#DC2626' : '#0284C7'}
                  />
                );
              })}

              {/* Cork Stopper (pops out along tube axis!) */}
              <polygon
                points={`${96 + corkOffset},-19 ${124 + corkOffset},-23 ${124 + corkOffset},23 ${96 + corkOffset},19`}
                fill="#B45309"
                stroke="#78350F"
                strokeWidth="2"
              />
            </g>

            {/* Alcohol Lamp */}
            <g transform="translate(178, 178)">
              <path d="M 8 54 L 56 54 L 48 18 L 16 18 Z" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
              <rect x="26" y="8" width="12" height="10" rx="2" fill="#94A3B8" />
              {heating && (
                <g>
                  <path
                    d={`M 32 -28 Q ${46 + (tickPhase % 3)} -6 32 8 Q ${18 - (tickPhase % 3)} -6 32 -28 Z`}
                    fill="#F97316"
                  />
                  <path d="M 32 -16 Q 38 -3 32 8 Q 26 -3 32 -16 Z" fill="#FDE047" />
                </g>
              )}
              <text x="32" y="70" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#334155">
                (3) Đèn cồn
              </text>
            </g>
          </svg>
        </div>
      </div>

      <div className="xl:col-span-5 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={popped}
              onClick={() => setHeating((h) => !h)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 ${
                heating ? 'bg-orange-600 text-white' : 'bg-[#0F4C3F] text-white'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{heating ? 'Tắt đèn cồn' : 'Châm đèn cồn hơ nóng'}</span>
            </button>
            <button
              type="button"
              onClick={resetTube}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đậy nút lại &amp; Đặt lại</span>
            </button>
          </div>

          <div className="space-y-2.5 text-xs leading-relaxed text-slate-700">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950">
              <strong>1. Khi nút chưa bật ra:</strong> Không khí nhận nhiệt $Q &gt; 0$, thể tích chưa đổi ($A = 0$), nội năng $U$ tăng lên làm nhiệt độ và động năng trung bình của các phân tử khí tăng nhanh.
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
              <strong>2. Khi nút bấc bật văng ra:</strong> Áp suất khí thắng lực ma sát và áp suất khí quyển, khối khí đẩy nút bấc thực hiện công ($A &lt; 0$). Nhiệt lượng truyền vào KHÔNG chuyển hóa $100\%$ thành công mà một phần làm tăng nội năng của khí ($\Delta U = Q + A$).
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SIM 5: KHẢO SÁT ĐỊNH LUẬT BOYLE & CHARLES                                  */
/* -------------------------------------------------------------------------- */
function GasLawsSim() {
  const [law, setLaw] = useState<'boyle' | 'charles'>('boyle');
  const [volumeL, setVolumeL] = useState(4.0);
  const [tempK, setTempK] = useState(300);
  const [logged, setLogged] = useState<Array<{ v: number; p: number; t: number }>>([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setTick((x) => x + 1), 65);
    return () => window.clearInterval(t);
  }, []);

  // Boyle: T = 300K fixed, p * V = 4.0 atm·L
  // Charles: p = 1.0 atm fixed, V = 4.0 * (T / 300)
  const effectiveVolume = law === 'boyle' ? volumeL : Number(((4.0 * tempK) / 300).toFixed(2));
  const effectivePressure = law === 'boyle' ? Number((4.0 / volumeL).toFixed(2)) : 1.0;
  const effectiveTempK = law === 'boyle' ? 300 : tempK;

  const pistonX = 60 + ((effectiveVolume - 1.5) / 6.5) * 180;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-7 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 gap-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setLaw('boyle');
                  setLogged([]);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  law === 'boyle' ? 'bg-white text-[#0F4C3F] shadow-2xs' : 'text-slate-600'
                }`}
              >
                Đẳng nhiệt (Định luật Boyle)
              </button>
              <button
                type="button"
                onClick={() => {
                  setLaw('charles');
                  setLogged([]);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  law === 'charles' ? 'bg-white text-[#0F4C3F] shadow-2xs' : 'text-slate-600'
                }`}
              >
                Đẳng áp (Định luật Charles)
              </button>
            </div>

            <div className="font-mono text-xs font-bold text-[#0F4C3F] tabular-nums">
              {law === 'boyle'
                ? `p·V = ${(effectivePressure * effectiveVolume).toFixed(2)} atm·L`
                : `V/T = ${(effectiveVolume / effectiveTempK).toFixed(4)} L/K`}
            </div>
          </div>

          <svg
            viewBox="0 0 600 220"
            className="w-full h-auto rounded-xl border border-slate-200 bg-[#F8FAFC]"
            role="img"
            aria-label="Mô phỏng xi lanh pít tông khảo sát định luật chất khí"
          >
            {/* Cylinder */}
            <rect x="40" y="55" width="250" height="94" rx="6" fill="#E0F2FE" fillOpacity="0.45" stroke="#334155" strokeWidth="2.5" />
            {/* Confined gas area */}
            <rect
              x="42"
              y="57"
              width={Math.max(20, pistonX - 42)}
              height="90"
              fill={effectiveTempK > 380 ? '#FCA5A5' : '#38BDF8'}
              fillOpacity="0.35"
            />
            {/* Gas molecules */}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
              const span = Math.max(25, pistonX - 56);
              const speed = (effectiveTempK / 300) * 0.12;
              const cx = 50 + Math.abs(Math.sin(tick * speed + i * 1.7)) * span;
              const cy = 68 + Math.abs(Math.cos(tick * (speed * 1.1) + i * 2.1)) * 68;
              return <circle key={i} cx={cx} cy={cy} r="3.5" fill="#0369A1" />;
            })}

            {/* Piston */}
            <rect x={pistonX} y="57" width="16" height="90" fill="#475569" />
            <rect x={pistonX + 16} y="96" width="84" height="12" fill="#64748B" />

            {/* Pressure & Temp Readouts */}
            <rect x="40" y="168" width="250" height="36" rx="8" fill="#0F172A" />
            <text x="165" y="190" textAnchor="middle" fill="#38BDF8" fontSize="12" fontFamily="monospace" fontWeight="bold">
              V={effectiveVolume.toFixed(2)}L | p={effectivePressure.toFixed(2)}atm | T={effectiveTempK}K
            </text>

            {/* Right Live Plot */}
            <g transform="translate(320, 22)">
              <rect x="0" y="0" width="255" height="175" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
              <text x="14" y="22" fontSize="11" fontWeight="bold" fill="#0F172A">
                {law === 'boyle' ? 'Đồ thị p(atm) — V(L)' : 'Đồ thị V(L) — T(K)'}
              </text>
              <line x1="36" y1="36" x2="36" y2="148" stroke="#64748B" strokeWidth="1.3" />
              <line x1="36" y1="148" x2="238" y2="148" stroke="#64748B" strokeWidth="1.3" />

              {/* Theoretical curve */}
              {law === 'boyle' ? (
                <polyline
                  fill="none"
                  stroke="#94A3B8"
                  strokeDasharray="4 3"
                  strokeWidth="1.8"
                  points={[1.5, 2, 2.5, 3, 4, 5, 6, 7.5]
                    .map((v) => {
                      const x = 36 + ((v - 1) / 7) * 195;
                      const p = 4 / v;
                      const y = 148 - (p / 3.0) * 104;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')}
                />
              ) : (
                <line x1="36" y1="148" x2="230" y2="42" stroke="#94A3B8" strokeDasharray="4 3" strokeWidth="1.8" />
              )}

              {/* Current live dot */}
              {(() => {
                const cx =
                  law === 'boyle'
                    ? 36 + ((effectiveVolume - 1) / 7) * 195
                    : 36 + (effectiveTempK / 600) * 194;
                const cy =
                  law === 'boyle'
                    ? 148 - (effectivePressure / 3.0) * 104
                    : 148 - (effectiveVolume / 8.0) * 106;
                return <circle cx={cx} cy={cy} r="5.5" fill="#DC2626" />;
              })()}

              {/* Logged dots */}
              {logged.map((pt, idx) => {
                const cx =
                  law === 'boyle'
                    ? 36 + ((pt.v - 1) / 7) * 195
                    : 36 + (pt.t / 600) * 194;
                const cy =
                  law === 'boyle'
                    ? 148 - (pt.p / 3.0) * 104
                    : 148 - (pt.v / 8.0) * 106;
                return <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#0F4C3F" />;
              })}
            </g>
          </svg>
        </div>
      </div>

      <div className="xl:col-span-5 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4 text-xs">
          {law === 'boyle' ? (
            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-800 tabular-nums">
                <span>Kéo pít-tông chỉnh Thể tích V (T = 300 K)</span>
                <span>{volumeL.toFixed(2)} lít</span>
              </div>
              <input
                type="range"
                min={1.6}
                max={7.2}
                step={0.2}
                value={volumeL}
                onChange={(e) => setVolumeL(Number(e.target.value))}
                className="w-full accent-[#0F4C3F]"
              />
            </label>
          ) : (
            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-800 tabular-nums">
                <span>Chỉnh Nhiệt độ tuyệt đối T (p = 1,0 atm)</span>
                <span>{tempK} K ({tempK - 273} °C)</span>
              </div>
              <input
                type="range"
                min={200}
                max={560}
                step={15}
                value={tempK}
                onChange={(e) => setTempK(Number(e.target.value))}
                className="w-full accent-rose-600"
              />
            </label>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                setLogged((prev) => [
                  ...prev.slice(-8),
                  { v: effectiveVolume, p: effectivePressure, t: effectiveTempK },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C3F] text-white font-semibold cursor-pointer"
            >
              <ClipboardPlus className="w-3.5 h-3.5" />
              <span>Chấm điểm lên đồ thị</span>
            </button>
            <button
              type="button"
              onClick={() => setLogged([])}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-semibold cursor-pointer"
            >
              Xóa điểm
            </button>
          </div>

          {logged.length > 0 && (
            <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-2.5 py-1.5">V (L)</th>
                    <th className="px-2.5 py-1.5">p (atm)</th>
                    <th className="px-2.5 py-1.5">T (K)</th>
                    <th className="px-2.5 py-1.5">{law === 'boyle' ? 'p·V' : 'V/T'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {logged.map((pt, i) => (
                    <tr key={i}>
                      <td className="px-2.5 py-1">{pt.v.toFixed(2)}</td>
                      <td className="px-2.5 py-1">{pt.p.toFixed(2)}</td>
                      <td className="px-2.5 py-1">{pt.t}</td>
                      <td className="px-2.5 py-1 font-bold text-[#0F4C3F]">
                        {law === 'boyle'
                          ? (pt.p * pt.v).toFixed(2)
                          : (pt.v / pt.t).toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* EXPORTED SIMULATOR STAGE & SWITCHER                                        */
/* -------------------------------------------------------------------------- */
export function PhysicsLabSimStage({ activeSim }: { activeSim: LabSimId }) {
  const currentMeta =
    LAB_SIM_META.find((m) => m.id === activeSim) || LAB_SIM_META[0];

  return (
    <div className="space-y-4">
      {/* Selected Sim Banner */}
      <div className="rounded-2xl border border-[#C5DDD3] bg-gradient-to-r from-[#EFF7F3] via-white to-[#FDF8EB] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#0F4C3F]">
            <Gauge className="w-4 h-4 text-[#C89B2B]" />
            <span className="px-2 py-0.5 rounded-md bg-white border border-[#C5DDD3] text-[11px]">
              {currentMeta.tag}
            </span>
            <span className="font-serif text-base sm:text-lg font-semibold text-slate-900">
              {currentMeta.title}
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">{currentMeta.goal}</p>
        </div>
        <div className="px-3.5 py-2 rounded-xl bg-white border border-[#EAD8A6] font-mono text-xs font-bold text-[#8A630D] shrink-0">
          {currentMeta.formulaLabel}
        </div>
      </div>

      {/* Active Interactive Lab Stage */}
      {activeSim === 'specific_heat' ? (
        <SpecificHeatSim />
      ) : activeSim === 'latent_fusion' ? (
        <LatentFusionSim />
      ) : activeSim === 'latent_vapor' ? (
        <LatentVaporSim />
      ) : activeSim === 'internal_energy' ? (
        <InternalEnergyTubeSim />
      ) : (
        <GasLawsSim />
      )}
    </div>
  );
}

export function PhysicsLabSimulators({
  activeSim,
  onSelectSim,
}: {
  activeSim: LabSimId;
  onSelectSim: (id: LabSimId) => void;
}) {
  return (
    <div className="space-y-5">
      {/* Experiment Selector Strip */}
      <div className="flex flex-wrap gap-2">
        {LAB_SIM_META.map((sim) => {
          const active = sim.id === activeSim;
          return (
            <button
              key={sim.id}
              type="button"
              onClick={() => onSelectSim(sim.id)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0F4C3F] border-[#0F4C3F] text-white shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {sim.shortTitle}
            </button>
          );
        })}
      </div>

      <PhysicsLabSimStage activeSim={activeSim} />
    </div>
  );
}
