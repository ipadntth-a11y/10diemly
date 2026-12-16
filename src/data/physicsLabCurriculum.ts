import type { LabSourceKind, LabWorksheetQuestion, VirtualLabDoc } from '../types';
import type { GradeKey } from '../utils/examAssignment';
import { GRADE_CURRICULUM_PACKS } from './physicsTheoryCurriculum';

export interface CurriculumLabNode extends VirtualLabDoc {
  isBuiltin: boolean;
}

export interface CurriculumLessonNode {
  id: string;
  order: string;
  title: string;
  summary: string;
  labs: CurriculumLabNode[];
}

export interface CurriculumChapterNode {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  lessons: CurriculumLessonNode[];
}

export function isPhetUrl(url: string | undefined | null): boolean {
  const s = (url || '').trim().toLowerCase();
  return s.includes('phet.colorado.edu/sims/html/');
}

export function normalizePhetLanguageUrl(url: string, lang: 'vi' | 'en'): string {
  const trimmed = (url || '').trim();
  if (!isPhetUrl(trimmed)) return trimmed;
  return trimmed.replace(/_(vi|en)(?=\.html(?:[?#].*)?$)/i, `_${lang}`);
}

export function sanitizeEmbedUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const BUILTIN_CURRICULUM_LABS: CurriculumLabNode[] = [
  // ============================================================================
  // KHỐI 12 · CHƯƠNG 1: VẬT LÍ NHIỆT
  // ============================================================================
  {
    id: 'phet_12_states_of_matter',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch1_nhiet',
    lessonId: 'ch1_t2_chuyenthe',
    title: 'PhET: Trạng thái vật chất & Chuyển thể (States of Matter)',
    shortTitle: 'Trạng thái vật chất (PhET)',
    sourceKind: 'phet',
    embedUrl: 'https://phet.colorado.edu/sims/html/states-of-matter/latest/states-of-matter_vi.html',
    formula: 'Cấu trúc Rắn – Lỏng – Khí · Chuyển pha · T(K) & p',
    description:
      'Chọn chất (Neon, Argon, Oxi, Nước), chuyển đổi giữa các thể Rắn/Lỏng/Khí và tăng/giảm nhiệt độ hoặc kéo nắp xi-lanh để quan sát dao động phân tử và đồ thị chuyển pha.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_sm_q1',
        type: 'mcq',
        prompt:
          'Trong tab "Các trạng thái" của mô phỏng PhET, khi chuyển mẫu nước ($\\text{H}_2\\text{O}$) từ thể rắn sang thể lỏng và thể khí, mật độ và chuyển động của các phân tử thay đổi như thế nào?',
        options: [
          'Ở thể rắn phân tử dao động quanh vị trí cân bằng; sang thể khí khoảng cách tăng mạnh và chuyển động hỗn loạn tự do.',
          'Ở thể rắn phân tử đứng yên tuyệt đối ngay cả khi ở 250 K.',
          'Ở thể khí các phân tử xếp khít nhau hơn thể rắn.',
          'Khi chuyển từ lỏng sang khí, tốc độ trung bình của các phân tử giảm xuống 0.',
        ],
        correctOption: 0,
        explanation:
          'Quan sát mô phỏng thấy ở thể rắn các phân tử dao động tại chỗ theo trật tự; ở thể lỏng trượt lên nhau; ở thể khí cách xa nhau và chuyển động nhiệt hỗn loạn nhanh.',
      },
      {
        id: 'phet_sm_q2',
        type: 'mcq',
        prompt:
          'Chọn tab "Chuyển pha", giữ nguyên số phân tử Neon trong bình và tăng nhiệt ngọn lửa liên tục. Khi nhiệt độ tăng lên, số đọc trên đồng hồ áp suất (atm) thay đổi ra sao?',
        options: [
          'Áp suất tăng lên vì các phân tử chuyển động nhanh hơn và va chạm mạnh hơn vào thành bình.',
          'Áp suất giảm dần về 0 atm.',
          'Áp suất hoàn toàn không thay đổi.',
          'Áp suất chỉ thay đổi khi đổi sang bình chứa nước.',
        ],
        correctOption: 0,
        explanation:
          'Tăng nhiệt độ làm động năng tịnh tiến trung bình của phân tử tăng, khiến tần suất và xung lực va chạm lên thành bình tăng nên áp suất tăng.',
      },
      {
        id: 'phet_sm_q3',
        type: 'true_false',
        prompt: 'Quan sát mô phỏng "Trạng thái vật chất" và đánh giá các nhận định sau:',
        statements: [
          {
            text: 'Ngay cả ở thể rắn (nhiệt độ trên $0\\text{ K}$), các phân tử vẫn luôn dao động nhiệt quanh vị trí cân bằng.',
            isTrue: true,
          },
          {
            text: 'Khi làm lạnh chất khí xuống cực thấp (gần $0\\text{ K}$), các phân tử ngưng tụ lại gần nhau và chuyển về thể lỏng/rắn.',
            isTrue: true,
          },
          {
            text: 'Khi kéo pít-tông nén giảm thể tích bình chứa ở cùng nhiệt độ, áp suất khí giảm xuống.',
            isTrue: false,
          },
          {
            text: 'Trong phân tử nước ở thể rắn (nước đá), các phân tử tạo thành mạng tinh thể có khoảng trống nên ít đặc khít hơn một số chất khác.',
            isTrue: true,
          },
        ],
        explanation:
          'Nén thể tích ở nhiệt độ không đổi làm mật độ va chạm tăng nên áp suất phải TĂNG (không phải giảm). Các ý còn lại đúng theo quan sát PhET.',
      },
      {
        id: 'phet_sm_q4',
        type: 'short_answer',
        prompt:
          'Nếu nhiệt kế trong mô phỏng đang hiển thị $27\\ ^\\circ\\text{C}$, hãy quy đổi nhiệt độ đó sang thang Kelvin ($\\text{K}$, làm tròn số nguyên gần nhất theo $T(\\text{K}) = t(^\\circ\\text{C}) + 273$).',
        correctAnswer: '300',
        explanation: '$T = 27 + 273 = 300\\text{ K}$.',
      },
    ],
  },
  {
    id: 'builtin_12_internal_energy',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch1_nhiet',
    lessonId: 'ch1_t3_noinang',
    title: 'Mô phỏng 3D: Biến thiên nội năng & Bật nút bấc (Định luật I NĐLH)',
    shortTitle: 'Nội năng & Nút bấc (3D)',
    sourceKind: 'threejs_builtin',
    builtinSimId: 'internal_energy',
    formula: 'ΔU = Q + A',
    description:
      'Đốt nóng ống nghiệm thủy tinh 3D bằng đèn cồn để quan sát tốc độ phân tử khí tăng dần, áp suất tăng làm bật nút bấc thực hiện công cơ học.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'ie_q1',
        type: 'mcq',
        prompt:
          'Khi bật đèn cồn đun nóng ống nghiệm 3D trong thí nghiệm, các phân tử khí bên trong nhận nhiệt lượng $Q > 0$ nên có biểu hiện gì?',
        options: [
          'Chuyển động hỗn loạn nhanh hơn, động năng phân tử tăng và áp suất trong ống tăng dần.',
          'Chuyển động chậm lại và tụ xuống đáy ống nghiệm.',
          'Khối lượng mỗi phân tử tăng gấp đôi.',
          'Áp suất giảm mạnh khiến nút bấc bị hút sâu vào trong.',
        ],
        correctOption: 0,
        explanation:
          'Khối khí nhận nhiệt lượng $Q > 0$ làm nội năng tăng, động năng trung bình của các phân tử tăng nên áp suất tăng.',
      },
      {
        id: 'ie_q2',
        type: 'mcq',
        prompt:
          'Tại khoảnh khắc nút bấc bật ra khỏi miệng ống nghiệm, dấu của nhiệt lượng $Q$ và công $A$ trong biểu thức $\\Delta U = Q + A$ đối với khối khí là:',
        options: [
          '$Q > 0$ (khí nhận nhiệt) và $A < 0$ (khí thực hiện công đẩy nút bấc).',
          '$Q < 0$ và $A > 0$.',
          '$Q > 0$ và $A > 0$.',
          '$Q = 0$ và $A = 0$.',
        ],
        correctOption: 0,
        explanation:
          'Theo quy ước SGK Vật lí 12: vật nhận nhiệt thì $Q > 0$; vật thực hiện công lên môi trường ngoài (đẩy nút bấc) thì $A < 0$.',
      },
      {
        id: 'ie_q3',
        type: 'short_answer',
        prompt:
          'Trong một lần thử, khối khí nhận nhiệt lượng $Q = 120\\text{ J}$ từ đèn cồn và thực hiện công $45\\text{ J}$ đẩy bật nút bấc ($A = -45\\text{ J}$). Độ biến thiên nội năng $\\Delta U$ của khí bằng bao nhiêu Jun?',
        correctAnswer: '75',
        explanation: '$\\Delta U = Q + A = 120 + (-45) = 75\\text{ J}$.',
      },
      {
        id: 'ie_q4',
        type: 'true_false',
        prompt: 'Từ mô phỏng 3D ống nghiệm nút bấc, xét tính đúng/sai của các phát biểu sau:',
        statements: [
          {
            text: 'Có thể làm thay đổi nội năng của khối khí bằng truyền nhiệt (đun đèn cồn) hoặc thực hiện công (nén/giãn khí).',
            isTrue: true,
          },
          {
            text: 'Khi nút bấc bật ra, phần lớn nội năng khí chuyển hóa thành cơ năng của nút bấc và hơi nước.',
            isTrue: true,
          },
          {
            text: 'Nội năng của khí lí tưởng chỉ phụ thuộc vào thể tích, không phụ thuộc nhiệt độ.',
            isTrue: false,
          },
          {
            text: 'Nếu tắt đèn cồn trước khi đủ áp suất tới hạn, nhiệt độ ổn định và nút bấc không bật ra.',
            isTrue: true,
          },
        ],
        explanation:
          'Nội năng khí lí tưởng chỉ phụ thuộc nhiệt độ $T$ (tỉ lệ thuận với động năng phân tử).',
      },
    ],
  },
  {
    id: 'builtin_12_specific_heat',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch1_nhiet',
    lessonId: 'ch1_t5_nhietdungrieng',
    title: 'Mô phỏng 3D: Đo nhiệt dung riêng của nước',
    shortTitle: 'Nhiệt dung riêng (3D)',
    sourceKind: 'threejs_builtin',
    builtinSimId: 'specific_heat',
    formula: 'c = P·Δt / (m·ΔT)',
    description:
      'Điều chỉnh khối lượng nước m, công suất gia nhiệt P, ghi lại bảng số liệu (t, T°) theo thời gian trên nhiệt lượng kế 3D và tính nhiệt dung riêng c.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'sh_q1',
        type: 'mcq',
        prompt:
          'Khi bấm "Ghi số liệu" ở các mốc thời gian đều nhau trong mô phỏng đo nhiệt dung riêng, đồ thị phụ thuộc của nhiệt độ $T$ theo thời gian đun $t$ có dạng gần đúng là:',
        options: [
          'Đường thẳng dốc lên tuyến tính ($T$ tăng tỉ lệ bậc nhất theo $t$).',
          'Đường nằm ngang không đổi.',
          'Đường parabol dốc xuống.',
          'Đường hình sin tuần hoàn.',
        ],
        correctOption: 0,
        explanation:
          'Vì $P\\cdot t = m c (T - T_0)$, khi công suất $P$ không đổi thì $T = T_0 + \\frac{P}{mc}t$ là hàm bậc nhất tăng đều theo $t$.',
      },
      {
        id: 'sh_q2',
        type: 'mcq',
        prompt:
          'Trong thí nghiệm thực tế (có bật tuỳ chọn "hao phí nhiệt ra môi trường"), giá trị $c$ tính được từ công thức $c = \\frac{P\\Delta t}{m\\Delta T}$ so với $4180\\text{ J/(kg}\\cdot\\text{K)}$ sẽ:',
        options: [
          'Lớn hơn $4180\\text{ J/(kg}\\cdot\\text{K)}$ vì một phần điện năng đã tỏa nhiệt ra môi trường khiến $\\Delta T$ tăng chậm hơn.',
          'Nhỏ hơn $4180\\text{ J/(kg}\\cdot\\text{K)}$.',
          'Luôn bằng 0.',
          'Không phụ thuộc vào khối lượng nước $m$.',
        ],
        correctOption: 0,
        explanation:
          'Do có hao phí nhiệt ra ngoài nên cùng thời gian $\\Delta t$, mức tăng $\\Delta T$ thực tế nhỏ hơn lí tưởng, suy ra $c_{\\text{đo}} = \\frac{P\\Delta t}{m\\Delta T} > c_{\\text{thực}}$.',
      },
      {
        id: 'sh_q3',
        type: 'short_answer',
        prompt:
          'Trong mô phỏng (bỏ qua hao phí), đun $m = 0{,}2\\text{ kg}$ nước với công suất $P = 200\\text{ W}$ trong thời gian $\\Delta t = 41{,}8\\text{ s}$. Biết $c = 4180\\text{ J/(kg}\\cdot\\text{K)}$, nhiệt độ nước tăng thêm $\\Delta T$ bao nhiêu $^\\circ\\text{C}$?',
        correctAnswer: '10',
        explanation: '$\\Delta T = \\frac{P\\Delta t}{m c} = \\frac{200 \\cdot 41{,}8}{0{,}2 \\cdot 4180} = 10\\ ^\\circ\\text{C}$.',
      },
      {
        id: 'sh_q4',
        type: 'true_false',
        prompt: 'Đánh giá vai trò các thao tác thí nghiệm đo nhiệt dung riêng:',
        statements: [
          {
            text: 'Khuấy nhẹ nước liên tục giúp nhiệt lượng phân bố đều, tránh sai số nhiệt kế cục bộ.',
            isTrue: true,
          },
          {
            text: 'Nếu tăng khối lượng nước $m$ gấp đôi và giữ nguyên công suất $P$, độ dốc đường $T(t)$ tăng gấp đôi.',
            isTrue: false,
          },
          {
            text: 'Dùng oát kế (hoặc $U, I$) và đồng hồ bấm giây để xác định điện năng cung cấp $Q = P\\cdot\\Delta t$.',
            isTrue: true,
          },
          {
            text: 'Nhiệt dung riêng có đơn vị chuẩn SI là $\\text{J/(kg}\\cdot\\text{K)}$.',
            isTrue: true,
          },
        ],
        explanation:
          'Độ dốc $\\frac{\\Delta T}{\\Delta t} = \\frac{P}{mc}$ tỉ lệ NGHỊCH với $m$, nên tăng $m$ gấp đôi thì độ dốc giảm một nửa.',
      },
    ],
  },
  {
    id: 'builtin_12_latent_fusion',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch1_nhiet',
    lessonId: 'ch1_t6_annhiet',
    title: 'Mô phỏng 3D: Đo nhiệt nóng chảy riêng của nước đá',
    shortTitle: 'Nhiệt nóng chảy riêng (3D)',
    sourceKind: 'threejs_builtin',
    builtinSimId: 'latent_fusion',
    formula: 'λ = P·Δt / Δm',
    description:
      'Quan sát khối nước đá tinh khiết nóng chảy ở 0 °C trong nhiệt lượng kế 3D và thí nghiệm đối chứng hai phễu bù trừ nhiệt môi trường.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'lf_q1',
        type: 'mcq',
        prompt:
          'Trong suốt giai đoạn nước đá tinh khiết đang tan chảy (cả đá và nước cùng tồn tại trong phễu), nhiệt độ hiển thị trên nhiệt kế ở áp suất chuẩn là:',
        options: [
          'Giữ nguyên không đổi ở $0\\ ^\\circ\\text{C}$ cho đến khi đá tan hết.',
          'Tăng đều từ $0\\ ^\\circ\\text{C}$ lên $100\\ ^\\circ\\text{C}$.',
          'Giảm xuống $-5\\ ^\\circ\\text{C}$.',
          'Tăng vọt ngay khi vừa bật dây đốt.',
        ],
        correctOption: 0,
        explanation:
          'Trong quá trình nóng chảy của chất rắn kết tinh, nhiệt lượng cung cấp dùng để phá vỡ liên kết mạng tinh thể nên nhiệt độ giữ nguyên ở $0\\ ^\\circ\\text{C}$.',
      },
      {
        id: 'lf_q2',
        type: 'short_answer',
        prompt:
          'Trong thí nghiệm với công suất $P = 24\\text{ W}$, sau $\\Delta t = 140\\text{ s}$ lượng nước đá tan thêm do dây nung là $\\Delta m = 0{,}01\\text{ kg}$. Nhiệt nóng chảy riêng $\\lambda$ đo được bằng bao nhiêu $\\text{kJ/kg}$?',
        correctAnswer: '336',
        explanation: '$\\lambda = \\frac{P\\Delta t}{\\Delta m} = \\frac{24 \\cdot 140}{0{,}01} = 336\\,000\\text{ J/kg} = 336\\text{ kJ/kg}$.',
      },
      {
        id: 'lf_q3',
        type: 'mcq',
        prompt:
          'Vì sao thí nghiệm chuẩn cần dùng thêm một phễu đối chứng (không bật điện trở nung)?',
        options: [
          'Để đo và trừ đi khối lượng nước đá tự tan do nhận nhiệt từ không khí môi trường xung quanh.',
          'Để làm lạnh nhanh hơn.',
          'Để tăng gấp đôi khối lượng đá.',
          'Để thay đổi áp suất khí quyển.',
        ],
        correctOption: 0,
        explanation:
          'Phễu đối chứng không cấp điện giúp biết lượng đá tan do môi trường ($m_{\\text{mt}}$), từ đó suy ra lượng đá tan riêng do điện trở nung $\\Delta m = m_{\\text{chính}} - m_{\\text{mt}}$.',
      },
      {
        id: 'lf_q4',
        type: 'true_false',
        prompt: 'Nhận xét về đồ thị nhiệt độ và công thức nhiệt nóng chảy riêng:',
        statements: [
          { text: 'Đoạn đồ thị nằm ngang ở $0\\ ^\\circ\\text{C}$ ứng với quá trình nóng chảy.', isTrue: true },
          { text: 'Công thức tính nhiệt lượng làm nóng chảy hoàn toàn $m$ (kg) đá ở $0\\ ^\\circ\\text{C}$ là $Q = \\lambda m$.', isTrue: true },
          { text: 'Nếu tăng công suất $P$ gấp đôi, tốc độ tan chảy khối lượng $\\Delta m / \\Delta t$ tăng gấp đôi.', isTrue: true },
          { text: 'Nhiệt nóng chảy riêng $\\lambda$ phụ thuộc vào khối lượng khối đá ban đầu.', isTrue: false },
        ],
        explanation: '$\\lambda$ là hằng số vật lí đặc trưng cho bản chất của chất (không phụ thuộc khối lượng $m$).',
      },
    ],
  },
  {
    id: 'builtin_12_latent_vapor',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch1_nhiet',
    lessonId: 'ch1_t6_annhiet',
    title: 'Mô phỏng 3D: Đo nhiệt hóa hơi riêng của nước',
    shortTitle: 'Nhiệt hóa hơi riêng (3D)',
    sourceKind: 'threejs_builtin',
    builtinSimId: 'latent_vapor',
    formula: 'L = P·(τQ − τP) / (mP − mQ)',
    description:
      'Đặt cốc nước đang sôi ở 100 °C lên cân điện tử 3D, ghi số chỉ khối lượng m theo thời gian τ để xác định nhiệt hóa hơi riêng L.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'lv_q1',
        type: 'mcq',
        prompt:
          'Khi nước đang sôi mạnh ở $100\\ ^\\circ\\text{C}$ trên đĩa cân điện tử trong mô phỏng 3D, số chỉ khối lượng $m$ trên cân thay đổi thế nào?',
        options: [
          'Giảm tuyến tính đều đặn theo thời gian vì nước hóa hơi bay lên liên tục.',
          'Tăng dần theo thời gian.',
          'Đứng yên hoàn toàn không đổi.',
          'Giảm về 0 ngay sau 1 giây.',
        ],
        correctOption: 0,
        explanation:
          'Khi nước sôi ở $100\\ ^\\circ\\text{C}$, toàn bộ nhiệt lượng $P\\Delta\\tau$ làm bay hơi khối lượng nước $\\Delta m = \\frac{P}{L}\\Delta\\tau$, nên khối lượng $m$ giảm đều.',
      },
      {
        id: 'lv_q2',
        type: 'short_answer',
        prompt:
          'Trong mô phỏng với $P = 1130\\text{ W}$, trong $\\Delta\\tau = 100\\text{ s}$ nước sôi bay hơi mất $\\Delta m = 0{,}05\\text{ kg}$. Tính nhiệt hóa hơi riêng $L$ theo đơn vị $\\text{MJ/kg}$ (viết số thập phân, VD: 2.26).',
        correctAnswer: '2.26',
        explanation: '$L = \\frac{1130 \\cdot 100}{0{,}05} = 2\\,260\\,000\\text{ J/kg} = 2{,}26\\text{ MJ/kg}$.',
      },
      {
        id: 'lv_q3',
        type: 'mcq',
        prompt:
          'Vì sao chỉ bắt đầu bấm giờ đo khối lượng khi nước đã sôi đều ở $100\\ ^\\circ\\text{C}$?',
        options: [
          'Để toàn bộ nhiệt lượng cung cấp chỉ dùng cho quá trình hóa hơi, không còn tiêu hao để làm nóng nước.',
          'Để dây đốt nguội đi.',
          'Để cân điện tử tự tắt màn hình.',
          'Vì ở dưới $100\\ ^\\circ\\text{C}$ nước không có khối lượng.',
        ],
        correctOption: 0,
        explanation:
          'Trước $100\\ ^\\circ\\text{C}$, nhiệt lượng dùng để nâng nhiệt độ ($Q = mc\\Delta T$). Khi đã sôi ổn định $100\\ ^\\circ\\text{C}$, nhiệt lượng chỉ dùng để hóa hơi ($Q = Lm$).',
      },
      {
        id: 'lv_q4',
        type: 'true_false',
        prompt: 'Xét tính đúng/sai về thí nghiệm đo nhiệt hóa hơi riêng của nước:',
        statements: [
          { text: 'Tại điểm P và Q trên bảng đo, $L = \\frac{P(\\tau_Q - \\tau_P)}{m_P - m_Q}$.', isTrue: true },
          { text: 'Khi đang sôi ở áp suất chuẩn, nhiệt độ nước giữ không đổi ở $100\\ ^\\circ\\text{C}$.', isTrue: true },
          { text: 'Nếu đậy kín hoàn toàn miệng bình trong khi đặt trên cân, số chỉ cân sẽ giảm nhanh hơn.', isTrue: false },
          { text: 'Nhiệt hóa hơi riêng của nước ($\\approx 2{,}26\\times 10^6\\text{ J/kg}$) lớn hơn nhiều lần nhiệt nóng chảy riêng của nước đá.', isTrue: true },
        ],
        explanation: 'Nếu đậy kín bình thì hơi nước không thoát ra ngoài được, khối lượng toàn hệ trên đĩa cân không giảm.',
      },
    ],
  },

  // ============================================================================
  // KHỐI 12 · CHƯƠNG 2: KHÍ LÍ TƯỞNG
  // ============================================================================
  {
    id: 'builtin_12_gas_kinetics_html',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch2_khi',
    lessonId: 'ch2_t1_mohinh',
    title: 'PTN Ảo Bài 8: Chất khí, Áp suất & Chuyển động Brown',
    shortTitle: 'Chất khí & Brown (Bài 8)',
    sourceKind: 'html_url',
    embedUrl: '/assets/aistudio/PhongThiNghiemAo._B_i_8_VLI12_5f1afe82.html',
    formula: 'Va chạm đàn hồi · p, V, T · Chuyển động Brown',
    description:
      'Điều chỉnh nhiệt độ, thể tích pít-tông và số phân tử; thả hạt khói để quan sát quỹ đạo chuyển động Brown và biểu đồ phân bố tốc độ.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'gk_q1',
        type: 'mcq',
        prompt:
          'Khi thả hạt khói vào buồng khí trong PTN Ảo Bài 8, vì sao hạt khói chuyển động gấp khúc hỗn loạn (chuyển động Brown)?',
        options: [
          'Do các phân tử khí chuyển động nhiệt hỗn loạn va chạm không cân bằng từ mọi phía vào hạt khói.',
          'Do hạt khói có động cơ tự chạy.',
          'Do từ trường Trái Đất kéo hạt khói.',
          'Do trọng lực chỉ tác dụng theo phương ngang.',
        ],
        correctOption: 0,
        explanation:
          'Ở từng thời điểm, tổng số và xung lực va chạm của các phân tử khí lên các mặt hạt khói không triệt tiêu nhau hoàn toàn nên hạt khói giật gấp khúc.',
      },
      {
        id: 'gk_q2',
        type: 'mcq',
        prompt:
          'Khi tăng nhiệt độ của buồng khí trong PTN Ảo, quỹ đạo chuyển động của hạt khói Brown và đỉnh biểu đồ phân bố tốc độ thay đổi thế nào?',
        options: [
          'Hạt khói rung lắc mạnh và di chuyển nhanh hơn; đỉnh phân bố tốc độ dịch sang phía tốc độ lớn hơn.',
          'Hạt khói đứng yên và đỉnh đồ thị dịch về 0.',
          'Hạt khói đi thành đường thẳng đều.',
          'Tốc độ phân tử giảm xuống.',
        ],
        correctOption: 0,
        explanation:
          'Nhiệt độ cao làm các phân tử khí chuyển động nhanh hơn ($\\overline{E_đ} = \\frac{3}{2}kT$), va chạm mạnh hơn nên hạt khói chuyển động Brown mạnh hơn.',
      },
      {
        id: 'gk_q3',
        type: 'true_false',
        prompt: 'Quan sát mô hình động học phân tử trong PTN Ảo Bài 8 và chọn Đúng/Sai:',
        statements: [
          { text: 'Các phân tử khí chuyển động hỗn loạn không ngừng ở mọi nhiệt độ trên $0\\text{ K}$.', isTrue: true },
          { text: 'Áp suất khí lên thành bình có nguồn gốc từ sự va chạm liên tục của các phân tử khí.', isTrue: true },
          { text: 'Khoảng cách giữa các phân tử khí lí tưởng rất lớn so với kích thước mỗi phân tử.', isTrue: true },
          { text: 'Trong quá trình đẳng nhiệt, tốc độ trung bình của các phân tử khí tăng tỉ lệ thuận với áp suất.', isTrue: false },
        ],
        explanation: 'Tốc độ trung bình chỉ phụ thuộc nhiệt độ tuyệt đối $T$; khi $T$ không đổi thì động năng trung bình không đổi.',
      },
      {
        id: 'gk_q4',
        type: 'short_answer',
        prompt:
          'Nếu giữ nguyên nhiệt độ và số phân tử khí, nén pít-tông để thể tích giảm xuống còn $1/3$ thể tích ban đầu thì áp suất trên áp kế tăng lên gấp mấy lần?',
        correctAnswer: '3',
        explanation: 'Theo định luật Boyle ($pV = \\text{const}$), $V$ giảm 3 lần thì $p$ tăng 3 lần.',
      },
    ],
  },
  {
    id: 'phet_12_gas_properties',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch2_khi',
    lessonId: 'ch2_t2_boyle',
    title: 'PhET: Tính chất chất khí & Định luật Khí lí tưởng (Gas Properties)',
    shortTitle: 'Tính chất chất khí (PhET)',
    sourceKind: 'phet',
    embedUrl: 'https://phet.colorado.edu/sims/html/gas-properties/latest/gas-properties_vi.html',
    formula: 'p·V = n·R·T · p₁V₁ = p₂V₂ (T = const)',
    description:
      'Dùng ống bơm đưa các phân tử khí nặng/nhẹ vào bình, cố định đại lượng (Thể tích V, Nhiệt độ T, hoặc Áp suất p) để khảo sát định luật Boyle, Charles và áp suất va chạm.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_gp_q1',
        type: 'mcq',
        prompt:
          'Trong PhET "Tính chất chất khí", bơm 100 phân tử khí nặng vào bình ở $300\\text{ K}$, sau đó chọn "Giữ hằng số: Nhiệt độ (T)". Khi kéo tay cầm giảm độ rộng bình từ $10\\text{ nm}$ xuống $5\\text{ nm}$, giá trị áp suất thay đổi như thế nào?',
        options: [
          'Áp suất tăng xấp xỉ gấp đôi (tỉ lệ nghịch với thể tích $V$).',
          'Áp suất giảm còn một nửa.',
          'Áp suất giữ nguyên không đổi.',
          'Nhiệt độ tự động tăng lên $600\\text{ K}$.',
        ],
        correctOption: 0,
        explanation:
          'Giữ $T$ không đổi là quá trình đẳng nhiệt (Định luật Boyle): $pV = \\text{const}$, nên giảm chiều rộng bình (tức giảm $V$) còn một nửa làm $p$ tăng gấp đôi.',
      },
      {
        id: 'phet_gp_q2',
        type: 'mcq',
        prompt:
          'Nếu chuyển sang chế độ "Giữ hằng số: Áp suất $p$ (Thay đổi thể tích $V$)" rồi đun nóng tăng nhiệt độ từ $300\\text{ K}$ lên $600\\text{ K}$, bình chứa trong mô phỏng sẽ tự điều chỉnh ra sao?',
        options: [
          'Thành bình tự mở rộng tăng thể tích gấp đôi để giữ áp suất không đổi (Định luật Charles).',
          'Thành bình thu nhỏ lại một nửa.',
          'Các phân tử ngừng chuyển động.',
          'Áp kế báo 0 atm.',
        ],
        correctOption: 0,
        explanation:
          'Quá trình đẳng áp (Định luật Charles): $\\frac{V}{T} = \\text{const}$, tăng $T$ gấp đôi từ $300\\text{ K}$ lên $600\\text{ K}$ làm $V$ tăng gấp đôi.',
      },
      {
        id: 'phet_gp_q3',
        type: 'true_false',
        prompt:
          'Bơm đồng thời khí Nặng (màu xanh dương) và khí Nhẹ (màu đỏ) vào cùng một bình ở nhiệt độ $300\\text{ K}$ trong PhET, xét các phát biểu:',
        statements: [
          { text: 'Các phân tử khí nhẹ (màu đỏ) chuyển động với tốc độ trung bình nhanh hơn phân tử khí nặng.', isTrue: true },
          { text: 'Cả hai loại phân tử khí ở cùng nhiệt độ có động năng tịnh tiến trung bình bằng nhau.', isTrue: true },
          { text: 'Nếu bật bộ đếm va chạm (Collision Counter), nhiệt độ tăng làm số lần va chạm vào thành bình trong 10 ps tăng.', isTrue: true },
          { text: 'Thả nắp bình mở ra khi áp suất lớn, các phân tử vẫn bị hút hoàn toàn ở lại đáy bình.', isTrue: false },
        ],
        explanation:
          'Cùng nhiệt độ thì $\\frac{1}{2}m\\overline{v^2} = \\frac{3}{2}kT$ bằng nhau, nên hạt khối lượng $m$ nhỏ hơn sẽ có tốc độ lớn hơn.',
      },
      {
        id: 'phet_gp_q4',
        type: 'short_answer',
        prompt:
          'Áp suất ban đầu trong bình PhET là $12\\text{ atm}$ khi độ rộng bình là $10\\text{ nm}$ (nhiệt độ không đổi $300\\text{ K}$). Nếu kéo rộng bình thành $15\\text{ nm}$, áp suất mới bằng bao nhiêu atm?',
        correctAnswer: '8',
        explanation: '$p_1 V_1 = p_2 V_2 \\Rightarrow 12 \\cdot 10 = p_2 \\cdot 15 \\Rightarrow p_2 = 8\\text{ atm}$.',
      },
    ],
  },
  {
    id: 'builtin_12_gas_laws_3d',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch2_khi',
    lessonId: 'ch2_t3_charles',
    title: 'Mô phỏng 3D: Kiểm chứng Định luật Boyle & Charles trên Xi-lanh',
    shortTitle: 'Boyle & Charles (3D)',
    sourceKind: 'threejs_builtin',
    builtinSimId: 'gas_laws',
    formula: 'p·V = const · V / T = const',
    description:
      'Kéo pít-tông 3D hoặc thay đổi nhiệt độ xi-lanh có áp kế Bourdon để vẽ trực tiếp đường đẳng nhiệt p–V và đường đẳng áp V–T.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'gl_q1',
        type: 'mcq',
        prompt:
          'Trong chế độ đẳng nhiệt ($T = \\text{const}$) của mô phỏng 3D, đồ thị biểu diễn sự phụ thuộc của áp suất $p$ theo thể tích $V$ là đường gì?',
        options: [
          'Một nhánh đường hypebol (đường đẳng nhiệt).',
          'Đường thẳng đi qua gốc tọa độ.',
          'Đường thẳng song song với trục $V$.',
          'Đường tròn khép kín.',
        ],
        correctOption: 0,
        explanation: 'Vì $p = \\frac{\\text{const}}{V}$ nên đồ thị $(p, V)$ ở nhiệt độ không đổi là đường hypebol.',
      },
      {
        id: 'gl_q2',
        type: 'mcq',
        prompt:
          'Trong chế độ đẳng áp ($p = \\text{const}$), khi tăng nhiệt độ tuyệt đối $T$ của khối khí trong xi-lanh 3D thì đồ thị $(V, T)$ là:',
        options: [
          'Đường thẳng có đường kéo dài đi qua gốc tọa độ $O(0; 0\\text{ K})$.',
          'Đường hypebol.',
          'Đường thẳng đi qua $T = 0\\ ^\\circ\\text{C}$ và $V = 0$.',
          'Đường cong parabol.',
        ],
        correctOption: 0,
        explanation: 'Theo định luật Charles, $V$ tỉ lệ thuận với nhiệt độ tuyệt đối $T$ (K), nên đường kéo dài đi qua gốc tọa độ $(0\\text{ K}, 0)$.',
      },
      {
        id: 'gl_q3',
        type: 'short_answer',
        prompt:
          'Một khối khí ở trạng thái đẳng áp có thể tích $V_1 = 2\\text{ lít}$ ở $T_1 = 300\\text{ K}$. Khi nâng nhiệt độ lên $T_2 = 450\\text{ K}$, thể tích $V_2$ bằng bao nhiêu lít?',
        correctAnswer: '3',
        explanation: '$\\frac{V_1}{T_1} = \\frac{V_2}{T_2} \\Rightarrow V_2 = 2 \\cdot \\frac{450}{300} = 3\\text{ lít}$.',
      },
      {
        id: 'gl_q4',
        type: 'true_false',
        prompt: 'Kiểm tra hiểu biết về 3 đẳng quá trình của khí lí tưởng:',
        statements: [
          { text: 'Trong quá trình đẳng nhiệt, $p_1 V_1 = p_2 V_2$.', isTrue: true },
          { text: 'Trong quá trình đẳng áp, $V$ tỉ lệ thuận với nhiệt độ Celsius $t(^\\circ\\text{C})$.', isTrue: false },
          { text: 'Trên đồ thị $(p, V)$, đường đẳng nhiệt ở nhiệt độ cao hơn nằm ở phía trên (xa gốc tọa độ hơn).', isTrue: true },
          { text: 'Phương trình trạng thái khí lí tưởng là $\\frac{pV}{T} = \\text{const}$.', isTrue: true },
        ],
        explanation: '$V$ tỉ lệ thuận với nhiệt độ tuyệt đối $T$ (Kelvin), KHÔNG tỉ lệ thuận với $t(^\\circ\\text{C})$.',
      },
    ],
  },

  // ============================================================================
  // KHỐI 12 · CHƯƠNG 3: TỪ TRƯỜNG & CẢM ỨNG ĐIỆN TỪ
  // ============================================================================
  {
    id: 'builtin_12_magnetic_field_html',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch3_tutruong',
    lessonId: 'ch3_t1_tutruong',
    title: 'PTN Ảo Bài 14: Từ phổ, Kim nam châm thử & Đường sức từ',
    shortTitle: 'Từ phổ & Đường sức (Bài 14)',
    sourceKind: 'html_url',
    embedUrl: '/assets/aistudio/PhongThiNghiemAo_TuTruong_324faecf.html',
    formula: '6 nguồn từ · Rắc mạt sắt · Kim nam châm thử',
    description:
      'Chọn nguồn từ (nam châm thẳng, chữ U, dây dẫn thẳng, ống dây...), rắc mạt sắt tạo từ phổ, đặt kim nam châm thử xác định chiều đường sức từ.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'mf_q1',
        type: 'mcq',
        prompt:
          'Khi đặt kim nam châm thử tại một điểm gần cực Bắc (N) của nam châm thẳng trong PTN Ảo Bài 14, chiều đường sức từ tại điểm đó quy ước là:',
        options: [
          'Chiều từ cực Nam sang cực Bắc của kim nam châm thử (cũng là hướng ra khỏi cực N của nam châm nguồn).',
          'Chiều từ cực Bắc sang cực Nam của kim nam châm thử.',
          'Vuông góc với trục kim nam châm thử.',
          'Luôn hướng thẳng đứng xuống đất.',
        ],
        correctOption: 0,
        explanation:
          'Theo quy ước, chiều đường sức từ là chiều từ cực Nam đến cực Bắc của kim nam châm thử đặt cân bằng tại điểm đó ("vào Nam, ra Bắc").',
      },
      {
        id: 'mf_q2',
        type: 'mcq',
        prompt:
          'Khi rắc mạt sắt và gõ nhẹ tấm nhựa trong mô phỏng, ở vùng nào các đường mạt sắt xếp dày đặc nhất?',
        options: [
          'Ở hai đầu cực của nam châm (hoặc bên trong lòng ống dây có dòng điện), nơi từ trường mạnh nhất.',
          'Ở rất xa nam châm.',
          'Phân bố đều khắp mọi nơi như nhau.',
          'Chỉ có ở chính giữa thân nam châm.',
        ],
        correctOption: 0,
        explanation: 'Nơi nào từ trường mạnh thì đường sức từ vẽ mau (mạt sắt dày đặc hơn).',
      },
      {
        id: 'mf_q3',
        type: 'true_false',
        prompt: 'Quan sát hình ảnh đường sức từ của 6 nguồn từ trong PTN Ảo và đánh giá:',
        statements: [
          { text: 'Các đường sức từ của mọi nguồn từ đều là đường cong khép kín (hoặc vô hạn ở hai đầu).', isTrue: true },
          { text: 'Qua mỗi điểm trong không gian có từ trường chỉ vẽ được duy nhất một đường sức từ (không bao giờ cắt nhau).', isTrue: true },
          { text: 'Đường sức từ bên trong lòng ống dây có dòng điện chạy qua gần như song song và cách đều nhau (từ trường đều).', isTrue: true },
          { text: 'Đổi chiều dòng điện qua dây dẫn thẳng thì chiều đường sức từ không thay đổi.', isTrue: false },
        ],
        explanation: 'Theo quy tắc nắm bàn tay phải, đổi chiều dòng điện làm đảo ngược chiều đường sức từ.',
      },
      {
        id: 'mf_q4',
        type: 'short_answer',
        prompt:
          'Một ống dây dài $0{,}5\\text{ m}$ gồm $1000$ vòng dây có dòng điện $I = 2\\text{ A}$ chạy qua. Tính độ lớn cảm ứng từ bên trong lòng ống dây theo đơn vị mT (dùng $B = 4\\pi\\cdot 10^{-7}\\frac{N}{l}I$, lấy $\\pi \\approx 3{,}14$, làm tròn 2 chữ số thập phân, VD: 5.02).',
        correctAnswer: '5.02',
        explanation: '$B = 4\\cdot 3{,}14\\cdot 10^{-7} \\cdot \\frac{1000}{0{,}5} \\cdot 2 \\approx 5{,}024\\times 10^{-3}\\text{ T} \\approx 5{,}02\\text{ mT}$.',
      },
    ],
  },
  {
    id: 'phet_12_faraday_em_lab',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch3_tutruong',
    lessonId: 'ch3_t3_camung',
    title: 'PhET: Phòng thí nghiệm điện từ Faraday (Faraday Electromagnetic Lab)',
    shortTitle: 'Điện từ Faraday (PhET)',
    sourceKind: 'phet',
    embedUrl:
      'https://phet.colorado.edu/sims/html/faradays-electromagnetic-lab/latest/faradays-electromagnetic-lab_vi.html',
    formula: 'Φ = N·B·S·cos α · e_c = −ΔΦ / Δt',
    description:
      'Khám phá các tab: Thanh nam châm, Cuộn dây cảm ứng, Nam châm điện, Máy biến áp và Máy phát điện. Di chuyển nam châm hoặc đổi số vòng dây để quan sát bóng đèn và kim điện kế.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_far_q1',
        type: 'mcq',
        prompt:
          'Trong tab "Cuộn dây cảm ứng" (Pickup Coil) của PhET Faraday, khi đặt thanh nam châm NẰM YÊN hoàn toàn bên trong lòng cuộn dây nối với bóng đèn thì hiện tượng gì xảy ra?',
        options: [
          'Bóng đèn không sáng và kim điện kế chỉ 0 vì từ thông qua cuộn dây không biến thiên ($\\Delta\\Phi = 0$).',
          'Bóng đèn sáng rực mãi mãi.',
          'Bóng đèn nhấp nháy liên tục.',
          'Kim điện kế lệch hết cỡ về bên phải.',
        ],
        correctOption: 0,
        explanation:
          'Dòng điện cảm ứng chỉ xuất hiện khi có SỰ BIẾN THIÊN từ thông qua mạch kín ($\\Delta\\Phi \\neq 0$). Khi nam châm đứng yên so với cuộn dây thì $\\Delta\\Phi/\\Delta t = 0$.',
      },
      {
        id: 'phet_far_q2',
        type: 'mcq',
        prompt:
          'Khi đưa cực Bắc (N) của nam châm lại gần cuộn dây nhanh hơn hoặc tăng số vòng dây từ 1 vòng lên 3 vòng, độ sáng của bóng đèn thay đổi thế nào?',
        options: [
          'Bóng đèn sáng mạnh hơn vì tốc độ biến thiên từ thông và số vòng $N$ tăng làm suất điện động cảm ứng $|e_c| = N|\\frac{\\Delta\\Phi}{\\Delta t}|$ lớn hơn.',
          'Bóng đèn tối đi.',
          'Độ sáng không phụ thuộc vào tốc độ đưa nam châm.',
          'Chỉ sáng khi đưa nam châm ra xa.',
        ],
        correctOption: 0,
        explanation:
          'Theo định luật Faraday, độ lớn suất điện động cảm ứng tỉ lệ thuận với số vòng dây $N$ và tốc độ biến thiên từ thông $|\\Delta\\Phi / \\Delta t|$.',
      },
      {
        id: 'phet_far_q3',
        type: 'true_false',
        prompt: 'Trải nghiệm thêm tab "Máy biến áp" và "Máy phát điện" trong PhET Faraday:',
        statements: [
          {
            text: 'Ở tab Máy biến áp, nếu cuộn sơ cấp dùng nguồn pin một chiều (DC) không đổi và giữ yên, cuộn thứ cấp không có dòng cảm ứng ổn định.',
            isTrue: true,
          },
          {
            text: 'Chuyển cuộn sơ cấp sang nguồn xoay chiều (AC) thì bóng đèn bên cuộn thứ cấp sáng liên tục.',
            isTrue: true,
          },
          {
            text: 'Ở tab Máy phát điện, khi mở vòi nước làm nam châm quay đều, dòng điện tạo ra trong cuộn dây là dòng điện xoay chiều (chiều chuyển động electron đảo qua lại).',
            isTrue: true,
          },
          {
            text: 'Khi đổi cực thanh nam châm (bấm Flip Polarity) trong lúc giữ nguyên chiều di chuyển, chiều lệch kim điện kế không đổi.',
            isTrue: false,
          },
        ],
        explanation:
          'Đổi cực nam châm làm đảo chiều cảm ứng từ $\\vec{B}$, nên chiều biến thiên từ thông đảo ngược và chiều dòng cảm ứng đảo ngược.',
      },
      {
        id: 'phet_far_q4',
        type: 'short_answer',
        prompt:
          'Một cuộn dây gồm $N = 100$ vòng đặt trong từ trường đều. Trong $\\Delta t = 0{,}2\\text{ s}$, từ thông qua 1 vòng dây biến thiên đều một lượng $\\Delta\\Phi_1 = 0{,}04\\text{ Wb}$. Độ lớn suất điện động cảm ứng trong cuộn dây bằng bao nhiêu Vôn?',
        correctAnswer: '20',
        explanation: '$|e_c| = N \\left|\\frac{\\Delta\\Phi_1}{\\Delta t}\\right| = 100 \\cdot \\frac{0{,}04}{0{,}2} = 20\\text{ V}$.',
      },
    ],
  },
  {
    id: 'builtin_12_flux_3d_html',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch3_tutruong',
    lessonId: 'ch3_t3_camung',
    title: 'Mô phỏng 3D: Từ thông qua vòng dây kín (Φ = NBS cos α)',
    shortTitle: 'Từ thông 3D (Φ)',
    sourceKind: 'html_url',
    embedUrl: '/assets/aistudio/M__PH_NG_T__TH_NG_f5060952.html',
    formula: 'Φ = N · B · S · cos(α)',
    description:
      'Xoay khung hình 3D, điều chỉnh số vòng N, cảm ứng từ B, diện tích S và góc hợp bởi pháp tuyến với vectơ cảm ứng từ α để quan sát từ thông.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'f3d_q1',
        type: 'mcq',
        prompt:
          'Trong mô phỏng 3D Từ thông, khi mặt phẳng khung dây đặt SONG SONG với các đường sức từ $\\vec{B}$ (góc $\\alpha = (\\vec{n}, \\vec{B}) = 90^\\circ$), giá trị từ thông $\\Phi$ bằng:',
        options: ['0 Wb.', 'Giá trị cực đại $+NBS$.', '$-NBS$.', '$\\frac{1}{2}NBS$.'],
        correctOption: 0,
        explanation: 'Khi mặt phẳng khung dây song song đường sức từ thì pháp tuyến $\\vec{n} \\perp \\vec{B}$ ($\\alpha = 90^\\circ$), suy ra $\\cos 90^\\circ = 0 \\Rightarrow \\Phi = 0$.',
      },
      {
        id: 'f3d_q2',
        type: 'mcq',
        prompt:
          'Khi bật chế độ khung dây quay đều trong từ trường đều, đại lượng nào biến thiên điều hòa theo thời gian?',
        options: [
          'Từ thông $\\Phi$ và suất điện động cảm ứng $e$.',
          'Chỉ có diện tích $S$ thay đổi.',
          'Độ lớn cảm ứng từ $B$ của nam châm nguồn.',
          'Số vòng dây $N$.',
        ],
        correctOption: 0,
        explanation: 'Khung dây quay đều làm $\\alpha = \\omega t + \\varphi_0$, nên $\\Phi = NBS\\cos(\\omega t + \\varphi_0)$ và $e = \\omega NBS\\sin(\\omega t + \\varphi_0)$ biến thiên điều hòa.',
      },
      {
        id: 'f3d_q3',
        type: 'short_answer',
        prompt:
          'Khung dây $N = 10$ vòng, diện tích $S = 0{,}02\\text{ m}^2$, đặt trong từ trường $B = 0{,}5\\text{ T}$ với góc giữa pháp tuyến $\\vec{n}$ và $\\vec{B}$ là $\\alpha = 60^\\circ$. Tính độ lớn từ thông $\\Phi$ theo đơn vị Wb (VD: 0.05).',
        correctAnswer: '0.05',
        explanation: '$\\Phi = N B S \\cos 60^\\circ = 10 \\cdot 0{,}5 \\cdot 0{,}02 \\cdot 0{,}5 = 0{,}05\\text{ Wb}$.',
      },
      {
        id: 'f3d_q4',
        type: 'true_false',
        prompt: 'Xét tính đúng/sai về khái niệm từ thông $\\Phi$:',
        statements: [
          { text: 'Đơn vị của từ thông trong hệ SI là Weber (Wb), với $1\\text{ Wb} = 1\\text{ T}\\cdot\\text{m}^2$.', isTrue: true },
          { text: 'Từ thông là một đại lượng đại số (có thể dương, âm hoặc bằng 0 tuỳ thuộc góc $\\alpha$).', isTrue: true },
          { text: 'Khi đường sức từ xuyên vuông góc qua mặt phẳng khung dây thì $|\\Phi|$ đạt cực đại.', isTrue: true },
          { text: 'Tăng số vòng dây $N$ gấp đôi làm từ thông $\\Phi$ giảm đi một nửa.', isTrue: false },
        ],
        explanation: 'Từ thông qua khung dây có $N$ vòng là $\\Phi = N B S \\cos\\alpha$, tỉ lệ thuận với $N$.',
      },
    ],
  },

  // ============================================================================
  // KHỐI 12 · CHƯƠNG 4: VẬT LÍ HẠT NHÂN
  // ============================================================================
  {
    id: 'phet_12_rutherford_scattering',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch4_hatnhan',
    lessonId: 'ch4_t1_cautao',
    title: 'PhET: Tán xạ hạt Alpha Rutherford (Rutherford Scattering)',
    shortTitle: 'Tán xạ Rutherford (PhET)',
    sourceKind: 'phet',
    embedUrl:
      'https://phet.colorado.edu/sims/html/rutherford-scattering/latest/rutherford-scattering_vi.html',
    formula: 'R ≈ 1,2·10⁻¹⁵ · A^(1/3) m · Lực đẩy Coulomb hạt α (+2e)',
    description:
      'Bật nguồn phát hạt alpha ($^4_2\\text{He}$) bắn vào lá vàng mỏng ở hai chế độ: Mẫu nguyên tử Rutherford và Mẫu "bánh nhân nho" (Plum Pudding) để chứng minh sự tồn tại của hạt nhân mang điện dương.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_ruth_q1',
        type: 'mcq',
        prompt:
          'Bật súng bắn hạt alpha ở tab "Nguyên tử Rutherford" trong PhET, phần lớn các hạt alpha có quỹ đạo như thế nào?',
        options: [
          'Đi thẳng xuyên qua nguyên tử (hoặc lệch góc rất nhỏ), chỉ có tỉ lệ cực nhỏ hạt đi sát hạt nhân bị lệch góc lớn hay bật ngược lại.',
          'Tất cả 100% hạt alpha đều bị dội ngược trở lại.',
          'Các hạt alpha dừng lại ngay tại lớp vỏ electron.',
          'Các hạt alpha bị hút dính vào hạt nhân vàng.',
        ],
        correctOption: 0,
        explanation:
          'Nguyên tử có cấu tạo rỗng: hạt nhân tập trung gần như toàn bộ khối lượng và điện tích dương ở tâm kích thước rất nhỏ ($\sim 10^{-14}\\text{ m}$), nên đa số hạt alpha xuyên thẳng.',
      },
      {
        id: 'phet_ruth_q2',
        type: 'mcq',
        prompt:
          'Khi tăng số Proton của hạt nhân mục tiêu (từ 20 lên 79 - Vàng) và giảm năng lượng hạt alpha trong PhET, góc lệch của các hạt alpha bay gần hạt nhân sẽ:',
        options: [
          'Tăng lên mạnh hơn vì lực đẩy tĩnh điện Coulomb giữa hạt nhân (+Ze) và hạt alpha (+2e) lớn hơn.',
          'Giảm về 0 độ.',
          'Hạt alpha chuyển thành electron.',
          'Không hề thay đổi.',
        ],
        correctOption: 0,
        explanation:
          'Lực đẩy tĩnh điện $F = k\\frac{2Ze^2}{r^2}$ tăng khi điện tích hạt nhân $Z$ lớn, kết hợp với hạt alpha bay chậm (năng lượng nhỏ) nên bị bẻ lệch góc lớn hơn.',
      },
      {
        id: 'phet_ruth_q3',
        type: 'true_false',
        prompt: 'So sánh hai mô hình trong PhET "Tán xạ Rutherford":',
        statements: [
          {
            text: 'Ở tab "Mô hình bánh nhân nho" (Plum Pudding), tất cả hạt alpha đều đi thẳng không bị bật ngược vì điện tích dương trải đều khắp nguyên tử.',
            isTrue: true,
          },
          {
            text: 'Chính hiện tượng một số ít hạt alpha bị tán xạ góc lớn (> 90°) đã bác bỏ mô hình bánh nhân nho và dẫn tới mẫu hành tinh nguyên tử.',
            isTrue: true,
          },
          {
            text: 'Kích thước hạt nhân lớn gấp 10 000 lần kích thước nguyên tử.',
            isTrue: false,
          },
          {
            text: 'Hạt alpha mang điện tích dương $+2e$ (hạt nhân $^4_2\\text{He}$).',
            isTrue: true,
          },
        ],
        explanation: 'Ngược lại, đường kính nguyên tử ($\\sim 10^{-10}\\text{ m}$) lớn gấp khoảng $10\\,000$ lần đường kính hạt nhân ($\\sim 10^{-14}\\text{ m}$).',
      },
      {
        id: 'phet_ruth_q4',
        type: 'short_answer',
        prompt:
          'Tính bán kính gần đúng của hạt nhân vàng $^{197}_{79}\\text{Au}$ theo đơn vị femtômét ($\\text{fm} = 10^{-15}\\text{ m}$) với công thức $R = 1{,}2 \\cdot A^{1/3}\\text{ fm}$ (làm tròn 1 chữ số thập phân, VD: 7.0).',
        correctAnswer: '7.0',
        explanation: '$197^{1/3} \\approx 5{,}818 \\Rightarrow R \\approx 1{,}2 \\cdot 5{,}818 \\approx 6{,}98 \\approx 7{,}0\\text{ fm}$.',
      },
    ],
  },
  {
    id: 'phet_12_nuclear_decay',
    teacherId: 'system',
    grade: '12',
    chapterId: 'ch4_hatnhan',
    lessonId: 'ch4_t3_phongxa',
    title: 'PhET: Phóng xạ & Độ bền vững hạt nhân (Build a Nucleus)',
    shortTitle: 'Phóng xạ & Hạt nhân (PhET)',
    sourceKind: 'phet',
    embedUrl:
      'https://phet.colorado.edu/sims/html/build-a-nucleus/latest/build-a-nucleus_vi.html',
    formula: 'N(t) = N₀ · 2^(−t/T) · Phóng xạ α, β⁻, β⁺',
    description:
      'Thêm hoặc bớt các hạt Proton và Neutron để quan sát dải bền vững (Chart of Nuclides), kích hoạt phóng xạ $\\alpha$, $\\beta^-$, $\\beta^+$ và theo dõi chu kì bán rã $T_{1/2}$.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_nuc_q1',
        type: 'mcq',
        prompt:
          'Trong PhET "Tạo dựng hạt nhân" (tab Phóng xạ), khi một hạt nhân có quá nhiều Neutron so với số Proton (nằm phía trên dải bền vững), nó thường phóng xạ loại tia nào để tiến về vùng bền?',
        options: [
          'Phóng xạ $\\beta^-$ (biến đổi 1 neutron thành 1 proton và phát ra electron $e^-$ cùng phản neutrino).',
          'Phóng xạ $\\beta^+$ (phát ra positron).',
          'Chỉ hấp thụ thêm electron.',
          'Không bao giờ có thể phân rã.',
        ],
        correctOption: 0,
        explanation:
          'Hạt nhân thừa neutron thực hiện phân rã $\\beta^-$ ($n \\to p + e^- + \\bar{\\nu}_e$) để giảm $N$, tăng $Z$ về dải bền vững.',
      },
      {
        id: 'phet_nuc_q2',
        type: 'mcq',
        prompt:
          'Khi hạt nhân nặng thực hiện 1 lần phóng xạ $\\alpha$ ($^4_2\\text{He}$) trên bảng tuần hoàn hạt nhân trong mô phỏng, số khối $A$ và số hiệu nguyên tử $Z$ thay đổi thế nào?',
        options: [
          'Số hiệu $Z$ giảm $2$ và số khối $A$ giảm $4$.',
          'Số hiệu $Z$ tăng $1$, số khối $A$ không đổi.',
          'Số hiệu $Z$ giảm $1$, số khối $A$ không đổi.',
          'Cả $Z$ và $A$ đều không đổi.',
        ],
        correctOption: 0,
        explanation:
          '$^A_Z X \\to ^4_2\\text{He} + ^{A-4}_{Z-2}Y$, nên nguyên tử con lùi 2 ô trong bảng tuần hoàn và giảm 4 nucleon.',
      },
      {
        id: 'phet_nuc_q3',
        type: 'true_false',
        prompt: 'Quan sát tính chất phóng xạ và chu kì bán rã trong PhET:',
        statements: [
          {
            text: 'Quá trình phân rã phóng xạ mang tính ngẫu nhiên, tự phát và không phụ thuộc vào nhiệt độ hay áp suất ngoài.',
            isTrue: true,
          },
          {
            text: 'Sau thời gian bằng 1 chu kì bán rã $T$, một nửa số hạt nhân phóng xạ ban đầu đã phân rã.',
            isTrue: true,
          },
          {
            text: 'Hạt nhân có tỉ lệ $N/Z \\approx 1$ ở các nguyên tố nhẹ (như $^{12}_6\\text{C}$, $^{16}_8\\text{O}$) là hạt nhân bền vững.',
            isTrue: true,
          },
          {
            text: 'Sau 2 chu kì bán rã ($t = 2T$), toàn bộ 100% số hạt nhân phóng xạ đã biến mất hoàn toàn.',
            isTrue: false,
          },
        ],
        explanation: 'Sau $t = 2T$, số hạt nhân còn lại là $N = N_0 \\cdot 2^{-2} = 25\\%$ (vẫn chưa hết hoàn toàn).',
      },
      {
        id: 'phet_nuc_q4',
        type: 'short_answer',
        prompt:
          'Một mẫu đồng vị phóng xạ ban đầu có $N_0 = 8\\cdot 10^{12}$ hạt nhân, chu kì bán rã $T = 4\\text{ ngày}$. Sau $t = 12\\text{ ngày}$, còn lại bao nhiêu phần trăm (%) hạt nhân chưa phân rã (VD: 12.5)?',
        correctAnswer: '12.5',
        explanation: '$\\frac{N}{N_0} = 2^{-12/4} = 2^{-3} = \\frac{1}{8} = 12{,}5\\%$.',
      },
    ],
  },

  // ============================================================================
  // KHỐI 11 · CÂY CHƯƠNG TRÌNH VẬT LÍ 11
  // ============================================================================
  {
    id: 'phet_11_pendulum',
    teacherId: 'system',
    grade: '11',
    chapterId: 'vl11_ch1_daodong',
    lessonId: 'vl11_ch1_t2_nangluong_conlac',
    title: 'PhET: Con lắc đơn & Bảo toàn năng lượng (Pendulum Lab)',
    shortTitle: 'Con lắc đơn (PhET)',
    sourceKind: 'phet',
    embedUrl: 'https://phet.colorado.edu/sims/html/pendulum-lab/latest/pendulum-lab_vi.html',
    formula: 'T = 2π·√(l/g) · E = W_đ + W_t',
    description:
      'Thay đổi chiều dài dây $l$, khối lượng quả nặng $m$, gia tốc trọng trường $g$ và bật đồng hồ đo chu kì cùng đồ thị năng lượng.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_11_pend_q1',
        type: 'mcq',
        prompt:
          'Dùng đồng hồ đo chu kì (Period Timer) trong PhET Pendulum Lab, khi tăng khối lượng quả nặng $m$ từ $0{,}5\\text{ kg}$ lên $1{,}5\\text{ kg}$ (giữ nguyên $l, g$, góc nhỏ $10^\\circ$), chu kì $T$ sẽ:',
        options: [
          'Không thay đổi vì $T = 2\\pi\\sqrt{l/g}$ không phụ thuộc vào khối lượng $m$.',
          'Tăng gấp 3 lần.',
          'Giảm 3 lần.',
          'Tăng gấp $\\sqrt{3}$ lần.',
        ],
        correctOption: 0,
        explanation: 'Chu kì dao động nhỏ của con lắc đơn không phụ thuộc vào khối lượng vật nặng.',
      },
      {
        id: 'phet_11_pend_q2',
        type: 'mcq',
        prompt: 'Khi quả nặng đi qua vị trí cân bằng thấp nhất (không ma sát), trên đồ thị năng lượng cột nào đạt cực đại?',
        options: ['Động năng ($KE$) đạt cực đại, thế năng ($PE$) bằng 0.', 'Thế năng cực đại.', 'Nhiệt năng cực đại.', 'Cả động năng và thế năng đều bằng 0.'],
        correctOption: 0,
        explanation: 'Tại vị trí cân bằng, tốc độ lớn nhất nên động năng đạt cực đại bằng cơ năng.',
      },
      {
        id: 'phet_11_pend_q3',
        type: 'short_answer',
        prompt: 'Giữ nguyên $g$, tăng chiều dài dây $l$ gấp $4$ lần thì chu kì $T$ tăng gấp mấy lần?',
        correctAnswer: '2',
        explanation: '$T \\propto \\sqrt{l} \\Rightarrow \\sqrt{4} = 2$ lần.',
      },
      {
        id: 'phet_11_pend_q4',
        type: 'true_false',
        prompt: 'Quan sát biểu đồ năng lượng khi bật ma sát (Friction) trong PhET:',
        statements: [
          { text: 'Biên độ góc của con lắc giảm dần (dao động tắt dần).', isTrue: true },
          { text: 'Tổng cơ năng ($KE + PE$) giảm dần do chuyển hóa thành nhiệt năng.', isTrue: true },
          { text: 'Chu kì vẫn phụ thuộc chiều dài dây $l$ và gia tốc $g$.', isTrue: true },
          { text: 'Khi đưa con lắc lên Mặt Trăng ($g$ nhỏ hơn), chu kì dao động giảm xuống.', isTrue: false },
        ],
        explanation: '$g$ giảm thì $T = 2\\pi\\sqrt{l/g}$ TĂNG lên.',
      },
    ],
  },
  {
    id: 'phet_11_wave_on_string',
    teacherId: 'system',
    grade: '11',
    chapterId: 'vl11_ch2_song',
    lessonId: 'vl11_ch2_t1_daicuong_sdt',
    title: 'PhET: Sóng cơ trên dây & Sóng dừng (Wave on a String)',
    shortTitle: 'Sóng trên dây (PhET)',
    sourceKind: 'phet',
    embedUrl: 'https://phet.colorado.edu/sims/html/wave-on-a-string/latest/wave-on-a-string_vi.html',
    formula: 'λ = v / f = v · T',
    description:
      'Chọn chế độ Dao động (Oscillate), bật Thước đo & Đồng hồ bấm giờ, điều chỉnh Tần số $f$, Biên độ $A$, Lực căng dây và Đầu cố định/Tự do.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_11_w_q1',
        type: 'mcq',
        prompt: 'Trong PhET Sóng trên dây, khi tăng tần số $f$ lên gấp đôi và giữ nguyên lực căng dây (tốc độ truyền sóng $v$ không đổi), bước sóng $\\lambda$ sẽ:',
        options: ['Giảm đi một nửa.', 'Tăng gấp đôi.', 'Không thay đổi.', 'Tăng gấp 4 lần.'],
        correctOption: 0,
        explanation: '$\\lambda = v / f$, tốc độ $v$ chỉ phụ thuộc môi trường (lực căng dây) nên $f$ tăng gấp đôi thì $\\lambda$ giảm một nửa.',
      },
      {
        id: 'phet_11_w_q2',
        type: 'mcq',
        prompt: 'Chọn đầu bên phải là "Đầu cố định" (Fixed End) và tắt tắt dần (Damping = None), gửi một xung hướng lên. Khi phản xạ lại, xung sóng sẽ:',
        options: ['Bị đảo pha ngược lại (hướng xuống dưới).', 'Giữ nguyên hướng lên.', 'Biến mất hoàn toàn.', 'Tăng biên độ gấp 10 lần.'],
        correctOption: 0,
        explanation: 'Phản xạ tại vật cản cố định làm sóng phản xạ luôn ngược pha với sóng tới.',
      },
      {
        id: 'phet_11_w_q3',
        type: 'short_answer',
        prompt: 'Đo được bước sóng $\\lambda = 4\\text{ cm}$ khi tần số là $f = 1{,}5\\text{ Hz}$. Tốc độ truyền sóng trên dây bằng bao nhiêu $\\text{cm/s}$?',
        correctAnswer: '6',
        explanation: '$v = \\lambda f = 4 \\cdot 1{,}5 = 6\\text{ cm/s}$.',
      },
      {
        id: 'phet_11_w_q4',
        type: 'true_false',
        prompt: 'Quan sát các hạt màu xanh lá trên dây trong PhET Wave on a String:',
        statements: [
          { text: 'Các phần tử dây dao động lên xuống tại chỗ theo phương vuông góc với phương truyền sóng (sóng ngang).', isTrue: true },
          { text: 'Các phần tử dây không bị cuốn trôi dọc theo phương truyền sóng.', isTrue: true },
          { text: 'Tăng lực căng dây (Tension) làm tốc độ truyền sóng tăng lên.', isTrue: true },
          { text: 'Biên độ dao động càng lớn thì tốc độ truyền sóng càng nhanh.', isTrue: false },
        ],
        explanation: 'Tốc độ truyền sóng phụ thuộc vào tính chất đàn hồi/lực căng dây, không phụ thuộc biên độ.',
      },
    ],
  },
  {
    id: 'phet_11_capacitor',
    teacherId: 'system',
    grade: '11',
    chapterId: 'vl11_ch3_dientruong',
    lessonId: 'vl11_ch3_t2_tudien',
    title: 'PhET: Tụ điện & Năng lượng điện trường (Capacitor Lab: Basics)',
    shortTitle: 'Tụ điện cơ bản (PhET)',
    sourceKind: 'phet',
    embedUrl:
      'https://phet.colorado.edu/sims/html/capacitor-lab-basics/latest/capacitor-lab-basics_vi.html',
    formula: 'C = ε₀·S / d · Q = C·U · W = ½·C·U²',
    description:
      'Thay đổi diện tích bản tụ $S$, khoảng cách $d$ và hiệu điện thế nguồn $U$; dùng vôn kế đo điện áp và phóng điện qua bóng đèn.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_11_cap_q1',
        type: 'mcq',
        prompt: 'Trong PhET Tụ điện, khi tăng diện tích bản tụ $S$ và giảm khoảng cách hai bản $d$, điện dung $C$ của tụ điện thay đổi thế nào?',
        options: ['Tăng lên.', 'Giảm xuống.', 'Bằng 0.', 'Không thay đổi.'],
        correctOption: 0,
        explanation: '$C = \\frac{\\varepsilon_0 S}{d}$, nên $S$ tăng và $d$ giảm đều làm điện dung $C$ tăng.',
      },
      {
        id: 'phet_11_cap_q2',
        type: 'short_answer',
        prompt: 'Một tụ điện có điện dung $C = 2\\text{ pF}$ được tích điện dưới hiệu điện thế $U = 1{,}5\\text{ V}$. Điện tích $Q$ trên bản dương bằng bao nhiêu pC?',
        correctAnswer: '3',
        explanation: '$Q = C U = 2 \\cdot 1{,}5 = 3\\text{ pC}$.',
      },
      {
        id: 'phet_11_cap_q3',
        type: 'mcq',
        prompt: 'Khi chuyển khóa K để tụ đã tích điện nối vào bóng đèn, độ sáng của bóng đèn diễn biến ra sao?',
        options: ['Sáng bừng lên rồi tắt dần khi tụ phóng hết điện tích.', 'Sáng đều vĩnh viễn.', 'Không bao giờ sáng.', 'Đèn chỉ sáng khi tụ chưa tích điện.'],
        correctOption: 0,
        explanation: 'Năng lượng điện trường trong tụ chuyển hóa dần thành quang năng và nhiệt năng qua bóng đèn cho đến khi $U = 0$.',
      },
      {
        id: 'phet_11_cap_q4',
        type: 'true_false',
        prompt: 'Đánh giá các quan sát từ PhET Capacitor Lab:',
        statements: [
          { text: 'Khi giữ nguyên pin nối vào tụ ($U$ không đổi), tăng điện dung $C$ làm điện tích $Q$ trên bản tụ tăng.', isTrue: true },
          { text: 'Năng lượng dự trữ trong tụ điện tỉ lệ với bình phương hiệu điện thế ($W = \\frac{1}{2}CU^2$).', isTrue: true },
          { text: 'Các đường sức điện trường giữa hai bản tụ phẳng hướng từ bản âm sang bản dương.', isTrue: false },
          { text: 'Khi ngắt tụ khỏi nguồn, điện tích $Q$ trên bản tụ được bảo toàn.', isTrue: true },
        ],
        explanation: 'Đường sức điện trường luôn hướng từ bản tích điện dương sang bản tích điện âm.',
      },
    ],
  },
  {
    id: 'phet_11_ohms_law',
    teacherId: 'system',
    grade: '11',
    chapterId: 'vl11_ch4_dongdien',
    lessonId: 'vl11_ch4_t1_ohm_nhietdo',
    title: 'PhET: Định luật Ohm (Ohm’s Law)',
    shortTitle: 'Định luật Ohm (PhET)',
    sourceKind: 'phet',
    embedUrl: "https://phet.colorado.edu/sims/html/ohms-law/latest/ohms-law_vi.html",
    formula: 'I = U / R',
    description:
      'Kéo thanh trượt hiệu điện thế $U$ (V) và điện trở $R$ ($\\Omega$) để quan sát sự thay đổi kích thước chữ và cường độ dòng điện $I$ (mA).',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_11_ohm_q1',
        type: 'mcq',
        prompt: 'Giữ nguyên điện trở $R = 500\\ \\Omega$, tăng hiệu điện thế $U$ từ $3\\text{ V}$ lên $6\\text{ V}$, cường độ dòng điện $I$ thay đổi thế nào?',
        options: ['Tăng gấp đôi từ $6\\text{ mA}$ lên $12\\text{ mA}$.', 'Giảm một nửa.', 'Giữ nguyên $6\\text{ mA}$.', 'Tăng lên $3000\\text{ mA}$.'],
        correctOption: 0,
        explanation: '$I = U / R$ tỉ lệ thuận với $U$, nên $I = 6 / 500 = 0{,}012\\text{ A} = 12\\text{ mA}$.',
      },
      {
        id: 'phet_11_ohm_q2',
        type: 'short_answer',
        prompt: 'Khi đặt $U = 4{,}5\\text{ V}$ và $R = 300\\ \\Omega$, cường độ dòng điện $I$ hiển thị bằng bao nhiêu miliampe (mA)?',
        correctAnswer: '15',
        explanation: '$I = \\frac{4{,}5}{300} = 0{,}015\\text{ A} = 15\\text{ mA}$.',
      },
      {
        id: 'phet_11_ohm_q3',
        type: 'mcq',
        prompt: 'Nếu giữ $U$ không đổi và kéo tăng $R$, đại lượng $I$ thay đổi ra sao?',
        options: ['Giảm đi (tỉ lệ nghịch với $R$).', 'Tăng lên.', 'Không đổi.', 'Bằng $U \\cdot R$.'],
        correctOption: 0,
        explanation: 'Theo định luật Ohm, với $U$ không đổi thì $I$ tỉ lệ nghịch với $R$.',
      },
      {
        id: 'phet_11_ohm_q4',
        type: 'true_false',
        prompt: 'Kiểm chứng định luật Ohm qua mô phỏng PhET:',
        statements: [
          { text: 'Với đoạn mạch chỉ có điện trở $R$, cường độ dòng điện tỉ lệ thuận với hiệu điện thế $U$.', isTrue: true },
          { text: 'Công thức định luật Ohm là $I = \\frac{U}{R}$.', isTrue: true },
          { text: 'Nếu $U = 9\\text{ V}$ và $R = 900\\ \\Omega$ thì $I = 10\\text{ mA}$.', isTrue: true },
          { text: 'Tăng điện trở $R$ lên gấp 3 lần thì điện áp $U$ của nguồn pin tự động tăng gấp 3.', isTrue: false },
        ],
        explanation: 'Điện áp $U$ do nguồn cung cấp quyết định độc lập trên thanh trượt $U$, tăng $R$ chỉ làm giảm $I$.',
      },
    ],
  },

  // ============================================================================
  // KHỐI 10 · CÂY CHƯƠNG TRÌNH VẬT LÍ 10
  // ============================================================================
  {
    id: 'phet_10_projectile_motion',
    teacherId: 'system',
    grade: '10',
    chapterId: 'vl10_ch2_donghoc',
    lessonId: 'vl10_ch2_t3_roitudo_nem',
    title: 'PhET: Chuyển động ném ngang & Ném xiên (Projectile Motion)',
    shortTitle: 'Chuyển động ném (PhET)',
    sourceKind: 'phet',
    embedUrl: 'https://phet.colorado.edu/sims/html/projectile-motion/latest/projectile-motion_vi.html',
    formula: 'L = v₀² · sin(2α) / g · y = h − ½gt²',
    description:
      'Điều chỉnh góc bắn, tốc độ ban đầu $v_0$, độ cao bệ phóng $h$ và dùng thước đo tầm xa tại điểm rơi để khảo sát quỹ đạo parabol.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_10_pm_q1',
        type: 'mcq',
        prompt: 'Khi bắn từ mặt đất ($h = 0$) và bỏ qua lực cản không khí trong PhET, tầm xa cực đại đạt được ở góc bắn nào?',
        options: ['$45^\\circ$.', '$30^\\circ$.', '$60^\\circ$.', '$90^\\circ$.'],
        correctOption: 0,
        explanation: 'Vì $L = \\frac{v_0^2 \\sin(2\\alpha)}{g}$ đạt cực đại khi $\\sin(2\\alpha) = 1 \\Rightarrow \\alpha = 45^\\circ$.',
      },
      {
        id: 'phet_10_pm_q2',
        type: 'mcq',
        prompt: 'Nếu tắt lực cản không khí và đổi vật bắn từ quả bí ngô sang chiếc ô tô nặng hơn nhiều ở cùng $v_0, \\alpha$, quỹ đạo rơi sẽ:',
        options: ['Giống hệt nhau (không phụ thuộc khối lượng).', 'Ô tô rơi gần hơn.', 'Ô tô bay xa gấp đôi.', 'Ô tô bay thẳng đứng.'],
        correctOption: 0,
        explanation: 'Khi bỏ qua sức cản không khí, mọi vật đều chịu chung gia tốc rơi tự do $\\vec{g}$ nên quỹ đạo không phụ thuộc khối lượng.',
      },
      {
        id: 'phet_10_pm_q3',
        type: 'short_answer',
        prompt: 'Bắn ngang từ độ cao $h = 20\\text{ m}$ với $v_0 = 15\\text{ m/s}$, lấy $g = 10\\text{ m/s}^2$. Tầm bay xa $L$ đạt bao nhiêu mét?',
        correctAnswer: '30',
        explanation: '$t = \\sqrt{\\frac{2h}{g}} = \\sqrt{\\frac{40}{10}} = 2\\text{ s} \\Rightarrow L = v_0 t = 15 \\cdot 2 = 30\\text{ m}$.',
      },
      {
        id: 'phet_10_pm_q4',
        type: 'true_false',
        prompt: 'Từ bảng thông số tại điểm cao nhất của quỹ đạo ném xiên trong PhET:',
        statements: [
          { text: 'Quỹ đạo chuyển động ném (không cản) là đường parabol.', isTrue: true },
          { text: 'Tại điểm cao nhất, thành phần vận tốc theo phương thẳng đứng $v_y = 0$.', isTrue: true },
          { text: 'Thành phần vận tốc theo phương ngang $v_x$ luôn không đổi trong suốt quá trình bay (không cản).', isTrue: true },
          { text: 'Khi bật lực cản không khí, tầm bay xa sẽ tăng lên.', isTrue: false },
        ],
        explanation: 'Lực cản không khí làm tiêu hao động năng nên tầm bay xa giảm đi.',
      },
    ],
  },
  {
    id: 'phet_10_forces_motion',
    teacherId: 'system',
    grade: '10',
    chapterId: 'vl10_ch3_dongluchoc',
    lessonId: 'vl10_ch3_t1_newton',
    title: 'PhET: Lực & Ba định luật Newton (Forces and Motion: Basics)',
    shortTitle: 'Lực & Định luật Newton (PhET)',
    sourceKind: 'phet',
    embedUrl:
      'https://phet.colorado.edu/sims/html/forces-and-motion-basics/latest/forces-and-motion-basics_vi.html',
    formula: 'F_hợp lực = m · a',
    description:
      'Khám phá kéo co tổng hợp lực, thay đổi khối lượng và ma sát để kiểm chứng Định luật I, II, III Newton và đồng hồ đo gia tốc.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_10_fm_q1',
        type: 'mcq',
        prompt: 'Ở tab "Gia tốc" với lực ma sát = 0, tác dụng lực đẩy $F = 100\\text{ N}$ lên thùng gỗ khối lượng $m = 50\\text{ kg}$. Gia tốc hiển thị là:',
        options: ['$2\\text{ m/s}^2$.', '$0{,}5\\text{ m/s}^2$.', '$5000\\text{ m/s}^2$.', '$0\\text{ m/s}^2$.'],
        correctOption: 0,
        explanation: '$a = F / m = 100 / 50 = 2\\text{ m/s}^2$.',
      },
      {
        id: 'phet_10_fm_q2',
        type: 'short_answer',
        prompt: 'Nếu đặt thêm vật nặng lên thành tổng khối lượng $m = 100\\text{ kg}$ và tác dụng lực $F = 250\\text{ N}$ (không ma sát), gia tốc $a$ bằng bao nhiêu $\\text{m/s}^2$?',
        correctAnswer: '2.5',
        explanation: '$a = 250 / 100 = 2{,}5\\text{ m/s}^2$.',
      },
      {
        id: 'phet_10_fm_q3',
        type: 'mcq',
        prompt: 'Khi bật lực kéo cân bằng nhau ở hai bên trong trò chơi Kéo co, xe goòng đang đứng yên sẽ:',
        options: ['Tiếp tục đứng yên vì hợp lực bằng 0 (Định luật I Newton).', 'Chạy nhanh dần về bên trái.', 'Chạy nhanh dần về bên phải.', 'Nhảy lên trên.'],
        correctOption: 0,
        explanation: 'Hợp lực bằng 0 thì vật đang đứng yên tiếp tục đứng yên.',
      },
      {
        id: 'phet_10_fm_q4',
        type: 'true_false',
        prompt: 'Kiểm chứng ma sát và định luật II Newton trong PhET:',
        statements: [
          { text: 'Khi bỏ lực đẩy và ma sát = 0, vật đang chuyển động sẽ chuyển động thẳng đều mãi mãi.', isTrue: true },
          { text: 'Gia tốc cùng hướng với hợp lực tác dụng lên vật.', isTrue: true },
          { text: 'Tăng khối lượng vật mà giữ nguyên lực đẩy thì gia tốc giảm xuống.', isTrue: true },
          { text: 'Lực ma sát luôn cùng chiều với chiều chuyển động của vật.', isTrue: false },
        ],
        explanation: 'Lực ma sát trượt luôn ngược chiều chuyển động tương đối.',
      },
    ],
  },
  {
    id: 'phet_10_energy_skate',
    teacherId: 'system',
    grade: '10',
    chapterId: 'vl10_ch4_nangluong',
    lessonId: 'vl10_ch4_t2_conang',
    title: 'PhET: Bảo toàn Cơ năng (Energy Skate Park: Basics)',
    shortTitle: 'Bảo toàn cơ năng (PhET)',
    sourceKind: 'phet',
    embedUrl:
      'https://phet.colorado.edu/sims/html/energy-skate-park-basics/latest/energy-skate-park-basics_vi.html',
    formula: 'W = W_đ + W_t = ½mv² + mgh = const',
    description:
      'Thả ván trượt trên đường ray chữ U, bật biểu đồ cột năng lượng và đồng hồ đo tốc độ để so sánh chuyển hóa giữa Động năng, Thế năng và Nhiệt năng.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_10_es_q1',
        type: 'mcq',
        prompt: 'Khi ma sát bằng 0, thả ván trượt từ độ cao $6\\text{ m}$ bên trái máng chữ U, độ cao cực đại đạt được bên phải là:',
        options: ['$6\\text{ m}$ (bảo toàn cơ năng).', '$3\\text{ m}$.', '$12\\text{ m}$.', '$0\\text{ m}$.'],
        correctOption: 0,
        explanation: 'Không có ma sát nên cơ năng được bảo toàn, thế năng cực đại ở hai bên bằng nhau nên độ cao cực đại vẫn là $6\\text{ m}$.',
      },
      {
        id: 'phet_10_es_q2',
        type: 'short_answer',
        prompt: 'Thả không vận tốc đầu từ độ cao $h = 5\\text{ m}$ (ma sát = 0, $g = 10\\text{ m/s}^2$). Tốc độ ván trượt tại đáy máng ($h = 0$) bằng bao nhiêu $\\text{m/s}$?',
        correctAnswer: '10',
        explanation: '$v = \\sqrt{2gh} = \\sqrt{2\\cdot 10\\cdot 5} = 10\\text{ m/s}$.',
      },
      {
        id: 'phet_10_es_q3',
        type: 'mcq',
        prompt: 'Khi kéo thanh ma sát (Friction) sang mức Lớn, đại lượng nào tăng dần cho đến khi ván trượt dừng lại ở đáy?',
        options: ['Nhiệt năng (Thermal).', 'Tổng cơ năng.', 'Thế năng cực đại.', 'Gia tốc trọng trường.'],
        correctOption: 0,
        explanation: 'Lực ma sát sinh công cản chuyển cơ năng thành nhiệt năng.',
      },
      {
        id: 'phet_10_es_q4',
        type: 'true_false',
        prompt: 'Đọc biểu đồ tròn/cột năng lượng trong PhET Energy Skate Park:',
        statements: [
          { text: 'Tổng năng lượng toàn phần (Total) luôn giữ nguyên không đổi.', isTrue: true },
          { text: 'Khi đi xuống dốc, thế năng giảm dần còn động năng tăng dần.', isTrue: true },
          { text: 'Tăng khối lượng người trượt gấp đôi (không ma sát) không làm thay đổi tốc độ ở đáy dốc.', isTrue: true },
          { text: 'Ở điểm cao nhất bên kia máng, động năng đạt giá trị lớn nhất.', isTrue: false },
        ],
        explanation: 'Ở điểm cao nhất thì vận tốc bằng 0 nên động năng bằng 0, thế năng cực đại.',
      },
    ],
  },
  {
    id: 'phet_10_collision',
    teacherId: 'system',
    grade: '10',
    chapterId: 'vl10_ch5_dongluong',
    lessonId: 'vl10_ch5_t1_baotoan',
    title: 'PhET: Va chạm đàn hồi & Va chạm mềm (Collision Lab)',
    shortTitle: 'Va chạm & Động lượng (PhET)',
    sourceKind: 'phet',
    embedUrl: 'https://phet.colorado.edu/sims/html/collision-lab/latest/collision-lab_vi.html',
    formula: 'p_trước = p_sau · m₁v₁ + m₂v₂ = const',
    description:
      'Điều chỉnh độ đàn hồi (Elasticity từ 0% đến 100%), khối lượng và vận tốc hai viên bi để kiểm chứng Định luật bảo toàn động lượng.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_10_col_q1',
        type: 'mcq',
        prompt: 'Khi chỉnh Elasticity = 0% (va chạm hoàn toàn mềm) giữa hai viên bi, sau va chạm chúng chuyển động thế nào?',
        options: ['Dính liền vào nhau và chuyển động với cùng một vận tốc.', 'Bật ngược lại rất nhanh.', 'Một viên dừng vĩnh viễn.', 'Tổng động lượng bằng 0 luôn.'],
        correctOption: 0,
        explanation: 'Va chạm mềm hai vật nhập làm một chuyển động cùng vận tốc $\\vec{v} = \\frac{m_1\\vec{v}_1 + m_2\\vec{v}_2}{m_1 + m_2}$.',
      },
      {
        id: 'phet_10_col_q2',
        type: 'short_answer',
        prompt: 'Viên bi 1 ($m_1 = 2\\text{ kg}$, $v_1 = 3\\text{ m/s}$) va chạm mềm vào bi 2 ($m_2 = 1\\text{ kg}$) đang đứng yên. Vận tốc chung sau va chạm bằng bao nhiêu $\\text{m/s}$?',
        correctAnswer: '2',
        explanation: '$v = \\frac{2\\cdot 3 + 0}{2 + 1} = 2\\text{ m/s}$.',
      },
      {
        id: 'phet_10_col_q3',
        type: 'mcq',
        prompt: 'Với hai bi khối lượng bằng nhau ($m_1 = m_2$), bi 2 đứng yên và va chạm hoàn toàn đàn hồi (100%), sau va chạm:',
        options: ['Bi 1 dừng lại và truyền toàn bộ vận tốc cho bi 2.', 'Cả hai dính vào nhau.', 'Bi 1 chạy nhanh gấp đôi.', 'Bi 2 vẫn đứng yên.'],
        correctOption: 0,
        explanation: 'Hai vật khối lượng bằng nhau va chạm đàn hồi xuyên tâm sẽ trao đổi vận tốc cho nhau.',
      },
      {
        id: 'phet_10_col_q4',
        type: 'true_false',
        prompt: 'Nhận xét về động lượng và động năng khi va chạm trong PhET:',
        statements: [
          { text: 'Tổng vectơ động lượng của hệ cô lập luôn bảo toàn ở mọi mức đàn hồi (từ 0% đến 100%).', isTrue: true },
          { text: 'Động năng của hệ chỉ bảo toàn khi va chạm hoàn toàn đàn hồi (100%).', isTrue: true },
          { text: 'Động lượng là đại lượng vectơ $\\vec{p} = m\\vec{v}$.', isTrue: true },
          { text: 'Khi va chạm mềm (0%), động năng hệ tăng lên.', isTrue: false },
        ],
        explanation: 'Va chạm mềm làm tiêu hao một phần động năng thành nhiệt/biến dạng.',
      },
    ],
  },
  {
    id: 'phet_10_hookes_law',
    teacherId: 'system',
    grade: '10',
    chapterId: 'vl10_ch6_trondeu_chatluu',
    lessonId: 'vl10_ch6_t2_biendang_chatluu',
    title: 'PhET: Định luật Hooke & Lực đàn hồi (Hooke’s Law)',
    shortTitle: 'Định luật Hooke (PhET)',
    sourceKind: 'phet',
    embedUrl: 'https://phet.colorado.edu/sims/html/hookes-law/latest/hookes-law_vi.html',
    formula: 'F_đh = k · |Δl| · W_t = ½k·(Δl)²',
    description:
      'Thay đổi độ cứng lò xo $k$ (N/m) và lực kéo $F$ (N) để quan sát độ biến dạng $\\Delta l$, lực phục hồi và thế năng đàn hồi.',
    xpReward: 30,
    isPublished: true,
    isBuiltin: true,
    questions: [
      {
        id: 'phet_10_hk_q1',
        type: 'mcq',
        prompt: 'Đặt độ cứng lò xo $k = 200\\text{ N/m}$ và kéo với lực $F = 100\\text{ N}$ trong PhET Hooke’s Law, độ giãn lò xo bằng:',
        options: ['$0{,}5\\text{ m}$.', '$2\\text{ m}$.', '$20\\,000\\text{ m}$.', '$0{,}2\\text{ m}$.'],
        correctOption: 0,
        explanation: '$\\Delta l = F / k = 100 / 200 = 0{,}5\\text{ m}$.',
      },
      {
        id: 'phet_10_hk_q2',
        type: 'short_answer',
        prompt: 'Lò xo có độ cứng $k = 400\\text{ N/m}$ bị nén một đoạn $\\Delta l = 0{,}25\\text{ m}$. Độ lớn lực đàn hồi bằng bao nhiêu Newton?',
        correctAnswer: '100',
        explanation: '$F = k |\\Delta l| = 400 \\cdot 0{,}25 = 100\\text{ N}$.',
      },
      {
        id: 'phet_10_hk_q3',
        type: 'mcq',
        prompt: 'Trong tab Hệ 2 lò xo nối tiếp hoặc song song, nếu ghép song song hai lò xo có cùng $k = 200\\text{ N/m}$ thì độ cứng tương đương bằng:',
        options: ['$400\\text{ N/m}$.', '$100\\text{ N/m}$.', '$200\\text{ N/m}$.', '$50\\text{ N/m}$.'],
        correctOption: 0,
        explanation: 'Ghép song song: $k_{\\text{tđ}} = k_1 + k_2 = 400\\text{ N/m}$.',
      },
      {
        id: 'phet_10_hk_q4',
        type: 'true_false',
        prompt: 'Đánh giá nhận định từ PhET Hooke’s Law:',
        statements: [
          { text: 'Trong giới hạn đàn hồi, độ lớn lực đàn hồi tỉ lệ thuận với độ biến dạng.', isTrue: true },
          { text: 'Vectơ lực đàn hồi luôn ngược hướng với chiều biến dạng của lò xo.', isTrue: true },
          { text: 'Khi ghép hai lò xo nối tiếp nhau, hệ lò xo trở nên mềm hơn ($k_{\\text{tđ}}$ nhỏ hơn từng lò xo).', isTrue: true },
          { text: 'Lò xo bị nén không có thế năng đàn hồi.', isTrue: false },
        ],
        explanation: 'Cả khi giãn hay nén đều tích trữ thế năng đàn hồi $W_t = \\frac{1}{2}k(\\Delta l)^2 > 0$.',
      },
    ],
  },
];

