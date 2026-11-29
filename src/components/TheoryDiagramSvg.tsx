import { useState } from 'react';
import type { TheoryDiagramKind } from '../data/vatLi12TheoryData';
import { MathText } from './MathText';

interface TheoryDiagramProps {
  kind: TheoryDiagramKind;
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 1. MOLECULAR STATES & INTERMOLECULAR FORCES (CHƯƠNG 1 - CHỦ ĐỀ 1)
 * ────────────────────────────────────────────────────────────────────────── */
const MATTER_STATES = [
  {
    id: 'solid',
    label: 'Thể Rắn',
    colorHex: '#0284C7',
    bgClass: 'bg-sky-50 border-sky-300 text-sky-900',
    btnActive: 'bg-sky-600 border-sky-600 text-white',
    distance: 'Rất nhỏ (r ≈ r₀)',
    motion: 'Dao động quanh VTCB cố định',
    shapeVol: 'Hình dạng & thể tích xác định',
    force: 'Lực liên kết rất mạnh · Rất khó nén',
  },
  {
    id: 'liquid',
    label: 'Thể Lỏng',
    colorHex: '#0D9488',
    bgClass: 'bg-teal-50 border-teal-300 text-teal-900',
    btnActive: 'bg-teal-600 border-teal-600 text-white',
    distance: 'Trung bình',
    motion: 'Dao động quanh VTCB có thể dịch chuyển',
    shapeVol: 'Thể tích xác định, hình dạng bình chứa',
    force: 'Lực liên kết trung bình · Khó nén',
  },
  {
    id: 'gas',
    label: 'Thể Khí',
    colorHex: '#EA580C',
    bgClass: 'bg-orange-50 border-orange-300 text-orange-900',
    btnActive: 'bg-orange-600 border-orange-600 text-white',
    distance: 'Rất lớn (r ≫ r₀)',
    motion: 'Chuyển động hỗn loạn về mọi phía',
    shapeVol: 'Chiếm toàn bộ bình chứa (không riêng)',
    force: 'Lực liên kết rất yếu · Rất dễ nén',
  },
] as const;

function MolecularStatesForcesDiagram() {
  const [stateId, setStateId] = useState<'solid' | 'liquid' | 'gas'>('solid');
  const [rRatio, setRRatio] = useState<number>(1.0);
  const active = MATTER_STATES.find((s) => s.id === stateId) || MATTER_STATES[0];

  const forceStatus =
    rRatio < 0.95
      ? {
          tag: 'F_đẩy > F_hút',
          desc: 'Khi bị ép sát (r < r₀), lực đẩy chiếm ưu thế mạnh → vật chống lại sự nén.',
          tone: 'text-rose-700 bg-rose-50 border-rose-200',
        }
      : rRatio <= 1.05
        ? {
            tag: 'F_đẩy = F_hút (Cân bằng)',
            desc: 'Tại khoảng cách r = r₀, lực hút và lực đẩy cân bằng nhau.',
            tone: 'text-emerald-700 bg-emerald-50 border-emerald-200',
          }
        : rRatio <= 2.2
          ? {
              tag: 'F_hút > F_đẩy',
              desc: 'Khi kéo dãn nhẹ (r > r₀), lực hút chiếm ưu thế → kéo các phân tử xích lại.',
              tone: 'text-amber-700 bg-amber-50 border-amber-200',
            }
          : {
              tag: 'F_lk ≈ 0',
              desc: 'Khoảng cách r ≫ r₀ (như chất khí): lực tương tác giữa các phân tử không đáng kể.',
              tone: 'text-sky-700 bg-sky-50 border-sky-200',
            };

  return (
    <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-sky-50/70 via-white to-orange-50/70 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-orange-800">
            Mô phỏng trực quan 3 thể của chất &amp; Lực tương tác phân tử
          </div>
          <p className="text-xs text-slate-600">
            Chuyển đổi thể Rắn – Lỏng – Khí và kéo thanh khoảng cách r/r₀ để quan sát hợp lực phân tử
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MATTER_STATES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStateId(st.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                stateId === st.id
                  ? st.btnActive
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-3">
          <svg
            viewBox="0 0 320 175"
            className="w-full h-auto"
            role="img"
            aria-label="So sánh phân bố phân tử ở thể rắn, lỏng, khí"
          >
            <defs>
              <radialGradient id="solidBead" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="100%" stopColor="#0284C7" />
              </radialGradient>
              <radialGradient id="liquidBead" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#5EEAD4" />
                <stop offset="100%" stopColor="#0D9488" />
              </radialGradient>
              <radialGradient id="gasBead" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FCD34D" />
                <stop offset="100%" stopColor="#EA580C" />
              </radialGradient>
            </defs>

            <rect x="18" y="14" width="284" height="145" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />

            {stateId === 'solid' && (
              <g>
                {/* Lattice bonds */}
                {[58, 96, 134].map((y) => (
                  <line key={`h-${y}`} x1="88" y1={y} x2="232" y2={y} stroke="#BAE6FD" strokeWidth="2.5" />
                ))}
                {[88, 136, 184, 232].map((x) => (
                  <line key={`v-${x}`} x1={x} y1="58" x2={x} y2="134" stroke="#BAE6FD" strokeWidth="2.5" />
                ))}
                {[58, 96, 134].flatMap((y) =>
                  [88, 136, 184, 232].map((x) => (
                    <circle key={`${x}-${y}`} cx={x} cy={y} r="11" fill="url(#solidBead)" stroke="#0369A1" strokeWidth="1.2" />
                  ))
                )}
                <text x="160" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369A1">
                  Mạng tinh thể trật tự · Dao động tại chỗ
                </text>
              </g>
            )}

            {stateId === 'liquid' && (
              <g>
                <path d="M 30 74 Q 95 62 160 74 T 290 74 L 290 148 Q 290 156 282 156 L 38 156 Q 30 156 30 148 Z" fill="#CCFBF1" opacity="0.7" />
                {[
                  [68, 96], [100, 114], [134, 92], [166, 116], [198, 94], [232, 112], [258, 96],
                  [82, 136], [120, 140], [154, 138], [188, 140], [220, 136], [250, 138],
                ].map(([cx, cy], i) => (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r="10.5" fill="url(#liquidBead)" stroke="#0F766E" strokeWidth="1.1" />
                    <path d={`M ${cx - 4} ${cy - 14} Q ${cx} ${cy - 18} ${cx + 5} ${cy - 13}`} fill="none" stroke="#0D9488" strokeWidth="1.4" strokeLinecap="round" />
                  </g>
                ))}
                <text x="160" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E">
                  Trượt lên nhau · Giữ thể tích, theo hình bình
                </text>
              </g>
            )}

            {stateId === 'gas' && (
              <g>
                {[
                  { x: 64, y: 58, dx: 26, dy: -16 },
                  { x: 144, y: 48, dx: -24, dy: 20 },
                  { x: 244, y: 58, dx: -18, dy: -18 },
                  { x: 96, y: 112, dx: 22, dy: 18 },
                  { x: 188, y: 102, dx: 26, dy: -14 },
                  { x: 256, y: 126, dx: -26, dy: -12 },
                ].map((p, i) => (
                  <g key={i}>
                    <line
                      x1={p.x}
                      y1={p.y}
                      x2={p.x + p.dx}
                      y2={p.y + p.dy}
                      stroke="#F97316"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <circle cx={p.x + p.dx} cy={p.y + p.dy} r="2.8" fill="#EA580C" />
                    <circle cx={p.x} cy={p.y} r="9" fill="url(#gasBead)" stroke="#C2410C" strokeWidth="1.1" />
                  </g>
                ))}
                <text x="160" y="32" textAnchor="middle" fontSize="11" fontWeight="700" fill="#C2410C">
                  Cách rất xa · Hỗn loạn tốc độ cao mọi phía
                </text>
              </g>
            )}
          </svg>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className={`p-3.5 rounded-xl border ${active.bgClass} space-y-1.5`}>
            <div className="font-serif text-base font-semibold">{active.label}</div>
            <div className="text-xs space-y-1">
              <div><strong>Khoảng cách:</strong> {active.distance}</div>
              <div><strong>Chuyển động:</strong> {active.motion}</div>
              <div><strong>Hình dạng &amp; thể tích:</strong> {active.shapeVol}</div>
              <div><strong>Lực liên kết:</strong> {active.force}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 tabular-nums">
              <span>Khoảng cách phân tử: r / r₀ = {rRatio.toFixed(2)}</span>
              <span className="text-slate-500">r₀: vị trí cân bằng</span>
            </div>
            <input
              type="range"
              min={0.7}
              max={2.6}
              step={0.05}
              value={rRatio}
              onChange={(e) => setRRatio(Number(e.target.value))}
              aria-label="Tỉ lệ khoảng cách phân tử r trên r0"
              className="w-full accent-orange-600 cursor-pointer"
            />
            <div className={`p-2.5 rounded-lg border text-xs ${forceStatus.tone}`}>
              <strong className="mr-1.5">{forceStatus.tag}:</strong>
              {forceStatus.desc}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 2. PHASE TRIANGLE (CHƯƠNG 1 - CHỦ ĐỀ 2)
 * ────────────────────────────────────────────────────────────────────────── */
const PHASE_PROCESSES = [
  {
    id: 'melting',
    name: 'Nóng chảy',
    fromTo: 'Rắn → Lỏng',
    heat: '▲ THU NHIỆT (+Q)',
    isEndothermic: true,
    detail:
      'Phân tử nhận năng lượng để phá vỡ trật tự mạng tinh thể, chuyển sang dao động linh hoạt hơn. Với chất kết tinh, nhiệt độ không đổi tại $t_{\\text{nc}}$.',
  },
  {
    id: 'freezing',
    name: 'Đông đặc',
    fromTo: 'Lỏng → Rắn',
    heat: '▼ TỎA NHIỆT (−Q)',
    isEndothermic: false,
    detail:
      'Phân tử sắp xếp lại vào vị trí cân bằng cố định của mạng tinh thể và nhả ra ẩn nhiệt đông đặc bằng đúng nhiệt nóng chảy.',
  },
  {
    id: 'vaporization',
    name: 'Hóa hơi (Bay hơi / Sôi)',
    fromTo: 'Lỏng → Khí',
    heat: '▲ THU NHIỆT (+Q)',
    isEndothermic: true,
    detail:
      'Phân tử thắng lực liên kết chất lỏng để thoát ra ngoài. Bay hơi xảy ra ở mặt thoáng mọi nhiệt độ; sôi xảy ra cả trong lòng chất lỏng ở $t_{\\text{sôi}}$.',
  },
  {
    id: 'condensation',
    name: 'Ngưng tụ',
    fromTo: 'Khí → Lỏng',
    heat: '▼ TỎA NHIỆT (−Q)',
    isEndothermic: false,
    detail:
      'Phân tử khí chuyển động chậm lại hoặc bị nén, liên kết gần nhau thành chất lỏng và tỏa ra nhiệt lượng $Q = Lm$.',
  },
  {
    id: 'sublimation',
    name: 'Thăng hoa',
    fromTo: 'Rắn → Khí trực tiếp',
    heat: '▲ THU NHIỆT (+Q)',
    isEndothermic: true,
    detail:
      'Chất rắn chuyển thẳng sang thể khí mà không qua pha lỏng (ví dụ: băng khô $\\text{CO}_2$, băng phiến, tinh thể iốt).',
  },
  {
    id: 'deposition',
    name: 'Ngưng kết',
    fromTo: 'Khí → Rắn trực tiếp',
    heat: '▼ TỎA NHIỆT (−Q)',
    isEndothermic: false,
    detail:
      'Hơi khí ngưng đọng thẳng thành tinh thể rắn (ví dụ: hơi nước gặp lạnh sâu tạo sương muối/băng giá).',
  },
] as const;

function PhaseTriangleDiagram() {
  const [selectedId, setSelectedId] = useState<string>('melting');
  const active =
    PHASE_PROCESSES.find((p) => p.id === selectedId) || PHASE_PROCESSES[0];

  return (
    <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50/70 via-white to-sky-50/70 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-orange-800">
            Sơ đồ tương tác 6 quá trình chuyển thể
          </div>
          <p className="text-xs text-slate-600">
            Bấm vào từng quá trình để xem bản chất thu / tỏa nhiệt và cơ chế phân tử
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-bold">
          <span className="text-orange-700">▲ THU NHIỆT (+Q)</span>
          <span className="text-sky-700">▼ TỎA NHIỆT (−Q)</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-3">
          <svg
            viewBox="0 0 460 220"
            className="w-full h-auto"
            role="img"
            aria-label="Sơ đồ 6 quá trình chuyển thể giữa Rắn, Lỏng và Khí"
          >
            <defs>
              <linearGradient id="gasNodeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
              <linearGradient id="solidNodeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
              <linearGradient id="liquidNodeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#14B8A6" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>

            {/* Rắn <-> Khí (left edge) */}
            <line x1="100" y1="158" x2="195" y2="52" stroke="#EA580C" strokeWidth="2.4" />
            <line x1="210" y1="62" x2="115" y2="168" stroke="#0284C7" strokeWidth="2.4" strokeDasharray="5 3" />

            {/* Lỏng <-> Khí (right edge) */}
            <line x1="345" y1="158" x2="255" y2="52" stroke="#EA580C" strokeWidth="2.4" />
            <line x1="240" y1="62" x2="330" y2="168" stroke="#0284C7" strokeWidth="2.4" strokeDasharray="5 3" />

            {/* Rắn <-> Lỏng (bottom edge) */}
            <line x1="138" y1="172" x2="316" y2="172" stroke="#EA580C" strokeWidth="2.5" />
            <line x1="316" y1="190" x2="138" y2="190" stroke="#0284C7" strokeWidth="2.5" strokeDasharray="5 3" />

            {/* Labels clickable */}
            <g className="cursor-pointer" onClick={() => setSelectedId('sublimation')}>
              <rect
                x="56"
                y="84"
                width="86"
                height="22"
                rx="6"
                fill={selectedId === 'sublimation' ? '#FFEDD5' : '#FFF7ED'}
                stroke={selectedId === 'sublimation' ? '#EA580C' : '#FDBA74'}
                strokeWidth={selectedId === 'sublimation' ? '1.8' : '1'}
              />
              <text x="99" y="99" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#9A3412">
                ▲ Thăng hoa
              </text>
            </g>

            <g className="cursor-pointer" onClick={() => setSelectedId('deposition')}>
              <rect
                x="146"
                y="108"
                width="84"
                height="22"
                rx="6"
                fill={selectedId === 'deposition' ? '#E0F2FE' : '#F0F9FF'}
                stroke={selectedId === 'deposition' ? '#0284C7' : '#7DD3FC'}
                strokeWidth={selectedId === 'deposition' ? '1.8' : '1'}
              />
              <text x="188" y="123" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#075985">
                ▼ Ngưng kết
              </text>
            </g>

            <g className="cursor-pointer" onClick={() => setSelectedId('vaporization')}>
              <rect
                x="316"
                y="84"
                width="86"
                height="22"
                rx="6"
                fill={selectedId === 'vaporization' ? '#FFEDD5' : '#FFF7ED'}
                stroke={selectedId === 'vaporization' ? '#EA580C' : '#FDBA74'}
                strokeWidth={selectedId === 'vaporization' ? '1.8' : '1'}
              />
              <text x="359" y="99" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#9A3412">
                ▲ Hóa hơi
              </text>
            </g>

            <g className="cursor-pointer" onClick={() => setSelectedId('condensation')}>
              <rect
                x="236"
                y="108"
                width="84"
                height="22"
                rx="6"
                fill={selectedId === 'condensation' ? '#E0F2FE' : '#F0F9FF'}
                stroke={selectedId === 'condensation' ? '#0284C7' : '#7DD3FC'}
                strokeWidth={selectedId === 'condensation' ? '1.8' : '1'}
              />
              <text x="278" y="123" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#075985">
                ▼ Ngưng tụ
              </text>
            </g>

            <g className="cursor-pointer" onClick={() => setSelectedId('melting')}>
              <rect
                x="174"
                y="153"
                width="112"
                height="21"
                rx="6"
                fill={selectedId === 'melting' ? '#FFEDD5' : '#FFF7ED'}
                stroke={selectedId === 'melting' ? '#EA580C' : '#FDBA74'}
                strokeWidth={selectedId === 'melting' ? '1.8' : '1'}
              />
              <text x="230" y="167" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#9A3412">
                ▲ Nóng chảy →
              </text>
            </g>

            <g className="cursor-pointer" onClick={() => setSelectedId('freezing')}>
              <rect
                x="174"
                y="186"
                width="112"
                height="21"
                rx="6"
                fill={selectedId === 'freezing' ? '#E0F2FE' : '#F0F9FF'}
                stroke={selectedId === 'freezing' ? '#0284C7' : '#7DD3FC'}
                strokeWidth={selectedId === 'freezing' ? '1.8' : '1'}
              />
              <text x="230" y="200" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#075985">
                ← ▼ Đông đặc
              </text>
            </g>

            {/* 3 State Nodes */}
            <rect x="178" y="12" width="104" height="40" rx="10" fill="url(#gasNodeGrad)" />
            <text x="230" y="36" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
              THỂ KHÍ
            </text>

            <rect x="40" y="156" width="100" height="44" rx="10" fill="url(#solidNodeGrad)" />
            <text x="90" y="182" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
              THỂ RẮN
            </text>

            <rect x="320" y="156" width="100" height="44" rx="10" fill="url(#liquidNodeGrad)" />
            <text x="370" y="182" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
              THỂ LỎNG
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {PHASE_PROCESSES.map((proc) => (
              <button
                key={proc.id}
                type="button"
                onClick={() => setSelectedId(proc.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedId === proc.id
                    ? proc.isEndothermic
                      ? 'bg-orange-600 border-orange-600 text-white'
                      : 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {proc.name}
              </button>
            ))}
          </div>

          <div
            className={`p-4 rounded-xl border bg-white space-y-2 ${
              active.isEndothermic ? 'border-orange-300' : 'border-sky-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-serif text-base font-semibold text-slate-900">
                {active.name} ({active.fromTo})
              </span>
              <span
                className={`text-[11px] font-bold ${
                  active.isEndothermic ? 'text-orange-700' : 'text-sky-700'
                }`}
              >
                {active.heat}
              </span>
            </div>
            <MathText text={active.detail} className="text-xs text-slate-700 leading-relaxed" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 3. WATER HEATING CURVE (CHƯƠNG 1 - CHỦ ĐỀ 6)
 * ────────────────────────────────────────────────────────────────────────── */
const WATER_STAGES = [
  {
    id: 'AB',
    title: 'Đoạn AB · Nước đá tăng nhiệt độ',
    tempRange: 't < 0°C → 0°C',
    phase: 'Thể Rắn (chỉ có nước đá)',
    formula: '$Q_1 = m\\,c_{\\text{đá}}\\,\\Delta t_1$',
    colorHex: '#0284C7',
    note: 'Độ dốc lớn vì $c_{\\text{đá}} \\approx 2100\\text{ J/(kg}\\cdot\\text{K)}$ nhỏ hơn nước lỏng (~4200).',
  },
  {
    id: 'BC',
    title: 'Đoạn BC · Quá trình nóng chảy',
    tempRange: 'Giữ nguyên tại 0°C',
    phase: 'Hỗn hợp Rắn + Lỏng cùng tồn tại',
    formula: '$Q_2 = \\lambda\\,m$',
    colorHex: '#0D9488',
    note: 'Nhiệt độ KHÔNG ĐỔI dù vẫn nhận nhiệt; ẩn nhiệt $\\lambda$ dùng để phá vỡ mạng tinh thể đá.',
  },
  {
    id: 'CD',
    title: 'Đoạn CD · Nước lỏng nóng lên',
    tempRange: '0°C → 100°C',
    phase: 'Thể Lỏng (nước nguyên chất)',
    formula: '$Q_3 = m\\,c_{\\text{nước}}\\,\\Delta t_2$',
    colorHex: '#059669',
    note: 'Độ dốc thoai thoải hơn AB vì $c_{\\text{nước}} \\approx 4200\\text{ J/(kg}\\cdot\\text{K)}$ lớn gấp đôi đá.',
  },
  {
    id: 'DE',
    title: 'Đoạn DE · Quá trình sôi / hóa hơi',
    tempRange: 'Giữ nguyên tại 100°C (ở 1 atm)',
    phase: 'Hỗn hợp Lỏng + Hơi cùng tồn tại',
    formula: '$Q_4 = L\\,m$',
    colorHex: '#F59E0B',
    note: 'Đoạn nằm ngang rất dài vì $L \\approx 2,26\\cdot 10^6\\text{ J/kg}$ lớn gấp ~6,8 lần $\\lambda$.',
  },
  {
    id: 'EF',
    title: 'Đoạn EF · Hơi nước quá nhiệt',
    tempRange: 't > 100°C',
    phase: 'Thể Khí / Hơi',
    formula: '$Q_5 = m\\,c_{\\text{hơi}}\\,\\Delta t_3$',
    colorHex: '#EA580C',
    note: 'Sau khi hóa hơi hoàn toàn, hơi nước tiếp tục nhận nhiệt để tăng nhiệt độ.',
  },
] as const;

function WaterHeatingCurveDiagram() {
  const [stageId, setStageId] = useState<string>('BC');
  const stage = WATER_STAGES.find((s) => s.id === stageId) || WATER_STAGES[1];

  return (
    <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-sky-50/60 via-white to-orange-50/70 p-4 sm:p-5 space-y-4">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-orange-800">
          Đồ thị màu tương tác quá trình chuyển thể của nước (t, Q) ở 1 atm
        </div>
        <p className="text-xs text-slate-600">
          Chọn từng đoạn AB, BC, CD, DE, EF để xem sự chuyển màu pha từ băng lạnh sang hơi nóng
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-3">
          <svg
            viewBox="0 0 460 220"
            className="w-full h-auto"
            role="img"
            aria-label="Đồ thị nhiệt độ theo nhiệt lượng của nước qua 5 giai đoạn"
          >
            {/* Axes */}
            <line x1="48" y1="192" x2="438" y2="192" stroke="#475569" strokeWidth="1.6" />
            <line x1="48" y1="204" x2="48" y2="16" stroke="#475569" strokeWidth="1.6" />
            <text x="444" y="196" fontSize="11" fontWeight="700" fill="#0F172A">Q (τ)</text>
            <text x="14" y="22" fontSize="11" fontWeight="700" fill="#0F172A">t (°C)</text>

            {/* Horizontal guides 0°C and 100°C */}
            <line x1="48" y1="152" x2="430" y2="152" stroke="#BAE6FD" strokeDasharray="4 3" />
            <text x="42" y="156" textAnchor="end" fontSize="10" fontWeight="700" fill="#0284C7">0°</text>

            <line x1="48" y1="62" x2="430" y2="62" stroke="#FDE68A" strokeDasharray="4 3" />
            <text x="42" y="66" textAnchor="end" fontSize="10" fontWeight="700" fill="#D97706">100°</text>

            {[
              { id: 'AB', x1: 56, y1: 184, x2: 92, y2: 152, mx: 64, my: 162, color: '#0284C7' },
              { id: 'BC', x1: 92, y1: 152, x2: 148, y2: 152, mx: 120, my: 141, color: '#0D9488' },
              { id: 'CD', x1: 148, y1: 152, x2: 228, y2: 62, mx: 174, my: 102, color: '#059669' },
              { id: 'DE', x1: 228, y1: 62, x2: 378, y2: 62, mx: 303, my: 50, color: '#F59E0B' },
              { id: 'EF', x1: 378, y1: 62, x2: 422, y2: 22, mx: 392, my: 34, color: '#EA580C' },
            ].map((seg) => {
              const activeSeg = stageId === seg.id;
              return (
                <g
                  key={seg.id}
                  className="cursor-pointer"
                  onClick={() => setStageId(seg.id)}
                >
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke="transparent"
                    strokeWidth="16"
                  />
                  {activeSeg && (
                    <line
                      x1={seg.x1}
                      y1={seg.y1}
                      x2={seg.x2}
                      y2={seg.y2}
                      stroke={seg.color}
                      strokeOpacity="0.25"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                  )}
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke={seg.color}
                    strokeWidth={activeSeg ? '5' : '3.2'}
                    strokeLinecap="round"
                  />
                  <text
                    x={seg.mx}
                    y={seg.my}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={seg.color}
                  >
                    {seg.id}
                  </text>
                </g>
              );
            })}

            {[
              { x: 56, y: 184, lbl: 'A', dx: -8, dy: 12, color: '#0284C7' },
              { x: 92, y: 152, lbl: 'B', dx: -6, dy: -8, color: '#0D9488' },
              { x: 148, y: 152, lbl: 'C', dx: 6, dy: 14, color: '#059669' },
              { x: 228, y: 62, lbl: 'D', dx: -6, dy: -8, color: '#F59E0B' },
              { x: 378, y: 62, lbl: 'E', dx: 6, dy: 14, color: '#EA580C' },
              { x: 422, y: 22, lbl: 'F', dx: 8, dy: 4, color: '#DC2626' },
            ].map((pt) => (
              <g key={pt.lbl}>
                <circle cx={pt.x} cy={pt.y} r="4.2" fill={pt.color} stroke="#FFFFFF" strokeWidth="1.4" />
                <text x={pt.x + pt.dx} y={pt.y + pt.dy} fontSize="10" fontWeight="700" fill="#1E293B">
                  {pt.lbl}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {WATER_STAGES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStageId(st.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  stageId === st.id
                    ? 'bg-orange-600 border-orange-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Đoạn {st.id}
              </button>
            ))}
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
            <div className="font-serif text-base font-semibold text-slate-900">
              {stage.title}
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <div>
                Nhiệt độ: <strong className="text-slate-900">{stage.tempRange}</strong>
              </div>
              <div>
                Trạng thái: <strong style={{ color: stage.colorHex }}>{stage.phase}</strong>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-950">
              <MathText text={stage.formula} inline />
            </div>
            <MathText text={stage.note} className="text-xs text-slate-700 leading-relaxed" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 4. THERMOMETER SCALES (CHƯƠNG 1 - CHỦ ĐỀ 4)
 * ────────────────────────────────────────────────────────────────────────── */
function ThermometerScalesDiagram() {
  const [celsius, setCelsius] = useState<number>(25);
  const kelvin = Number((celsius + 273.15).toFixed(2));
  const fahrenheit = Number((32 + 1.8 * celsius).toFixed(1));

  return (
    <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-sky-50/60 via-white to-amber-50/70 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-orange-800">
            Thước quy đổi tương tác 3 thang nhiệt độ (°C · K · °F)
          </div>
          <p className="text-xs text-slate-600">
            Kéo thanh trượt nhiệt độ để quan sát đối chiếu trực tiếp và các mốc chuẩn vật lí
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: '0 K (−273,15°C)', val: -273.15 },
            { label: 'Nước đá (0°C)', val: 0 },
            { label: 'Thân nhiệt (37°C)', val: 37 },
            { label: 'Nước sôi (100°C)', val: 100 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setCelsius(preset.val)}
              className="px-2.5 py-1 rounded-lg border border-orange-200 bg-white text-[11px] font-semibold text-orange-800 hover:bg-orange-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-900 tabular-nums">
          <span>Mức nhiệt độ đang xét: {celsius.toFixed(2)} °C</span>
          <span className="text-slate-500">Dải mô phỏng: −273,15 °C → 150 °C</span>
        </div>
        <input
          type="range"
          min={-273.15}
          max={150}
          step={0.5}
          value={celsius}
          onChange={(e) => setCelsius(Number(e.target.value))}
          aria-label="Điều chỉnh nhiệt độ Celsius"
          className="w-full accent-orange-600 cursor-pointer"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-800">
            Thang Celsius (°C)
          </div>
          <div className="font-serif text-2xl font-semibold text-sky-950 tabular-nums mt-1">
            {celsius.toFixed(2)} °C
          </div>
          <div className="text-[11px] text-sky-700 mt-1">
            Mốc chuẩn: 0°C (tan) – 100°C (sôi)
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Thang Kelvin (SI)
          </div>
          <div className="font-serif text-2xl font-semibold text-emerald-950 tabular-nums mt-1">
            {kelvin.toFixed(2)} K
          </div>
          <div className="text-[11px] text-emerald-700 mt-1">
            T(K) = t(°C) + 273,15 · Không âm
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
            Thang Fahrenheit (°F)
          </div>
          <div className="font-serif text-2xl font-semibold text-amber-950 tabular-nums mt-1">
            {fahrenheit.toFixed(1)} °F
          </div>
          <div className="text-[11px] text-amber-700 mt-1">
            t(°F) = 32 + 1,8·t(°C) · 32°F – 212°F
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 5. FIRST LAW SIGNS (CHƯƠNG 1 - CHỦ ĐỀ 3)
 * ────────────────────────────────────────────────────────────────────────── */
function FirstLawSignsDiagram() {
  const [qMode, setQMode] = useState<'in' | 'out'>('in');
  const [aMode, setAMode] = useState<'in' | 'out'>('out');

  const qDesc =
    qMode === 'in'
      ? { sign: 'Q > 0', title: 'Hệ NHẬN nhiệt lượng', example: 'Đun nóng xi-lanh khí trên bếp' }
      : { sign: 'Q < 0', title: 'Hệ TỎA / TRUYỀN nhiệt', example: 'Khí truyền nhiệt ra môi trường lạnh' };

  const aDesc =
    aMode === 'in'
      ? { sign: 'A > 0', title: 'Hệ NHẬN công (bị nén)', example: 'Đẩy pit-tông nén khối khí lại (ΔV < 0)' }
      : { sign: 'A < 0', title: 'Hệ THỰC HIỆN / SINH công', example: 'Khí nóng dãn nở đẩy pit-tông đi ra (ΔV > 0)' };

  const duConclusion =
    qMode === 'in' && aMode === 'in'
      ? 'Chắc chắn ΔU > 0 (Nội năng tăng lên)'
      : qMode === 'out' && aMode === 'out'
        ? 'Chắc chắn ΔU < 0 (Nội năng giảm đi)'
        : 'Dấu của ΔU = A + Q phụ thuộc vào độ lớn |A| hay |Q| lớn hơn';

  return (
    <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50/70 via-white to-amber-50/70 p-4 sm:p-5 space-y-4">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-orange-800">
          Bảng tương tác Quy ước dấu Định luật I NĐLH (ΔU = A + Q)
        </div>
        <p className="text-xs text-slate-600">
          Chọn chiều trao đổi nhiệt và công của khối khí để kiểm tra dấu chuẩn xác
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
          <div className="text-xs font-bold text-slate-900">1. Trao đổi nhiệt (Q)</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setQMode('in')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                qMode === 'in'
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              Nhận nhiệt (+Q)
            </button>
            <button
              type="button"
              onClick={() => setQMode('out')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                qMode === 'out'
                  ? 'bg-orange-600 border-orange-600 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              Tỏa nhiệt (−Q)
            </button>
          </div>
          <div className="text-xs text-slate-700">
            <strong className={qMode === 'in' ? 'text-emerald-700' : 'text-orange-700'}>
              {qDesc.sign}
            </strong>{' '}
            · {qDesc.title} ({qDesc.example}).
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
          <div className="text-xs font-bold text-slate-900">2. Trao đổi công (A)</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAMode('in')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                aMode === 'in'
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              Nhận công (+A)
            </button>
            <button
              type="button"
              onClick={() => setAMode('out')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                aMode === 'out'
                  ? 'bg-rose-600 border-rose-600 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              Sinh công (−A)
            </button>
          </div>
          <div className="text-xs text-slate-700">
            <strong className={aMode === 'in' ? 'text-sky-700' : 'text-rose-700'}>
              {aDesc.sign}
            </strong>{' '}
            · {aDesc.title} ({aDesc.example}).
          </div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
        Hệ quả ΔU = A + Q: {duConclusion}.
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 6. GAS PROCESS GRAPHS (CHƯƠNG 2 - CHỦ ĐỀ 6)
 * ────────────────────────────────────────────────────────────────────────── */
type GasIsoProcess = 'isothermal' | 'isobaric' | 'isochoric';

function GasProcessGraphsDiagram() {
  const [proc, setProc] = useState<GasIsoProcess>('isothermal');

  return (
    <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50/80 via-white to-indigo-50/70 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-sky-800">
            Ma trận 3 hệ trục đồ thị đẳng quá trình (p–V · V–T · p–T)
          </div>
          <p className="text-xs text-slate-600">
            Chọn đẳng quá trình để đối chiếu hình dạng đường biểu diễn và quy tắc so sánh hai đường đồng đẳng
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'isothermal', label: 'Đẳng nhiệt (T = const)' },
              { id: 'isobaric', label: 'Đẳng áp (p = const)' },
              { id: 'isochoric', label: 'Đẳng tích (V = const)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setProc(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                proc === item.id
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-sky-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Panel 1: (p, V) */}
        <div className="bg-white rounded-xl border border-sky-200 p-3 space-y-2">
          <div className="text-xs font-bold text-sky-900 text-center">Hệ trục (p, V)</div>
          <svg viewBox="0 0 180 140" className="w-full h-auto">
            <line x1="26" y1="118" x2="164" y2="118" stroke="#475569" strokeWidth="1.5" />
            <line x1="26" y1="118" x2="26" y2="14" stroke="#475569" strokeWidth="1.5" />
            <text x="166" y="122" fontSize="10" fontWeight="700" fill="#0F172A">V</text>
            <text x="16" y="18" fontSize="10" fontWeight="700" fill="#0F172A">p</text>
            <text x="16" y="128" fontSize="9.5" fill="#64748B">O</text>

            {proc === 'isothermal' && (
              <>
                <path d="M 42 26 Q 58 88 148 104" fill="none" stroke="#0284C7" strokeWidth="2.6" />
                <path d="M 60 22 Q 82 74 156 90" fill="none" stroke="#EA580C" strokeWidth="2.6" />
                <text x="128" y="100" fontSize="9.5" fontWeight="700" fill="#0284C7">T₁</text>
                <text x="132" y="79" fontSize="9.5" fontWeight="700" fill="#EA580C">T₂ &gt; T₁</text>
              </>
            )}
            {proc === 'isobaric' && (
              <>
                <line x1="42" y1="54" x2="148" y2="54" stroke="#0284C7" strokeWidth="2.8" />
                <line x1="26" y1="54" x2="42" y2="54" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="118" y="45" fontSize="9.5" fontWeight="700" fill="#0284C7">p = const</text>
              </>
            )}
            {proc === 'isochoric' && (
              <>
                <line x1="88" y1="28" x2="88" y2="104" stroke="#4F46E5" strokeWidth="2.8" />
                <line x1="88" y1="104" x2="88" y2="118" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="94" y="42" fontSize="9.5" fontWeight="700" fill="#4F46E5">V = const</text>
              </>
            )}
          </svg>
          <div className="text-[11px] text-slate-600 text-center">
            {proc === 'isothermal'
              ? 'Đường Hypebol · Đường xa O hơn có T lớn hơn'
              : proc === 'isobaric'
                ? 'Đường thẳng song song trục V (vuông góc p)'
                : 'Đường thẳng song song trục p (vuông góc V)'}
          </div>
        </div>

        {/* Panel 2: (V, T) */}
        <div className="bg-white rounded-xl border border-sky-200 p-3 space-y-2">
          <div className="text-xs font-bold text-sky-900 text-center">Hệ trục (V, T)</div>
          <svg viewBox="0 0 180 140" className="w-full h-auto">
            <line x1="26" y1="118" x2="164" y2="118" stroke="#475569" strokeWidth="1.5" />
            <line x1="26" y1="118" x2="26" y2="14" stroke="#475569" strokeWidth="1.5" />
            <text x="166" y="122" fontSize="10" fontWeight="700" fill="#0F172A">T</text>
            <text x="16" y="18" fontSize="10" fontWeight="700" fill="#0F172A">V</text>
            <text x="16" y="128" fontSize="9.5" fill="#64748B">O</text>

            {proc === 'isothermal' && (
              <>
                <line x1="94" y1="28" x2="94" y2="104" stroke="#0284C7" strokeWidth="2.8" />
                <line x1="94" y1="104" x2="94" y2="118" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="100" y="42" fontSize="9.5" fontWeight="700" fill="#0284C7">T = const</text>
              </>
            )}
            {proc === 'isobaric' && (
              <>
                <line x1="26" y1="118" x2="54" y2="96" stroke="#94A3B8" strokeDasharray="3 2" />
                <line x1="54" y1="96" x2="132" y2="34" stroke="#EA580C" strokeWidth="2.6" />
                <line x1="26" y1="118" x2="56" y2="106" stroke="#94A3B8" strokeDasharray="3 2" />
                <line x1="56" y1="106" x2="152" y2="66" stroke="#0284C7" strokeWidth="2.6" />
                <text x="122" y="28" fontSize="9.5" fontWeight="700" fill="#EA580C">p₁ &lt; p₂</text>
                <text x="140" y="80" fontSize="9.5" fontWeight="700" fill="#0284C7">p₂</text>
              </>
            )}
            {proc === 'isochoric' && (
              <>
                <line x1="48" y1="54" x2="150" y2="54" stroke="#4F46E5" strokeWidth="2.8" />
                <line x1="26" y1="54" x2="48" y2="54" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="118" y="45" fontSize="9.5" fontWeight="700" fill="#4F46E5">V = const</text>
              </>
            )}
          </svg>
          <div className="text-[11px] text-slate-600 text-center">
            {proc === 'isothermal'
              ? 'Đường thẳng vuông góc trục T'
              : proc === 'isobaric'
                ? 'Kéo dài qua O · Dốc hơn có p NHỎ hơn'
                : 'Đường thẳng song song trục T (vuông góc V)'}
          </div>
        </div>

        {/* Panel 3: (p, T) */}
        <div className="bg-white rounded-xl border border-sky-200 p-3 space-y-2">
          <div className="text-xs font-bold text-sky-900 text-center">Hệ trục (p, T)</div>
          <svg viewBox="0 0 180 140" className="w-full h-auto">
            <line x1="26" y1="118" x2="164" y2="118" stroke="#475569" strokeWidth="1.5" />
            <line x1="26" y1="118" x2="26" y2="14" stroke="#475569" strokeWidth="1.5" />
            <text x="166" y="122" fontSize="10" fontWeight="700" fill="#0F172A">T</text>
            <text x="16" y="18" fontSize="10" fontWeight="700" fill="#0F172A">p</text>
            <text x="16" y="128" fontSize="9.5" fill="#64748B">O</text>

            {proc === 'isothermal' && (
              <>
                <line x1="94" y1="28" x2="94" y2="104" stroke="#0284C7" strokeWidth="2.8" />
                <line x1="94" y1="104" x2="94" y2="118" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="100" y="42" fontSize="9.5" fontWeight="700" fill="#0284C7">T = const</text>
              </>
            )}
            {proc === 'isobaric' && (
              <>
                <line x1="48" y1="54" x2="150" y2="54" stroke="#0284C7" strokeWidth="2.8" />
                <line x1="26" y1="54" x2="48" y2="54" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="118" y="45" fontSize="9.5" fontWeight="700" fill="#0284C7">p = const</text>
              </>
            )}
            {proc === 'isochoric' && (
              <>
                <line x1="26" y1="118" x2="54" y2="96" stroke="#94A3B8" strokeDasharray="3 2" />
                <line x1="54" y1="96" x2="132" y2="34" stroke="#EA580C" strokeWidth="2.6" />
                <line x1="26" y1="118" x2="56" y2="106" stroke="#94A3B8" strokeDasharray="3 2" />
                <line x1="56" y1="106" x2="152" y2="66" stroke="#4F46E5" strokeWidth="2.6" />
                <text x="122" y="28" fontSize="9.5" fontWeight="700" fill="#EA580C">V₁ &lt; V₂</text>
                <text x="140" y="80" fontSize="9.5" fontWeight="700" fill="#4F46E5">V₂</text>
              </>
            )}
          </svg>
          <div className="text-[11px] text-slate-600 text-center">
            {proc === 'isothermal'
              ? 'Đường thẳng vuông góc trục T'
              : proc === 'isobaric'
                ? 'Đường thẳng song song trục T (vuông góc p)'
                : 'Kéo dài qua O · Dốc hơn có V NHỎ hơn'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 7. MERCURY TUBE ORIENTATIONS (CHƯƠNG 2 - CHỦ ĐỀ 6)
 * ────────────────────────────────────────────────────────────────────────── */
const MERCURY_POSTURES = [
  {
    id: 'horizontal',
    label: '1. Nằm ngang',
    formula: '$p = p_0$',
    reason: 'Trọng lực cột thủy ngân hướng vuông góc với trục ống nên không gây áp suất dọc theo ống.',
  },
  {
    id: 'up',
    label: '2. Đứng, miệng lên',
    formula: '$p = p_0 + h$',
    reason: 'Khối khí ở đáy phải đỡ cả khí quyển $p_0$ và toàn bộ cột thủy ngân dài $h$ đè xuống.',
  },
  {
    id: 'down',
    label: '3. Đứng, miệng xuống',
    formula: '$p = p_0 - h$',
    reason: 'Khí quyển $p_0$ từ dưới đẩy lên phải cân bằng với áp suất khí $p$ và trọng lực cột Hg kéo xuống ($p + h = p_0$).',
  },
  {
    id: 'tilt_up',
    label: '4. Nghiêng α, miệng lên',
    formula: '$p = p_0 + h\\sin\\alpha$',
    reason: 'Thành phần trọng lực cột Hg dọc trục ống là $h\\sin\\alpha$ (với $\\alpha$ hợp bởi ống và phương ngang; nếu góc $\\beta$ hợp phương thẳng đứng thì dùng $h\\cos\\beta$).',
  },
  {
    id: 'tilt_down',
    label: '5. Nghiêng α, miệng xuống',
    formula: '$p = p_0 - h\\sin\\alpha$',
    reason: 'Áp suất khí bên trong nhỏ hơn khí quyển một lượng bằng hình chiếu thẳng đứng của cột Hg: $h\\sin\\alpha$.',
  },
] as const;

function MercuryTubeDiagram() {
  const [postureId, setPostureId] = useState<string>('up');
  const active =
    MERCURY_POSTURES.find((p) => p.id === postureId) || MERCURY_POSTURES[1];

  return (
    <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50/75 via-white to-cyan-50/70 p-4 sm:p-5 space-y-4">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-sky-800">
          5 tư thế ống thủy ngân giam khí (cùng đơn vị mmHg hoặc cmHg)
        </div>
        <p className="text-xs text-slate-600">
          Chọn từng tư thế đặt ống để xem phân tích cân bằng áp suất cột thủy ngân dài h
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {MERCURY_POSTURES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPostureId(p.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              postureId === p.id
                ? 'bg-sky-600 border-sky-600 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-sky-50'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 bg-white rounded-xl border border-sky-200 p-3 flex items-center justify-center">
          <svg viewBox="0 0 220 150" className="w-full max-w-[230px] h-auto">
            {postureId === 'horizontal' && (
              <g>
                <rect x="28" y="58" width="164" height="32" rx="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
                <rect x="96" y="59" width="52" height="30" fill="#475569" />
                <text x="62" y="78" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369A1">Khí (p)</text>
                <text x="122" y="78" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">Hg (h)</text>
                <text x="174" y="78" textAnchor="middle" fontSize="10" fontWeight="700" fill="#EA580C">p₀</text>
              </g>
            )}
            {postureId === 'up' && (
              <g>
                <rect x="92" y="18" width="36" height="118" rx="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
                <rect x="93" y="44" width="34" height="42" fill="#475569" />
                <text x="110" y="114" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369A1">Khí</text>
                <text x="110" y="69" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">Hg (h)</text>
                <text x="110" y="13" textAnchor="middle" fontSize="10" fontWeight="700" fill="#EA580C">↓ p₀</text>
              </g>
            )}
            {postureId === 'down' && (
              <g>
                <rect x="92" y="14" width="36" height="118" rx="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
                <rect x="93" y="64" width="34" height="42" fill="#475569" />
                <text x="110" y="42" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369A1">Khí</text>
                <text x="110" y="89" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">Hg (h)</text>
                <text x="110" y="145" textAnchor="middle" fontSize="10" fontWeight="700" fill="#EA580C">↑ p₀</text>
              </g>
            )}
            {postureId === 'tilt_up' && (
              <g>
                <line x1="30" y1="120" x2="180" y2="120" stroke="#CBD5E1" strokeDasharray="4 3" />
                <g transform="rotate(-35 70 112)">
                  <rect x="52" y="92" width="136" height="28" rx="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
                  <rect x="110" y="93" width="44" height="26" fill="#475569" />
                  <text x="80" y="110" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0369A1">Khí</text>
                  <text x="132" y="110" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">Hg</text>
                </g>
                <text x="118" y="113" fontSize="10" fontWeight="700" fill="#D97706">α</text>
                <text x="180" y="42" fontSize="10" fontWeight="700" fill="#EA580C">p₀ ↙</text>
              </g>
            )}
            {postureId === 'tilt_down' && (
              <g>
                <line x1="30" y1="120" x2="180" y2="120" stroke="#CBD5E1" strokeDasharray="4 3" />
                <g transform="rotate(35 70 46)">
                  <rect x="52" y="32" width="136" height="28" rx="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
                  <rect x="110" y="33" width="44" height="26" fill="#475569" />
                  <text x="80" y="50" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0369A1">Khí</text>
                  <text x="132" y="50" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">Hg</text>
                </g>
                <text x="128" y="113" fontSize="10" fontWeight="700" fill="#D97706">α</text>
                <text x="184" y="115" fontSize="10" fontWeight="700" fill="#EA580C">↖ p₀</text>
              </g>
            )}
          </svg>
        </div>

        <div className="md:col-span-7 p-4 rounded-xl bg-white border border-sky-200 space-y-2">
          <div className="font-serif text-base font-semibold text-slate-900">
            {active.label}
          </div>
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-sm font-semibold text-sky-900">
            <MathText text={active.formula} inline />
          </div>
          <MathText text={active.reason} className="text-xs text-slate-700 leading-relaxed" />
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 8. MAGNETIC FIELD & RIGHT-HAND RULE (CHƯƠNG 3 - CHỦ ĐỀ 1)
 * ────────────────────────────────────────────────────────────────────────── */
const MAGNETIC_SHAPES = [
  {
    id: 'straight',
    label: '1. Dây thẳng dài',
    formula: '$B = 2\\cdot 10^{-7}\\frac{I}{r}$',
    rule: 'Ngón cái chỉ chiều dòng điện $I$ $\\Rightarrow$ 4 ngón tay khum lại chỉ chiều đường sức từ tròn đồng tâm quanh dây.',
  },
  {
    id: 'loop',
    label: '2. Khung dây tròn',
    formula: '$B = 2\\pi\\cdot 10^{-7}\\frac{NI}{R}$',
    rule: '4 ngón tay khum theo chiều dòng điện $I$ chạy trên vòng dây $\\Rightarrow$ ngón cái choãi ra chỉ chiều $\\vec{B}$ tại tâm.',
  },
  {
    id: 'solenoid',
    label: '3. Ống dây Solenoid',
    formula: '$B = 4\\pi\\cdot 10^{-7}\\frac{NI}{l} = 4\\pi\\cdot 10^{-7}nI$',
    rule: 'Từ trường trong lòng ống dây là từ trường ĐỀU: các đường sức song song, cách đều nhau, đi vào mặt Nam và đi ra mặt Bắc.',
  },
] as const;

function MagneticRightHandDiagram() {
  const [shapeId, setShapeId] = useState<'straight' | 'loop' | 'solenoid'>('straight');
  const active = MAGNETIC_SHAPES.find((s) => s.id === shapeId) || MAGNETIC_SHAPES[0];

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/75 via-white to-cyan-50/70 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-800">
            Mô hình đường sức từ &amp; Quy tắc nắm tay phải (3 dạng dòng điện)
          </div>
          <p className="text-xs text-slate-600">
            Màu đỏ là chiều dòng điện I · Màu xanh lơ là các đường sức từ B
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MAGNETIC_SHAPES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setShapeId(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                shapeId === s.id
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-indigo-50'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 bg-white rounded-xl border border-indigo-200 p-3 flex items-center justify-center">
          <svg viewBox="0 0 240 155" className="w-full max-w-[250px] h-auto">
            {shapeId === 'straight' && (
              <g>
                <ellipse cx="120" cy="82" rx="76" ry="26" fill="none" stroke="#0284C7" strokeWidth="2.2" />
                <ellipse cx="120" cy="82" rx="48" ry="16" fill="none" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="4 3" />
                <line x1="120" y1="142" x2="120" y2="18" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" />
                <polygon points="120,12 114,24 126,24" fill="#DC2626" />
                <polygon points="186,93 196,82 183,79" fill="#0284C7" />
                <text x="132" y="28" fontSize="11" fontWeight="700" fill="#DC2626">I (lên)</text>
                <text x="184" y="114" fontSize="10.5" fontWeight="700" fill="#0284C7">B</text>
              </g>
            )}

            {shapeId === 'loop' && (
              <g>
                <ellipse cx="120" cy="78" rx="60" ry="44" fill="none" stroke="#DC2626" strokeWidth="3.5" />
                <polygon points="120,30 109,34 114,42" fill="#DC2626" />
                <line x1="120" y1="138" x2="120" y2="20" stroke="#0284C7" strokeWidth="2.6" strokeDasharray="5 3" />
                <polygon points="120,14 115,24 125,24" fill="#0284C7" />
                <circle cx="120" cy="78" r="4" fill="#4F46E5" />
                <text x="130" y="24" fontSize="11" fontWeight="700" fill="#0284C7">B tại tâm</text>
                <text x="176" y="48" fontSize="11" fontWeight="700" fill="#DC2626">I</text>
              </g>
            )}

            {shapeId === 'solenoid' && (
              <g>
                <rect x="44" y="48" width="152" height="58" rx="8" fill="#EEF2FF" stroke="#818CF8" strokeWidth="1.5" />
                {[62, 86, 110, 134, 158, 180].map((x) => (
                  <path
                    key={x}
                    d={`M ${x} 46 Q ${x + 10} 77 ${x} 108`}
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="2.4"
                  />
                ))}
                <line x1="20" y1="77" x2="222" y2="77" stroke="#0284C7" strokeWidth="2.6" />
                <line x1="36" y1="62" x2="208" y2="62" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="4 3" />
                <line x1="36" y1="92" x2="208" y2="92" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="4 3" />
                <polygon points="224,77 213,72 213,82" fill="#0284C7" />
                <text x="206" y="42" fontSize="11" fontWeight="700" fill="#0284C7">Cực Bắc (N)</text>
                <text x="22" y="42" fontSize="11" fontWeight="700" fill="#4F46E5">Cực Nam (S)</text>
              </g>
            )}
          </svg>
        </div>

        <div className="md:col-span-7 p-4 rounded-xl bg-white border border-indigo-200 space-y-2">
          <div className="font-serif text-base font-semibold text-slate-900">
            {active.label}
          </div>
          <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-sm font-semibold text-indigo-950">
            <MathText text={active.formula} inline />
          </div>
          <MathText text={active.rule} className="text-xs text-slate-700 leading-relaxed" />
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 9. EM WAVE & LORENTZ DEFLECTION (CHƯƠNG 3 - CHỦ ĐỀ 3)
 * ────────────────────────────────────────────────────────────────────────── */
function EmWaveLorentzDiagram() {
  const [mode, setMode] = useState<'wave' | 'lorentz'>('wave');

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/75 via-white to-orange-50/60 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-800">
            Trực quan hóa Sóng điện từ &amp; Quỹ đạo hạt mang điện trong từ trường
          </div>
          <p className="text-xs text-slate-600">
            Chuyển chế độ để xem tam diện thuận (E, B, v) hoặc quỹ đạo tròn của hạt q+ / q−
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setMode('wave')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              mode === 'wave'
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-indigo-50'
            }`}
          >
            Sóng điện từ (E ⊥ B ⊥ v)
          </button>
          <button
            type="button"
            onClick={() => setMode('lorentz')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              mode === 'lorentz'
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-indigo-50'
            }`}
          >
            Lực Lorentz (q⁺ vs q⁻)
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-indigo-200 p-3">
        {mode === 'wave' ? (
          <svg viewBox="0 0 440 165" className="w-full h-auto" role="img" aria-label="Sóng điện từ với E và B vuông góc cùng pha">
            <line x1="24" y1="88" x2="416" y2="88" stroke="#059669" strokeWidth="2" />
            <polygon points="422,88 410,83 410,93" fill="#059669" />
            <text x="394" y="76" fontSize="11" fontWeight="700" fill="#059669">v (truyền sóng)</text>

            {/* Vertical E wave (Coral Orange) */}
            <path
              d="M 36 88 Q 76 18 116 88 T 196 88 T 276 88 T 356 88"
              fill="#F97316"
              fillOpacity="0.16"
              stroke="#EA580C"
              strokeWidth="2.5"
            />
            {[56, 76, 96, 136, 156, 176, 216, 236, 256, 296, 316, 336].map((x) => {
              const phase = ((x - 36) / 160) * 2 * Math.PI;
              const dy = -Math.sin(phase) * 34;
              return (
                <line key={x} x1={x} y1="88" x2={x} y2={88 + dy} stroke="#FB923C" strokeWidth="1.4" />
              );
            })}
            <text x="72" y="24" fontSize="11" fontWeight="700" fill="#EA580C">Điện trường E (đứng)</text>

            {/* Horizontal perspective B wave (Indigo) */}
            <path
              d="M 36 88 Q 92 122 116 88 T 196 88 T 276 88 T 356 88"
              fill="#4F46E5"
              fillOpacity="0.16"
              stroke="#4F46E5"
              strokeWidth="2.3"
              strokeDasharray="5 2"
            />
            <text x="150" y="148" fontSize="11" fontWeight="700" fill="#4F46E5">
              Từ trường B (nằm ngang) · E ⊥ B và luôn CÙNG PHA
            </text>
          </svg>
        ) : (
          <svg viewBox="0 0 440 165" className="w-full h-auto" role="img" aria-label="Quỹ đạo tròn của hạt dương và hạt âm trong từ trường đều">
            {/* Uniform B field crosses */}
            {[54, 110, 166, 222, 278, 334, 390].flatMap((x) =>
              [34, 82, 130].map((y) => (
                <text key={`${x}-${y}`} x={x} y={y} fontSize="12" fontWeight="700" fill="#CBD5E1" textAnchor="middle">
                  ⊗
                </text>
              ))
            )}
            <text x="396" y="22" fontSize="10.5" fontWeight="700" fill="#4F46E5">B (đi vào ⊗)</text>

            {/* Positive charge curving up */}
            <path d="M 80 120 Q 130 34 210 42" fill="none" stroke="#EA580C" strokeWidth="2.8" />
            <circle cx="80" cy="120" r="9" fill="#EA580C" />
            <text x="80" y="124" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">+</text>
            <text x="148" y="32" fontSize="11" fontWeight="700" fill="#EA580C">Hạt q⁺ lệch lên trên</text>

            {/* Negative charge curving down */}
            <path d="M 240 62 Q 290 132 364 128" fill="none" stroke="#0284C7" strokeWidth="2.8" />
            <circle cx="240" cy="62" r="9" fill="#0284C7" />
            <text x="240" y="66" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">−</text>
            <text x="296" y="148" fontSize="11" fontWeight="700" fill="#0284C7">Electron q⁻ lệch ngược chiều (R = mv/|q|B)</text>
          </svg>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 10. NUCLEAR RADIATION DEFLECTION & PENETRATION (CHƯƠNG 4 - CHỦ ĐỀ 3)
 * ────────────────────────────────────────────────────────────────────────── */
const RADIATION_RAYS = [
  {
    id: 'alpha',
    label: 'Tia α (⁴₂He)',
    colorClass: 'bg-orange-600 border-orange-600 text-white',
    badgeClass: 'bg-orange-50 border-orange-200 text-orange-950',
    charge: '+2e (khối lượng lớn)',
    deflection: 'Lệch về bản ÂM (−), độ lệch ÍT hơn β⁺ vì nặng hơn nhiều.',
    penetration: 'Đâm xuyên yếu nhất: chỉ đi vài cm trong không khí, bị tờ giấy chặn lại.',
  },
  {
    id: 'beta_minus',
    label: 'Tia β⁻ (⁰₋₁e)',
    colorClass: 'bg-sky-600 border-sky-600 text-white',
    badgeClass: 'bg-sky-50 border-sky-200 text-sky-950',
    charge: '−e (khối lượng rất nhỏ)',
    deflection: 'Lệch MẠNH về bản DƯƠNG (+).',
    penetration: 'Đâm xuyên trung bình: xuyên qua giấy, bị tấm nhôm dày vài mm chặn lại.',
  },
  {
    id: 'beta_plus',
    label: 'Tia β⁺ (⁰₊₁e)',
    colorClass: 'bg-violet-600 border-violet-600 text-white',
    badgeClass: 'bg-violet-50 border-violet-200 text-violet-950',
    charge: '+e (positron)',
    deflection: 'Lệch MẠNH về bản ÂM (−), cùng phía với α nhưng cong hơn nhiều.',
    penetration: 'Đâm xuyên tương đương tia β⁻ (bị tấm nhôm mỏng cản lại).',
  },
  {
    id: 'gamma',
    label: 'Tia γ (Phôtôn)',
    colorClass: 'bg-emerald-600 border-emerald-600 text-white',
    badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    charge: 'Không mang điện (q = 0)',
    deflection: 'Truyền THẲNG, KHÔNG bị lệch trong điện trường và từ trường.',
    penetration: 'Đâm xuyên MẠNH NHẤT: xuyên qua nhôm, phải dùng tấm chì hoặc bê tông dày.',
  },
] as const;

function NuclearRadiationDeflectionDiagram() {
  const [rayId, setRayId] = useState<'alpha' | 'beta_minus' | 'beta_plus' | 'gamma'>('alpha');
  const active = RADIATION_RAYS.find((r) => r.id === rayId) || RADIATION_RAYS[0];

  return (
    <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50/75 via-white to-emerald-50/70 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-violet-800">
            Phân tích tia phóng xạ α · β⁻ · β⁺ · γ trong điện trường &amp; Khả năng đâm xuyên
          </div>
          <p className="text-xs text-slate-600">
            Chọn từng loại tia để xem quỹ đạo lệch giữa hai bản tụ điện (+ / −) và vật liệu cản
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {RADIATION_RAYS.map((ray) => (
            <button
              key={ray.id}
              type="button"
              onClick={() => setRayId(ray.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                rayId === ray.id
                  ? ray.colorClass
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-violet-50'
              }`}
            >
              {ray.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 bg-white rounded-xl border border-violet-200 p-3">
          <svg
            viewBox="0 0 420 185"
            className="w-full h-auto"
            role="img"
            aria-label="Độ lệch của các tia phóng xạ trong điện trường đều"
          >
            {/* Source Box */}
            <rect x="18" y="76" width="46" height="36" rx="6" fill="#475569" />
            <text x="41" y="98" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">Nguồn</text>

            {/* Top Positive Plate (+) */}
            <rect x="92" y="16" width="210" height="14" rx="4" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.5" />
            <text x="197" y="27" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#B91C1C">
              Bản Dương (+ + + +)
            </text>

            {/* Bottom Negative Plate (-) */}
            <rect x="92" y="156" width="210" height="14" rx="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
            <text x="197" y="167" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369A1">
              Bản Âm (− − − −)
            </text>

            {/* Ray tracks */}
            <path
              d="M 64 94 Q 190 94 316 40"
              fill="none"
              stroke="#0284C7"
              strokeWidth={rayId === 'beta_minus' ? '4.5' : '2.2'}
              opacity={rayId === 'beta_minus' ? 1 : 0.45}
            />
            <text x="324" y="43" fontSize="11" fontWeight="700" fill="#0284C7">β⁻ (lệch mạnh về +)</text>

            <line
              x1="64"
              y1="94"
              x2="318"
              y2="94"
              stroke="#059669"
              strokeWidth={rayId === 'gamma' ? '4.5' : '2.2'}
              strokeDasharray="6 3"
              opacity={rayId === 'gamma' ? 1 : 0.5}
            />
            <text x="324" y="98" fontSize="11" fontWeight="700" fill="#059669">γ (truyền thẳng)</text>

            <path
              d="M 64 94 Q 200 96 318 122"
              fill="none"
              stroke="#EA580C"
              strokeWidth={rayId === 'alpha' ? '4.5' : '2.2'}
              opacity={rayId === 'alpha' ? 1 : 0.45}
            />
            <text x="324" y="125" fontSize="11" fontWeight="700" fill="#EA580C">α (lệch ít về −)</text>

            <path
              d="M 64 94 Q 186 98 292 148"
              fill="none"
              stroke="#7C3AED"
              strokeWidth={rayId === 'beta_plus' ? '4.5' : '2.2'}
              opacity={rayId === 'beta_plus' ? 1 : 0.45}
            />
            <text x="298" y="150" fontSize="11" fontWeight="700" fill="#7C3AED">β⁺ (lệch mạnh về −)</text>
          </svg>
        </div>

        <div className={`lg:col-span-5 p-4 rounded-xl border space-y-2 ${active.badgeClass}`}>
          <div className="font-serif text-base font-semibold">{active.label}</div>
          <div className="text-xs space-y-1.5 leading-relaxed">
            <div><strong>Điện tích:</strong> {active.charge}</div>
            <div><strong>Trong điện/từ trường:</strong> {active.deflection}</div>
            <div><strong>Khả năng đâm xuyên:</strong> {active.penetration}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TheoryDiagram({ kind }: TheoryDiagramProps) {
  switch (kind) {
    case 'molecular_states_forces':
      return <MolecularStatesForcesDiagram />;
    case 'phase_triangle':
      return <PhaseTriangleDiagram />;
    case 'water_heating_curve':
      return <WaterHeatingCurveDiagram />;
    case 'thermometer_scales':
      return <ThermometerScalesDiagram />;
    case 'first_law_signs':
      return <FirstLawSignsDiagram />;
    case 'gas_process_graphs':
      return <GasProcessGraphsDiagram />;
    case 'mercury_tube_orientations':
      return <MercuryTubeDiagram />;
    case 'magnetic_right_hand':
      return <MagneticRightHandDiagram />;
    case 'em_wave_lorentz':
      return <EmWaveLorentzDiagram />;
    case 'nuclear_radiation_deflection':
      return <NuclearRadiationDeflectionDiagram />;
    default:
      return null;
  }
}
