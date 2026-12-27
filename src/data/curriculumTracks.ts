import type {
  CurriculumTrack,
  DiagnosticQuestionItem,
  GradeKey,
  GradeTrackId,
} from '../types';

export const DEFAULT_UNLOCK_THRESHOLD_PCT = 70;

export function getTrackIdForGrade(grade?: string | null): GradeTrackId {
  const clean = String(grade || '').trim();
  if (clean.startsWith('10') || clean.includes('VL10')) return 'VL10_2026_2027';
  if (clean.startsWith('11') || clean.includes('VL11')) return 'VL11_2026_2027';
  return 'VL12_2026_2027';
}

export function getGradeFromTrackId(trackId: GradeTrackId): GradeKey {
  if (trackId === 'VL10_2026_2027') return '10';
  if (trackId === 'VL11_2026_2027') return '11';
  return '12';
}

export const CANONICAL_CURRICULUM_TRACKS: Record<GradeTrackId, CurriculumTrack> = {
  VL10_2026_2027: {
    trackId: 'VL10_2026_2027',
    grade: '10',
    academicYear: '2026-2027',
    title: 'Lộ trình năng lực Vật lí 10 (Nền tảng → Giữa năm)',
    diagnosticExamId: 'DIAG_VL10_2026_2027',
    diagnosticDurationMinutes: 20,
    expectedNodeOrder: 3,
    unlockThresholdPct: 70,
    isPublished: true,
    nodes: [
      {
        nodeId: 'VL10_N1',
        order: 1,
        title: 'Sai số, đơn vị SI & mở đầu',
        chapter: 'Chương 1',
        lessonRange: 'Bài 1 – Bài 3',
        questionTagIds: ['VL10-C1-SI', 'VL10-C1-ERR'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL10_N2',
        order: 2,
        title: 'Độ dịch chuyển, vận tốc & đồ thị',
        chapter: 'Chương 2',
        lessonRange: 'Bài 4 – Bài 7',
        questionTagIds: ['VL10-C2-VEL', 'VL10-C2-GRAPH'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL10_N3',
        order: 3,
        title: 'Gia tốc, rơi tự do & chuyển động ném',
        chapter: 'Chương 2',
        lessonRange: 'Bài 8 – Bài 12',
        questionTagIds: ['VL10-C2-ACC', 'VL10-C2-PROJ'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL10_N4',
        order: 4,
        title: 'Ba định luật Newton & tổng hợp lực',
        chapter: 'Chương 3',
        lessonRange: 'Bài 13 – Bài 17',
        questionTagIds: ['VL10-C3-NEWTON', 'VL10-C3-FRIC'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL10_N5',
        order: 5,
        title: 'Moment lực & cân bằng vật rắn',
        chapter: 'Chương 3',
        lessonRange: 'Bài 18 – Bài 22',
        questionTagIds: ['VL10-C3-MOMENT', 'VL10-C3-EQ'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL10_N6',
        order: 6,
        title: 'Công, công suất & bảo toàn cơ năng',
        chapter: 'Chương 4',
        lessonRange: 'Bài 23 – Bài 27',
        questionTagIds: ['VL10-C4-WORK', 'VL10-C4-ENERGY'],
        unlockThresholdPct: 70,
      },
    ],
  },
  VL11_2026_2027: {
    trackId: 'VL11_2026_2027',
    grade: '11',
    academicYear: '2026-2027',
    title: 'Lộ trình năng lực Vật lí 11 (Nền tảng → Giữa năm)',
    diagnosticExamId: 'DIAG_VL11_2026_2027',
    diagnosticDurationMinutes: 20,
    expectedNodeOrder: 3,
    unlockThresholdPct: 70,
    isPublished: true,
    nodes: [
      {
        nodeId: 'VL11_N1',
        order: 1,
        title: 'Dao động điều hòa & đại lượng đặc trưng',
        chapter: 'Chương 1',
        lessonRange: 'Bài 1 – Bài 4',
        questionTagIds: ['VL11-C1-SHM', 'VL11-C1-PHASE'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL11_N2',
        order: 2,
        title: 'Năng lượng dao động & cộng hưởng',
        chapter: 'Chương 1',
        lessonRange: 'Bài 5 – Bài 7',
        questionTagIds: ['VL11-C1-EN', 'VL11-C1-RES'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL11_N3',
        order: 3,
        title: 'Sóng cơ, bước sóng & sóng điện từ',
        chapter: 'Chương 2',
        lessonRange: 'Bài 8 – Bài 11',
        questionTagIds: ['VL11-C2-WAVE', 'VL11-C2-EM'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL11_N4',
        order: 4,
        title: 'Giao thoa sóng & sóng dừng',
        chapter: 'Chương 2',
        lessonRange: 'Bài 12 – Bài 15',
        questionTagIds: ['VL11-C2-INT', 'VL11-C2-STAND'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL11_N5',
        order: 5,
        title: 'Định luật Coulomb & điện trường',
        chapter: 'Chương 3',
        lessonRange: 'Bài 16 – Bài 19',
        questionTagIds: ['VL11-C3-COULOMB', 'VL11-C3-EFIELD'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL11_N6',
        order: 6,
        title: 'Điện thế, tụ điện & mạch điện một chiều',
        chapter: 'Chương 3 – 4',
        lessonRange: 'Bài 20 – Bài 25',
        questionTagIds: ['VL11-C3-CAP', 'VL11-C4-DC'],
        unlockThresholdPct: 70,
      },
    ],
  },
  VL12_2026_2027: {
    trackId: 'VL12_2026_2027',
    grade: '12',
    academicYear: '2026-2027',
    title: 'Lộ trình năng lực Vật lí 12 (Từ trường · Chương 3 HK2)',
    diagnosticExamId: 'DIAG_VL12_2026_2027',
    diagnosticDurationMinutes: 25,
    expectedNodeOrder: 3,
    unlockThresholdPct: 70,
    isPublished: true,
    nodes: [
      {
        nodeId: 'VL12_C3_B14',
        order: 1,
        title: 'Từ trường & đường sức từ',
        chapter: 'Chương 3',
        lessonRange: 'Bài 14',
        pageRange: '4 – 16',
        questionTagIds: ['B14-TN-001', 'B14-TN-020', 'B14-DS-001'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL12_C3_B15',
        order: 2,
        title: 'Lực từ & cân dòng điện',
        chapter: 'Chương 3',
        lessonRange: 'Bài 15',
        pageRange: '17 – 72',
        questionTagIds: ['B15-TN-014', 'B15-DS-009', 'B15-TLN-001'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL12_C3_B16',
        order: 3,
        title: 'Từ thông & cảm ứng điện từ',
        chapter: 'Chương 3',
        lessonRange: 'Bài 16',
        pageRange: '73 – 108',
        questionTagIds: ['B16-TN-003', 'B16-DS-001', 'B16-TLN-004'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL12_C3_B17',
        order: 4,
        title: 'Máy phát điện xoay chiều',
        chapter: 'Chương 3',
        lessonRange: 'Bài 17',
        pageRange: '109 – 138',
        questionTagIds: ['B17-TN-003', 'B17-DS-004', 'B17-TLN-001'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL12_C3_B18',
        order: 5,
        title: 'Ứng dụng hiện tượng cảm ứng điện từ',
        chapter: 'Chương 3',
        lessonRange: 'Bài 18',
        pageRange: '139 – 141',
        questionTagIds: ['B18-TN-001', 'B18-DS-001'],
        unlockThresholdPct: 70,
      },
      {
        nodeId: 'VL12_C3_B19',
        order: 6,
        title: 'Điện từ trường & sóng điện từ',
        chapter: 'Chương 3',
        lessonRange: 'Bài 19',
        pageRange: '142 – 145',
        questionTagIds: ['B19-TN-004', 'B19-DS-001'],
        unlockThresholdPct: 70,
      },
    ],
  },
};

export const DIAGNOSTIC_QUESTIONS_BY_TRACK: Record<GradeTrackId, DiagnosticQuestionItem[]> = {
  VL10_2026_2027: [
    {
      id: 'D10-N1-TN1',
      nodeId: 'VL10_N1',
      type: 'TN',
      prompt: 'Đơn vị chuẩn (SI) của đại lượng vận tốc và gia tốc lần lượt là:',
      options: ['A. km/h và m/s²', 'B. m/s và m/s²', 'C. m/s và cm/s²', 'D. cm/s và m/s'],
      answerKey: 'B',
      explain: 'Trong hệ SI, chiều dài đo bằng m, thời gian bằng s nên v đo bằng m/s và a đo bằng m/s².',
      points: 1,
    },
    {
      id: 'D10-N1-TLN1',
      nodeId: 'VL10_N1',
      type: 'TLN',
      prompt: 'Đổi tốc độ 72 km/h sang đơn vị m/s (chỉ nhập số):',
      answerKey: '20',
      tolerance: 0.01,
      explain: '72 / 3,6 = 20 m/s.',
      points: 1,
    },
    {
      id: 'D10-N2-DS1',
      nodeId: 'VL10_N2',
      type: 'DS',
      prompt: 'Một học sinh đi từ nhà đến trường cách 1,2 km rồi quay về đúng vị trí xuất phát trong 20 phút:',
      subQuestions: [
        { label: 'a', statement: 'Quãng đường đi được là 2,4 km.' },
        { label: 'b', statement: 'Độ dịch chuyển tổng cộng bằng 0.' },
        { label: 'c', statement: 'Tốc độ trung bình bằng 0.' },
        { label: 'd', statement: 'Vận tốc trung bình bằng 0.' },
      ],
      answerKey: 'a:Đ|b:Đ|c:S|d:Đ',
      explain: 'Quãng đường là 2,4 km > 0 nên tốc độ trung bình > 0; còn độ dịch chuyển bằng 0 nên vận tốc trung bình bằng 0.',
      points: 2,
    },
    {
      id: 'D10-N3-TLN1',
      nodeId: 'VL10_N3',
      type: 'TLN',
      prompt: 'Một xe khởi hành từ nghỉ với gia tốc không đổi 2 m/s². Sau 5 s, vận tốc của xe bằng bao nhiêu m/s?',
      answerKey: '10',
      tolerance: 0.01,
      explain: 'v = v₀ + a·t = 0 + 2·5 = 10 m/s.',
      points: 1,
    },
    {
      id: 'D10-N4-TN1',
      nodeId: 'VL10_N4',
      type: 'TN',
      prompt: 'Theo định luật II Newton, gia tốc của vật có độ lớn:',
      options: [
        'A. Tỉ lệ thuận với hợp lực và khối lượng vật.',
        'B. Tỉ lệ thuận với hợp lực và tỉ lệ nghịch với khối lượng vật.',
        'C. Tỉ lệ nghịch với hợp lực và khối lượng vật.',
        'D. Không phụ thuộc vào khối lượng vật.',
      ],
      answerKey: 'B',
      explain: 'Định luật II Newton: a = F/m.',
      points: 1,
    },
    {
      id: 'D10-N5-DS1',
      nodeId: 'VL10_N5',
      type: 'DS',
      prompt: 'Xét điều kiện cân bằng và moment lực của một thanh cứng có trục quay cố định:',
      subQuestions: [
        { label: 'a', statement: 'Moment lực M = F·d với d là cánh tay đòn.' },
        { label: 'b', statement: 'Đơn vị SI của moment lực là N·m.' },
        { label: 'c', statement: 'Lực có giá đi qua trục quay luôn gây quay mạnh nhất.' },
        { label: 'd', statement: 'Thanh cân bằng khi tổng moment làm quay cùng chiều bằng ngược chiều.' },
      ],
      answerKey: 'a:Đ|b:Đ|c:S|d:Đ',
      explain: 'Lực có giá đi qua trục quay thì d = 0 nên M = 0, không làm vật quay.',
      points: 2,
    },
    {
      id: 'D10-N6-TN1',
      nodeId: 'VL10_N6',
      type: 'TN',
      prompt: 'Khi một lực 10 N kéo vật dịch chuyển 4 m cùng hướng lực, công do lực thực hiện là:',
      options: ['A. 2,5 J', 'B. 14 J', 'C. 40 J', 'D. 400 J'],
      answerKey: 'C',
      explain: 'A = F·s·cos0° = 10·4 = 40 J.',
      points: 1,
    },
  ],
  VL11_2026_2027: [
    {
      id: 'D11-N1-TN1',
      nodeId: 'VL11_N1',
      type: 'TN',
      prompt: 'Trong dao động điều hòa x = A·cos(ωt + φ), gia tốc biến đổi như thế nào so với li độ?',
      options: ['A. Cùng pha', 'B. Ngược pha', 'C. Sớm pha π/2', 'D. Trễ pha π/2'],
      answerKey: 'B',
      explain: 'Ta có a = -ω²·x nên gia tốc luôn ngược pha với li độ.',
      points: 1,
    },
    {
      id: 'D11-N2-TLN1',
      nodeId: 'VL11_N2',
      type: 'TLN',
      prompt: 'Một con lắc lò xo có k = 100 N/m dao động điều hòa với biên độ A = 0,1 m. Cơ năng dao động bằng bao nhiêu J?',
      answerKey: '0.5',
      tolerance: 0.01,
      explain: 'W = ½·k·A² = 0,5·100·0,01 = 0,5 J.',
      points: 1,
    },
    {
      id: 'D11-N3-DS1',
      nodeId: 'VL11_N3',
      type: 'DS',
      prompt: 'Về sóng cơ truyền trong một môi trường đồng tính với chu kì T và tốc độ v:',
      subQuestions: [
        { label: 'a', statement: 'Bước sóng λ = v·T = v/f.' },
        { label: 'b', statement: 'Sóng ngang có phương dao động vuông góc với phương truyền sóng.' },
        { label: 'c', statement: 'Sóng cơ truyền được trong chân không.' },
        { label: 'd', statement: 'Tần số sóng không đổi khi truyền qua hai môi trường khác nhau.' },
      ],
      answerKey: 'a:Đ|b:Đ|c:S|d:Đ',
      explain: 'Sóng cơ cần môi trường vật chất đàn hồi, không truyền được trong chân không.',
      points: 2,
    },
    {
      id: 'D11-N4-TN1',
      nodeId: 'VL11_N4',
      type: 'TN',
      prompt: 'Trên một sợi dây hai đầu cố định đang có sóng dừng ổn định, chiều dài dây L thỏa mãn:',
      options: ['A. L = k·λ', 'B. L = k·λ/2', 'C. L = (2k+1)·λ/4', 'D. L = (k+0,5)·λ'],
      answerKey: 'B',
      explain: 'Hai đầu là nút nên L bằng số nguyên lần nửa bước sóng: L = k·λ/2.',
      points: 1,
    },
    {
      id: 'D11-N5-TLN1',
      nodeId: 'VL11_N5',
      type: 'TLN',
      prompt: 'Đặt điện tích thử q = 2 μC tại điểm có cường độ điện trường E = 5000 V/m. Độ lớn lực điện tác dụng lên q bằng bao nhiêu mN?',
      answerKey: '10',
      tolerance: 0.1,
      explain: 'F = |q|·E = 2·10⁻⁶ · 5000 = 0,01 N = 10 mN.',
      points: 1,
    },
    {
      id: 'D11-N6-DS1',
      nodeId: 'VL11_N6',
      type: 'DS',
      prompt: 'Xét tụ điện có điện dung C mắc vào hiệu điện thế không đổi U:',
      subQuestions: [
        { label: 'a', statement: 'Điện tích trên tụ là Q = C·U.' },
        { label: 'b', statement: 'Đơn vị SI của điện dung là Fara (F).' },
        { label: 'c', statement: 'Tụ điện cho dòng điện không đổi chạy qua liên tục.' },
        { label: 'd', statement: 'Năng lượng điện trường tích trữ là W = ½·C·U².' },
      ],
      answerKey: 'a:Đ|b:Đ|c:S|d:Đ',
      explain: 'Tụ điện cách điện một chiều nên không cho dòng điện không đổi chạy qua.',
      points: 2,
    },
  ],
  VL12_2026_2027: [
    {
      id: 'D12-B14-TN1',
      nodeId: 'VL12_C3_B14',
      type: 'TN',
      prompt: 'Ở bên ngoài một thanh nam châm thẳng, đường sức từ có chiều:',
      options: [
        'A. Đi ra ở cực Nam (S), đi vào ở cực Bắc (N).',
        'B. Đi ra ở cực Bắc (N), đi vào ở cực Nam (S).',
        'C. Song song với nhau từ Bắc sang Nam và không khép kín.',
        'D. Vuông góc với trục thanh nam châm ở mọi điểm.',
      ],
      answerKey: 'B',
      explain: 'Quy ước đường sức từ bên ngoài nam châm đi ra từ cực Bắc (N) và đi vào cực Nam (S).',
      points: 1,
    },
    {
      id: 'D12-B14-DS1',
      nodeId: 'VL12_C3_B14',
      type: 'DS',
      prompt: 'Xét các tính chất cơ bản của từ trường:',
      subQuestions: [
        { label: 'a', statement: 'Xung quanh dòng điện không đổi tồn tại từ trường.' },
        { label: 'b', statement: 'Hai cực cùng tên của nam châm đẩy nhau.' },
        { label: 'c', statement: 'Mọi đường sức từ đều là đường cong hở.' },
        { label: 'd', statement: 'Cảm ứng từ đặc trưng cho từ trường về phương diện tác dụng lực.' },
      ],
      answerKey: 'a:Đ|b:Đ|c:S|d:Đ',
      explain: 'Đường sức từ luôn là các đường cong khép kín (hoặc vô hạn ở hai đầu).',
      points: 2,
    },
    {
      id: 'D12-B15-TN1',
      nodeId: 'VL12_C3_B15',
      type: 'TN',
      prompt: 'Đoạn dây dẫn dài ℓ mang dòng điện I đặt vuông góc với từ trường đều B chịu lực từ cực đại bằng:',
      options: ['A. F = B·I/ℓ', 'B. F = B·I·ℓ', 'C. F = 0', 'D. F = B·ℓ/I'],
      answerKey: 'B',
      explain: 'F = B·I·ℓ·sinα; khi α = 90° thì sin90° = 1 nên Fmax = B·I·ℓ.',
      points: 1,
    },
    {
      id: 'D12-B15-TLN1',
      nodeId: 'VL12_C3_B15',
      type: 'TLN',
      prompt: 'Đoạn dây dài 0,5 m mang dòng điện 4 A đặt vuông góc với từ trường đều B = 0,2 T. Tính độ lớn lực từ tác dụng lên dây (đơn vị N):',
      answerKey: '0.4',
      tolerance: 0.01,
      explain: 'F = B·I·ℓ = 0,2 · 4 · 0,5 = 0,4 N.',
      points: 1,
    },
    {
      id: 'D12-B16-DS1',
      nodeId: 'VL12_C3_B16',
      type: 'DS',
      prompt: 'Xét từ thông Φ = N·B·S·cosα qua một khung dây kín gồm N vòng:',
      subQuestions: [
        { label: 'a', statement: 'Đơn vị SI của từ thông là Vêbe (Wb).' },
        { label: 'b', statement: 'Từ thông bằng 0 khi mặt phẳng khung song song với đường sức từ.' },
        { label: 'c', statement: 'Suất điện động cảm ứng xuất hiện ngay cả khi từ thông không đổi.' },
        { label: 'd', statement: 'Theo định luật Faraday, |ec| = N·|ΔΦ/Δt|.' },
      ],
      answerKey: 'a:Đ|b:Đ|c:S|d:Đ',
      explain: 'Dòng điện/suất điện động cảm ứng chỉ xuất hiện khi có sự biến thiên từ thông qua mạch kín.',
      points: 2,
    },
    {
      id: 'D12-B16-TLN1',
      nodeId: 'VL12_C3_B16',
      type: 'TLN',
      prompt: 'Từ thông qua một vòng dây giảm đều từ 0,8 Wb về 0,2 Wb trong 0,3 s. Độ lớn suất điện động cảm ứng bằng bao nhiêu V?',
      answerKey: '2',
      tolerance: 0.01,
      explain: '|ec| = |ΔΦ/Δt| = |0,2 - 0,8| / 0,3 = 2 V.',
      points: 1,
    },
    {
      id: 'D12-B17-TN1',
      nodeId: 'VL12_C3_B17',
      type: 'TN',
      prompt: 'Mạng điện dân dụng 1 pha ở Việt Nam có điện áp hiệu dụng U và tần số f là:',
      options: ['A. 220 V – 50 Hz', 'B. 220√2 V – 50 Hz', 'C. 110 V – 60 Hz', 'D. 220 V – 100 Hz'],
      answerKey: 'A',
      explain: 'Điện áp hiệu dụng chuẩn ở Việt Nam là 220 V và tần số 50 Hz.',
      points: 1,
    },
    {
      id: 'D12-B17-TLN1',
      nodeId: 'VL12_C3_B17',
      type: 'TLN',
      prompt: 'Cường độ dòng điện xoay chiều có biểu thức i = 4√2·cos(100πt) (A). Giá trị hiệu dụng I bằng bao nhiêu A?',
      answerKey: '4',
      tolerance: 0.01,
      explain: 'I = I₀ / √2 = (4√2)/√2 = 4 A.',
      points: 1,
    },
    {
      id: 'D12-B18-TN1',
      nodeId: 'VL12_C3_B18',
      type: 'TN',
      prompt: 'Nguyên nhân trực tiếp làm nóng đáy nồi kim loại khi đặt trên bếp từ là:',
      options: [
        'A. Mặt bếp tỏa nhiệt truyền trực tiếp lên nồi.',
        'B. Tác dụng nhiệt của dòng điện xoáy (Foucault) sinh ra trong đáy nồi.',
        'C. Bức xạ ánh sáng từ cuộn dây dưới mặt kính.',
        'D. Dòng điện xoay chiều từ ổ cắm chạy trực tiếp qua đáy nồi.',
      ],
      answerKey: 'B',
      explain: 'Từ trường biến thiên tạo dòng điện xoáy (Foucault) ngay trong đáy nồi nhiễm từ, tỏa nhiệt Joule.',
      points: 1,
    },
    {
      id: 'D12-B19-DS1',
      nodeId: 'VL12_C3_B19',
      type: 'DS',
      prompt: 'Về đặc điểm của sóng điện từ lan truyền trong chân không:',
      subQuestions: [
        { label: 'a', statement: 'Sóng điện từ là sóng ngang.' },
        { label: 'b', statement: 'Vectơ E và vectơ B vuông góc nhau và vuông góc phương truyền sóng.' },
        { label: 'c', statement: 'Tại mỗi điểm, E và B luôn dao động ngược pha nhau.' },
        { label: 'd', statement: 'Tốc độ truyền trong chân không là c ≈ 3·10⁸ m/s.' },
      ],
      answerKey: 'a:Đ|b:Đ|c:S|d:Đ',
      explain: 'Tại mỗi điểm trong không gian, điện trường E và từ trường B luôn dao động cùng pha nhau.',
      points: 2,
    },
  ],
};

/**
 * Short checkpoint / mini-check / remediation variant items keyed by nodeId.
 * Used when a student clears remediationQueue items, passes a node checkpoint
 * (mode = 'assessment'), or confirms a provisional node via mini-check.
 */
export const NODE_PRACTICE_VARIANTS_BY_ID: Record<string, DiagnosticQuestionItem[]> = {
  VL10_N1: [
    {
      id: 'VAR-VL10-N1-1',
      nodeId: 'VL10_N1',
      type: 'TLN',
      prompt: 'Đổi tốc độ 36 km/h sang đơn vị m/s (chỉ nhập số):',
      answerKey: '10',
      tolerance: 0.01,
      explain: '36 / 3,6 = 10 m/s.',
      points: 1,
    },
    {
      id: 'VAR-VL10-N1-2',
      nodeId: 'VL10_N1',
      type: 'TN',
      prompt: 'Kí hiệu nào dưới đây là đơn vị SI của khối lượng?',
      options: ['A. g', 'B. mg', 'C. kg', 'D. tấn'],
      answerKey: 'C',
      explain: 'Đơn vị cơ bản của khối lượng trong hệ SI là kilôgam (kg).',
      points: 1,
    },
  ],
  VL10_N2: [
    {
      id: 'VAR-VL10-N2-1',
      nodeId: 'VL10_N2',
      type: 'TLN',
      prompt: 'Người đi thẳng 80 m về phía Đông rồi đi ngược lại 30 m về phía Tây. Độ lớn độ dịch chuyển là bao nhiêu m?',
      answerKey: '50',
      tolerance: 0.1,
      explain: 'd = 80 - 30 = 50 m.',
      points: 1,
    },
  ],
  VL10_N3: [
    {
      id: 'VAR-VL10-N3-1',
      nodeId: 'VL10_N3',
      type: 'TLN',
      prompt: 'Vật rơi tự do từ nghỉ với g = 10 m/s². Sau 3 s tốc độ vật đạt bao nhiêu m/s?',
      answerKey: '30',
      tolerance: 0.1,
      explain: 'v = g·t = 10·3 = 30 m/s.',
      points: 1,
    },
  ],
  VL10_N4: [
    {
      id: 'VAR-VL10-N4-1',
      nodeId: 'VL10_N4',
      type: 'TLN',
      prompt: 'Hợp lực 12 N tác dụng lên vật 4 kg gây gia tốc bao nhiêu m/s²?',
      answerKey: '3',
      tolerance: 0.01,
      explain: 'a = F/m = 12/4 = 3 m/s².',
      points: 1,
    },
  ],
  VL10_N5: [
    {
      id: 'VAR-VL10-N5-1',
      nodeId: 'VL10_N5',
      type: 'TLN',
      prompt: 'Lực 20 N có cánh tay đòn 0,5 m tạo ra moment lực bao nhiêu N·m?',
      answerKey: '10',
      tolerance: 0.01,
      explain: 'M = F·d = 20·0,5 = 10 N·m.',
      points: 1,
    },
  ],
  VL10_N6: [
    {
      id: 'VAR-VL10-N6-1',
      nodeId: 'VL10_N6',
      type: 'TLN',
      prompt: 'Vật 2 kg chuyển động với tốc độ 4 m/s có động năng bao nhiêu J?',
      answerKey: '16',
      tolerance: 0.1,
      explain: 'Wđ = ½·m·v² = 0,5·2·16 = 16 J.',
      points: 1,
    },
  ],
  VL11_N1: [
    {
      id: 'VAR-VL11-N1-1',
      nodeId: 'VL11_N1',
      type: 'TLN',
      prompt: 'Dao động có tần số góc ω = 10π rad/s thì tần số f bằng bao nhiêu Hz?',
      answerKey: '5',
      tolerance: 0.01,
      explain: 'f = ω/(2π) = 10π/(2π) = 5 Hz.',
      points: 1,
    },
  ],
  VL11_N2: [
    {
      id: 'VAR-VL11-N2-1',
      nodeId: 'VL11_N2',
      type: 'TN',
      prompt: 'Trong dao động điều hòa không ma sát, đại lượng nào được bảo toàn?',
      options: ['A. Động năng', 'B. Thế năng', 'C. Cơ năng', 'D. Gia tốc'],
      answerKey: 'C',
      explain: 'Động năng và thế năng chuyển hóa qua lại nhưng cơ năng luôn không đổi.',
      points: 1,
    },
  ],
  VL11_N3: [
    {
      id: 'VAR-VL11-N3-1',
      nodeId: 'VL11_N3',
      type: 'TLN',
      prompt: 'Sóng có tốc độ 340 m/s và tần số 170 Hz thì bước sóng bằng bao nhiêu m?',
      answerKey: '2',
      tolerance: 0.01,
      explain: 'λ = v/f = 340/170 = 2 m.',
      points: 1,
    },
  ],
  VL11_N4: [
    {
      id: 'VAR-VL11-N4-1',
      nodeId: 'VL11_N4',
      type: 'TN',
      prompt: 'Khoảng cách giữa hai nút sóng liên tiếp trên dây có sóng dừng là:',
      options: ['A. λ/4', 'B. λ/2', 'C. λ', 'D. 2λ'],
      answerKey: 'B',
      explain: 'Hai nút liên tiếp cách nhau đúng nửa bước sóng λ/2.',
      points: 1,
    },
  ],
  VL11_N5: [
    {
      id: 'VAR-VL11-N5-1',
      nodeId: 'VL11_N5',
      type: 'TN',
      prompt: 'Đơn vị SI của cường độ điện trường E là:',
      options: ['A. C', 'B. V/m', 'C. J', 'D. Ω'],
      answerKey: 'B',
      explain: 'Cường độ điện trường có đơn vị V/m (hoặc N/C).',
      points: 1,
    },
  ],
  VL11_N6: [
    {
      id: 'VAR-VL11-N6-1',
      nodeId: 'VL11_N6',
      type: 'TLN',
      prompt: 'Tụ điện C = 4 μF mắc vào hiệu điện thế U = 10 V thì điện tích trên tụ bằng bao nhiêu μC?',
      answerKey: '40',
      tolerance: 0.1,
      explain: 'Q = C·U = 4·10 = 40 μC.',
      points: 1,
    },
  ],
  VL12_C3_B14: [
    {
      id: 'VAR-B14-1',
      nodeId: 'VL12_C3_B14',
      type: 'TN',
      prompt: 'Tại một điểm trong từ trường, vectơ cảm ứng từ B có phương:',
      options: [
        'A. Vuông góc với tiếp tuyến đường sức từ.',
        'B. Trùng với tiếp tuyến đường sức từ tại điểm đó.',
        'C. Luôn hướng thẳng đứng từ trên xuống.',
        'D. Song song với trục nam châm trong mọi trường hợp.',
      ],
      answerKey: 'B',
      explain: 'Vectơ cảm ứng từ B tiếp tuyến với đường sức từ tại điểm đang xét.',
      points: 1,
    },
    {
      id: 'VAR-B14-2',
      nodeId: 'VL12_C3_B14',
      type: 'TN',
      prompt: 'Vật nào dưới đây không có từ trường xung quanh?',
      options: [
        'A. Dòng điện không đổi',
        'B. Hạt mang điện đứng yên',
        'C. Nam châm vĩnh cửu',
        'D. Hạt mang điện đang chuyển động',
      ],
      answerKey: 'B',
      explain: 'Điện tích đứng yên chỉ tạo điện trường tĩnh, không tạo từ trường.',
      points: 1,
    },
  ],
  VL12_C3_B15: [
    {
      id: 'VAR-B15-1',
      nodeId: 'VL12_C3_B15',
      type: 'TLN',
      prompt: 'Đoạn dây dẫn dài 0,4 m mang dòng điện 5 A đặt vuông góc với từ trường B = 0,25 T. Lực từ tác dụng lên dây bằng bao nhiêu N?',
      answerKey: '0.5',
      tolerance: 0.01,
      explain: 'F = B·I·ℓ = 0,25 · 5 · 0,4 = 0,5 N.',
      points: 1,
    },
    {
      id: 'VAR-B15-2',
      nodeId: 'VL12_C3_B15',
      type: 'TN',
      prompt: 'Trong thí nghiệm cân dòng điện, để số chỉ của cân thay đổi khi bật dòng điện thì dây dẫn phải đặt:',
      options: [
        'A. Song song với đường sức từ.',
        'B. Cắt ngang đường sức từ (tốt nhất là vuông góc).',
        'C. Bên ngoài vùng từ trường của nam châm.',
        'D. Ngắt kết nối khỏi nguồn điện.',
      ],
      answerKey: 'B',
      explain: 'Khi sinα ≠ 0 mới có lực từ tác dụng lên dây và phản lực lên nam châm trên cân.',
      points: 1,
    },
  ],
  VL12_C3_B16: [
    {
      id: 'VAR-B16-1',
      nodeId: 'VL12_C3_B16',
      type: 'TLN',
      prompt: 'Cuộn dây 100 vòng có từ thông qua mỗi vòng giảm từ 0,05 Wb về 0,01 Wb trong 0,2 s. Độ lớn suất điện động cảm ứng bằng bao nhiêu V?',
      answerKey: '20',
      tolerance: 0.1,
      explain: '|ec| = N·|ΔΦ/Δt| = 100 · (0,04 / 0,2) = 20 V.',
      points: 1,
    },
    {
      id: 'VAR-B16-2',
      nodeId: 'VL12_C3_B16',
      type: 'TN',
      prompt: 'Đơn vị nào sau đây dùng để đo từ thông Φ?',
      options: ['A. Tesla (T)', 'B. Vêbe (Wb)', 'C. Vôn (V)', 'D. Ampe (A)'],
      answerKey: 'B',
      explain: 'Từ thông Φ có đơn vị SI là Vêbe (Wb = T·m²).',
      points: 1,
    },
  ],
  VL12_C3_B17: [
    {
      id: 'VAR-B17-1',
      nodeId: 'VL12_C3_B17',
      type: 'TLN',
      prompt: 'Điện áp xoay chiều có giá trị cực đại U₀ = 220√2 V. Giá trị hiệu dụng U bằng bao nhiêu V?',
      answerKey: '220',
      tolerance: 0.5,
      explain: 'U = U₀/√2 = 220 V.',
      points: 1,
    },
    {
      id: 'VAR-B17-2',
      nodeId: 'VL12_C3_B17',
      type: 'TN',
      prompt: 'Máy phát điện xoay chiều hoạt động dựa trên nguyên lí nào?',
      options: [
        'A. Hiện tượng cộng hưởng cơ',
        'B. Hiện tượng cảm ứng điện từ',
        'C. Định luật bảo toàn động lượng',
        'D. Hiện tượng quang điện',
      ],
      answerKey: 'B',
      explain: 'Roto quay làm biến thiên từ thông qua cuộn dây stato sinh ra suất điện động xoay chiều.',
      points: 1,
    },
  ],
  VL12_C3_B18: [
    {
      id: 'VAR-B18-1',
      nodeId: 'VL12_C3_B18',
      type: 'TN',
      prompt: 'Dòng điện xoáy (dòng Foucault) được ứng dụng có ích trong thiết bị nào?',
      options: [
        'A. Bếp từ đun nấu',
        'B. Pin điện hóa',
        'C. Ắc quy chì',
        'D. Quả cân tiêu chuẩn',
      ],
      answerKey: 'A',
      explain: 'Bếp từ tận dụng tác dụng nhiệt của dòng điện Foucault trong đáy nồi kim loại.',
      points: 1,
    },
  ],
  VL12_C3_B19: [
    {
      id: 'VAR-B19-1',
      nodeId: 'VL12_C3_B19',
      type: 'TLN',
      prompt: 'Sóng điện từ có bước sóng λ = 6 m truyền trong chân không (c = 3·10⁸ m/s). Tần số sóng bằng bao nhiêu MHz?',
      answerKey: '50',
      tolerance: 0.1,
      explain: 'f = c/λ = 3·10⁸ / 6 = 5·10⁷ Hz = 50 MHz.',
      points: 1,
    },
  ],
};

export function getDiagnosticQuestionsForTrack(trackId: GradeTrackId): DiagnosticQuestionItem[] {
  return DIAGNOSTIC_QUESTIONS_BY_TRACK[trackId] || DIAGNOSTIC_QUESTIONS_BY_TRACK.VL12_2026_2027;
}

export function getNodeAssessmentQuestions(nodeId: string): DiagnosticQuestionItem[] {
  return NODE_PRACTICE_VARIANTS_BY_ID[nodeId] || [];
}

export function findDiagnosticQuestionById(
  trackId: GradeTrackId,
  questionId: string
): DiagnosticQuestionItem | null {
  const list = getDiagnosticQuestionsForTrack(trackId);
  const direct = list.find((q) => q.id === questionId);
  if (direct) return direct;
  for (const variants of Object.values(NODE_PRACTICE_VARIANTS_BY_ID)) {
    const found = variants.find((v) => v.id === questionId);
    if (found) return found;
  }
  return null;
}

export function getRemediationQuestionForWrongId(
  trackId: GradeTrackId,
  wrongQuestionId: string
): DiagnosticQuestionItem | null {
  const orig = findDiagnosticQuestionById(trackId, wrongQuestionId);
  if (!orig) return null;
  const variants = NODE_PRACTICE_VARIANTS_BY_ID[orig.nodeId] || [];
  if (variants.length > 0) {
    return {
      ...variants[0],
      id: `${variants[0].id}__rem_${wrongQuestionId}`,
      isVariantFor: wrongQuestionId,
    };
  }
  return orig;
}
