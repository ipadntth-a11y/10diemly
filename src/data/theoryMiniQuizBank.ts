import { ALL_THEORY_CHAPTERS } from './physicsTheoryCurriculum';

export interface TheoryMiniQuizMcq {
  id: string;
  type: 'mcq';
  prompt: string;
  options: [string, string, string, string];
  correctOption: number;
  explanation: string;
}

export interface TheoryMiniQuizTf {
  id: string;
  type: 'true_false';
  prompt: string;
  correctBool: boolean;
  explanation: string;
}

export type TheoryMiniQuizQuestion = TheoryMiniQuizMcq | TheoryMiniQuizTf;

export const THEORY_MINI_QUIZ_BY_FORM_ID: Record<string, TheoryMiniQuizQuestion[]> = {
  // ============================================================================
  // VẬT LÍ 10
  // ============================================================================
  vl10_ch1_t1_f1: [
    {
      id: 'mq_vl10_1_1_1',
      type: 'mcq',
      prompt: 'Trình tự hợp lí của các bước trong phương pháp thực nghiệm Vật lí là gì?',
      options: [
        'Xác định vấn đề → Quan sát, thu thập thông tin → Đưa ra dự đoán → Thí nghiệm kiểm tra → Kết luận.',
        'Đưa ra kết luận trước → Làm thí nghiệm → Thu thập thông tin → Đặt câu hỏi.',
        'Làm thí nghiệm ngẫu nhiên → Ghi số liệu → Bỏ qua giả thuyết.',
        'Chỉ sử dụng tính toán toán học, không cần thí nghiệm kiểm chứng.',
      ],
      correctOption: 0,
      explanation: 'Phương pháp thực nghiệm bắt đầu từ quan sát/vấn đề, nêu giả thuyết dự đoán, thí nghiệm kiểm tra rồi rút ra kết luận.',
    },
    {
      id: 'mq_vl10_1_1_2',
      type: 'mcq',
      prompt: 'Trong hệ đơn vị quốc tế SI, 7 đơn vị cơ bản bao gồm những đơn vị nào sau đây?',
      options: [
        'm, kg, s, A, K, mol, cd.',
        'm, g, h, V, °C, mol, W.',
        'km, kg, s, N, J, K, A.',
        'cm, kg, phút, A, K, Pa, Hz.',
      ],
      correctOption: 0,
      explanation: '7 đơn vị cơ bản trong hệ SI là mét (m), kilôgam (kg), giây (s), ampe (A), kelvin (K), mol và candela (cd).',
    },
    {
      id: 'mq_vl10_1_1_3',
      type: 'true_false',
      prompt: 'Khi tiến hành thí nghiệm điện có nguồn điện áp cao, được phép chạm tay trực tiếp vào mạch đang đóng công tắc miễn là đứng trên sàn gỗ.',
      correctBool: false,
      explanation: 'Quy tắc an toàn yêu cầu luôn ngắt nguồn điện trước khi lắp hoặc chỉnh sửa mạch điện để tránh điện giật và chập cháy.',
    },
  ],

  vl10_ch1_t2_f1: [
    {
      id: 'mq_vl10_1_2_1',
      type: 'mcq',
      prompt: 'Cách viết kết quả đo đại lượng $X$ đúng quy tắc làm tròn sai số là:',
      options: [
        '$X = \\bar{X} \\pm \\Delta X$, trong đó $\\Delta X$ thường lấy tối đa 1 hoặc 2 chữ số có nghĩa.',
        '$X = \\bar{X} \\pm \\Delta X$, với $\\Delta X$ giữ lại toàn bộ chữ số thập phân sau dấu phẩy.',
        '$X = \\bar{X} \\cdot \\delta X$ với mọi đại lượng.',
        'Chỉ ghi giá trị trung bình $\\bar{X}$, không cần ghi sai số.',
      ],
      correctOption: 0,
      explanation: 'Sai số tuyệt đối $\\Delta X$ làm tròn đến tối đa 2 chữ số có nghĩa, còn $\\bar{X}$ làm tròn đến cùng bậc thập phân với $\\Delta X$.',
    },
    {
      id: 'mq_vl10_1_2_2',
      type: 'mcq',
      prompt: 'Nếu đại lượng đo gián tiếp $F = \\frac{x \\cdot y^2}{z}$ thì sai số tỉ đối $\\delta F$ được tính theo công thức nào?',
      options: [
        '$\\delta F = \\delta x + 2\\delta y + \\delta z$.',
        '$\\delta F = \\delta x + 2\\delta y - \\delta z$.',
        '$\\delta F = \\frac{\\delta x \\cdot \\delta y^2}{\\delta z}$.',
        '$\\delta F = \\delta x + \\delta y + \\delta z$.',
      ],
      correctOption: 0,
      explanation: 'Sai số tỉ đối của tích hoặc thương luôn bằng TỔNG các sai số tỉ đối của từng thừa số (nhân thêm số mũ).',
    },
    {
      id: 'mq_vl10_1_2_3',
      type: 'true_false',
      prompt: 'Sai số ngẫu nhiên có thể được giảm bớt bằng cách lặp lại phép đo nhiều lần và lấy giá trị trung bình cộng.',
      correctBool: true,
      explanation: 'Đúng! Đo lặp lại nhiều lần rồi lấy trung bình giúp hạn chế ảnh hưởng của các yếu tố ngẫu nhiên.',
    },
  ],

  vl10_ch1_t2_f2: [
    {
      id: 'mq_vl10_1_3_1',
      type: 'mcq',
      prompt: 'Thứ nguyên của lực $F = m \\cdot a$ theo 3 đại lượng cơ bản $M, L, T$ là:',
      options: [
        '$[F] = M \\cdot L \\cdot T^{-2}$.',
        '$[F] = M \\cdot L^2 \\cdot T^{-2}$.',
        '$[F] = M \\cdot L \\cdot T^{-1}$.',
        '$[F] = M \\cdot L^{-1} \\cdot T^{-2}$.',
      ],
      correctOption: 0,
      explanation: 'Khối lượng có thứ nguyên $M$, gia tốc có thứ nguyên $L \\cdot T^{-2}$, nên lực có thứ nguyên $M \\cdot L \\cdot T^{-2}$.',
    },
    {
      id: 'mq_vl10_1_3_2',
      type: 'mcq',
      prompt: 'Biết công cơ học $A = F \\cdot s$ và động năng $W_{\\text{đ}} = \\frac{1}{2}mv^2$. Hai đại lượng này có mối quan hệ thứ nguyên như thế nào?',
      options: [
        'Cùng thứ nguyên $M \\cdot L^2 \\cdot T^{-2}$.',
        'Khác thứ nguyên vì một cái là tích với lực, một cái với $v^2$.',
        'Công có thứ nguyên $M \\cdot L \\cdot T^{-2}$ còn động năng là $M \\cdot L^2 \\cdot T^{-1}$.',
        'Động năng là đại lượng không có thứ nguyên.',
      ],
      correctOption: 0,
      explanation: 'Cả công và năng lượng đều có cùng đơn vị Joule ($\\text{J}$) và thứ nguyên $M \\cdot L^2 \\cdot T^{-2}$.',
    },
    {
      id: 'mq_vl10_1_3_3',
      type: 'true_false',
      prompt: 'Trong một phương trình vật lí đúng $X = Y + Z$, các số hạng $X$, $Y$ và $Z$ bắt buộc phải có cùng thứ nguyên.',
      correctBool: true,
      explanation: 'Theo nguyên tắc đồng nhất thứ nguyên, chỉ cộng/trừ và so sánh được các đại lượng có cùng thứ nguyên.',
    },
  ],

  vl10_ch2_t1_f1: [
    {
      id: 'mq_vl10_2_1_1',
      type: 'mcq',
      prompt: 'Phát biểu nào sau đây đúng khi phân biệt quãng đường $s$ và độ lớn độ dịch chuyển $d$?',
      options: [
        'Quãng đường luôn dương hoặc bằng 0 và luôn $\\ge |d|$; chỉ bằng $d$ khi vật đi thẳng không đổi chiều.',
        'Quãng đường và độ dịch chuyển luôn bằng nhau trong mọi chuyển động.',
        'Độ dịch chuyển là đại lượng vô hướng còn quãng đường là đại lượng vectơ.',
        'Nếu vật quay về đúng vị trí ban đầu thì quãng đường bằng $0$.',
      ],
      correctOption: 0,
      explanation: 'Khi vật chuyển động thẳng và không đổi chiều thì quãng đường bằng độ lớn độ dịch chuyển; nếu đổi chiều hoặc đi cong thì $s > |\\vec{d}|$.',
    },
    {
      id: 'mq_vl10_2_1_2',
      type: 'mcq',
      prompt: 'Một học sinh đi bộ $400\\text{ m}$ theo hướng Đông rồi quay ngược lại đi $150\\text{ m}$ theo hướng Tây. Quãng đường và độ lớn độ dịch chuyển của học sinh lần lượt là:',
      options: [
        '$s = 550\\text{ m}$; $d = 250\\text{ m}$.',
        '$s = 250\\text{ m}$; $d = 550\\text{ m}$.',
        '$s = 550\\text{ m}$; $d = 550\\text{ m}$.',
        '$s = 400\\text{ m}$; $d = 150\\text{ m}$.',
      ],
      correctOption: 0,
      explanation: 'Quãng đường $s = 400 + 150 = 550\\text{ m}$; độ lớn độ dịch chuyển $d = |400 - 150| = 250\\text{ m}$.',
    },
    {
      id: 'mq_vl10_2_1_3',
      type: 'true_false',
      prompt: 'Vận tốc trung bình được xác định bằng thương số giữa vectơ độ dịch chuyển và thời gian: $\\vec{v}_{\\text{tb}} = \\frac{\\vec{d}}{\\Delta t}$.',
      correctBool: true,
      explanation: 'Đúng! Tốc độ trung bình dùng quãng đường ($v = s/t$), còn vận tốc trung bình dùng độ dịch chuyển ($\\vec{v} = \\vec{d}/\\Delta t$).',
    },
  ],

  vl10_ch2_t1_f2: [
    {
      id: 'mq_vl10_2_2_1',
      type: 'mcq',
      prompt: 'Công thức cộng vận tốc tổng quát liên hệ vận tốc tuyệt đối $\\vec{v}_{13}$, vận tốc tương đối $\\vec{v}_{12}$ và vận tốc kéo theo $\\vec{v}_{23}$ là:',
      options: [
        '$\\vec{v}_{13} = \\vec{v}_{12} + \\vec{v}_{23}$.',
        '$\\vec{v}_{12} = \\vec{v}_{13} + \\vec{v}_{23}$.',
        '$\\vec{v}_{13} = \\vec{v}_{12} - \\vec{v}_{23}$ trong mọi trường hợp.',
        '$v_{13} = v_{12} + v_{23}$ luôn đúng bất kể hướng chuyển động.',
      ],
      correctOption: 0,
      explanation: 'Công thức cộng vận tốc viết dưới dạng vectơ là $\\vec{v}_{13} = \\vec{v}_{12} + \\vec{v}_{23}$.',
    },
    {
      id: 'mq_vl10_2_2_2',
      type: 'mcq',
      prompt: 'Một ca nô chạy xuôi dòng trên sông với vận tốc so với nước là $v_1$, nước chảy với vận tốc $v_2$. Vận tốc của ca nô so với bờ là:',
      options: [
        '$v = v_1 + v_2$.',
        '$v = |v_1 - v_2|$.',
        '$v = \\sqrt{v_1^2 + v_2^2}$.',
        '$v = \\frac{v_1 + v_2}{2}$.',
      ],
      correctOption: 0,
      explanation: 'Khi chạy xuôi dòng, $\\vec{v}_{12}$ và $\\vec{v}_{23}$ cùng hướng nên $v_{13} = v_1 + v_2$.',
    },
    {
      id: 'mq_vl10_2_2_3',
      type: 'true_false',
      prompt: 'Quỹ đạo và vận tốc của một vật có tính tương đối, phụ thuộc vào hệ quy chiếu được chọn.',
      correctBool: true,
      explanation: 'Đúng! Cùng một vật nhưng xét trong các hệ quy chiếu khác nhau sẽ có quỹ đạo và vận tốc khác nhau.',
    },
  ],

  vl10_ch2_t2_f1: [
    {
      id: 'mq_vl10_2_3_1',
      type: 'mcq',
      prompt: 'Trên đồ thị độ dịch chuyển – thời gian ($d - t$) của chuyển động thẳng, hệ số góc (độ dốc) của đường biểu diễn cho biết đại lượng nào?',
      options: [
        'Vận tốc tức thời (hoặc vận tốc trong đoạn thẳng đều).',
        'Gia tốc của vật.',
        'Quãng đường đi được.',
        'Lực tác dụng lên vật.',
      ],
      correctOption: 0,
      explanation: 'Độ dốc $\\frac{\\Delta d}{\\Delta t}$ trên đồ thị $(d - t)$ chính là vận tốc $v$.',
    },
    {
      id: 'mq_vl10_2_3_2',
      type: 'mcq',
      prompt: 'Trong chuyển động thẳng biến đổi đều, diện tích hình phẳng giới hạn bởi đường biểu diễn trên đồ thị $(v - t)$ và trục thời gian biểu thị:',
      options: [
        'Độ dịch chuyển $d$ của vật trong khoảng thời gian đó.',
        'Gia tốc trung bình của vật.',
        'Khối lượng của vật.',
        'Động năng ban đầu của vật.',
      ],
      correctOption: 0,
      explanation: 'Phần diện tích dưới đường $(v - t)$ bằng độ dịch chuyển $d$ (nếu nằm phía trên trục $t$ là độ dịch chuyển dương).',
    },
    {
      id: 'mq_vl10_2_3_3',
      type: 'true_false',
      prompt: 'Vật chuyển động thẳng chậm dần đều khi vectơ vận tốc $\\vec{v}$ và vectơ gia tốc $\\vec{a}$ ngược chiều nhau ($a \\cdot v < 0$).',
      correctBool: true,
      explanation: 'Đúng! Khi $\\vec{a}$ ngược chiều $\\vec{v}$ (tức $a \\cdot v < 0$), độ lớn vận tốc giảm dần theo thời gian (chậm dần đều).',
    },
  ],

  vl10_ch2_t3_f1: [
    {
      id: 'mq_vl10_2_4_1',
      type: 'mcq',
      prompt: 'Sự rơi tự do là chuyển động của vật:',
      options: [
        'Chỉ dưới tác dụng của trọng lực (bỏ qua lực cản không khí).',
        'Chịu thêm lực nâng của không khí luôn bằng trọng lực.',
        'Thẳng đều với vận tốc không đổi ngay từ lúc thả.',
        'Có gia tốc phụ thuộc tỉ lệ thuận với khối lượng vật.',
      ],
      correctOption: 0,
      explanation: 'Rơi tự do là chuyển động thẳng nhanh dần đều theo phương thẳng đứng, chiều từ trên xuống, chỉ chịu tác dụng của trọng lực.',
    },
    {
      id: 'mq_vl10_2_4_2',
      type: 'mcq',
      prompt: 'Tại cùng một nơi trên Trái Đất và bỏ qua sức cản không khí, công thức tính thời gian rơi tự do từ độ cao $h$ (vận tốc đầu $v_0 = 0$) là:',
      options: [
        '$t = \\sqrt{\\frac{2h}{g}}$.',
        '$t = \\frac{h}{g}$.',
        '$t = \\sqrt{2gh}$.',
        '$t = \\frac{2h}{g}$.',
      ],
      correctOption: 0,
      explanation: 'Từ $h = \\frac{1}{2}gt^2 \\Rightarrow t = \\sqrt{\\frac{2h}{g}}$; tốc độ chạm đất là $v = \\sqrt{2gh}$.',
    },
    {
      id: 'mq_vl10_2_4_3',
      type: 'true_false',
      prompt: 'Ở cùng một vị trí trên Trái Đất, vật nặng luôn rơi tự do nhanh hơn vật nhẹ.',
      correctBool: false,
      explanation: 'Sai! Trong rơi tự do (không có lực cản), mọi vật đều rơi với cùng một gia tốc $g$ không phụ thuộc khối lượng.',
    },
  ],

  vl10_ch2_t3_f2: [
    {
      id: 'mq_vl10_2_5_1',
      type: 'mcq',
      prompt: 'Trong chuyển động ném ngang từ độ cao $h$ với vận tốc đầu $v_0$ (bỏ qua lực cản), tầm bay xa $L$ bằng:',
      options: [
        '$L = v_0 \\sqrt{\\frac{2h}{g}}$.',
        '$L = \\frac{v_0^2}{2g}$.',
        '$L = \\frac{1}{2}gt^2$.',
        '$L = v_0 \\cdot \\frac{h}{g}$.',
      ],
      correctOption: 0,
      explanation: 'Thành phần ngang chuyển động thẳng đều $x = v_0 t$, thời gian rơi $t = \\sqrt{2h/g} \\Rightarrow L = v_0\\sqrt{2h/g}$.',
    },
    {
      id: 'mq_vl10_2_5_2',
      type: 'mcq',
      prompt: 'Khi ném xiên một vật với cùng tốc độ đầu $v_0$ từ mặt đất (bỏ qua lực cản), góc ném $\\alpha$ nào cho tầm bay xa lớn nhất?',
      options: [
        '$\\alpha = 45^\\circ$.',
        '$\\alpha = 30^\\circ$.',
        '$\\alpha = 60^\\circ$.',
        '$\\alpha = 90^\\circ$.',
      ],
      correctOption: 0,
      explanation: 'Tầm bay xa $L = \\frac{v_0^2 \\sin(2\\alpha)}{g}$ đạt cực đại khi $\\sin(2\\alpha) = 1 \\Rightarrow \\alpha = 45^\\circ$.',
    },
    {
      id: 'mq_vl10_2_5_3',
      type: 'true_false',
      prompt: 'Tại điểm cao nhất của quỹ đạo ném xiên, vận tốc toàn phần của vật bằng $0$.',
      correctBool: false,
      explanation: 'Sai! Tại đỉnh quỹ đạo, thành phần thẳng đứng $v_y = 0$, nhưng thành phần nằm ngang $v_x = v_0\\cos\\alpha$ vẫn khác $0$.',
    },
  ],

  vl10_ch3_t1_f1: [
    {
      id: 'mq_vl10_3_1_1',
      type: 'mcq',
      prompt: 'Theo định luật I Newton, nếu hợp lực tác dụng lên vật bằng $\\vec{0}$ thì vật sẽ:',
      options: [
        'Đứng yên hoặc tiếp tục chuyển động thẳng đều.',
        'Chuyển động chậm dần rồi dừng lại ngay lập tức.',
        'Chuyển động tròn đều.',
        'Chuyển động nhanh dần đều.',
      ],
      correctOption: 0,
      explanation: 'Định luật I Newton (quán tính): Nếu không có lực hoặc hợp lực bằng $\\vec{0}$, vật giữ nguyên trạng thái đứng yên hoặc thẳng đều.',
    },
    {
      id: 'mq_vl10_3_1_2',
      type: 'mcq',
      prompt: 'Hai lực đồng quy có độ lớn $F_1 = 6\\text{ N}$ và $F_2 = 8\\text{ N}$ hợp với nhau góc $90^\\circ$. Độ lớn hợp lực là:',
      options: [
        '$10\\text{ N}$.',
        '$14\\text{ N}$.',
        '$2\\text{ N}$.',
        '$48\\text{ N}$.',
      ],
      correctOption: 0,
      explanation: 'Khi hai lực vuông góc: $F = \\sqrt{F_1^2 + F_2^2} = \\sqrt{6^2 + 8^2} = 10\\text{ N}$.',
    },
    {
      id: 'mq_vl10_3_1_3',
      type: 'true_false',
      prompt: 'Lực và phản lực trong định luật III Newton luôn cùng phương, ngược chiều, cùng độ lớn và tác dụng vào CÙNG một vật nên tự triệt tiêu nhau.',
      correctBool: false,
      explanation: 'Sai! Cặp lực – phản lực tác dụng vào HAI vật khác nhau nên KHÔNG bao giờ triệt tiêu nhau.',
    },
  ],

  vl10_ch3_t2_f1: [
    {
      id: 'mq_vl10_3_2_1',
      type: 'mcq',
      prompt: 'Công thức xác định độ lớn lực ma sát trượt là:',
      options: [
        '$F_{\\text{ms}} = \\mu \\cdot N$.',
        '$F_{\\text{ms}} = \\mu \\cdot m$.',
        '$F_{\\text{ms}} = \\frac{N}{\\mu}$.',
        '$F_{\\text{ms}} = \\rho \\cdot g \\cdot V$.',
      ],
      correctOption: 0,
      explanation: 'Lực ma sát trượt có độ lớn tỉ lệ với áp lực $N$: $F_{\\text{ms}} = \\mu N$, không phụ thuộc diện tích tiếp xúc.',
    },
    {
      id: 'mq_vl10_3_2_2',
      type: 'mcq',
      prompt: 'Độ lớn lực đẩy Archimedes tác dụng lên vật nhúng trong chất lỏng có khối lượng riêng $\\rho$ là:',
      options: [
        '$F_A = \\rho \\cdot g \\cdot V_{\\text{chìm}}$.',
        '$F_A = \\rho \\cdot g \\cdot V_{\\text{vật}}$ kể cả khi vật nổi.',
        '$F_A = m_{\\text{vật}} \\cdot g$ trong mọi trường hợp.',
        '$F_A = \\mu \\cdot N$.',
      ],
      correctOption: 0,
      explanation: 'Lực đẩy Archimedes bằng trọng lượng phần chất lỏng bị vật chiếm chỗ: $F_A = \\rho g V_{\\text{chìm}}$.',
    },
    {
      id: 'mq_vl10_3_2_3',
      type: 'true_false',
      prompt: 'Áp lực $N$ tác dụng lên mặt phẳng nghiêng góc $\\alpha$ (khi không có lực kéo theo phương vuông góc) có độ lớn $N = mg\\cos\\alpha$.',
      correctBool: true,
      explanation: 'Đúng! Chiếu lên phương vuông góc với mặt nghiêng ta có $N = P\\cos\\alpha = mg\\cos\\alpha$.',
    },
  ],

  vl10_ch3_t3_f1: [
    {
      id: 'mq_vl10_3_3_1',
      type: 'mcq',
      prompt: 'Moment của lực $\\vec{F}$ đối với một trục quay có cánh tay đòn $d$ được tính theo công thức:',
      options: [
        '$M = F \\cdot d$ (với $d$ là khoảng cách từ trục quay đến giá của lực).',
        '$M = \\frac{F}{d}$.',
        '$M = F \\cdot \\sin\\alpha$ (không phụ thuộc khoảng cách).',
        '$M = m \\cdot g \\cdot h$.',
      ],
      correctOption: 0,
      explanation: 'Moment lực $M = F \\cdot d$ (đơn vị $\\text{N}\\cdot\\text{m}$), trong đó $d$ là cánh tay đòn vuông góc từ trục quay đến giá lực.',
    },
    {
      id: 'mq_vl10_3_3_2',
      type: 'mcq',
      prompt: 'Hai điều kiện cân bằng tổng quát của một vật rắn có trục quay cố định (hoặc vật rắn tự do) là:',
      options: [
        'Tổng các lực bằng $\\vec{0}$ và tổng các moment lực đối với trục quay bất kì bằng $0$.',
        'Chỉ cần tổng các lực bằng $\\vec{0}$ là đủ.',
        'Chỉ cần tổng moment lực khác $0$.',
        'Vận tốc và gia tốc đều khác $0$.',
      ],
      correctOption: 0,
      explanation: 'Vật rắn cân bằng khi $\\sum \\vec{F} = \\vec{0}$ (không tịnh tiến) và $\\sum M = 0$ (không quay).',
    },
    {
      id: 'mq_vl10_3_3_3',
      type: 'true_false',
      prompt: 'Ngẫu lực là hệ hai lực song song, ngược chiều, có độ lớn bằng nhau và cùng đặt vào một vật, chỉ gây tác dụng làm quay vật.',
      correctBool: true,
      explanation: 'Đúng! Hợp lực của ngẫu lực bằng $\\vec{0}$ nên không gây gia tốc tịnh tiến, chỉ tạo moment quay $M = F \\cdot d$.',
    },
  ],

  vl10_ch4_t1_f1: [
    {
      id: 'mq_vl10_4_1_1',
      type: 'mcq',
      prompt: 'Công của một lực không đổi $F$ làm vật dịch chuyển một đoạn $d$, biết góc hợp bởi $\\vec{F}$ và $\\vec{d}$ là $\\alpha$, được tính bằng:',
      options: [
        '$A = F \\cdot d \\cdot \\cos\\alpha$.',
        '$A = F \\cdot d \\cdot \\sin\\alpha$.',
        '$A = \\frac{F \\cdot d}{\\cos\\alpha}$.',
        '$A = F \\cdot t$.',
      ],
      correctOption: 0,
      explanation: 'Công cơ học $A = F d \\cos\\alpha$. Khi $\\alpha = 90^\\circ$ thì $\\cos 90^\\circ = 0$ nên lực vuông góc hướng chuyển động không sinh công.',
    },
    {
      id: 'mq_vl10_4_1_2',
      type: 'mcq',
      prompt: 'Đơn vị chuẩn SI của công suất $P = \\frac{A}{t}$ là:',
      options: [
        'Watt ($\\text{W}$), với $1\\text{ W} = 1\\text{ J/s}$.',
        'Joule ($\\text{J}$).',
        'Newton ($\\text{N}$).',
        'Kilowatt giờ ($\\text{kWh}$).',
      ],
      correctOption: 0,
      explanation: 'Công suất đo tốc độ sinh công $P = A/t$, đơn vị SI là Watt ($\\text{W}$). Lưu ý $\\text{kWh}$ là đơn vị của công/năng lượng.',
    },
    {
      id: 'mq_vl10_4_1_3',
      type: 'true_false',
      prompt: 'Khi ô tô chuyển động đều với vận tốc $\\vec{v}$ dưới lực kéo cùng hướng $\\vec{F}$, công suất tức thời của động cơ bằng $P = F \\cdot v$.',
      correctBool: true,
      explanation: 'Đúng! $P = \\frac{A}{t} = \\frac{F \\cdot s}{t} = F \\cdot v$.',
    },
  ],

  vl10_ch4_t2_f1: [
    {
      id: 'mq_vl10_4_2_1',
      type: 'mcq',
      prompt: 'Khi chỉ có trọng lực (hoặc lực đàn hồi) tác dụng lên vật, cơ năng $W = W_{\\text{đ}} + W_{\\text{t}}$ của vật sẽ:',
      options: [
        'Được bảo toàn (không đổi theo thời gian).',
        'Luôn tăng gấp đôi khi vật rơi xuống.',
        'Luôn giảm dần về $0$.',
        'Chỉ bảo toàn khi vật đứng yên.',
      ],
      correctOption: 0,
      explanation: 'Định luật bảo toàn cơ năng: Khi không có lực ma sát hay lực cản sinh công, cơ năng $W = \\frac{1}{2}mv^2 + mgh = \\text{hằng số}$.',
    },
    {
      id: 'mq_vl10_4_2_2',
      type: 'mcq',
      prompt: 'Nếu vận tốc của một vật tăng lên gấp đôi trong khi khối lượng không đổi thì động năng của vật thay đổi thế nào?',
      options: [
        'Tăng lên 4 lần.',
        'Tăng lên 2 lần.',
        'Giảm đi một nửa.',
        'Không thay đổi.',
      ],
      correctOption: 0,
      explanation: 'Vì $W_{\\text{đ}} = \\frac{1}{2}mv^2$ tỉ lệ với bình phương vận tốc nên $v$ tăng 2 lần thì $W_{\\text{đ}}$ tăng $2^2 = 4$ lần.',
    },
    {
      id: 'mq_vl10_4_2_3',
      type: 'true_false',
      prompt: 'Hiệu suất $H = \\frac{W_{\\text{có ích}}}{W_{\\text{toàn phần}}} \\cdot 100\\%$ của một máy cơ thực tế luôn nhỏ hơn $100\\%$ do có hao phí (ma sát, tỏa nhiệt).',
      correctBool: true,
      explanation: 'Đúng! Thực tế luôn tồn tại lực cản/ma sát làm hao phí năng lượng nên $H < 100\\%$.',
    },
  ],

  vl10_ch5_t1_f1: [
    {
      id: 'mq_vl10_5_1_1',
      type: 'mcq',
      prompt: 'Biểu thức định nghĩa vectơ động lượng $\\vec{p}$ của một vật khối lượng $m$ chuyển động với vận tốc $\\vec{v}$ là:',
      options: [
        '$\\vec{p} = m\\vec{v}$, có đơn vị $\\text{kg}\\cdot\\text{m/s}$.',
        '$\\vec{p} = \\frac{1}{2}m\\vec{v}^2$.',
        '$\\vec{p} = m\\vec{a}$.',
        '$\\vec{p} = \\frac{\\vec{v}}{m}$.',
      ],
      correctOption: 0,
      explanation: 'Động lượng là đại lượng vectơ cùng hướng với vận tốc: $\\vec{p} = m\\vec{v}$, đơn vị $\\text{kg}\\cdot\\text{m/s}$ (hoặc $\\text{N}\\cdot\\text{s}$).',
    },
    {
      id: 'mq_vl10_5_1_2',
      type: 'mcq',
      prompt: 'Động lượng toàn phần của một hệ vật được bảo toàn khi:',
      options: [
        'Hệ là hệ cô lập (tổng ngoại lực tác dụng lên hệ bằng $\\vec{0}$).',
        'Vật trong hệ chỉ chuyển động nhanh dần.',
        'Có ngoại lực rất lớn tác dụng lâu dài lên hệ.',
        'Các vật va chạm mềm thì động lượng luôn bị mất đi.',
      ],
      correctOption: 0,
      explanation: 'Động lượng của hệ cô lập (hoặc tổng ngoại lực bằng $\\vec{0}$) luôn bảo toàn trong cả va chạm đàn hồi lẫn va chạm mềm.',
    },
    {
      id: 'mq_vl10_5_1_3',
      type: 'true_false',
      prompt: 'Xung lượng của lực $\\vec{F}\\Delta t$ tác dụng trong khoảng thời gian $\\Delta t$ bằng độ biến thiên động lượng $\\Delta \\vec{p}$ của vật.',
      correctBool: true,
      explanation: 'Đúng! $\\vec{F}\\Delta t = \\Delta \\vec{p} = \\vec{p}_2 - \\vec{p}_1$.',
    },
  ],

  vl10_ch6_t1_f1: [
    {
      id: 'mq_vl10_6_1_1',
      type: 'mcq',
      prompt: 'Trong chuyển động tròn đều bán kính $R$, mối liên hệ giữa tốc độ dài $v$, tốc độ góc $\\omega$ và gia tốc hướng tâm $a_{\\text{ht}}$ là:',
      options: [
        '$v = \\omega R$; $a_{\\text{ht}} = \\frac{v^2}{R} = \\omega^2 R$.',
        '$v = \\frac{\\omega}{R}$; $a_{\\text{ht}} = \\frac{v}{R^2}$.',
        '$v = \\omega R^2$; $a_{\\text{ht}} = \\omega R$.',
        '$a_{\\text{ht}} = 0$ vì tốc độ dài không đổi.',
      ],
      correctOption: 0,
      explanation: 'Dù tốc độ dài không đổi nhưng hướng vận tốc liên tục đổi nên vật luôn có gia tốc hướng tâm $a_{\\text{ht}} = v^2/R = \\omega^2 R$.',
    },
    {
      id: 'mq_vl10_6_1_2',
      type: 'mcq',
      prompt: 'Đơn vị chuẩn của tốc độ góc $\\omega = \\frac{2\\pi}{T} = 2\\pi f$ trong hệ SI là:',
      options: [
        '$\\text{rad/s}$.',
        '$\\text{m/s}$.',
        '$\\text{Hz}$.',
        'vòng/phút.',
      ],
      correctOption: 0,
      explanation: 'Tốc độ góc đo góc quét trong 1 giây, đơn vị chuẩn SI là radian trên giây ($\\text{rad/s}$).',
    },
    {
      id: 'mq_vl10_6_1_3',
      type: 'true_false',
      prompt: 'Lực hướng tâm là một loại lực mới hoàn toàn khác biệt, không phải là hợp lực của trọng lực, lực căng hay lực ma sát.',
      correctBool: false,
      explanation: 'Sai! Lực hướng tâm KHÔNG phải lực mới, mà là hợp lực (hoặc thành phần lực) hướng vào tâm quỹ đạo tròn.',
    },
  ],

  vl10_ch6_t2_f1: [
    {
      id: 'mq_vl10_6_2_1',
      type: 'mcq',
      prompt: 'Trong giới hạn đàn hồi của lò xo có độ cứng $k$, công thức định luật Hooke cho độ lớn lực đàn hồi là:',
      options: [
        '$F_{\\text{đh}} = k \\cdot |\\Delta l|$.',
        '$F_{\\text{đh}} = \\frac{k}{|\\Delta l|}$.',
        '$F_{\\text{đh}} = \\frac{1}{2}k(\\Delta l)^2$.',
        '$F_{\\text{đh}} = k \\cdot l_0$.',
      ],
      correctOption: 0,
      explanation: 'Độ lớn lực đàn hồi tỉ lệ thuận với độ biến dạng $|\\Delta l|$: $F_{\\text{đh}} = k|\\Delta l|$.',
    },
    {
      id: 'mq_vl10_6_2_2',
      type: 'mcq',
      prompt: 'Áp suất tại độ sâu $h$ trong lòng chất lỏng đứng yên có khối lượng riêng $\\rho$ (với áp suất khí quyển $p_0$) là:',
      options: [
        '$p = p_0 + \\rho g h$.',
        '$p = p_0 - \\rho g h$.',
        '$p = \\frac{\\rho g}{h}$.',
        '$p = p_0 \\cdot \\rho g h$.',
      ],
      correctOption: 0,
      explanation: 'Càng xuống sâu $h$ trong chất lỏng thì áp suất càng tăng thêm $\\Delta p = \\rho g h$, nên $p = p_0 + \\rho g h$.',
    },
    {
      id: 'mq_vl10_6_2_3',
      type: 'true_false',
      prompt: 'Khi vật vượt quá giới hạn đàn hồi và bị biến dạng dẻo, lực thôi tác dụng nhưng vật không thể tự lấy lại hình dạng ban đầu.',
      correctBool: true,
      explanation: 'Đúng! Giới hạn đàn hồi là ngưỡng mà qua đó vật chuyển sang biến dạng dẻo (mất tính đàn hồi hoàn toàn).',
    },
  ],

  // ============================================================================
  // VẬT LÍ 11
  // ============================================================================
  vl11_ch1_t1_f1: [
    {
      id: 'mq_vl11_1_1_1',
      type: 'mcq',
      prompt: 'Trong phương trình dao động điều hòa $x = A\\cos(\\omega t + \\varphi)$, gia tốc $a$ liên hệ với li độ $x$ qua biểu thức nào?',
      options: [
        '$a = -\\omega^2 x$.',
        '$a = \\omega x$.',
        '$a = -\\omega x^2$.',
        '$a = \\omega^2 x$.',
      ],
      correctOption: 0,
      explanation: 'Gia tốc luôn ngược dấu (hướng về vị trí cân bằng) và tỉ lệ với li độ: $a = -\\omega^2 x$.',
    },
    {
      id: 'mq_vl11_1_1_2',
      type: 'mcq',
      prompt: 'Tại vị trí cân bằng ($x = 0$) của vật dao động điều hòa, đại lượng nào sau đây đạt giá trị cực đại về độ lớn?',
      options: [
        'Vận tốc ($|v|_{\\max} = \\omega A$).',
        'Gia tốc ($|a|_{\\max} = \\omega^2 A$).',
        'Thế năng đàn hồi.',
        'Lực kéo về.',
      ],
      correctOption: 0,
      explanation: 'Qua vị trí cân bằng, thế năng bằng $0$, động năng và tốc độ đạt cực đại $v_{\\max} = \\omega A$, còn gia tốc bằng $0$.',
    },
    {
      id: 'mq_vl11_1_1_3',
      type: 'true_false',
      prompt: 'Trong một chu kì dao động điều hòa $T$, quãng đường vật đi được luôn bằng $4A$.',
      correctBool: true,
      explanation: 'Đúng! Dù xuất phát từ bất kì pha ban đầu nào, sau đúng 1 chu kì $T$ vật luôn đi được tổng quãng đường bằng $4A$.',
    },
  ],

  vl11_ch1_t2_f1: [
    {
      id: 'mq_vl11_1_2_1',
      type: 'mcq',
      prompt: 'Cơ năng của một vật dao động điều hòa (bỏ qua ma sát) được tính bằng công thức:',
      options: [
        '$W = \\frac{1}{2}m\\omega^2 A^2$.',
        '$W = m\\omega A$.',
        '$W = \\frac{1}{2}m\\omega A$.',
        '$W = m\\omega^2 A^2$.',
      ],
      correctOption: 0,
      explanation: 'Cơ năng bảo toàn và tỉ lệ với bình phương biên độ: $W = W_{\\text{đ}\\max} = \\frac{1}{2}mv_{\\max}^2 = \\frac{1}{2}m\\omega^2 A^2$.',
    },
    {
      id: 'mq_vl11_1_2_2',
      type: 'mcq',
      prompt: 'Nếu động năng và thế năng của vật dao động điều hòa biến thiên tuần hoàn với tần số $f\'$ so với tần số dao động $f$ của li độ thì:',
      options: [
        '$f\' = 2f$ (chu kì $T\' = T/2$).',
        '$f\' = f$.',
        '$f\' = f/2$.',
        'Động năng và thế năng không biến thiên theo thời gian.',
      ],
      correctOption: 0,
      explanation: 'Trong dao động điều hòa tần số $f$, động năng và thế năng biến thiên tuần hoàn với tần số gấp đôi $f\' = 2f$.',
    },
    {
      id: 'mq_vl11_1_2_3',
      type: 'true_false',
      prompt: 'Khi tăng biên độ dao động điều hòa lên gấp đôi (giữ nguyên $\\omega, m$), cơ năng của vật tăng lên 4 lần.',
      correctBool: true,
      explanation: 'Đúng! Vì $W \\propto A^2$, tăng $A$ lên $2$ lần thì cơ năng tăng $2^2 = 4$ lần.',
    },
  ],

  vl11_ch1_t2_f2: [
    {
      id: 'mq_vl11_1_3_1',
      type: 'mcq',
      prompt: 'Chu kì dao động riêng của con lắc lò xo (độ cứng $k$, vật nặng khối lượng $m$) và con lắc đơn (chiều dài $l$, gia tốc trọng trường $g$) lần lượt là:',
      options: [
        '$T_{\\text{lx}} = 2\\pi\\sqrt{\\frac{m}{k}}$ và $T_{\\text{đ}} = 2\\pi\\sqrt{\\frac{l}{g}}$.',
        '$T_{\\text{lx}} = 2\\pi\\sqrt{\\frac{k}{m}}$ và $T_{\\text{đ}} = 2\\pi\\sqrt{\\frac{g}{l}}$.',
        '$T_{\\text{lx}} = \\frac{1}{2\\pi}\\sqrt{\\frac{m}{k}}$ và $T_{\\text{đ}} = 2\\pi\\sqrt{\\frac{l}{g}}$.',
        'Cả hai đều phụ thuộc tỉ lệ thuận vào biên độ $A$.',
      ],
      correctOption: 0,
      explanation: 'Con lắc lò xo: $T = 2\\pi\\sqrt{m/k}$; Con lắc đơn (biên độ nhỏ): $T = 2\\pi\\sqrt{l/g}$, đều không phụ thuộc biên độ.',
    },
    {
      id: 'mq_vl11_1_3_2',
      type: 'mcq',
      prompt: 'Điều kiện để xảy ra hiện tượng cộng hưởng cơ trong dao động cưỡng bức là:',
      options: [
        'Tần số của ngoại lực cưỡng bức bằng tần số dao động riêng của hệ ($f = f_0$).',
        'Lực cản môi trường càng lớn càng cộng hưởng mạnh.',
        'Biên độ ngoại lực bằng 0.',
        'Hệ phải tắt dần thật nhanh.',
      ],
      correctOption: 0,
      explanation: 'Cộng hưởng xảy ra khi $f_{\\text{ngoại lực}} = f_0$, làm biên độ dao động cưỡng bức đạt giá trị cực đại.',
    },
    {
      id: 'mq_vl11_1_3_3',
      type: 'true_false',
      prompt: 'Chu kì dao động nhỏ của con lắc đơn phụ thuộc vào khối lượng của quả nặng treo ở đầu dây.',
      correctBool: false,
      explanation: 'Sai! $T = 2\\pi\\sqrt{l/g}$ chỉ phụ thuộc chiều dài $l$ và gia tốc rơi tự do $g$, không phụ thuộc khối lượng quả nặng.',
    },
  ],

  vl11_ch2_t1_f1: [
    {
      id: 'mq_vl11_2_1_1',
      type: 'mcq',
      prompt: 'Mối liên hệ đúng giữa bước sóng $\\lambda$, tốc độ truyền sóng $v$, chu kì $T$ và tần số $f$ là:',
      options: [
        '$\\lambda = v \\cdot T = \\frac{v}{f}$.',
        '$\\lambda = \\frac{v}{T} = v \\cdot f$.',
        '$v = \\frac{\\lambda}{f}$.',
        '$\\lambda = \\frac{f}{v}$.',
      ],
      correctOption: 0,
      explanation: 'Bước sóng là quãng đường sóng truyền được trong một chu kì: $\\lambda = vT = v/f$.',
    },
    {
      id: 'mq_vl11_2_1_2',
      type: 'mcq',
      prompt: 'Khi một sóng cơ truyền từ không khí vào nước, đại lượng nào sau đây KHÔNG thay đổi?',
      options: [
        'Tần số $f$ (và chu kì $T$) của sóng.',
        'Tốc độ truyền sóng $v$.',
        'Bước sóng $\\lambda$.',
        'Biên độ dao động.',
      ],
      correctOption: 0,
      explanation: 'Tần số sóng do nguồn phát quyết định nên luôn giữ nguyên khi truyền qua các môi trường khác nhau; tốc độ và bước sóng thay đổi.',
    },
    {
      id: 'mq_vl11_2_1_3',
      type: 'true_false',
      prompt: 'Sóng dọc là sóng có phương dao động của các phần tử môi trường vuông góc với phương truyền sóng.',
      correctBool: false,
      explanation: 'Sai! Sóng dọc có phương dao động TRÙNG với phương truyền sóng (còn sóng ngang mới vuông góc).',
    },
  ],

  vl11_ch2_t1_f2: [
    {
      id: 'mq_vl11_2_2_1',
      type: 'mcq',
      prompt: 'Đặc điểm nào sau đây là ĐÚNG về sóng điện từ?',
      options: [
        'Là sóng ngang và truyền được trong chân không với tốc độ $c \\approx 3\\cdot 10^8\\text{ m/s}$.',
        'Là sóng dọc nên chỉ truyền trong chất rắn, lỏng, khí.',
        'Không truyền được trong chân không.',
        'Vectơ $\\vec{E}$ và $\\vec{B}$ luôn cùng phương với phương truyền sóng.',
      ],
      correctOption: 0,
      explanation: 'Sóng điện từ là sóng ngang ($\\vec{E} \\perp \\vec{B} \\perp \\vec{v}$), mang năng lượng và truyền được trong chân không với tốc độ $c$.',
    },
    {
      id: 'mq_vl11_2_2_2',
      type: 'mcq',
      prompt: 'Thứ tự sắp xếp các bức xạ theo chiều TĂNG dần của tần số (giảm dần bước sóng) là:',
      options: [
        'Sóng vô tuyến → Hồng ngoại → Ánh sáng nhìn thấy → Tử ngoại → Tia X → Tia gamma.',
        'Tia gamma → Tia X → Tử ngoại → Ánh sáng nhìn thấy → Hồng ngoại → Sóng vô tuyến.',
        'Hồng ngoại → Sóng vô tuyến → Tử ngoại → Tia X.',
        'Ánh sáng đỏ → Sóng vô tuyến → Tia X → Hồng ngoại.',
      ],
      correctOption: 0,
      explanation: 'Bước sóng dài nhất là sóng vô tuyến, ngắn nhất và tần số lớn nhất là tia gamma $\\gamma$.',
    },
    {
      id: 'mq_vl11_2_2_3',
      type: 'true_false',
      prompt: 'Tia hồng ngoại có bước sóng nhỏ hơn $0,38\\text{ }\\mu\\text{m}$ và là nguyên nhân gây ra tác dụng phát quang mạnh.',
      correctBool: false,
      explanation: 'Sai! Tia hồng ngoại có $\\lambda > 0,76\\text{ }\\mu\\text{m}$ với tác dụng nổi bật là tác dụng nhiệt; tia tử ngoại mới có $\\lambda < 0,38\\text{ }\\mu\\text{m}$.',
    },
  ],

  vl11_ch2_t2_f1: [
    {
      id: 'mq_vl11_2_3_1',
      type: 'mcq',
      prompt: 'Trong thí nghiệm giao thoa ánh sáng qua khe Young (khoảng cách 2 khe $a$, đến màn $D$, bước sóng $\\lambda$), khoảng vân $i$ được tính theo công thức:',
      options: [
        '$i = \\frac{\\lambda D}{a}$.',
        '$i = \\frac{\\lambda a}{D}$.',
        '$i = \\frac{a D}{\\lambda}$.',
        '$i = \\lambda a D$.',
      ],
      correctOption: 0,
      explanation: 'Khoảng vân giao thoa khe Young là $i = \\frac{\\lambda D}{a}$.',
    },
    {
      id: 'mq_vl11_2_3_2',
      type: 'mcq',
      prompt: 'Trong giao thoa sóng cơ với hai nguồn kết hợp cùng pha, điều kiện để một điểm có biên độ cực đại là hiệu đường đi $d_2 - d_1$ bằng:',
      options: [
        '$k\\lambda$ ($k \\in \\mathbb{Z}$).',
        '$(k + 0,5)\\lambda$ ($k \\in \\mathbb{Z}$).',
        '$\\frac{k\\lambda}{4}$.',
        '$(2k + 1)\\frac{\\lambda}{2}$.',
      ],
      correctOption: 0,
      explanation: 'Hai nguồn cùng pha: cực đại giao thoa khi $d_2 - d_1 = k\\lambda$; cực tiểu khi $d_2 - d_1 = (k + 0,5)\\lambda$.',
    },
    {
      id: 'mq_vl11_2_3_3',
      type: 'true_false',
      prompt: 'Khoảng cách giữa một vân sáng và một vân tối liên tiếp trong giao thoa khe Young là $i/2$.',
      correctBool: true,
      explanation: 'Đúng! Hai vân sáng (hoặc hai vân tối) liên tiếp cách nhau $i$; còn giữa vân sáng và vân tối kề nhau là $i/2$.',
    },
  ],

  vl11_ch2_t2_f2: [
    {
      id: 'mq_vl11_2_4_1',
      type: 'mcq',
      prompt: 'Trên một sợi dây có sóng dừng, khoảng cách giữa hai nút sóng liên tiếp (hoặc hai bụng sóng liên tiếp) bằng:',
      options: [
        '$\\frac{\\lambda}{2}$.',
        '$\\lambda$.',
        '$\\frac{\\lambda}{4}$.',
        '$2\\lambda$.',
      ],
      correctOption: 0,
      explanation: 'Hai nút liên tiếp hoặc hai bụng liên tiếp cách nhau $\\lambda/2$; còn khoảng cách giữa một nút và một bụng kề nhau là $\\lambda/4$.',
    },
    {
      id: 'mq_vl11_2_4_2',
      type: 'mcq',
      prompt: 'Điều kiện để có sóng dừng trên sợi dây chiều dài $l$ với hai đầu cố định là:',
      options: [
        '$l = k\\frac{\\lambda}{2}$ ($k \\in \\mathbb{N}^*$).',
        '$l = (2k + 1)\\frac{\\lambda}{4}$.',
        '$l = k\\frac{\\lambda}{4}$.',
        '$l = (k + 0,5)\\lambda$.',
      ],
      correctOption: 0,
      explanation: 'Dây hai đầu cố định phải chứa số nguyên lần nửa bước sóng: $l = k\\frac{\\lambda}{2}$ (với $k$ là số bó sóng/số bụng).',
    },
    {
      id: 'mq_vl11_2_4_3',
      type: 'true_false',
      prompt: 'Sợi dây một đầu cố định, một đầu tự do có sóng dừng khi chiều dài dây thỏa mãn $l = (2k + 1)\\frac{\\lambda}{4}$.',
      correctBool: true,
      explanation: 'Đúng! Đầu cố định là nút và đầu tự do là bụng nên chiều dài dây bằng một số lẻ lần $\\lambda/4$.',
    },
  ],

  vl11_ch3_t1_f1: [
    {
      id: 'mq_vl11_3_1_1',
      type: 'mcq',
      prompt: 'Theo định luật Coulomb, nếu khoảng cách $r$ giữa hai điện tích điểm trong chân không tăng lên gấp 3 lần thì lực tương tác tĩnh điện giữa chúng sẽ:',
      options: [
        'Giảm đi 9 lần.',
        'Giảm đi 3 lần.',
        'Tăng lên 3 lần.',
        'Tăng lên 9 lần.',
      ],
      correctOption: 0,
      explanation: 'Vì $F = k\\frac{|q_1 q_2|}{\\varepsilon r^2}$ tỉ lệ nghịch với $r^2$, nên $r$ tăng 3 lần thì $F$ giảm $3^2 = 9$ lần.',
    },
    {
      id: 'mq_vl11_3_1_2',
      type: 'mcq',
      prompt: 'Vectơ cường độ điện trường $\\vec{E}$ do điện tích điểm $Q < 0$ gây ra tại một điểm $M$ có đặc điểm:',
      options: [
        'Hướng lại gần điện tích $Q$ (hướng vào $Q$).',
        'Hướng ra xa điện tích $Q$.',
        'Luôn hướng thẳng đứng xuống dưới.',
        'Vuông góc với đoạn thẳng nối $Q$ và $M$.',
      ],
      correctOption: 0,
      explanation: 'Điện tích dương ($Q > 0$) có đường sức hướng ra xa; điện tích âm ($Q < 0$) có đường sức hướng vào.',
    },
    {
      id: 'mq_vl11_3_1_3',
      type: 'true_false',
      prompt: 'Cường độ điện trường tại một điểm có đơn vị chuẩn SI là $\\text{V/m}$ (Vôn trên mét).',
      correctBool: true,
      explanation: 'Đúng! $E = U/d$ nên đơn vị cường độ điện trường là $\\text{V/m}$.',
    },
  ],

  vl11_ch3_t1_f2: [
    {
      id: 'mq_vl11_3_2_1',
      type: 'mcq',
      prompt: 'Công của lực điện khi làm điện tích $q$ di chuyển giữa hai điểm $M, N$ trong điện trường đều có hiệu điện thế $U_{MN}$ là:',
      options: [
        '$A_{MN} = q \\cdot U_{MN} = q \\cdot E \\cdot d$.',
        '$A_{MN} = \\frac{q}{U_{MN}}$.',
        '$A_{MN} = q \\cdot E \\cdot s$ (với $s$ luôn là độ dài quỹ đạo cong).',
        'Luôn phụ thuộc vào hình dạng đường đi từ $M$ đến $N$.',
      ],
      correctOption: 0,
      explanation: 'Lực điện là lực thế nên công $A_{MN} = qU_{MN} = qEd$ chỉ phụ thuộc vị trí đầu và cuối, không phụ thuộc hình dạng đường đi.',
    },
    {
      id: 'mq_vl11_3_2_2',
      type: 'mcq',
      prompt: 'Nếu đặt một điện tích âm ($q < 0$) đứng yên ban đầu trong điện trường đều $\\vec{E}$, nó sẽ chuyển động:',
      options: [
        'Ngược chiều vectơ cường độ điện trường $\\vec{E}$.',
        'Cùng chiều vectơ cường độ điện trường $\\vec{E}$.',
        'Vuông góc với các đường sức điện.',
        'Đứng yên mãi mãi tại chỗ.',
      ],
      correctOption: 0,
      explanation: 'Vì $\\vec{F} = q\\vec{E}$, khi $q < 0$ thì lực điện $\\vec{F}$ ngược chiều với $\\vec{E}$.',
    },
    {
      id: 'mq_vl11_3_2_3',
      type: 'true_false',
      prompt: 'Công của lực điện dịch chuyển một điện tích trên một đường cong kín bất kì trong điện trường tĩnh luôn bằng $0$.',
      correctBool: true,
      explanation: 'Đúng! Vì vị trí đầu và cuối trùng nhau ($d = 0$, $U_{MM} = 0$) nên $A = 0$.',
    },
  ],

  vl11_ch3_t2_f1: [
    {
      id: 'mq_vl11_3_3_1',
      type: 'mcq',
      prompt: 'Biểu thức đúng tính điện tích $Q$ và năng lượng $W$ tích trữ trên tụ điện có điện dung $C$ dưới hiệu điện thế $U$ là:',
      options: [
        '$Q = C \\cdot U$ và $W = \\frac{1}{2}CU^2 = \\frac{Q^2}{2C}$.',
        '$Q = \\frac{C}{U}$ và $W = CU^2$.',
        '$Q = C \\cdot U^2$ và $W = \\frac{1}{2}QU^2$.',
        '$C = Q \\cdot U$ và $W = \\frac{1}{2}CQ$.',
      ],
      correctOption: 0,
      explanation: 'Điện dung $C = Q/U$ là hằng số đặc trưng của tụ; năng lượng tụ điện $W = \\frac{1}{2}QU = \\frac{1}{2}CU^2 = \\frac{Q^2}{2C}$.',
    },
    {
      id: 'mq_vl11_3_3_2',
      type: 'mcq',
      prompt: 'Khi ghép hai tụ điện $C_1, C_2$ song song, điện dung tương đương $C_{\\text{b}}$ bằng:',
      options: [
        '$C_{\\text{b}} = C_1 + C_2$.',
        '$\\frac{1}{C_{\\text{b}}} = \\frac{1}{C_1} + \\frac{1}{C_2}$.',
        '$C_{\\text{b}} = \\frac{C_1 + C_2}{2}$.',
        '$C_{\\text{b}} = \\sqrt{C_1 C_2}$.',
      ],
      correctOption: 0,
      explanation: 'Ghép song song tụ điện: $U$ như nhau, $C_{\\text{b}} = C_1 + C_2$ (ngược với quy tắc điện trở!).',
    },
    {
      id: 'mq_vl11_3_3_3',
      type: 'true_false',
      prompt: 'Nếu giữ nguyên tụ điện không đổi (không phụ thuộc mạch ngoài), khi tăng hiệu điện thế $U$ đặt vào tụ lên 2 lần thì điện dung $C$ của tụ cũng tăng 2 lần.',
      correctBool: false,
      explanation: 'Sai! Điện dung $C$ chỉ phụ thuộc cấu tạo hình học của tụ và chất điện môi giữa hai bản, không phụ thuộc vào $Q$ hay $U$.',
    },
  ],

  vl11_ch4_t1_f1: [
    {
      id: 'mq_vl11_4_1_1',
      type: 'mcq',
      prompt: 'Liên hệ giữa cường độ dòng điện không đổi $I$, điện lượng $q$ dịch chuyển qua tiết diện dây trong thời gian $t$ và tốc độ trôi $v$ là:',
      options: [
        '$I = \\frac{q}{t} = n \\cdot S \\cdot v \\cdot |e|$.',
        '$I = q \\cdot t$.',
        '$I = \\frac{t}{q}$.',
        '$I = U \\cdot R$.',
      ],
      correctOption: 0,
      explanation: 'Cường độ dòng điện không đổi $I = \\Delta q / \\Delta t = n S v e$ (đơn vị Ampe, $\\text{A}$).',
    },
    {
      id: 'mq_vl11_4_1_2',
      type: 'mcq',
      prompt: 'Với dây dẫn kim loại, khi nhiệt độ tăng lên thì điện trở suất và điện trở của dây dẫn thay đổi như thế nào?',
      options: [
        'Tăng lên do sự va chạm nhiệt giữa electron tự do và ion dương mạng tinh thể tăng.',
        'Giảm xuống về $0$.',
        'Hoàn toàn không thay đổi.',
        'Tăng rồi giảm đột ngột ở $50^\\circ\\text{C}$.',
      ],
      correctOption: 0,
      explanation: 'Với kim loại, $\\rho = \\rho_0[1 + \\alpha(t - t_0)]$: nhiệt độ tăng làm dao động mạng tinh thể mạnh hơn nên điện trở tăng.',
    },
    {
      id: 'mq_vl11_4_1_3',
      type: 'true_false',
      prompt: 'Đường đặc trưng Vôn – Ampe của điện trở thuần tuân theo định luật Ohm ở nhiệt độ không đổi là một đường thẳng đi qua gốc tọa độ.',
      correctBool: true,
      explanation: 'Đúng! Vì $I = U/R$ tỉ lệ thuận bậc nhất với $U$ khi $R$ không đổi.',
    },
  ],

  vl11_ch4_t2_f1: [
    {
      id: 'mq_vl11_4_2_1',
      type: 'mcq',
      prompt: 'Định luật Ohm cho toàn mạch gồm nguồn điện suất điện động $\\mathscr{E}$, điện trở trong $r$ nối với mạch ngoài điện trở tương đương $R_N$ là:',
      options: [
        '$I = \\frac{\\mathscr{E}}{R_N + r}$.',
        '$I = \\frac{\\mathscr{E}}{R_N - r}$.',
        '$I = \\frac{\\mathscr{E}}{R_N}$ (luôn bỏ qua $r$).',
        '$I = \\mathscr{E} \\cdot (R_N + r)$.',
      ],
      correctOption: 0,
      explanation: 'Tổng trở toàn mạch là $R_N + r$ nên $I = \\frac{\\mathscr{E}}{R_N + r}$; hiệu điện thế mạch ngoài $U_N = \\mathscr{E} - I r$.',
    },
    {
      id: 'mq_vl11_4_2_2',
      type: 'mcq',
      prompt: 'Khi ghép nối tiếp $n$ nguồn giống nhau (mỗi nguồn có suất điện động $\\mathscr{E}$, điện trở trong $r$), bộ nguồn có:',
      options: [
        '$\\mathscr{E}_{\\text{b}} = n\\mathscr{E}$ và $r_{\\text{b}} = nr$.',
        '$\\mathscr{E}_{\\text{b}} = \\mathscr{E}$ và $r_{\\text{b}} = r/n$.',
        '$\\mathscr{E}_{\\text{b}} = n\\mathscr{E}$ và $r_{\\text{b}} = r/n$.',
        '$\\mathscr{E}_{\\text{b}} = \\mathscr{E}/n$ và $r_{\\text{b}} = nr$.',
      ],
      correctOption: 0,
      explanation: 'Ghép nối tiếp $n$ nguồn giống nhau làm cả suất điện động và điện trở trong tăng gấp $n$ lần ($\\mathscr{E}_{\\text{b}} = n\\mathscr{E}$, $r_{\\text{b}} = nr$).',
    },
    {
      id: 'mq_vl11_4_2_3',
      type: 'true_false',
      prompt: 'Khi xảy ra hiện tượng đoản mạch ($R_N \\approx 0$), cường độ dòng điện qua nguồn đạt giá trị rất lớn $I_{\\text{đm}} = \\frac{\\mathscr{E}}{r}$, dễ gây cháy nổ.',
      correctBool: true,
      explanation: 'Đúng! Khi $R_N = 0$ thì $I = \\mathscr{E}/r$ rất lớn vì $r$ thường rất nhỏ, làm nguồn nóng quá mức.',
    },
  ],

  // ============================================================================
  // VẬT LÍ 12 · CHƯƠNG 1: VẬT LÍ NHIỆT
  // ============================================================================
  ch1_t1_f1: [
    {
      id: 'mq_vl12_1_1_1',
      type: 'mcq',
      prompt: 'Theo mô hình động học phân tử về cấu tạo chất, khi khoảng cách $r$ giữa hai phân tử nhỏ hơn khoảng cách cân bằng $r_0$ ($r < r_0$) thì:',
      options: [
        'Lực đẩy có độ lớn lớn hơn lực hút ($F_{\\text{đẩy}} > F_{\\text{hút}}$).',
        'Chỉ tồn tại lực đẩy, lực hút hoàn toàn biến mất.',
        'Lực hút có độ lớn lớn hơn lực đẩy.',
        'Hai phân tử ngừng chuyển động nhiệt.',
      ],
      correctOption: 0,
      explanation: 'Lực hút và lực đẩy luôn tồn tại đồng thời; khi ép lại gần ($r < r_0$), lực đẩy tăng nhanh và vượt trội hơn lực hút.',
    },
    {
      id: 'mq_vl12_1_1_2',
      type: 'mcq',
      prompt: 'Nhiệt độ của một vật càng cao thì đặc điểm nào của các phân tử cấu tạo nên vật thay đổi rõ rệt nhất?',
      options: [
        'Các phân tử chuyển động nhiệt càng nhanh (tốc độ trung bình càng lớn).',
        'Kích thước của mỗi phân tử phình to ra.',
        'Số lượng phân tử tự sinh thêm.',
        'Các phân tử chuyển sang đứng yên.',
      ],
      correctOption: 0,
      explanation: 'Nhiệt độ phản ánh mức độ chuyển động nhiệt: nhiệt độ càng cao thì các phân tử chuyển động hỗn loạn càng nhanh.',
    },
    {
      id: 'mq_vl12_1_1_3',
      type: 'true_false',
      prompt: 'Khi một thanh sắt đang nằm yên trên mặt bàn, các nguyên tử sắt bên trong thanh cũng hoàn toàn đứng yên.',
      correctBool: false,
      explanation: 'Sai! Các nguyên tử sắt luôn dao động nhiệt không ngừng quanh vị trí cân bằng của mạng tinh thể.',
    },
  ],

  ch1_t1_f2: [
    {
      id: 'mq_vl12_1_2_1',
      type: 'mcq',
      prompt: 'Điểm khác nhau đặc trưng nhất giữa chất rắn kết tinh và chất rắn vô định hình khi đun nóng là:',
      options: [
        'Chất rắn kết tinh có cấu trúc mạng tinh thể và nhiệt độ nóng chảy xác định; chất rắn vô định hình thì không.',
        'Chất rắn vô định hình có nhiệt độ nóng chảy cao hơn mọi chất kết tinh.',
        'Chất rắn kết tinh mềm dần theo nhiệt độ không có điểm nóng chảy cố định.',
        'Thủy tinh và nhựa đường thuộc loại chất rắn kết tinh.',
      ],
      correctOption: 0,
      explanation: 'Chất rắn kết tinh (muối, kim loại, nước đá) có cấu trúc tinh thể và nhiệt độ nóng chảy xác định; chất rắn vô định hình (thủy tinh, nhựa đường) mềm dần rồi hóa lỏng.',
    },
    {
      id: 'mq_vl12_1_2_2',
      type: 'mcq',
      prompt: 'Tính chất nào sau đây mô tả đúng đặc điểm của thể khí?',
      options: [
        'Khoảng cách phân tử rất lớn, lực tương tác rất yếu, không có hình dạng và thể tích riêng.',
        'Có thể tích riêng xác định nhưng không có hình dạng riêng.',
        'Các phân tử chỉ dao động quanh vị trí cân bằng cố định.',
        'Rất khó bị nén do lực đẩy chiếm ưu thế tuyệt đối.',
      ],
      correctOption: 0,
      explanation: 'Chất khí chiếm toàn bộ thể tích bình chứa và dễ bị nén vì các phân tử ở cách xa nhau, lực liên kết rất yếu.',
    },
    {
      id: 'mq_vl12_1_2_3',
      type: 'true_false',
      prompt: 'Chất lỏng có thể tích riêng xác định nhưng không có hình dạng riêng, mang hình dạng của phần bình chứa nó.',
      correctBool: true,
      explanation: 'Đúng! Ở thể lỏng, lực liên kết đủ giữ các phân tử ở khoảng cách gần (thể tích xác định) nhưng cho phép chúng trượt lên nhau.',
    },
  ],

  ch1_t2_f1: [
    {
      id: 'mq_vl12_1_3_1',
      type: 'mcq',
      prompt: 'Quá trình chuyển trực tiếp từ thể rắn sang thể hơi (không qua thể lỏng) gọi là gì và thu hay tỏa nhiệt?',
      options: [
        'Sự thăng hoa — quá trình THU nhiệt.',
        'Sự ngưng kết — quá trình TỎA nhiệt.',
        'Sự hóa hơi — quá trình TỎA nhiệt.',
        'Sự nóng chảy — quá trình THU nhiệt.',
      ],
      correctOption: 0,
      explanation: 'Rắn $\\to$ Khí (hơi) là sự thăng hoa (cần cung cấp nhiệt $\\to$ thu nhiệt); ngược lại Khí $\\to$ Rắn là sự ngưng kết (tỏa nhiệt).',
    },
    {
      id: 'mq_vl12_1_3_2',
      type: 'mcq',
      prompt: 'Nhóm gồm các quá trình chuyển thể đều TỎA nhiệt ra môi trường là:',
      options: [
        'Đông đặc, ngưng tụ, ngưng kết.',
        'Nóng chảy, hóa hơi, thăng hoa.',
        'Nóng chảy, ngưng tụ, đông đặc.',
        'Bay hơi, sôi, thăng hoa.',
      ],
      correctOption: 0,
      explanation: 'Đi theo chiều tăng trật tự (Khí $\\to$ Lỏng $\\to$ Rắn) gồm ngưng tụ, đông đặc, ngưng kết đều TỎA nhiệt.',
    },
    {
      id: 'mq_vl12_1_3_3',
      type: 'true_false',
      prompt: 'Hiện tượng giọt sương đọng trên lá cây vào sáng sớm là kết quả của quá trình ngưng tụ hơi nước.',
      correctBool: true,
      explanation: 'Đúng! Hơi nước trong không khí lạnh đi gặp lá cây sẽ ngưng tụ thành giọt nước lỏng.',
    },
  ],

  ch1_t2_f2: [
    {
      id: 'mq_vl12_1_4_1',
      type: 'mcq',
      prompt: 'Sự khác nhau quan trọng giữa bay hơi và sôi của chất lỏng là:',
      options: [
        'Bay hơi xảy ra ở mọi nhiệt độ trên mặt thoáng; sôi xảy ra ở nhiệt độ sôi xác định trên cả mặt thoáng lẫn trong lòng chất lỏng.',
        'Bay hơi chỉ xảy ra ở $100^\\circ\\text{C}$.',
        'Trong suốt thời gian đang sôi, nhiệt độ chất lỏng tăng vọt liên tục.',
        'Tốc độ bay hơi không phụ thuộc diện tích mặt thoáng và gió.',
      ],
      correctOption: 0,
      explanation: 'Bay hơi xảy ra ở mọi nhiệt độ tại mặt thoáng; sôi diễn ra ở cả trong lòng và mặt thoáng tại nhiệt độ sôi không đổi (ở áp suất xác định).',
    },
    {
      id: 'mq_vl12_1_4_2',
      type: 'mcq',
      prompt: 'Trong suốt quá trình nước đá tinh khiết đang nóng chảy ở $0^\\circ\\text{C}$ (vẫn đang nhận nhiệt từ bếp), nhiệt độ của hỗn hợp nước – đá thay đổi ra sao?',
      options: [
        'Giữ nguyên không đổi ở $0^\\circ\\text{C}$ cho đến khi tan hết.',
        'Tăng đều từ $0^\\circ\\text{C}$ lên $100^\\circ\\text{C}$.',
        'Giảm dần xuống âm.',
        'Tăng nhảy vọt rồi giảm.',
      ],
      correctOption: 0,
      explanation: 'Trong giai đoạn chuyển pha (nóng chảy hoặc sôi), nhiệt lượng cung cấp dùng để phá vỡ liên kết phân tử nên nhiệt độ không đổi.',
    },
    {
      id: 'mq_vl12_1_4_3',
      type: 'true_false',
      prompt: 'Áp suất trên mặt thoáng càng cao thì nhiệt độ sôi của nước càng cao (ứng dụng trong nồi áp suất).',
      correctBool: true,
      explanation: 'Đúng! Tăng áp suất giúp đẩy nhiệt độ sôi của nước vượt trên $100^\\circ\\text{C}$, giúp thức ăn chín nhanh hơn.',
    },
  ],

  ch1_t3_f1: [
    {
      id: 'mq_vl12_1_5_1',
      type: 'mcq',
      prompt: 'Nội năng của một vật là:',
      options: [
        'Tổng động năng của các phân tử và thế năng tương tác giữa chúng.',
        'Chỉ gồm động năng chuyển động cơ học của cả vật.',
        'Chỉ gồm thế năng trọng trường của vật.',
        'Nhiệt lượng mà vật luôn chứa sẵn, không thể thay đổi.',
      ],
      correctOption: 0,
      explanation: 'Nội năng $U = W_{\\text{đ,pt}} + W_{\\text{t,pt}}$, phụ thuộc vào nhiệt độ $T$ và thể tích $V$ của vật.',
    },
    {
      id: 'mq_vl12_1_5_2',
      type: 'mcq',
      prompt: 'Làm nóng miếng đồng bằng cách cọ xát nhiều lần lên mặt bàn là hình thức làm biến đổi nội năng nào?',
      options: [
        'Thực hiện công.',
        'Truyền nhiệt.',
        'Chuyển thể.',
        'Bức xạ nhiệt.',
      ],
      correctOption: 0,
      explanation: 'Cọ xát, nén khí hay uốn cong đều có lực sinh công làm chuyển hóa cơ năng thành nội năng — đó là thực hiện công.',
    },
    {
      id: 'mq_vl12_1_5_3',
      type: 'true_false',
      prompt: 'Trong quá trình truyền nhiệt, luôn có sự chuyển hóa trực tiếp từ cơ năng sang nội năng.',
      correctBool: false,
      explanation: 'Sai! Truyền nhiệt là quá trình truyền trực tiếp nội năng từ vật nóng hơn sang vật lạnh hơn mà không có công cơ học thực hiện.',
    },
  ],

  ch1_t3_f2: [
    {
      id: 'mq_vl12_1_6_1',
      type: 'mcq',
      prompt: 'Theo quy ước dấu trong Định luật I Nhiệt động lực học $\\Delta U = A + Q$ (GDPT 2018), nếu truyền cho khối khí nhiệt lượng $Q = 120\\text{ J}$ và khối khí thực hiện công dãn nở $40\\text{ J}$ thì $\\Delta U$ bằng:',
      options: [
        '$+80\\text{ J}$ (nội năng tăng $80\\text{ J}$).',
        '$+160\\text{ J}$.',
        '$-80\\text{ J}$.',
        '$-160\\text{ J}$.',
      ],
      correctOption: 0,
      explanation: 'Khí nhận nhiệt $\\Rightarrow Q = +120\\text{ J}$; khí sinh/thực hiện công $\\Rightarrow A = -40\\text{ J}$. Vậy $\\Delta U = -40 + 120 = +80\\text{ J}$.',
    },
    {
      id: 'mq_vl12_1_6_2',
      type: 'mcq',
      prompt: 'Trong quá trình đẳng áp với áp suất $p$, công mà khối khí NHẬN được khi thể tích biến đổi lượng $\\Delta V = V_2 - V_1$ là:',
      options: [
        '$A = -p\\Delta V$.',
        '$A = +p\\Delta V$ khi khí dãn nở.',
        '$A = 0$ luôn luôn.',
        '$A = -\\frac{p}{\\Delta V}$.',
      ],
      correctOption: 0,
      explanation: 'Khí dãn nở ($\\Delta V > 0$) thì khí sinh công nên công hệ nhận là $A = -p\\Delta V < 0$; khi nén ($\\Delta V < 0$) thì $A > 0$.',
    },
    {
      id: 'mq_vl12_1_6_3',
      type: 'true_false',
      prompt: 'Hiệu suất của một động cơ nhiệt hoạt động theo chu trình Carnot giữa nguồn nóng $T_1$ và nguồn lạnh $T_2$ là $H_{\\max} = 1 - \\frac{T_2}{T_1}$ (với $T$ tính bằng Kelvin).',
      correctBool: true,
      explanation: 'Đúng! Hiệu suất động cơ thực tế luôn nhỏ hơn $1$ và không thể vượt quá hiệu suất Carnot $1 - T_2/T_1$.',
    },
  ],

  ch1_t4_f1: [
    {
      id: 'mq_vl12_1_7_1',
      type: 'mcq',
      prompt: 'Công thức quy đổi đúng từ nhiệt độ Celsius $t\\ (^\\circ\\text{C})$ sang nhiệt độ tuyệt đối Kelvin $T\\ (\\text{K})$ là:',
      options: [
        '$T(\\text{K}) = t(^\\circ\\text{C}) + 273,15$ (thường lấy gần đúng $+ 273$).',
        '$T(\\text{K}) = t(^\\circ\\text{C}) - 273,15$.',
        '$T(\\text{K}) = 1,8\\,t(^\\circ\\text{C}) + 32$.',
        '$T(\\text{K}) = 273,15 - t(^\\circ\\text{C})$.',
      ],
      correctOption: 0,
      explanation: 'Mỗi độ chia trên thang Kelvin bằng 1 độ chia trên thang Celsius, gốc $0\\ ^\\circ\\text{C}$ ứng với $273,15\\text{ K}$.',
    },
    {
      id: 'mq_vl12_1_7_2',
      type: 'mcq',
      prompt: 'Nếu nhiệt độ của một khối nước tăng thêm $\\Delta t = 25\\ ^\\circ\\text{C}$ thì độ tăng nhiệt độ đó trên thang Kelvin ($\\Delta T$) là bao nhiêu?',
      options: [
        '$25\\text{ K}$.',
        '$298\\text{ K}$.',
        '$248\\text{ K}$.',
        '$45\\text{ K}$.',
      ],
      correctOption: 0,
      explanation: 'Độ biến thiên nhiệt độ bằng nhau trên cả hai thang: $\\Delta T(\\text{K}) = \\Delta t(^\\circ\\text{C}) = 25\\text{ K}$ (KHÔNG cộng thêm 273 vào độ chênh lệch!).',
    },
    {
      id: 'mq_vl12_1_7_3',
      type: 'true_false',
      prompt: 'Không gian có thể đạt đến nhiệt độ thấp hơn $0\\text{ K}$ (độ không tuyệt đối) trong phòng thí nghiệm thông thường.',
      correctBool: false,
      explanation: 'Sai! $0\\text{ K}$ ($-273,15\\ ^\\circ\\text{C}$) là nhiệt độ thấp nhất giới hạn trong thang Kelvin (không thể hạ xuống thấp hơn $0\\text{ K}$).',
    },
  ],

  ch1_t4_f2: [
    {
      id: 'mq_vl12_1_8_1',
      type: 'mcq',
      prompt: 'Nhiệt kế chất lỏng (thủy ngân hoặc rượu) hoạt động dựa trên hiện tượng vật lí nào?',
      options: [
        'Sự giãn nở vì nhiệt của chất lỏng.',
        'Sự thay đổi điện trở kim loại theo nhiệt độ.',
        'Bức xạ hồng ngoại phát ra từ vật.',
        'Sự thay đổi áp suất chất khí ở thể tích không đổi.',
      ],
      correctOption: 0,
      explanation: 'Nhiệt kế thủy ngân/rượu dựa vào sự nở dài vì nhiệt đều đặn của cột chất lỏng trong ống mao quản.',
    },
    {
      id: 'mq_vl12_1_8_2',
      type: 'mcq',
      prompt: 'Để đo nhanh nhiệt độ cơ thể người từ xa mà không cần tiếp xúc trực tiếp, người ta thường dùng loại nhiệt kế nào?',
      options: [
        'Nhiệt kế hồng ngoại.',
        'Nhiệt kế thủy ngân.',
        'Nhiệt kế khí.',
        'Nhiệt kế rượu.',
      ],
      correctOption: 0,
      explanation: 'Nhiệt kế hồng ngoại thu bức xạ điện từ vùng hồng ngoại phát ra từ cơ thể để quy đổi ra nhiệt độ tức thì.',
    },
    {
      id: 'mq_vl12_1_8_3',
      type: 'true_false',
      prompt: 'Nhiệt kế y tế thủy ngân có đoạn thắt nhỏ ở gần bầu chứa giúp cột thủy ngân không tự tụt xuống ngay khi đưa ra khỏi cơ thể.',
      correctBool: true,
      explanation: 'Đúng! Chỗ thắt giữ nguyên số đọc chính xác sau khi lấy nhiệt kế ra, nên trước khi đo lần mới phải vẩy nhẹ.',
    },
  ],

  ch1_t5_f1: [
    {
      id: 'mq_vl12_1_9_1',
      type: 'mcq',
      prompt: 'Công thức tính nhiệt lượng $Q$ vật khối lượng $m$ thu vào hoặc tỏa ra khi nhiệt độ thay đổi (không chuyển thể) là:',
      options: [
        '$Q = m \\cdot c \\cdot \\Delta T$.',
        '$Q = m \\cdot \\lambda$.',
        '$Q = \\frac{m \\cdot c}{\\Delta T}$.',
        '$Q = L \\cdot \\Delta T$.',
      ],
      correctOption: 0,
      explanation: 'Trong quá trình chỉ thay đổi nhiệt độ, $Q = m c \\Delta T$ với $c$ là nhiệt dung riêng ($\\text{J/(kg}\\cdot\\text{K)}$).',
    },
    {
      id: 'mq_vl12_1_9_2',
      type: 'mcq',
      prompt: 'Khi hai vật có nhiệt độ khác nhau tiếp xúc cân bằng nhiệt trong nhiệt lượng kế lí tưởng (bỏ qua thất thoát ra ngoài), phương trình cân bằng nhiệt viết đúng là:',
      options: [
        '$\\sum Q_{\\text{thu}} = \\sum Q_{\\text{tỏa}}$ (với mọi $Q > 0$ theo $\\Delta t_{\\text{dương}}$).',
        '$Q_{\\text{thu}} > Q_{\\text{tỏa}}$.',
        '$T_{\\text{cân bằng}} = T_1 + T_2$.',
        'Vật có khối lượng lớn hơn luôn có nhiệt độ cuối cao hơn.',
      ],
      correctOption: 0,
      explanation: 'Ở trạng thái cân bằng nhiệt, tổng nhiệt lượng các vật lạnh thu vào đúng bằng tổng nhiệt lượng các vật nóng tỏa ra.',
    },
    {
      id: 'mq_vl12_1_9_3',
      type: 'true_false',
      prompt: 'Nhiệt dung riêng $c$ của nước ($\\approx 4180\\text{ J/(kg}\\cdot\\text{K)}$) lớn hơn nhiều so với đất cát, nên nước nóng lên chậm hơn và nguội đi cũng chậm hơn.',
      correctBool: true,
      explanation: 'Đúng! Do có nhiệt dung riêng lớn, nước hấp thụ nhiều nhiệt mới tăng $1\\text{ K}$ nên đóng vai trò điều hòa khí hậu.',
    },
  ],

  ch1_t6_f1: [
    {
      id: 'mq_vl12_1_10_1',
      type: 'mcq',
      prompt: 'Nhiệt lượng cần cung cấp để làm nóng chảy hoàn toàn $m\\text{ (kg)}$ chất rắn ở đúng nhiệt độ nóng chảy là:',
      options: [
        '$Q = \\lambda \\cdot m$.',
        '$Q = L \\cdot m$.',
        '$Q = c \\cdot m \\cdot \\Delta t$.',
        '$Q = \\frac{\\lambda}{m}$.',
      ],
      correctOption: 0,
      explanation: '$\\lambda$ (J/kg) là nhiệt nóng chảy riêng ($Q = \\lambda m$), còn $L$ (J/kg) là nhiệt hóa hơi riêng ($Q = L m$).',
    },
    {
      id: 'mq_vl12_1_10_2',
      type: 'mcq',
      prompt: 'Trong thí nghiệm đo nhiệt hóa hơi riêng $L = \\frac{P \\cdot \\Delta \\tau}{\\Delta m}$ của nước bằng ấm điện công suất $P$, đại lượng $\\Delta m$ là:',
      options: [
        'Khối lượng nước đã hóa hơi (lượng giảm số chỉ trên cân điện tử) trong thời gian $\\Delta \\tau$ nước đang sôi.',
        'Tổng khối lượng nước ban đầu trong ấm.',
        'Khối lượng vỏ ấm điện.',
        'Khối lượng nước đá bỏ thêm vào ấm.',
      ],
      correctOption: 0,
      explanation: 'Khi nước đang sôi ổn định ở $100^\\circ\\text{C}$, độ giảm khối lượng $\\Delta m$ chính là phần nước đã hóa hơi nhận công suất $P\\Delta\\tau$.',
    },
    {
      id: 'mq_vl12_1_10_3',
      type: 'true_false',
      prompt: 'Nhiệt nóng chảy riêng và nhiệt hóa hơi riêng đều có đơn vị chuẩn SI là $\\text{J/kg}$.',
      correctBool: true,
      explanation: 'Đúng! Cả $\\lambda = Q/m$ và $L = Q/m$ đều tính bằng $\\text{J/kg}$.',
    },
  ],

  ch1_t6_f2: [
    {
      id: 'mq_vl12_1_11_1',
      type: 'mcq',
      prompt: 'Trên đồ thị nhiệt độ theo nhiệt lượng $(t, Q)$ hoặc thời gian đun $(t, \\tau)$ khi đun nóng liên tục nước đá từ $-10^\\circ\\text{C}$ lên $100^\\circ\\text{C}$, các đoạn NẰM NGANG ứng với quá trình nào?',
      options: [
        'Quá trình chuyển thể (nóng chảy ở $0^\\circ\\text{C}$ hoặc sôi ở $100^\\circ\\text{C}$).',
        'Quá trình nước đá tăng nhiệt độ.',
        'Quá trình nước lỏng tăng nhiệt độ.',
        'Khi tắt bếp không đun nữa.',
      ],
      correctOption: 0,
      explanation: 'Đoạn nằm ngang ($t = \\text{hằng số}$ dù vẫn nhận nhiệt $Q$) chính là quá trình chuyển thể đẳng nhiệt.',
    },
    {
      id: 'mq_vl12_1_11_2',
      type: 'mcq',
      prompt: 'Vì nhiệt dung riêng của nước lỏng ($\\approx 4200\\text{ J/(kg}\\cdot\\text{K)}$) lớn gấp đôi của nước đá ($\\approx 2100\\text{ J/(kg}\\cdot\\text{K)}$), độ dốc đoạn tăng nhiệt độ của nước đá so với nước lỏng trên đồ thị $(t, Q)$ là:',
      options: [
        'Đoạn nước đá dốc hơn đoạn nước lỏng.',
        'Đoạn nước lỏng dốc hơn đoạn nước đá.',
        'Hai đoạn có độ dốc bằng nhau.',
        'Cả hai đoạn đều nằm ngang.',
      ],
      correctOption: 0,
      explanation: 'Độ dốc $\\frac{\\Delta t}{\\Delta Q} = \\frac{1}{mc}$ tỉ lệ nghịch với $c$, nên $c_{\\text{đá}}$ nhỏ hơn thì độ dốc lớn hơn.',
    },
    {
      id: 'mq_vl12_1_11_3',
      type: 'true_false',
      prompt: 'Nếu công suất đun $P$ không đổi, thời gian $\\Delta \\tau$ trên đoạn nằm ngang ở $100^\\circ\\text{C}$ dài hơn rất nhiều so với ở $0^\\circ\\text{C}$ vì $L_{\\text{hóa hơi}} \\gg \\lambda_{\\text{nóng chảy}}$.',
      correctBool: true,
      explanation: 'Đúng! $L \\approx 2,26\\cdot 10^6\\text{ J/kg}$ lớn hơn gần 7 lần so với $\\lambda \\approx 3,34\\cdot 10^5\\text{ J/kg}$.',
    },
  ],

  // ============================================================================
  // VẬT LÍ 12 · CHƯƠNG 2: KHÍ LÍ TƯỞNG
  // ============================================================================
  ch2_t1_f1: [
    {
      id: 'mq_vl12_2_1_1',
      type: 'mcq',
      prompt: 'Chuyển động Brown của các hạt phấn hoa lơ lửng trong nước là bằng chứng thực nghiệm trực tiếp chứng tỏ:',
      options: [
        'Các phân tử nước chuyển động nhiệt hỗn loạn không ngừng và va chạm vào hạt phấn hoa.',
        'Hạt phấn hoa là sinh vật tự bơi trong nước.',
        'Dòng điện chạy qua nước đẩy hạt phấn hoa.',
        'Các phân tử nước đứng yên hoàn toàn.',
      ],
      correctOption: 0,
      explanation: 'Các phân tử nước chuyển động hỗn loạn va chạm không cân bằng từ mọi phía khiến hạt phấn hoa chuyển động zic-zac.',
    },
    {
      id: 'mq_vl12_2_1_2',
      type: 'mcq',
      prompt: 'Giả thiết nào sau đây đúng với mô hình KHÍ LÍ TƯỞNG?',
      options: [
        'Coi các phân tử như chất điểm (thể tích riêng không đáng kể) và chỉ tương tác khi va chạm.',
        'Các phân tử hút nhau rất mạnh ở mọi khoảng cách.',
        'Thể tích riêng của các phân tử chiếm hết nửa thể tích bình.',
        'Va chạm giữa các phân tử là va chạm mềm mất hết động năng.',
      ],
      correctOption: 0,
      explanation: 'Khí lí tưởng coi phân tử là chất điểm, va chạm hoàn toàn đàn hồi và bỏ qua tương tác khi chưa va chạm.',
    },
    {
      id: 'mq_vl12_2_1_3',
      type: 'true_false',
      prompt: 'Số mol $n$ của khối khí khối lượng $m$, khối lượng mol $M$ và số phân tử $N$ liên hệ qua $n = \\frac{m}{M} = \\frac{N}{N_A}$.',
      correctBool: true,
      explanation: 'Đúng! Với hằng số Avogadro $N_A \\approx 6,02\\cdot 10^{23}\\text{ mol}^{-1}$.',
    },
  ],

  ch2_t2_f1: [
    {
      id: 'mq_vl12_2_2_1',
      type: 'mcq',
      prompt: 'Ba thông số xác định trạng thái của một lượng khí xác định gồm:',
      options: [
        'Áp suất $p$, thể tích $V$ và nhiệt độ tuyệt đối $T$.',
        'Khối lượng $m$, vận tốc $v$ và thời gian $t$.',
        'Áp suất $p$, lực đẩy $F$ và chiều dài $l$.',
        'Khối lượng riêng $\\rho$, nhiệt dung riêng $c$ và thể tích $V$.',
      ],
      correctOption: 0,
      explanation: 'Trạng thái một lượng khí được đặc trưng bởi bộ ba thông số $(p, V, T)$.',
    },
    {
      id: 'mq_vl12_2_2_2',
      type: 'mcq',
      prompt: 'Quy đổi đúng đơn vị áp suất và thể tích sang chuẩn SI ($\\text{Pa}, \\text{m}^3$) là:',
      options: [
        '$1\\text{ atm} \\approx 1,013\\cdot 10^5\\text{ Pa}$; $1\\text{ lít} = 10^{-3}\\text{ m}^3$.',
        '$1\\text{ atm} = 100\\text{ Pa}$; $1\\text{ lít} = 10^{-2}\\text{ m}^3$.',
        '$1\\text{ bar} = 10^3\\text{ Pa}$; $1\\text{ cm}^3 = 10^{-3}\\text{ m}^3$.',
        '$1\\text{ mmHg} = 10^5\\text{ Pa}$; $1\\text{ lít} = 1\\text{ m}^3$.',
      ],
      correctOption: 0,
      explanation: 'Chuẩn SI: $1\\text{ lít} = 1\\text{ dm}^3 = 10^{-3}\\text{ m}^3$; $1\\text{ atm} \\approx 1,013\\cdot 10^5\\text{ Pa} = 760\\text{ mmHg}$.',
    },
    {
      id: 'mq_vl12_2_2_3',
      type: 'true_false',
      prompt: 'Trong các định luật chất khí (Charles, đẳng tích, Clapeyron), có thể thay trực tiếp nhiệt độ Celsius $t\\ (^\\circ\\text{C})$ mà không cần đổi sang Kelvin $T$.',
      correctBool: false,
      explanation: 'Sai! Bắt buộc luôn phải đổi sang nhiệt độ tuyệt đối Kelvin $T = t + 273$ (hoặc $273,15$).',
    },
  ],

  ch2_t2_f2: [
    {
      id: 'mq_vl12_2_3_1',
      type: 'mcq',
      prompt: 'Nội dung định luật Boyle cho một lượng khí lí tưởng xác định ở nhiệt độ không đổi (đẳng nhiệt) là:',
      options: [
        '$p \\cdot V = \\text{hằng số}$ ($p$ tỉ lệ nghịch với $V$).',
        '$\\frac{V}{T} = \\text{hằng số}$.',
        '$\\frac{p}{T} = \\text{hằng số}$.',
        '$p + V = \\text{hằng số}$.',
      ],
      correctOption: 0,
      explanation: 'Trong quá trình đẳng nhiệt ($T = \\text{const}$), áp suất tỉ lệ nghịch với thể tích: $p_1 V_1 = p_2 V_2$.',
    },
    {
      id: 'mq_vl12_2_3_2',
      type: 'mcq',
      prompt: 'Trong hệ tọa độ $(p - V)$, đường đẳng nhiệt của một lượng khí xác định có dạng là:',
      options: [
        'Một nhánh đường hypebol.',
        'Đường thẳng đi qua gốc tọa độ.',
        'Đường thẳng song song trục $p$.',
        'Đường tròn.',
      ],
      correctOption: 0,
      explanation: 'Vì $p = \\text{const}/V$ nên đồ thị $(p - V)$ của quá trình đẳng nhiệt là một đường hypebol.',
    },
    {
      id: 'mq_vl12_2_3_3',
      type: 'true_false',
      prompt: 'Khi nén khí đẳng nhiệt làm thể tích giảm đi 3 lần thì áp suất của khối khí tăng lên 3 lần.',
      correctBool: true,
      explanation: 'Đúng! Vì $p_1 V_1 = p_2 V_2$, nếu $V_2 = V_1/3$ thì $p_2 = 3p_1$.',
    },
  ],

  ch2_t3_f1: [
    {
      id: 'mq_vl12_2_4_1',
      type: 'mcq',
      prompt: 'Theo định luật Charles, trong quá trình đẳng áp của một lượng khí xác định:',
      options: [
        'Thể tích $V$ tỉ lệ thuận với nhiệt độ tuyệt đối $T$: $\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$.',
        'Thể tích tỉ lệ nghịch với $T$.',
        'Thể tích tỉ lệ thuận với nhiệt độ $t\\ (^\\circ\\text{C})$.',
        'Áp suất tỉ lệ thuận với thể tích.',
      ],
      correctOption: 0,
      explanation: 'Khi $p = \\text{hằng số}$, $V / T = \\text{hằng số}$ (chú ý $T$ là nhiệt độ Kelvin!).',
    },
    {
      id: 'mq_vl12_2_4_2',
      type: 'mcq',
      prompt: 'Trong hệ tọa độ $(V - T)$ với $T$ tính theo Kelvin, đường đẳng áp là:',
      options: [
        'Đường thẳng có đường kéo dài đi qua gốc tọa độ $O(0; 0)$.',
        'Đường hypebol.',
        'Đường thẳng song song trục $T$.',
        'Đường parabol.',
      ],
      correctOption: 0,
      explanation: 'Vì $V = (\\text{hằng số}) \\cdot T$ nên trên đồ thị $(V - T)$ đó là đường thẳng kéo dài đi qua gốc tọa độ.',
    },
    {
      id: 'mq_vl12_2_4_3',
      type: 'true_false',
      prompt: 'Trên đồ thị $(V - T)$ của cùng một lượng khí, đường đẳng áp nằm phía trên (góc nghiêng lớn hơn) ứng với áp suất NHỎ hơn.',
      correctBool: true,
      explanation: 'Đúng! Hệ số góc $\\frac{V}{T} = \\frac{nR}{p}$ tỉ lệ nghịch với $p$, nên đường dốc hơn có áp suất $p$ nhỏ hơn.',
    },
  ],

  ch2_t4_f1: [
    {
      id: 'mq_vl12_2_5_1',
      type: 'mcq',
      prompt: 'Trong quá trình đẳng tích ($V = \\text{hằng số}$) của một lượng khí lí tưởng xác định, mối liên hệ đúng là:',
      options: [
        '$\\frac{p_1}{T_1} = \\frac{p_2}{T_2}$.',
        '$p_1 T_1 = p_2 T_2$.',
        '$\\frac{p_1}{t_1(^\\circ\\text{C})} = \\frac{p_2}{t_2(^\\circ\\text{C})}$.',
        '$p$ không thay đổi khi đun nóng.',
      ],
      correctOption: 0,
      explanation: 'Khi giữ thể tích bình kín không đổi, áp suất tỉ lệ thuận với nhiệt độ tuyệt đối $T$: $p/T = \\text{const}$.',
    },
    {
      id: 'mq_vl12_2_5_2',
      type: 'mcq',
      prompt: 'Đun nóng một bình thép kín chứa khí lí tưởng (coi thể tích bình không đổi) từ $300\\text{ K}$ lên $600\\text{ K}$. Áp suất khí trong bình sẽ:',
      options: [
        'Tăng lên gấp đôi.',
        'Giảm đi một nửa.',
        'Không đổi.',
        'Tăng gấp bốn.',
      ],
      correctOption: 0,
      explanation: 'Theo $\\frac{p_2}{p_1} = \\frac{T_2}{T_1} = \\frac{600}{300} = 2$, áp suất tăng gấp 2 lần.',
    },
    {
      id: 'mq_vl12_2_5_3',
      type: 'true_false',
      prompt: 'Trên đồ thị $(p - T)$ của một lượng khí xác định, đường đẳng tích có đường kéo dài đi qua gốc tọa độ $O$.',
      correctBool: true,
      explanation: 'Đúng! Do $p = (\\text{hằng số}) \\cdot T$, đường biểu diễn trên hệ $(p - T)$ là đường thẳng hướng về gốc $O(0; 0)$.',
    },
  ],

  ch2_t5_f1: [
    {
      id: 'mq_vl12_2_6_1',
      type: 'mcq',
      prompt: 'Phương trình Clapeyron cho $n$ mol khí lí tưởng ở trạng thái $(p, V, T)$ là:',
      options: [
        '$pV = nRT = \\frac{m}{M}RT$.',
        '$pV = \\frac{nR}{T}$.',
        '$pT = nRV$.',
        '$pV = \\frac{M}{m}RT$.',
      ],
      correctOption: 0,
      explanation: 'Phương trình Clapeyron: $pV = nRT$, với $R = 8,31\\text{ J/(mol}\\cdot\\text{K)}$ khi dùng chuẩn SI.',
    },
    {
      id: 'mq_vl12_2_6_2',
      type: 'mcq',
      prompt: 'Nếu giữ nguyên khối lượng khí trong bình khi thay đổi cả ba thông số trạng thái từ $(p_1, V_1, T_1)$ sang $(p_2, V_2, T_2)$ thì phương trình trạng thái là:',
      options: [
        '$\\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2}$.',
        '$p_1 V_1 T_1 = p_2 V_2 T_2$.',
        '$\\frac{p_1 T_1}{V_1} = \\frac{p_2 T_2}{V_2}$.',
        '$\\frac{V_1}{p_1 T_1} = \\frac{V_2}{p_2 T_2}$.',
      ],
      correctOption: 0,
      explanation: 'Phương trình trạng thái khí lí tưởng: $\\frac{pV}{T} = nR = \\text{hằng số}$ khi lượng khí không đổi.',
    },
    {
      id: 'mq_vl12_2_6_3',
      type: 'true_false',
      prompt: 'Khối lượng riêng $\\rho$ của một chất khí tỉ lệ thuận với áp suất $p$ và tỉ lệ nghịch với nhiệt độ tuyệt đối $T$: $\\rho = \\frac{pM}{RT}$.',
      correctBool: true,
      explanation: 'Đúng! Từ $pV = \\frac{m}{M}RT \\Rightarrow \\rho = \\frac{m}{V} = \\frac{pM}{RT}$.',
    },
  ],

  ch2_t6_f1: [
    {
      id: 'mq_vl12_2_7_1',
      type: 'mcq',
      prompt: 'Một ống thủy tinh thẳng đứng một đầu kín ở dưới, bên trong giam cột khí bằng cột thủy ngân dài $h\\text{ (mmHg)}$, áp suất khí quyển là $p_0\\text{ (mmHg)}$. Áp suất của cột khí bên dưới là:',
      options: [
        '$p = p_0 + h$.',
        '$p = p_0 - h$.',
        '$p = h - p_0$.',
        '$p = p_0$.',
      ],
      correctOption: 0,
      explanation: 'Miệng ống hướng lên: cột khí bên dưới phải đỡ cả áp suất khí quyển $p_0$ và cột thủy ngân $h$, nên $p = p_0 + h$.',
    },
    {
      id: 'mq_vl12_2_7_2',
      type: 'mcq',
      prompt: 'Nếu lật ngược ống thủy tinh thẳng đứng sao cho miệng ống hướng XUỐNG dưới (thủy ngân không chảy ra ngoài), áp suất cột khí ở phía trên là:',
      options: [
        '$p = p_0 - h$.',
        '$p = p_0 + h$.',
        '$p = p_0$.',
        '$p = 2p_0 + h$.',
      ],
      correctOption: 0,
      explanation: 'Khi miệng ống hướng xuống: áp suất khí quyển bên ngoài đẩy lên cân bằng với khí trong ống cộng cột thủy ngân ($p + h = p_0 \\Rightarrow p = p_0 - h$).',
    },
    {
      id: 'mq_vl12_2_7_3',
      type: 'true_false',
      prompt: 'Khi đặt ống thủy tinh nằm ngang cân bằng, áp suất khối khí bị giam trong ống đúng bằng áp suất khí quyển $p_0$.',
      correctBool: true,
      explanation: 'Đúng! Khi nằm ngang, trọng lượng cột thủy ngân vuông góc trục ống nên $p = p_0$.',
    },
  ],

  ch2_t6_f2: [
    {
      id: 'mq_vl12_2_8_1',
      type: 'mcq',
      prompt: 'Một quá trình biến đổi trạng thái có đồ thị trên hệ $(p - T)$ là đoạn thẳng nằm song song với trục $T$ (áp suất $p$ không đổi). Đây là quá trình gì?',
      options: [
        'Quá trình đẳng áp.',
        'Quá trình đẳng tích.',
        'Quá trình đẳng nhiệt.',
        'Quá trình đoạn nhiệt.',
      ],
      correctOption: 0,
      explanation: 'Đoạn thẳng vuông góc trục $p$ (song song trục $T$) có $p = \\text{hằng số}$ nên là quá trình đẳng áp.',
    },
    {
      id: 'mq_vl12_2_8_2',
      type: 'mcq',
      prompt: 'Khi đọc đồ thị chu trình trên hệ trục $(p - V)$ hoặc $(V - T)$, để tìm trạng thái có thể tích nhỏ nhất trên đồ thị $(p - T)$, ta sử dụng quy tắc nào?',
      options: [
        'Kẻ các đường đẳng tích đi qua gốc tọa độ: đường có độ dốc $p/T$ LỚN hơn ứng với thể tích NHỎ hơn.',
        'Độ dốc $p/T$ càng lớn thì thể tích càng lớn.',
        'Điểm có áp suất thấp nhất luôn có thể tích nhỏ nhất.',
        'Mọi điểm trên cùng đường thẳng bất kì đều cùng thể tích.',
      ],
      correctOption: 0,
      explanation: 'Vì $\\frac{p}{T} = \\frac{nR}{V}$, đường thẳng qua gốc $O$ có góc nghiêng lớn hơn thì $\\frac{p}{T}$ lớn hơn $\\Rightarrow V$ nhỏ hơn.',
    },
    {
      id: 'mq_vl12_2_8_3',
      type: 'true_false',
      prompt: 'Trên đồ thị $(p - V)$, đường đẳng tích là đoạn thẳng song song với trục $p$ (vuông góc trục $V$).',
      correctBool: true,
      explanation: 'Đúng! Đường thẳng đứng trên trục $V$ giữ $V$ không đổi chính là đường đẳng tích.',
    },
  ],

  ch2_t6_f3: [
    {
      id: 'mq_vl12_2_9_1',
      type: 'mcq',
      prompt: 'Khinh khí cầu bay lên được nhờ lực đẩy Archimedes khi đun nóng không khí bên trong vỏ cầu là vì:',
      options: [
        'Khi nhiệt độ tăng (áp suất gần như bằng áp suất ngoài), không khí bên trong nở ra làm khối lượng riêng giảm nhỏ hơn không khí xung quanh.',
        'Không khí nóng hút từ trường Trái Đất đẩy lên.',
        'Áp suất bên trong vỏ tăng cao gấp 10 lần bên ngoài.',
        'Khối lượng mol của không khí bị giảm một nửa khi nóng.',
      ],
      correctOption: 0,
      explanation: 'Vì miệng khinh khí cầu hở nên $p_{\\text{trong}} \\approx p_{\\text{ngoài}}$; khi tăng $T$, $\\rho_{\\text{trong}} = \\frac{pM}{RT}$ giảm $\\Rightarrow F_A > P_{\\text{tổng}}$.',
    },
    {
      id: 'mq_vl12_2_9_2',
      type: 'mcq',
      prompt: 'Điều kiện cân bằng lơ lửng của khinh khí cầu có vỏ + giỏ khối lượng $m_{\\text{vỏ}}$, thể tích $V$ trong không khí có khối lượng riêng $\\rho_0$ là:',
      options: [
        '$\\rho_0 V g = m_{\\text{vỏ}} g + \\rho_{\\text{trong}} V g$.',
        '$\\rho_{\\text{trong}} V g = m_{\\text{vỏ}} g$.',
        '$\\rho_0 = \\rho_{\\text{trong}}$ bất chấp $m_{\\text{vỏ}}$.',
        '$P_{\\text{vỏ}} > F_A$.',
      ],
      correctOption: 0,
      explanation: 'Lực đẩy Archimedes $F_A = \\rho_0 V g$ phải cân bằng với tổng trọng lượng của vỏ cầu và lượng khí nóng bên trong.',
    },
    {
      id: 'mq_vl12_2_9_3',
      type: 'true_false',
      prompt: 'Với bong bóng khí nổi từ đáy hồ lên mặt nước (nhiệt độ coi như không đổi), áp suất xung quanh giảm dần làm thể tích bong bóng tăng dần.',
      correctBool: true,
      explanation: 'Đúng! Khi lên gần mặt nước, $p$ giảm nên theo định luật Boyle thể tích $V$ của bóng khí tăng lên.',
    },
  ],

  ch2_t7_f1: [
    {
      id: 'mq_vl12_2_10_1',
      type: 'mcq',
      prompt: 'Công thức liên hệ áp suất chất khí theo mô hình động học phân tử (mật độ phân tử $\\mu = N/V$, động năng tịnh tiến trung bình $\\bar{W}_{\\text{đ}}$) là:',
      options: [
        '$p = \\frac{2}{3}\\mu \\bar{W}_{\\text{đ}} = \\frac{1}{3}\\mu m_0 \\overline{v^2}$.',
        '$p = \\frac{3}{2}\\mu \\bar{W}_{\\text{đ}}$.',
        '$p = \\frac{1}{2}\\mu m_0 \\overline{v^2}$.',
        '$p = \\mu k T^2$.',
      ],
      correctOption: 0,
      explanation: 'Áp suất khí lí tưởng $p = \\frac{1}{3}\\mu m_0 \\overline{v^2} = \\frac{2}{3}\\mu \\bar{W}_{\\text{đ}}$.',
    },
    {
      id: 'mq_vl12_2_10_2',
      type: 'mcq',
      prompt: 'Động năng tịnh tiến trung bình của mỗi phân tử khí lí tưởng phụ thuộc duy nhất vào đại lượng nào sau đây?',
      options: [
        'Nhiệt độ tuyệt đối $T$: $\\bar{W}_{\\text{đ}} = \\frac{3}{2}kT$.',
        'Loại khí (khối lượng mol $M$).',
        'Áp suất bình chứa.',
        'Thể tích bình chứa.',
      ],
      correctOption: 0,
      explanation: 'Mọi phân tử khí lí tưởng khác nhau ở cùng nhiệt độ $T$ đều có cùng động năng tịnh tiến trung bình $\\frac{3}{2}kT$.',
    },
    {
      id: 'mq_vl12_2_10_3',
      type: 'true_false',
      prompt: 'Ở cùng nhiệt độ $T$, phân tử khí nhẹ hơn (khối lượng mol $M$ nhỏ hơn) có tốc độ căn quân phương $v_{\\text{rms}} = \\sqrt{\\frac{3RT}{M}}$ lớn hơn.',
      correctBool: true,
      explanation: 'Đúng! Vì $\\frac{1}{2}m_0\\overline{v^2} = \\frac{3}{2}kT$, phân tử nhẹ hơn phải chuyển động nhanh hơn.',
    },
  ],

  ch2_t8_f1: [
    {
      id: 'mq_vl12_2_11_1',
      type: 'mcq',
      prompt: 'Sai lầm phổ biến nhất khi tính số mol bằng phương trình Clapeyron $pV = nRT$ với $R = 8,31\\text{ J/(mol}\\cdot\\text{K)}$ là gì?',
      options: [
        'Thay áp suất theo $\\text{atm}$ hoặc thể tích theo $\\text{lít}$ mà quên đổi về chuẩn SI ($\\text{Pa}$ và $\\text{m}^3$).',
        'Đổi nhiệt độ từ $^\\circ\\text{C}$ sang $\\text{K}$.',
        'Đổi $1\\text{ lít} = 10^{-3}\\text{ m}^3$.',
        'Dùng $M$ bằng $\\text{kg/mol}$ khi tính $v_{\\text{rms}}$.',
      ],
      correctOption: 0,
      explanation: 'Khi dùng $R = 8,31\\text{ J/(mol}\\cdot\\text{K)}$, bắt buộc $p$ là $\\text{Pa}$, $V$ là $\\text{m}^3$ và $T$ là $\\text{K}$.',
    },
    {
      id: 'mq_vl12_2_11_2',
      type: 'mcq',
      prompt: 'Khi tính tốc độ căn quân phương $v_{\\text{rms}} = \\sqrt{\\frac{3RT}{M}}$ cho khí Oxy ($M = 32\\text{ g/mol}$), giá trị $M$ phải thay vào công thức là:',
      options: [
        '$0,032\\text{ kg/mol}$.',
        '$32\\text{ kg/mol}$.',
        '$16\\text{ g/mol}$.',
        '$0,016\\text{ kg/mol}$.',
      ],
      correctOption: 0,
      explanation: 'Khối lượng mol trong hệ SI phải đổi từ $\\text{g/mol}$ sang $\\text{kg/mol}$ (chia cho $1000$): $32\\text{ g/mol} = 0,032\\text{ kg/mol}$.',
    },
    {
      id: 'mq_vl12_2_11_3',
      type: 'true_false',
      prompt: 'Nếu quên cộng $273$ để chuyển từ $^\\circ\\text{C}$ sang $\\text{K}$ trong $\\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2}$, kết quả sẽ sai hoàn toàn (ví dụ $0^\\circ\\text{C}$ gây chia cho $0$).',
      correctBool: true,
      explanation: 'Đúng! Mọi tỉ số nhiệt độ trong các định luật khí lí tưởng phải dùng nhiệt độ tuyệt đối Kelvin.',
    },
  ],

  // ============================================================================
  // VẬT LÍ 12 · CHƯƠNG 3: TỪ TRƯỜNG & CẢM ỨNG ĐIỆN TỪ
  // ============================================================================
  ch3_t1_f1: [
    {
      id: 'mq_vl12_3_1_1',
      type: 'mcq',
      prompt: 'Đơn vị chuẩn của cảm ứng từ $B$ trong hệ SI là gì?',
      options: [
        'Tesla ($\\text{T}$).',
        'Weber ($\\text{Wb}$).',
        'Newton ($\\text{N}$).',
        'Volt ($\\text{V}$).',
      ],
      correctOption: 0,
      explanation: 'Cảm ứng từ $B$ đo bằng Tesla ($\\text{T}$), còn Weber ($\\text{Wb}$) là đơn vị của từ thông $\\Phi$.',
    },
    {
      id: 'mq_vl12_3_1_2',
      type: 'mcq',
      prompt: 'Quy tắc nắm bàn tay phải cho dòng điện thẳng dài cho biết điều gì?',
      options: [
        'Ngón cái chỉ chiều dòng điện $I$, bốn ngón tay khum theo chiều các đường sức từ (vectơ $\\vec{B}$).',
        'Ngón cái chỉ chiều lực từ, bốn ngón chỉ chiều dòng điện.',
        'Lòng bàn tay hứng các đường sức từ.',
        'Bốn ngón tay chỉ chiều chuyển động của electron.',
      ],
      correctOption: 0,
      explanation: 'Dùng quy tắc nắm bàn tay phải để xác định chiều cảm ứng từ $\\vec{B}$ do dòng điện thẳng hoặc dòng điện tròn sinh ra.',
    },
    {
      id: 'mq_vl12_3_1_3',
      type: 'true_false',
      prompt: 'Các đường sức từ của mọi từ trường đều là những đường cong kín (hoặc đi từ cực Bắc vào cực Nam ở ngoài nam châm và tiếp nối khép kín bên trong).',
      correctBool: true,
      explanation: 'Đúng! Khác với đường sức điện tĩnh, đường sức từ luôn là đường cong khép kín vì không tồn tại đơn cực từ cô lập.',
    },
  ],

  ch3_t2_f1: [
    {
      id: 'mq_vl12_3_2_1',
      type: 'mcq',
      prompt: 'Độ lớn lực từ tác dụng lên đoạn dây dẫn dài $l$ mang dòng điện $I$ đặt trong từ trường đều $B$ hợp với $\\vec{B}$ góc $\\alpha$ là:',
      options: [
        '$F = B I l \\sin\\alpha$.',
        '$F = B I l \\cos\\alpha$.',
        '$F = \\frac{B I l}{\\sin\\alpha}$.',
        '$F = B q v \\sin\\alpha$.',
      ],
      correctOption: 0,
      explanation: 'Công thức lực từ tác dụng lên đoạn dây dẫn thẳng mang dòng điện: $F = B I l \\sin\\alpha$ (khi dây song song $\\vec{B}$ thì $F = 0$).',
    },
    {
      id: 'mq_vl12_3_2_2',
      type: 'mcq',
      prompt: 'Để xác định chiều của lực từ tác dụng lên đoạn dây dẫn mang dòng điện đặt trong từ trường, ta dùng quy tắc nào?',
      options: [
        'Quy tắc bàn tay trái.',
        'Quy tắc nắm bàn tay phải.',
        'Quy tắc vặn đinh ốc.',
        'Quy tắc hình bình hành lực hấp dẫn.',
      ],
      correctOption: 0,
      explanation: 'Quy tắc bàn tay trái: Đường sức $\\vec{B}$ xuyên vào lòng bàn tay, chiều cổ tay đến ngón tay là chiều dòng điện $I$, ngón cái choãi $90^\\circ$ chỉ chiều lực từ $\\vec{F}$.',
    },
    {
      id: 'mq_vl12_3_2_3',
      type: 'true_false',
      prompt: 'Khi đoạn dây dẫn mang dòng điện đặt song song với các đường sức từ ($\\alpha = 0^\\circ$ hoặc $180^\\circ$), lực từ tác dụng lên dây bằng $0$.',
      correctBool: true,
      explanation: 'Đúng! Vì $\\sin 0^\\circ = \\sin 180^\\circ = 0$ nên $F = BIl\\sin\\alpha = 0$.',
    },
  ],

  ch3_t2_f2: [
    {
      id: 'mq_vl12_3_3_1',
      type: 'mcq',
      prompt: 'Độ lớn lực Lorentz tác dụng lên hạt điện tích $q$ chuyển động với vận tốc $v$ trong từ trường $B$ (góc giữa $\\vec{v}$ và $\\vec{B}$ là $\\alpha$) là:',
      options: [
        '$f_L = |q| \\cdot v \\cdot B \\cdot \\sin\\alpha$.',
        '$f_L = |q| \\cdot v \\cdot B \\cdot \\cos\\alpha$.',
        '$f_L = |q| \\cdot E$.',
        '$f_L = B I l \\sin\\alpha$.',
      ],
      correctOption: 0,
      explanation: 'Lực Lorentz có độ lớn $f_L = |q|vB\\sin\\alpha$, phương vuông góc với cả $\\vec{v}$ và $\\vec{B}$.',
    },
    {
      id: 'mq_vl12_3_3_2',
      type: 'mcq',
      prompt: 'Khi một hạt điện tích bay vào từ trường đều theo phương vuông góc với $\\vec{B}$ (bỏ qua trọng lực), quỹ đạo của hạt có dạng là:',
      options: [
        'Đường tròn đều với bán kính $R = \\frac{mv}{|q|B}$.',
        'Đường thẳng nhanh dần đều.',
        'Đường parabol.',
        'Đứng yên tại chỗ.',
      ],
      correctOption: 0,
      explanation: 'Lực Lorentz luôn vuông góc với $\\vec{v}$ nên đóng vai trò lực hướng tâm, giữ tốc độ $v$ không đổi và tạo quỹ đạo tròn.',
    },
    {
      id: 'mq_vl12_3_3_3',
      type: 'true_false',
      prompt: 'Lực từ (Lorentz) luôn sinh công làm tăng động năng và tốc độ của hạt mang điện.',
      correctBool: false,
      explanation: 'Sai! Vì $\\vec{f}_L \\perp \\vec{v}$, công của lực Lorentz luôn bằng $0$ nên không làm đổi độ lớn vận tốc của hạt.',
    },
  ],

  ch3_t3_f1: [
    {
      id: 'mq_vl12_3_4_1',
      type: 'mcq',
      prompt: 'Từ thông $\\Phi$ gửi qua khung dây gồm $N$ vòng, diện tích mỗi vòng $S$ đặt trong từ trường đều $B$ (góc giữa pháp tuyến $\\vec{n}$ và $\\vec{B}$ là $\\alpha$) là:',
      options: [
        '$\\Phi = N \\cdot B \\cdot S \\cdot \\cos\\alpha$.',
        '$\\Phi = N \\cdot B \\cdot S \\cdot \\sin\\alpha$.',
        '$\\Phi = \\frac{B \\cdot S}{N}$.',
        '$\\Phi = -\\frac{\\Delta \\Phi}{\\Delta t}$.',
      ],
      correctOption: 0,
      explanation: 'Từ thông $\\Phi = NBS\\cos\\alpha$ (đơn vị Weber, $\\text{Wb}$), lưu ý $\\alpha$ là góc hợp bởi $\\vec{B}$ và vectơ pháp tuyến $\\vec{n}$.',
    },
    {
      id: 'mq_vl12_3_4_2',
      type: 'mcq',
      prompt: 'Theo định luật Lenz, dòng điện cảm ứng xuất hiện trong mạch kín có chiều sao cho từ trường cảm ứng do nó sinh ra:',
      options: [
        'Có tác dụng chống lại sự biến thiên của từ thông ban đầu qua mạch kín.',
        'Luôn cùng chiều với từ trường ban đầu trong mọi trường hợp.',
        'Làm tăng gấp đôi sự biến thiên từ thông.',
        'Không tạo ra từ trường nào.',
      ],
      correctOption: 0,
      explanation: 'Định luật Lenz: Nếu $\\Phi$ tăng thì $\\vec{B}_{\\text{cư}}$ ngược chiều $\\vec{B}$; nếu $\\Phi$ giảm thì $\\vec{B}_{\\text{cư}}$ cùng chiều $\\vec{B}$ để chống lại sự biến đổi.',
    },
    {
      id: 'mq_vl12_3_4_3',
      type: 'true_false',
      prompt: 'Độ lớn suất điện động cảm ứng trong mạch tỉ lệ với tốc độ biến thiên từ thông: $|e_{\\text{c}}| = \\left|\\frac{\\Delta \\Phi}{\\Delta t}\\right|$.',
      correctBool: true,
      explanation: 'Đúng! Đó là nội dung định luật Faraday về cảm ứng điện từ.',
    },
  ],

  // ============================================================================
  // VẬT LÍ 12 · CHƯƠNG 4: VẬT LÍ HẠT NHÂN
  // ============================================================================
  ch4_t1_f1: [
    {
      id: 'mq_vl12_4_1_1',
      type: 'mcq',
      prompt: 'Trong kí hiệu hạt nhân $_Z^A X$, số proton và số neutron của hạt nhân lần lượt là:',
      options: [
        '$Z$ proton và $(A - Z)$ neutron.',
        '$A$ proton và $Z$ neutron.',
        '$(A - Z)$ proton và $Z$ neutron.',
        '$Z$ proton và $A$ electron trong nhân.',
      ],
      correctOption: 0,
      explanation: '$Z$ là số hiệu nguyên tử (số proton), $A = Z + N$ là số khối (tổng số nucleon) nên số neutron là $N = A - Z$.',
    },
    {
      id: 'mq_vl12_4_1_2',
      type: 'mcq',
      prompt: 'Đại lượng nào đặc trưng cho MỨC ĐỘ BỀN VỮNG của một hạt nhân?',
      options: [
        'Năng lượng liên kết riêng $\\varepsilon = \\frac{W_{\\text{lk}}}{A}$ (càng lớn hạt nhân càng bền vững).',
        'Số khối $A$ (hạt nhân càng nặng càng bền).',
        'Độ hụt khối $\\Delta m$ tính riêng không chia $A$.',
        'Số electron lớp ngoài cùng.',
      ],
      correctOption: 0,
      explanation: 'Hạt nhân bền vững nhất có năng lượng liên kết riêng $W_{\\text{lk}}/A$ lớn nhất (cỡ hạt nhân trung bình $50 \\le A \\le 80$, như Sắt).',
    },
    {
      id: 'mq_vl12_4_1_3',
      type: 'true_false',
      prompt: 'Khối lượng của một hạt nhân luôn NHỎ hơn tổng khối lượng của các nucleon riêng rẽ tạo thành nó ($m_X < Zm_p + (A-Z)m_n$).',
      correctBool: true,
      explanation: 'Đúng! Phần chênh lệch $\\Delta m = Zm_p + (A - Z)m_n - m_X > 0$ gọi là độ hụt khối, ứng với năng lượng liên kết $W_{\\text{lk}} = \\Delta m c^2$.',
    },
  ],

  ch4_t2_f1: [
    {
      id: 'mq_vl12_4_2_1',
      type: 'mcq',
      prompt: 'Trong mọi phản ứng hạt nhân, 4 định luật bảo toàn nào sau đây luôn nghiệm đúng?',
      options: [
        'Bảo toàn số khối $A$ (nucleon), bảo toàn điện tích $Z$, bảo toàn năng lượng toàn phần và bảo toàn động lượng.',
        'Bảo toàn khối lượng nghỉ, bảo toàn số proton, bảo toàn số neutron.',
        'Bảo toàn động năng và bảo toàn số hạt nhân.',
        'Chỉ bảo toàn năng lượng, không bảo toàn động lượng.',
      ],
      correctOption: 0,
      explanation: 'Chú ý: KHÔNG có định luật bảo toàn khối lượng nghỉ, KHÔNG bảo toàn riêng số proton hay số neutron trong phản ứng hạt nhân.',
    },
    {
      id: 'mq_vl12_4_2_2',
      type: 'mcq',
      prompt: 'Năng lượng tỏa ra hoặc thu vào của phản ứng hạt nhân tính theo tổng khối lượng trước ($m_{\\text{trước}}$) và sau ($m_{\\text{sau}}$) là:',
      options: [
        '$\\Delta E = (m_{\\text{trước}} - m_{\\text{sau}}) c^2$.',
        '$\\Delta E = (m_{\\text{sau}} - m_{\\text{trước}}) c^2$ khi phản ứng tỏa nhiệt.',
        '$\\Delta E = (W_{\\text{lk, trước}} - W_{\\text{lk, sau}})$ luôn dương.',
        '$\\Delta E = 0$ trong mọi phản ứng.',
      ],
      correctOption: 0,
      explanation: 'Khi $m_{\\text{trước}} > m_{\\text{sau}}$ (hay $W_{\\text{lk, sau}} > W_{\\text{lk, trước}}$), $\\Delta E > 0$ và phản ứng TỎA năng lượng.',
    },
    {
      id: 'mq_vl12_4_2_3',
      type: 'true_false',
      prompt: 'Phản ứng nhiệt hạch là quá trình tổng hợp hai hạt nhân rất nhẹ (như Deuterium, Tritium) thành hạt nhân nặng hơn và tỏa ra năng lượng khổng lồ.',
      correctBool: true,
      explanation: 'Đúng! Phản ứng nhiệt hạch là nguồn năng lượng của Mặt Trời và các ngôi sao.',
    },
  ],

  ch4_t3_f1: [
    {
      id: 'mq_vl12_4_3_1',
      type: 'mcq',
      prompt: 'Bản chất của ba loại tia phóng xạ $\\alpha$, $\\beta^-$ và $\\gamma$ lần lượt là:',
      options: [
        'Hạt nhân $_2^4\\text{He}$; dòng electron $_ {-1}^0 e$; sóng điện từ bước sóng cực ngắn (photon).',
        'Sóng điện từ; hạt nhân $_2^4\\text{He}$; dòng proton.',
        'Dòng neutron; dòng positron; sóng âm.',
        'Đều là các hạt không mang điện.',
      ],
      correctOption: 0,
      explanation: 'Tia $\\alpha$ là hạt nhân Heli ($_2^4\\text{He}$), $\\beta^-$ là electron, $\\beta^+$ là positron, còn tia $\\gamma$ là photon năng lượng rất cao không bị lệch trong điện/từ trường.',
    },
    {
      id: 'mq_vl12_4_3_2',
      type: 'mcq',
      prompt: 'Sau thời gian $t = 2T$ ($T$ là chu kì bán rã), số hạt nhân phóng xạ còn lại chưa phân rã bằng bao nhiêu phần trăm số hạt ban đầu $N_0$?',
      options: [
        '$25\\%$.',
        '$50\\%$.',
        '$75\\%$.',
        '$12,5\\%$.',
      ],
      correctOption: 0,
      explanation: 'Theo định luật phóng xạ: $N = N_0 \\cdot 2^{-t/T} = N_0 \\cdot 2^{-2} = \\frac{1}{4}N_0 = 25\\% N_0$.',
    },
    {
      id: 'mq_vl12_4_3_3',
      type: 'true_false',
      prompt: 'Có thể làm chậm hoặc tăng tốc quá trình phân rã phóng xạ của một chất bằng cách đun nóng hay đặt dưới áp suất cực cao.',
      correctBool: false,
      explanation: 'Sai! Quá trình phóng xạ có tính tự phát và hoàn toàn không phụ thuộc vào nhiệt độ, áp suất hay tác động hóa học bên ngoài.',
    },
  ],

  // ============================================================================
  // VẬT LÍ 12 · CHƯƠNG 5 / CHUYÊN ĐỀ MỞ RỘNG
  // ============================================================================
  ch5_t1_f1: [
    {
      id: 'mq_vl12_5_1_1',
      type: 'mcq',
      prompt: 'Điều kiện để xảy ra hiện tượng quang điện ngoài đối với một kim loại có giới hạn quang điện $\\lambda_0$ là bước sóng ánh sáng kích thích $\\lambda$ phải thỏa mãn:',
      options: [
        '$\\lambda \\le \\lambda_0$.',
        '$\\lambda > \\lambda_0$.',
        'Cường độ ánh sáng rất mạnh, không cần xét bước sóng.',
        '$\\lambda = 2\\lambda_0$.',
      ],
      correctOption: 0,
      explanation: 'Năng lượng photon $\\frac{hc}{\\lambda}$ phải $\\ge$ công thoát $A = \\frac{hc}{\\lambda_0}$, tương đương $\\lambda \\le \\lambda_0$.',
    },
    {
      id: 'mq_vl12_5_1_2',
      type: 'mcq',
      prompt: 'Theo mẫu nguyên tử Hydro của Bohr, khi electron chuyển từ quỹ đạo dừng có năng lượng cao $E_m$ về quỹ đạo dừng thấp hơn $E_n$, nguyên tử sẽ:',
      options: [
        'Phát ra một photon có năng lượng $\\varepsilon = hf = E_m - E_n$.',
        'Hấp thụ một photon năng lượng $E_m + E_n$.',
        'Phát ra electron khỏi nguyên tử ngay.',
        'Không trao đổi bức xạ.',
      ],
      correctOption: 0,
      explanation: 'Tiên đề Bohr về sự bức xạ và hấp thụ: chuyển từ mức cao về mức thấp phát ra photon có $\\varepsilon = E_m - E_n$.',
    },
    {
      id: 'mq_vl12_5_1_3',
      type: 'true_false',
      prompt: 'Bán kính quỹ đạo dừng thứ $n$ của electron trong nguyên tử Hydro theo mẫu Bohr tăng tỉ lệ với bình phương của $n$: $r_n = n^2 r_0$.',
      correctBool: true,
      explanation: 'Đúng! Quỹ đạo K ($n=1$) có bán kính $r_0$, L ($n=2$) là $4r_0$, M ($n=3$) là $9r_0$...',
    },
  ],

  ch5_t2_f1: [
    {
      id: 'mq_vl12_5_2_1',
      type: 'mcq',
      prompt: 'Phương pháp chẩn đoán hình ảnh y học nào KHÔNG sử dụng bức xạ ion hóa (tia X)?',
      options: [
        'Siêu âm và Cộng hưởng từ (MRI).',
        'Chụp X-quang thường quy.',
        'Chụp cắt lớp vi tính (CT Scanner).',
        'Cả X-quang và CT đều không dùng bức xạ ion hóa.',
      ],
      correctOption: 0,
      explanation: 'Siêu âm dùng sóng cơ siêu âm, còn MRI dùng từ trường mạnh + sóng vô tuyến (RF), đều an toàn vì không dùng tia X ion hóa.',
    },
    {
      id: 'mq_vl12_5_2_2',
      type: 'mcq',
      prompt: 'Trong chẩn đoán siêu âm, đầu dò phát xung siêu âm tốc độ $v$ đi tới mặt phân cách cơ quan rồi phản xạ quay về sau khoảng thời gian $\\Delta t$. Khoảng cách $d$ từ đầu dò đến cơ quan đó là:',
      options: [
        '$d = \\frac{v \\cdot \\Delta t}{2}$.',
        '$d = v \\cdot \\Delta t$.',
        '$d = 2 v \\cdot \\Delta t$.',
        '$d = \\frac{\\Delta t}{2v}$.',
      ],
      correctOption: 0,
      explanation: 'Sóng đi quãng đường khứ hồi $2d = v\\Delta t$ nên khoảng cách một chiều là $d = \\frac{v\\Delta t}{2}$.',
    },
    {
      id: 'mq_vl12_5_2_3',
      type: 'true_false',
      prompt: 'Bước sóng ngắn nhất của tia X phát ra từ ống Coolidge phụ thuộc nghịch biến với hiệu điện thế tăng tốc $U_{\\text{AK}}$: $\\lambda_{\\min} = \\frac{hc}{eU_{\\text{AK}}}$.',
      correctBool: true,
      explanation: 'Đúng! Tăng hiệu điện thế $U_{\\text{AK}}$ tạo ra tia X có $\\lambda_{\\min}$ càng ngắn và khả năng đâm xuyên càng mạnh.',
    },
  ],
};

