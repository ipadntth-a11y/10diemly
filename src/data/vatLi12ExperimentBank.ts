import type { ReferenceQuestionItem } from '../types';

export type ExperimentCategoryId =
  | 'specific_heat'
  | 'latent_fusion'
  | 'latent_vapor'
  | 'internal_energy'
  | 'all';

export interface ExperimentQuestionItem extends ReferenceQuestionItem {
  category: Exclude<ExperimentCategoryId, 'all'>;
  sourceOrder: string;
  tableData?: {
    headers: string[];
    rows: string[][];
  };
  chartHint?: {
    title: string;
    xLabel: string;
    yLabel: string;
    points: Array<{ x: number; y: number; label?: string }>;
  };
}

export const EXPERIMENT_CATEGORY_LABELS: Record<ExperimentCategoryId, string> = {
  all: 'Tất cả thí nghiệm (31 câu)',
  specific_heat: 'Đo nhiệt dung riêng',
  latent_fusion: 'Đo nhiệt nóng chảy riêng',
  latent_vapor: 'Đo nhiệt hóa hơi riêng',
  internal_energy: 'Truyền nhiệt & Nội năng',
};

export const VAT_LI_12_EXPERIMENT_QUESTIONS: ExperimentQuestionItem[] = [
  // ==================== PHẦN I: TRẮC NGHIỆM (14 CÂU) ====================
  {
    id: 'exp_mcq_1',
    sourceOrder: 'Phần I · Câu 1',
    category: 'latent_vapor',
    type: 'mcq',
    topicTag: 'Dụng cụ đo nhiệt hóa hơi riêng',
    difficulty: 'nhan_biet',
    prompt: 'Thiết bị nào sau đây **không** dùng để xác định nhiệt hoá hơi riêng của nước?',
    options: ['Oát kế.', 'Cân điện tử.', 'Nhiệt lượng kế.', 'Nhiệt kế.'],
    correctOption: 3,
    explanation:
      'Trong thí nghiệm đo nhiệt hóa hơi riêng của nước, nước được đun sôi ở nhiệt độ không đổi ($100^\\circ\\text{C}$). Ta chỉ cần đo công suất $P$ (oát kế), thời gian $t$ (đồng hồ tích hợp trên oát kế) và độ giảm khối lượng $\\Delta m$ (cân điện tử) để tính $L = \\frac{P\\Delta t}{\\Delta m}$, nên **không** cần dùng nhiệt kế. Chọn D.',
  },
  {
    id: 'exp_mcq_2',
    sourceOrder: 'Phần I · Câu 2',
    category: 'latent_vapor',
    type: 'mcq',
    topicTag: 'Dụng cụ đo nhiệt hóa hơi riêng',
    difficulty: 'nhan_biet',
    prompt: 'Thiết bị nào sau đây **không** dùng để xác định nhiệt hoá hơi riêng của nước?',
    options: ['Nhiệt lượng kế.', 'Cân điện tử.', 'Nhiệt kế.', 'Oát kế.'],
    correctOption: 2,
    explanation:
      'Khi nước đang sôi thì nhiệt độ không thay đổi, phép tính $L = \\frac{P\\Delta t}{\\Delta m}$ không cần đo $\\Delta T$. Do đó **Nhiệt kế** không dùng để xác định nhiệt hóa hơi riêng của nước. Chọn C.',
  },
  {
    id: 'exp_mcq_3',
    sourceOrder: 'Phần I · Câu 3',
    category: 'latent_vapor',
    type: 'mcq',
    topicTag: 'Phân tích sai số thí nghiệm',
    difficulty: 'thong_hieu',
    prompt:
      'Trong thí nghiệm đo nhiệt hoá hơi riêng của nước như sách giáo khoa, việc sử dụng công thức $L_{\\text{H}_2\\text{O}} = \\frac{P(\\tau_Q - \\tau_P)}{m_P - m_Q}$ làm cho giá trị của nhiệt hoá hơi riêng tính được sẽ',
    options: [
      'Nhỏ hơn thực tế vì mở nắp bình làm mất nhiệt lượng trong bình.',
      'Lớn hơn thực tế vì chưa tính đến hao phí năng lượng.',
      'Nhỏ hơn thực tế vì chưa tính đến hao phí năng lượng.',
      'Lớn hơn thực tế vì khối lượng nước bị giảm trong quá trình hoá hơi.',
    ],
    correctOption: 1,
    explanation:
      'Thực tế, tổng điện năng cung cấp $P(\\tau_Q - \\tau_P) = L_{\\text{thực}}(m_P - m_Q) + Q_{\\text{hao phí}}$. Khi dùng công thức $L_{\\text{đo}} = \\frac{P(\\tau_Q - \\tau_P)}{m_P - m_Q} = L_{\\text{thực}} + \\frac{Q_{\\text{hao phí}}}{m_P - m_Q}$ nên kết quả tính được **lớn hơn thực tế** vì chưa trừ hao phí năng lượng tỏa ra môi trường. Chọn B.',
  },
  {
    id: 'exp_mcq_4',
    sourceOrder: 'Phần I · Câu 4',
    category: 'specific_heat',
    type: 'mcq',
    topicTag: 'Nhận diện dụng cụ bộ thí nghiệm nhiệt',
    difficulty: 'nhan_biet',
    prompt:
      'Trong bộ thí nghiệm đo nhiệt dung riêng của nước gồm: (1) Bộ cấp nguồn AC-DC có núm chỉnh điện áp, (2) Oát kế điện tử, (3) Đầu đo cắm vào bình, (4) Bình nhựa có vỏ xốp chứa dây điện trở, (5) Cân điện tử. Dụng cụ số (1) là',
    options: [
      'Biến áp nguồn.',
      'Nhiệt kế điện tử.',
      'Nhiệt lượng kế.',
      'Cân điện tử.',
    ],
    correctOption: 0,
    explanation:
      'Theo bộ thí nghiệm Vật lí 12 chuẩn: (1) là **Biến áp nguồn** (AC-DC Power Supply), (2) là oát kế, (3) là nhiệt kế điện tử, (4) là bình nhiệt lượng kế, (5) là cân điện tử. Chọn A.',
  },
  {
    id: 'exp_mcq_5',
    sourceOrder: 'Phần I · Câu 5',
    category: 'specific_heat',
    type: 'mcq',
    topicTag: 'Quy trình đo nhiệt dung riêng',
    difficulty: 'thong_hieu',
    prompt:
      'Sắp xếp các nội dung sau theo trình tự các bước tiến hành thí nghiệm đo nhiệt dung riêng của nước theo công thức $c_n = \\frac{UIt}{m_n(T - T_0)}$:\n(1) Dùng cân đo khối lượng của nhiệt lượng kế.\n(2) Đổ nước vào nhiệt lượng kế.\n(3) Cân khối lượng của nhiệt lượng kế và nước.\n(4) Mắc nhiệt lượng kế vào nguồn điện, bật công tắc để cho dòng điện chạy vào nhiệt lượng kế, dùng que khuấy khuấy nhẹ nhàng, liên tục để nước nóng đều.\n(5) Đo nhiệt độ ban đầu $T_0$ của nhiệt lượng kế và nước.',
    options: [
      '$(1) \\to (2) \\to (3) \\to (4) \\to (5)$.',
      '$(1) \\to (2) \\to (3) \\to (5) \\to (4)$.',
      '$(2) \\to (3) \\to (1) \\to (4) \\to (5)$.',
      '$(5) \\to (2) \\to (3) \\to (1) \\to (4)$.',
    ],
    correctOption: 1,
    explanation:
      'Trình tự hợp lí: Cân nhiệt lượng kế (1) $\\to$ Đổ nước vào (2) $\\to$ Cân tổng khối lượng để suy ra $m_n$ (3) $\\to$ Đo nhiệt độ ban đầu $T_0$ trước khi đun (5) $\\to$ Mắc nguồn, bật điện và khuấy đều (4). Chọn B.',
  },
  {
    id: 'exp_mcq_6',
    sourceOrder: 'Phần I · Câu 6',
    category: 'latent_fusion',
    type: 'mcq',
    topicTag: 'Dụng cụ đo nhiệt nóng chảy riêng',
    difficulty: 'nhan_biet',
    prompt:
      'Trong thí nghiệm xác định nhiệt nóng chảy riêng của nước đá **không** cần thiết phải có dụng cụ nào sau đây?',
    options: ['Oát kế.', 'Nhiệt lượng kế.', 'Đồng hồ bấm giây.', 'Thước mét.'],
    correctOption: 3,
    explanation:
      'Để đo $\\lambda = \\frac{P \\cdot t}{m}$ cần oát kế (đo $P$), nhiệt lượng kế (chứa nước đá & dây nung), đồng hồ bấm giây (đo $t$) và cân điện tử (đo $m$). Không cần dùng **thước mét**. Chọn D.',
  },
  {
    id: 'exp_mcq_7',
    sourceOrder: 'Phần I · Câu 7',
    category: 'latent_fusion',
    type: 'mcq',
    topicTag: 'Tính nhiệt lượng cung cấp',
    difficulty: 'thong_hieu',
    prompt:
      'Cho bảng kết quả thí nghiệm xác định nhiệt nóng chảy riêng của nước đá. Dựa vào bảng số liệu, hãy cho biết nhiệt lượng đã cung cấp cho nước đá là bao nhiêu?',
    tableData: {
      headers: ['Đại lượng', 'Kết quả đo'],
      rows: [
        ['Khối lượng $m\\text{ (kg)}$ của nước trong cốc (chưa bật biến áp nguồn)', '$2{,}0\\cdot 10^{-3}$'],
        ['Khối lượng $M\\text{ (kg)}$ của nước trong cốc (đã bật biến áp nguồn)', '$17{,}5\\cdot 10^{-3}$'],
        ['Thời gian đun $t\\text{ (s)}$', '$180$'],
        ['Công suất $P\\text{ (W)}$', '$24$'],
      ],
    },
    options: ['$4320\\text{ J}$.', '$3{,}15\\text{ J}$.', '$5{,}51\\text{ J}$.', '$72\\text{ J}$.'],
    correctOption: 0,
    explanation:
      'Nhiệt lượng dây nung đã cung cấp trong thời gian đun $t = 180\\text{ s}$ với công suất $P = 24\\text{ W}$ là:\n$$Q = P \\cdot t = 24 \\times 180 = 4320\\text{ J}.$$ Chọn A.',
  },
  {
    id: 'exp_mcq_8',
    sourceOrder: 'Phần I · Câu 8',
    category: 'specific_heat',
    type: 'mcq',
    topicTag: 'Trình tự thí nghiệm đo nhiệt dung riêng',
    difficulty: 'thong_hieu',
    prompt:
      'Hãy sắp xếp các bước sau theo đúng thứ tự tiến hành thí nghiệm đo nhiệt dung riêng của nước:\n1. Tắt nguồn điện.\n2. Khuấy liên tục để nước nóng đều. Cứ sau mỗi khoảng thời gian 1 phút đọc công suất từ oát kế, nhiệt độ từ nhiệt kế rồi điền kết quả vào vở.\n3. Nối oát kế với nhiệt lượng kế và nguồn điện.\n4. Cắm đầu đo của nhiệt kế vào nhiệt lượng kế.\n5. Bật nguồn điện.\n6. Đổ một lượng nước vào bình nhiệt lượng kế, sao cho toàn bộ điện trở nhiệt chìm trong nước, xác định khối lượng nước này.',
    options: ['1-2-4-5-6-3.', '2-3-4-5-6-1.', '6-4-3-5-2-1.', '6-5-4-3-2-1.'],
    correctOption: 2,
    explanation:
      'Thứ tự chuẩn xác: (6) Đổ nước và xác định khối lượng $m$ $\\to$ (4) Cắm đầu đo nhiệt kế $\\to$ (3) Nối oát kế với nhiệt lượng kế và nguồn $\\to$ (5) Bật nguồn điện $\\to$ (2) Khuấy đều và đọc số liệu sau mỗi 1 phút $\\to$ (1) Tắt nguồn điện. Chọn C.',
  },
  {
    id: 'exp_mcq_9',
    sourceOrder: 'Phần I · Câu 9',
    category: 'latent_vapor',
    type: 'mcq',
    topicTag: 'Đọc đồ thị m(t) đo nhiệt hóa hơi riêng',
    difficulty: 'van_dung',
    prompt:
      'Một học sinh làm thí nghiệm đo nhiệt hoá hơi riêng của nước. Ấm đun nước học sinh sử dụng có công suất $10\\text{ W}$. Từ kết quả thí nghiệm, học sinh vẽ được đồ thị quan hệ giữa khối lượng nước trong ấm và thời gian của quá trình hoá hơi như đồ thị bên dưới (đường thẳng đi qua $(0\\text{ s}; 0{,}120\\text{ kg})$, $(300\\text{ s}; 0{,}118\\text{ kg})$, $(600\\text{ s}; 0{,}116\\text{ kg})$, $(900\\text{ s}; 0{,}114\\text{ kg})$). Nhiệt hoá hơi riêng của nước mà học sinh này đo được gần đúng bằng',
    chartHint: {
      title: 'Đồ thị khối lượng nước m (kg) theo thời gian τ (s)',
      xLabel: 'τ (s)',
      yLabel: 'm (kg)',
      points: [
        { x: 0, y: 0.12 },
        { x: 200, y: 0.1187, label: 'P' },
        { x: 300, y: 0.118 },
        { x: 600, y: 0.116 },
        { x: 700, y: 0.1153, label: 'Q' },
        { x: 900, y: 0.114 },
      ],
    },
    options: [
      '$3\\cdot 10^5\\text{ J/kg}$.',
      '$3\\cdot 10^6\\text{ J/kg}$.',
      '$1{,}5\\cdot 10^6\\text{ J/kg}$.',
      '$2\\cdot 10^6\\text{ J/kg}$.',
    ],
    correctOption: 2,
    explanation:
      'Từ đồ thị, trong khoảng thời gian $\\Delta \\tau = 900\\text{ s}$ (từ $0$ đến $900\\text{ s}$), khối lượng nước giảm đều từ $0{,}120\\text{ kg}$ xuống $0{,}114\\text{ kg}$, tức $\\Delta m = 0{,}006\\text{ kg}$.\n$$L = \\frac{P \\cdot \\Delta \\tau}{\\Delta m} = \\frac{10 \\times 900}{0{,}006} = 1{,}5\\cdot 10^6\\text{ J/kg}.$$ Chọn C.',
  },
  {
    id: 'exp_mcq_10',
    sourceOrder: 'Phần I · Câu 10',
    category: 'latent_vapor',
    type: 'mcq',
    topicTag: 'Tính nhiệt hóa hơi riêng từ độ giảm khối lượng',
    difficulty: 'thong_hieu',
    prompt:
      'Một học sinh dùng dây đun có công suất $75\\text{ W}$ để thực hiện thí nghiệm đo nhiệt hoá hơi riêng của nước. Khi nước sôi, số chỉ khối lượng trên cân giảm dần từ $150\\text{ g}$ về $137\\text{ g}$ trong thời gian $400\\text{ s}$. Qua thí nghiệm, học sinh này xác định được nhiệt hoá hơi riêng của nước là $a\\cdot 10^6\\text{ J/kg}$. Giá trị của $a$ xấp xỉ là',
    options: ['$2{,}1$.', '$2{,}2$.', '$2{,}4$.', '$2{,}3$.'],
    correctOption: 3,
    explanation:
      'Khối lượng nước đã hóa hơi: $\\Delta m = 150 - 137 = 13\\text{ g} = 0{,}013\\text{ kg}$.\n$$L = \\frac{P \\cdot t}{\\Delta m} = \\frac{75 \\times 400}{0{,}013} = \\frac{30000}{0{,}013} \\approx 2{,}31\\cdot 10^6\\text{ J/kg} \\Rightarrow a \\approx 2{,}3.$$ Chọn D.',
  },
  {
    id: 'exp_mcq_11',
    sourceOrder: 'Phần I · Câu 11',
    category: 'latent_fusion',
    type: 'mcq',
    topicTag: 'Thí nghiệm hai phễu bù trừ nhiệt môi trường',
    difficulty: 'van_dung',
    prompt:
      'Để xác định nhiệt nóng chảy riêng của nước đá, một học sinh bố trí 2 bộ thí nghiệm song song:\n- Các cốc A và B được đặt lên cân điện tử tương ứng. Ban đầu các phễu lọc chưa đặt lên cốc.\n- Bật máy đun nhúng ($P = 48\\text{ W}$) trong bộ (1). Khi nước nhỏ giọt đều đặn, đặt phễu lên cốc A (có máy đun) và cốc B (không bật máy đun) và bấm giờ.\n- Sau $10\\text{ phút}$, khối lượng nước thu được trong cốc A là $m_1 = 97{,}0\\text{ g}$ và cốc B là $m_2 = 12{,}0\\text{ g}$. Nhiệt nóng chảy riêng của nước đá xác định được bằng',
    options: [
      '$3{,}4\\cdot 10^5\\text{ J/kg}$.',
      '$3{,}1\\cdot 10^5\\text{ J/kg}$.',
      '$3{,}6\\cdot 10^5\\text{ J/kg}$.',
      '$3{,}8\\cdot 10^5\\text{ J/kg}$.',
    ],
    correctOption: 0,
    explanation:
      'Cốc B hứng lượng nước đá tan chỉ do nhận nhiệt từ môi trường: $m_2 = 12{,}0\\text{ g}$. Do đó khối lượng nước đá tan riêng do máy đun nhúng trong $t = 600\\text{ s}$ là:\n$$\\Delta m = m_1 - m_2 = 97{,}0 - 12{,}0 = 85{,}0\\text{ g} = 0{,}085\\text{ kg}.$$\nNhiệt nóng chảy riêng:\n$$\\lambda = \\frac{P\\cdot t}{\\Delta m} = \\frac{48 \\times 600}{0{,}085} \\approx 3{,}39\\cdot 10^5 \\approx 3{,}4\\cdot 10^5\\text{ J/kg}.$$ Chọn A.',
  },
  {
    id: 'exp_mcq_12',
    sourceOrder: 'Phần I · Câu 12',
    category: 'specific_heat',
    type: 'mcq',
    topicTag: 'Tính nhiệt dung riêng dùng vôn kế - ampe kế',
    difficulty: 'thong_hieu',
    prompt:
      'Một học sinh thực hiện thí nghiệm đo nhiệt dung riêng của nước. Bình nhiệt lượng kế chứa $150\\text{ g}$ nước có nhiệt độ ban đầu $62^\\circ\\text{C}$. Số chỉ vôn kế và ampe kế lần lượt là $1{,}6\\text{ V}$ và $2{,}5\\text{ A}$. Sau khoảng thời gian $8\\text{ phút } 50\\text{ giây}$ thì nhiệt độ nước tăng lên $65{,}5^\\circ\\text{C}$. Bỏ qua nhiệt lượng nhiệt lượng kế và đũa khuấy thu vào. Nhiệt dung riêng của nước xấp xỉ bằng',
    options: [
      '$4032\\text{ J/kg.K}$.',
      '$4083\\text{ J/kg.K}$.',
      '$4038\\text{ J/kg.K}$.',
      '$4023\\text{ J/kg.K}$.',
    ],
    correctOption: 2,
    explanation:
      'Đổi đơn vị: $m = 0{,}15\\text{ kg}$, $t = 8\\times 60 + 50 = 530\\text{ s}$, $\\Delta T = 65{,}5 - 62 = 3{,}5\\text{ K}$.\n$$c = \\frac{UIt}{m\\Delta T} = \\frac{1{,}6 \\times 2{,}5 \\times 530}{0{,}15 \\times 3{,}5} = \\frac{2120}{0{,}525} \\approx 4038{,}1\\text{ J/kg.K}.$$ Chọn C.',
  },
  {
    id: 'exp_mcq_13',
    sourceOrder: 'Phần I · Câu 13',
    category: 'latent_fusion',
    type: 'mcq',
    topicTag: 'Tính khối lượng đá tan do dây nung (bù trừ 2 giai đoạn)',
    difficulty: 'van_dung',
    prompt:
      'Một nhóm học sinh xác định nhiệt nóng chảy riêng của nước đá theo 2 bước:\n- Bước 1: Cho nước đá vào nhiệt lượng kế hứng nước chảy ra. Sau khi chảy ổn định, cho nước chảy vào cốc trên cân trong thời gian $t\\text{ (phút)}$ xác định được khối lượng $m_1 = 5\\cdot 10^{-3}\\text{ kg}$.\n- Bước 2: Bật biến áp nguồn (công suất $24\\text{ W}$), cho nước chảy **thêm** vào cốc đó trong cùng thời gian $t$ ($130\\text{ s}$), xác định được tổng khối lượng nước trong cốc lúc này là $m_2 = 19{,}6\\cdot 10^{-3}\\text{ kg}$.\nKhối lượng nước đá tan **do nhận nhiệt lượng từ dây nung** là',
    options: [
      '$24{,}6\\cdot 10^{-3}\\text{ kg}$.',
      '$19{,}6\\cdot 10^{-3}\\text{ kg}$.',
      '$14{,}6\\cdot 10^{-3}\\text{ kg}$.',
      '$9{,}6\\cdot 10^{-3}\\text{ kg}$.',
    ],
    correctOption: 3,
    explanation:
      'Trong bước 2 (cũng kéo dài thời gian $t$), cốc đã có sẵn $m_1$, nên lượng nước chảy **thêm** vào cốc trong bước 2 là $m_{\\text{thêm}} = m_2 - m_1 = 14{,}6\\cdot 10^{-3}\\text{ kg}$. Trong $m_{\\text{thêm}}$ có cả lượng đá tan do môi trường ($m_1 = 5\\cdot 10^{-3}\\text{ kg}$). Do đó lượng đá tan chỉ do dây nung là:\n$$\\Delta m = (m_2 - m_1) - m_1 = m_2 - 2m_1 = 19{,}6\\cdot 10^{-3} - 2\\times 5\\cdot 10^{-3} = 9{,}6\\cdot 10^{-3}\\text{ kg}.$$ Chọn D.',
  },
  {
    id: 'exp_mcq_14',
    sourceOrder: 'Phần I · Câu 14',
    category: 'latent_fusion',
    type: 'mcq',
    topicTag: 'Tính nhiệt nóng chảy riêng có trừ nhiệt môi trường',
    difficulty: 'van_dung',
    prompt:
      'Trong giờ thực hành đo nhiệt nóng chảy riêng của nước đá (cùng quy trình 2 bước: Bước 1 chưa bật nguồn trong thời gian $t$ thu được $m_1 = 10\\text{ g}$; Bước 2 bật nguồn công suất $P = 24\\text{ W}$ cho chảy thêm vào cốc trong thời gian $t = 163\\text{ s}$, tổng khối lượng trong cốc lúc này là $m_2 = 32\\text{ g}$). Nhiệt nóng chảy riêng của nước đá thu được là',
    options: [
      '$320000\\text{ J/kg}$.',
      '$177818\\text{ J/kg}$.',
      '$230000\\text{ J/kg}$.',
      '$326000\\text{ J/kg}$.',
    ],
    correctOption: 3,
    explanation:
      'Khối lượng nước chảy thêm trong Bước 2: $m_2 - m_1 = 32 - 10 = 22\\text{ g}$.\nTrừ tiếp lượng tan do môi trường trong thời gian $t$ ($m_1 = 10\\text{ g}$), ta có khối lượng tan do dây nung:\n$$\\Delta m_{\\text{điện}} = m_2 - 2m_1 = 32 - 2\\times 10 = 12\\text{ g} = 0{,}012\\text{ kg}.$$\n$$\\lambda = \\frac{P\\cdot t}{\\Delta m_{\\text{điện}}} = \\frac{24 \\times 163}{0{,}012} = 326000\\text{ J/kg}.$$ Chọn D.',
  },

  // ==================== PHẦN II: ĐÚNG / SAI (12 CÂU) ====================
  {
    id: 'exp_tf_1',
    sourceOrder: 'Phần II · Câu 1',
    category: 'internal_energy',
    type: 'true_false',
    topicTag: 'Thí nghiệm truyền nhiệt & cân bằng nhiệt',
    difficulty: 'thong_hieu',
    prompt:
      'Thực hiện thí nghiệm: đặt cốc nhôm (1) đựng khoảng $200\\text{ ml}$ nước ở $30^\\circ\\text{C}$ vào trong lòng bình cách nhiệt (2) đựng khoảng $500\\text{ ml}$ nước ở $60^\\circ\\text{C}$ sao cho nước trong bình ngập hoàn toàn cốc nhôm, dùng hai nhiệt kế (3) theo dõi nhiệt độ ở hai vị trí.',
    statements: [
      {
        text: 'Nước ở cốc nhôm (1) lạnh dần, nước ở bình (2) nóng dần lên, sau đó nhiệt độ nước ở hai cốc cân bằng nhau.',
        isTrue: false,
      },
      {
        text: 'Nước ở cốc nhôm (1) ấm dần, nước ở bình (2) nguội dần lên, sau đó nhiệt độ nước ở hai cốc cân bằng nhau.',
        isTrue: true,
      },
      {
        text: 'Nhiệt từ nước trong bình (2) truyền sang nước trong cốc nhôm (1), sau đó nước ở cả hai vị trí có cùng nhiệt độ.',
        isTrue: true,
      },
      {
        text: 'Quá trình truyền nhiệt năng giữa nước trong bình và nước trong cốc kết thúc khi thấy hai nhiệt kế có cùng số đo.',
        isTrue: true,
      },
    ],
    explanation:
      'Nhiệt tự truyền từ vật có nhiệt độ cao hơn (bình cách nhiệt $60^\\circ\\text{C}$) sang vật có nhiệt độ thấp hơn (cốc nhôm $30^\\circ\\text{C}$) cho đến khi cân bằng nhiệt (hai nhiệt kế chỉ cùng nhiệt độ). Do đó a) Sai; b, c, d) Đúng.',
  },
  {
    id: 'exp_tf_2',
    sourceOrder: 'Phần II · Câu 2',
    category: 'internal_energy',
    type: 'true_false',
    topicTag: 'Thí nghiệm ống nghiệm - nút bấc - đèn cồn',
    difficulty: 'thong_hieu',
    prompt:
      'Một nhóm học sinh chuẩn bị ống nghiệm (1), nút bấc vừa khít miệng ống nghiệm (2), đèn cồn (3) và giá đỡ (4) để tìm hiểu mối liên hệ giữa nội năng của khối khí với động năng phân tử khí. Nhóm dùng đèn cồn hơ nóng ống nghiệm cho đến khi nút bấc bật ra ngoài.',
    statements: [
      {
        text: 'Khi nút bấc chưa bật ra, nội năng của không khí trong ống nghiệm tăng.',
        isTrue: true,
      },
      {
        text: 'Nhiệt lượng không khí trong ống nghiệm nhận được từ ngọn lửa đèn cồn chuyển hoàn toàn thành công mà khí thực hiện để làm nút bấc bật ra ngoài.',
        isTrue: false,
      },
      {
        text: 'Khi nút bấc chưa bật ra, nhiệt độ không khí trong bình không thay đổi.',
        isTrue: false,
      },
      {
        text: 'Nút bấc bật ra chứng tỏ động năng của các phân tử không khí trong ống nghiệm tăng lên khi được hơ nóng.',
        isTrue: true,
      },
    ],
    explanation:
      'Khi hơ nóng trước lúc nút bật, khí nhận nhiệt nên nhiệt độ và nội năng tăng (a Đúng, c Sai). Theo Định luật I NĐLH $\\Delta U = Q + A$, nhiệt lượng truyền vào làm tăng nội năng chứ không chuyển hóa $100\\%$ thành công (b Sai). Áp suất tăng làm nút bấc bật chứng tỏ động năng trung bình của phân tử khí tăng (d Đúng).',
  },
  {
    id: 'exp_tf_3',
    sourceOrder: 'Phần II · Câu 3',
    category: 'specific_heat',
    type: 'true_false',
    topicTag: 'Nguyên lí thí nghiệm đo nhiệt dung riêng',
    difficulty: 'nhan_biet',
    prompt:
      'Để xác định nhiệt dung riêng của nước, có thể tiến hành thí nghiệm theo sơ đồ nguyên lí gồm: biến áp nguồn, oát kế, nhiệt lượng kế chứa nước và dây điện trở.',
    statements: [
      { text: 'Oát kế dùng để đo thời gian nước sôi.', isTrue: false },
      {
        text: 'Nhiệt lượng kế ngăn cản sự truyền nhiệt của các chất đặt trong bình với môi trường bên ngoài.',
        isTrue: true,
      },
      {
        text: 'Biến áp nguồn có nhiệm vụ cung cấp cho mạch một hiệu điện thế.',
        isTrue: true,
      },
      {
        text: 'Nhiệt lượng tỏa ra trên dây điện trở lớn hơn nhiệt lượng mà nước thu vào.',
        isTrue: true,
      },
    ],
    explanation:
      'Oát kế dùng để đo công suất tiêu thụ của dây điện trở (a Sai). Thực tế luôn có hao phí nhiệt ra bình, que khuấy và môi trường nên $Q_{\\text{tỏa}} > Q_{\\text{nước thu}}$ (b, c, d Đúng).',
  },
  {
    id: 'exp_tf_4',
    sourceOrder: 'Phần II · Câu 4',
    category: 'latent_vapor',
    type: 'true_false',
    topicTag: 'Bộ thí nghiệm đo nhiệt hóa hơi riêng SGK KNTT',
    difficulty: 'thong_hieu',
    prompt:
      'Xét bộ thí nghiệm đo nhiệt hoá hơi riêng của nước (SGK Vật lí 12 KNTT trang 28) gồm biến thế nguồn (1), oát kế có chức năng đo thời gian (2), nhiệt kế điện tử (3), bình nhiệt lượng kế bằng nhựa có vỏ xốp kèm dây điện trở (4), cân điện tử (5).',
    statements: [
      {
        text: 'Mục đích là xác định nhiệt hoá hơi riêng của nước ở $90^\\circ\\text{C}$.',
        isTrue: false,
      },
      {
        text: 'Sử dụng dụng cụ gồm: biến thế nguồn, oát kế tích hợp đo thời gian, nhiệt kế điện tử, nhiệt lượng kế có vỏ xốp, dây điện trở, cân điện tử, các dây nối, nước đá.',
        isTrue: false,
      },
      {
        text: 'Tiến hành đo công suất của nguồn điện, đo thời gian, khối lượng của nước sau mỗi khoảng thời gian $2\\text{ phút}$.',
        isTrue: true,
      },
      {
        text: 'Tính công suất trung bình của nguồn điện, xác định $2$ thời điểm và khối lượng tương ứng với $2$ thời điểm đó.',
        isTrue: true,
      },
    ],
    explanation:
      'Thí nghiệm xác định nhiệt hóa hơi riêng của nước đang **sôi ở $100^\\circ\\text{C}$** (a Sai) và dùng **nước sạch**, không dùng nước đá (b Sai). Quy trình ghi số liệu sau mỗi 2 phút và lấy 2 mốc thời điểm tính $L = \\frac{\\overline{P}(\\tau_2 - \\tau_1)}{m_1 - m_2}$ là chính xác (c, d Đúng).',
  },
  {
    id: 'exp_tf_5',
    sourceOrder: 'Phần II · Câu 5',
    category: 'latent_fusion',
    type: 'true_false',
    topicTag: 'Bảng số liệu đo nhiệt nóng chảy riêng nước đá',
    difficulty: 'van_dung',
    prompt:
      'Để xác định nhiệt nóng chảy riêng của nước đá, nhóm học sinh cho viên nước đá ở $0^\\circ\\text{C}$ ($m = 25\\text{ g}$) và một ít nước lạnh ở $0^\\circ\\text{C}$ vào bình nhiệt lượng kế rồi đo nhiệt độ và công suất theo thời gian như bảng dưới đây:',
    tableData: {
      headers: ['Thời gian $t\\text{ (s)}$', '0', '120', '240', '360', '480', '600', '720', '840', '960'],
      rows: [
        ['Nhiệt độ ($^\\circ\\text{C}$)', '0', '0', '0', '0', '0', '0', '0,3', '0,8', '1,5'],
        ['Công suất (W)', '14,25', '14,23', '14,19', '14,25', '14,23', '14,24', '14,22', '14,32', '14,26'],
      ],
    },
    statements: [
      {
        text: 'Trong khoảng thời gian từ $t = 0$ đến $t = 600\\text{ s}$ nhiệt độ của nước không tăng do nhiệt lượng điện trở tỏa ra đều tỏa hết ra môi trường.',
        isTrue: false,
      },
      {
        text: 'Để đo công suất tỏa nhiệt của điện trở nhóm học sinh dùng cân điện tử (5).',
        isTrue: false,
      },
      {
        text: 'Công suất trung bình của dòng điện qua điện trở trong nhiệt lượng kế $\\overline{P} = 14{,}24\\text{ W}$.',
        isTrue: true,
      },
      {
        text: 'Nhiệt nóng chảy riêng của nước đá trong thí nghiệm này là $3{,}3\\cdot 10^5\\text{ J/kg}$.',
        isTrue: true,
      },
    ],
    explanation:
      'a) Sai vì nhiệt lượng truyền vào dùng để làm **nóng chảy nước đá** ở $0^\\circ\\text{C}$. b) Sai vì đo công suất phải dùng **oát kế**. c) Đúng: $\\overline{P} = \\frac{14{,}25+14{,}23+14{,}19+14{,}25+14{,}23+14{,}24+14{,}22+14{,}32+14{,}26}{9} \\approx 14{,}24\\text{ W}$. d) Đúng theo xử lí số liệu chuẩn SGK KNTT (thời điểm nóng chảy hết $\\tau_M \\approx 580\\text{ s} \\Rightarrow \\lambda = \\frac{14{,}24 \\times 580}{0{,}025} \\approx 3{,}3\\cdot 10^5\\text{ J/kg}$).',
  },
  {
    id: 'exp_tf_6',
    sourceOrder: 'Phần II · Câu 6',
    category: 'specific_heat',
    type: 'true_false',
    topicTag: 'Thực hành đo nhiệt dung riêng của nước',
    difficulty: 'thong_hieu',
    prompt:
      'Một nhóm học sinh thực hành đo nhiệt dung riêng của nước với các bước: a) Cắm đầu đo nhiệt kế; b) Bật nguồn điện; c) Đổ nước vào bình sao cho dây điện trở chìm, xác định khối lượng $m = 0{,}136\\text{ kg}$; d) Nối oát kế với nhiệt lượng kế và nguồn điện; e) Khuấy liên tục và đọc kết quả sau mỗi 3 phút; g) Tắt nguồn điện. Lần đo 1: $T_0 = 27^\\circ\\text{C}$, $\\Delta t = 180\\text{ s}$, $T_{\\text{sau}} = 33^\\circ\\text{C}$, $P = 18{,}2\\text{ W}$.',
    statements: [
      { text: 'Thứ tự đúng các bước tiến hành thí nghiệm là: d, a, c, b, e, g.', isTrue: false },
      {
        text: 'Nhiệt lượng mà nước thu vào bằng điện năng đã cung cấp cho dây điện trở trong nhiệt lượng kế.',
        isTrue: false,
      },
      {
        text: 'Với kết quả thí nghiệm đo trong lần 1, nhóm học sinh xác định được nhiệt dung riêng của nước là $4014{,}71\\text{ J/kg.K}$.',
        isTrue: true,
      },
      {
        text: 'Để có kết quả gần giá trị thực tế hơn thì nhóm học sinh cần lặp lại thí nghiệm nhiều lần rồi lấy giá trị trung bình.',
        isTrue: true,
      },
    ],
    explanation:
      'a) Sai vì cần đổ nước và cân khối lượng nước (c) trước khi cắm nhiệt kế và nối mạch (c, a, d, b, e, g). b) Sai vì có hao phí nhiệt ra vỏ bình và môi trường. c) Đúng: $c = \\frac{18{,}2 \\times 180}{0{,}136 \\times (33 - 27)} = \\frac{3276}{0{,}816} \\approx 4014{,}71\\text{ J/kg.K}$. d) Đúng.',
  },
  {
    id: 'exp_tf_7',
    sourceOrder: 'Phần II · Câu 7',
    category: 'latent_vapor',
    type: 'true_false',
    topicTag: 'Thí nghiệm ấm siêu tốc trên cân điện tử',
    difficulty: 'thong_hieu',
    prompt:
      'Một nhóm học sinh nối oát kế với ấm siêu tốc chứa nước đặt lên cân điện tử. Khi nước đã sôi, nhóm mở nắp ấm để hơi nước thoát ra và ghi lại số chỉ oát kế, cân điện tử theo thời gian như bảng:',
    tableData: {
      headers: ['Thời gian (phút)', '0', '1', '2', '3'],
      rows: [
        ['Số chỉ oát kế (W)', '1003', '997', '1001', '999'],
        ['Số chỉ cân (g)', '2500', '2318', '2138', '1960'],
      ],
    },
    statements: [
      {
        text: 'Coi rằng mất mát nhiệt ra môi trường không đáng kể, từ bảng số liệu trên nhóm học sinh tính toán được nhiệt hóa hơi riêng của nước trong thí nghiệm bằng $3{,}3\\cdot 10^5\\text{ J/kg}$ (làm tròn đến hàng phần mười).',
        isTrue: true,
      },
      { text: 'Công suất trung bình của ấm điện bằng $1000\\text{ W}$.', isTrue: true },
      { text: 'Trong khoảng thời gian nước sôi, nhiệt độ của nước liên tục tăng.', isTrue: false },
      { text: 'Lượng nước bị bay hơi trong 3 phút khảo sát bằng $540\\text{ g}$.', isTrue: true },
    ],
    explanation:
      'b) Đúng: $\\overline{P} = \\frac{1003+997+1001+999}{4} = 1000\\text{ W}$. c) Sai vì khi nước đang sôi nhiệt độ không đổi ($100^\\circ\\text{C}$). d) Đúng: $\\Delta m = 2500 - 1960 = 540\\text{ g} = 0{,}54\\text{ kg}$. a) Đúng theo số liệu bảng: $L = \\frac{1000 \\times 180}{0{,}54} \\approx 3{,}3\\cdot 10^5\\text{ J/kg}$.',
  },
  {
    id: 'exp_tf_8',
    sourceOrder: 'Phần II · Câu 8',
    category: 'latent_vapor',
    type: 'true_false',
    topicTag: 'Đo nhiệt hóa hơi riêng & tính nhiệt lượng',
    difficulty: 'thong_hieu',
    prompt:
      'Tiến hành đo nhiệt hoá hơi riêng của nước với các dụng cụ: Biến thế nguồn (1), bộ đo công suất nguồn nhiệt (2), nhiệt kế điện tử (3), nhiệt lượng kế (4), cân điện tử (5).',
    statements: [
      {
        text: 'Độ lớn của nhiệt lượng cần cung cấp cho nước hoá hơi phụ thuộc vào khối lượng và nhiệt hoá hơi riêng của nước.',
        isTrue: true,
      },
      {
        text: 'Để xác định nhiệt hoá hơi riêng của nước cần đo đại lượng nhiệt lượng cần truyền cho nước, khối lượng nước và nhiệt độ ban đầu của nước.',
        isTrue: false,
      },
      {
        text: 'Nhiệt lượng nước để hoá hơi trong bình nhiệt lượng kế có thể được xác định bằng cách đo sự thay đổi nhiệt độ của nước và sử dụng công thức $Q = m c \\Delta T$.',
        isTrue: false,
      },
      {
        text: 'Nhiệt lượng cần thiết để làm cho $5\\text{ kg}$ nước ở $15^\\circ\\text{C}$ chuyển hoá thành hơi nước ở $100^\\circ\\text{C}$ là $14326000\\text{ J}$ (biết $c = 4200\\text{ J/kg.K}$, $L = 2{,}3\\cdot 10^6\\text{ J/kg}$).',
        isTrue: false,
      },
    ],
    explanation:
      'a) Đúng ($Q = Lm$). b, c) Sai vì khi sôi hóa hơi nhiệt độ không đổi nên dùng $Q = P\\cdot t$, không dùng $mc\\Delta T$ và không cần nhiệt độ ban đầu. d) Sai: $Q = 5\\cdot 4200\\cdot(100 - 15) + 5\\cdot 2{,}3\\cdot 10^6 = 1785000 + 11500000 = 13285000\\text{ J} \\neq 14326000\\text{ J}$.',
  },
  {
    id: 'exp_tf_9',
    sourceOrder: 'Phần II · Câu 9',
    category: 'latent_vapor',
    type: 'true_false',
    topicTag: 'Máy đun nhúng đo nhiệt hóa hơi riêng',
    difficulty: 'thong_hieu',
    prompt:
      'Để xác định nhiệt hoá hơi riêng của nước, một bạn học sinh bố trí thí nghiệm gồm cốc nước đặt trên cân điện tử và máy đun nhúng đặt ngập trong cốc.',
    statements: [
      {
        text: 'Trình tự thí nghiệm: Bật máy đun nhúng để đun sôi nước; Khi nước sôi đều, khởi động đồng hồ bấm giờ đồng thời đọc giá trị $m_1$ trên cân; Sau khoảng thời gian $t$, đọc giá trị $m_2$; Lặp lại các thao tác.',
        isTrue: true,
      },
      {
        text: 'Máy đun nhúng toả nhiệt lượng còn nước thu nhiệt lượng.',
        isTrue: true,
      },
      {
        text: 'Biết máy đun có công suất $P = 500\\text{ W}$. Nếu $m_1 = 600\\text{ g}$; $m_2 = 475\\text{ g}$ và $t = 10\\text{ phút}$ thì nhiệt hoá hơi riêng của nước đo được là $L = 2{,}30\\cdot 10^6\\text{ J/kg}$.',
        isTrue: false,
      },
      {
        text: 'Ở câu c) nếu có $90\\%$ lượng nhiệt tỏa ra của máy đun nhúng dùng để hóa hơi nước thì nhiệt hoá hơi riêng đo được bằng $L = 2{,}16\\cdot 10^6\\text{ J/kg}$.',
        isTrue: true,
      },
    ],
    explanation:
      'a, b) Đúng. c) Sai: $\\Delta m = 0{,}600 - 0{,}475 = 0{,}125\\text{ kg}$, $t = 600\\text{ s} \\Rightarrow L = \\frac{500\\times 600}{0{,}125} = 2{,}40\\cdot 10^6\\text{ J/kg}$. d) Đúng: với hiệu suất $90\\%$, $L = 0{,}9 \\times 2{,}40\\cdot 10^6 = 2{,}16\\cdot 10^6\\text{ J/kg}$.',
  },
  {
    id: 'exp_tf_10',
    sourceOrder: 'Phần II · Câu 10',
    category: 'specific_heat',
    type: 'true_false',
    topicTag: 'Kiểm tra bảng số liệu nhiệt dung riêng',
    difficulty: 'thong_hieu',
    prompt:
      'Một nhóm học sinh thực hành đo nhiệt dung riêng của nước với các bước: I. Cắm đầu đo nhiệt kế vào nhiệt lượng kế; II. Bật nguồn điện; III. Nối oát kế với nhiệt lượng kế và nguồn điện; IV. Đổ lượng nước ngập điện trở, xác định khối lượng nước; V. Khuấy liên tục, cứ mỗi 3 phút đọc oát kế và nhiệt kế; VI. Tắt nguồn điện. Ở lần đo 1: $\\Delta t = 180\\text{ s}$, $T_{\\text{đầu}} = 33^\\circ\\text{C}$, $T_{\\text{sau}} = 35^\\circ\\text{C}$, $m = 400\\text{ g}$, $P = 18{,}2\\text{ W}$.',
    statements: [
      { text: 'Thứ tự đúng các bước thí nghiệm là: IV, I, III, II, V, VI.', isTrue: true },
      {
        text: 'Nhiệt lượng mà nước thu vào bằng điện năng đã cung cấp cho dây điện trở trong nhiệt lượng kế.',
        isTrue: false,
      },
      {
        text: 'Với kết quả thí nghiệm trong lần đo 1, nhóm học sinh xác định được nhiệt dung riêng của nước là $4014{,}7\\text{ J/kg.K}$.',
        isTrue: false,
      },
      {
        text: 'Để có kết quả gần giá trị thực tế hơn thì nhóm học sinh cần lặp lại thí nghiệm nhiều lần rồi lấy giá trị trung bình.',
        isTrue: true,
      },
    ],
    explanation:
      'a) Đúng (IV $\\to$ I $\\to$ III $\\to$ II $\\to$ V $\\to$ VI). b) Sai do có hao phí nhiệt ra vỏ bình và môi trường. c) Sai: $c = \\frac{18{,}2\\times 180}{0{,}4 \\times (35 - 33)} = 4095\\text{ J/kg.K} \\neq 4014{,}7\\text{ J/kg.K}$. d) Đúng.',
  },
  {
    id: 'exp_tf_11',
    sourceOrder: 'Phần II · Câu 11',
    category: 'latent_vapor',
    type: 'true_false',
    topicTag: 'Đo nhiệt hóa hơi riêng với dây 25 W',
    difficulty: 'thong_hieu',
    prompt:
      'Dây điện trở có công suất $25\\text{ W}$ làm nóng nước trong một nhiệt lượng kế mở nắp đặt trên đĩa cân. Khi nước sôi, số chỉ khối lượng trên cân ở $t = 0\\text{ s}$ là $131{,}36\\text{ g}$, ở $t = 500\\text{ s}$ là $126{,}05\\text{ g}$.',
    statements: [
      { text: 'Trong quá trình nước trong nhiệt lượng kế sôi thì nhiệt độ của nước tăng dần.', isTrue: false },
      {
        text: 'Năng lượng điện mà dây điện trở tiêu thụ trong thời gian $500\\text{ s}$ là $12500\\text{ J}$.',
        isTrue: true,
      },
      { text: 'Số chỉ trên cân giảm vì nước trong nhiệt lượng kế hóa hơi.', isTrue: true },
      {
        text: 'Xem toàn bộ năng lượng dây điện trở cung cấp đều để làm bay hơi nước. Giá trị nhiệt hóa hơi riêng $L$ đo được là $2{,}40\\cdot 10^5\\text{ J/kg}$.',
        isTrue: false,
      },
    ],
    explanation:
      'a) Sai vì nước đang sôi có nhiệt độ không đổi. b) Đúng ($A = 25\\times 500 = 12500\\text{ J}$). c) Đúng. d) Sai: $\\Delta m = 131{,}36 - 126{,}05 = 5{,}31\\text{ g} = 5{,}31\\cdot 10^{-3}\\text{ kg} \\Rightarrow L = \\frac{12500}{5{,}31\\cdot 10^{-3}} \\approx 2{,}35\\cdot 10^6\\text{ J/kg} \\neq 2{,}40\\cdot 10^5$.',
  },
  {
    id: 'exp_tf_12',
    sourceOrder: 'Phần II · Câu 12',
    category: 'specific_heat',
    type: 'true_false',
    topicTag: 'Thí nghiệm nhiệt dung riêng 225 g nước',
    difficulty: 'thong_hieu',
    prompt:
      'Để xác định nhiệt dung riêng của nước, một nhóm học sinh cân $0{,}225\\text{ kg}$ nước cho vào nhiệt lượng kế, đo $T_0 = 25{,}5^\\circ\\text{C}$, bật biến áp nguồn đọc $P = 4{,}25\\text{ W}$, đun trong $t = 180\\text{ s}$ thấy nhiệt độ sau là $26{,}3^\\circ\\text{C}$.',
    statements: [
      {
        text: 'Sau khi bật biến áp nguồn, dây điện trở đã chuyển hóa năng lượng điện thành năng lượng nhiệt cung cấp cho nước.',
        isTrue: true,
      },
      { text: 'Nhiệt lượng nước thu vào bằng nhiệt lượng từ dây điện trở tỏa ra.', isTrue: false },
      {
        text: 'Từ số liệu đo được, nhóm học sinh xác định được nhiệt dung riêng của nước là $4180\\text{ J/kg.K}$.',
        isTrue: false,
      },
      {
        text: 'Nhóm học sinh cho rằng, để tăng mức độ tin cậy của phép đo cần lặp lại phép đo trên nhiều lần và tính giá trị nhiệt dung riêng trung bình của các lần đo.',
        isTrue: true,
      },
    ],
    explanation:
      'a) Đúng. b) Sai vì có hao phí nhiệt ra nhiệt lượng kế và môi trường. c) Sai: $c = \\frac{4{,}25\\times 180}{0{,}225\\times(26{,}3 - 25{,}5)} = \\frac{765}{0{,}18} = 4250\\text{ J/kg.K} \\neq 4180$. d) Đúng.',
  },

  // ==================== PHẦN III: TRẢ LỜI NGẮN (5 CÂU) ====================
  {
    id: 'exp_sa_1',
    sourceOrder: 'Phần III · Câu 1',
    category: 'specific_heat',
    type: 'short_answer',
    topicTag: 'Xử lí đồ thị t(°C) - τ(s)',
    difficulty: 'van_dung',
    prompt:
      'Một học sinh bố trí thí nghiệm đo nhiệt dung riêng của nước với khối lượng nước $m = 115\\text{ g}$. Khi công tắc K đóng, số chỉ trên ampe kế và vôn kế lần lượt là $5\\text{ A}$ và $24\\text{ V}$. Trên đồ thị biểu diễn sự thay đổi nhiệt độ $t(^\\circ\\text{C})$ theo thời gian $\\tau(\\text{s})$, đường thẳng đi qua hai điểm $P(30\\text{ s}; 35^\\circ\\text{C})$ và $H(135\\text{ s}; 60^\\circ\\text{C})$. Bỏ qua hao phí nhiệt. Hãy tính nhiệt dung riêng của nước theo đơn vị $\\text{J/(kg.K)}$ (làm tròn đến hàng đơn vị).',
    chartHint: {
      title: 'Đồ thị nhiệt độ nước t (°C) theo thời gian τ (s)',
      xLabel: 'τ (s)',
      yLabel: 't (°C)',
      points: [
        { x: 0, y: 27.9 },
        { x: 30, y: 35, label: 'P' },
        { x: 135, y: 60, label: 'H' },
      ],
    },
    correctAnswer: '4383',
    explanation:
      'Công suất dòng điện: $P_{\\text{điện}} = U \\cdot I = 24 \\times 5 = 120\\text{ W}$.\nTừ điểm $P$ đến điểm $H$: $\\Delta \\tau = 135 - 30 = 105\\text{ s}$, $\\Delta t = 60 - 35 = 25^\\circ\\text{C}$.\n$$c = \\frac{U I \\Delta \\tau}{m \\Delta t} = \\frac{120 \\times 105}{0{,}115 \\times 25} = \\frac{12600}{2{,}875} \\approx 4382{,}6 \\approx 4383\\text{ J/(kg.K)}.$$',
  },
  {
    id: 'exp_sa_2',
    sourceOrder: 'Phần III · Câu 2',
    category: 'specific_heat',
    type: 'short_answer',
    topicTag: 'Tính nhiệt dung riêng từ U, I, t',
    difficulty: 'thong_hieu',
    prompt:
      'Một học sinh làm thí nghiệm đo nhiệt dung riêng với $150\\text{ g}$ nước có nhiệt độ ban đầu $62^\\circ\\text{C}$. Số chỉ vôn kế và ampe kế lần lượt là $1{,}65\\text{ V}$ và $2{,}5\\text{ A}$. Sau khoảng thời gian $8\\text{ phút } 48\\text{ giây}$ thì nhiệt độ của nước là $65{,}5^\\circ\\text{C}$. Bỏ qua nhiệt lượng nhiệt lượng kế và đũa khuấy thu vào. Nhiệt dung riêng của nước trong thí nghiệm này là bao nhiêu $\\text{J/(kg.K)}$? (Kết quả làm tròn đến hàng đơn vị).',
    correctAnswer: '4149',
    explanation:
      'Đổi đơn vị: $m = 0{,}15\\text{ kg}$, $t = 8\\times 60 + 48 = 528\\text{ s}$, $\\Delta T = 65{,}5 - 62 = 3{,}5\\text{ K}$.\n$$c = \\frac{UIt}{m\\Delta T} = \\frac{1{,}65 \\times 2{,}5 \\times 528}{0{,}15 \\times 3{,}5} = \\frac{2178}{0{,}525} \\approx 4148{,}57 \\approx 4149\\text{ J/(kg.K)}.$$',
  },
  {
    id: 'exp_sa_3',
    sourceOrder: 'Phần III · Câu 3',
    category: 'latent_fusion',
    type: 'short_answer',
    topicTag: 'Tích phân công suất theo bảng số liệu',
    difficulty: 'van_dung',
    prompt:
      'Trong một thí nghiệm, một lượng nước đá khối lượng ban đầu $m = 0{,}5\\text{ kg}$ (ở $0^\\circ\\text{C}$) được đưa vào nhiệt lượng kế và nhận nhiệt từ điện trở nhiệt với công suất ghi nhận theo thời gian như bảng. Biết nhiệt nóng chảy riêng của nước đá là $\\lambda = 3{,}34\\cdot 10^5\\text{ J/kg}$. Tính phần trăm ($x\\%$) nước đá đã nóng chảy sau $960\\text{ s}$ (giá trị của $x$ lấy 1 chữ số sau dấu phẩy sau khi làm tròn).',
    tableData: {
      headers: ['Thời gian (s)', '0', '120', '240', '360', '480', '600', '720', '840', '960'],
      rows: [
        ['Công suất (W)', '0', '95', '100', '98', '97', '100', '99', '100', '100'],
      ],
    },
    correctAnswer: '53,1',
    explanation:
      'Tổng nhiệt lượng điện trở cung cấp bằng diện tích hình thang dưới đồ thị $P(t)$ qua 8 khoảng $\\Delta t = 120\\text{ s}$:\n$$Q = 120\\times \\left(\\frac{0+95}{2} + \\frac{95+100}{2} + \\frac{100+98}{2} + \\frac{98+97}{2} + \\frac{97+100}{2} + \\frac{100+99}{2} + \\frac{99+100}{2} + \\frac{100+100}{2}\\right) = 120 \\times 739 = 88680\\text{ J}.$$\nKhối lượng đá đã nóng chảy: $m_{\\text{tan}} = \\frac{Q}{\\lambda} = \\frac{88680}{3{,}34\\cdot 10^5} \\approx 0{,}26551\\text{ kg}$.\nPhần trăm đã tan: $x = \\frac{0{,}26551}{0{,}5}\\times 100\\% \\approx 53{,}1\\%$.',
  },
  {
    id: 'exp_sa_4',
    sourceOrder: 'Phần III · Câu 4',
    category: 'latent_fusion',
    type: 'short_answer',
    topicTag: 'Đun bình đồng chứa nước đá qua 3 giai đoạn',
    difficulty: 'van_dung',
    prompt:
      'Biết nhiệt dung riêng của nước đá là $c_1 = 2100\\text{ J/kg.K}$, của nước là $c_2 = 4200\\text{ J/kg.K}$. Dùng bếp điện công suất truyền nhiệt không đổi để đun một bình bằng đồng đựng một lượng nước đá có nhiệt độ ban đầu $-5^\\circ\\text{C}$. Bảng nhiệt độ hệ theo thời gian thu được như sau. Biết từ $0$ đến $60\\text{ s}$ và $1340\\text{ s}$ đến $1540\\text{ s}$ số chỉ nhiệt kế tăng liên tục. Nhiệt nóng chảy riêng của nước đá đo được là $x\\cdot 10^5\\text{ J/kg}$. Giá trị của $x$ bằng bao nhiêu?',
    tableData: {
      headers: ['Thời gian (s)', '0', '60', '360', '660', '960', '1260', '1340', '1540'],
      rows: [['Nhiệt độ ($^\\circ\\text{C}$)', '-5', '0', '0', '0', '0', '0', '0', '10']],
    },
    correctAnswer: '3,36',
    explanation:
      'Gọi công suất truyền nhiệt không đổi vào hệ là $k\\text{ (W)}$, nhiệt dung của bình đồng là $C_b$ và khối lượng nước đá là $m$.\n- Từ $0\\to 60\\text{ s}$ (tăng $5^\\circ\\text{C}$): $60k = (C_b + 2100m)\\cdot 5 \\Rightarrow 12k = C_b + 2100m$ (1).\n- Từ $1340\\to 1540\\text{ s}$ ($200\\text{ s}$, tăng $10^\\circ\\text{C}$): $200k = (C_b + 4200m)\\cdot 10 \\Rightarrow 20k = C_b + 4200m$ (2).\nTrừ (2) cho (1): $8k = 2100m \\Rightarrow k = 262{,}5m$.\n- Giai đoạn nóng chảy ($60\\text{ s} \\to 1340\\text{ s}$, tức $\\tau_2 = 1280\\text{ s}$): $m\\lambda = k \\cdot 1280 = 262{,}5m \\times 1280 = 336000m \\Rightarrow \\lambda = 3{,}36\\cdot 10^5\\text{ J/kg}$. Vậy $x = 3{,}36$.',
  },
  {
    id: 'exp_sa_5',
    sourceOrder: 'Phần III · Câu 5',
    category: 'latent_fusion',
    type: 'short_answer',
    topicTag: 'Tính nhiệt nóng chảy riêng (kJ/kg) bù trừ 2 giai đoạn',
    difficulty: 'van_dung',
    prompt:
      'Một nhóm học sinh thực hiện thí nghiệm xác định nhiệt nóng chảy riêng của nước đá:\n- Bước 1: Cho nước đá vào nhiệt lượng kế, khi chảy ổn định đọc cân được $m_0 = 5{,}00\\cdot 10^{-3}\\text{ kg}$. Bật đồng hồ, sau thời gian $t = 168\\text{ s}$ đọc cân được $m_1 = 8{,}00\\cdot 10^{-3}\\text{ kg}$.\n- Bước 2: Bật biến áp nguồn (oát kế chỉ $P = 34{,}0\\text{ W}$), cho nước chảy thêm vào cốc đến khi đồng hồ chỉ $2t$, đọc số chỉ cân được $m_2 = 25{,}0\\cdot 10^{-3}\\text{ kg}$.\nGiá trị nhiệt nóng chảy riêng của nước đá trong thí nghiệm này là bao nhiêu $\\text{kJ/kg}$? (Làm tròn đến hàng đơn vị).',
    correctAnswer: '408',
    explanation:
      '- Trong thời gian $t$ đầu tiên (chưa bật điện), lượng đá tan do môi trường là: $m_{\\text{mt}} = m_1 - m_0 = (8{,}00 - 5{,}00)\\cdot 10^{-3} = 3{,}00\\cdot 10^{-3}\\text{ kg}$.\n- Sang Bước 2 (kéo dài từ $t$ đến $2t$, tức thời gian bằng $t = 168\\text{ s}$), tổng lượng đá chảy thêm vào cốc là $m_2 - m_1 = (25{,}0 - 8{,}00)\\cdot 10^{-3} = 17{,}0\\cdot 10^{-3}\\text{ kg}$.\n- Khối lượng đá tan **chỉ do dây nung**: $\\Delta m_{\\text{điện}} = (m_2 - m_1) - m_{\\text{mt}} = 17{,}0\\cdot 10^{-3} - 3{,}00\\cdot 10^{-3} = 14{,}0\\cdot 10^{-3}\\text{ kg} = 0{,}014\\text{ kg}$.\n$$\\lambda = \\frac{P \\cdot t}{\\Delta m_{\\text{điện}}} = \\frac{34{,}0 \\times 168}{0{,}014} = 408000\\text{ J/kg} = 408\\text{ kJ/kg}.$$',
  },
];
