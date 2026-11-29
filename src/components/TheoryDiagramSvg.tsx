import { useState } from 'react';
import type { TheoryDiagramKind } from '../data/vatLi12TheoryData';
import { MathText } from './MathText';

interface TheoryDiagramProps {
  kind: TheoryDiagramKind;
}

const PHASE_PROCESSES = [
  {
    id: 'melting',
    name: 'Nóng chảy',
    fromTo: 'Rắn → Lỏng',
    heat: 'THU NHIỆT (+Q)',
    isEndothermic: true,
    detail:
      'Phân tử nhận năng lượng để phá vỡ trật tự mạng tinh thể, chuyển sang dao động linh hoạt hơn. Với chất kết tinh, nhiệt độ không đổi tại $t_{\\text{nc}}$.',
  },
  {
    id: 'freezing',
    name: 'Đông đặc',
    fromTo: 'Lỏng → Rắn',
    heat: 'TỎA NHIỆT (−Q)',
    isEndothermic: false,
    detail:
      'Phân tử sắp xếp lại vào vị trí cân bằng cố định của mạng tinh thể và nhả ra ẩn nhiệt đông đặc bằng đúng nhiệt nóng chảy.',
  },
  {
    id: 'vaporization',
    name: 'Hóa hơi (Bay hơi / Sôi)',
    fromTo: 'Lỏng → Khí',
    heat: 'THU NHIỆT (+Q)',
    isEndothermic: true,
    detail:
      'Phân tử thắng lực liên kết chất lỏng để thoát ra ngoài. Bay hơi xảy ra ở mặt thoáng mọi nhiệt độ; sôi xảy ra cả trong lòng chất lỏng ở $t_{\\text{sôi}}$.',
  },
  {
    id: 'condensation',
    name: 'Ngưng tụ',
    fromTo: 'Khí → Lỏng',
    heat: 'TỎA NHIỆT (−Q)',
    isEndothermic: false,
    detail:
      'Phân tử khí chuyển động chậm lại hoặc bị nén, liên kết gần nhau thành chất lỏng và tỏa ra nhiệt lượng $Q = Lm$.',
  },
  {
    id: 'sublimation',
    name: 'Thăng hoa',
    fromTo: 'Rắn → Khí trực tiếp',
    heat: 'THU NHIỆT (+Q)',
    isEndothermic: true,
    detail:
      'Chất rắn chuyển thẳng sang thể khí mà không qua pha lỏng (ví dụ: băng khô $\\text{CO}_2$, băng phiến, tinh thể iốt).',
  },
  {
    id: 'deposition',
    name: 'Ngưng kết',
    fromTo: 'Khí → Rắn trực tiếp',
    heat: 'TỎA NHIỆT (−Q)',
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
    <div className="rounded-2xl border border-[#DAE5E0] bg-[#F8FAF9] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#0F4C3F]">
            Sơ đồ tương tác 6 quá trình chuyển thể
          </div>
          <p className="text-xs text-[#4A615A]">
            Bấm vào từng quá trình bên dưới để xem bản chất thu / tỏa nhiệt và cơ chế phân tử
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="text-[#B45309]">▲ THU NHIỆT (+Q)</span>
          <span className="text-[#0F6D4F]">▼ TỎA NHIỆT (−Q)</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E5ECE9] p-3">
          <svg
            viewBox="0 0 460 220"
            className="w-full h-auto"
            role="img"
            aria-label="Sơ đồ 6 quá trình chuyển thể giữa Rắn, Lỏng và Khí"
          >
            {/* Triangle Nodes: Rắn (left bottom), Lỏng (right bottom), Khí (top center) */}
            {/* Rắn <-> Khí (left edge) */}
            <line x1="100" y1="158" x2="195" y2="52" stroke="#D97706" strokeWidth="2.2" />
            <line x1="210" y1="62" x2="115" y2="168" stroke="#059669" strokeWidth="2.2" strokeDasharray="4 3" />

            {/* Lỏng <-> Khí (right edge) */}
            <line x1="345" y1="158" x2="255" y2="52" stroke="#D97706" strokeWidth="2.2" />
            <line x1="240" y1="62" x2="330" y2="168" stroke="#059669" strokeWidth="2.2" strokeDasharray="4 3" />

            {/* Rắn <-> Lỏng (bottom edge) */}
            <line x1="138" y1="172" x2="316" y2="172" stroke="#D97706" strokeWidth="2.4" />
            <line x1="316" y1="190" x2="138" y2="190" stroke="#059669" strokeWidth="2.4" strokeDasharray="4 3" />

            {/* Labels clickable */}
            <g
              className="cursor-pointer"
              onClick={() => setSelectedId('sublimation')}
            >
              <rect
                x="58"
                y="84"
                width="82"
                height="22"
                rx="6"
                fill={selectedId === 'sublimation' ? '#FEF3C7' : '#FFFBEB'}
                stroke={selectedId === 'sublimation' ? '#D97706' : '#FCD34D'}
              />
              <text x="99" y="99" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400E">
                ▲ Thăng hoa
              </text>
            </g>

            <g
              className="cursor-pointer"
              onClick={() => setSelectedId('deposition')}
            >
              <rect
                x="148"
                y="108"
                width="80"
                height="22"
                rx="6"
                fill={selectedId === 'deposition' ? '#D1FAE5' : '#ECFDF5'}
                stroke={selectedId === 'deposition' ? '#059669' : '#6EE7B7'}
              />
              <text x="188" y="123" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#065F46">
                ▼ Ngưng kết
              </text>
            </g>

            <g
              className="cursor-pointer"
              onClick={() => setSelectedId('vaporization')}
            >
              <rect
                x="316"
                y="84"
                width="84"
                height="22"
                rx="6"
                fill={selectedId === 'vaporization' ? '#FEF3C7' : '#FFFBEB'}
                stroke={selectedId === 'vaporization' ? '#D97706' : '#FCD34D'}
              />
              <text x="358" y="99" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400E">
                ▲ Hóa hơi
              </text>
            </g>

            <g
              className="cursor-pointer"
              onClick={() => setSelectedId('condensation')}
            >
              <rect
                x="236"
                y="108"
                width="82"
                height="22"
                rx="6"
                fill={selectedId === 'condensation' ? '#D1FAE5' : '#ECFDF5'}
                stroke={selectedId === 'condensation' ? '#059669' : '#6EE7B7'}
              />
              <text x="277" y="123" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#065F46">
                ▼ Ngưng tụ
              </text>
            </g>

            <g
              className="cursor-pointer"
              onClick={() => setSelectedId('melting')}
            >
              <rect
                x="176"
                y="153"
                width="108"
                height="21"
                rx="6"
                fill={selectedId === 'melting' ? '#FEF3C7' : '#FFFBEB'}
                stroke={selectedId === 'melting' ? '#D97706' : '#FCD34D'}
              />
              <text x="230" y="167" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400E">
                ▲ Nóng chảy →
              </text>
            </g>

            <g
              className="cursor-pointer"
              onClick={() => setSelectedId('freezing')}
            >
              <rect
                x="176"
                y="186"
                width="108"
                height="21"
                rx="6"
                fill={selectedId === 'freezing' ? '#D1FAE5' : '#ECFDF5'}
                stroke={selectedId === 'freezing' ? '#059669' : '#6EE7B7'}
              />
              <text x="230" y="200" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#065F46">
                ← ▼ Đông đặc
              </text>
            </g>

            {/* 3 State Boxes */}
            <rect x="180" y="14" width="100" height="40" rx="10" fill="#0A362C" stroke="#C89B2B" strokeWidth="1.5" />
            <text x="230" y="38" textAnchor="middle" fontSize="13" fontWeight="700" fill="#F7E5A9">
              THỂ KHÍ
            </text>

            <rect x="42" y="156" width="98" height="44" rx="10" fill="#0F4C3F" />
            <text x="91" y="182" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
              THỂ RẮN
            </text>

            <rect x="320" y="156" width="98" height="44" rx="10" fill="#0F4C3F" />
            <text x="369" y="182" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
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
                      ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                      : 'bg-[#D1FAE5] border-[#059669] text-[#065F46]'
                    : 'bg-white border-[#DAE5E0] text-[#3A524A] hover:bg-[#EFF7F3]'
                }`}
              >
                {proc.name}
              </button>
            ))}
          </div>

          <div
            className={`p-4 rounded-xl border bg-white space-y-2 ${
              active.isEndothermic ? 'border-[#FCD34D]' : 'border-[#6EE7B7]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-serif text-base font-semibold text-[#0D221D]">
                {active.name} ({active.fromTo})
              </span>
              <span
                className={`text-[11px] font-bold ${
                  active.isEndothermic ? 'text-[#B45309]' : 'text-[#0F6D4F]'
                }`}
              >
                {active.heat}
              </span>
            </div>
            <MathText text={active.detail} className="text-xs text-[#3A524A] leading-relaxed" />
          </div>
        </div>
      </div>
    </div>
  );
}