export function buildCurriculumTreeForGrade(
  grade: GradeKey,
  dynamicLabs: VirtualLabDoc[] = []
): CurriculumChapterNode[] {
  const pack = GRADE_CURRICULUM_PACKS[grade];
  const builtinForGrade = BUILTIN_CURRICULUM_LABS.filter((l) => l.grade === grade);

  // Merge teacher overrides & custom labs cleanly
  const overrideMap = new Map<string, VirtualLabDoc>();
  const extraDynamicLabs: CurriculumLabNode[] = [];

  dynamicLabs.forEach((docItem) => {
    if (docItem.grade !== grade) return;
    if (docItem.overrideTargetId) {
      overrideMap.set(docItem.overrideTargetId, docItem);
    } else {
      extraDynamicLabs.push({
        ...docItem,
        isBuiltin: false,
      });
    }
  });

  const mergedBuiltins: CurriculumLabNode[] = builtinForGrade.map((builtin) => {
    const ovr = overrideMap.get(builtin.id);
    if (!ovr) return builtin;
    return {
      ...builtin,
      ...ovr,
      id: builtin.id,
      overrideTargetId: builtin.id,
      isBuiltin: true,
    };
  });

  const allLabs = [...mergedBuiltins, ...extraDynamicLabs];

  return pack.chapters.map((ch) => ({
    id: ch.id,
    code: ch.code,
    title: ch.title,
    subtitle: ch.subtitle,
    lessons: ch.topics.map((topic) => ({
      id: topic.id,
      order: topic.order,
      title: topic.title,
      summary: topic.summary,
      labs: allLabs.filter((lab) => lab.chapterId === ch.id && lab.lessonId === topic.id),
    })),
  }));
}

