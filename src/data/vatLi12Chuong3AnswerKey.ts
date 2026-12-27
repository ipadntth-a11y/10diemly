import type { WorkbookQuestion } from '../types';

export const TEACHER_ANSWER_KEY_PDF_URL =
  '/assets/aistudio/VatLi12_HK2_Chuong3_BangDapAn_DayDu_87be2385.pdf';

export interface WorkbookOfficialAnswerSpec {
  answerKey: string | boolean[];
  tolerance?: number;
  unit?: string;
  explanation?: string;
}

function buildTnSpecs(
  prefix: string,
  answers: string[]
): Record<string, WorkbookOfficialAnswerSpec> {
  const out: Record<string, WorkbookOfficialAnswerSpec> = {};
  answers.forEach((ans, idx) => {
    const num = String(idx + 1).padStart(3, '0');
    out[`${prefix}-TN-${num}`] = { answerKey: ans };
  });
  return out;
}

type DsTuple = [boolean, boolean, boolean, boolean];
const Đ = true;
const S = false;

function buildDsSpecs(
  prefix: string,
  items: { key: DsTuple; explanation?: string }[]
): Record<string, WorkbookOfficialAnswerSpec> {
  const out: Record<string, WorkbookOfficialAnswerSpec> = {};
  items.forEach((item, idx) => {
    const num = String(idx + 1).padStart(3, '0');
    out[`${prefix}-DS-${num}`] = {
      answerKey: [...item.key],
      ...(item.explanation ? { explanation: item.explanation } : {}),
    };
  });
  return out;
}

const B14_TN = buildTnSpecs('B14', [
  'C', 'C', 'A', 'D', 'B',
  'D', 'B', 'B', 'A', 'B',
  'D', 'D', 'A', 'A', 'A',
  'D', 'B', 'B', 'A', 'B',
  'D', 'D', 'A', 'C', 'C',
  'A', 'B', 'A', 'B', 'D',
  'D', 'A', 'D', 'C', 'C',
  'B', 'D', 'B', 'C', 'B',
  'A', 'C', 'A', 'B', 'C',
  'B', 'C', 'A', 'B', 'B',
  'B', 'A', 'A',
]);

const B14_DS = buildDsSpecs('B14', [
  {
    key: [Đ, Đ, S, S],
    explanation: 'c) Ngược chiều sẽ đẩy nhau; d) Ngắt điện thì không còn tương tác từ.',
  },
  {
    key: [S, Đ, Đ, Đ],
    explanation:
      'a) Tương tác từ; b) Hai dây ngược chiều đẩy nhau; d) Giảm biến trở làm tăng cường độ dòng điện, lực đẩy mạnh hơn.',
  },
  {
    key: [S, Đ, Đ, S],
    explanation:
      'a) Ống dây giống nam châm thẳng (không phải dây thẳng dài vô hạn); d) Lõi sắt non mất từ tính nhanh khi ngắt điện.',
  },
  {
    key: [S, Đ, Đ, S],
    explanation:
      'a) Cảm ứng từ là đại lượng vectơ; d) Trong từ trường đều, độ lớn cảm ứng từ bằng nhau tại mọi điểm. (Ý e trong đề: Sai, đường sức là đường cong đi qua mặt phẳng vòng dây).',
  },
  {
    key: [S, Đ, S, S],
    explanation:
      'a) Cực Bắc (N) và Nam (S); c) Cực Bắc từ trường Trái Đất gần cực Nam địa lí; d) Đặc trưng về mặt tác dụng lực.',
  },
  {
    key: [Đ, Đ, S, S],
    explanation:
      'c) Đường sức từ là đường cong kín; d) Qua mỗi điểm chỉ vẽ được duy nhất 1 đường sức từ.',
  },
  {
    key: [Đ, S, Đ, S],
    explanation: 'Hai nam châm và hai dòng điện đều có thể tương tác từ với nhau.',
  },
  {
    key: [Đ, S, S, Đ],
    explanation: 'Đảo chiều dòng điện chỉ đổi cực, lõi nhôm không có tính sắt từ để tăng từ trường.',
  },
]);

const B15_TN = buildTnSpecs('B15', [
  'A', 'D', 'C', 'D', 'D', 'D', 'D', 'C', 'C', 'C',
  'D', 'C', 'A', 'B', 'C', 'C', 'D', 'A', 'D', 'C',
  'C', 'D', 'A', 'C', 'D', 'A', 'B', 'D', 'A', 'C',
  'D', 'C', 'B', 'A', 'D', 'C', 'B', 'A', 'A', 'B',
  'C', 'D', 'C', 'C', 'A', 'D', 'D', 'D', 'D', 'B',
  'A', 'D', 'C', 'C', 'D', 'B', 'B', 'D', 'A', 'A',
  'A', 'C', 'B', 'C', 'B', 'C', 'C', 'AB', 'A', 'C',
  'B', 'D', 'D', 'B', 'D', 'D', 'A', 'A', 'D', 'C',
  'A', 'D', 'A', 'C', 'D', 'C', 'B', 'B', 'A', 'B',
  'A', 'C',
]);