export function getMiniQuizQuestionsForForm(
  formId: string,
  chapterId: string
): TheoryMiniQuizQuestion[] {
  const direct = THEORY_MINI_QUIZ_BY_FORM_ID[formId];
  if (Array.isArray(direct) && direct.length >= 2) {
    return direct.slice(0, 3);
  }

  // Fallback: collect related theory questions from forms in the same chapter
  const collected: TheoryMiniQuizQuestion[] = Array.isArray(direct) ? [...direct] : [];
  const usedIds = new Set(collected.map((q) => q.id));

  const targetChapter = ALL_THEORY_CHAPTERS.find((ch) => ch.id === chapterId);
  if (targetChapter) {
    for (const topic of targetChapter.topics) {
      for (const form of topic.forms) {
        if (form.id === formId) continue;
        const pool = THEORY_MINI_QUIZ_BY_FORM_ID[form.id] || [];
        for (const q of pool) {
          if (!usedIds.has(q.id)) {
            collected.push(q);
            usedIds.add(q.id);
          }
          if (collected.length >= 3) return collected;
        }
      }
    }
  }

  return collected.slice(0, 3);
}

export function getMiniQuizPassThreshold(questionCount: number): number {
  if (questionCount <= 0) return 0;
  if (questionCount <= 2) return questionCount; // 100% if only 2 questions
  return Math.ceil((questionCount * 2) / 3); // >= 2/3 for 3+ questions
}
