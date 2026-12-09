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
  ch5_chuyende: {
    id: 'ch5_chuyende',
    accentHex: '#0D9488',
    accentDarkHex: '#0F766E',
    softBgClass: 'bg-teal-50/75',
    softBorderClass: 'border-teal-200',
    titleColorClass: 'text-teal-950',
    kickerColorClass: 'text-teal-700',
    activeTabClass: 'bg-teal-600 border-teal-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-teal-50 border-teal-500 text-slate-900',
    activeFormRowClass: 'bg-teal-600 text-white font-semibold',
    numberBadgeClass: 'bg-teal-100 text-teal-800 border border-teal-200',
    tableHeaderClass: 'bg-teal-50 text-teal-950 border-b border-teal-200',
    heroWashClass: 'bg-gradient-to-br from-teal-50/95 via-cyan-50/70 to-indigo-50/50',
    illustrationFrameClass: 'border-teal-200/90 bg-gradient-to-br from-teal-50 to-cyan-50',
    fallbackGradientClass: 'from-teal-600 via-cyan-500 to-indigo-500',
  },
  // LỚP 10
  vl10_ch1_modau: {
    id: 'vl10_ch1_modau',
    accentHex: '#0369A1',
    accentDarkHex: '#075985',
    softBgClass: 'bg-sky-50/75',
    softBorderClass: 'border-sky-200',
    titleColorClass: 'text-sky-950',
    kickerColorClass: 'text-sky-700',
    activeTabClass: 'bg-sky-700 border-sky-700 text-white shadow-xs',
    activeTopicCardClass: 'bg-sky-50 border-sky-600 text-slate-900',
    activeFormRowClass: 'bg-sky-700 text-white font-semibold',
    numberBadgeClass: 'bg-sky-100 text-sky-900 border border-sky-200',
    tableHeaderClass: 'bg-sky-50 text-sky-950 border-b border-sky-200',
    heroWashClass: 'bg-gradient-to-br from-sky-50/95 via-slate-50/80 to-indigo-50/60',
    illustrationFrameClass: 'border-sky-200/90 bg-gradient-to-br from-sky-50 to-indigo-50',
    fallbackGradientClass: 'from-sky-600 via-blue-600 to-indigo-600',
  },
  vl10_ch2_donghoc: {
    id: 'vl10_ch2_donghoc',
    accentHex: '#2563EB',
    accentDarkHex: '#1D4ED8',
    softBgClass: 'bg-blue-50/75',
    softBorderClass: 'border-blue-200',
    titleColorClass: 'text-blue-950',
    kickerColorClass: 'text-blue-700',
    activeTabClass: 'bg-blue-600 border-blue-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-blue-50 border-blue-600 text-slate-900',
    activeFormRowClass: 'bg-blue-600 text-white font-semibold',
    numberBadgeClass: 'bg-blue-100 text-blue-900 border border-blue-200',
    tableHeaderClass: 'bg-blue-50 text-blue-950 border-b border-blue-200',
    heroWashClass: 'bg-gradient-to-br from-blue-50/95 via-sky-50/70 to-cyan-50/60',
    illustrationFrameClass: 'border-blue-200/90 bg-gradient-to-br from-blue-50 to-cyan-50',
    fallbackGradientClass: 'from-blue-600 via-sky-500 to-cyan-500',
  },
  vl10_ch3_dongluchoc: {
    id: 'vl10_ch3_dongluchoc',
    accentHex: '#059669',
    accentDarkHex: '#047857',
    softBgClass: 'bg-emerald-50/75',
    softBorderClass: 'border-emerald-200',
    titleColorClass: 'text-emerald-950',
    kickerColorClass: 'text-emerald-700',
    activeTabClass: 'bg-emerald-600 border-emerald-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-emerald-50 border-emerald-600 text-slate-900',
    activeFormRowClass: 'bg-emerald-600 text-white font-semibold',
    numberBadgeClass: 'bg-emerald-100 text-emerald-900 border border-emerald-200',
    tableHeaderClass: 'bg-emerald-50 text-emerald-950 border-b border-emerald-200',
    heroWashClass: 'bg-gradient-to-br from-emerald-50/95 via-teal-50/70 to-sky-50/50',
    illustrationFrameClass: 'border-emerald-200/90 bg-gradient-to-br from-emerald-50 to-teal-50',
    fallbackGradientClass: 'from-emerald-600 via-teal-500 to-sky-500',
  },
  vl10_ch4_nangluong: {
    id: 'vl10_ch4_nangluong',
    accentHex: '#D97706',
    accentDarkHex: '#B45309',
    softBgClass: 'bg-amber-50/75',
    softBorderClass: 'border-amber-200',
    titleColorClass: 'text-amber-950',
    kickerColorClass: 'text-amber-700',
    activeTabClass: 'bg-amber-600 border-amber-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-amber-50 border-amber-600 text-slate-900',
    activeFormRowClass: 'bg-amber-600 text-white font-semibold',
    numberBadgeClass: 'bg-amber-100 text-amber-900 border border-amber-200',
    tableHeaderClass: 'bg-amber-50 text-amber-950 border-b border-amber-200',
    heroWashClass: 'bg-gradient-to-br from-amber-50/95 via-orange-50/70 to-yellow-50/50',
    illustrationFrameClass: 'border-amber-200/90 bg-gradient-to-br from-amber-50 to-orange-50',
    fallbackGradientClass: 'from-amber-500 via-orange-500 to-rose-500',
  },
  vl10_ch5_dongluong: {
    id: 'vl10_ch5_dongluong',
    accentHex: '#6D28D9',
    accentDarkHex: '#5B21B6',
    softBgClass: 'bg-violet-50/75',
    softBorderClass: 'border-violet-200',
    titleColorClass: 'text-violet-950',
    kickerColorClass: 'text-violet-700',
    activeTabClass: 'bg-violet-600 border-violet-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-violet-50 border-violet-600 text-slate-900',
    activeFormRowClass: 'bg-violet-600 text-white font-semibold',
    numberBadgeClass: 'bg-violet-100 text-violet-900 border border-violet-200',
    tableHeaderClass: 'bg-violet-50 text-violet-950 border-b border-violet-200',
    heroWashClass: 'bg-gradient-to-br from-violet-50/95 via-indigo-50/70 to-sky-50/50',
    illustrationFrameClass: 'border-violet-200/90 bg-gradient-to-br from-violet-50 to-indigo-50',
    fallbackGradientClass: 'from-violet-600 via-indigo-500 to-sky-500',
  },
  vl10_ch6_trondeu_chatluu: {
    id: 'vl10_ch6_trondeu_chatluu',
    accentHex: '#E11D48',
    accentDarkHex: '#BE123C',
    softBgClass: 'bg-rose-50/75',
    softBorderClass: 'border-rose-200',
    titleColorClass: 'text-rose-950',
    kickerColorClass: 'text-rose-700',
    activeTabClass: 'bg-rose-600 border-rose-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-rose-50 border-rose-600 text-slate-900',
    activeFormRowClass: 'bg-rose-600 text-white font-semibold',
    numberBadgeClass: 'bg-rose-100 text-rose-900 border border-rose-200',
    tableHeaderClass: 'bg-rose-50 text-rose-950 border-b border-rose-200',
    heroWashClass: 'bg-gradient-to-br from-rose-50/95 via-orange-50/60 to-indigo-50/50',
    illustrationFrameClass: 'border-rose-200/90 bg-gradient-to-br from-rose-50 to-orange-50',
    fallbackGradientClass: 'from-rose-600 via-orange-500 to-amber-500',
  },
  // LỚP 11
  vl11_ch1_daodong: {
    id: 'vl11_ch1_daodong',
    accentHex: '#7C3AED',
    accentDarkHex: '#6D28D9',
    softBgClass: 'bg-violet-50/75',
    softBorderClass: 'border-violet-200',
    titleColorClass: 'text-violet-950',
    kickerColorClass: 'text-violet-700',
    activeTabClass: 'bg-violet-600 border-violet-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-violet-50 border-violet-600 text-slate-900',
    activeFormRowClass: 'bg-violet-600 text-white font-semibold',
    numberBadgeClass: 'bg-violet-100 text-violet-900 border border-violet-200',
    tableHeaderClass: 'bg-violet-50 text-violet-950 border-b border-violet-200',
    heroWashClass: 'bg-gradient-to-br from-violet-50/95 via-purple-50/70 to-sky-50/60',
    illustrationFrameClass: 'border-violet-200/90 bg-gradient-to-br from-violet-50 to-purple-50',
    fallbackGradientClass: 'from-violet-600 via-purple-500 to-indigo-500',
  },
  vl11_ch2_song: {
    id: 'vl11_ch2_song',
    accentHex: '#0284C7',
    accentDarkHex: '#0369A1',
    softBgClass: 'bg-cyan-50/75',
    softBorderClass: 'border-cyan-200',
    titleColorClass: 'text-cyan-950',
    kickerColorClass: 'text-cyan-700',
    activeTabClass: 'bg-cyan-700 border-cyan-700 text-white shadow-xs',
    activeTopicCardClass: 'bg-cyan-50 border-cyan-600 text-slate-900',
    activeFormRowClass: 'bg-cyan-700 text-white font-semibold',
    numberBadgeClass: 'bg-cyan-100 text-cyan-900 border border-cyan-200',
    tableHeaderClass: 'bg-cyan-50 text-cyan-950 border-b border-cyan-200',
    heroWashClass: 'bg-gradient-to-br from-cyan-50/95 via-sky-50/70 to-indigo-50/60',
    illustrationFrameClass: 'border-cyan-200/90 bg-gradient-to-br from-cyan-50 to-sky-50',
    fallbackGradientClass: 'from-cyan-600 via-sky-500 to-blue-600',
  },
  vl11_ch3_dientruong: {
    id: 'vl11_ch3_dientruong',
    accentHex: '#EA580C',
    accentDarkHex: '#C2410C',
    softBgClass: 'bg-orange-50/75',
    softBorderClass: 'border-orange-200',
    titleColorClass: 'text-orange-950',
    kickerColorClass: 'text-orange-700',
    activeTabClass: 'bg-orange-600 border-orange-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-orange-50 border-orange-600 text-slate-900',
    activeFormRowClass: 'bg-orange-600 text-white font-semibold',
    numberBadgeClass: 'bg-orange-100 text-orange-900 border border-orange-200',
    tableHeaderClass: 'bg-orange-50 text-orange-950 border-b border-orange-200',
    heroWashClass: 'bg-gradient-to-br from-orange-50/95 via-amber-50/70 to-rose-50/50',
    illustrationFrameClass: 'border-orange-200/90 bg-gradient-to-br from-orange-50 to-amber-50',
    fallbackGradientClass: 'from-orange-500 via-amber-500 to-rose-500',
  },
  vl11_ch4_dongdien: {
    id: 'vl11_ch4_dongdien',
    accentHex: '#0D9488',
    accentDarkHex: '#0F766E',
    softBgClass: 'bg-teal-50/75',
    softBorderClass: 'border-teal-200',
    titleColorClass: 'text-teal-950',
    kickerColorClass: 'text-teal-700',
    activeTabClass: 'bg-teal-600 border-teal-600 text-white shadow-xs',
    activeTopicCardClass: 'bg-teal-50 border-teal-600 text-slate-900',
    activeFormRowClass: 'bg-teal-600 text-white font-semibold',
    numberBadgeClass: 'bg-teal-100 text-teal-900 border border-teal-200',
    tableHeaderClass: 'bg-teal-50 text-teal-950 border-b border-teal-200',
    heroWashClass: 'bg-gradient-to-br from-teal-50/95 via-emerald-50/70 to-sky-50/50',
    illustrationFrameClass: 'border-teal-200/90 bg-gradient-to-br from-teal-50 to-emerald-50',
    fallbackGradientClass: 'from-teal-600 via-emerald-500 to-cyan-500',
  },
};

