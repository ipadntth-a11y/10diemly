export interface ChapterVisualTheme {
  id: string;
  accentHex: string;
  accentDarkHex: string;
  softBgClass: string;
  softBorderClass: string;
  titleColorClass: string;
  kickerColorClass: string;
  activeTabClass: string;
  activeTopicCardClass: string;
  activeFormRowClass: string;
  numberBadgeClass: string;
  tableHeaderClass: string;
  heroWashClass: string;
  illustrationFrameClass: string;
  fallbackGradientClass: string;
}

export const CHAPTER_VISUAL_THEMES: Record<string, ChapterVisualTheme> = {
  ch1_nhiet: {
    id: 'ch1_nhiet',
    accentHex: '#EA580C',
    accentDarkHex: '#C2410C',
    softBgClass: 'bg-orange-50/75',
    softBorderClass: 'border-orange-200',
    titleColorClass: 'text-orange-950',
    kickerColorClass: 'text-orange-700',
    activeTabClass: 'bg-orange-600 border-orange-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-orange-50 border-orange-500 text-slate-900',
    activeFormRowClass: 'bg-orange-600 text-white font-semibold',
    numberBadgeClass: 'bg-orange-100 text-orange-800 border border-orange-200',
    tableHeaderClass: 'bg-orange-50 text-orange-950 border-b border-orange-200',
    heroWashClass: 'bg-gradient-to-br from-orange-50/90 via-amber-50/60 to-sky-50/70',
    illustrationFrameClass: 'border-orange-200/90 bg-gradient-to-br from-orange-50 to-amber-50',
    fallbackGradientClass: 'from-orange-500 via-amber-500 to-sky-500',
  },
  ch2_khi: {
    id: 'ch2_khi',
    accentHex: '#0284C7',
    accentDarkHex: '#0369A1',
    softBgClass: 'bg-sky-50/75',
    softBorderClass: 'border-sky-200',
    titleColorClass: 'text-sky-950',
    kickerColorClass: 'text-sky-700',
    activeTabClass: 'bg-sky-600 border-sky-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-sky-50 border-sky-500 text-slate-900',
    activeFormRowClass: 'bg-sky-600 text-white font-semibold',
    numberBadgeClass: 'bg-sky-100 text-sky-800 border border-sky-200',
    tableHeaderClass: 'bg-sky-50 text-sky-950 border-b border-sky-200',
    heroWashClass: 'bg-gradient-to-br from-sky-50/95 via-cyan-50/70 to-indigo-50/60',
    illustrationFrameClass: 'border-sky-200/90 bg-gradient-to-br from-sky-50 to-cyan-50',
    fallbackGradientClass: 'from-sky-500 via-cyan-500 to-indigo-500',
  },
  ch3_tutruong: {
    id: 'ch3_tutruong',
    accentHex: '#4F46E5',
    accentDarkHex: '#4338CA',
    softBgClass: 'bg-indigo-50/75',
    softBorderClass: 'border-indigo-200',
    titleColorClass: 'text-indigo-950',
    kickerColorClass: 'text-indigo-700',
    activeTabClass: 'bg-indigo-600 border-indigo-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-indigo-50 border-indigo-500 text-slate-900',
    activeFormRowClass: 'bg-indigo-600 text-white font-semibold',
    numberBadgeClass: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
    tableHeaderClass: 'bg-indigo-50 text-indigo-950 border-b border-indigo-200',
    heroWashClass: 'bg-gradient-to-br from-indigo-50/95 via-blue-50/70 to-amber-50/50',
    illustrationFrameClass: 'border-indigo-200/90 bg-gradient-to-br from-indigo-50 to-blue-50',
    fallbackGradientClass: 'from-indigo-600 via-blue-500 to-cyan-500',
  },
  ch4_hatnhan: {
    id: 'ch4_hatnhan',
    accentHex: '#7C3AED',
    accentDarkHex: '#6D28D9',
    softBgClass: 'bg-violet-50/75',
    softBorderClass: 'border-violet-200',
    titleColorClass: 'text-violet-950',
    kickerColorClass: 'text-violet-700',
    activeTabClass: 'bg-violet-600 border-violet-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-violet-50 border-violet-500 text-slate-900',
    activeFormRowClass: 'bg-violet-600 text-white font-semibold',
    numberBadgeClass: 'bg-violet-100 text-violet-800 border border-violet-200',
    tableHeaderClass: 'bg-violet-50 text-violet-950 border-b border-violet-200',
    heroWashClass: 'bg-gradient-to-br from-violet-50/95 via-fuchsia-50/60 to-emerald-50/60',
    illustrationFrameClass: 'border-violet-200/90 bg-gradient-to-br from-violet-50 to-emerald-50',
    fallbackGradientClass: 'from-violet-600 via-purple-500 to-emerald-500',
  },
};

