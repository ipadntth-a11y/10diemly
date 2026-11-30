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
import { GasLaws3DStage } from './labs3d/GasLaws3DStage';
import { InternalEnergyTube3DStage } from './labs3d/InternalEnergyTube3DStage';
import { LatentFusion3DStage } from './labs3d/LatentFusion3DStage';
import { LatentVapor3DStage } from './labs3d/LatentVapor3DStage';
import { SpecificHeat3DStage } from './labs3d/SpecificHeat3DStage';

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
    shortTitle: 'Mô phỏng 2 · Nhiệt dung riêng (3D)',
    title: 'Mô phỏng 2: Đo nhiệt dung riêng của nước (3D)',
    tag: 'Vật lí 12 · Vật lí nhiệt · 3D Three.js',
    formulaLabel: 'c = P·Δt / (m·ΔT)',
    goal: 'Xoay mô hình 3D nhiệt lượng kế cắt lớp, biến áp và cân điện tử; khảo sát sự tăng nhiệt độ theo thời gian, ghi số liệu và tính nhiệt dung riêng c.',
  },
  {
    id: 'latent_fusion',
    shortTitle: 'Mô phỏng 3 · Nhiệt nóng chảy riêng (3D)',
    title: 'Mô phỏng 3: Đo nhiệt nóng chảy riêng của nước đá (3D)',
    tag: 'Vật lí 12 · Vật lí nhiệt · 3D Three.js',
    formulaLabel: 'λ = P·Δt / Δm',
    goal: 'Quan sát mô hình 3D khối đá tan đẳng nhiệt 0 °C trong nhiệt lượng kế và thí nghiệm hai phễu A/B bù trừ nhiệt lượng từ môi trường.',
  },
  {
    id: 'latent_vapor',
    shortTitle: 'Mô phỏng 4 · Nhiệt hoá hơi riêng (3D)',
    title: 'Mô phỏng 4: Đo nhiệt hoá hơi riêng của nước (3D)',
    tag: 'Vật lí 12 · Vật lí nhiệt · 3D Three.js',
    formulaLabel: 'L = P·(τQ − τP) / (mP − mQ)',
    goal: 'Quan sát cốc nước sôi 100 °C bay hơi trên cân điện tử 3D và đo độ giảm khối lượng theo thời gian để xác định nhiệt hoá hơi riêng L.',
  },
  {
    id: 'internal_energy',
    shortTitle: 'Mô phỏng 5 · Nội năng & Nút bấc (3D)',
    title: 'Mô phỏng 5: Biến thiên nội năng & Định luật I NĐLH (3D)',
    tag: 'Vật lí 12 · Định luật I NĐLH · 3D Three.js',
    formulaLabel: 'ΔU = Q + A',
    goal: 'Hơ nóng ống nghiệm thủy tinh 3D bằng đèn cồn để quan sát chuyển động phân tử khí tăng tốc và áp suất đẩy bật nút bấc.',
  },
  {
    id: 'gas_laws',
    shortTitle: 'Mô phỏng 6 · Định luật Boyle & Charles (3D)',
    title: 'Mô phỏng 6: Kiểm chứng Định luật Boyle & Charles (3D)',
    tag: 'Vật lí 12 · Khí lí tưởng · 3D Three.js',
    formulaLabel: 'p·V = const (Đẳng nhiệt) · V/T = const (Đẳng áp)',
    goal: 'Kéo pít-tông 3D hoặc thay đổi nhiệt độ xi-lanh chứa phân tử khí và áp kế Bourdon để vẽ trực tiếp đường đẳng nhiệt và đường đẳng áp.',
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

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left Interactive 3D Lab Stage */}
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

          <SpecificHeat3DStage
            massGrams={massGrams}
            powerW={powerW}
            tempC={tempC}
            elapsedSec={elapsedSec}
            running={running}
            stirring={stirring}
            heatLossEnabled={heatLossEnabled}
          />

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

          {mode === 'calorimeter' && (
            <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-950 flex items-center justify-between gap-2">
              <span>{caloState.phaseText}</span>
              <span className="font-mono tabular-nums">
                Tan: {caloState.meltedPct.toFixed(0)}%
              </span>
            </div>
          )}

          <LatentFusion3DStage
            mode={mode}
            powerW={powerW}
            tempC={caloState.temp}
            meltedPct={caloState.meltedPct}
            elapsedSec={elapsedSec}
            cupA={cupA}
            cupB={cupB}
            running={running}
          />

          {mode === 'calorimeter' ? (
            <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-sky-600" />
                  Đồ thị thực nghiệm T(°C) — t(s)
                </span>
                <span className="font-mono font-bold text-sky-700 tabular-nums">
                  {caloState.temp.toFixed(1)} °C
                </span>
              </div>
              <svg viewBox={`0 0 ${caloGraphPoints.w} ${caloGraphPoints.h}`} className="w-full h-36">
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
              </svg>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white border border-emerald-200">
                <div className="text-[11px] font-semibold text-slate-500">
                  Cốc A (Có máy đun {powerW}W)
                </div>
                <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                  m₁ = {cupA.toFixed(1)} g
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-amber-200">
                <div className="text-[11px] font-semibold text-slate-500">
                  Cốc B (Đối chứng môi trường)
                </div>
                <div className="font-mono text-lg font-bold text-amber-700 tabular-nums">
                  m₂ = {cupB.toFixed(1)} g
                </div>
              </div>
            </div>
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

          <LatentVapor3DStage
            powerW={powerW}
            initMassG={initMassG}
            massG={massG}
            elapsedSec={elapsedSec}
            running={running}
            efficiencyPct={efficiencyPct}
          />

          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-sky-600" />
                Đồ thị m(g) giảm đều theo thời gian τ(s)
              </span>
              <span className="text-[11px] text-slate-500 tabular-nums">
                Δm = {(initMassG - massG).toFixed(2)} g
              </span>
            </div>
            <svg viewBox="0 0 320 140" className="w-full h-36">
              <line x1="38" y1="16" x2="38" y2="116" stroke="#64748B" strokeWidth="1.3" />
              <line x1="38" y1="116" x2="300" y2="116" stroke="#64748B" strokeWidth="1.3" />
              <line
                x1="38"
                y1="26"
                x2={Math.min(290, 38 + elapsedSec * 0.5)}
                y2={Math.min(110, 26 + (initMassG - massG) * 0.78)}
                stroke="#0284C7"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {pointP && (
                <g>
                  <circle
                    cx={Math.min(290, 38 + pointP.t * 0.5)}
                    cy={Math.min(110, 26 + (initMassG - pointP.m) * 0.78)}
                    r="4.5"
                    fill="#D97706"
                  />
                  <text
                    x={Math.min(290, 38 + pointP.t * 0.5)}
                    y={Math.min(110, 26 + (initMassG - pointP.m) * 0.78) - 7}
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
                    cx={Math.min(290, 38 + pointQ.t * 0.5)}
                    cy={Math.min(110, 26 + (initMassG - pointQ.m) * 0.78)}
                    r="4.5"
                    fill="#059669"
                  />
                  <text
                    x={Math.min(290, 38 + pointQ.t * 0.5)}
                    y={Math.min(110, 26 + (initMassG - pointQ.m) * 0.78) - 7}
                    fontSize="10"
                    fontWeight="bold"
                    fill="#047857"
                  >
                    Q
                  </text>
                </g>
              )}
            </svg>
          </div>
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

  useEffect(() => {
    if (!heating || popped) return;
    const timer = window.setInterval(() => {
      setTempC((prev) => {
        const next = prev + 1.8;
        if (next >= 115) {
          setPopped(true);
          return 115;
        }
        return next;
      });
    }, 60);

    return () => window.clearInterval(timer);
  }, [heating, popped]);

  const pressureAtm = Number((((tempC + 273) / 298) * (popped ? 0.85 : 1.0)).toFixed(2));

  const resetTube = () => {
    setHeating(false);
    setPopped(false);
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

          <InternalEnergyTube3DStage
            heating={heating}
            tempC={tempC}
            popped={popped}
            pressureAtm={pressureAtm}
          />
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

  // Boyle: T = 300K fixed, p * V = 4.0 atm·L
  // Charles: p = 1.0 atm fixed, V = 4.0 * (T / 300)
  const effectiveVolume = law === 'boyle' ? volumeL : Number(((4.0 * tempK) / 300).toFixed(2));
  const effectivePressure = law === 'boyle' ? Number((4.0 / volumeL).toFixed(2)) : 1.0;
  const effectiveTempK = law === 'boyle' ? 300 : tempK;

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

          <GasLaws3DStage
            law={law}
            volumeL={effectiveVolume}
            pressureAtm={effectivePressure}
            tempK={effectiveTempK}
          />

          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-rose-600" />
                {law === 'boyle' ? 'Đồ thị p(atm) — V(L)' : 'Đồ thị V(L) — T(K)'}
              </span>
              <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                V={effectiveVolume.toFixed(2)}L · p={effectivePressure.toFixed(2)}atm · T={effectiveTempK}K
              </span>
            </div>

            <svg viewBox="0 0 320 140" className="w-full h-36">
              <line x1="36" y1="16" x2="36" y2="120" stroke="#64748B" strokeWidth="1.3" />
              <line x1="36" y1="120" x2="295" y2="120" stroke="#64748B" strokeWidth="1.3" />

              {law === 'boyle' ? (
                <polyline
                  fill="none"
                  stroke="#94A3B8"
                  strokeDasharray="4 3"
                  strokeWidth="1.8"
                  points={[1.5, 2, 2.5, 3, 4, 5, 6, 7.5]
                    .map((v) => {
                      const x = 36 + ((v - 1) / 7) * 250;
                      const p = 4 / v;
                      const y = 120 - (p / 3.0) * 98;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')}
                />
              ) : (
                <line x1="36" y1="120" x2="285" y2="20" stroke="#94A3B8" strokeDasharray="4 3" strokeWidth="1.8" />
              )}

              {(() => {
                const cx =
                  law === 'boyle'
                    ? 36 + ((effectiveVolume - 1) / 7) * 250
                    : 36 + (effectiveTempK / 600) * 248;
                const cy =
                  law === 'boyle'
                    ? 120 - (effectivePressure / 3.0) * 98
                    : 120 - (effectiveVolume / 8.0) * 98;
                return <circle cx={cx} cy={cy} r="5.5" fill="#DC2626" />;
              })()}

              {logged.map((pt, idx) => {
                const cx =
                  law === 'boyle'
                    ? 36 + ((pt.v - 1) / 7) * 250
                    : 36 + (pt.t / 600) * 248;
                const cy =
                  law === 'boyle'
                    ? 120 - (pt.p / 3.0) * 98
                    : 120 - (pt.v / 8.0) * 98;
                return <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#0F4C3F" />;
              })}
            </svg>
          </div>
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