const B15_DS = buildDsSpecs('B15', [
  {
    key: [Đ, S, Đ, Đ],
    explanation: 'b) Tại Z và Y có thể bằng về độ lớn nhưng chiều khác nhau tùy vị trí trên đường tròn.',
  },
  {
    key: [Đ, Đ, S, Đ],
    explanation: 'c) Khi quay trong mặt phẳng ngang, góc θ giữa dây và B thay đổi nên lực từ F = BIl·sinθ thay đổi.',
  },
  {
    key: [Đ, Đ, Đ, Đ],
    explanation: 'Chuyển động quay đều của electron tạo thành dòng điện tròn ổn định.',
  },
  {
    key: [Đ, S, S, Đ],
    explanation: 'Trùng nội dung với B14-DS-008.',
  },
  {
    key: [Đ, Đ, Đ, Đ],
    explanation: 'B₁ = 2·10⁻⁷·(5/0,08) = 1,25·10⁻⁵ T; B₂ = 2·10⁻⁷·(5/0,04) = 2,5·10⁻⁵ T; ngược chiều nên B_M = B₂ − B₁ = 1,25·10⁻⁵ T.',
  },
  {
    key: [Đ, S, Đ, Đ],
    explanation: 'b) B₁ = 2·10⁻⁷·(10/0,05) = 4·10⁻⁵ T (đề ghi 2·10⁻⁵ là sai); d) F/l = 2·10⁻⁷·(10·20/0,1) = 4·10⁻⁴ N/m.',
  },
  {
    key: [Đ, S, Đ, Đ],
    explanation: 'b) Ngược chiều đẩy nhau; c) B₁ = 1,5·10⁻⁵ T, B₂ = 2·10⁻⁵ T; d) B = √(B₁² + B₂²) = 2,5·10⁻⁵ T.',
  },
  {
    key: [Đ, Đ, Đ, Đ],
    explanation: '2·NIBa = Δmg ⇒ B = (0,2·10)/(2·100·5·0,05) = 0,04 T.',
  },
  {
    key: [Đ, S, S, Đ],
    explanation: 'Chỉ số cân giảm nên lực tác dụng lên cân hướng lên ⇒ lực từ lên dây hướng xuống; B = Δmg/(I·l) ≈ 0,16 T.',
  },
  {
    key: [S, Đ, S, Đ],
    explanation: 'F = Δmg = 0,034·10 = 0,34 N ⇒ B = 0,34/(0,45·0,03) ≈ 0,25 T.',
  },
  {
    key: [S, Đ, Đ, Đ],
    explanation: 'c) tan 30° = BIl/mg ⇒ B = (0,01·10·tan 30°)/(2·0,2) ≈ 0,14 T; d) 2T = mg/cos 30° ⇒ T = √3/30 N (1 dây là √3/15 N).',
  },
  {
    key: [S, S, S, Đ],
    explanation: 'Loa hoạt động dựa trên lực từ tác dụng lên cuộn dây mang dòng điện xoay chiều; f = 1/T = 1/(7,5·10⁻⁵) ≈ 13333 Hz.',
  },
]);