export interface TopicIllustrationInfo {
  imageSrc: string;
  alt: string;
  captionTitle: string;
  captionSubtitle: string;
}

const CH1_STATES_IMG = '/src/assets/images/theory_ch1_states_heat_1795943680185.jpg';
const CH1_PISTON_IMG = '/src/assets/images/theory_ch1_first_law_piston_1795943680312.jpg';
const CH2_GAS_IMG = '/src/assets/images/theory_ch2_ideal_gas_balloon_1795943680707.jpg';
const CH3_MAGNET_IMG = '/src/assets/images/theory_ch3_magnetic_induction_1795943681845.jpg';
const CH3_WAVE_IMG = '/src/assets/images/theory_ch3_em_wave_lorentz_1795943682397.jpg';
const CH4_NUCLEAR_IMG = '/src/assets/images/theory_ch4_nuclear_radiation_1795943682126.jpg';

const TOPIC_ILLUSTRATIONS: Record<string, TopicIllustrationInfo> = {
  ch1_t1_cautruc: {
    imageSrc: CH1_STATES_IMG,
    alt: 'Minh họa cấu trúc phân tử 3 thể Rắn, Lỏng, Khí dưới tác dụng của nhiệt',
    captionTitle: 'Mô hình hạt của 3 thể Rắn · Lỏng · Khí',
    captionSubtitle: 'Mạng tinh thể trật tự (rắn) chuyển sang dao động linh hoạt (lỏng) và hỗn loạn tự do (khí) khi nhận nhiệt.',
  },
  ch1_t2_chuyenthe: {
    imageSrc: CH1_STATES_IMG,
    alt: 'Minh họa các quá trình chuyển thể thu nhiệt và tỏa nhiệt',
    captionTitle: 'Chuyển pha & Phá vỡ liên kết phân tử',
    captionSubtitle: 'Thu nhiệt giúp phân tử vượt lực liên kết để nóng chảy/hóa hơi; tỏa nhiệt giúp kết tinh/ngưng tụ.',
  },
  ch1_t3_noinang: {
    imageSrc: CH1_PISTON_IMG,
    alt: 'Minh họa xi-lanh chứa khí nhận nhiệt và đẩy pit-tông thực hiện công',
    captionTitle: 'Định luật I Nhiệt động lực học (ΔU = A + Q)',
    captionSubtitle: 'Dòng nhiệt năng Q truyền từ đáy làm tăng động năng phân tử khí, đẩy pit-tông sinh công cơ học.',
  },
  ch1_t4_nhietdo: {
    imageSrc: CH1_PISTON_IMG,
    alt: 'Minh họa nhiệt kế đo mức độ chuyển động nhiệt của khối khí',
    captionTitle: 'Nhiệt độ & Cân bằng nhiệt',
    captionSubtitle: 'Nhiệt kế phản ánh mức độ chuyển động nhiệt trung bình; nhiệt luôn truyền từ nơi nóng sang nơi lạnh.',
  },
  ch1_t5_nhietdungrieng: {
    imageSrc: CH1_PISTON_IMG,
    alt: 'Minh họa quá trình truyền nhiệt làm tăng nhiệt độ và cân bằng nhiệt',
    captionTitle: 'Nhiệt dung riêng & Trao đổi nhiệt Q = mcΔT',
    captionSubtitle: 'Chất có nhiệt dung riêng lớn hấp thụ nhiều nhiệt năng mới tăng thêm 1 K.',
  },
  ch1_t6_annhiet: {
    imageSrc: CH1_STATES_IMG,
    alt: 'Minh họa ẩn nhiệt nóng chảy và ẩn nhiệt hóa hơi của nước',
    captionTitle: 'Ẩn nhiệt chuyển thể λ và L',
    captionSubtitle: 'Tại 0°C và 100°C (1 atm), nhiệt lượng cấp vào dùng để chuyển pha mà nhiệt độ giữ nguyên.',
  },
  ch2_t1_mohinh: {
    imageSrc: CH2_GAS_IMG,
    alt: 'Minh họa chuyển động Brown và va chạm đàn hồi của phân tử khí lí tưởng',
    captionTitle: 'Mô hình động học phân tử chất khí',
    captionSubtitle: 'Các phân tử chất điểm chuyển động thẳng đều giữa hai lần va chạm đàn hồi liên tiếp.',
  },
  ch2_t2_boyle: {
    imageSrc: CH2_GAS_IMG,
    alt: 'Minh họa khối khí đẳng nhiệt thay đổi áp suất và thể tích',
    captionTitle: 'Định luật Boyle (Đẳng nhiệt T = const)',
    captionSubtitle: 'Thu nhỏ thể tích làm mật độ va chạm vào thành bình tăng tỉ lệ nghịch: p₁V₁ = p₂V₂.',
  },
  ch2_t3_charles: {
    imageSrc: CH2_GAS_IMG,
    alt: 'Minh họa khí nóng dãn nở đẳng áp nâng khinh khí cầu lên cao',
    captionTitle: 'Định luật Charles (Đẳng áp p = const)',
    captionSubtitle: 'Khi áp suất giữ không đổi, nung nóng làm thể tích khí dãn nở tỉ lệ thuận với nhiệt độ Kelvin T.',
  },
  ch2_t4_dangtich: {
    imageSrc: CH2_GAS_IMG,
    alt: 'Minh họa bình khí kín thể tích không đổi tăng áp suất khi nóng lên',
    captionTitle: 'Quá trình đẳng tích (V = const)',
    captionSubtitle: 'Trong bình kín cứng, tăng nhiệt độ T làm phân tử va chạm mạnh và nhanh hơn → áp suất p tăng.',
  },
  ch2_t5_clapeyron: {
    imageSrc: CH2_GAS_IMG,
    alt: 'Minh họa phương trình trạng thái và Clapeyron pV = nRT',
    captionTitle: 'Phương trình Clapeyron & Trạng thái khí',
    captionSubtitle: 'Kết nối đồng thời cả 3 thông số (p, V, T) cùng số mol n và khối lượng riêng ρ của khí.',
  },
  ch2_t6_ong_dothi: {
    imageSrc: CH2_GAS_IMG,
    alt: 'Minh họa ứng dụng khinh khí cầu và cân bằng áp suất chất khí',
    captionTitle: 'Khinh khí cầu, Ống thủy ngân & Ma trận đồ thị',
    captionSubtitle: 'Khí nóng nhẹ hơn không khí lạnh giúp khinh khí cầu bay lên nhờ lực đẩy Archimedes.',
  },
  ch2_t7_dongnang: {
    imageSrc: CH2_GAS_IMG,
    alt: 'Minh họa động năng phân tử và áp suất khí lên thành bình',
    captionTitle: 'Áp suất vi mô & Động năng tịnh tiến',
    captionSubtitle: 'Động năng trung bình chỉ phụ thuộc nhiệt độ tuyệt đối T (3kT/2), không phụ thuộc loại khí.',
  },
  ch2_t8_tongket: {
    imageSrc: CH2_GAS_IMG,
    alt: 'Tổng hợp trực quan toàn bộ kiến thức Chương Khí lí tưởng',
    captionTitle: 'Bức tranh tổng thể Chương Khí lí tưởng',
    captionSubtitle: 'Ghi nhớ quy tắc đổi Kelvin, đồng bộ hệ số R và nhận diện chính xác biến số không đổi.',
  },
  ch3_t1_tutruong: {
    imageSrc: CH3_MAGNET_IMG,
    alt: 'Minh họa nam châm thẳng và cuộn dây dẫn dòng cùng các đường sức từ',
    captionTitle: 'Từ trường & Đường sức từ quanh dòng điện',
    captionSubtitle: 'Đường sức từ đi ra từ cực Bắc (N), đi vào cực Nam (S) và khép kín trong lòng ống dây.',
  },
  ch3_t2_luctu: {
    imageSrc: CH3_MAGNET_IMG,
    alt: 'Minh họa tương tác từ giữa từ trường nam châm và cuộn dây mang dòng điện',
    captionTitle: 'Lực từ & Lực Lorentz tác dụng lên hạt mang điện',
    captionSubtitle: 'Áp dụng quy tắc bàn tay trái để xác định chiều lực từ lên dây dẫn hoặc điện tích chuyển động.',
  },
  ch3_t3_camung: {
    imageSrc: CH3_WAVE_IMG,
    alt: 'Minh họa sóng điện từ lan truyền với điện trường và từ trường vuông góc nhau',
    captionTitle: 'Cảm ứng điện từ & Sóng điện từ (E ⊥ B ⊥ v)',
    captionSubtitle: 'Điện trường biến thiên và từ trường biến thiên sinh ra nhau, lan truyền với tốc độ ánh sáng trong chân không.',
  },
  ch4_t1_cautao: {
    imageSrc: CH4_NUCLEAR_IMG,
    alt: 'Minh họa cấu trúc hạt nhân gồm proton và neutron cùng các lớp quỹ đạo',
    captionTitle: 'Cấu trúc hạt nhân nguyên tử & Năng lượng liên kết',
    captionSubtitle: 'Proton (+e) và neutron liên kết chặt nhờ lực hạt nhân mạnh, tạo nên độ hụt khối Δm.',
  },
  ch4_t2_phanung: {
    imageSrc: CH4_NUCLEAR_IMG,
    alt: 'Minh họa hạt nhân giải phóng năng lượng trong phản ứng hạt nhân',
    captionTitle: 'Phản ứng hạt nhân & Giải phóng năng lượng ΔE',
    captionSubtitle: 'Phân hạch và nhiệt hạch tuân theo 4 định luật bảo toàn (số khối A, điện tích Z, động lượng, năng lượng).',
  },
  ch4_t3_phongxa: {
    imageSrc: CH4_NUCLEAR_IMG,
    alt: 'Minh họa hạt nhân không bền phát ra các tia phóng xạ alpha, beta, gamma',
    captionTitle: 'Hiện tượng phóng xạ tự phát α, β, γ',
    captionSubtitle: 'Hạt nhân mẹ phân rã theo hàm mũ 2^(-t/T) phát ra tia hạt và sóng điện từ γ năng lượng cao.',
  },
};

export function getChapterTheme(chapterId: string): ChapterVisualTheme {
  return CHAPTER_VISUAL_THEMES[chapterId] || CHAPTER_VISUAL_THEMES.ch1_nhiet;
}

export function getTopicIllustration(topicId: string, chapterId: string): TopicIllustrationInfo {
  if (TOPIC_ILLUSTRATIONS[topicId]) {
    return TOPIC_ILLUSTRATIONS[topicId];
  }
  if (chapterId === 'ch2_khi') return TOPIC_ILLUSTRATIONS.ch2_t1_mohinh;
  if (chapterId === 'ch3_tutruong') return TOPIC_ILLUSTRATIONS.ch3_t1_tutruong;
  if (chapterId === 'ch4_hatnhan') return TOPIC_ILLUSTRATIONS.ch4_t1_cautao;
  return TOPIC_ILLUSTRATIONS.ch1_t1_cautruc;
}
