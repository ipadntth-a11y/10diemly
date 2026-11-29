import type { ReferenceMaterial } from '../types';
import {
  createReferenceMaterialsChunked,
  type CreateReferenceMaterialInput,
} from '../services/referenceBankService';
import { VAT_LI_12_EXPERIMENT_QUESTIONS } from './vatLi12ExperimentBank';

export const VAT_LI_12_TAP_1_SOURCE_FILE =
  'Nắm trọn kiến thức Vật lí 12 Tập 1 - Thầy Đỗ Ngọc Hà.pdf';

export const VAT_LI_12_TAP_1_PDF_URL =
  '/assets/aistudio/EBOOK_N_M_TR_N_KI_N_TH_C_M_N_V_T_L__12_SGK_M_I_T_P_1_V_T_L__NHI_T_V__KH__L__T__NG__TH_Y____NG_C_H__2_92a3a094.pdf';

export type ReferencePackDraft = Omit<CreateReferenceMaterialInput, 'teacherId'>;

export const VAT_LI_12_TAP_1_PACKS: ReferencePackDraft[] = [
  // ================= CHƯƠNG 1: VẬT LÍ NHIỆT =================
  {
    title: 'VL12 - Chương 1 - Chủ đề 1: Mô hình động học phân tử về cấu tạo chất',
    subject: 'Vật lí',
    topic: 'Mô hình động học phân tử, hằng số Avogadro, chuyển động Brown, tương tác phân tử',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Mô hình động học phân tử về cấu tạo chất:
- Các chất được cấu tạo từ các hạt riêng biệt gọi là phân tử (đường kính cỡ $10^{-10}\\text{ m}$).
- Các phân tử chuyển động hỗn loạn không ngừng; nhiệt độ càng cao, tốc độ trung bình của phân tử càng lớn (chuyển động nhiệt).
- Giữa các phân tử có đồng thời lực hút $F_h$ và lực đẩy $F_d$.

2. Hằng số Avogadro ($N_A = 6,02\\cdot 10^{23}\\text{ mol}^{-1}$):
$$n = \\frac{N}{N_A} = \\frac{m}{M} = \\frac{V}{V_m}$$
- Khối lượng 1 phân tử: $m_0 = \\frac{M}{N_A}$.
- Thể tích trung bình mỗi phân tử chiếm chỗ: $V_0 = \\frac{V_m}{N_A} = \\frac{M}{\\rho N_A}$ (khoảng cách trung bình giữa các phân tử khí $a \\approx \\sqrt[3]{V_0}$).

3. Khuếch tán và chuyển động Brown:
- Chuyển động Brown là chuyển động hỗn loạn không ngừng của các hạt nhỏ lơ lửng (hạt phấn hoa trong nước, hạt khói trong không khí) do va chạm không cân bằng từ các phân tử môi trường. Nhiệt độ càng cao, chuyển động Brown càng mạnh.
- Lưu ý: Đường gấp khúc nối vị trí hạt Brown ở các thời điểm rời rạc không phải là quỹ đạo chuyển động của hạt.

4. Tương tác phân tử & Cấu trúc 3 thể:
- Khi $r = r_0$: $|F_d| = |F_h|$, hợp lực $F = 0$. Khi $r < r_0$: lực đẩy mạnh hơn lực hút ($F$ là lực đẩy). Khi $r > r_0$: lực hút mạnh hơn lực đẩy ($F$ là lực hút). Khi $r$ tăng thì cả $|F_d|$ và $|F_h|$ đều giảm ($|F_d|$ giảm nhanh hơn).
- Chất rắn (kết tinh có mạng tinh thể & nhiệt độ nóng chảy xác định; vô định hình không có cấu trúc tinh thể): hình dạng và thể tích xác định.
- Chất lỏng: có thể tích xác định, hình dạng phụ thuộc bình chứa; vị trí cân bằng của phân tử có thể dịch chuyển. (Đặc biệt: nước đá có $\\rho_{\\text{đá}} < \\rho_{\\text{nước}}$).
- Chất khí: khoảng cách phân tử rất lớn, lực tương tác rất yếu, chuyển động hỗn loạn, chiếm toàn bộ bình chứa.`,
    items: [
      {
        id: 'vl12_c1_cd1_q1',
        type: 'mcq',
        topicTag: 'Hằng số Avogadro',
        difficulty: 'nhan_biet',
        prompt: 'Hằng số Avogadro là số phân tử có trong',
        options: [
          '$1\\text{ m}^3$ của một chất bất kì.',
          '$1\\text{ mol}$ của một chất bất kì.',
          '$1\\text{ kg}$ của một chất bất kì.',
          '$1\\text{ g}$ của một chất bất kì.',
        ],
        correctOption: 1,
        explanation:
          'Theo định nghĩa, $1\\text{ mol}$ chất bất kì đều chứa $N_A = 6,02\\cdot 10^{23}$ phân tử (nguyên tử). Chọn B.',
      },
      {
        id: 'vl12_c1_cd1_q2',
        type: 'mcq',
        topicTag: 'Hằng số Avogadro',
        difficulty: 'thong_hieu',
        prompt:
          'Khối lượng mol của vàng là $179\\text{ g/mol}$. Lấy $N_A = 6,02\\cdot 10^{23}\\text{ mol}^{-1}$. Số nguyên tử có trong mẫu vàng nặng $2,5\\text{ g}$ là',
        options: [
          '$3,426\\cdot 10^{23}$.',
          '$8,407\\cdot 10^{21}$.',
          '$4,310\\cdot 10^{25}$.',
          '$5,017\\cdot 10^{23}$.',
        ],
        correctOption: 1,
        explanation:
          '$N = \\frac{m}{M}N_A = \\frac{2,5 \\times 6,02\\cdot 10^{23}}{179} \\approx 8,407\\cdot 10^{21}$ nguyên tử. Chọn B.',
      },
      {
        id: 'vl12_c1_cd1_q3',
        type: 'mcq',
        topicTag: 'Hằng số Avogadro',
        difficulty: 'thong_hieu',
        prompt:
          'Lấy $N_A = 6,02\\cdot 10^{23}\\text{ mol}^{-1}$. Biết nước có khối lượng mol là $18\\text{ g/mol}$ và khối lượng riêng là $1\\text{ g/cm}^3$. Trong cốc nước thể tích $270\\text{ cm}^3$ đầy nước có chứa khoảng bao nhiêu phân tử nước?',
        options: [
          '$2,06\\cdot 10^{24}$.',
          '$4,01\\cdot 10^{22}$.',
          '$9,03\\cdot 10^{24}$.',
          '$6,05\\cdot 10^{22}$.',
        ],
        correctOption: 2,
        explanation:
          '$N = \\frac{\\rho V}{M}N_A = \\frac{1 \\times 270}{18} \\times 6,02\\cdot 10^{23} = 9,03\\cdot 10^{24}$. Chọn C.',
      },
      {
        id: 'vl12_c1_cd1_q4',
        type: 'mcq',
        topicTag: 'Chuyển động phân tử',
        difficulty: 'nhan_biet',
        prompt: 'Hiện tượng nào sau đây không phải do chuyển động không ngừng của các phân tử gây ra?',
        options: [
          'Sự khuếch tán của mực trong nước.',
          'Chuyển động Brown của hạt phấn hoa trong nước.',
          'Sự tạo thành gió.',
          'Đường tan ở trong nước.',
        ],
        correctOption: 2,
        explanation:
          'Gió được tạo thành do sự chênh lệch áp suất giữa các khối không khí nóng và lạnh (chuyển động đối lưu vĩ mô), không phải chuyển động nhiệt của từng phân tử. Chọn C.',
      },
      {
        id: 'vl12_c1_cd1_q5',
        type: 'mcq',
        topicTag: 'Tương tác phân tử',
        difficulty: 'thong_hieu',
        prompt: 'Phát biểu nào sau đây đúng về lực hút phân tử và lực đẩy phân tử khi một vật bị kéo dãn?',
        options: [
          'Cả lực hút và lực đẩy đều mạnh hơn.',
          'Lực hút yếu đi và lực đẩy mạnh lên.',
          'Cả lực hút và lực đẩy đều yếu đi.',
          'Lực hút mạnh lên và lực đẩy yếu đi.',
        ],
        correctOption: 2,
        explanation:
          'Khi vật bị kéo dãn thì khoảng cách giữa các phân tử tăng lên, vì vậy cả độ lớn lực hút và độ lớn lực đẩy phân tử đều yếu đi (lực đẩy giảm nhanh hơn nên hợp lực có tác dụng hút). Chọn C.',
      },
      {
        id: 'vl12_c1_cd1_q6',
        type: 'mcq',
        topicTag: 'Cấu trúc chất rắn, lỏng, khí',
        difficulty: 'nhan_biet',
        prompt: 'Các chất nào sau đây đều là chất rắn kết tinh?',
        options: [
          'Thạch anh, muối ăn, đồng.',
          'Thạch anh, thủy tinh, đồng.',
          'Thạch anh, nhựa thông, đồng.',
          'Nhựa thông, nhựa đường, cao su.',
        ],
        correctOption: 0,
        explanation:
          'Thủy tinh, nhựa thông, nhựa đường, cao su là chất rắn vô định hình; thạch anh, muối ăn, đồng đều là chất rắn kết tinh. Chọn A.',
      },
      {
        id: 'vl12_c1_cd1_tf1',
        type: 'true_false',
        topicTag: 'Hằng số Avogadro',
        difficulty: 'van_dung',
        prompt:
          'Biết khối lượng của phân tử oxygen là $5,3\\cdot 10^{-26}\\text{ kg}$ và khối lượng riêng của oxygen ở điều kiện tiêu chuẩn là $1,43\\text{ kg/m}^3$. Lấy $N_A = 6,02\\cdot 10^{23}\\text{ mol}^{-1}$.',
        statements: [
          { text: 'Khối lượng mol của oxygen là $32\\text{ g/mol}$.', isTrue: true },
          { text: 'Số phân tử có trong $1\\text{ g}$ oxygen ở điều kiện tiêu chuẩn là $1,9\\cdot 10^{19}$.', isTrue: false },
          { text: 'Số phân tử có trong $1\\text{ cm}^3$ oxygen ở điều kiện tiêu chuẩn là $2,7\\cdot 10^{22}$.', isTrue: false },
          { text: 'Khoảng cách trung bình giữa các phân tử oxygen ở điều kiện tiêu chuẩn là $3,3\\cdot 10^{-9}\\text{ m}$.', isTrue: true },
        ],
        explanation:
          'a) $M = N_A m_0 \\approx 0,032\\text{ kg/mol} = 32\\text{ g/mol}$ (Đúng). b) Trong $1\\text{ g} = 10^{-3}\\text{ kg}$ có $N = \\frac{10^{-3}}{5,3\\cdot 10^{-26}} \\approx 1,9\\cdot 10^{22}$ phân tử (Sai). c) Trong $1\\text{ cm}^3 = 10^{-6}\\text{ m}^3$ có $N = \\frac{\\rho V}{m_0} \\approx 2,7\\cdot 10^{19}$ (Sai). d) $a = \\sqrt[3]{\\frac{m_0}{\\rho}} \\approx 3,3\\cdot 10^{-9}\\text{ m}$ (Đúng).',
      },
      {
        id: 'vl12_c1_cd1_sa1',
        type: 'short_answer',
        topicTag: 'Hằng số Avogadro',
        difficulty: 'van_dung',
        prompt:
          'Trong tinh thể caesium clorua ($\\text{CsCl}$), mỗi phân tử chiếm một hình lập phương cạnh $a = 4\\cdot 10^{-10}\\text{ m}$. Biết khối lượng mol của $\\text{CsCl}$ là $168\\text{ g/mol}$ và $N_A = 6,02\\cdot 10^{23}\\text{ mol}^{-1}$. Khối lượng riêng của $\\text{CsCl}$ là bao nhiêu $\\text{g/cm}^3$ (làm tròn đến một chữ số thập phân)?',
        correctAnswer: '4,4',
        explanation:
          '$\\rho = \\frac{M}{V_m} = \\frac{M}{a^3 N_A} = \\frac{168}{(4\\cdot 10^{-8})^3 \\times 6,02\\cdot 10^{23}} \\approx 4,4\\text{ g/cm}^3$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 1 - Chủ đề 2: Định luật I của nhiệt động lực học',
    subject: 'Vật lí',
    topic: 'Nội năng, động năng và thế năng phân tử, hai cách làm biến đổi nội năng, định luật I NĐLH',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Nội năng của vật ($U$, đơn vị $\\text{J}$):
- Nội năng là tổng động năng chuyển động nhiệt $\\overline{E}_d = \\frac{1}{2}m_0\\overline{v^2}$ và thế năng tương tác phân tử $E_t$ của tất cả các phân tử cấu tạo nên vật.
- Động năng trung bình phụ thuộc vào nhiệt độ; thế năng phân tử phụ thuộc vào khoảng cách giữa các phân tử (tức thể tích của vật). Vì vậy nội năng của vật phụ thuộc vào nhiệt độ $T$ và thể tích $V$.
- Khi $r = r_0$ thì $E_t = E_{t\\min}$ (thế năng cực tiểu).

2. Hai cách làm thay đổi nội năng:
- Thực hiện công (có sự chuyển hóa giữa cơ năng/điện năng và nội năng: nén khí, ma sát, mài dao...).
- Truyền nhiệt (sự truyền năng lượng nhiệt từ vật có nhiệt độ cao sang vật có nhiệt độ thấp).

3. Định luật I của nhiệt động lực học:
$$\\Delta U = A + Q$$
Quy ước dấu:
- $A > 0$: Hệ nhận công; $A < 0$: Hệ thực hiện công (khí giãn nở đẩy piston: $A = -p\\Delta V < 0$).
- $Q > 0$: Hệ nhận nhiệt lượng; $Q < 0$: Hệ truyền (tỏa) nhiệt lượng.`,
    items: [
      {
        id: 'vl12_c1_cd2_q1',
        type: 'mcq',
        topicTag: 'Nội năng',
        difficulty: 'nhan_biet',
        prompt: 'Nội năng của một vật là',
        options: [
          'tổng động năng của tất cả các phân tử cấu tạo nên vật.',
          'tổng thế năng của tất cả các phân tử cấu tạo nên vật.',
          'tổng động năng và thế năng của vật.',
          'tổng động năng và thế năng của tất cả các phân tử cấu tạo nên vật.',
        ],
        correctOption: 3,
        explanation:
          'Nội năng là tổng động năng chuyển động nhiệt và thế năng tương tác của tất cả các phân tử cấu tạo nên vật (không phải cơ năng vĩ mô của vật). Chọn D.',
      },
      {
        id: 'vl12_c1_cd2_q2',
        type: 'mcq',
        topicTag: 'Cách làm thay đổi nội năng',
        difficulty: 'nhan_biet',
        prompt:
          'Thực hiện công và truyền nhiệt là hai cách làm thay đổi nội năng của vật. Quá trình nào dưới đây nội năng của vật thay đổi do thực hiện công?',
        options: [
          'Nồi nước nóng dần trên ngọn lửa.',
          'Khí bị nén trong xilanh động cơ diesel.',
          'Làm nóng các vật dưới ánh nắng.',
          'Sắt nóng được thả vào nước để giảm nhiệt độ.',
        ],
        correctOption: 1,
        explanation:
          'Nén khí trong xilanh động cơ diesel là quá trình piston thực hiện công cơ học làm tăng nội năng và nhiệt độ của khí. Các trường hợp còn lại là truyền nhiệt. Chọn B.',
      },
      {
        id: 'vl12_c1_cd2_q3',
        type: 'mcq',
        topicTag: 'Định luật I NĐLH',
        difficulty: 'thong_hieu',
        prompt:
          'Trong một quá trình nén khí thì khí nhận công $800\\text{ J}$ đồng thời khí tỏa nhiệt lượng $200\\text{ J}$. Nội năng của khí',
        options: [
          'giảm đi $600\\text{ J}$.',
          'tăng thêm $600\\text{ J}$.',
          'giảm đi $1000\\text{ J}$.',
          'tăng thêm $1000\\text{ J}$.',
        ],
        correctOption: 1,
        explanation:
          'Khí nhận công $A = +800\\text{ J}$, tỏa nhiệt $Q = -200\\text{ J}$. Theo định luật I NĐLH: $\\Delta U = A + Q = 800 - 200 = +600\\text{ J}$, tức nội năng tăng thêm $600\\text{ J}$. Chọn B.',
      },
      {
        id: 'vl12_c1_cd2_q4',
        type: 'mcq',
        topicTag: 'Định luật I NĐLH',
        difficulty: 'thong_hieu',
        prompt:
          'Chất khí tỏa nhiệt lượng $400\\text{ J}$ và nội năng tăng thêm $600\\text{ J}$. Chất khí này đã',
        options: [
          'nhận công $1000\\text{ J}$.',
          'nhận công $200\\text{ J}$.',
          'thực hiện công $200\\text{ J}$.',
          'thực hiện công $1000\\text{ J}$.',
        ],
        correctOption: 0,
        explanation:
          '$Q = -400\\text{ J}$, $\\Delta U = +600\\text{ J} \\Rightarrow A = \\Delta U - Q = 600 - (-400) = +1000\\text{ J} > 0$, nên khí nhận công $1000\\text{ J}$. Chọn A.',
      },
      {
        id: 'vl12_c1_cd2_q5',
        type: 'mcq',
        topicTag: 'Định luật I NĐLH',
        difficulty: 'thong_hieu',
        prompt:
          'Cung cấp nhiệt lượng $40\\text{ J}$ cho một lượng khí trong một xilanh đặt nằm ngang đồng thời nhấn piston với lực không đổi $40\\text{ N}$ để nén khí, piston chuyển động một đoạn $25\\text{ cm}$. Nội năng của lượng khí của quá trình này',
        options: [
          'tăng thêm $50\\text{ J}$.',
          'tăng thêm $30\\text{ J}$.',
          'giảm đi $50\\text{ J}$.',
          'giảm đi $30\\text{ J}$.',
        ],
        correctOption: 0,
        explanation:
          'Khí nhận công $A = F\\cdot d = 40\\times 0,25 = 10\\text{ J}$ và nhận nhiệt $Q = 40\\text{ J} \\Rightarrow \\Delta U = A + Q = 10 + 40 = 50\\text{ J} > 0$. Chọn A.',
      },
      {
        id: 'vl12_c1_cd2_q6',
        type: 'mcq',
        topicTag: 'Định luật I NĐLH',
        difficulty: 'van_dung',
        prompt:
          'Cung cấp nhiệt lượng $1000\\text{ J}$ cho một khối khí trong xilanh hình trụ thì khí dãn nở đẩy piston làm thể tích của khối khí tăng thêm $2\\text{ lít}$. Biết áp suất của khối khí là $3\\cdot 10^5\\text{ Pa}$ và không đổi trong quá trình dãn nở. Nội năng của khối khí trong quá trình này',
        options: [
          'tăng thêm $1600\\text{ J}$.',
          'tăng thêm $400\\text{ J}$.',
          'giảm đi $1600\\text{ J}$.',
          'giảm đi $400\\text{ J}$.',
        ],
        correctOption: 1,
        explanation:
          'Khí thực hiện công: $A = -p\\Delta V = -3\\cdot 10^5 \\times 2\\cdot 10^{-3} = -600\\text{ J}$. Do đó $\\Delta U = A + Q = -600 + 1000 = +400\\text{ J}$. Chọn B.',
      },
      {
        id: 'vl12_c1_cd2_tf1',
        type: 'true_false',
        topicTag: 'Nội năng và cơ năng',
        difficulty: 'thong_hieu',
        prompt: 'Cho các phát biểu sau đây về nội năng và cơ năng của vật:',
        statements: [
          { text: 'Các phân tử chuyển động nhiệt không ngừng nên phân tử có động năng.', isTrue: true },
          { text: 'Giữa các phân tử có tương tác nên phân tử có thế năng.', isTrue: true },
          { text: 'Tổng động năng và thế năng của các phân tử gọi là cơ năng của vật.', isTrue: false },
          { text: 'Nội năng bao gồm động năng và thế năng của mọi phân tử trong vật.', isTrue: true },
        ],
        explanation:
          'a) Đúng. b) Đúng. c) Sai, tổng động năng và thế năng của các phân tử gọi là nội năng, không phải cơ năng. d) Đúng.',
      },
      {
        id: 'vl12_c1_cd2_sa1',
        type: 'short_answer',
        topicTag: 'Cơ năng chuyển hóa thành nội năng',
        difficulty: 'van_dung',
        prompt:
          'Một vật khối lượng $2\\text{ kg}$ trượt không vận tốc ban đầu từ đỉnh xuống chân một mặt phẳng nghiêng dài $4\\text{ m}$, nghiêng $30^\\circ$ so với mặt phẳng ngang. Tốc độ của vật ở chân mặt phẳng nghiêng là $5\\text{ m/s}$. Coi mặt phẳng nghiêng có nội năng không đổi và vật không trao đổi nhiệt. Lấy $g = 10\\text{ m/s}^2$. Nội năng của vật tăng thêm bao nhiêu $\\text{J}$?',
        correctAnswer: '15',
        explanation:
          'Chọn mốc thế năng ở chân mặt phẳng nghiêng. Độ giảm cơ năng chuyển thành nội năng: $\\Delta U = |\\Delta W| = mgl\\sin\\alpha - \\frac{1}{2}mv^2 = 2\\times 10\\times 4\\times 0,5 - \\frac{1}{2}\\times 2\\times 5^2 = 40 - 25 = 15\\text{ J}$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 1 - Chủ đề 3: Nhiệt độ, thang đo nhiệt độ và nhiệt kế',
    subject: 'Vật lí',
    topic: 'Cân bằng nhiệt, thang Celsius, Kelvin, Fahrenheit, nhiệt kế và hệ thức Wien',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Nhiệt độ và cân bằng nhiệt:
- Nhiệt năng luôn tự truyền từ vật có nhiệt độ cao hơn sang vật có nhiệt độ thấp hơn.
- Khi hai vật đạt trạng thái cân bằng nhiệt thì nhiệt độ của chúng bằng nhau (động năng trung bình phân tử như nhau, không còn sự truyền nhiệt ròng).

2. Các thang đo nhiệt độ:
- Thang Celsius ($^\\circ\\text{C}$): $0\\ ^\\circ\\text{C}$ (nước đá đang tan), $100\\ ^\\circ\\text{C}$ (nước sôi ở áp suất chuẩn).
- Thang Kelvin ($\\text{K}$ - đơn vị cơ bản trong hệ SI): mốc là $0\\text{ K}$ (độ không tuyệt đối $= -273,15\\ ^\\circ\\text{C}$, động năng phân tử bằng 0, thế năng cực tiểu) và điểm ba của nước ($273,16\\text{ K} = 0,01\\ ^\\circ\\text{C}$).
- Thang Fahrenheit ($^\\circ\\text{F}$): $32\\ ^\\circ\\text{F}$ (đóng băng), $212\\ ^\\circ\\text{F}$ (sôi).

3. Công thức quy đổi:
$$\\frac{t(^\\circ\\text{C})}{100} = \\frac{T(\\text{K}) - 273,15}{100} = \\frac{t(^\\circ\\text{F}) - 32}{180}$$
- Làm tròn chuẩn THPT: $T(\\text{K}) = t(^\\circ\\text{C}) + 273$; $t(^\\circ\\text{F}) = 1,8\\,t(^\\circ\\text{C}) + 32$.
- Độ biến thiên: $\\Delta T(\\text{K}) = \\Delta t(^\\circ\\text{C})$; $\\Delta t(^\\circ\\text{F}) = 1,8\\,\\Delta t(^\\circ\\text{C})$.

4. Nhiệt kế:
- Thủy ngân (giãn nở nhiệt), lưỡng kim (uốn cong do giãn nở khác nhau), điện trở, cặp nhiệt điện (suất điện động nhiệt điện), hồng ngoại (hệ thức Wien: $\\lambda_{\\max}T = 2900\\ \\mu\\text{m}\\cdot\\text{K}$).`,
    items: [
      {
        id: 'vl12_c1_cd3_q1',
        type: 'mcq',
        topicTag: 'Thang đo Kelvin',
        difficulty: 'nhan_biet',
        prompt: 'Đơn vị nào sau đây là đơn vị đo nhiệt độ cơ bản trong hệ SI?',
        options: ['$\\text{K}$.', '$\\text{Hz}$.', '$\\text{N}$.', '$^\\circ\\text{C}$.'],
        correctOption: 0,
        explanation: 'Đơn vị nhiệt độ nhiệt động trong hệ SI là Kelvin, kí hiệu $\\text{K}$. Chọn A.',
      },
      {
        id: 'vl12_c1_cd3_q2',
        type: 'mcq',
        topicTag: 'Đổi thang đo nhiệt độ',
        difficulty: 'thong_hieu',
        prompt: 'Cơ thể một người có nhiệt độ $36,5\\ ^\\circ\\text{C}$, thì ở thang Fahrenheit nhiệt độ này bằng',
        options: [
          '$236,5\\ ^\\circ\\text{F}$.',
          '$97,7\\ ^\\circ\\text{F}$.',
          '$33,7\\ ^\\circ\\text{F}$.',
          '$36,5\\ ^\\circ\\text{F}$.',
        ],
        correctOption: 1,
        explanation: '$t(^\\circ\\text{F}) = 1,8 \\times 36,5 + 32 = 97,7\\ ^\\circ\\text{F}$. Chọn B.',
      },
      {
        id: 'vl12_c1_cd3_q3',
        type: 'mcq',
        topicTag: 'Độ không tuyệt đối',
        difficulty: 'nhan_biet',
        prompt: 'Ở nhiệt độ không tuyệt đối, động năng chuyển động nhiệt của các phân tử',
        options: [
          'bằng không.',
          'đạt giá trị cực đại.',
          'bằng độ lớn thế năng phân tử.',
          'khác nhau.',
        ],
        correctOption: 0,
        explanation:
          'Ở nhiệt độ không tuyệt đối ($0\\text{ K}$), động năng chuyển động nhiệt của các phân tử bằng $0$ và thế năng tương tác phân tử cực tiểu. Chọn A.',
      },
      {
        id: 'vl12_c1_cd3_q4',
        type: 'mcq',
        topicTag: 'Độ biến thiên nhiệt độ',
        difficulty: 'thong_hieu',
        prompt: 'Một vật được làm lạnh từ $100\\ ^\\circ\\text{C}$ xuống $0\\ ^\\circ\\text{C}$ thì theo thang Kelvin nhiệt độ đã giảm đi',
        options: ['$373\\text{ K}$.', '$273\\text{ K}$.', '$100\\text{ K}$.', '$173\\text{ K}$.'],
        correctOption: 2,
        explanation:
          'Một độ chia trên thang Kelvin bằng một độ chia trên thang Celsius, nên nhiệt độ giảm $100\\ ^\\circ\\text{C}$ tức giảm $100\\text{ K}$. Chọn C.',
      },
      {
        id: 'vl12_c1_cd3_q5',
        type: 'mcq',
        topicTag: 'So sánh thang đo',
        difficulty: 'thong_hieu',
        prompt:
          'Với các nhiệt độ $t_1 = 25\\ ^\\circ\\text{C}$, $t_2 = 290\\text{ K}$, $t_3 = 86\\ ^\\circ\\text{F}$ thì so sánh đúng là',
        options: [
          '$t_3 > t_1 > t_2$.',
          '$t_3 > t_2 > t_1$.',
          '$t_2 > t_3 > t_1$.',
          '$t_1 > t_3 > t_2$.',
        ],
        correctOption: 0,
        explanation:
          'Đổi về thang Celsius: $t_1 = 25\\ ^\\circ\\text{C}$, $t_2 = 290 - 273 = 17\\ ^\\circ\\text{C}$, $t_3 = \\frac{5}{9}(86 - 32) = 30\\ ^\\circ\\text{C}$. Suy ra $t_3 > t_1 > t_2$. Chọn A.',
      },
      {
        id: 'vl12_c1_cd3_q6',
        type: 'mcq',
        topicTag: 'Quy đổi nhiệt độ',
        difficulty: 'thong_hieu',
        prompt:
          'Nhiệt độ mà ở thang Celsius và thang Fahrenheit cùng biểu thị bởi một con số, thì ở thang Kelvin nhiệt độ đó bằng bao nhiêu?',
        options: ['$506\\text{ K}$.', '$273\\text{ K}$.', '$40\\text{ K}$.', '$233\\text{ K}$.'],
        correctOption: 3,
        explanation:
          'Giải $t = 1,8t + 32 \\Rightarrow t = -40\\ ^\\circ\\text{C}$. Suy ra $T = -40 + 273 = 233\\text{ K}$. Chọn D.',
      },
      {
        id: 'vl12_c1_cd3_q7',
        type: 'mcq',
        topicTag: 'Nhiệt kế',
        difficulty: 'van_dung',
        prompt:
          'Một nhiệt kế có vạch ngoài bị mờ. Khi nhúng bầu nhiệt kế vào nước đá đang tan ở $0\\ ^\\circ\\text{C}$ thì chiều dài cột chất lỏng là $3\\text{ cm}$, khi nhúng vào nước sôi ở $100\\ ^\\circ\\text{C}$ thì chiều dài cột chất lỏng là $28\\text{ cm}$. Khi đo nhiệt độ một chất lỏng khác, chiều dài cột chất lỏng là $18\\text{ cm}$. Nhiệt độ chất lỏng đó là',
        options: ['$50\\ ^\\circ\\text{C}$.', '$30\\ ^\\circ\\text{C}$.', '$60\\ ^\\circ\\text{C}$.', '$75\\ ^\\circ\\text{C}$.'],
        correctOption: 2,
        explanation:
          '$28 - 3 = 25\\text{ cm}$ ứng với $100\\ ^\\circ\\text{C}$, suy ra $t = \\frac{18 - 3}{28 - 3}\\times 100 = 60\\ ^\\circ\\text{C}$. Chọn C.',
      },
      {
        id: 'vl12_c1_cd3_sa1',
        type: 'short_answer',
        topicTag: 'Độ biến thiên nhiệt độ',
        difficulty: 'nhan_biet',
        prompt:
          'Khi một vật có nhiệt độ tăng từ $27\\ ^\\circ\\text{C}$ đến $90\\ ^\\circ\\text{C}$ thì theo thang Kelvin, nhiệt độ của vật đã tăng thêm bao nhiêu $\\text{K}$?',
        correctAnswer: '63',
        explanation: '$\\Delta T(\\text{K}) = \\Delta t(^\\circ\\text{C}) = 90 - 27 = 63\\text{ K}$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 1 - Chủ đề 4: Nhiệt dung riêng & Phương trình cân bằng nhiệt',
    subject: 'Vật lí',
    topic: 'Nhiệt dung riêng, nhiệt lượng, phương trình cân bằng nhiệt, kết hợp định luật I NĐLH',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Nhiệt dung riêng:
$$c = \\frac{Q}{m\\Delta T} \\quad (\\text{đơn vị: J/(kg}\\cdot\\text{K)})$$
- Nhiệt dung riêng $c$ chỉ phụ thuộc vào bản chất và trạng thái của chất, không phụ thuộc khối lượng $m$ hay nhiệt lượng $Q$.
- Nhiệt lượng thu vào hoặc tỏa ra khi vật thay đổi nhiệt độ: $Q = mc\\Delta T = C\\Delta T$ (với $C = mc$ là nhiệt dung của vật).
- Tham khảo chuẩn: $c_{\\text{nước}} \\approx 4200\\text{ J/(kg}\\cdot\\text{K)}$; $c_{\\text{nước đá}} \\approx 2100\\text{ J/(kg}\\cdot\\text{K)}$; $c_{\\text{đồng}} \\approx 390\\text{ J/(kg}\\cdot\\text{K)}$; $c_{\\text{sắt/thép}} \\approx 460\\text{ J/(kg}\\cdot\\text{K)}$; $c_{\\text{nhôm}} \\approx 880\\text{ J/(kg}\\cdot\\text{K)}$.

2. Phương trình cân bằng nhiệt:
$$Q_1 + Q_2 + \\dots + Q_n = 0 \\Leftrightarrow Q_{\\text{tỏa}} = Q_{\\text{thu}}$$
- Nhiệt độ cân bằng khi không chuyển thể:
$$t_{\\text{cb}} = \\frac{m_1 c_1 t_1 + m_2 c_2 t_2 + \\dots + m_n c_n t_n}{m_1 c_1 + m_2 c_2 + \\dots + m_n c_n}$$

3. Kết hợp Định luật I NĐLH:
- Phần cơ năng hao hụt chuyển thành nội năng làm vật nóng lên: $|\\Delta W| = Q = mc\\Delta t$ hoặc công điện cấp nhiệt $H\\cdot P\\cdot t = mc\\Delta t$.`,
    items: [
      {
        id: 'vl12_c1_cd4_q1',
        type: 'mcq',
        topicTag: 'Nhiệt dung riêng',
        difficulty: 'thong_hieu',
        prompt:
          'Biết nhiệt dung riêng của thép, chì, nhôm, đồng lần lượt là $460$, $130$, $880$, $390\\text{ J/(kg}\\cdot\\text{K)}$. Một quả cầu kim loại khối lượng $100\\text{ g}$ ở $24\\ ^\\circ\\text{C}$ hấp thụ nhiệt lượng $2300\\text{ J}$ thì nhiệt độ tăng lên $74\\ ^\\circ\\text{C}$. Quả cầu này làm từ',
        options: ['thép.', 'chì.', 'đồng.', 'nhôm.'],
        correctOption: 0,
        explanation:
          '$c = \\frac{Q}{m\\Delta T} = \\frac{2300}{0,1\\times (74 - 24)} = 460\\text{ J/(kg}\\cdot\\text{K)}$, ứng với thép. Chọn A.',
      },
      {
        id: 'vl12_c1_cd4_q2',
        type: 'mcq',
        topicTag: 'Nhiệt dung riêng & hiệu suất',
        difficulty: 'thong_hieu',
        prompt:
          'Biết nước có khối lượng riêng $1000\\text{ kg/m}^3$ và nhiệt dung riêng $4200\\text{ J/(kg}\\cdot\\text{K)}$. Một thùng đựng $20\\text{ lít}$ nước ở $20\\ ^\\circ\\text{C}$ được đun bởi thiết bị điện công suất $2,5\\text{ kW}$, hiệu suất $80\\%$. Thời gian đun nước lên tới $70\\ ^\\circ\\text{C}$ là',
        options: ['$18\\text{ phút}$.', '$25\\text{ phút}$.', '$35\\text{ phút}$.', '$28\\text{ phút}$.'],
        correctOption: 2,
        explanation:
          '$m = 20\\text{ kg}$; $Q = mc\\Delta T = 20\\times 4200\\times 50 = 4,2\\cdot 10^6\\text{ J}$. Điện năng tiêu thụ $A = \\frac{Q}{0,8} = 5,25\\cdot 10^6\\text{ J} \\Rightarrow t = \\frac{A}{P} = \\frac{5,25\\cdot 10^6}{2500} = 2100\\text{ s} = 35\\text{ phút}$. Chọn C.',
      },
      {
        id: 'vl12_c1_cd4_q3',
        type: 'mcq',
        topicTag: 'Phương trình cân bằng nhiệt',
        difficulty: 'thong_hieu',
        prompt:
          'Thả thỏi đồng khối lượng $1\\text{ kg}$ ở nhiệt độ $68\\ ^\\circ\\text{C}$ vào $0,3\\text{ kg}$ nước ở nhiệt độ $13\\ ^\\circ\\text{C}$. Biết nhiệt dung riêng của đồng là $390\\text{ J/(kg}\\cdot\\text{K)}$ và của nước là $4200\\text{ J/(kg}\\cdot\\text{K)}$. Nhiệt độ cân bằng là',
        options: ['$26\\ ^\\circ\\text{C}$.', '$21\\ ^\\circ\\text{C}$.', '$32\\ ^\\circ\\text{C}$.', '$37\\ ^\\circ\\text{C}$.'],
        correctOption: 0,
        explanation:
          '$t_{\\text{cb}} = \\frac{1\\times 390\\times 68 + 0,3\\times 4200\\times 13}{1\\times 390 + 0,3\\times 4200} = 26\\ ^\\circ\\text{C}$. Chọn A.',
      },
      {
        id: 'vl12_c1_cd4_q4',
        type: 'mcq',
        topicTag: 'Phương trình cân bằng nhiệt',
        difficulty: 'van_dung',
        prompt:
          'Nhiệt lượng kế bằng đồng ($c_1 = 0,09\\text{ cal/(g}\\cdot\\text{K)}$) chứa nước ($c_2 = 1\\text{ cal/(g}\\cdot\\text{K)}$) ở $25\\ ^\\circ\\text{C}$, tổng khối lượng là $475\\text{ g}$. Thả miếng kim loại ($c_3 = 0,08\\text{ cal/(g}\\cdot\\text{K)}$) khối lượng $400\\text{ g}$ ở $90\\ ^\\circ\\text{C}$ vào nhiệt lượng kế thì nhiệt độ cân bằng là $30\\ ^\\circ\\text{C}$. Khối lượng nước trong nhiệt lượng kế là',
        options: ['$250\\text{ g}$.', '$125\\text{ g}$.', '$375\\text{ g}$.', '$100\\text{ g}$.'],
        correctOption: 2,
        explanation:
          'Giải hệ $m_1 + m_2 = 475$ và $(0,09m_1 + m_2)(30 - 25) = 400\\times 0,08\\times (90 - 30) \\Rightarrow 0,09m_1 + m_2 = 384 \\Rightarrow m_1 = 100\\text{ g},\\ m_2 = 375\\text{ g}$. Chọn C.',
      },
      {
        id: 'vl12_c1_cd4_q5',
        type: 'mcq',
        topicTag: 'Định luật I NĐLH & nhiệt dung riêng',
        difficulty: 'van_dung',
        prompt:
          'Thả nhẹ một mảnh thép từ độ cao $500\\text{ m}$ so với mặt đất. Khi tới mặt đất nó có vận tốc $50\\text{ m/s}$. Coi công cản của không khí chỉ dùng để làm nóng mảnh thép. Biết $c_{\\text{thép}} = 460\\text{ J/(kg}\\cdot\\text{K)}$ và $g = 10\\text{ m/s}^2$. Độ tăng nhiệt độ của mảnh thép là',
        options: ['$7,25\\text{ K}$.', '$8,15\\text{ K}$.', '$5,43\\text{ K}$.', '$6,47\\text{ K}$.'],
        correctOption: 1,
        explanation:
          '$|mgh - \\frac{1}{2}mv^2| = mc\\Delta t \\Rightarrow \\Delta t = \\frac{10\\times 500 - 0,5\\times 50^2}{460} = \\frac{3750}{460} \\approx 8,15\\text{ K}$. Chọn B.',
      },
      {
        id: 'vl12_c1_cd4_tf1',
        type: 'true_false',
        topicTag: 'Nhiệt dung riêng',
        difficulty: 'nhan_biet',
        prompt:
          'Cho nhiệt dung riêng của nước, nước đá, dầu hỏa, đất, nhôm, đồng lần lượt là $4200, 2100, 2100, 840, 880, 390\\text{ J/(kg}\\cdot\\text{K)}$. Xét các phát biểu sau:',
        statements: [
          { text: 'Cùng một chất nhưng nhiệt dung riêng của nước và nước đá khác nhau.', isTrue: true },
          { text: 'Nhiệt dung riêng của $150\\text{ g}$ nước gấp $3$ lần nhiệt dung riêng của $50\\text{ g}$ nước.', isTrue: false },
          { text: 'Nhiệt được truyền từ vật có nhiệt dung riêng lớn hơn sang vật có nhiệt dung riêng nhỏ hơn.', isTrue: false },
          { text: 'Khối nhôm và đồng cùng khối lượng nếu giảm nhiệt độ như nhau thì khối đồng tỏa ít nhiệt hơn.', isTrue: true },
        ],
        explanation:
          'a) Đúng ($4200 \\neq 2100$). b) Sai, nhiệt dung riêng không phụ thuộc khối lượng. c) Sai, nhiệt truyền từ vật nhiệt độ cao sang vật nhiệt độ thấp. d) Đúng, $Q = mc\\Delta T \\propto c$ và $c_{\\text{đồng}} < c_{\\text{nhôm}}$.',
      },
      {
        id: 'vl12_c1_cd4_sa1',
        type: 'short_answer',
        topicTag: 'Cân bằng nhiệt',
        difficulty: 'nhan_biet',
        prompt: 'Pha $2\\text{ kg}$ nước ở $10\\ ^\\circ\\text{C}$ với $1\\text{ kg}$ nước ở $70\\ ^\\circ\\text{C}$ thì thu được nước ở nhiệt độ bao nhiêu $^\\circ\\text{C}$?',
        correctAnswer: '30',
        explanation: '$t = \\frac{2\\times 10 + 1\\times 70}{2 + 1} = 30\\ ^\\circ\\text{C}$.',
      },
      {
        id: 'vl12_c1_cd4_sa2',
        type: 'short_answer',
        topicTag: 'Cân bằng nhiệt',
        difficulty: 'thong_hieu',
        prompt:
          'Một quả cầu đồng khối lượng $100\\text{ g}$ ở nhiệt độ $t\\ (^\\circ\\text{C})$ được thả vào nhiệt lượng kế đồng khối lượng $100\\text{ g}$ chứa $170\\text{ g}$ nước cùng ở $30\\ ^\\circ\\text{C}$. Khi cân bằng nhiệt độ hệ là $75\\ ^\\circ\\text{C}$. Biết $c_{\\text{đồng}} = 0,42\\text{ J/(g}\\cdot\\text{K)}$, $c_{\\text{nước}} = 4,2\\text{ J/(g}\\cdot\\text{K)}$. Giá trị của $t$ là bao nhiêu $^\\circ\\text{C}$?',
        correctAnswer: '885',
        explanation:
          '$100\\times 0,42\\times (t - 75) = (100\\times 0,42 + 170\\times 4,2)\\times (75 - 30) \\Rightarrow 42(t - 75) = 756\\times 45 \\Rightarrow t = 885\\ ^\\circ\\text{C}$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 1 - Chủ đề 5: Sự chuyển thể (Nóng chảy, Đông đặc, Hóa hơi)',
    subject: 'Vật lí',
    topic: 'Sự chuyển thể, nhiệt nóng chảy riêng, nhiệt hóa hơi riêng, cân bằng nhiệt có chuyển pha',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Các quá trình chuyển thể:
- Rắn $\\leftrightarrow$ Lỏng: Nóng chảy (thu nhiệt) / Đông đặc (tỏa nhiệt).
- Lỏng $\\leftrightarrow$ Khí: Hóa hơi (bay hơi ở mọi nhiệt độ trên mặt thoáng; sôi ở nhiệt độ xác định trong lòng và mặt thoáng — thu nhiệt) / Ngưng tụ (tỏa nhiệt).
- Rắn $\\leftrightarrow$ Khí: Thăng hoa (thu nhiệt) / Ngưng kết (tỏa nhiệt).

2. Nóng chảy của chất rắn kết tinh & vô định hình:
- Chất rắn kết tinh nóng chảy ở nhiệt độ $t_{\\text{nc}}$ không đổi: nhiệt lượng cung cấp dùng phá vỡ mạng tinh thể, nên động năng trung bình phân tử không đổi, thế năng phân tử tăng $\\Rightarrow$ nội năng tăng.
- Nhiệt nóng chảy riêng $\\lambda$ ($\\text{J/kg}$): $Q = m\\lambda$ (nước đá $\\lambda \\approx 3,4\\cdot 10^5\\text{ J/kg}$).

3. Hóa hơi:
- Trong quá trình sôi, nhiệt độ không đổi (nhiệt độ sôi phụ thuộc áp suất trên mặt thoáng và bản chất chất lỏng).
- Nhiệt hóa hơi riêng $L$ ($\\text{J/kg}$): $Q = mL$ (nước ở $100\\ ^\\circ\\text{C}$ có $L \\approx 2,3\\cdot 10^6\\text{ J/kg}$).`,
    items: [
      {
        id: 'vl12_c1_cd5_q1',
        type: 'mcq',
        topicTag: 'Nội năng khi chuyển thể',
        difficulty: 'thong_hieu',
        prompt: 'Phát biểu nào sau đây là đúng khi nói về nội năng của vật ở $0\\ ^\\circ\\text{C}$?',
        options: [
          'Nước ở $0\\ ^\\circ\\text{C}$ luôn có nội năng lớn hơn nước đá ở $0\\ ^\\circ\\text{C}$.',
          '$100\\text{ g}$ nước ở $0\\ ^\\circ\\text{C}$ có nội năng lớn hơn $100\\text{ g}$ nước đá ở $0\\ ^\\circ\\text{C}$.',
          'Nội năng của phân tử nước lớn hơn nội năng của phân tử nước đá.',
          'Vật có động năng càng lớn thì nội năng của nó càng lớn.',
        ],
        correctOption: 1,
        explanation:
          'Để $100\\text{ g}$ nước đá ở $0\\ ^\\circ\\text{C}$ tan thành $100\\text{ g}$ nước ở $0\\ ^\\circ\\text{C}$, nó phải hấp thụ thêm nhiệt lượng $Q = m\\lambda$, nên nội năng tăng lên. Chọn B.',
      },
      {
        id: 'vl12_c1_cd5_q2',
        type: 'mcq',
        topicTag: 'Sự nóng chảy',
        difficulty: 'nhan_biet',
        prompt: 'Trong quá trình chất rắn kết tinh nóng chảy thì',
        options: [
          'tổng thế năng phân tử giảm và nội năng tăng.',
          'tổng thế năng phân tử giảm và nội năng giảm.',
          'tổng thế năng phân tử tăng và nội năng tăng.',
          'tổng thế năng phân tử tăng và nội năng giảm.',
        ],
        correctOption: 2,
        explanation:
          'Chất rắn kết tinh nóng chảy ở nhiệt độ không đổi nên động năng trung bình không đổi, nhưng hấp thụ nhiệt lượng để phá vỡ mạng tinh thể nên thế năng phân tử tăng và nội năng tăng. Chọn C.',
      },
      {
        id: 'vl12_c1_cd5_q3',
        type: 'mcq',
        topicTag: 'Nhiệt nóng chảy riêng',
        difficulty: 'thong_hieu',
        prompt:
          'Biết nhiệt dung riêng của nước là $4200\\text{ J/(kg}\\cdot\\text{K)}$ và nhiệt nóng chảy riêng của nước đá là $3,4\\cdot 10^5\\text{ J/kg}$. Nhiệt lượng cần cung cấp để chuyển $1,5\\text{ kg}$ nước đá ở $0\\ ^\\circ\\text{C}$ thành nước ở $60\\ ^\\circ\\text{C}$ là',
        options: ['$516\\text{ kJ}$.', '$592\\text{ kJ}$.', '$888\\text{ kJ}$.', '$672\\text{ kJ}$.'],
        correctOption: 2,
        explanation:
          '$Q = m(\\lambda + c\\Delta t) = 1,5\\times (3,4\\cdot 10^5 + 4200\\times 60) = 888\\cdot 10^3\\text{ J} = 888\\text{ kJ}$. Chọn C.',
      },
      {
        id: 'vl12_c1_cd5_q4',
        type: 'mcq',
        topicTag: 'Cân bằng nhiệt có nóng chảy',
        difficulty: 'van_dung',
        prompt:
          'Một viên nước đá khối lượng $50\\text{ g}$ ở $-15\\ ^\\circ\\text{C}$ được thả vào $200\\text{ g}$ nước ở $25\\ ^\\circ\\text{C}$. Biết nhiệt nóng chảy riêng của nước đá là $3,4\\cdot 10^5\\text{ J/kg}$, nhiệt dung riêng của nước và nước đá lần lượt là $4200\\text{ J/(kg}\\cdot\\text{K)}$ và $2100\\text{ J/(kg}\\cdot\\text{K)}$. Khi cân bằng nhiệt, nhiệt độ của hệ là',
        options: ['$2,5\\ ^\\circ\\text{C}$.', '$8\\ ^\\circ\\text{C}$.', '$0\\ ^\\circ\\text{C}$.', '$5\\ ^\\circ\\text{C}$.'],
        correctOption: 0,
        explanation:
          '$Q_{\\text{thu}} = 0,05(2100\\times 15 + 3,4\\cdot 10^5 + 4200t) = Q_{\\text{tỏa}} = 0,2\\times 4200\\times (25 - t) \\Rightarrow t = 2,5\\ ^\\circ\\text{C}$. Chọn A.',
      },
      {
        id: 'vl12_c1_cd5_q5',
        type: 'mcq',
        topicTag: 'Cân bằng nhiệt có ngưng tụ',
        difficulty: 'van_dung',
        prompt:
          'Dẫn $0,1\\text{ kg}$ hơi nước ở $100\\ ^\\circ\\text{C}$ vào nhiệt lượng kế cách nhiệt chứa $2\\text{ kg}$ nước ở $25\\ ^\\circ\\text{C}$. Biết $c = 4200\\text{ J/(kg}\\cdot\\text{K)}$ và $L = 2,3\\cdot 10^6\\text{ J/kg}$. Nhiệt độ cân bằng gần nhất với giá trị nào?',
        options: ['$45\\ ^\\circ\\text{C}$.', '$55\\ ^\\circ\\text{C}$.', '$65\\ ^\\circ\\text{C}$.', '$77\\ ^\\circ\\text{C}$.'],
        correctOption: 1,
        explanation:
          '$0,1\\times 2,3\\cdot 10^6 + 0,1\\times 4200\\times (100 - t) = 2\\times 4200\\times (t - 25) \\Rightarrow t \\approx 54,6\\ ^\\circ\\text{C}$. Chọn B.',
      },
      {
        id: 'vl12_c1_cd5_tf1',
        type: 'true_false',
        topicTag: 'Nhiệt nóng chảy & hóa hơi',
        difficulty: 'thong_hieu',
        prompt:
          'Biết nhiệt nóng chảy riêng của nước đá là $3,4\\cdot 10^5\\text{ J/kg}$, nhiệt hóa hơi riêng của nước là $2,3\\cdot 10^6\\text{ J/kg}$, nhiệt dung riêng của nước và nước đá lần lượt là $4200\\text{ J/(kg}\\cdot\\text{K)}$ và $1800\\text{ J/(kg}\\cdot\\text{K)}$.',
        statements: [
          { text: 'Nhiệt lượng cần cung cấp để $1\\text{ kg}$ nước đá tăng $1\\ ^\\circ\\text{C}$ là $4200\\text{ J}$.', isTrue: false },
          { text: 'Nhiệt lượng cần cung cấp để $1\\text{ kg}$ nước ở $0\\ ^\\circ\\text{C}$ hóa hơi hoàn toàn ở nhiệt độ sôi là $2,3\\cdot 10^6\\text{ J}$.', isTrue: false },
          { text: 'Nhiệt lượng cần cung cấp để $1\\text{ kg}$ nước đá ở $0\\ ^\\circ\\text{C}$ nóng chảy hoàn toàn ở $0\\ ^\\circ\\text{C}$ là $3,4\\cdot 10^5\\text{ J}$.', isTrue: true },
          { text: 'Nhiệt lượng cần cung cấp để $1\\text{ kg}$ nước đá ở $-10\\ ^\\circ\\text{C}$ thành nước ở $10\\ ^\\circ\\text{C}$ là $400\\text{ kJ}$.', isTrue: true },
        ],
        explanation:
          'a) Sai, cần $1800\\text{ J}$. b) Sai, còn cần $1\\times 4200\\times 100$ để đun từ $0\\ ^\\circ\\text{C}$ lên $100\\ ^\\circ\\text{C}$ nên tổng là $2,72\\cdot 10^6\\text{ J}$. c) Đúng. d) Đúng: $Q = 1800\\times 10 + 3,4\\cdot 10^5 + 4200\\times 10 = 400\\text{ kJ}$.',
      },
      {
        id: 'vl12_c1_cd5_sa1',
        type: 'short_answer',
        topicTag: 'Nhiệt nóng chảy riêng',
        difficulty: 'nhan_biet',
        prompt:
          'Biết nhiệt nóng chảy riêng của thiếc là $6,1\\cdot 10^4\\text{ J/kg}$. Nhiệt lượng cần cung cấp cho cuộn thiếc hàn khối lượng $50\\text{ g}$ nóng chảy hoàn toàn ở nhiệt độ nóng chảy là bao nhiêu $\\text{J}$?',
        correctAnswer: '3050',
        explanation: '$Q = m\\lambda = 50\\cdot 10^{-3}\\times 6,1\\cdot 10^4 = 3050\\text{ J}$.',
      },
      {
        id: 'vl12_c1_cd5_sa2',
        type: 'short_answer',
        topicTag: 'Nhiệt hóa hơi riêng',
        difficulty: 'nhan_biet',
        prompt:
          'Biết nhiệt hóa hơi riêng của nước là $2,3\\cdot 10^6\\text{ J/kg}$. Nhiệt lượng cần cung cấp cho $50\\text{ g}$ nước ở nhiệt độ sôi $100\\ ^\\circ\\text{C}$ hóa hơi hoàn toàn ở nhiệt độ sôi là bao nhiêu $\\text{kJ}$?',
        correctAnswer: '115',
        explanation: '$Q = mL = 50\\cdot 10^{-3}\\times 2,3\\cdot 10^6 = 115\\cdot 10^3\\text{ J} = 115\\text{ kJ}$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 1 - Chủ đề 6: Máy nhiệt và hiệu suất',
    subject: 'Vật lí',
    topic: 'Định luật II NĐLH, hiệu suất động cơ nhiệt, hiệu năng máy lạnh, nhiệt lượng nhiên liệu',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Định luật II của nhiệt động lực học:
- Phát biểu Clausius: Nhiệt không thể tự truyền từ vật có nhiệt độ thấp sang vật có nhiệt độ cao mà không gây ra những biến đổi khác.
- Phát biểu Kelvin: Không thể hấp thụ nhiệt từ một nguồn nhiệt duy nhất và biến hoàn toàn thành công mà không tạo ra các biến đổi khác.

2. Hiệu suất chuyển hóa năng lượng:
$$H = \\frac{W_{\\text{ci}}}{W_{\\text{tp}}}\\cdot 100\\% = \\frac{P_{\\text{ci}}}{P_{\\text{tp}}}\\cdot 100\\%$$

3. Động cơ nhiệt:
- Tác nhân nhận $Q_1$ từ nguồn nóng ($T_1$), sinh công $A = Q_1 - Q_2$, tỏa $Q_2$ cho nguồn lạnh ($T_2$).
- Hiệu suất động cơ nhiệt: $H = \\frac{A}{Q_1} = 1 - \\frac{Q_2}{Q_1}$.
- Hiệu suất cực đại: $H_{\\max} = \\frac{T_1 - T_2}{T_1} = 1 - \\frac{T_2}{T_1}$ ($T_1, T_2$ tính theo $\\text{K}$).
- Với nhiên liệu có năng suất tỏa nhiệt $q$: $Q_1 = mq$ (hoặc $Vq$).

4. Máy lạnh:
- Lấy $Q_2$ từ nguồn lạnh ($T_2$) nhờ nhận công $A = Q_1 - Q_2$ và truyền ra nguồn nóng ($T_1$).
- Hiệu năng máy lạnh: $\\varepsilon = \\frac{Q_2}{A} = \\frac{Q_2}{Q_1 - Q_2}$.
- Hiệu năng cực đại: $\\varepsilon_{\\max} = \\frac{T_2}{T_1 - T_2}$.`,
    items: [
      {
        id: 'vl12_c1_cd6_q1',
        type: 'mcq',
        topicTag: 'Hiệu suất động cơ nhiệt',
        difficulty: 'nhan_biet',
        prompt: 'Một động cơ nhiệt làm việc giữa hai nguồn nhiệt là $27\\ ^\\circ\\text{C}$ và $127\\ ^\\circ\\text{C}$ có hiệu suất cực đại là',
        options: ['$25\\%$.', '$21\\%$.', '$79\\%$.', '$18\\%$.'],
        correctOption: 0,
        explanation: '$H_{\\max} = 1 - \\frac{T_2}{T_1} = 1 - \\frac{27 + 273}{127 + 273} = 0,25 = 25\\%$. Chọn A.',
      },
      {
        id: 'vl12_c1_cd6_q2',
        type: 'mcq',
        topicTag: 'Hiệu suất động cơ nhiệt',
        difficulty: 'thong_hieu',
        prompt:
          'Một động cơ nhiệt làm việc với hiệu suất cực đại giữa hai nguồn nhiệt là $42\\ ^\\circ\\text{C}$ và $177\\ ^\\circ\\text{C}$. Trong một chu trình, tác nhân nhận nhiệt lượng $2400\\text{ J}$ thì công thực hiện là',
        options: ['$1349\\text{ J}$.', '$569\\text{ J}$.', '$1680\\text{ J}$.', '$720\\text{ J}$.'],
        correctOption: 3,
        explanation:
          '$A = H_{\\max}Q_1 = \\left(1 - \\frac{42 + 273}{177 + 273}\\right)\\times 2400 = 0,3\\times 2400 = 720\\text{ J}$. Chọn D.',
      },
      {
        id: 'vl12_c1_cd6_q3',
        type: 'mcq',
        topicTag: 'Hiệu năng máy lạnh',
        difficulty: 'thong_hieu',
        prompt:
          'Một tủ đông đặt trong phòng có nhiệt độ $27\\ ^\\circ\\text{C}$, nếu hiệu năng cực đại là $9$ thì nhiệt độ bên trong tủ đông lạnh là',
        options: ['$-5\\ ^\\circ\\text{C}$.', '$-3\\ ^\\circ\\text{C}$.', '$-10\\ ^\\circ\\text{C}$.', '$-18\\ ^\\circ\\text{C}$.'],
        correctOption: 1,
        explanation:
          '$\\varepsilon_{\\max} = \\frac{T_2}{T_1 - T_2} \\Rightarrow 9 = \\frac{t_2 + 273}{27 - t_2} \\Rightarrow t_2 = -3\\ ^\\circ\\text{C}$. Chọn B.',
      },
      {
        id: 'vl12_c1_cd6_q4',
        type: 'mcq',
        topicTag: 'Động cơ & nhiên liệu',
        difficulty: 'thong_hieu',
        prompt:
          'Một động cơ nhiệt có hiệu suất $25\\%$ hoạt động với công suất $15\\text{ kW}$. Năng suất tỏa nhiệt của nhiên liệu là $4,5\\cdot 10^7\\text{ J/kg}$. Trong $2\\text{ h}$ hoạt động, động cơ tiêu thụ lượng nhiên liệu có khối lượng',
        options: ['$4,8\\text{ kg}$.', '$3,2\\text{ kg}$.', '$0,6\\text{ kg}$.', '$9,6\\text{ kg}$.'],
        correctOption: 3,
        explanation:
          '$\\frac{Pt}{H} = mq \\Rightarrow m = \\frac{15\\cdot 10^3\\times 2\\times 3600}{0,25\\times 4,5\\cdot 10^7} = 9,6\\text{ kg}$. Chọn D.',
      },
      {
        id: 'vl12_c1_cd6_q5',
        type: 'mcq',
        topicTag: 'Hiệu suất ấm điện',
        difficulty: 'thong_hieu',
        prompt:
          'Một ấm điện khi hoạt động bình thường tiêu thụ điện năng với công suất $1100\\text{ W}$ và hiệu suất $70\\%$. Biết nhiệt dung riêng của nước là $4200\\text{ J/(kg}\\cdot\\text{K)}$. Đun nóng $2\\text{ kg}$ nước trong $1\\text{ phút}$ thì nhiệt độ của nước tăng thêm',
        options: ['$3,5\\ ^\\circ\\text{C}$.', '$5,5\\ ^\\circ\\text{C}$.', '$6,8\\ ^\\circ\\text{C}$.', '$7,8\\ ^\\circ\\text{C}$.'],
        correctOption: 1,
        explanation:
          '$\\Delta t = \\frac{HPt}{mc} = \\frac{0,7\\times 1100\\times 60}{2\\times 4200} = 5,5\\ ^\\circ\\text{C}$. Chọn B.',
      },
      {
        id: 'vl12_c1_cd6_tf1',
        type: 'true_false',
        topicTag: 'Tủ đông & hiệu năng',
        difficulty: 'van_dung',
        prompt:
          'Một tủ đông có hiệu năng $2,5$ chuyển đổi $1,8\\text{ kg}$ nước ở $25\\ ^\\circ\\text{C}$ thành $1,8\\text{ kg}$ nước đá ở $-5\\ ^\\circ\\text{C}$ trong $1\\text{ giờ}$. Biết $\\lambda = 3,4\\cdot 10^5\\text{ J/kg}$, $c_{\\text{nước}} = 4200\\text{ J/(kg}\\cdot\\text{K)}$, $c_{\\text{nước đá}} = 2100\\text{ J/(kg}\\cdot\\text{K)}$, giá điện $2000\\text{ đồng/kWh}$.',
        statements: [
          { text: 'Lượng nhiệt lấy khỏi $1,8\\text{ kg}$ nước ở $25\\ ^\\circ\\text{C}$ để chuyển thành nước đá ở $-5\\ ^\\circ\\text{C}$ là $819,9\\text{ kJ}$.', isTrue: true },
          { text: 'Nhiệt lượng lãng phí đã truyền vào phòng đặt tủ đông này là $491,94\\text{ kJ}$.', isTrue: false },
          { text: 'Trong một giờ này, điện năng tủ đông tiêu thụ là $0,0911\\text{ kWh}$.', isTrue: true },
          { text: 'Tiền điện phải trả cho một giờ hoạt động này của tủ đông là $182,2\\text{ đồng}$.', isTrue: true },
        ],
        explanation:
          'a) $Q_2 = 1,8(4200\\times 25 + 3,4\\cdot 10^5 + 2100\\times 5) = 819,9\\text{ kJ}$ (Đúng). b) Nhiệt truyền ra phòng là $Q_1 = Q_2 + \\frac{Q_2}{\\varepsilon} = 1147,86\\text{ kJ}$ (Sai). c) $A = \\frac{819,9}{2,5} = 327,96\\text{ kJ} \\approx 0,0911\\text{ kWh}$ (Đúng). d) Tiền điện $0,0911\\times 2000 = 182,2\\text{ đồng}$ (Đúng).',
      },
      {
        id: 'vl12_c1_cd6_sa1',
        type: 'short_answer',
        topicTag: 'Hiệu năng máy lạnh',
        difficulty: 'thong_hieu',
        prompt:
          'Một máy lạnh hoạt động giữa nguồn lạnh ở $-9\\ ^\\circ\\text{C}$ và nguồn nóng ở nhiệt độ $31\\ ^\\circ\\text{C}$ thì có thể đạt hiệu năng cực đại là bao nhiêu (làm tròn đến một chữ số thập phân)?',
        correctAnswer: '6,6',
        explanation: '$\\varepsilon_{\\max} = \\frac{T_2}{T_1 - T_2} = \\frac{-9 + 273}{31 - (-9)} = \\frac{264}{40} = 6,6$.',
      },
      {
        id: 'vl12_c1_cd6_sa2',
        type: 'short_answer',
        topicTag: 'Động cơ ô tô',
        difficulty: 'thong_hieu',
        prompt:
          'Một động cơ ô tô có hiệu suất $20\\%$ và tạo ra công suất cơ học $23\\text{ kW}$. Trung bình mỗi giây nhiệt lượng được thải ra từ động cơ là bao nhiêu $\\text{kJ}$?',
        correctAnswer: '92',
        explanation:
          '$H = \\frac{Pt}{Q_2 + Pt} \\Rightarrow Q_2 = \\left(\\frac{1}{H} - 1\\right)Pt = \\left(\\frac{1}{0,2} - 1\\right)\\times 23\\times 1 = 92\\text{ kJ}$.',
      },
    ],
  },

  // ================= CHƯƠNG 2: KHÍ LÍ TƯỞNG =================
  {
    title: 'VL12 - Chương 2 - Chủ đề 1: Các thông số trạng thái của khí',
    subject: 'Vật lí',
    topic: 'Mô hình khí lí tưởng, thông số trạng thái p-V-T, áp suất piston và cột thủy ngân',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Mô hình khí lí tưởng:
- Các phân tử khí được coi là chất điểm, chuyển động thẳng đều giữa các lần va chạm, không tương tác với nhau khi chưa va chạm.
- Va chạm giữa các phân tử khí và với thành bình là va chạm hoàn toàn đàn hồi.

2. Ba thông số trạng thái của một lượng khí xác định:
- Thể tích $V$ (bằng thể tích bình chứa); Nhiệt độ tuyệt đối $T\\ (\\text{K})$; Áp suất $p$ (do các phân tử va chạm lên thành bình tạo ra).

3. Áp suất chất lỏng & áp suất khí trong các hệ kín thường gặp:
- Áp suất ở độ sâu $h$ trong chất lỏng: $p = p_0 + \\rho g h$; độ chênh áp suất $\\Delta p = \\rho g \\Delta h$.
- Xilanh nhẵn có piston khối lượng $m$, tiết diện $S$: nằm ngang $p = p_0$; dựng đứng miệng trên $p = p_0 + \\frac{mg}{S}$; dựng đứng miệng dưới $p = p_0 - \\frac{mg}{S}$.
- Ống thủy tinh nhốt khí bằng cột thủy ngân dài $h$: nằm ngang $p = p_0$; dựng đứng miệng trên $p = p_0 + \\rho g h$; dựng đứng miệng dưới $p = p_0 - \\rho g h$; nghiêng góc $\\alpha$ so với phương ngang: miệng trên $p = p_0 + \\rho g h \\sin\\alpha$, miệng dưới $p = p_0 - \\rho g h \\sin\\alpha$ (với $\\text{cmHg}$ thì $\\Delta p = h\\ (\\text{cmHg})$).`,
    items: [
      {
        id: 'vl12_c2_cd1_q1',
        type: 'mcq',
        topicTag: 'Thông số trạng thái',
        difficulty: 'nhan_biet',
        prompt: 'Ba thông số mô tả trạng thái của một lượng chất khí xác định là',
        options: [
          'nhiệt độ, thể tích, áp suất.',
          'khối lượng, nhiệt độ, khối lượng riêng.',
          'khối lượng, áp suất, nhiệt độ.',
          'khối lượng riêng, áp suất, nhiệt độ.',
        ],
        correctOption: 0,
        explanation:
          'Ba thông số trạng thái của một lượng khí xác định là áp suất $p$, thể tích $V$ và nhiệt độ $T$. Chọn A.',
      },
      {
        id: 'vl12_c2_cd1_q2',
        type: 'mcq',
        topicTag: 'Khí lí tưởng',
        difficulty: 'nhan_biet',
        prompt: 'Phát biểu nào sau đây là sai khi nói về khí lí tưởng?',
        options: [
          'Các phân tử khí được coi là chất điểm.',
          'Va chạm giữa các phân tử khí là va chạm mềm.',
          'Lực tương tác giữa các phân tử khí khi chưa va chạm bằng không.',
          'Nội năng của chất khí lí tưởng là tổng động năng của các phân tử khí.',
        ],
        correctOption: 1,
        explanation:
          'Va chạm giữa các phân tử khí lí tưởng và với thành bình được coi là va chạm hoàn toàn đàn hồi, không phải va chạm mềm. Chọn B.',
      },
      {
        id: 'vl12_c2_cd1_q3',
        type: 'mcq',
        topicTag: 'Áp suất khí với piston',
        difficulty: 'thong_hieu',
        prompt:
          'Một xilanh hình trụ thành trong nhẵn có khối lượng $M$ được treo vào điểm cố định ở phía đáy (đầu hở hướng xuống dưới), piston có khối lượng $m$ và tiết diện $S$, trong xilanh chứa một lượng khí nhất định. Gọi áp suất khí quyển là $p_0$ và gia tốc rơi tự do là $g$. Áp suất của khí trong xilanh là',
        options: [
          '$p_0 - \\frac{Mg}{S}$.',
          '$p_0 + \\frac{Mg}{S}$.',
          '$p_0 - \\frac{mg}{S}$.',
          '$p_0 + \\frac{mg}{S}$.',
        ],
        correctOption: 2,
        explanation:
          'Xét điều kiện cân bằng của piston (không có ma sát): $p_0 S = pS + mg \\Rightarrow p = p_0 - \\frac{mg}{S}$. Chọn C.',
      },
      {
        id: 'vl12_c2_cd1_q4',
        type: 'mcq',
        topicTag: 'Áp suất cột thủy ngân',
        difficulty: 'thong_hieu',
        prompt:
          'Một cột thủy ngân trong ống thủy tinh đặt thẳng đứng với đầu hở hướng xuống dưới, bịt kín một khối khí phía trên bởi cột thủy ngân dài $h = 10\\text{ cm}$. Biết áp suất khí quyển là $76\\text{ cmHg}$. Áp suất của khí trong ống thủy tinh là',
        options: ['$86\\text{ cmHg}$.', '$66\\text{ cmHg}$.', '$76\\text{ cmHg}$.', '$56\\text{ cmHg}$.'],
        correctOption: 1,
        explanation:
          'Vì đầu hở hướng xuống dưới nên $p = p_0 - h = 76 - 10 = 66\\text{ cmHg}$. Chọn B.',
      },
      {
        id: 'vl12_c2_cd1_tf1',
        type: 'true_false',
        topicTag: 'Tính chất chất khí',
        difficulty: 'nhan_biet',
        prompt: 'Cho các phát biểu sau về chất khí:',
        statements: [
          { text: 'Các phân tử khí chuyển động hỗn loạn, không ngừng.', isTrue: true },
          { text: 'Các phân tử khí chuyển động xung quanh vị trí cân bằng cố định.', isTrue: false },
          { text: 'Các phân tử khí không va chạm với nhau.', isTrue: false },
          { text: 'Tốc độ trung bình của các phân tử khí càng lớn thì nhiệt độ chất khí càng lớn.', isTrue: true },
        ],
        explanation:
          'a) Đúng. b) Sai, đó là phân tử chất rắn. c) Sai, các phân tử khí va chạm thường xuyên với nhau và thành bình. d) Đúng.',
      },
      {
        id: 'vl12_c2_cd1_sa1',
        type: 'short_answer',
        topicTag: 'Áp suất piston',
        difficulty: 'thong_hieu',
        prompt:
          'Một xilanh hình trụ thành trong nhẵn đặt thẳng đứng trên mặt phẳng nằm ngang (miệng hướng lên trên), piston có khối lượng $2\\text{ kg}$ và tiết diện $50\\text{ cm}^2$. Áp suất khí quyển là $10^5\\text{ Pa}$ và $g = 10\\text{ m/s}^2$. Áp suất của khí trong xilanh là bao nhiêu $\\text{kPa}$?',
        correctAnswer: '104',
        explanation:
          '$p = p_0 + \\frac{mg}{S} = 10^5 + \\frac{2\\times 10}{50\\cdot 10^{-4}} = 104000\\text{ Pa} = 104\\text{ kPa}$.',
      },
      {
        id: 'vl12_c2_cd1_sa2',
        type: 'short_answer',
        topicTag: 'Ống thủy tinh đặt nghiêng',
        difficulty: 'thong_hieu',
        prompt:
          'Một ống thủy tinh chứa một khối khí bịt kín bởi cột thủy ngân dài $10\\text{ cm}$, đặt nghiêng $30^\\circ$ so với phương ngang sao cho đầu hở hướng xuống dưới. Biết áp suất khí quyển là $76\\text{ cmHg}$. Áp suất của khí trong ống thủy tinh là bao nhiêu $\\text{cmHg}$?',
        correctAnswer: '71',
        explanation:
          '$p = p_0 - h\\sin\\alpha = 76 - 10\\sin 30^\\circ = 71\\text{ cmHg}$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 2 - Chủ đề 2: Quá trình đẳng nhiệt, đẳng áp và đẳng tích',
    subject: 'Vật lí',
    topic: 'Định luật Boyle (đẳng nhiệt), định luật Charles (đẳng áp), quá trình đẳng tích',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Quá trình đẳng nhiệt (Định luật Boyle):
- Khi nhiệt độ không đổi ($T = \\text{const}$), áp suất tỉ lệ nghịch với thể tích:
$$pV = \\text{const} \\Leftrightarrow p_1 V_1 = p_2 V_2$$
- Ứng dụng: bọt khí nổi từ đáy hồ ($p_1 = p_0 + \\rho g h$), bơm/chiết khí từ bình cao áp sang nhiều bình nhỏ ($p_1 V_1 = p_2 V_{\\text{tổng}}$), xoay ống thủy tinh chứa cột thủy ngân.

2. Quá trình đẳng áp (Định luật Charles):
- Khi áp suất không đổi ($p = \\text{const}$), thể tích tỉ lệ thuận với nhiệt độ tuyệt đối $T\\ (\\text{K})$:
$$\\frac{V}{T} = \\text{const} \\Leftrightarrow \\frac{V_1}{T_1} = \\frac{V_2}{T_2}$$

3. Quá trình đẳng tích:
- Khi thể tích không đổi ($V = \\text{const}$), áp suất tỉ lệ thuận với nhiệt độ tuyệt đối $T\\ (\\text{K})$:
$$\\frac{p}{T} = \\text{const} \\Leftrightarrow \\frac{p_1}{T_1} = \\frac{p_2}{T_2}$$
- Lưu ý: Mọi phép tính đều bắt buộc đổi nhiệt độ sang thang Kelvin $T(\\text{K}) = t(^\\circ\\text{C}) + 273$.`,
    items: [
      {
        id: 'vl12_c2_cd2_q1',
        type: 'mcq',
        topicTag: 'Quá trình đẳng nhiệt',
        difficulty: 'nhan_biet',
        prompt:
          'Một lượng khí được giữ ở một nhiệt độ xác định, khi áp suất là $10^5\\text{ Pa}$ thì có thể tích $6\\text{ lít}$, khi áp suất là $1,5\\cdot 10^5\\text{ Pa}$ thì thể tích là',
        options: ['$12\\text{ lít}$.', '$8\\text{ lít}$.', '$4\\text{ lít}$.', '$9\\text{ lít}$.'],
        correctOption: 2,
        explanation: '$V_2 = \\frac{p_1 V_1}{p_2} = \\frac{10^5\\times 6}{1,5\\cdot 10^5} = 4\\text{ lít}$. Chọn C.',
      },
      {
        id: 'vl12_c2_cd2_q2',
        type: 'mcq',
        topicTag: 'Quá trình đẳng nhiệt',
        difficulty: 'thong_hieu',
        prompt:
          'Một bong bóng khí nổi dần từ đáy hồ lên mặt nước thì thể tích tăng lên gấp đôi. Biết nhiệt độ nước trong hồ không đổi, áp suất khí quyển là $10^5\\text{ Pa}$, khối lượng riêng của nước là $1000\\text{ kg/m}^3$ và $g = 10\\text{ m/s}^2$. Độ sâu của nước là',
        options: ['$10\\text{ m}$.', '$20\\text{ m}$.', '$5\\text{ m}$.', '$4\\text{ m}$.'],
        correctOption: 0,
        explanation:
          '$\\frac{V_2}{V_1} = \\frac{p_0 + \\rho g h}{p_0} \\Leftrightarrow 2 = \\frac{10^5 + 10^3\\times 10\\times h}{10^5} \\Rightarrow h = 10\\text{ m}$. Chọn A.',
      },
      {
        id: 'vl12_c2_cd2_q3',
        type: 'mcq',
        topicTag: 'Quá trình đẳng nhiệt',
        difficulty: 'van_dung',
        prompt:
          'Một bình khí oxy có thể tích $20\\text{ lít}$ và áp suất $30\\text{ atm}$ được mở van để phân phối vào các lọ chân không có thể tích $5\\text{ lít}$. Áp suất trong các lọ sau khi phân phối là $2\\text{ atm}$ (áp suất bình lớn cũng cân bằng ở $2\\text{ atm}$). Coi nhiệt độ không đổi và không rò rỉ. Số lọ có thể phân phối là',
        options: ['$4$.', '$50$.', '$56$.', '$60$.'],
        correctOption: 2,
        explanation:
          'Cuối cùng thu được $n$ lọ $5\\text{ lít}$ và $1$ bình $20\\text{ lít}$ đều ở $2\\text{ atm}$: $30\\times 20 = 2\\times (20 + 5n) \\Rightarrow n = 56$. Chọn C.',
      },
      {
        id: 'vl12_c2_cd2_q4',
        type: 'mcq',
        topicTag: 'Quá trình đẳng nhiệt & piston',
        difficulty: 'van_dung',
        prompt:
          'Một xilanh đặt thẳng đứng, đầu hở phía trên, chứa cột khí cao $8\\text{ cm}$ được bao bởi piston khối lượng $5\\text{ kg}$ và diện tích mặt cắt ngang $50\\text{ cm}^2$. Áp suất khí quyển là $10^5\\text{ Pa}$ và $g = 10\\text{ m/s}^2$. Quay xilanh $180^\\circ$ để đầu hở phía dưới (nhiệt độ không đổi) thì chiều cao của cột khí là',
        options: ['$6,5\\text{ cm}$.', '$7,3\\text{ cm}$.', '$9,8\\text{ cm}$.', '$8,7\\text{ cm}$.'],
        correctOption: 2,
        explanation:
          '$p_1 = 10^5 + \\frac{50}{50\\cdot 10^{-4}} = 1,1\\cdot 10^5\\text{ Pa}$, $p_2 = 10^5 - \\frac{50}{50\\cdot 10^{-4}} = 0,9\\cdot 10^5\\text{ Pa}$. Đẳng nhiệt: $L_2 = \\frac{p_1}{p_2}L_1 = \\frac{1,1}{0,9}\\times 8 \\approx 9,8\\text{ cm}$. Chọn C.',
      },
      {
        id: 'vl12_c2_cd2_q5',
        type: 'mcq',
        topicTag: 'Quá trình đẳng tích',
        difficulty: 'thong_hieu',
        prompt:
          'Khí trong một lốp ô tô ở nhiệt độ $2\\ ^\\circ\\text{C}$ có áp suất $5,25\\text{ atm}$. Vào ngày hè, nhiệt độ của khí trong săm xe là $35\\ ^\\circ\\text{C}$, nếu bỏ qua sự thay đổi thể tích của lốp thì áp suất của khí là',
        options: ['$5,88\\text{ atm}$.', '$5,58\\text{ atm}$.', '$91,88\\text{ atm}$.', '$30,38\\text{ atm}$.'],
        correctOption: 0,
        explanation:
          '$p_2 = \\frac{T_2}{T_1}p_1 = \\frac{35 + 273}{2 + 273}\\times 5,25 = 5,88\\text{ atm}$. Chọn A.',
      },
      {
        id: 'vl12_c2_cd2_q6',
        type: 'mcq',
        topicTag: 'Quá trình đẳng áp',
        difficulty: 'thong_hieu',
        prompt:
          'Khi tăng nhiệt độ của một lượng khí xác định từ $15\\ ^\\circ\\text{C}$ lên $63\\ ^\\circ\\text{C}$ và giữ áp suất không đổi thì thể tích tăng thêm $0,8\\text{ lít}$. Thể tích của lượng khí ở $15\\ ^\\circ\\text{C}$ là',
        options: ['$5,25\\text{ lít}$.', '$4,50\\text{ lít}$.', '$3,36\\text{ lít}$.', '$4,80\\text{ lít}$.'],
        correctOption: 3,
        explanation:
          '$\\frac{V_1 + 0,8}{63 + 273} = \\frac{V_1}{15 + 273} \\Rightarrow \\frac{V_1 + 0,8}{336} = \\frac{V_1}{288} \\Rightarrow V_1 = 4,80\\text{ lít}$. Chọn D.',
      },
      {
        id: 'vl12_c2_cd2_tf1',
        type: 'true_false',
        topicTag: 'Quá trình đẳng áp',
        difficulty: 'van_dung',
        prompt:
          'Một bình hình trụ đặt thẳng đứng chứa một lượng khí lí tưởng. Piston thủy tinh có khối lượng $0,8\\text{ kg}$ và diện tích $20\\text{ cm}^2$ chuyển động không ma sát. Ban đầu ở $20\\ ^\\circ\\text{C}$, piston cách đáy $30\\text{ cm}$. Áp suất khí quyển là $10^5\\text{ Pa}$, $g = 10\\text{ m/s}^2$. Chiếu chùm tia laze công suất $5,86\\text{ W}$ trong $10\\text{ s}$ (khí hấp thụ hoàn toàn) làm khí dãn nở đẳng áp, piston dịch chuyển lên $3\\text{ cm}$.',
        statements: [
          { text: 'Thể tích của khí ban đầu là $600\\text{ cm}^3$.', isTrue: true },
          { text: 'Áp suất của khí trong bình là $1,05\\cdot 10^5\\text{ Pa}$.', isTrue: false },
          { text: 'Năng lượng mà khí hấp thụ được sau khi chiếu xạ là $58,6\\text{ J}$.', isTrue: true },
          { text: 'Nhiệt độ của khí lúc sau là $22\\ ^\\circ\\text{C}$.', isTrue: false },
        ],
        explanation:
          'a) $V_1 = 20\\times 30 = 600\\text{ cm}^3$ (Đúng). b) $p_1 = 10^5 + \\frac{0,8\\times 10}{20\\cdot 10^{-4}} = 1,04\\cdot 10^5\\text{ Pa}$ (Sai). c) $Q = Pt = 5,86\\times 10 = 58,6\\text{ J}$ (Đúng). d) $t_2 = \\frac{33}{30}\\times 293 - 273 = 49,3\\ ^\\circ\\text{C}$ (Sai).',
      },
      {
        id: 'vl12_c2_cd2_sa1',
        type: 'short_answer',
        topicTag: 'Quá trình đẳng tích',
        difficulty: 'nhan_biet',
        prompt:
          'Một lượng khí lí tưởng có thể tích không đổi, khi nhiệt độ tăng từ $-18\\ ^\\circ\\text{C}$ lên $84\\ ^\\circ\\text{C}$ thì áp suất của khí tăng lên bao nhiêu lần?',
        correctAnswer: '1,4',
        explanation: '$\\frac{p_2}{p_1} = \\frac{T_2}{T_1} = \\frac{84 + 273}{-18 + 273} = \\frac{357}{255} = 1,4$.',
      },
      {
        id: 'vl12_c2_cd2_sa2',
        type: 'short_answer',
        topicTag: 'Quá trình đẳng áp',
        difficulty: 'nhan_biet',
        prompt:
          'Một lượng khí nhất định có thể tích $4\\text{ lít}$ ở $7\\ ^\\circ\\text{C}$. Nếu áp suất được giữ không đổi và thể tích khí tăng lên thành $5\\text{ lít}$ thì nhiệt độ của nó là bao nhiêu $^\\circ\\text{C}$?',
        correctAnswer: '77',
        explanation: '$t_2 = \\frac{V_2}{V_1}T_1 - 273 = \\frac{5}{4}\\times (7 + 273) - 273 = 77\\ ^\\circ\\text{C}$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 2 - Chủ đề 3: Phương trình trạng thái của khí lí tưởng',
    subject: 'Vật lí',
    topic: 'Phương trình trạng thái pV/T = const, phương trình Clapeyron pV = nRT, khối lượng riêng khí',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Phương trình trạng thái của một lượng khí xác định:
$$\\frac{pV}{T} = \\text{const} \\Leftrightarrow \\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2}$$

2. Phương trình Clapeyron (cho lượng khí bất kì, kể cả khi thay đổi số mol $n$):
$$pV = nRT = \\frac{m}{M}RT = \\frac{N}{N_A}RT$$
- Hằng số khí lí tưởng $R = 8,31\\text{ J/(mol}\\cdot\\text{K)}$ (chú ý đơn vị SI: $p$ tính theo $\\text{Pa}$, $V$ theo $\\text{m}^3$, $T$ theo $\\text{K}$).
- Nếu dùng $p\\ (\\text{atm})$, $V\\ (\\text{lít})$ ở ĐKTC ($1\\text{ atm}, 22,4\\text{ lít}, 273\\text{ K}$): $R \\approx 0,082\\text{ atm}\\cdot\\text{lít/(mol}\\cdot\\text{K)}$.

3. Khối lượng riêng và mật độ phân tử của khí:
$$\\rho = \\frac{m}{V} = \\frac{pM}{RT} \\propto \\frac{p}{T} \\qquad \\mu = \\frac{N}{V} = \\frac{p N_A}{RT}$$
- Tỉ số thoát khí / nạp khí khi giữ thể tích không đổi: $\\frac{n_2}{n_1} = \\frac{p_2 T_1}{p_1 T_2}$.`,
    items: [
      {
        id: 'vl12_c2_cd3_q1',
        type: 'mcq',
        topicTag: 'Phương trình trạng thái',
        difficulty: 'nhan_biet',
        prompt:
          'Một piston nhẹ bịt kín một khối khí lí tưởng trong xilanh. Ban đầu khối khí có thể tích $4\\text{ lít}$, nhiệt độ $250\\text{ K}$ và áp suất $10^5\\text{ Pa}$. Đẩy piston để nén khí thì nhiệt độ và áp suất của khí thu được lần lượt là $300\\text{ K}$ và $1,6\\cdot 10^5\\text{ Pa}$. Thể tích khí lúc này là',
        options: ['$2,0\\text{ lít}$.', '$3,0\\text{ lít}$.', '$1,5\\text{ lít}$.', '$2,5\\text{ lít}$.'],
        correctOption: 1,
        explanation:
          '$V_2 = \\frac{p_1 V_1}{T_1}\\cdot \\frac{T_2}{p_2} = \\frac{10^5\\times 4}{250}\\times \\frac{300}{1,6\\cdot 10^5} = 3\\text{ lít}$. Chọn B.',
      },
      {
        id: 'vl12_c2_cd3_q2',
        type: 'mcq',
        topicTag: 'Phương trình trạng thái',
        difficulty: 'van_dung',
        prompt:
          'Một bong bóng khí hình cầu nổi từ đáy hồ lên mặt nước thì đường kính tăng $1,5$ lần. Biết nhiệt độ ở đáy hồ là $7\\ ^\\circ\\text{C}$, nhiệt độ mặt nước là $21\\ ^\\circ\\text{C}$, $p_0 = 10^5\\text{ Pa}$, $\\rho_{\\text{nước}} = 1000\\text{ kg/m}^3$, $g = 10\\text{ m/s}^2$. Độ sâu hồ nước này khoảng',
        options: ['$48\\text{ m}$.', '$67\\text{ m}$.', '$22\\text{ m}$.', '$53\\text{ m}$.'],
        correctOption: 2,
        explanation:
          '$\\frac{V_2}{V_1} = 1,5^3$. Áp dụng $\\frac{(10^5 + 1000\\times 10\\times h)\\times 1}{7 + 273} = \\frac{10^5\\times 1,5^3}{21 + 273} \\Rightarrow h \\approx 22\\text{ m}$. Chọn C.',
      },
      {
        id: 'vl12_c2_cd3_q3',
        type: 'mcq',
        topicTag: 'Phương trình Clapeyron',
        difficulty: 'thong_hieu',
        prompt:
          'Một bình có thể tích $20\\text{ lít}$ chứa khí nitrogen ($M = 28\\text{ g/mol}$) ở áp suất $3\\cdot 10^6\\text{ Pa}$ và nhiệt độ $12\\ ^\\circ\\text{C}$. Lấy $R = 8,31\\text{ J/(mol}\\cdot\\text{K)}$. Khối lượng nitrogen trong bình là',
        options: ['$0,71\\text{ kg}$.', '$16,85\\text{ kg}$.', '$2,43\\text{ kg}$.', '$0,44\\text{ kg}$.'],
        correctOption: 0,
        explanation:
          '$m = \\frac{pV}{RT}M = \\frac{3\\cdot 10^6\\times 20\\cdot 10^{-3}}{8,31\\times (12 + 273)}\\times 28\\cdot 10^{-3} \\approx 0,71\\text{ kg}$. Chọn A.',
      },
      {
        id: 'vl12_c2_cd3_q4',
        type: 'mcq',
        topicTag: 'Khối lượng khí thay đổi',
        difficulty: 'van_dung',
        prompt:
          'Ban đầu, một bình chứa oxygen ở nhiệt độ $27\\ ^\\circ\\text{C}$ và áp suất $1,2\\cdot 10^7\\text{ Pa}$. Sau khi sử dụng một phần oxygen, khí trong bình có áp suất $9\\cdot 10^6\\text{ Pa}$ và nhiệt độ $15\\ ^\\circ\\text{C}$. Phần trăm oxygen trong bình đã được sử dụng là',
        options: ['$72\\%$.', '$78,1\\%$.', '$21,9\\%$.', '$28\\%$.'],
        correctOption: 2,
        explanation:
          '$\\frac{n - n_{\\text{sd}}}{n} = \\frac{p_2 T_1}{p_1 T_2} = \\frac{9\\cdot 10^6}{1,2\\cdot 10^7}\\times \\frac{300}{288} = \\frac{25}{32} \\Rightarrow \\frac{n_{\\text{sd}}}{n} = \\frac{7}{32} \\approx 21,9\\%$. Chọn C.',
      },
      {
        id: 'vl12_c2_cd3_q5',
        type: 'mcq',
        topicTag: 'Hỗn hợp khí Clapeyron',
        difficulty: 'van_dung',
        prompt:
          'Một bình kín dung tích $1\\text{ m}^3$ chứa $0,9\\text{ kg}$ nước và $1,6\\text{ kg}$ oxygen. Biết khối lượng mol của nước và oxygen lần lượt là $18\\text{ g/mol}$ và $32\\text{ g/mol}$, $R = 8,31\\text{ J/(mol}\\cdot\\text{K)}$. Áp suất trong bình ở nhiệt độ $500\\ ^\\circ\\text{C}$ khi toàn bộ nước biến thành hơi là',
        options: ['$3,2\\cdot 10^5\\text{ Pa}$.', '$6,4\\cdot 10^5\\text{ Pa}$.', '$1,6\\cdot 10^5\\text{ Pa}$.', '$9,6\\cdot 10^5\\text{ Pa}$.'],
        correctOption: 1,
        explanation:
          '$p = (n_{\\text{O}_2} + n_{\\text{H}_2\\text{O}})\\frac{RT}{V} = \\left(\\frac{1600}{32} + \\frac{900}{18}\\right)\\times \\frac{8,31\\times (500 + 273)}{1} \\approx 6,4\\cdot 10^5\\text{ Pa}$. Chọn B.',
      },
      {
        id: 'vl12_c2_cd3_tf1',
        type: 'true_false',
        topicTag: 'Phương trình trạng thái',
        difficulty: 'nhan_biet',
        prompt: 'Đối với một lượng khí lí tưởng nhất định:',
        statements: [
          { text: 'Không thể đồng thời tăng nhiệt độ và giảm thể tích.', isTrue: false },
          { text: 'Có thể đồng thời tăng nhiệt độ và áp suất khí.', isTrue: true },
          { text: 'Có thể tăng áp suất và thể tích trong khi giữ nhiệt độ không đổi.', isTrue: false },
          { text: 'Không thể giảm áp suất và thể tích trong khi giữ nhiệt độ không đổi.', isTrue: true },
        ],
        explanation:
          'a) Sai, có thể nén khí đồng thời làm nóng để cả $T$ tăng và $V$ giảm (khi đó $p$ tăng). b) Đúng. c) Sai và d) Đúng vì khi $T$ không đổi thì $pV = \\text{const}$, $p$ và $V$ biến thiên nghịch biến.',
      },
      {
        id: 'vl12_c2_cd3_sa1',
        type: 'short_answer',
        topicTag: 'Phương trình trạng thái',
        difficulty: 'nhan_biet',
        prompt:
          'Một lượng khí lí tưởng ở nhiệt độ $27\\ ^\\circ\\text{C}$, áp suất $1\\text{ atm}$ và thể tích $1,5\\text{ lít}$. Tăng nhiệt độ của khí lên $127\\ ^\\circ\\text{C}$ và áp suất tăng lên $2\\text{ atm}$. Thể tích của khí lúc này là bao nhiêu $\\text{lít}$?',
        correctAnswer: '1',
        explanation: '$V_2 = \\frac{T_2}{T_1}\\cdot \\frac{p_1}{p_2} V_1 = \\frac{400}{300}\\times \\frac{1}{2}\\times 1,5 = 1\\text{ lít}$.',
      },
      {
        id: 'vl12_c2_cd3_sa2',
        type: 'short_answer',
        topicTag: 'Clapeyron phân li khí',
        difficulty: 'van_dung',
        prompt:
          'Một lượng khí lí tưởng mà mỗi phân tử gồm hai nguyên tử được chứa trong bình thể tích $V$ ở áp suất $p_1$ và nhiệt độ $250\\text{ K}$. Giả sử $25\\%$ số phân tử khí bị phân li thành các nguyên tử riêng lẻ, khí thu được đưa vào bình có thể tích $2V$ ở nhiệt độ $2000\\text{ K}$ thì áp suất là $p_2$. Tỉ số $\\frac{p_2}{p_1}$ bằng bao nhiêu?',
        correctAnswer: '5',
        explanation:
          '$25\\%$ phân tử 2 nguyên tử phân li làm số mol tăng thêm $0,25$: $n_2 = 1,25n_1$. Suy ra $\\frac{p_2}{p_1} = \\frac{n_2 T_2 V_1}{n_1 T_1 V_2} = \\frac{1,25\\times 2000}{1\\times 250}\\times \\frac{1}{2} = 5$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 2 - Chủ đề 4: Áp suất và động năng phân tử khí',
    subject: 'Vật lí',
    topic: 'Áp suất khí theo mô hình ĐHPT, tốc độ căn quân phương, động năng trung bình và hằng số Boltzmann',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Áp suất chất khí theo mô hình động học phân tử:
$$p = \\frac{1}{3}\\frac{N}{V}m_0\\overline{v^2} = \\frac{1}{3}\\mu m_0\\overline{v^2} = \\frac{2}{3}\\mu\\overline{E}_d = \\frac{1}{3}\\rho\\overline{v^2}$$
trong đó $\\mu = \\frac{N}{V}$ là mật độ phân tử; $\\overline{v^2}$ là trung bình của bình phương tốc độ các phân tử.

2. Tốc độ căn quân phương:
$$v_{\\text{cqp}} = \\sqrt{\\overline{v^2}} = \\sqrt{\\frac{3p}{\\rho}} = \\sqrt{\\frac{3pV}{m}} = \\sqrt{\\frac{3RT}{M}} = \\sqrt{\\frac{3kT}{m_0}}$$
- Lưu ý đơn vị SI: $M$ phải đổi ra $\\text{kg/mol}$ (ví dụ $\\text{H}_2: 2\\cdot 10^{-3}\\text{ kg/mol}$; $\\text{O}_2: 32\\cdot 10^{-3}\\text{ kg/mol}$; $\\text{N}_2: 28\\cdot 10^{-3}\\text{ kg/mol}$).

3. Liên hệ giữa động năng trung bình của phân tử và nhiệt độ:
$$\\overline{E}_d = \\frac{3}{2}kT = \\frac{3RT}{2N_A}$$
- Hằng số Boltzmann: $k = \\frac{R}{N_A} = 1,38\\cdot 10^{-23}\\text{ J/K}$.
- Động năng trung bình chỉ phụ thuộc vào nhiệt độ tuyệt đối $T$. Trộn 2 khí đơn nguyên tử: $T = \\frac{n_1 T_1 + n_2 T_2}{n_1 + n_2}$.`,
    items: [
      {
        id: 'vl12_c2_cd4_q1',
        type: 'mcq',
        topicTag: 'Động năng trung bình',
        difficulty: 'nhan_biet',
        prompt:
          'Lấy $k = 1,38\\cdot 10^{-23}\\text{ J/K}$. Động năng trung bình của phân tử khí lí tưởng ở $37\\ ^\\circ\\text{C}$ là',
        options: [
          '$6,42\\cdot 10^{-21}\\text{ J}$.',
          '$7,66\\cdot 10^{-22}\\text{ J}$.',
          '$4,23\\cdot 10^{-21}\\text{ J}$.',
          '$8,21\\cdot 10^{-22}\\text{ J}$.',
        ],
        correctOption: 0,
        explanation:
          '$\\overline{E}_d = \\frac{3}{2}kT = 1,5\\times 1,38\\cdot 10^{-23}\\times (37 + 273) \\approx 6,42\\cdot 10^{-21}\\text{ J}$. Chọn A.',
      },
      {
        id: 'vl12_c2_cd4_q2',
        type: 'mcq',
        topicTag: 'Áp suất động học phân tử',
        difficulty: 'thong_hieu',
        prompt:
          'Một bình kín dung tích $3\\text{ lít}$ chứa $2\\text{ g}$ khí nitrogen (coi là khí lí tưởng) với tốc độ căn quân phương của phân tử khí là $150\\text{ m/s}$. Áp suất của khí trong bình là',
        options: ['$6\\text{ kPa}$.', '$3\\text{ kPa}$.', '$5\\text{ kPa}$.', '$15\\text{ kPa}$.'],
        correctOption: 2,
        explanation:
          '$p = \\frac{m\\overline{v^2}}{3V} = \\frac{2\\cdot 10^{-3}\\times 150^2}{3\\times 3\\cdot 10^{-3}} = 5000\\text{ Pa} = 5\\text{ kPa}$. Chọn C.',
      },
      {
        id: 'vl12_c2_cd4_q3',
        type: 'mcq',
        topicTag: 'Tốc độ căn quân phương',
        difficulty: 'thong_hieu',
        prompt:
          'Coi không khí là khí lí tưởng và đồng nhất có khối lượng mol là $29\\text{ g/mol}$. Lấy $k = 1,38\\cdot 10^{-23}\\text{ J/K}$, $N_A = 6,02\\cdot 10^{23}\\text{ mol}^{-1}$. Tốc độ căn quân phương của phân tử không khí ở $18\\ ^\\circ\\text{C}$ xấp xỉ',
        options: ['$236\\text{ m/s}$.', '$167\\text{ m/s}$.', '$354\\text{ m/s}$.', '$500\\text{ m/s}$.'],
        correctOption: 3,
        explanation:
          '$v_{\\text{cqp}} = \\sqrt{\\frac{3kT N_A}{M}} = \\sqrt{\\frac{3\\times 1,38\\cdot 10^{-23}\\times (18+273)\\times 6,02\\cdot 10^{23}}{29\\cdot 10^{-3}}} \\approx 500\\text{ m/s}$. Chọn D.',
      },
      {
        id: 'vl12_c2_cd4_q4',
        type: 'mcq',
        topicTag: 'Tốc độ căn quân phương',
        difficulty: 'thong_hieu',
        prompt:
          'Khối lượng mol của khí nitrogen và khí helium lần lượt là $28\\text{ g/mol}$ và $4\\text{ g/mol}$. Khí nitrogen ở nhiệt độ $t\\ (^\\circ\\text{C})$ và khí helium ở $27\\ ^\\circ\\text{C}$ có cùng tốc độ căn quân phương của phân tử. Giá trị của $t$ là',
        options: ['$189\\ ^\\circ\\text{C}$.', '$1323\\ ^\\circ\\text{C}$.', '$521\\ ^\\circ\\text{C}$.', '$1827\\ ^\\circ\\text{C}$.'],
        correctOption: 3,
        explanation:
          '$v_{\\text{cqp}} \\propto \\sqrt{\\frac{T}{M}} \\Rightarrow \\frac{T_{\\text{N}}}{28} = \\frac{27 + 273}{4} \\Rightarrow T_{\\text{N}} = 2100\\text{ K} \\Rightarrow t = 1827\\ ^\\circ\\text{C}$. Chọn D.',
      },
      {
        id: 'vl12_c2_cd4_q5',
        type: 'mcq',
        topicTag: 'Trộn khí đơn nguyên tử',
        difficulty: 'thong_hieu',
        prompt:
          'Trộn $0,5\\text{ mol}$ khí lí tưởng đơn nguyên tử ở $27\\ ^\\circ\\text{C}$ và $0,5\\text{ mol}$ khí lí tưởng đơn nguyên tử ở $37\\ ^\\circ\\text{C}$ (hệ cô lập). Hỗn hợp khí thu được có nhiệt độ là',
        options: ['$32\\ ^\\circ\\text{C}$.', '$27\\ ^\\circ\\text{C}$.', '$37\\ ^\\circ\\text{C}$.', '$30,5\\ ^\\circ\\text{C}$.'],
        correctOption: 0,
        explanation:
          'Bảo toàn nội năng $U = U_1 + U_2 \\Rightarrow t = \\frac{n_1 t_1 + n_2 t_2}{n_1 + n_2} = \\frac{0,5\\times 27 + 0,5\\times 37}{1} = 32\\ ^\\circ\\text{C}$. Chọn A.',
      },
      {
        id: 'vl12_c2_cd4_sa1',
        type: 'short_answer',
        topicTag: 'Tốc độ căn quân phương',
        difficulty: 'thong_hieu',
        prompt:
          'Một bình kín dung tích $2\\text{ lít}$ chứa $10\\text{ g}$ khí lí tưởng ở áp suất $10^5\\text{ Pa}$. Tốc độ căn quân phương của phân tử khí trong bình là bao nhiêu $\\text{m/s}$ (làm tròn đến phần nguyên)?',
        correctAnswer: '245',
        explanation:
          '$v_{\\text{cqp}} = \\sqrt{\\frac{3pV}{m}} = \\sqrt{\\frac{3\\times 10^5\\times 2\\cdot 10^{-3}}{10\\cdot 10^{-3}}} = \\sqrt{60000} \\approx 245\\text{ m/s}$.',
      },
      {
        id: 'vl12_c2_cd4_sa2',
        type: 'short_answer',
        topicTag: 'Tốc độ căn quân phương',
        difficulty: 'van_dung',
        prompt:
          'Một chất khí lí tưởng có khối lượng mol là $44\\text{ g/mol}$. Lấy $k = 1,38\\cdot 10^{-23}\\text{ J/K}$, $N_A = 6,02\\cdot 10^{23}\\text{ mol}^{-1}$. Chất khí ở nhiệt độ bằng bao nhiêu $\\text{K}$ để tốc độ căn quân phương của phân tử bằng $720\\text{ km/h}$ (làm tròn đến một chữ số thập phân)?',
        correctAnswer: '70,6',
        explanation:
          '$v_{\\text{cqp}} = 720\\text{ km/h} = 200\\text{ m/s}$. Suy ra $T = \\frac{M v_{\\text{cqp}}^2}{3k N_A} = \\frac{44\\cdot 10^{-3}\\times 200^2}{3\\times 1,38\\cdot 10^{-23}\\times 6,02\\cdot 10^{23}} \\approx 70,6\\text{ K}$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 2 - Chủ đề 5: Khí đa quá trình',
    subject: 'Vật lí',
    topic: 'Biến đổi khí qua nhiều quá trình liên tiếp, xoay ống thủy tinh, chốt chặn piston, đổ cát',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Nguyên tắc giải bài toán khí đa quá trình:
- Với một lượng khí xác định biến đổi qua nhiều quá trình liên tiếp:
$$\\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2} = \\dots = \\frac{p_n V_n}{T_n}$$
- Lập bảng tóm tắt $(p_i, V_i, T_i)$ ở từng trạng thái $1, 2, 3\\dots$

2. Các kĩ thuật đặc trưng:
- Đẩy/nén qua chốt chặn trong xilanh: trước khi piston rời chốt thì thể tích không đổi (đẳng tích), tới đúng lúc phản lực chốt $N = 0$ thì bắt đầu chuyển động đẳng áp (áp suất bằng cân bằng lực ngoài).
- Xoay ống thủy tinh $180^\\circ$ hoặc bơm thêm thủy ngân: luôn so sánh chiều dài cột khí và kiểm tra điều kiện thủy ngân có tràn ra khỏi ống hay không.
- Đổ cát từ từ lên piston: tách thành giai đoạn đẳng nhiệt (độ cao giảm, áp suất tăng) và giai đoạn vừa đun nóng vừa thêm gia trọng giữ nguyên vị trí piston (đẳng tích).`,
    items: [
      {
        id: 'vl12_c2_cd5_q1',
        type: 'mcq',
        topicTag: 'Chuỗi quá trình',
        difficulty: 'nhan_biet',
        prompt:
          'Một khối khí xác định ở trạng thái ban đầu xác định. Để đưa nhiệt độ của khí trở lại nhiệt độ ban đầu thông qua sự thay đổi trạng thái liên tiếp, cặp quá trình nào sau đây có thể thực hiện được?',
        options: [
          'Đầu tiên tăng thể tích đẳng áp, sau đó giảm áp suất đẳng tích.',
          'Đầu tiên giảm thể tích đẳng áp, sau đó giảm áp suất đẳng tích.',
          'Đầu tiên tăng áp suất đẳng tích, sau đó tăng thể tích đẳng áp.',
          'Đầu tiên giảm áp suất đẳng tích, sau đó giảm thể tích đẳng áp.',
        ],
        correctOption: 0,
        explanation:
          'Tăng $V$ đẳng áp làm $T$ tăng, sau đó giảm $p$ đẳng tích làm $T$ giảm nên có thể đưa $T$ trở lại giá trị ban đầu. Chọn A.',
      },
      {
        id: 'vl12_c2_cd5_q2',
        type: 'mcq',
        topicTag: 'Khí đa quá trình thực tế',
        difficulty: 'thong_hieu',
        prompt:
          'Một khinh khí cầu thời tiết có thể tích $3,5\\text{ m}^3$ chứa khí heli ở áp suất $76\\text{ cmHg}$ và nhiệt độ $27\\ ^\\circ\\text{C}$. Khi bay lên độ cao $6,5\\text{ km}$, áp suất bên ngoài là $36\\text{ cmHg}$ nhưng nhiệt độ khí vẫn được giữ ở $27\\ ^\\circ\\text{C}$ nhờ nguồn nhiệt. Nếu nguồn nhiệt dừng hoạt động, khí trong cầu đạt nhiệt độ khí quyển $-48\\ ^\\circ\\text{C}$ (giữ nguyên độ cao $6,5\\text{ km}$) thì thể tích khí cầu lúc này là',
        options: ['$3,47\\text{ m}^3$.', '$6,54\\text{ m}^3$.', '$9,85\\text{ m}^3$.', '$5,54\\text{ m}^3$.'],
        correctOption: 3,
        explanation:
          'Quá trình 1 (đẳng nhiệt $27\\ ^\\circ\\text{C}$): $V_2 = \\frac{76}{36}\\times 3,5 = \\frac{133}{18}\\text{ m}^3$. Quá trình 2 (đẳng áp $36\\text{ cmHg}$): $V_3 = \\frac{-48 + 273}{27 + 273} V_2 = \\frac{225}{300}\\times \\frac{133}{18} \\approx 5,54\\text{ m}^3$. Chọn D.',
      },
      {
        id: 'vl12_c2_cd5_q3',
        type: 'mcq',
        topicTag: 'Đa quá trình ống thủy tinh',
        difficulty: 'thong_hieu',
        prompt:
          'Một ống thủy tinh đủ dài đặt thẳng đứng, đầu dưới kín và đầu trên hở. Trong ống có cột thủy ngân dài $15\\text{ cm}$ bịt kín cột không khí ở $27\\ ^\\circ\\text{C}$ có chiều dài $40\\text{ cm}$. Biết $p_0 = 75\\text{ cmHg}$. Giữ nguyên nhiệt độ, quay ống $180^\\circ$ để đầu hở ở dưới, sau đó lại quay ống về vị trí thẳng đứng đầu hở ở trên. Muốn chiều dài cột khí giữ nguyên bằng chiều dài khi đầu hở ở dưới thì phải điều chỉnh nhiệt độ tới',
        options: ['$350\\ ^\\circ\\text{C}$.', '$450\\ ^\\circ\\text{C}$.', '$177\\ ^\\circ\\text{C}$.', '$227\\ ^\\circ\\text{C}$.'],
        correctOption: 2,
        explanation:
          'Lúc đầu $p_1 = 75 + 15 = 90\\text{ cmHg}$. Khi đầu hở ở dưới: $p_2 = 75 - 15 = 60\\text{ cmHg}$, $L_2 = \\frac{90}{60}\\times 40 = 60\\text{ cm}$. Quay lại đầu trên muốn giữ $L_3 = L_2 = 60\\text{ cm}$ ($p_3 = p_1 = 90\\text{ cmHg}$) thì $\\frac{p_3}{T_3} = \\frac{p_2}{T_2} \\Rightarrow T_3 = \\frac{90}{60}\\times 300 = 450\\text{ K}$? Khoan: tính lại từ trạng thái 1 ($40\\text{ cm}$ lên $60\\text{ cm}$ đẳng áp $90\\text{ cmHg}$): $T_3 = \\frac{60}{40}\\times 300 = 450\\text{ K} = 177\\ ^\\circ\\text{C}$! (Lưu ý sách tr.140 ghi $450\\ ^\\circ\\text{C}$ nhầm đơn vị $\\text{K}$ sang $^\\circ\\text{C}$, chuẩn vật lí là $450\\text{ K} = 177\\ ^\\circ\\text{C}$). Chọn C.',
      },
      {
        id: 'vl12_c2_cd5_tf1',
        type: 'true_false',
        topicTag: 'Piston có chốt chặn',
        difficulty: 'van_dung',
        prompt:
          'Một lượng khí được bịt kín trong xilanh đặt thẳng đứng (đầu hở ở trên) bởi một piston nhẹ tiết diện $50\\text{ cm}^2$, trượt không ma sát từ chốt $A$ ở trên đến chốt $B$ ở dưới với $BC = 5AB$ ($C$ là đáy xilanh). Ban đầu piston ở $A$, khí có $p_1 = 10^5\\text{ Pa}$ và $T_1 = 300\\text{ K}$. Tác dụng ngoại lực $F$ thẳng đứng hướng xuống nén từ từ đẳng nhiệt vừa chạm tới chốt $B$, rồi tăng tiếp $F$ lên $150\\text{ N}$ và giữ không đổi. Áp suất khí quyển $p_0 = 10^5\\text{ Pa}$.',
        statements: [
          { text: 'Khi piston vừa chạm tới các chốt ở $B$ thì áp suất của khí trong xilanh là $1,2\\cdot 10^5\\text{ Pa}$.', isTrue: true },
          { text: 'Khi piston vừa chạm tới các chốt ở $B$ thì ngoại lực $F = 120\\text{ N}$.', isTrue: false },
          { text: 'Khi $F = 150\\text{ N}$ thì phản lực do các chốt ở $B$ tác dụng lên piston là $50\\text{ N}$.', isTrue: true },
          { text: 'Nếu bây giờ đốt nóng khí trong xilanh thì khi piston vừa rời khỏi các chốt ở $B$, nhiệt độ của khí là $325\\text{ K}$.', isTrue: true },
        ],
        explanation:
          'a) Đẳng nhiệt: $p_2 = \\frac{AC}{BC}p_1 = \\frac{6}{5}\\times 10^5 = 1,2\\cdot 10^5\\text{ Pa}$ (Đúng). b) $F = (p_2 - p_0)S = 0,2\\cdot 10^5\\times 50\\cdot 10^{-4} = 100\\text{ N}$ (Sai). c) $N = F + (p_0 - p_2)S = 150 - 100 = 50\\text{ N}$ (Đúng). d) Rời chốt khi $N = 0 \\Rightarrow p_3 = 10^5 + \\frac{150}{50\\cdot 10^{-4}} = 1,3\\cdot 10^5\\text{ Pa} \\Rightarrow T_3 = \\frac{1,3}{1,2}\\times 300 = 325\\text{ K}$ (Đúng).',
      },
      {
        id: 'vl12_c2_cd5_sa1',
        type: 'short_answer',
        topicTag: 'Ống thủy tinh đa quá trình',
        difficulty: 'van_dung',
        prompt:
          'Một ống thủy tinh mỏng tiết diện đều dài $31\\text{ cm}$, miệng ống hướng lên trên. Cột thủy ngân đầy tới miệng ống bịt kín cột khí dài $10\\text{ cm}$. Quay ống từ từ trong mặt phẳng thẳng đứng cho đến khi miệng ở dưới (có thủy ngân tràn ra), sau đó lại quay từ từ để miệng ở trên. Coi nhiệt độ không đổi, $p_0 = 75\\text{ cmHg}$. Cuối cùng cột khí trong ống dài bao nhiêu $\\text{cm}$ (làm tròn đến một chữ số thập phân)?',
        correctAnswer: '10,7',
        explanation:
          'Quá trình $1 \\to 2$ (miệng dưới, gọi chiều dài khí là $L_2$): $10(75 + 21) = L_2[75 - (31 - L_2)] \\Rightarrow L_2 = 16\\text{ cm}$ (cột Hg còn $15\\text{ cm}$). Quá trình $2 \\to 3$ (miệng trên): $16\\times (75 - 15) = L_3\\times (75 + 15) \\Rightarrow L_3 = \\frac{16\\times 60}{90} \\approx 10,7\\text{ cm}$.',
      },
      {
        id: 'vl12_c2_cd5_sa2',
        type: 'short_answer',
        topicTag: 'Bơm thủy ngân & đun nóng',
        difficulty: 'thong_hieu',
        prompt:
          'Một ống thủy tinh thẳng đứng đầu dưới kín đủ dài chứa cột thủy ngân dài $4\\text{ cm}$ bịt kín cột khí phía dưới dài $60\\text{ cm}$ ở $27\\ ^\\circ\\text{C}$. Bơm thủy ngân từ từ vào ống cho tới khi cột khí dài $48\\text{ cm}$ (nhiệt độ không đổi). Biết $p_0 = 76\\text{ cmHg}$. Để khôi phục chiều dài cột khí về $60\\text{ cm}$ thì phải tăng nhiệt độ tới bao nhiêu $^\\circ\\text{C}$?',
        correctAnswer: '102',
        explanation:
          'Sau khi bơm giữ nguyên nhiệt độ $T_1 = T_2 = 300\\text{ K}$, $V_1 = 60S$, $V_2 = 48S$. Quá trình đun nóng là đẳng áp ($p_3 = p_2$), thể tích từ $48S$ lên $60S$: $t_3 = \\frac{60}{48}\\times 300 - 273 = 375 - 273 = 102\\ ^\\circ\\text{C}$.',
      },
      {
        id: 'vl12_c2_cd5_sa3',
        type: 'short_answer',
        topicTag: 'Đổ cát lên piston',
        difficulty: 'van_dung',
        prompt:
          'Một xilanh nhẵn đặt thẳng đứng, cột khí ở $27\\ ^\\circ\\text{C}$ bịt kín bởi piston nhẹ tiết diện $2\\text{ cm}^2$. Đổ cát từ từ lên piston để thể tích giảm một nửa (đẳng nhiệt). Sau đó tiếp tục đổ thêm cát đồng thời đun nóng giữ nguyên vị trí piston đến $177\\ ^\\circ\\text{C}$. Biết $p_0 = 10^5\\text{ Pa}, g = 10\\text{ m/s}^2$. Tổng khối lượng cát đã đổ lên piston là bao nhiêu $\\text{kg}$?',
        correctAnswer: '4',
        explanation:
          'Đẳng nhiệt ($1 \\to 2$): $p_2 = 2p_0$. Đẳng tích ($2 \\to 3$): $p_3 = \\frac{177 + 273}{27 + 273}\\times 2p_0 = 3p_0$. Ta có $p_0 + \\frac{Mg}{S} = 3p_0 \\Rightarrow M = \\frac{2p_0 S}{g} = \\frac{2\\cdot 10^5\\times 2\\cdot 10^{-4}}{10} = 4\\text{ kg}$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 2 - Chủ đề 6: Đồ thị quá trình biến đổi trạng thái khí',
    subject: 'Vật lí',
    topic: 'Đọc và phân tích đồ thị (p, V), (p, 1/V), (V, T), (p, T), so sánh áp suất và thể tích qua độ dốc',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Đồ thị quá trình đẳng nhiệt ($p = nRT\\cdot \\frac{1}{V}$):
- Trong hệ $(p, V)$: đường hyperbol (đường nằm xa gốc tọa độ hơn có nhiệt độ $T$ cao hơn).
- Trong hệ $(p, 1/V)$: đoạn thẳng hướng về gốc tọa độ $O$ (độ dốc càng lớn thì $T$ càng cao).

2. Đồ thị quá trình đẳng áp ($V = \\frac{nR}{p}\\cdot T$):
- Trong hệ $(V, T(\\text{K}))$: đường thẳng kéo dài qua gốc $O$. Đường có độ dốc càng lớn ứng với áp suất $p$ càng nhỏ ($\\tan\\alpha = \\frac{nR}{p}$).
- Trong hệ $(V, t(^\\circ\\text{C}))$: đường thẳng cắt trục hoành tại $-273\\ ^\\circ\\text{C}$.

3. Đồ thị quá trình đẳng tích ($p = \\frac{nR}{V}\\cdot T$):
- Trong hệ $(p, T(\\text{K}))$: đường thẳng kéo dài qua gốc $O$. Đường có độ dốc càng lớn ứng với thể tích $V$ càng nhỏ ($\\tan\\alpha = \\frac{nR}{V}$).
- Trong hệ $(p, t(^\\circ\\text{C}))$: đường thẳng cắt trục hoành tại $-273\\ ^\\circ\\text{C}$.

4. Mẹo đọc đoạn thẳng bất kì trên $(p, V)$ hoặc $(p, T)$:
- Trên $(p, V)$: Tích $pV$ tỉ lệ với $T$; điểm tiếp xúc hyperbol cao nhất tại trung điểm đoạn thẳng giảm dần có nhiệt độ cực đại.
- Trên $(p, T)$ hoặc $(V, T)$: Kẻ tia phụ từ gốc $O(0,0)$ đi qua các trạng thái để so sánh $V$ hoặc $p$.`,
    items: [
      {
        id: 'vl12_c2_cd6_q1',
        type: 'mcq',
        topicTag: 'Đồ thị đẳng nhiệt',
        difficulty: 'nhan_biet',
        prompt:
          'Trên đồ thị áp suất $p$ theo thể tích $V$ của một lượng khí lí tưởng xác định, xét hai đường đẳng nhiệt $A$ và $B$ sao cho ở cùng một thể tích $V_0$, áp suất trên đường $B$ lớn hơn áp suất trên đường $A$. Liên hệ đúng giữa nhiệt độ $T_A$ và $T_B$ là',
        options: ['$T_A > T_B$.', '$T_A \\ge T_B$.', '$T_A = T_B$.', '$T_A < T_B$.'],
        correctOption: 3,
        explanation:
          'Cùng thể tích $V_0$, theo phương trình trạng thái $T \\propto p$, đường $B$ nằm phía trên nên $p_B > p_A \\Rightarrow T_A < T_B$. Chọn D.',
      },
      {
        id: 'vl12_c2_cd6_q2',
        type: 'mcq',
        topicTag: 'Đồ thị đẳng áp',
        difficulty: 'nhan_biet',
        prompt:
          'Trên đồ thị thể tích $V$ theo nhiệt độ tuyệt đối $T$ của một khối khí lí tưởng xác định, hai đường đẳng áp $A$ và $B$ là hai tia xuất phát từ gốc $O$, trong đó tia $B$ nằm dốc hơn tia $A$. Liên hệ đúng giữa $p_A$ và $p_B$ là',
        options: ['$p_A > p_B$.', '$p_A \\ge p_B$.', '$p_A = p_B$.', '$p_A < p_B$.'],
        correctOption: 0,
        explanation:
          'Ta có $V = \\frac{nR}{p}T$; hệ số góc $\\frac{nR}{p}$ càng lớn thì $p$ càng nhỏ. Tia $B$ dốc hơn nên $p_B < p_A \\Rightarrow p_A > p_B$. Chọn A.',
      },
      {
        id: 'vl12_c2_cd6_q3',
        type: 'mcq',
        topicTag: 'Đồ thị đa quá trình',
        difficulty: 'thong_hieu',
        prompt:
          'Một lượng khí lí tưởng ở trạng thái $A$ ($0\\ ^\\circ\\text{C}, 2\\text{ atm}, 3\\text{ lít}$) biến đổi đẳng tích sang trạng thái $B$ có nhiệt độ $207\\ ^\\circ\\text{C}$, sau đó biến đổi đẳng nhiệt sang trạng thái $C$ có áp suất bằng $p_A$. Giá trị của $p_B$ và $V_C$ lần lượt là',
        options: [
          '$p_B = 3,5\\text{ atm}$ và $V_C = 1,7\\text{ lít}$.',
          '$p_B \\approx 3,5\\text{ atm}$ và $V_C \\approx 5,3\\text{ lít}$.',
          '$p_B = 1,5\\text{ atm}$ và $V_C = 1,7\\text{ lít}$.',
          '$p_B = 1,5\\text{ atm}$ và $V_C = 5,3\\text{ lít}$.',
        ],
        correctOption: 1,
        explanation:
          'Đẳng tích $A \\to B$: $p_B = \\frac{207+273}{273}\\times 2 \\approx 3,52\\text{ atm}$. Đẳng nhiệt $B \\to C$: $V_C = \\frac{p_B}{p_C} V_B \\approx \\frac{3,52}{2}\\times 3 \\approx 5,3\\text{ lít}$. Chọn B.',
      },
      {
        id: 'vl12_c2_cd6_q4',
        type: 'mcq',
        topicTag: 'Đồ thị đa quá trình',
        difficulty: 'van_dung',
        prompt:
          'Một khối khí lí tưởng ban đầu ở trạng thái 1 ($p_1, V_1, T_1$), biến đổi đẳng tích sang trạng thái 2 ($p_2, V_1, T_2$), rồi đẳng áp sang trạng thái 3 ($p_2, V_3, T_3$), và cuối cùng quay về trạng thái 1 theo một đường thẳng đi qua gốc tọa độ trên đồ thị $(p, V)$. Nhiệt độ tuyệt đối $T_3$ bằng',
        options: [
          '$\\sqrt{T_1 T_2}$.',
          '$\\frac{T_2^2}{T_1}$.',
          '$\\frac{T_1^2}{T_2}$.',
          '$\\frac{T_1 T_2}{T_1 + T_2}$.',
        ],
        correctOption: 1,
        explanation:
          'Vì $3 \\to 1$ nằm trên đường thẳng qua gốc $O$ của $(p,V)$ nên $\\frac{p_1}{V_1} = \\frac{p_3}{V_3} = \\frac{p_2}{V_3} \\Rightarrow \\frac{V_2}{V_3} = \\frac{p_1}{p_2}$. Mặt khác $\\frac{V_2}{V_3} = \\frac{T_2}{T_3}$ và $\\frac{p_1}{p_2} = \\frac{T_1}{T_2} \\Rightarrow T_3 = \\frac{T_2^2}{T_1}$. Chọn B.',
      },
      {
        id: 'vl12_c2_cd6_tf1',
        type: 'true_false',
        topicTag: 'Đồ thị (p, T) và định luật I NĐLH',
        difficulty: 'thong_hieu',
        prompt:
          'Một lượng khí lí tưởng nhất định chuyển từ trạng thái $A$ sang trạng thái $B$ được biểu diễn bằng một đoạn thẳng từ $A$ đến $B$ nằm trên đường thẳng đi qua gốc tọa độ trên đồ thị $(p, T(\\text{K}))$ với $T_B > T_A$.',
        statements: [
          { text: 'Khí thực hiện công trong quá trình này.', isTrue: false },
          { text: 'Nội năng của khí tăng trong quá trình này.', isTrue: true },
          { text: 'Nhiệt lượng mà khí nhận được bằng độ tăng nội năng của nó trong quá trình này.', isTrue: true },
          { text: 'Nhiệt lượng mà khí nhận được bằng công mà nó thực hiện trong quá trình này.', isTrue: false },
        ],
        explanation:
          'a) Đoạn thẳng đi qua gốc $O$ trên $(p, T)$ là quá trình đẳng tích ($V_A = V_B$), nên $A = 0$ (Sai). b) $T_B > T_A \\Rightarrow \\Delta U > 0$ (Đúng). c) Do $A = 0 \\Rightarrow \\Delta U = Q > 0$ (Đúng). d) Sai.',
      },
      {
        id: 'vl12_c2_cd6_sa1',
        type: 'short_answer',
        topicTag: 'Đồ thị (p, T)',
        difficulty: 'nhan_biet',
        prompt:
          'Trên đồ thị áp suất $p$ theo nhiệt độ tuyệt đối $T(\\text{K})$, một lượng khí lí tưởng biến đổi theo đường thẳng đi qua gốc tọa độ từ trạng thái $A(1\\text{ atm};\\ 273\\text{ K})$ đến trạng thái $B$ có áp suất $2\\text{ atm}$. Nhiệt độ của khối khí ở trạng thái $B$ là bao nhiêu $^\\circ\\text{C}$?',
        correctAnswer: '273',
        explanation:
          'Quá trình đẳng tích nên $T_B = \\frac{p_B}{p_A}T_A = \\frac{2}{1}\\times 273 = 546\\text{ K}$, suy ra $t_B = 546 - 273 = 273\\ ^\\circ\\text{C}$.',
      },
      {
        id: 'vl12_c2_cd6_sa2',
        type: 'short_answer',
        topicTag: 'Đồ thị (p, T) thoát khí',
        difficulty: 'van_dung',
        prompt:
          'Một lượng khí lí tưởng có khối lượng $m_1$ đựng trong bình thể tích không đổi. Trên đồ thị $(p, T)$ (hai trục chia cùng tỉ lệ đơn vị), tia $O\\to 1$ hợp với trục $OT$ góc $60^\\circ$ và tia $O\\to 2$ hợp với trục $OT$ góc $45^\\circ$ (do có khí thoát ra ngoài nên từ trạng thái 1 sang 2 khối lượng giảm còn $m_2$). Tỉ số $\\frac{m_1}{m_2}$ bằng bao nhiêu (làm tròn đến hai chữ số thập phân)?',
        correctAnswer: '1,73',
        explanation:
          'Ta có $p = \\frac{mR}{MV}T \\Rightarrow m \\propto \\frac{p}{T} = \\tan\\alpha$. Do đó $\\frac{m_1}{m_2} = \\frac{\\tan 60^\\circ}{\\tan 45^\\circ} = \\sqrt{3} \\approx 1,73$.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 2 - Chủ đề 7: Các khối khí đồng thời biến đổi',
    subject: 'Vật lí',
    topic: 'Hai hay nhiều khối khí ngăn bởi piston di động, thanh nối piston hoặc cột thủy ngân trong ống chữ U',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Quan hệ số mol giữa các khối khí:
Từ phương trình Clapeyron $n = \\frac{pV}{RT}$:
$$n_1 : n_2 : n_3 : \\dots = \\frac{p_1 V_1}{T_1} : \\frac{p_2 V_2}{T_2} : \\frac{p_3 V_3}{T_3} : \\dots$$
Nếu không có rò rỉ hay pha trộn giữa các ngăn thì tỉ lệ số mol giữa các khối khí luôn không đổi:
$$\\frac{p_1 V_1 / T_1}{p_2 V_2 / T_2} = \\frac{p'_1 V'_1 / T'_1}{p'_2 V'_2 / T'_2}$$

2. Điều kiện ràng buộc hình học & cơ học:
- Tổng thể tích hai ngăn trong bình kín không đổi: $V'_A + V'_B = V_A + V_B$.
- Nếu piston trơn nằm ngang cân bằng: $p'_A = p'_B$.
- Nếu piston thẳng đứng có khối lượng $m$, tiết diện $S$: $p_{\\text{dưới}} = p_{\\text{trên}} + \\frac{mg}{S}$.`,
    items: [
      {
        id: 'vl12_c2_cd7_q1',
        type: 'mcq',
        topicTag: 'Hai khối khí trong bình chia đôi',
        difficulty: 'van_dung',
        prompt:
          'Một piston trơn cách nhiệt chia bình kín thành hai phần $A$ và $B$. Ban đầu khí trong hai phần có thể tích, nhiệt độ tuyệt đối và áp suất giống nhau là $V_0, T_0, p_0$. Giữ nhiệt độ khí $B$ không đổi đồng thời đốt nóng khí $A$ đến nhiệt độ $T$ thì khi cân bằng áp suất của khí $A$ đo được là $p$. Biểu thức xác định $T$ theo $T_0, p_0, p$ là',
        options: [
          '$T = T_0\\left(\\frac{p_0}{2p} - 1\\right)$.',
          '$T = T_0\\left(\\frac{2p_0}{p} - 1\\right)$.',
          '$T = T_0\\left(\\frac{p}{2p_0} - 1\\right)$.',
          '$T = T_0\\left(\\frac{2p}{p_0} - 1\\right)$.',
        ],
        correctOption: 3,
        explanation:
          'Khí $B$ đẳng nhiệt nên $V_B = \\frac{p_0}{p}V_0 \\Rightarrow V_A = 2V_0 - V_B = \\left(2 - \\frac{p_0}{p}\\right)V_0$. Số mol bằng nhau nên $\\frac{V_A}{V_B} = \\frac{T}{T_0} \\Rightarrow T = T_0\\left(\\frac{2p}{p_0} - 1\\right)$. Chọn D.',
      },
      {
        id: 'vl12_c2_cd7_q2',
        type: 'mcq',
        topicTag: 'Hai khối khí biến đổi nhiệt độ',
        difficulty: 'thong_hieu',
        prompt:
          'Một piston trơn cách nhiệt chia bình kín thành hai phần $A$ và $B$. Ban đầu piston đứng yên, khí ở hai phần có tỉ số nhiệt độ tuyệt đối $T_A : T_B = 3 : 2$ và tỉ số thể tích $V_A : V_B = 2 : 1$. Bây giờ tăng nhiệt độ của khí $A$ lên $127\\ ^\\circ\\text{C}$ và giảm nhiệt độ khí $B$ xuống $-73\\ ^\\circ\\text{C}$. Khi piston cân bằng thì tỉ số thể tích $V\'_A : V\'_B$ là',
        options: ['$\\frac{8}{3}$.', '$\\frac{3}{2}$.', '$\\frac{5}{2}$.', '$\\frac{2}{1}$.'],
        correctOption: 0,
        explanation:
          '$\\frac{n_A}{n_B} = \\frac{V_A T_B}{V_B T_A} = 2\\times \\frac{2}{3} = \\frac{4}{3}$. Khi cân bằng $p\'_A = p\'_B$, nên $\\frac{V\'_A}{V\'_B} = \\frac{n_A}{n_B}\\cdot \\frac{T\'_A}{T\'_B} = \\frac{4}{3}\\times \\frac{400}{200} = \\frac{8}{3}$. Chọn A.',
      },
      {
        id: 'vl12_c2_cd7_q3',
        type: 'mcq',
        topicTag: 'Hai khối khí mở chốt piston',
        difficulty: 'van_dung',
        prompt:
          'Một piston cách nhiệt bị chốt lại chia bình kín thành hai phần $A, B$ có $V_A : V_B = 3 : 2$. Ban đầu khí $A$ ở $177\\ ^\\circ\\text{C}$, $1,5\\text{ atm}$ và khí $B$ ở $27\\ ^\\circ\\text{C}$, $1,2\\text{ atm}$. Tháo chốt để piston trượt không ma sát và cả hai khí đạt đến nhiệt độ phòng $27\\ ^\\circ\\text{C}$. Khi piston dừng lại, áp suất khí $A$ là',
        options: ['$1,12\\text{ atm}$.', '$1,05\\text{ atm}$.', '$1,08\\text{ atm}$.', '$0,90\\text{ atm}$.'],
        correctOption: 2,
        explanation:
          '$\\frac{n_A}{n_B} = \\frac{1,5\\times 3}{1,2\\times 2}\\times \\frac{300}{450} = \\frac{5}{4}$. Sau cùng cùng nhiệt độ $27\\ ^\\circ\\text{C}$ và áp suất bằng nhau nên $\\frac{V\'_A}{V\'_B} = \\frac{5}{4} \\Rightarrow V\'_B = \\frac{4}{9}(V_A + V_B) = \\frac{4}{9}V$. Khí $B$ đẳng nhiệt: $p\'_B = \\frac{V_B}{V\'_B} p_B = \\frac{2/5}{4/9}\\times 1,2 = 1,08\\text{ atm}$. Chọn C.',
      },
      {
        id: 'vl12_c2_cd7_q4',
        type: 'mcq',
        topicTag: 'Hai khối khí mở chốt',
        difficulty: 'van_dung',
        prompt:
          'Một piston cách nhiệt bị chốt chia bình kín thành hai phần $A, B$ có thể tích bằng nhau, cùng ở $27\\ ^\\circ\\text{C}$, $p_A = 2\\text{ atm}$, $p_B = 1\\text{ atm}$. Tháo chốt, giữ nguyên nhiệt độ $A$ đồng thời đốt nóng khí $B$ đến $127\\ ^\\circ\\text{C}$. Khi ổn định, áp suất khí $A$ là',
        options: ['$1,0\\text{ atm}$.', '$1,5\\text{ atm}$.', '$1,2\\text{ atm}$.', '$1,7\\text{ atm}$.'],
        correctOption: 3,
        explanation:
          '$\\frac{n_A}{n_B} = 2 \\Rightarrow \\frac{V\'_A}{V\'_B} = 2\\times \\frac{300}{400} = \\frac{3}{2} \\Rightarrow V\'_A = \\frac{3}{5}V$. Khí $A$ đẳng nhiệt: $p\'_A = \\frac{0,5V}{0,6V}\\times 2 = \\frac{5}{3} \\approx 1,7\\text{ atm}$. Chọn D.',
      },
      {
        id: 'vl12_c2_cd7_q5',
        type: 'mcq',
        topicTag: 'Ba buồng khí cân bằng',
        difficulty: 'thong_hieu',
        prompt:
          'Một bình hình trụ kín đặt nằm ngang có hai piston trơn chia khí trong bình thành ba buồng $A, B, C$. Khi nhiệt độ khí ở ba buồng giống nhau thì $V_A : V_B : V_C = 2 : 3 : 4$. Để khí trong ba buồng có thể tích bằng nhau thì tỉ số nhiệt độ tuyệt đối $T_A : T_B : T_C$ là',
        options: ['$2 : 3 : 4$.', '$4 : 3 : 2$.', '$6 : 4 : 3$.', '$3 : 4 : 6$.'],
        correctOption: 2,
        explanation:
          'Lúc đầu $p, T$ bằng nhau nên $n_A : n_B : n_C = 2 : 3 : 4$. Lúc sau $p\', V\'$ bằng nhau nên $T \\propto \\frac{1}{n} \\Rightarrow T_A : T_B : T_C = \\frac{1}{2} : \\frac{1}{3} : \\frac{1}{4} = 6 : 4 : 3$. Chọn C.',
      },
    ],
  },

  {
    title: 'VL12 - Chương 2 - Chủ đề 8: Định luật I nhiệt động lực học cho chất khí',
    subject: 'Vật lí',
    topic: 'Nội năng khí lí tưởng U = (i/2)nRT, công A = -pΔV, định luật I NĐLH trong các quá trình và chu trình',
    grade: 'Lớp 12',
    sourceFileName: VAT_LI_12_TAP_1_SOURCE_FILE,
    isActiveForAi: true,
    knowledgeSummary: `1. Nội năng của khí lí tưởng:
- Với khí lí tưởng đơn nguyên tử: $U = N\\overline{E}_d = \\frac{3}{2}nRT = \\frac{3}{2}pV$.
- Với khí lí tưởng có $i$ bậc tự do: $U = \\frac{i}{2}nRT = \\frac{i}{2}pV$ ($i = 3$ đơn nguyên tử, $i = 5$ hai nguyên tử ở nhiệt độ thường).
- Độ biến thiên nội năng chỉ phụ thuộc $\\Delta T$: $\\Delta U = \\frac{i}{2}nR\\Delta T = \\frac{i}{2}(p_2 V_2 - p_1 V_1)$.

2. Công và Định luật I NĐLH cho chất khí:
$$\\Delta U = A + Q$$
- Công trong quá trình đẳng áp: $A = -p\\Delta V = -p(V_2 - V_1)$.
- Tổng quát trên đồ thị $(p, V)$: $|A|$ bằng diện tích hình phẳng giới hạn bởi đường quá trình và trục $OV$; khí giãn nở ($V$ tăng) thì $A < 0$; khí bị nén ($V$ giảm) thì $A > 0$.

3. Các quá trình đặc biệt & Chu trình:
- Đoạn nhiệt ($Q = 0$): $\\Delta U = A$.
- Đẳng tích ($A = 0$): $\\Delta U = Q$.
- Đẳng nhiệt ($\\Delta U = 0$): $A = -Q$.
- Chu trình khép kín ($\\Delta U_{\\text{ct}} = 0$): $A_{\\text{ct}} + Q_{\\text{ct}} = 0$.`,
    items: [
      {
        id: 'vl12_c2_cd8_q1',
        type: 'mcq',
        topicTag: 'Định luật I trong quá trình đẳng nhiệt',
        difficulty: 'nhan_biet',
        prompt:
          'Một xilanh và piston dẫn nhiệt tốt bịt kín một khối khí lí tưởng nhất định. Xilanh cố định và nhiệt độ môi trường không đổi. Đẩy piston từ từ đi xuống để nén khí một khoảng nhất định thì khí',
        options: [
          'nhận công và nội năng không đổi.',
          'tỏa nhiệt và nội năng tăng.',
          'có áp suất giảm.',
          'tỏa nhiệt và nội năng giảm.',
        ],
        correctOption: 0,
        explanation:
          'Thể tích giảm nên khí nhận công ($A > 0$). Do dẫn nhiệt tốt và nhiệt độ môi trường không đổi nên nhiệt độ khí không đổi $\\Rightarrow \\Delta U = 0$ (nội năng không đổi). Chọn A.',
      },
      {
        id: 'vl12_c2_cd8_q2',
        type: 'mcq',
        topicTag: 'Định luật I quá trình đẳng áp',
        difficulty: 'thong_hieu',
        prompt:
          'Một khối khí lí tưởng biến đổi đẳng áp ở áp suất $0,4\\cdot 10^5\\text{ Pa}$ từ thể tích $2\\text{ dm}^3$ sang thể tích $4\\text{ dm}^3$. Biết khí hấp thụ $300\\text{ J}$ nhiệt lượng trong quá trình này. Nội năng của khí',
        options: ['tăng $220\\text{ J}$.', 'giảm $220\\text{ J}$.', 'tăng $380\\text{ J}$.', 'giảm $380\\text{ J}$.'],
        correctOption: 0,
        explanation:
          '$A = -p\\Delta V = -0,4\\cdot 10^5\\times (4 - 2)\\cdot 10^{-3} = -80\\text{ J}$. Suy ra $\\Delta U = A + Q = -80 + 300 = +220\\text{ J}$. Chọn A.',
      },
      {
        id: 'vl12_c2_cd8_q3',
        type: 'mcq',
        topicTag: 'Nội năng và Định luật I',
        difficulty: 'van_dung',
        prompt:
          'Một piston nhẹ tiết diện $50\\text{ cm}^2$ bịt kín một khối khí lí tưởng trong xilanh thẳng đứng (miệng trên). Lúc đầu piston cách đáy $0,5\\text{ m}$ và nhiệt độ khí là $27\\ ^\\circ\\text{C}$. Làm nóng từ từ cho đến khi khí hấp thụ $600\\text{ J}$ thì piston cách đáy $0,8\\text{ m}$. Biết $U = \\alpha T$ và áp suất khí quyển là $10^5\\text{ Pa}$. Giá trị của $\\alpha$ là',
        options: ['$4,2\\text{ J/K}$.', '$5,3\\text{ J/K}$.', '$2,5\\text{ J/K}$.', '$3,7\\text{ J/K}$.'],
        correctOption: 2,
        explanation:
          'Đẳng áp $p = 10^5\\text{ Pa}$: $A = -10^5\\times (0,8 - 0,5)\\times 50\\cdot 10^{-4} = -150\\text{ J}$; $T_2 = \\frac{0,8}{0,5}\\times 300 = 480\\text{ K}$. Do $\\alpha(T_2 - T_1) = A + Q \\Rightarrow \\alpha = \\frac{-150 + 600}{480 - 300} = 2,5\\text{ J/K}$. Chọn C.',
      },
      {
        id: 'vl12_c2_cd8_tf1',
        type: 'true_false',
        topicTag: 'Chu trình khép kín',
        difficulty: 'van_dung',
        prompt:
          'Một khối khí lí tưởng nhất định thực hiện chu trình $A\\to B\\to C\\to A$: $A$ ($1\\text{ m}^3;\\ 3\\cdot 10^5\\text{ Pa}$; $T_A = 900\\text{ K}$) $\\to B$ ($1\\text{ m}^3;\\ 10^5\\text{ Pa}$) đẳng tích $\\to C$ ($3\\text{ m}^3;\\ 10^5\\text{ Pa}$) đẳng áp $\\to A$ đẳng nhiệt nhận công $3,6\\cdot 10^5\\text{ J}$.',
        statements: [
          { text: 'Nhiệt độ của khí ở trạng thái $B$ là $300\\text{ K}$.', isTrue: true },
          { text: 'Trong quá trình $B\\to C$, khí thực hiện công $3\\cdot 10^5\\text{ J}$.', isTrue: false },
          { text: 'Trong quá trình $C\\to A$, khí tỏa nhiệt $3,6\\cdot 10^5\\text{ J}$.', isTrue: true },
          { text: 'Trong cả chu trình $A\\to B\\to C\\to A$, khí nhận nhiệt lượng $6\\cdot 10^4\\text{ J}$.', isTrue: false },
        ],
        explanation:
          'a) $T_B = \\frac{1}{3}\\times 900 = 300\\text{ K}$ (Đúng). b) $A_{BC} = -10^5(3 - 1) = -2\\cdot 10^5\\text{ J}$ nên khí thực hiện công $2\\cdot 10^5\\text{ J}$ (Sai). c) Đẳng nhiệt $Q_{CA} = -A_{CA} = -3,6\\cdot 10^5\\text{ J}$ (Đúng). d) $Q_{\\text{ct}} = -(A_{BC} + A_{CA}) = -1,6\\cdot 10^5\\text{ J}$ nên khí tỏa nhiệt $1,6\\cdot 10^5\\text{ J}$ (Sai).',
      },
      {
        id: 'vl12_c2_cd8_tf2',
        type: 'true_false',
        topicTag: 'Đẳng tích và đẳng áp',
        difficulty: 'thong_hieu',
        prompt:
          'Một khối khí lí tưởng nhất định có nhiệt độ ban đầu $300\\text{ K}$ và áp suất $10^5\\text{ Pa}$. Nếu trải qua quá trình đẳng tích, khí hấp thụ nhiệt lượng $300\\text{ J}$ thì nhiệt độ tăng thêm $100\\text{ K}$. Nếu từ trạng thái ban đầu trải qua quá trình đẳng áp, khí hấp thụ nhiệt lượng $800\\text{ J}$ thì nhiệt độ tăng thêm $200\\text{ K}$.',
        statements: [
          { text: 'Trong quá trình đẳng áp, độ tăng nội năng của khí là $800\\text{ J}$.', isTrue: false },
          { text: 'Trong quá trình đẳng áp, khí thực hiện công $200\\text{ J}$.', isTrue: true },
          { text: 'Trong quá trình đẳng áp, thể tích khí tăng thêm $2\\text{ lít}$.', isTrue: true },
          { text: 'Ở trạng thái ban đầu thể tích khí là $8\\text{ lít}$.', isTrue: false },
        ],
        explanation:
          'a) $\\Delta U \\propto \\Delta T \\Rightarrow \\Delta U_2 = \\frac{200}{100}\\times 300 = 600\\text{ J}$ (Sai). b) $A_2 = \\Delta U_2 - Q_2 = 600 - 800 = -200\\text{ J}$ (Đúng). c) $\\Delta V = \\frac{200}{10^5} = 2\\cdot 10^{-3}\\text{ m}^3 = 2\\text{ lít}$ (Đúng). d) Đẳng áp $\\frac{V_2}{V_0} = \\frac{500}{300} \\Rightarrow \\Delta V = \\frac{2}{3}V_0 = 2 \\Rightarrow V_0 = 3\\text{ lít}$ (Sai).',
      },
      {
        id: 'vl12_c2_cd8_sa1',
        type: 'short_answer',
        topicTag: 'Đẳng áp & định luật I',
        difficulty: 'thong_hieu',
        prompt:
          'Một khối khí lí tưởng nhất định chuyển từ trạng thái $A$ ($4\\text{ dm}^3;\\ 200\\text{ K}$) sang trạng thái $B$ ($300\\text{ K}$) thông qua quá trình đẳng áp với áp suất $10^5\\text{ Pa}$. Biết khí hấp thụ $500\\text{ J}$ nhiệt lượng trong quá trình. Độ tăng nội năng của khí là bao nhiêu $\\text{J}$?',
        correctAnswer: '300',
        explanation:
          '$V_B = \\frac{300}{200}\\times 4 = 6\\text{ dm}^3$. Suy ra $\\Delta U = A + Q = -10^5(6 - 4)\\cdot 10^{-3} + 500 = 300\\text{ J}$.',
      },
      {
        id: 'vl12_c2_cd8_sa2',
        type: 'short_answer',
        topicTag: 'Khí đơn nguyên tử trên đồ thị (p, V)',
        difficulty: 'van_dung',
        prompt:
          'Một lượng khí lí tưởng đơn nguyên tử biến đổi theo đoạn thẳng từ trạng thái $A(V_A = 2\\text{ dm}^3;\\ p_A = 1,5\\cdot 10^5\\text{ Pa})$ đến trạng thái $B(V_B = 6\\text{ dm}^3;\\ p_B = 3,0\\cdot 10^5\\text{ Pa})$. Nhiệt lượng mà khí hấp thụ trong quá trình này là bao nhiêu $\\text{J}$?',
        correctAnswer: '3150',
        explanation:
          '$\\Delta U = \\frac{3}{2}(p_B V_B - p_A V_A) = \\frac{3}{2}(3,0\\times 6 - 1,5\\times 2)\\cdot 10^5\\cdot 10^{-3} = 2250\\text{ J}$. Công khí thực hiện: $-A = \\frac{1}{2}(1,5 + 3,0)(6 - 2)\\cdot 10^5\\cdot 10^{-3} = 900\\text{ J} \\Rightarrow A = -900\\text{ J}$. Vậy $Q = \\Delta U - A = 2250 + 900 = 3150\\text{ J}$.',
      },
    ],
  },
  {
    title: 'VL12 - Chương 1 - Chuyên đề Thực hành & Thí nghiệm Vật lí Nhiệt (31 câu chuẩn)',
    subject: 'Vật lí',
    topic: 'Thí nghiệm đo nhiệt dung riêng, nhiệt nóng chảy riêng, nhiệt hóa hơi riêng, truyền nhiệt & nội năng',
    grade: 'Lớp 12',
    sourceFileName: 'THÍ NGHIỆM VẬT LÝ (Phần Nhiệt học).pdf',
    isActiveForAi: true,
    knowledgeSummary: `1. Thí nghiệm đo nhiệt dung riêng của nước:
- Dụng cụ: Biến áp nguồn, oát kế (tích hợp đo thời gian), nhiệt kế điện tử, nhiệt lượng kế (có vỏ cách nhiệt, dây điện trở, que khuấy), cân điện tử.
- Công thức: $c = \\frac{P\\cdot\\Delta t}{m\\cdot\\Delta T} = \\frac{UIt}{m(T - T_0)}$.
- Thực tế có hao phí nhiệt ra bình, que khuấy và môi trường nên $Q_{\\text{tỏa}} > Q_{\\text{nước thu}} \\Rightarrow c_{\\text{đo}} > c_{\\text{thực}}$.

2. Thí nghiệm đo nhiệt nóng chảy riêng của nước đá:
- Đang nóng chảy ở $0^\\circ\\text{C}$, nhiệt độ không đổi (đoạn nằm ngang trên đồ thị $T-t$).
- Công thức chuẩn & bù trừ nhiệt môi trường: $\\lambda = \\frac{P\\cdot t}{\\Delta m_{\\text{điện}}}$ với $\\Delta m_{\\text{điện}} = m_A - m_B$ (2 phễu) hoặc $\\Delta m_{\\text{điện}} = (m_2 - m_1) - m_{\\text{mt}}$ (2 giai đoạn cùng thời gian $t$).

3. Thí nghiệm đo nhiệt hóa hơi riêng của nước:
- Đo ở trạng thái nước đang sôi ($100^\\circ\\text{C}$ không đổi, không dùng nhiệt kế).
- Công thức: $L = \\frac{P(\\tau_Q - \\tau_P)}{m_P - m_Q}$. Nếu bỏ qua hao phí nhiệt ra môi trường thì $L_{\\text{đo}} > L_{\\text{thực}}$.`,
    items: VAT_LI_12_EXPERIMENT_QUESTIONS.map((q) => ({
      id: q.id,
      type: q.type,
      topicTag: q.topicTag,
      difficulty: q.difficulty,
      prompt: q.prompt,
      ...(q.options ? { options: q.options } : {}),
      ...(q.correctOption !== undefined ? { correctOption: q.correctOption } : {}),
      ...(q.statements ? { statements: q.statements } : {}),
      ...(q.correctAnswer !== undefined ? { correctAnswer: q.correctAnswer } : {}),
      explanation: q.explanation,
    })),
  },
];

export function getMissingVatLi12Tap1Packs(
  existingMaterials: ReferenceMaterial[]
): ReferencePackDraft[] {
  const existingTitles = new Set(
    existingMaterials.map((m) => m.title.trim().toLowerCase())
  );
  return VAT_LI_12_TAP_1_PACKS.filter(
    (pack) => !existingTitles.has(pack.title.trim().toLowerCase())
  );
}

export async function importVatLi12Tap1PackForTeacher(
  teacherId: string,
  existingMaterials: ReferenceMaterial[]
): Promise<{ importedCount: number; skippedCount: number }> {
  const missing = getMissingVatLi12Tap1Packs(existingMaterials);
  if (missing.length === 0) {
    return { importedCount: 0, skippedCount: VAT_LI_12_TAP_1_PACKS.length };
  }

  for (const pack of missing) {
    await createReferenceMaterialsChunked({
      ...pack,
      teacherId,
    });
  }

  return {
    importedCount: missing.length,
    skippedCount: VAT_LI_12_TAP_1_PACKS.length - missing.length,
  };
}