export interface TopicIllustrationInfo {
  imageSrc: string;
  alt: string;
  captionTitle: string;
  captionSubtitle: string;
}

import simLenz3dImg from '../assets/images/sim_card_lenz_3d_1796052534739.jpg';
import theoryEmWave3dImg from '../assets/images/theory_ch3_em_wave_lorentz_1795943682397.jpg';
import topicNuclearImg from '../assets/images/topic_nuclear_physics_1796046652912.jpg';
import topicVl10CircularFluidImg from '../assets/images/topic_vl10_circular_fluid_1796817979205.jpg';
import topicVl10DynamicsImg from '../assets/images/topic_vl10_dynamics_1796817977471.jpg';
import topicVl10EnergyMomentumImg from '../assets/images/topic_vl10_energy_momentum_1796817977969.jpg';
import topicVl10KinematicsImg from '../assets/images/topic_vl10_kinematics_1796817979214.jpg';
import topicVl11ElectrostaticsImg from '../assets/images/topic_vl11_electrostatics_1796817980168.jpg';
import topicVl11OscillationImg from '../assets/images/topic_vl11_oscillation_1796817979411.jpg';

const CH1_STATES_IMG = '/src/assets/images/theory_ch1_states_heat_1795943680185.jpg';
const CH1_PISTON_IMG = '/src/assets/images/theory_ch1_first_law_piston_1795943680312.jpg';
const CH2_GAS_IMG = '/src/assets/images/theory_ch2_ideal_gas_balloon_1795943680707.jpg';
const CH3_MAGNET_IMG = '/src/assets/images/theory_ch3_magnetic_induction_1795943681845.jpg';
const CH3_WAVE_IMG = theoryEmWave3dImg;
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
  ch5_chuyende_default: {
    imageSrc: topicNuclearImg,
    alt: 'Minh họa lượng tử ánh sáng, mẫu Bohr và chẩn đoán hình ảnh y học',
    captionTitle: 'Lượng tử ánh sáng & Vật lí y học',
    captionSubtitle: 'Hiệu ứng quang điện, mức năng lượng nguyên tử Bohr và ứng dụng tia X, CT, MRI.',
  },
  // LỚP 10
  vl10_ch1_default: {
    imageSrc: topicVl10KinematicsImg,
    alt: 'Minh họa đo lường, sai số và chuyển động học Vật lí 10',
    captionTitle: 'Đo lường, Sai số & Thứ nguyên đại lượng',
    captionSubtitle: 'Phân biệt sai số hệ thống và sai số ngẫu nhiên; kiểm tra tính nhất quán thứ nguyên SI.',
  },
  vl10_ch2_default: {
    imageSrc: topicVl10KinematicsImg,
    alt: 'Minh họa chuyển động thẳng biến đổi đều, rơi tự do và ném xiên 3D',
    captionTitle: 'Động học: Đồ thị x-t, v-t & Chuyển động ném',
    captionSubtitle: 'Độ dốc đồ thị v-t là gia tốc a, diện tích dưới đường v-t là độ dịch chuyển d.',
  },
  vl10_ch3_default: {
    imageSrc: topicVl10DynamicsImg,
    alt: 'Minh họa lực kế, mặt phẳng nghiêng và các định luật Newton 3D',
    captionTitle: 'Động lực học: 3 Định luật Newton & Cân bằng lực',
    captionSubtitle: 'Phân tích hợp lực F = ma, lực ma sát trượt, lực đẩy Archimedes và moment lực M = F·d.',
  },
  vl10_ch4_default: {
    imageSrc: topicVl10EnergyMomentumImg,
    alt: 'Minh họa con lắc va chạm đàn hồi bảo toàn cơ năng và động lượng 3D',
    captionTitle: 'Công, Công suất & Bảo toàn Cơ năng',
    captionSubtitle: 'Động năng và thế năng chuyển hóa qua lại; cơ năng bảo toàn khi chỉ có lực thế sinh công.',
  },
  vl10_ch5_default: {
    imageSrc: topicVl10EnergyMomentumImg,
    alt: 'Minh họa định luật bảo toàn động lượng và va chạm đàn hồi 3D',
    captionTitle: 'Động lượng, Xung lượng & Bài toán Va chạm',
    captionSubtitle: 'Trong hệ cô lập, tổng động lượng vectơ được bảo toàn qua va chạm đàn hồi và va chạm mềm.',
  },
  vl10_ch6_default: {
    imageSrc: topicVl10CircularFluidImg,
    alt: 'Minh họa chuyển động tròn đều, lò xo Hooke và bình thông nhau chất lưu 3D',
    captionTitle: 'Tròn đều, Biến dạng Hooke & Áp suất Chất lưu',
    captionSubtitle: 'Gia tốc hướng tâm a = v²/r, lực đàn hồi F = k|Δl| và nguyên lí Pascal trong chất lưu.',
  },
  // LỚP 11
  vl11_ch1_default: {
    imageSrc: topicVl11OscillationImg,
    alt: 'Minh họa con lắc đơn, con lắc lò xo và đồ thị dao động điều hòa 3D',
    captionTitle: 'Dao động điều hòa, Con lắc & Cộng hưởng',
    captionSubtitle: 'Liên hệ vòng tròn lượng giác (x, v, a), bảo toàn cơ năng và điều kiện cộng hưởng f = f₀.',
  },
  vl11_ch2_default: {
    imageSrc: CH3_WAVE_IMG,
    alt: 'Minh họa truyền sóng cơ, sóng điện từ và giao thoa 3D',
    captionTitle: 'Sóng cơ, Giao thoa khe Young & Sóng dừng',
    captionSubtitle: 'Bước sóng λ = vT; cực đại giao thoa khi Δd = kλ và điều kiện sóng dừng trên dây.',
  },
  vl11_ch3_default: {
    imageSrc: topicVl11ElectrostaticsImg,
    alt: 'Minh họa điện trường đều giữa hai bản tụ phẳng và điện tích 3D',
    captionTitle: 'Điện trường, Thế năng điện & Tụ điện',
    captionSubtitle: 'Định luật Coulomb, cường độ điện trường E, công lực điện A = qEd và điện dung tụ điện C = Q/U.',
  },
  vl11_ch4_default: {
    imageSrc: simLenz3dImg,
    alt: 'Minh họa ampe kế, cuộn dây và bóng đèn trong mạch điện kín 3D',
    captionTitle: 'Dòng điện không đổi & Định luật Ohm toàn mạch',
    captionSubtitle: 'Suất điện động nguồn điện E, điện trở trong r, ghép nguồn và công suất tỏa nhiệt Joule-Lenz.',
  },
};