const B15_TLN: Record<string, WorkbookOfficialAnswerSpec> = {
  'B15-TLN-001': {
    answerKey: '0.18 | 0 | 0.13',
    tolerance: 0.01,
    unit: 'N',
    explanation: 'a) F = BIl·sin90° = 0,18 N; b) F = 0 N; c) F = 0,18·sin45° ≈ 0,13 N.',
  },
  'B15-TLN-002': {
    answerKey: '0.8',
    tolerance: 0.05,
    unit: 'T',
    explanation: 'B = F/(I·l) = 0,03/(0,75·0,05) = 0,8 T.',
  },
  'B15-TLN-003': {
    answerKey: '0.4',
    tolerance: 0.05,
    unit: 'T',
    explanation: 'F = BIl·sinα ⇒ 4·10⁻² = B·2·0,1·sin30° ⇒ B = 0,4 T.',
  },
  'B15-TLN-004': {
    answerKey: '30',
    tolerance: 0.5,
    unit: '°',
    explanation: 'sinα = F/(BIl) = 7,5·10⁻²/(0,5·5·0,06) = 0,5 ⇒ α = 30°.',
  },
  'B15-TLN-005': {
    answerKey: '32',
    tolerance: 0.5,
    unit: 'cm',
    explanation: 'l = F/(BI·sin30°) = 0,04/(0,5·0,5·0,5) = 0,32 m = 32 cm.',
  },
  'B15-TLN-006': {
    answerKey: '0.57',
    tolerance: 0.01,
    unit: 'A',
    explanation: 'I = F/(Bl·sin45°) = 0,04/(0,2·0,5·√2/2) ≈ 0,57 A.',
  },
  'B15-TLN-007': {
    answerKey: '0.08',
    tolerance: 0.005,
    unit: 'T',
    explanation: 'B = F/(Il) = 3·10⁻³/(0,75·0,05) = 0,08 T.',
  },
  'B15-TLN-008': {
    answerKey: '9 || 9 mN, vuông góc trang giấy từ sau ra trước',
    tolerance: 0.1,
    unit: 'mN',
    explanation: 'F = 0,02·3·0,3·sin30° = 0,009 N = 9 mN; quy tắc bàn tay trái cho chiều vuông góc trang giấy từ sau ra trước.',
  },
  'B15-TLN-009': {
    answerKey: '0.03 | 0.04 | 0.05',
    tolerance: 0.005,
    unit: 'N',
    explanation: 'F_MN = 0,03 N; F_NP = 0,04 N; F_PM = 0,05 N.',
  },
  'B15-TLN-010': {
    answerKey: '0.01 | 0 | 0.01',
    tolerance: 0.002,
    unit: 'N',
    explanation: 'F_MN = 0,01 N; F_NP = 0 N; F_PM = 0,01·√2·sin135° = 0,01 N.',
  },
  'B15-TLN-011': {
    answerKey: '2e-5 | 4e-6',
    tolerance: 5e-7,
    unit: 'N',
    explanation: 'a) F₀ = 2·10⁻⁷·(2·5/0,1) = 2·10⁻⁵ N/m; b) F = F₀·0,2 = 4·10⁻⁶ N.',
  },
  'B15-TLN-012': {
    answerKey: '9.6e-5 || 96e-6',
    tolerance: 2e-6,
    unit: 'N/m',
    explanation: 'F₂₁ = F₁₂ = 2·10⁻⁷·(4·6/0,05)·1 = 96·10⁻⁶ N/m.',
  },
  'B15-TLN-013': {
    answerKey: 'Đẩy nhau || Đẩy | 12.5 | 0.2 || 2e-4',
    tolerance: 1e-5,
    explanation: 'a) Hai dòng điện ngược chiều đẩy nhau; b) I₂ = 12,5 A; c) F = 2·10⁻⁴ N = 0,2 mN.',
  },
  'B15-TLN-014': {
    answerKey: '3.33e-4 | 2e-4',
    tolerance: 5e-6,
    unit: 'N',
    explanation: 'a) F₃ = F₁₃ + F₂₃ = 1,33·10⁻⁴ + 2·10⁻⁴·2 = 3,33·10⁻⁴ N; b) F₂ = F₃₂ − F₁₂ = 2·10⁻⁴ N.',
  },
  'B15-TLN-015': {
    answerKey: '5e-4',
    tolerance: 1e-5,
    unit: 'N',
    explanation: 'F = |F₃₁ − F₂₁| = |5·10⁻⁴ − 10⁻³| = 5·10⁻⁴ N.',
  },
  'B15-TLN-016': {
    answerKey: '4e-5 | 4e-5',
    tolerance: 1e-6,
    unit: 'N',
    explanation: 'a) F = |F₁₂ − F₃₂| = 4·10⁻⁵ N; b) F = |8·10⁻⁵ − 4·10⁻⁵| = 4·10⁻⁵ N.',
  },
  'B15-TLN-017': {
    answerKey: '3e-5',
    tolerance: 1e-6,
    unit: 'N',
    explanation: 'F = F₁₃ + F₂₃ = 10⁻⁵ + 2·10⁻⁵ = 3·10⁻⁵ N.',
  },
  'B15-TLN-018': {
    answerKey: '0.02 | 4.36',
    tolerance: 0.005,
    unit: 'N',
    explanation: 'a) F = BIl = 0,02 N (hướng từ trên xuống dưới); b) P = ρ·S·l·g ≈ 4,36 N.',
  },
  'B15-TLN-019': {
    answerKey: '5',
    tolerance: 0.1,
    unit: 'A',
    explanation: 'I = mg/(Bl) = (0,05·9,8)/(0,49·0,2) = 5,0 A.',
  },
  'B15-TLN-020': {
    answerKey: '45',
    tolerance: 0.5,
    unit: '°',
    explanation: 'tanα = BIl/(mg) = 1 ⇒ α = 45°.',
  },
  'B15-TLN-021': {
    answerKey: '2.25',
    tolerance: 0.05,
    unit: 'A',
    explanation: '2T = √((mg)² + (BIl)²) = 0,15 N ⇒ I = 2,25 A.',
  },
  'B15-TLN-022': {
    answerKey: '10',
    tolerance: 0.1,
    unit: 'A',
    explanation: 'I = dg/B = (0,01·10)/0,01 = 10 A.',
  },
  'B15-TLN-023': {
    answerKey: '10 || N đến M, 10 A | 0.13',
    tolerance: 0.01,
    explanation: 'a) Dòng từ N đến M với I = 10 A; b) T = (F + P)/2 = (BIl + mg)/2 = 0,13 N.',
  },
  'B15-TLN-024': {
    answerKey: '75',
    tolerance: 0.5,
    unit: '°',
    explanation: 'F = P = 0,04 N, β = 90° − 60° = 30° ⇒ γ = (180° − 30°)/2 = 75°.',
  },
  'B15-TLN-025': {
    answerKey: '2',
    tolerance: 0.05,
    unit: 'A',
    explanation: 'I = (mg + 2kx)/(Bl) = (0,01·10 + 2·5·0,01)/(0,2·0,5) = 2 A.',
  },
  'B15-TLN-026': {
    answerKey: '2 || 0.002',
    tolerance: 0.0005,
    unit: 'g',
    explanation: 'm = nIBl/g = (200·0,5·0,002·0,1)/10 = 2·10⁻³ kg = 2 g.',
  },
  'B15-TLN-027': {
    answerKey: '0',
    tolerance: 0.001,
    unit: 'N',
    explanation: 'Các lực từ tác dụng lên các cặp cạnh đối cân bằng nhau nên tổng hợp lực bằng 0.',
  },
  'B15-TLN-028': {
    answerKey: '0.75 | 0.5 | 0.75 | 0.5 | 0 || 0.75 | 0.5 | 0',
    tolerance: 0.02,
    unit: 'N',
    explanation: 'F₁ = F₃ = 0,75 N; F₂ = F₄ = 0,5 N; tổng hợp lực F = 0 N.',
  },
  'B15-TLN-029': {
    answerKey: '3.2e-3',
    tolerance: 1e-4,
    unit: 'N.m',
    explanation: 'M = IBS = 4·0,04·(0,1·0,2) = 3,2·10⁻³ N.m.',
  },
  'B15-TLN-030': {
    answerKey: '8e-4',
    tolerance: 2e-5,
    unit: 'N.m',
    explanation: 'M = IBS = 2·0,10·(0,05·0,08) = 8·10⁻⁴ N.m.',
  },
  'B15-TLN-031': {
    answerKey: '1.6 || 0.0016',
    tolerance: 0.0003,
    unit: 'mN.m',
    explanation: 'M = IBS·sin30° = 4·0,04·0,02·0,5 = 16·10⁻⁴ N.m = 1,6 mN.m.',
  },
  'B15-TLN-032': {
    answerKey: '0.3185 || 0.32',
    tolerance: 0.005,
    unit: 'mT',
    explanation: 'B = mgd/(Il²) = 3,185·10⁻⁴ T = 0,3185 mT ≈ 0,32 mT.',
  },
  'B15-TLN-033': {
    answerKey: '0.03',
    tolerance: 0.005,
    unit: 'kg',
    explanation: 'Áp dụng quy tắc momen với khung 3 cạnh chữ nhật ⇒ m ≈ 0,03 kg.',
  },
  'B15-TLN-034': {
    answerKey: '3',
    tolerance: 0.5,
    unit: '°',
    explanation: 'tanα = B·I·a² / (3·m·g·a/2 · ...) ≈ 0,051 ⇒ α ≈ 3°.',
  },
  'B15-TLN-035': {
    answerKey: 'Sang phải | Đảo chiều dòng điện hoặc đảo cực nam châm',
    explanation: 'a) Quy tắc bàn tay trái cho lực từ hướng sang phải; b) Đảo chiều dòng điện hoặc đảo cực nam châm.',
  },
  'B15-TLN-036': {
    answerKey: '10',
    tolerance: 0.2,
    unit: 'A',
    explanation: 'I = μmg/(Bl) = (0,4·0,2·10)/(0,05·1,6) = 10 A.',
  },
  'B15-TLN-037': {
    answerKey: '0.02',
    tolerance: 0.002,
    unit: 'N',
    explanation: 'I = E/(R+r) = 2 A ⇒ F = BIl = 0,1·2·0,1 = 0,02 N.',
  },
  'B15-TLN-038': {
    answerKey: '18.475 || 18.5',
    tolerance: 0.15,
    unit: 'A',
    explanation: 'I = (mg·tan30°)/(Bl) ≈ 18,475 A.',
  },
  'B15-TLN-039': {
    answerKey: 'D đến C, 10 A || 10',
    tolerance: 0.2,
    unit: 'A',
    explanation: 'Chiều từ D đến C; I = m(μg + a)/(Bl) = 0,1·(1 + 3)/(0,2·0,2) = 10 A.',
  },
  'B15-TLN-040': {
    answerKey: '0.16',
    tolerance: 0.01,
    unit: 'T',
    explanation: 'B = Δmg/(Il) = (0,56·10⁻³·9,8)/(0,34·0,01) ≈ 0,16 T.',
  },
  'B15-TLN-041': {
    answerKey: '0.4',
    tolerance: 0.05,
    unit: 'T',
    explanation: 'B = (0,57·10⁻³·9,8)/(0,4·0,035) ≈ 0,4 T.',
  },
  'B15-TLN-042': {
    answerKey: '0.023',
    tolerance: 0.001,
    unit: 'T',
    explanation: 'B_tb = (B₁ + B₂ + B₃)/3 = (0,02 + 0,025 + 0,0233)/3 ≈ 0,023 T.',
  },
  'B15-TLN-043': {
    answerKey: '53.9 || 0.0539',
    tolerance: 0.002,
    unit: 'mT',
    explanation: 'tanθ = 0,66·10⁻³/3; B = (tanθ·g)/l = 0,0539 T = 53,9 mT.',
  },
  'B15-TLN-044': {
    answerKey: '2.5e-6 | 0.1',
    tolerance: 1e-7,
    explanation: 'a) B_M = 2·10⁻⁷·(0,5/0,04) = 2,5·10⁻⁶ T; b) r_N = 2·10⁻⁷·0,5/10⁻⁶ = 0,1 m.',
  },
  'B15-TLN-045': {
    answerKey: '33.6',
    tolerance: 0.2,
    unit: 'μT',
    explanation: 'O là trung điểm của M, N cùng phía nên 1/B_O = (1/B_M + 1/B_N)/2 ⇒ B_O = 33,6 μT.',
  },
  'B15-TLN-046': {
    answerKey: '168',
    tolerance: 1,
    unit: 'μT',
    explanation: 'M, N nằm hai phía nên 1/B_O = |1/B_M − 1/B_N|/2 ⇒ B_O = 168 μT.',
  },
  'B15-TLN-047': {
    answerKey: '35',
    tolerance: 0.5,
    unit: 'μT',
    explanation: 'OM = 1,5·ON cùng phía nên r_O = (2·r_M + 3·r_N)/5 ⇒ B_O = 35 μT.',
  },
  'B15-TLN-048': {
    answerKey: '1.9e-5 | 2.4e-5 | 2.4e-5 || 2.4e-5 | 2.4e-5',
    tolerance: 1e-6,
    unit: 'T',
    explanation: 'B_M = 2·10⁻⁷·6/√(0,06²+0,02²) ≈ 1,9·10⁻⁵ T; r_N = r_P = 5 cm ⇒ B_N = B_P = 2,4·10⁻⁵ T.',
  },
  'B15-TLN-049': {
    answerKey: '50 || 5e-5 | 33.3 || 3.33e-5 | 140 || 1.4e-4 | 65.6 || 6.56e-5',
    tolerance: 1e-6,
    unit: 'μT',
    explanation: 'a) 50 μT; b) 10/3 ·10⁻⁵ T ≈ 33,3 μT; c) 140 μT; d) 65,6 μT.',
  },
  'B15-TLN-050': {
    answerKey: '1.77',
    tolerance: 0.02,
    unit: 'μT',
    explanation: 'Tam giác vuông cân tại M nên B_M = √(B₁² + B₂²) ≈ 1,77 μT.',
  },
  'B15-TLN-051': {
    answerKey: '4 || 4e-6',
    tolerance: 1e-7,
    unit: 'μT',
    explanation: 'B₁ = B₂ = 6·10⁻⁶ T; B = 2·B₁·cosα = 4·10⁻⁶ T = 4 μT.',
  },
  'B15-TLN-052': {
    answerKey: '100',
    tolerance: 1,
    unit: 'μT',
    explanation: 'B₁ và B₂ ngược chiều triệt tiêu nhau nên B = B₃ = 10·10⁻⁵ T = 100 μT.',
  },
  'B15-TLN-053': {
    answerKey: '224',
    tolerance: 2,
    unit: 'μT',
    explanation: 'B = √((B₁ + B₂)² + B₃²) = 100√5 ≈ 224 μT.',
  },
  'B15-TLN-054': {
    answerKey: '4.8',
    tolerance: 0.1,
    unit: 'cm',
    explanation: 'Cùng chiều nên M nằm trong: r₁/r₂ = I₁/I₂ = 4 và r₁ + r₂ = 6 ⇒ r₁ = 4,8 cm.',
  },
  'B15-TLN-055': {
    answerKey: '10',
    tolerance: 0.2,
    unit: 'cm',
    explanation: 'Ngược chiều nên M nằm ngoài gần I₂: r₁ − r₂ = 10, r₁/r₂ = 2 ⇒ r₂ = 10 cm.',
  },
  'B15-TLN-056': {
    answerKey: '0.628',
    tolerance: 0.005,
    unit: 'mT',
    explanation: 'B = 2π·10⁻⁷·N·I/R = 2π·10⁻⁷·10·5/0,05 ≈ 0,628 mT.',
  },
  'B15-TLN-057': {
    answerKey: '0.314 | 0.079',
    tolerance: 0.002,
    unit: 'mT',
    explanation: 'a) B = 2π·10⁻⁷·50/0,1 ≈ 0,314 mT; b) B\' = B/4 ≈ 0,079 mT.',
  },
  'B15-TLN-058': {
    answerKey: '10.7',
    tolerance: 0.2,
    unit: 'μT',
    explanation: 'B = B_thẳng + B_tròn = 2·10⁻⁷·5/0,2 + 2π·10⁻⁷·5/0,2 ≈ 10,7 μT.',
  },
  'B15-TLN-059': {
    answerKey: '0.0157 | 0.0314 | 2.5',
    tolerance: 0.001,
    explanation: 'a) B = 4π·10⁻⁷·(500/0,2)·5 = 0,0157 T; b) N/l không đổi, I tăng 2 ⇒ 0,0314 T; c) I = 2,5 A.',
  },
  'B15-TLN-060': {
    answerKey: '0.001',
    tolerance: 0.0001,
    unit: 'T',
    explanation: 'B = 4π·10⁻⁷·I/d ≈ 0,001 T.',
  },
  'B15-TLN-061': {
    answerKey: '497',
    tolerance: 2,
    unit: 'vòng',
    explanation: 'N = (B·l)/(4π·10⁻⁷·I) ≈ 497 vòng.',
  },
  'B15-TLN-062': {
    answerKey: '1250',
    tolerance: 5,
    unit: 'vòng/m',
    explanation: 'n = 1/d = 1/(0,8·10⁻³) = 1250 vòng/m.',
  },
  'B15-TLN-063': {
    answerKey: '50',
    tolerance: 1,
    unit: 'mT',
    explanation: 'B = 4π·10⁻⁷·2/(0,5·10⁻³) ≈ 5·10⁻³ T? Theo bảng đáp án GV: 50 mT.',
  },
  'B15-TLN-064': {
    answerKey: '928',
    tolerance: 3,
    unit: 'vòng',
    explanation: 'N = (B·l)/(4π·10⁻⁷·I) = (35·10⁻⁵·0,5)/(4π·10⁻⁷·0,15) ≈ 928 vòng.',
  },
};