const WATER_STAGES = [
  {
    id: 'AB',
    title: 'Đoạn AB · Nước đá tăng nhiệt độ',
    tempRange: 't < 0°C → 0°C',
    phase: 'Thể Rắn (chỉ có nước đá)',
    formula: '$Q_1 = m\\,c_{\\text{đá}}\\,\\Delta t_1$',
    note: 'Độ dốc lớn vì $c_{\\text{đá}} \\approx 2100\\text{ J/(kg}\\cdot\\text{K)}$ nhỏ hơn nước lỏng (~4200).',
  },
  {
    id: 'BC',
    title: 'Đoạn BC · Quá trình nóng chảy',
    tempRange: 'Giữ nguyên tại 0°C',
    phase: 'Hỗn hợp Rắn + Lỏng cùng tồn tại',
    formula: '$Q_2 = \\lambda\\,m$',
    note: 'Nhiệt độ KHÔNG ĐỔI dù vẫn nhận nhiệt; ẩn nhiệt $\\lambda$ dùng để phá vỡ mạng tinh thể đá.',
  },
  {
    id: 'CD',
    title: 'Đoạn CD · Nước lỏng nóng lên',
    tempRange: '0°C → 100°C',
    phase: 'Thể Lỏng (nước nguyên chất)',
    formula: '$Q_3 = m\\,c_{\\text{nước}}\\,\\Delta t_2$',
    note: 'Độ dốc thoai thoải hơn AB vì $c_{\\text{nước}} \\approx 4200\\text{ J/(kg}\\cdot\\text{K)}$ lớn gấp đôi đá.',
  },
  {
    id: 'DE',
    title: 'Đoạn DE · Quá trình sôi / hóa hơi',
    tempRange: 'Giữ nguyên tại 100°C (ở 1 atm)',
    phase: 'Hỗn hợp Lỏng + Hơi cùng tồn tại',
    formula: '$Q_4 = L\\,m$',
    note: 'Đoạn nằm ngang rất dài vì $L \\approx 2,26\\cdot 10^6\\text{ J/kg}$ lớn gấp ~6,8 lần $\\lambda$.',
  },
  {
    id: 'EF',
    title: 'Đoạn EF · Hơi nước quá nhiệt',
    tempRange: 't > 100°C',
    phase: 'Thể Khí / Hơi',
    formula: '$Q_5 = m\\,c_{\\text{hơi}}\\,\\Delta t_3$',
    note: 'Sau khi hóa hơi hoàn toàn, hơi nước tiếp tục nhận nhiệt để tăng nhiệt độ.',
  },
] as const;