export function sanitizeWorksheetQuestions(
  rawList: Partial<LabWorksheetQuestion>[] | undefined | null
): LabWorksheetQuestion[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.slice(0, 10).map((q, idx) => {
    const type: LabWorksheetQuestion['type'] =
      q?.type === 'true_false' || q?.type === 'short_answer' ? q.type : 'mcq';
    const base: LabWorksheetQuestion = {
      id: String(q?.id || `lq_${Date.now().toString(36)}_${idx + 1}`).slice(0, 64),
      type,
      prompt: String(q?.prompt || `Câu hỏi thực hành ${idx + 1}`).trim().slice(0, 2000),
      explanation: String(q?.explanation || '').trim().slice(0, 2000),
    };
    if (type === 'mcq') {
      const opts = Array.isArray(q?.options)
        ? q.options.slice(0, 4).map((o) => String(o || '').trim().slice(0, 500))
        : [];
      while (opts.length < 4) opts.push(`Phương án ${'ABCD'[opts.length]}`);
      base.options = opts;
      base.correctOption =
        typeof q?.correctOption === 'number'
          ? Math.min(Math.max(Math.round(q.correctOption), 0), 3)
          : 0;
    } else if (type === 'true_false') {
      const sts = Array.isArray(q?.statements)
        ? q.statements.slice(0, 4).map((st, sIdx) => ({
            text: String(st?.text || `Mệnh đề ${'abcd'[sIdx]}`).trim().slice(0, 500),
            isTrue: Boolean(st?.isTrue),
          }))
        : [];
      while (sts.length < 4) {
        sts.push({ text: `Mệnh đề ${'abcd'[sts.length]}`, isTrue: false });
      }
      base.statements = sts;
    } else {
      base.correctAnswer = String(q?.correctAnswer || '').trim().slice(0, 80);
    }
    return base;
  });
}