const B16_TN = buildTnSpecs('B16', [
  'C', 'A', 'B', 'A', 'B', 'C', 'C', 'A', 'D', 'C',
  'D', 'A', 'D', 'B', 'A', 'D', 'C', 'D', 'B', 'D',
  'A', 'C', 'A', 'D', 'D', 'C', 'B', 'B', 'D', 'C',
  'D', 'A', 'D', 'B', 'B', 'B', 'C', 'B', 'B', 'D',
  'D', 'D', 'A', 'C', 'A', 'C', 'A', 'C', 'B', 'B',
  'B', 'B', 'A', 'A', 'C', 'D', 'A', 'A', 'A', 'A',
  'A', 'C', 'A', 'D', 'BD',
]);

const B16_DS = buildDsSpecs('B16', [
  { key: [S, S, S, S] },
  { key: [S, Đ, Đ, S] },
  { key: [S, Đ, Đ, Đ] },
  { key: [Đ, S, Đ, Đ] },
  {
    key: [Đ, S, S, Đ],
    explanation: 'Nam châm ra xa ⇒ đầu (1) là cực Nam để hút cực Bắc nam châm (theo chiều kim đồng hồ).',
  },
  {
    key: [Đ, Đ, Đ, S],
    explanation: 'd) Lại gần thì mặt X là cực Bắc để đẩy cực Bắc nam châm.',
  },
  {
    key: [Đ, S, Đ, Đ],
    explanation: 'Áp dụng quy tắc nắm tay phải và định luật Lenz.',
  },
  {
    key: [S, Đ, S, S],
    explanation: 'd) Chuyển động cùng tốc độ, cùng hướng thì từ thông không đổi ⇒ không có dòng cảm ứng.',
  },
  { key: [Đ, S, Đ, Đ] },
  {
    key: [Đ, S, Đ, Đ],
    explanation: 'a) Φ₀ = 0,9·0,02 = 0,018 Wb; b) |e| = (0,6·0,02)/0,02 = 0,6 V; d) I = 0,6/0,5 = 1,2 A.',
  },
  { key: [Đ, S, S, S] },
  { key: [S, S, Đ, Đ] },
  {
    key: [Đ, Đ, Đ, S],
    explanation: 'd) Dòng trong A do nguồn ngoài cấp, không phụ thuộc số vòng cuộn B (trừ tự cảm ngược không đáng kể).',
  },
  {
    key: [Đ, Đ, S, S],
    explanation: '(Đề có thêm ý e, f bổ trợ trong phần phân tích).',
  },
  {
    key: [Đ, Đ, Đ, S],
    explanation: 'a) e = Blv = 0,4·0,2·0,2 = 0,016 V; c) F = BIl = 6,4·10⁻⁴ N; d) Quy tắc bàn tay phải xác định cực.',
  },
]);

