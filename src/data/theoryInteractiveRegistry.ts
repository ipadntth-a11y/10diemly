import type { PhysicsGradeId } from './physicsTheoryCurriculum';

export type InteractiveLabMode = '3d' | '2d';

export type InteractiveLabKind =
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
  | 'nuclear_decay';

export interface TheoryInteractiveConfig {
  lessonId: string;
  variantId: string;
  grade: PhysicsGradeId;
  mode: InteractiveLabMode;
  kind: InteractiveLabKind;
  title: string;
  badge: string;
  initialFocus?: string;
}

/**
 * Explicit lessonId (topicId) + variantId (form.id) registry.
 * Silent chapter-level fallbacks are strictly forbidden: any unmapped
 * (lessonId, variantId) renders the explicit "Đang cập nhật" state.
 */
const REGISTRY_ENTRIES: TheoryInteractiveConfig[] = [
  // ======================== GRADE 10 ========================
  {
    lessonId: 'vl10_ch1_t1_phuongphap',
    variantId: 'vl10_ch1_t1_f1',
    grade: '10',
    mode: '2d',
    kind: 'si_units',
    title: 'Đổi đơn vị SI & Sơ đồ an toàn thực hành',
    badge: 'Mô phỏng 2D · Đo lường',
  },
  {
    lessonId: 'vl10_ch1_t2_saiso',
    variantId: 'vl10_ch1_t2_f1',
    grade: '10',
    mode: '2d',
    kind: 'error_bell',
    title: 'Phân bố sai số phép đo ngẫu nhiên',
    badge: 'Đồ thị 2D · Sai số',
  },
  {
    lessonId: 'vl10_ch1_t2_saiso',
    variantId: 'vl10_ch1_t2_f2',
    grade: '10',
    mode: '2d',
    kind: 'error_bell',
    title: 'Sai số tuyệt đối & Sai số tỉ đối',
    badge: 'Đồ thị 2D · Sai số',
  },
  {
    lessonId: 'vl10_ch2_t3_roitudo_nem',
    variantId: 'vl10_ch2_t3_f2',
    grade: '10',
    mode: '3d',
    kind: 'projectile',
    title: 'Quỹ đạo ném ngang & ném xiên 3D',
    badge: 'Mô phỏng 3D · Động học',
  },
  {
    lessonId: 'vl10_ch3_t3_moment',
    variantId: 'vl10_ch3_t3_f1',
    grade: '10',
    mode: '3d',
    kind: 'torque_suite',
    title: 'Moment lực · Ngẫu lực · Thanh tựa tường 3D',
    badge: 'Mô phỏng 3D · Cân bằng',
  },
  {
    lessonId: 'vl10_ch4_t2_conang',
    variantId: 'vl10_ch4_t2_f1',
    grade: '10',
    mode: '2d',
    kind: 'energy_ramp',
    title: 'Chuyển hóa Động năng – Thế năng & Cơ năng',
    badge: 'Biểu đồ 2D · Bảo toàn',
  },
  {
    lessonId: 'vl10_ch6_t2_biendang_chatluu',
    variantId: 'vl10_ch6_t2_f1',
    grade: '10',
    mode: '2d',
    kind: 'hooke_spring',
    title: 'Định luật Hooke & Lực đàn hồi',
    badge: 'Mô phỏng 2D · Lò xo',
  },

  // ======================== GRADE 11 ========================
  {
    lessonId: 'vl11_ch1_t1_dddh',
    variantId: 'vl11_ch1_t1_f1',
    grade: '11',
    mode: '2d',
    kind: 'harmonic_osc',
    title: 'Dao động điều hòa & Đường tròn pha',
    badge: 'Đồ thị 2D · Pha quay',
  },
  {
    lessonId: 'vl11_ch2_t2_giaothoa_songdung',
    variantId: 'vl11_ch2_t2_f2',
    grade: '11',
    mode: '2d',
    kind: 'standing_wave',
    title: 'Sóng dừng trên dây (Bụng & Nút sóng)',
    badge: 'Đồ thị 2D · Sóng dừng',
  },
  {
    lessonId: 'vl11_ch4_t1_ohm_nhietdo',
    variantId: 'vl11_ch4_t1_f1',
    grade: '11',
    mode: '2d',
    kind: 'ohm_circuit',
    title: 'Định luật Ohm & Đặc tuyến I–U',
    badge: 'Sơ đồ 2D · Mạch điện',
  },
  {
    lessonId: 'vl11_ch4_t2_nguondien',
    variantId: 'vl11_ch4_t2_f1',
    grade: '11',
    mode: '2d',
    kind: 'ohm_circuit',
    title: 'Mạch điện toàn phần (Suất điện động E, r, R)',
    badge: 'Sơ đồ 2D · Toàn mạch',
  },

  // ======================== GRADE 12 ========================
  {
    lessonId: 'ch1_t1_cautruc',
    variantId: 'ch1_t1_f1',
    grade: '12',
    mode: '3d',
    kind: 'molecular_fr',
    title: 'Hộp phân tử 3D & Đồ thị lực tương tác F(r)',
    badge: 'Mô phỏng 3D · Động học phân tử',
  },
  {
    lessonId: 'ch1_t1_cautruc',
    variantId: 'ch1_t1_f2',
    grade: '12',
    mode: '3d',
    kind: 'molecular_fr',
    title: 'Cấu trúc 3 thể Rắn – Lỏng – Khí trong không gian 3D',
    badge: 'Mô phỏng 3D · Trạng thái chất',
  },
  {
    lessonId: 'ch2_t1_mohinh',
    variantId: 'ch2_t1_f1',
    grade: '12',
    mode: '3d',
    kind: 'gas_pvnrt',
    title: 'Mô hình khí lí tưởng trong bình pít-tông 3D',
    badge: 'Mô phỏng 3D · Khí lí tưởng',
  },
  {
    lessonId: 'ch2_t2_boyle',
    variantId: 'ch2_t2_f1',
    grade: '12',
    mode: '3d',
    kind: 'gas_pvnrt',
    title: 'Thông số trạng thái (p, V, T) trên bình pít-tông 3D',
    badge: 'Mô phỏng 3D · Khí lí tưởng',
  },
  {
    lessonId: 'ch2_t2_boyle',
    variantId: 'ch2_t2_f2',
    grade: '12',
    mode: '3d',
    kind: 'gas_pvnrt',
    title: 'Quá trình đẳng nhiệt Boyle & Đường hypebol p–V',
    badge: 'Mô phỏng 3D · Đẳng nhiệt',
  },
  {
    lessonId: 'ch2_t3_charles',
    variantId: 'ch2_t3_f1',
    grade: '12',
    mode: '3d',
    kind: 'gas_pvnrt',
    title: 'Quá trình đẳng áp Charles & Bình pít-tông 3D',
    badge: 'Mô phỏng 3D · Đẳng áp',
  },
  {
    lessonId: 'ch2_t4_dangtich',
    variantId: 'ch2_t4_f1',
    grade: '12',
    mode: '3d',
    kind: 'gas_pvnrt',
    title: 'Quá trình đẳng tích & Áp suất khí 3D',
    badge: 'Mô phỏng 3D · Đẳng tích',
  },
  {
    lessonId: 'ch2_t5_clapeyron',
    variantId: 'ch2_t5_f1',
    grade: '12',
    mode: '3d',
    kind: 'gas_pvnrt',
    title: 'Phương trình trạng thái pV = nRT (Bình 3D)',
    badge: 'Mô phỏng 3D · Clapeyron',
  },
  {
    lessonId: 'ch2_t7_dongnang',
    variantId: 'ch2_t7_f1',
    grade: '12',
    mode: '3d',
    kind: 'gas_pvnrt',
    title: 'Áp suất & Chuyển động nhiệt phân tử khí 3D',
    badge: 'Mô phỏng 3D · Động năng phân tử',
  },
  {
    lessonId: 'ch3_t1_tutruong',
    variantId: 'ch3_t1_f1',
    grade: '12',
    mode: '3d',
    kind: 'magnetic_balance',
    title: 'Từ trường & Đường sức từ N → S (Cân dòng điện 3D)',
    badge: 'Mô phỏng 3D · Từ trường',
    initialFocus: 'field',
  },
  {
    lessonId: 'ch3_t2_luctu',
    variantId: 'ch3_t2_f1',
    grade: '12',
    mode: '3d',
    kind: 'magnetic_balance',
    title: 'Cân dòng điện & Lực từ Ampère F = BIl sinα',
    badge: 'Mô phỏng 3D · Cân dòng điện',
    initialFocus: 'balance',
  },
  {
    lessonId: 'ch3_t2_luctu',
    variantId: 'ch3_t2_f2',
    grade: '12',
    mode: '3d',
    kind: 'magnetic_balance',
    title: 'Tương tác từ & Lực lên dòng điện / nam châm 3D',
    badge: 'Mô phỏng 3D · Lực từ',
    initialFocus: 'balance',
  },
  {
    lessonId: 'ch3_t3_camung',
    variantId: 'ch3_t3_f1',
    grade: '12',
    mode: '3d',
    kind: 'magnetic_balance',
    title: 'Từ trường, Từ thông & Cảm ứng điện từ 3D',
    badge: 'Mô phỏng 3D · Cảm ứng điện từ',
    initialFocus: 'induction',
  },
  {
    lessonId: 'ch4_t3_phongxa',
    variantId: 'ch4_t3_f1',
    grade: '12',
    mode: '2d',
    kind: 'nuclear_decay',
    title: 'Đồ thị phân rã phóng xạ N(t) = N₀·2^(−t/T)',
    badge: 'Đồ thị 2D · Hạt nhân',
  },
];

const REGISTRY_MAP = new Map<string, TheoryInteractiveConfig>(
  REGISTRY_ENTRIES.map((entry) => [`${entry.lessonId}::${entry.variantId}`, entry])
);

export function resolveTheoryInteractiveConfig(
  lessonId: string,
  variantId?: string
): TheoryInteractiveConfig | null {
  if (!lessonId || !variantId) return null;
  return REGISTRY_MAP.get(`${lessonId}::${variantId}`) ?? null;
}

export function listTheoryInteractiveConfigs(): TheoryInteractiveConfig[] {
  return REGISTRY_ENTRIES;
}