export function getChapterTheme(chapterId: string): ChapterVisualTheme {
  return CHAPTER_VISUAL_THEMES[chapterId] || CHAPTER_VISUAL_THEMES.ch1_nhiet;
}

export function getTopicIllustration(
  topicId: string,
  chapterId: string
): TopicIllustrationInfo | null {
  if (TOPIC_ILLUSTRATIONS[topicId]) {
    return TOPIC_ILLUSTRATIONS[topicId];
  }
  if (chapterId === 'ch1_nhiet') return TOPIC_ILLUSTRATIONS.ch1_t1_cautruc;
  if (chapterId === 'ch2_khi') return TOPIC_ILLUSTRATIONS.ch2_t1_mohinh;
  if (chapterId === 'ch3_tutruong') return TOPIC_ILLUSTRATIONS.ch3_t1_tutruong;
  if (chapterId === 'ch4_hatnhan') return TOPIC_ILLUSTRATIONS.ch4_t1_cautao;
  if (chapterId === 'ch5_chuyende') return TOPIC_ILLUSTRATIONS.ch5_chuyende_default;
  if (chapterId === 'vl10_ch1_modau') return TOPIC_ILLUSTRATIONS.vl10_ch1_default;
  if (chapterId === 'vl10_ch2_donghoc') return TOPIC_ILLUSTRATIONS.vl10_ch2_default;
  if (chapterId === 'vl10_ch3_dongluchoc') return TOPIC_ILLUSTRATIONS.vl10_ch3_default;
  if (chapterId === 'vl10_ch4_nangluong') return TOPIC_ILLUSTRATIONS.vl10_ch4_default;
  if (chapterId === 'vl10_ch5_dongluong') return TOPIC_ILLUSTRATIONS.vl10_ch5_default;
  if (chapterId === 'vl10_ch6_trondeu_chatluu') return TOPIC_ILLUSTRATIONS.vl10_ch6_default;
  if (chapterId === 'vl11_ch1_daodong') return TOPIC_ILLUSTRATIONS.vl11_ch1_default;
  if (chapterId === 'vl11_ch2_song') return TOPIC_ILLUSTRATIONS.vl11_ch2_default;
  if (chapterId === 'vl11_ch3_dientruong') return TOPIC_ILLUSTRATIONS.vl11_ch3_default;
  if (chapterId === 'vl11_ch4_dongdien') return TOPIC_ILLUSTRATIONS.vl11_ch4_default;
  return null;
}