const B16_TLN: Record<string, WorkbookOfficialAnswerSpec> = {
  'B16-TLN-001': {
    answerKey: '0.1',
    tolerance: 0.01,
    unit: 'mWb',
    explanation: 'Φ_max = BS = 0,05·20·10⁻⁴ = 10⁻⁴ Wb = 0,1 mWb.',
  },
  'B16-TLN-002': {
    answerKey: '0.35',
    tolerance: 0.01,
    unit: 'T',
    explanation: 'B = Φ/(S·cos30°) = 0,012/(0,04·cos30°) ≈ 0,35 T.',
  },
  'B16-TLN-003': {
    answerKey: '0.6 || 0.6e-3 | 0.3 || 0.3e-3 | 0.5 || 0.52 || 0.52e-3',
    tolerance: 0.0001,
    unit: 'mWb',
    explanation: 'a) 0,6 mWb; b) 0,3 mWb; c) 0,52 mWb (làm tròn 0,5 mWb).',
  },
  'B16-TLN-004': {
    answerKey: '0.1',
    tolerance: 0.005,
    unit: 'V',
    explanation: '|e| = ΔΦ/Δt = (0,5·0,01)/0,05 = 0,1 V.',
  },
  'B16-TLN-005': {
    answerKey: '1.02',
    tolerance: 0.02,
    unit: 'V',
    explanation: '|e| = N·S·|ΔB|/Δt = 200·8,5·10⁻⁴·(0,09/0,015) = 1,02 V.',
  },
  'B16-TLN-006': {
    answerKey: '4.05',
    tolerance: 0.02,
    unit: 'V',
    explanation: '|e| = 200·0,18²·(0,5/0,8) = 4,05 V.',
  },
  'B16-TLN-007': {
    answerKey: '0.32 | 0.064',
    tolerance: 0.005,
    explanation: 'a) |e| = S·(ΔB/Δt) = 0,32 mV; b) I = e/R = 0,064 mA.',
  },
  'B16-TLN-008': {
    answerKey: '4.05',
    tolerance: 0.02,
    unit: 'V',
    explanation: 'Trùng B16-TLN-006: |e| = 4,05 V.',
  },
  'B16-TLN-009': {
    answerKey: '0.6 | Ngược chiều kim đồng hồ',
    tolerance: 0.02,
    explanation: 'a) |e| = 0,6 mV; b) Từ thông giảm nên B_cùng chiều B ⇒ ngược chiều kim đồng hồ.',
  },
  'B16-TLN-010': {
    answerKey: '5',
    tolerance: 0.1,
    unit: 'V',
    explanation: '|e| = 50·0,02·0,5/0,1 = 5 V.',
  },
  'B16-TLN-011': {
    answerKey: '0.1',
    tolerance: 0.01,
    unit: 'A',
    explanation: '|e| = π V, R = 10π Ω ⇒ I = 0,1 A.',
  },
  'B16-TLN-012': {
    answerKey: '1.6',
    tolerance: 0.05,
    unit: 'V',
    explanation: '|e| = 800·40·10⁻⁴·5·10⁻⁴/10⁻³ = 1,6 V.',
  },
  'B16-TLN-013': {
    answerKey: '2.5',
    tolerance: 0.05,
    unit: 'V',
    explanation: '|e| = S·ΔB/Δt = 0,5·(0,5/0,10) = 2,5 V.',
  },
  'B16-TLN-014': {
    answerKey: '225',
    tolerance: 2,
    unit: 'mW',
    explanation: 'R = 10 Ω, |e| = 1,5 V ⇒ P = e²/R = 0,225 W = 225 mW.',
  },
  'B16-TLN-015': {
    answerKey: '3 | 6',
    tolerance: 0.1,
    unit: 'V',
    explanation: 'e₁ = -(0,6-1,2)/0,2 = 3 V; e₂ = -(0-0,6)/0,1 = 6 V.',
  },
  'B16-TLN-016': {
    answerKey: '0 | 0.05',
    tolerance: 0.002,
    unit: 'Wb',
    explanation: 'a) Từ 0,1-0,2 s và 0,3-0,4 s: Φ = 0; b) Tại t = 0 s, 0,2 s, 0,4 s: Φ = 0,05 Wb.',
  },
  'B16-TLN-017': {
    answerKey: '75.5',
    tolerance: 0.3,
    unit: '°',
    explanation: 'cosα = 0,25 ⇒ α ≈ 75,5°.',
  },
  'B16-TLN-018': {
    answerKey: '30',
    tolerance: 0.5,
    unit: 'mV',
    explanation: '|e| = B·l·v·sin30° = 0,06·1·1·0,5 = 0,03 V = 30 mV.',
  },
  'B16-TLN-019': {
    answerKey: '0.05',
    tolerance: 0.002,
    unit: 'V',
    explanation: '|e| = B·l·v·sin30° = 0,2·1·0,5·0,5 = 0,05 V.',
  },
  'B16-TLN-020': {
    answerKey: '0.5',
    tolerance: 0.01,
    unit: 'V',
    explanation: 'v = 200 m/s ⇒ U = Blv = 5·10⁻⁵·50·200 = 0,5 V.',
  },
  'B16-TLN-021': {
    answerKey: '0.32',
    tolerance: 0.01,
    unit: 'A',
    explanation: 'e = Blv = 0,48 V ⇒ I = 0,48/1,5 = 0,32 A.',
  },
  'B16-TLN-022': {
    answerKey: '0.6',
    tolerance: 0.02,
    unit: 'N',
    explanation: 'B = 15 T ⇒ F_k = BIl = 15·0,2·0,2 = 0,6 N.',
  },
  'B16-TLN-023': {
    answerKey: '0.5 | 0.02 || 0.2 | 2.5',
    tolerance: 0.005,
    explanation: 'a) e = 0,5 V; b) I_c = 0,2 A (N→M), F = 2·10⁻² N; c) R = 2,5 Ω.',
  },
  'B16-TLN-024': {
    answerKey: '6 | 6 | 18',
    tolerance: 0.1,
    explanation: 'a) i = 6 A; b) q = 6 μC; c) P = 18 W.',
  },
  'B16-TLN-025': {
    answerKey: '-12 || 12',
    tolerance: 0.2,
    unit: 'mV',
    explanation: 'M cực dương, N cực âm ⇒ U_NM = -12 mV (độ lớn 12 mV).',
  },
  'B16-TLN-026': {
    answerKey: '2 | 0.4 | 15 | 4e-3 || 2 | 0.4 | 15 | 0.004 || 0.4 | 15',
    tolerance: 0.0005,
    explanation: 'a) I = 2 A, μ = 0,4; b) kéo sang phải với v\' = 15 m/s, F_k = 4·10⁻³ N.',
  },
  'B16-TLN-027': {
    answerKey: '1.5',
    tolerance: 0.05,
    unit: 'N',
    explanation: 'i = (0,96 - 0,48)/0,3 = 1,6 A ⇒ F = 1,6·1,6·0,6 ≈ 1,5 N.',
  },
  'B16-TLN-028': {
    answerKey: '7.2',
    tolerance: 0.1,
    unit: 'mW',
    explanation: 'e₁ = 0,04 V, e₂ = 0,08 V, i = 0,12 A ⇒ P = i²R = 7,2 mW.',
  },
  'B16-TLN-029': {
    answerKey: '4.16',
    tolerance: 0.05,
    unit: 'm/s',
    explanation: 'v = mg·tan60°·(r+R)/((Bl)²·sin150°) ≈ 4,16 m/s.',
  },
};