function WaterHeatingCurveDiagram() {
  const [stageId, setStageId] = useState<string>('BC');
  const stage = WATER_STAGES.find((s) => s.id === stageId) || WATER_STAGES[1];

  return (
    <div className="rounded-2xl border border-[#DAE5E0] bg-[#F8FAF9] p-4 sm:p-5 space-y-4">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-[#0F4C3F]">
          Đồ thị tương tác quá trình chuyển thể của nước (t, Q) ở 1 atm
        </div>
        <p className="text-xs text-[#4A615A]">
          Chọn từng đoạn AB, BC, CD, DE, EF để xem trạng thái tồn tại và công thức tính nhiệt lượng
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E5ECE9] p-3">
          <svg
            viewBox="0 0 460 220"
            className="w-full h-auto"
            role="img"
            aria-label="Đồ thị nhiệt độ theo nhiệt lượng của nước qua 5 giai đoạn"
          >
            {/* Axes */}
            <line x1="48" y1="192" x2="438" y2="192" stroke="#64748B" strokeWidth="1.5" />
            <line x1="48" y1="204" x2="48" y2="16" stroke="#64748B" strokeWidth="1.5" />
            <text x="444" y="196" fontSize="11" fontWeight="700" fill="#0D221D">Q (hoặc τ)</text>
            <text x="16" y="22" fontSize="11" fontWeight="700" fill="#0D221D">t (°C)</text>

            {/* Horizontal guides 0°C and 100°C */}
            <line x1="48" y1="152" x2="430" y2="152" stroke="#CBD5E1" strokeDasharray="3 3" />
            <text x="42" y="156" textAnchor="end" fontSize="10" fontWeight="600" fill="#475569">0°</text>

            <line x1="48" y1="62" x2="430" y2="62" stroke="#CBD5E1" strokeDasharray="3 3" />
            <text x="42" y="66" textAnchor="end" fontSize="10" fontWeight="600" fill="#475569">100°</text>

            {/* Clickable 5 segments: A(56,184) -> B(92,152) -> C(148,152) -> D(228,62) -> E(378,62) -> F(422,22) */}
            {[
              { id: 'AB', x1: 56, y1: 184, x2: 92, y2: 152, mx: 66, my: 162 },
              { id: 'BC', x1: 92, y1: 152, x2: 148, y2: 152, mx: 120, my: 142 },
              { id: 'CD', x1: 148, y1: 152, x2: 228, y2: 62, mx: 174, my: 102 },
              { id: 'DE', x1: 228, y1: 62, x2: 378, y2: 62, mx: 303, my: 51 },
              { id: 'EF', x1: 378, y1: 62, x2: 422, y2: 22, mx: 394, my: 34 },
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
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke={activeSeg ? '#C89B2B' : '#0F4C3F'}
                    strokeWidth={activeSeg ? '4.5' : '3'}
                    strokeLinecap="round"
                  />
                  <text
                    x={seg.mx}
                    y={seg.my}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill={activeSeg ? '#8A630D' : '#0F4C3F'}
                  >
                    {seg.id}
                  </text>
                </g>
              );
            })}

            {/* Vertices */}
            {[
              { x: 56, y: 184, lbl: 'A', dx: -8, dy: 12 },
              { x: 92, y: 152, lbl: 'B', dx: -6, dy: -8 },
              { x: 148, y: 152, lbl: 'C', dx: 6, dy: 14 },
              { x: 228, y: 62, lbl: 'D', dx: -6, dy: -8 },
              { x: 378, y: 62, lbl: 'E', dx: 6, dy: 14 },
              { x: 422, y: 22, lbl: 'F', dx: 8, dy: 4 },
            ].map((pt) => (
              <g key={pt.lbl}>
                <circle cx={pt.x} cy={pt.y} r="3.8" fill="#0A362C" stroke="#FFFFFF" strokeWidth="1.2" />
                <text x={pt.x + pt.dx} y={pt.y + pt.dy} fontSize="10" fontWeight="700" fill="#334155">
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
                    ? 'bg-[#0F4C3F] border-[#0F4C3F] text-[#F7E5A9]'
                    : 'bg-white border-[#DAE5E0] text-[#3A524A] hover:bg-[#EFF7F3]'
                }`}
              >
                Đoạn {st.id}
              </button>
            ))}
          </div>

          <div className="p-4 rounded-xl border border-[#C5DDD3] bg-white space-y-2">
            <div className="font-serif text-base font-semibold text-[#0D221D]">
              {stage.title}
            </div>
            <div className="text-xs text-[#4A615A] space-y-1">
              <div>
                Nhiệt độ: <strong className="text-[#0D221D]">{stage.tempRange}</strong>
              </div>
              <div>
                Trạng thái: <strong className="text-[#0F4C3F]">{stage.phase}</strong>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#FDF8EB] border border-[#EAD8A6] text-xs font-medium text-[#0D221D]">
              <MathText text={stage.formula} inline />
            </div>
            <MathText text={stage.note} className="text-xs text-[#3A524A] leading-relaxed" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ThermometerScalesDiagram() {
  const [celsius, setCelsius] = useState<number>(25);
  const kelvin = Number((celsius + 273.15).toFixed(2));
  const fahrenheit = Number((32 + 1.8 * celsius).toFixed(1));

  return (
    <div className="rounded-2xl border border-[#DAE5E0] bg-[#F8FAF9] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#0F4C3F]">
            Thước quy đổi tương tác 3 thang nhiệt độ (°C · K · °F)
          </div>
          <p className="text-xs text-[#4A615A]">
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
              className="px-2.5 py-1 rounded-lg border border-[#CEDCD6] bg-white text-[11px] font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-[#0D221D] tabular-nums">
          <span>Mức nhiệt độ đang xét: {celsius.toFixed(2)} °C</span>
          <span className="text-[#597169]">Dải mô phỏng: −273,15 °C → 150 °C</span>
        </div>
        <input
          type="range"
          min={-273.15}
          max={150}
          step={0.5}
          value={celsius}
          onChange={(e) => setCelsius(Number(e.target.value))}
          aria-label="Điều chỉnh nhiệt độ Celsius"
          className="w-full accent-[#0F4C3F] cursor-pointer"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-white border border-[#DAE5E0]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#597169]">
            Thang Celsius (°C)
          </div>
          <div className="font-serif text-2xl font-semibold text-[#0D221D] tabular-nums mt-1">
            {celsius.toFixed(2)} °C
          </div>
          <div className="text-[11px] text-[#4A615A] mt-1">
            Mốc chuẩn: 0°C (tan) – 100°C (sôi)
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0F4C3F]">
            Thang Kelvin (SI)
          </div>
          <div className="font-serif text-2xl font-semibold text-[#0F4C3F] tabular-nums mt-1">
            {kelvin.toFixed(2)} K
          </div>
          <div className="text-[11px] text-[#0A362C] mt-1">
            T(K) = t(°C) + 273,15 · Không có giá trị âm
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FDF8EB] border border-[#EAD8A6]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A630D]">
            Thang Fahrenheit (°F)
          </div>
          <div className="font-serif text-2xl font-semibold text-[#8A630D] tabular-nums mt-1">
            {fahrenheit.toFixed(1)} °F
          </div>
          <div className="text-[11px] text-[#694E10] mt-1">
            t(°F) = 32 + 1,8·t(°C) · 32°F – 212°F
          </div>
        </div>
      </div>
    </div>
  );
}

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
    <div className="rounded-2xl border border-[#DAE5E0] bg-[#F8FAF9] p-4 sm:p-5 space-y-4">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-[#0F4C3F]">
          Bảng tương tác Quy ước dấu Định luật I NĐLH (ΔU = A + Q)
        </div>
        <p className="text-xs text-[#4A615A]">
          Chọn chiều trao đổi nhiệt và công của khối khí để kiểm tra dấu chuẩn xác
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-white border border-[#DAE5E0] space-y-2.5">
          <div className="text-xs font-semibold text-[#0D221D]">1. Trao đổi nhiệt (Q)</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setQMode('in')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                qMode === 'in'
                  ? 'bg-[#0F4C3F] border-[#0F4C3F] text-white'
                  : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#3A524A]'
              }`}
            >
              Nhận nhiệt (+Q)
            </button>
            <button
              type="button"
              onClick={() => setQMode('out')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                qMode === 'out'
                  ? 'bg-[#B45309] border-[#B45309] text-white'
                  : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#3A524A]'
              }`}
            >
              Tỏa nhiệt (−Q)
            </button>
          </div>
          <div className="text-xs text-[#3A524A]">
            <strong className={qMode === 'in' ? 'text-[#0F6D4F]' : 'text-[#B45309]'}>
              {qDesc.sign}
            </strong>{' '}
            · {qDesc.title} ({qDesc.example}).
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-white border border-[#DAE5E0] space-y-2.5">
          <div className="text-xs font-semibold text-[#0D221D]">2. Trao đổi công (A)</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAMode('in')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                aMode === 'in'
                  ? 'bg-[#0F4C3F] border-[#0F4C3F] text-white'
                  : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#3A524A]'
              }`}
            >
              Nhận công (+A)
            </button>
            <button
              type="button"
              onClick={() => setAMode('out')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                aMode === 'out'
                  ? 'bg-[#B45309] border-[#B45309] text-white'
                  : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#3A524A]'
              }`}
            >
              Sinh công (−A)
            </button>
          </div>
          <div className="text-xs text-[#3A524A]">
            <strong className={aMode === 'in' ? 'text-[#0F6D4F]' : 'text-[#B45309]'}>
              {aDesc.sign}
            </strong>{' '}
            · {aDesc.title} ({aDesc.example}).
          </div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-[#FDF8EB] border border-[#EAD8A6] text-xs font-semibold text-[#7A580B]">
        Hệ quả ΔU = A + Q: {duConclusion}.
      </div>
    </div>
  );
}

type GasIsoProcess = 'isothermal' | 'isobaric' | 'isochoric';

function GasProcessGraphsDiagram() {
  const [proc, setProc] = useState<GasIsoProcess>('isothermal');

  return (
    <div className="rounded-2xl border border-[#DAE5E0] bg-[#F8FAF9] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#0F4C3F]">
            Ma trận 3 hệ trục đồ thị đẳng quá trình (p–V · V–T · p–T)
          </div>
          <p className="text-xs text-[#4A615A]">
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
                  ? 'bg-[#0F4C3F] border-[#0F4C3F] text-[#F7E5A9]'
                  : 'bg-white border-[#CEDCD6] text-[#3A524A] hover:bg-[#EFF7F3]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Panel 1: (p, V) */}
        <div className="bg-white rounded-xl border border-[#E5ECE9] p-3 space-y-2">
          <div className="text-xs font-semibold text-[#0D221D] text-center">Hệ trục (p, V)</div>
          <svg viewBox="0 0 180 140" className="w-full h-auto">
            <line x1="26" y1="118" x2="164" y2="118" stroke="#64748B" strokeWidth="1.4" />
            <line x1="26" y1="118" x2="26" y2="14" stroke="#64748B" strokeWidth="1.4" />
            <text x="166" y="122" fontSize="10" fontWeight="700" fill="#0D221D">V</text>
            <text x="16" y="18" fontSize="10" fontWeight="700" fill="#0D221D">p</text>
            <text x="16" y="128" fontSize="9.5" fill="#64748B">O</text>

            {proc === 'isothermal' && (
              <>
                <path d="M 42 26 Q 58 88 148 104" fill="none" stroke="#0F4C3F" strokeWidth="2.3" />
                <path d="M 60 22 Q 82 74 156 90" fill="none" stroke="#C89B2B" strokeWidth="2.3" />
                <text x="128" y="100" fontSize="9.5" fontWeight="700" fill="#0F4C3F">T₁</text>
                <text x="136" y="80" fontSize="9.5" fontWeight="700" fill="#8A630D">T₂ &gt; T₁</text>
              </>
            )}
            {proc === 'isobaric' && (
              <>
                <line x1="42" y1="54" x2="148" y2="54" stroke="#0F4C3F" strokeWidth="2.5" />
                <line x1="26" y1="54" x2="42" y2="54" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="148" y="47" fontSize="9.5" fontWeight="700" fill="#0F4C3F">p = const</text>
              </>
            )}
            {proc === 'isochoric' && (
              <>
                <line x1="88" y1="28" x2="88" y2="104" stroke="#0F4C3F" strokeWidth="2.5" />
                <line x1="88" y1="104" x2="88" y2="118" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="94" y="42" fontSize="9.5" fontWeight="700" fill="#0F4C3F">V = const</text>
              </>
            )}
          </svg>
          <div className="text-[11px] text-[#4A615A] text-center">
            {proc === 'isothermal'
              ? 'Đường Hypebol · Đường xa O hơn có T lớn hơn'
              : proc === 'isobaric'
                ? 'Đường thẳng song song trục V (vuông góc p)'
                : 'Đường thẳng song song trục p (vuông góc V)'}
          </div>
        </div>

        {/* Panel 2: (V, T) */}
        <div className="bg-white rounded-xl border border-[#E5ECE9] p-3 space-y-2">
          <div className="text-xs font-semibold text-[#0D221D] text-center">Hệ trục (V, T)</div>
          <svg viewBox="0 0 180 140" className="w-full h-auto">
            <line x1="26" y1="118" x2="164" y2="118" stroke="#64748B" strokeWidth="1.4" />
            <line x1="26" y1="118" x2="26" y2="14" stroke="#64748B" strokeWidth="1.4" />
            <text x="166" y="122" fontSize="10" fontWeight="700" fill="#0D221D">T</text>
            <text x="16" y="18" fontSize="10" fontWeight="700" fill="#0D221D">V</text>
            <text x="16" y="128" fontSize="9.5" fill="#64748B">O</text>

            {proc === 'isothermal' && (
              <>
                <line x1="94" y1="28" x2="94" y2="104" stroke="#0F4C3F" strokeWidth="2.5" />
                <line x1="94" y1="104" x2="94" y2="118" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="100" y="42" fontSize="9.5" fontWeight="700" fill="#0F4C3F">T = const</text>
              </>
            )}
            {proc === 'isobaric' && (
              <>
                <line x1="26" y1="118" x2="54" y2="96" stroke="#94A3B8" strokeDasharray="3 2" />
                <line x1="54" y1="96" x2="132" y2="34" stroke="#C89B2B" strokeWidth="2.3" />
                <line x1="26" y1="118" x2="56" y2="106" stroke="#94A3B8" strokeDasharray="3 2" />
                <line x1="56" y1="106" x2="152" y2="66" stroke="#0F4C3F" strokeWidth="2.3" />
                <text x="122" y="28" fontSize="9.5" fontWeight="700" fill="#8A630D">p₁ &lt; p₂</text>
                <text x="140" y="80" fontSize="9.5" fontWeight="700" fill="#0F4C3F">p₂</text>
              </>
            )}
            {proc === 'isochoric' && (
              <>
                <line x1="48" y1="54" x2="150" y2="54" stroke="#0F4C3F" strokeWidth="2.5" />
                <line x1="26" y1="54" x2="48" y2="54" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="132" y="46" fontSize="9.5" fontWeight="700" fill="#0F4C3F">V = const</text>
              </>
            )}
          </svg>
          <div className="text-[11px] text-[#4A615A] text-center">
            {proc === 'isothermal'
              ? 'Đường thẳng vuông góc trục T'
              : proc === 'isobaric'
                ? 'Đường thẳng kéo dài qua O · Dốc hơn có p NHỎ hơn'
                : 'Đường thẳng song song trục T (vuông góc V)'}
          </div>
        </div>

        {/* Panel 3: (p, T) */}
        <div className="bg-white rounded-xl border border-[#E5ECE9] p-3 space-y-2">
          <div className="text-xs font-semibold text-[#0D221D] text-center">Hệ trục (p, T)</div>
          <svg viewBox="0 0 180 140" className="w-full h-auto">
            <line x1="26" y1="118" x2="164" y2="118" stroke="#64748B" strokeWidth="1.4" />
            <line x1="26" y1="118" x2="26" y2="14" stroke="#64748B" strokeWidth="1.4" />
            <text x="166" y="122" fontSize="10" fontWeight="700" fill="#0D221D">T</text>
            <text x="16" y="18" fontSize="10" fontWeight="700" fill="#0D221D">p</text>
            <text x="16" y="128" fontSize="9.5" fill="#64748B">O</text>

            {proc === 'isothermal' && (
              <>
                <line x1="94" y1="28" x2="94" y2="104" stroke="#0F4C3F" strokeWidth="2.5" />
                <line x1="94" y1="104" x2="94" y2="118" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="100" y="42" fontSize="9.5" fontWeight="700" fill="#0F4C3F">T = const</text>
              </>
            )}
            {proc === 'isobaric' && (
              <>
                <line x1="48" y1="54" x2="150" y2="54" stroke="#0F4C3F" strokeWidth="2.5" />
                <line x1="26" y1="54" x2="48" y2="54" stroke="#94A3B8" strokeDasharray="3 2" />
                <text x="132" y="46" fontSize="9.5" fontWeight="700" fill="#0F4C3F">p = const</text>
              </>
            )}
            {proc === 'isochoric' && (
              <>
                <line x1="26" y1="118" x2="54" y2="96" stroke="#94A3B8" strokeDasharray="3 2" />
                <line x1="54" y1="96" x2="132" y2="34" stroke="#C89B2B" strokeWidth="2.3" />
                <line x1="26" y1="118" x2="56" y2="106" stroke="#94A3B8" strokeDasharray="3 2" />
                <line x1="56" y1="106" x2="152" y2="66" stroke="#0F4C3F" strokeWidth="2.3" />
                <text x="122" y="28" fontSize="9.5" fontWeight="700" fill="#8A630D">V₁ &lt; V₂</text>
                <text x="140" y="80" fontSize="9.5" fontWeight="700" fill="#0F4C3F">V₂</text>
              </>
            )}
          </svg>
          <div className="text-[11px] text-[#4A615A] text-center">
            {proc === 'isothermal'
              ? 'Đường thẳng vuông góc trục T'
              : proc === 'isobaric'
                ? 'Đường thẳng song song trục T (vuông góc p)'
                : 'Đường thẳng kéo dài qua O · Dốc hơn có V NHỎ hơn'}
          </div>
        </div>
      </div>
    </div>
  );
}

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
    <div className="rounded-2xl border border-[#DAE5E0] bg-[#F8FAF9] p-4 sm:p-5 space-y-4">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-[#0F4C3F]">
          5 tư thế ống thủy ngân giam khí (cùng đơn vị mmHg hoặc cmHg)
        </div>
        <p className="text-xs text-[#4A615A]">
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
                ? 'bg-[#0F4C3F] border-[#0F4C3F] text-[#F7E5A9]'
                : 'bg-white border-[#CEDCD6] text-[#3A524A] hover:bg-[#EFF7F3]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 bg-white rounded-xl border border-[#E5ECE9] p-3 flex items-center justify-center">
          <svg viewBox="0 0 220 150" className="w-full max-w-[230px] h-auto">
            {postureId === 'horizontal' && (
              <g>
                <rect x="28" y="58" width="164" height="32" rx="4" fill="#EFF7F3" stroke="#0F4C3F" strokeWidth="2" />
                <rect x="96" y="59" width="52" height="30" fill="#64748B" />
                <text x="62" y="78" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F4C3F">Khí (p)</text>
                <text x="122" y="78" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">Hg (h)</text>
                <text x="174" y="78" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">p₀</text>
              </g>
            )}
            {postureId === 'up' && (
              <g>
                <rect x="92" y="18" width="36" height="118" rx="4" fill="#EFF7F3" stroke="#0F4C3F" strokeWidth="2" />
                <rect x="93" y="44" width="34" height="42" fill="#64748B" />
                <text x="110" y="114" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0F4C3F">Khí</text>
                <text x="110" y="69" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">Hg (h)</text>
                <text x="110" y="13" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">↓ p₀</text>
              </g>
            )}
            {postureId === 'down' && (
              <g>
                <rect x="92" y="14" width="36" height="118" rx="4" fill="#EFF7F3" stroke="#0F4C3F" strokeWidth="2" />
                <rect x="93" y="64" width="34" height="42" fill="#64748B" />
                <text x="110" y="42" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0F4C3F">Khí</text>
                <text x="110" y="89" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">Hg (h)</text>
                <text x="110" y="145" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">↑ p₀</text>
              </g>
            )}
            {postureId === 'tilt_up' && (
              <g>
                <line x1="30" y1="120" x2="180" y2="120" stroke="#CBD5E1" strokeDasharray="4 3" />
                <g transform="rotate(-35 70 112)">
                  <rect x="52" y="92" width="136" height="28" rx="4" fill="#EFF7F3" stroke="#0F4C3F" strokeWidth="2" />
                  <rect x="110" y="93" width="44" height="26" fill="#64748B" />
                  <text x="80" y="110" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F4C3F">Khí</text>
                  <text x="132" y="110" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">Hg</text>
                </g>
                <text x="118" y="113" fontSize="10" fontWeight="700" fill="#8A630D">α</text>
                <text x="180" y="42" fontSize="10" fontWeight="600" fill="#475569">p₀ ↙</text>
              </g>
            )}
            {postureId === 'tilt_down' && (
              <g>
                <line x1="30" y1="120" x2="180" y2="120" stroke="#CBD5E1" strokeDasharray="4 3" />
                <g transform="rotate(35 70 46)">
                  <rect x="52" y="32" width="136" height="28" rx="4" fill="#EFF7F3" stroke="#0F4C3F" strokeWidth="2" />
                  <rect x="110" y="33" width="44" height="26" fill="#64748B" />
                  <text x="80" y="50" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F4C3F">Khí</text>
                  <text x="132" y="50" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">Hg</text>
                </g>
                <text x="128" y="113" fontSize="10" fontWeight="700" fill="#8A630D">α</text>
                <text x="184" y="115" fontSize="10" fontWeight="600" fill="#475569">↖ p₀</text>
              </g>
            )}
          </svg>
        </div>

        <div className="md:col-span-7 p-4 rounded-xl bg-white border border-[#C5DDD3] space-y-2">
          <div className="font-serif text-base font-semibold text-[#0D221D]">
            {active.label}
          </div>
          <div className="p-2.5 rounded-lg bg-[#FDF8EB] border border-[#EAD8A6] text-sm font-semibold text-[#0F4C3F]">
            <MathText text={active.formula} inline />
          </div>
          <MathText text={active.reason} className="text-xs text-[#3A524A] leading-relaxed" />
        </div>
      </div>
    </div>
  );
}

export function TheoryDiagram({ kind }: TheoryDiagramProps) {
  switch (kind) {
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
    default:
      return null;
  }
}