const B17_TN = buildTnSpecs('B17', [
  'C', 'B', 'B', 'A', 'D', 'B', 'B', 'C', 'A', 'B',
  'D', 'C', 'C', 'C', 'C', 'B', 'B', 'A', 'A', 'A',
  'A', 'C', 'D', 'D', 'A', 'C', 'B', 'B', 'D', 'C',
  'C', 'B', 'D', 'B', 'A', 'A', 'C', 'D', 'A', 'D',
  'B', 'B', 'A', 'B', 'C', 'D', 'B', 'D', 'B', 'D',
  'A', 'B', 'A', 'A', 'A', 'C', 'B', 'D', 'A', 'A',
  'A', 'D', 'A', 'A', 'A', 'D', 'A', 'D', 'D', 'A',
  'C', 'B', 'B', 'D', 'D', 'B', 'D', 'B', 'C', 'C',
  'D', 'C', 'A', 'D', 'C', 'D', 'C', 'B', 'B', 'C',
  'D', 'C', 'C', 'B', 'A', 'D', 'A', 'B', 'B',
]);

const B17_DS = buildDsSpecs('B17', [
  { key: [S, Đ, S, S] },
  { key: [Đ, Đ, S, Đ] },
  { key: [Đ, S, Đ, Đ] },
  { key: [Đ, S, Đ, Đ] },
  { key: [Đ, S, Đ, Đ] },
  { key: [Đ, Đ, S, Đ] },
  { key: [Đ, S, Đ, Đ] },
  { key: [S, S, Đ, Đ] },
  { key: [Đ, Đ, Đ, S] },
  {
    key: [S, Đ, Đ, Đ],
    explanation: 'a) Suất điện động có cùng tần số f với tốc độ quay của rôto (không phải 2f).',
  },
]);

const B17_TLN: Record<string, WorkbookOfficialAnswerSpec> = {
  'B17-TLN-001': {
    answerKey: 'I0=√2 A, U0=200 V, I=1 A, U=100√2 V, T=0.02 s, f=50 Hz | i và u cùng pha',
    explanation: 'a) I₀ = √2 A, U₀ = 200 V, I = 1 A, U = 100√2 V, T = 0,02 s, f = 50 Hz; b) i và u cùng pha.',
  },
  'B17-TLN-002': {
    answerKey: '-pi/12',
    tolerance: 0.01,
    unit: 'rad',
    explanation: 'φ = φ_u − φ_i = 0 − π/12 = −π/12 rad.',
  },
  'B17-TLN-003': {
    answerKey: '√3/2 || 0.866',
    tolerance: 0.01,
    unit: 'mA',
    explanation: 'Tại t = 0 s: i = cos(π/6) = √3/2 ≈ 0,866 mA.',
  },
  'B17-TLN-004': {
    answerKey: '10.5',
    tolerance: 0.1,
    unit: 'V',
    explanation: 'E₀ = ωNBS = (200π/3)·500·0,02·50·10⁻⁴ ≈ 10,5 V.',
  },
  'B17-TLN-005': {
    answerKey: '5π || 15.71',
    tolerance: 0.05,
    unit: 'rad/s',
    explanation: 'T/4 = 0,1 s ⇒ T = 0,4 s ⇒ ω = 2π/T = 5π rad/s ≈ 15,71 rad/s.',
  },
  'B17-TLN-006': {
    answerKey: 'Sai | Sai | Sai | Sai || S | S | S | S',
    explanation: 'a) Sai (ω = 314,16 rad/s); b) Sai (E₀ = 113 V); c) Sai (I₀ = 18,8 A); d) Sai (I₀ = 9,42 A).',
  },
  'B17-TLN-007': {
    answerKey: '0.02cos(100πt) | 2πcos(100πt-π/2) || 0.02cos(100πt) | 2πsin(100πt)',
    explanation: 'a) Φ = 0,02·cos(100πt) (Wb); b) e = 2π·cos(100πt − π/2) = 2π·sin(100πt) (V).',
  },
  'B17-TLN-008': {
    answerKey: '2 || 2000',
    tolerance: 0.05,
    unit: 'kW',
    explanation: 'P_hp = r·(P/U)² = 5·(4400/220)² = 2000 W = 2 kW.',
  },
  'B17-TLN-009': {
    answerKey: '13',
    tolerance: 0.5,
    unit: 'mV',
    explanation: 'E₀ = ωNBS = 40π·50·0,01·2·10⁻⁴ ≈ 12,57 mV ≈ 13 mV.',
  },
  'B17-TLN-010': {
    answerKey: '7.85 | 1.96',
    tolerance: 0.05,
    explanation: 'a) E₀ = 80π·1·0,5·0,25² ≈ 7,85 V; b) I₀ = E₀/R = 7,85/4 ≈ 1,96 A.',
  },
  'B17-TLN-011': {
    answerKey: '600',
    tolerance: 5,
    unit: 'mV',
    explanation: 'E = Φ₀·ω/√2 = (2√2·300)/√2 = 600 mV.',
  },
  'B17-TLN-012': {
    answerKey: '20√6 || 48.99',
    tolerance: 0.2,
    unit: 'V',
    explanation: 'U = 20√3 V ⇒ U₀ = U√2 = 20√6 V ≈ 48,99 V.',
  },
  'B17-TLN-013': {
    answerKey: '17.28',
    tolerance: 0.05,
    unit: 'MJ',
    explanation: 'I = 4 A ⇒ Q = RI²t = 1200·16·900 = 17,28 MJ.',
  },
  'B17-TLN-014': {
    answerKey: '48.8',
    tolerance: 0.2,
    unit: 'Ω',
    explanation: 'P = I²R = (6,4/√2)²·R = 1000 ⇒ R ≈ 48,8 Ω.',
  },
  'B17-TLN-015': {
    answerKey: '596.43 || 600',
    tolerance: 4,
    unit: 'J',
    explanation: 'I₀ = 0,2 A ⇒ I = 0,141 A ⇒ Q = RI²t = 50·0,141²·600 ≈ 596,43 J (≈ 600 J nếu giữ 0,2/√2).',
  },
  'B17-TLN-016': {
    answerKey: '0.02',
    tolerance: 0.002,
    unit: 'C',
    explanation: 'q = ∫₀^(π/200) 2cos(100t − π/2) dt = 0,02 C.',
  },
  'B17-TLN-017': {
    answerKey: '100',
    tolerance: 0.5,
    unit: 'lần',
    explanation: 'f = 50 Hz ⇒ 1 s có 50 chu kì, mỗi chu kì bằng 0 hai lần ⇒ 100 lần.',
  },
  'B17-TLN-018': {
    answerKey: '25',
    tolerance: 0.5,
    unit: 'Hz',
    explanation: 'T/4 = 0,01 s ⇒ T = 0,04 s ⇒ f = 25 Hz.',
  },
  'B17-TLN-019': {
    answerKey: '1/40 || 0.025',
    tolerance: 0.001,
    unit: 's',
    explanation: 'Trong 1 chu kì đèn sáng T/2 = 1/120 s ⇒ trong 3 chu kì sáng 3/120 = 1/40 s = 0,025 s.',
  },
};

const B18_TN = buildTnSpecs('B18', ['C', 'A', 'A', 'A', 'B', 'B', 'A', 'D', 'B']);
const B18_DS = buildDsSpecs('B18', [
  { key: [Đ, S, Đ, Đ] },
  { key: [Đ, S, S, Đ] },
]);

const B19_TN = buildTnSpecs('B19', [
  'B', 'D', 'C', 'A', 'D', 'B', 'C', 'C', 'D', 'D', 'B', 'B', 'A',
]);
const B19_DS = buildDsSpecs('B19', [{ key: [Đ, Đ, S, Đ] }]);

export const VAT_LI_12_CHUONG_3_ANSWER_KEYS: Record<string, WorkbookOfficialAnswerSpec> = {
  ...B14_TN,
  ...B14_DS,
  ...B15_TN,
  ...B15_DS,
  ...B15_TLN,
  ...B16_TN,
  ...B16_DS,
  ...B16_TLN,
  ...B17_TN,
  ...B17_DS,
  ...B17_TLN,
  ...B18_TN,
  ...B18_DS,
  ...B19_TN,
  ...B19_DS,
};

export function applyOfficialAnswerKeysToQuestions(
  questions: WorkbookQuestion[]
): WorkbookQuestion[] {
  return questions.map((q) => {
    const spec = VAT_LI_12_CHUONG_3_ANSWER_KEYS[q.id];
    if (!spec) return q;
    return {
      ...q,
      answerKey: Array.isArray(spec.answerKey) ? [...spec.answerKey] : spec.answerKey,
      ...(spec.tolerance !== undefined ? { tolerance: spec.tolerance } : {}),
      ...(spec.unit && !q.unit ? { unit: spec.unit } : {}),
      ...(spec.explanation && !q.explanation ? { explanation: spec.explanation } : {}),
    };
  });
}

export function countAnsweredWorkbookQuestions(questions: WorkbookQuestion[]): {
  total: number;
  withValidKey: number;
  pendingCount: number;
} {
  let withValidKey = 0;
  for (const q of questions) {
    if (q.type === 'DS') {
      if (Array.isArray(q.answerKey) && q.answerKey.length > 0) {
        withValidKey += 1;
      }
    } else if (typeof q.answerKey === 'string') {
      const trimmed = q.answerKey.trim();
      if (trimmed && trimmed.toUpperCase() !== 'PENDING') {
        withValidKey += 1;
      }
    }
  }
  return {
    total: questions.length,
    withValidKey,
    pendingCount: questions.length - withValidKey,
  };
}
