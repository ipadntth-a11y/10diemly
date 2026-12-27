import type { WorkbookBook, WorkbookQuestion } from '../types';

export const DEFAULT_WORKBOOK_BOOK_ID = 'VL12_C3';

export const CHAPTER3_PDF_URL = '/assets/aistudio/VatLi12_HK2_Chuong3_BaiTap_HS_db24b522.pdf';
export const CHAPTER3_TOTAL_PAGES = 145;

export interface WorkbookTocLesson {
  lessonKey: string;
  shortCode: string;
  title: string;
  fromPage: number;
  toPage: number;
  summary: string;
  sections: {
    label: string;
    pageRange: string;
    fromPage: number;
    codeRange: string;
  }[];
}

export const CHAPTER3_TOC_LESSONS: WorkbookTocLesson[] = [
  {
    lessonKey: 'Bài 14 · Từ trường',
    shortCode: 'Bài 14',
    title: 'Từ trường · Đường sức từ & Từ phổ',
    fromPage: 4,
    toPage: 16,
    summary: '53 câu Trắc nghiệm + 8 chùm Đúng/Sai (Trang 4 – 16)',
    sections: [
      { label: 'Phần I · Trắc nghiệm 4 lựa chọn', pageRange: 'Tr. 4–13', fromPage: 4, codeRange: 'B14-TN-001 → B14-TN-053' },
      { label: 'Phần II · Đúng / Sai', pageRange: 'Tr. 13–16', fromPage: 13, codeRange: 'B14-DS-001 → B14-DS-008' },
    ],
  },
  {
    lessonKey: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    shortCode: 'Bài 15',
    title: 'Lực từ & Cảm ứng từ (Quy tắc bàn tay trái · Cân dòng điện)',
    fromPage: 17,
    toPage: 72,
    summary: '92 câu Trắc nghiệm + 12 chùm Đúng/Sai + 64 bài Trả lời ngắn (Trang 17 – 72)',
    sections: [
      { label: 'Phần I · Trắc nghiệm 4 lựa chọn', pageRange: 'Tr. 17–36', fromPage: 17, codeRange: 'B15-TN-001 → B15-TN-092' },
      { label: 'Phần II · Đúng / Sai', pageRange: 'Tr. 37–42', fromPage: 37, codeRange: 'B15-DS-001 → B15-DS-012' },
      { label: 'Phần III · Trả lời ngắn & Tính toán', pageRange: 'Tr. 42–72', fromPage: 42, codeRange: 'B15-TLN-001 → B15-TLN-064' },
    ],
  },
  {
    lessonKey: 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ',
    shortCode: 'Bài 16',
    title: 'Từ thông · Định luật Faraday – Lenz',
    fromPage: 73,
    toPage: 108,
    summary: '65 câu Trắc nghiệm + 15 chùm Đúng/Sai + 29 bài Trả lời ngắn (Trang 73 – 108)',
    sections: [
      { label: 'Phần I · Trắc nghiệm 4 lựa chọn', pageRange: 'Tr. 73–87', fromPage: 73, codeRange: 'B16-TN-001 → B16-TN-065' },
      { label: 'Phần II · Đúng / Sai', pageRange: 'Tr. 87–94', fromPage: 87, codeRange: 'B16-DS-001 → B16-DS-015' },
      { label: 'Phần III · Trả lời ngắn & Tính toán', pageRange: 'Tr. 95–108', fromPage: 95, codeRange: 'B16-TLN-001 → B16-TLN-029' },
    ],
  },
  {
    lessonKey: 'Bài 17 · Máy phát điện xoay chiều',
    shortCode: 'Bài 17',
    title: 'Dòng điện xoay chiều · Máy phát điện',
    fromPage: 109,
    toPage: 138,
    summary: '99 câu Trắc nghiệm + 10 chùm Đúng/Sai + 19 bài Trả lời ngắn (Trang 109 – 138)',
    sections: [
      { label: 'Phần I · Trắc nghiệm 4 lựa chọn', pageRange: 'Tr. 109–126', fromPage: 109, codeRange: 'B17-TN-001 → B17-TN-099' },
      { label: 'Phần II · Đúng / Sai', pageRange: 'Tr. 127–131', fromPage: 127, codeRange: 'B17-DS-001 → B17-DS-010' },
      { label: 'Phần III · Trả lời ngắn & Tính toán', pageRange: 'Tr. 131–138', fromPage: 131, codeRange: 'B17-TLN-001 → B17-TLN-019' },
    ],
  },
  {
    lessonKey: 'Bài 18 · Ứng dụng hiện tượng cảm ứng điện từ',
    shortCode: 'Bài 18',
    title: 'Máy biến áp · Truyền tải điện năng & Bếp từ',
    fromPage: 139,
    toPage: 141,
    summary: '9 câu Trắc nghiệm + 2 chùm Đúng/Sai (Trang 139 – 141)',
    sections: [
      { label: 'Phần I · Trắc nghiệm 4 lựa chọn', pageRange: 'Tr. 139–140', fromPage: 139, codeRange: 'B18-TN-001 → B18-TN-009' },
      { label: 'Phần II · Đúng / Sai', pageRange: 'Tr. 141', fromPage: 141, codeRange: 'B18-DS-001 → B18-DS-002' },
    ],
  },
  {
    lessonKey: 'Bài 19 · Điện từ trường. Mô hình sóng điện từ',
    shortCode: 'Bài 19',
    title: 'Điện từ trường & Sóng điện từ',
    fromPage: 142,
    toPage: 145,
    summary: '13 câu Trắc nghiệm + 1 chùm Đúng/Sai + Bài tập sóng điện từ (Trang 142 – 145)',
    sections: [
      { label: 'Phần I · Trắc nghiệm 4 lựa chọn', pageRange: 'Tr. 142–144', fromPage: 142, codeRange: 'B19-TN-001 → B19-TN-013' },
      { label: 'Phần II · Đúng / Sai', pageRange: 'Tr. 145', fromPage: 145, codeRange: 'B19-DS-001' },
    ],
  },
];

export function resolveChapter3LessonForPage(page: number): WorkbookTocLesson {
  const p = Math.max(1, Math.min(CHAPTER3_TOTAL_PAGES, Math.floor(page || 4)));
  return (
    CHAPTER3_TOC_LESSONS.find((l) => p >= l.fromPage && p <= l.toPage) ||
    CHAPTER3_TOC_LESSONS[0]
  );
}

export const VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS: WorkbookQuestion[] = [
  // ================= BÀI 14 · TỪ TRƯỜNG (Tr. 4 - 16) =================
  {
    id: 'B14-TN-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 14 · Từ trường',
    type: 'TN',
    page: 4,
    topic: '1.1. Tương tác từ & Từ trường',
    prompt: 'Trong các phát biểu sau, phát biểu nào là **không đúng** khi nói về tương tác từ?',
    options: [
      'A. Nam châm hút được sắt, nickel, cobalt.',
      'B. Hai nam châm đặt gần nhau có thể hút hoặc đẩy nhau.',
      'C. Giữa hai dây dẫn có dòng điện chạy qua không có lực tương tác từ.',
      'D. Dòng điện tác dụng lực từ lên kim nam châm đặt gần nó.',
    ],
    answerKey: 'C',
    explanation:
      'Xung quanh mọi dòng điện đều tồn tại từ trường nên giữa hai dây dẫn mang dòng điện luôn có tương tác từ (hút nhau nếu cùng chiều, đẩy nhau nếu ngược chiều).',
    points: 0.25,
  },
  {
    id: 'B14-TN-004',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 14 · Từ trường',
    type: 'TN',
    page: 4,
    topic: '1.1. Kim nam châm định hướng',
    prompt:
      'Tại mỗi điểm trong từ trường của Trái Đất hoặc của nam châm, kim nam châm nhỏ nằm cân bằng sẽ định hướng như thế nào?',
    options: [
      'A. Luôn nằm vuông góc với đường sức từ.',
      'B. Nằm theo phương tiếp tuyến với đường sức từ tại điểm đó.',
      'C. Quay liên tục không dừng lại.',
      'D. Luôn hướng cực Nam về phía cực Bắc địa lí.',
    ],
    answerKey: 'B',
    explanation:
      'Kim nam châm nhỏ tại mỗi điểm nằm dọc theo phương tiếp tuyến với đường sức từ tại điểm đó, chiều từ cực Nam đến cực Bắc của kim nam châm là chiều đường sức từ.',
    points: 0.25,
  },
  {
    id: 'B14-TN-012',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 14 · Từ trường',
    type: 'TN',
    page: 6,
    topic: '1.2. Đường sức từ',
    prompt:
      'Ở bên ngoài một thanh nam châm thẳng, các đường sức từ có chiều như thế nào?',
    options: [
      'A. Đi vào cực Bắc (N) và đi ra từ cực Nam (S).',
      'B. Đi ra từ cực Bắc (N) và đi vào cực Nam (S).',
      'C. Là các đường thẳng song song vuông góc với trục nam châm.',
      'D. Xuất phát từ chính giữa nam châm và tỏa ra hai bên.',
    ],
    answerKey: 'B',
    explanation:
      'Quy ước: bên ngoài nam châm, đường sức từ đi ra ở cực Bắc (N) và đi vào ở cực Nam (S). Bên trong nam châm, đường sức đi từ Nam sang Bắc thành đường cong khép kín.',
    points: 0.25,
  },
  {
    id: 'B14-TN-023',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 14 · Từ trường',
    type: 'TN',
    page: 8,
    topic: '1.2. Tính chất đường sức từ',
    prompt: 'Tính chất nào sau đây **không phải** là tính chất của đường sức từ?',
    options: [
      'A. Qua mỗi điểm trong không gian có từ trường chỉ vẽ được một đường sức từ.',
      'B. Nơi nào từ trường mạnh hơn thì các đường sức từ được vẽ mau (dày) hơn.',
      'C. Các đường sức từ là những đường cong không khép kín như đường sức điện tĩnh.',
      'D. Chiều của đường sức từ tuân theo quy tắc nắm tay phải đối với dòng điện thẳng.',
    ],
    answerKey: 'C',
    explanation:
      'Từ trường là trường xoáy: các đường sức từ luôn là những đường cong khép kín (hoặc vô hạn ở hai đầu), không có điểm bắt đầu hay kết thúc tự do như điện trường tĩnh.',
    points: 0.25,
  },
  {
    id: 'B14-TN-036',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 14 · Từ trường',
    type: 'TN',
    page: 10,
    topic: '1.3. Quy tắc nắm tay phải',
    prompt:
      'Xét một dây dẫn thẳng dài mang dòng điện không đổi cường độ $I$ hướng thẳng đứng từ dưới lên trên. Vectơ cảm ứng từ tại điểm $M$ nằm ở phía Đông dây dẫn hướng về phía nào?',
    options: [
      'A. Hướng về phía Bắc.',
      'B. Hướng về phía Nam.',
      'C. Hướng thẳng đứng lên trên.',
      'D. Hướng vào dây dẫn (phía Tây).',
    ],
    answerKey: 'A',
    explanation:
      'Áp dụng quy tắc nắm tay phải: ngón cái chỉ lên trên (chiều dòng điện $I$), bốn ngón tay khum lại ở bên phải (phía Đông) đi từ Nam ra Bắc.',
    points: 0.25,
  },
  {
    id: 'B14-DS-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 14 · Từ trường',
    type: 'DS',
    page: 13,
    topic: '2.1. Khái niệm từ trường & Từ phổ',
    prompt:
      'Một học sinh đặt kim nam châm nhỏ thử từ trường gần dây dẫn thẳng dài mang dòng điện không đổi. Xét tính đúng/sai của các phát biểu sau:',
    subQuestions: [
      {
        id: 'a',
        text: 'Xung quanh dòng điện không đổi luôn tồn tại từ trường tác dụng lực từ lên kim nam châm.',
      },
      {
        id: 'b',
        text: 'Khi đổi chiều dòng điện trong dây dẫn thì chiều đường sức từ tại mọi điểm cũng đảo ngược.',
      },
      {
        id: 'c',
        text: 'Đường sức từ của dòng điện thẳng dài là các đường tròn đồng tâm nằm trong mặt phẳng chứa dây dẫn.',
      },
      {
        id: 'd',
        text: 'Vùng có đường sức từ vẽ thưa hơn chứng tỏ từ trường ở đó yếu hơn.',
      },
    ],
    answerKey: [true, true, false, true],
    explanation:
      'a) Đúng. b) Đúng. c) Sai — đường sức từ nằm trong mặt phẳng VUÔNG GÓC với dây dẫn. d) Đúng.',
    points: 1,
  },
  {
    id: 'B14-DS-005',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 14 · Từ trường',
    type: 'DS',
    page: 15,
    topic: '2.2. Từ trường Trái Đất & Ống dây',
    prompt:
      'Khi cho dòng điện không đổi chạy qua một ống dây hình trụ dài đặt nằm ngang, các đường sức từ phân bố bên trong và bên ngoài ống dây. Xét các nhận định:',
    subQuestions: [
      {
        id: 'a',
        text: 'Từ trường bên trong lòng ống dây dài gần như là từ trường đều.',
      },
      {
        id: 'b',
        text: 'Bên ngoài ống dây, đường sức từ có hình dạng tương tự đường sức của một thanh nam châm thẳng.',
      },
      {
        id: 'c',
        text: 'Đầu ống dây có đường sức đi ra đóng vai trò là cực Nam (S) của ống dây.',
      },
      {
        id: 'd',
        text: 'Tăng cường độ dòng điện chạy qua ống dây làm mật độ đường sức từ tăng lên.',
      },
    ],
    answerKey: [true, true, false, true],
    explanation:
      'a) Đúng. b) Đúng. c) Sai — đầu ống dây có đường sức đi ra là cực Bắc (N). d) Đúng vì cảm ứng từ tỉ lệ thuận với $I$.',
    points: 1,
  },

  // ================= BÀI 15 · LỰC TỪ & CẢM ỨNG TỪ (Tr. 17 - 72) =================
  {
    id: 'B15-TN-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    type: 'TN',
    page: 17,
    topic: '1.1. Công thức lực từ & cảm ứng từ',
    prompt:
      'Một đoạn dây dẫn thẳng dài $l$ mang dòng điện cường độ $I$ đặt hợp với vectơ cảm ứng từ $\\vec{B}$ một góc $\\alpha$. Độ lớn lực từ $F$ tác dụng lên đoạn dây dẫn được tính bởi biểu thức nào?',
    options: [
      'A. $F = BIl\\cos\\alpha$',
      'B. $F = BIl\\sin\\alpha$',
      'C. $F = BIl\\tan\\alpha$',
      'D. $F = \\dfrac{BI}{l}\\sin\\alpha$',
    ],
    answerKey: 'B',
    explanation: 'Độ lớn lực từ tác dụng lên đoạn dây dẫn mang dòng điện là $F = BIl\\sin\\alpha$.',
    points: 0.25,
  },
  {
    id: 'B15-TN-012',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    type: 'TN',
    page: 19,
    topic: '1.1. Quy tắc bàn tay trái',
    prompt:
      'Lực từ tác dụng lên một đoạn dây dẫn thẳng mang dòng điện đặt trong từ trường đều có phương như thế nào?',
    options: [
      'A. Trùng với phương của dòng điện.',
      'B. Trùng với phương của đường sức từ.',
      'C. Vuông góc với mặt phẳng chứa đoạn dây dẫn và vectơ cảm ứng từ $\\vec{B}$.',
      'D. Tạo với đường sức từ một góc $45^\\circ$.',
    ],
    answerKey: 'C',
    explanation:
      'Theo quy tắc bàn tay trái, lực từ $\\vec{F}$ luôn vuông góc với cả đoạn dây dẫn mang dòng điện và vectơ cảm ứng từ $\\vec{B}$.',
    points: 0.25,
  },
  {
    id: 'B15-TN-030',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    type: 'TN',
    page: 23,
    topic: '1.2. Đơn vị đo cảm ứng từ SI',
    prompt: 'Trong hệ đo lường SI, đơn vị của cảm ứng từ $B$ là gì?',
    options: [
      'A. Vêbe ($\text{Wb}$).',
      'B. Tesla ($\text{T}$).',
      'C. Ampe ($\text{A}$).',
      'D. Niutơn ($\text{N}$).',
    ],
    answerKey: 'B',
    explanation: 'Đơn vị chuẩn SI của cảm ứng từ $B$ là Tesla ($\text{T}$), với $1\\,\\text{T} = 1\\,\\text{N/(A}\\cdot\\text{m)}$.',
    points: 0.25,
  },
  {
    id: 'B15-TN-054',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    type: 'TN',
    page: 28,
    topic: '1.3. Đo cảm ứng từ bằng cân dòng điện',
    prompt:
      'Khi đặt đoạn dây dẫn thẳng mang dòng điện **song song** với các đường sức từ của từ trường đều thì lực từ tác dụng lên đoạn dây có độ lớn:',
    options: [
      'A. Đạt cực đại $F_{\\max} = BIl$.',
      'B. Bằng $\\dfrac{1}{2}BIl$.',
      'C. Bằng $0$.',
      'D. Phụ thuộc vào tiết diện dây dẫn.',
    ],
    answerKey: 'C',
    explanation: 'Khi dây song song với đường sức từ thì $\\alpha = 0^\\circ$ hoặc $180^\\circ \\Rightarrow \\sin\\alpha = 0 \\Rightarrow F = 0$.',
    points: 0.25,
  },
  {
    id: 'B15-DS-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    type: 'DS',
    page: 37,
    topic: '2.1. Thí nghiệm cân dòng điện đo cảm ứng từ B',
    prompt:
      'Trong thí nghiệm đo độ lớn cảm ứng từ bằng cân điện tử, một khung dây hình chữ nhật gồm $N = 100$ vòng có cạnh dưới dài $l = 0,08\\,\\text{m}$ đặt vuông góc với đường sức từ đều của nam châm chữ U. Khi bật dòng điện $I$, số chỉ của cân thay đổi một lượng $\\Delta m$. Xét các phát biểu:',
    subQuestions: [
      {
        id: 'a',
        text: 'Lực từ tác dụng lên cạnh dưới của khung dây có phương vuông góc với cạnh dưới và vectơ cảm ứng từ.',
      },
      {
        id: 'b',
        text: 'Nếu đảo chiều dòng điện trong khung dây thì lực từ tác dụng lên cạnh dưới đổi chiều ngược lại.',
      },
      {
        id: 'c',
        text: 'Cảm ứng từ phụ thuộc vào cường độ dòng điện thử $I$ đặt trong từ trường của nam châm.',
      },
      {
        id: 'd',
        text: 'Khi cân ổn định, độ lớn cảm ứng từ xác định bởi $B = \\dfrac{\\Delta m\\,g}{NIl}$.',
      },
    ],
    answerKey: [true, true, false, true],
    explanation:
      'a) Đúng. b) Đúng. c) Sai — $B$ đặc trưng cho từ trường của nam châm, không phụ thuộc dòng điện thử $I$. d) Đúng (do lực từ $F = NBIl$ cân bằng với độ biến thiên trọng lượng $\\Delta m\\,g$).',
    points: 1,
  },
  {
    id: 'B15-DS-006',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    type: 'DS',
    page: 40,
    topic: '2.2. Hai dòng điện song song & Khung dây',
    prompt:
      'Đặt một đoạn dây dẫn thẳng có chiều dài $l = 0,40\\,\\text{m}$, mang dòng điện $I = 5,0\\,\\text{A}$ trong từ trường đều có $B = 0,20\\,\\text{T}$. Xét tính đúng/sai của các nhận định sau:',
    subQuestions: [
      {
        id: 'a',
        text: 'Lực từ tác dụng lên dây dẫn có giá trị lớn nhất bằng $0,40\\,\\text{N}$.',
      },
      {
        id: 'b',
        text: 'Khi góc giữa dây dẫn và vectơ cảm ứng từ bằng $30^\\circ$, lực từ có độ lớn $0,20\\,\\text{N}$.',
      },
      {
        id: 'c',
        text: 'Nếu tăng đồng thời $I$ lên gấp đôi và giảm $l$ đi một nửa thì độ lớn lực từ không đổi.',
      },
      {
        id: 'd',
        text: 'Hai dây dẫn thẳng dài song song có dòng điện chạy cùng chiều sẽ đẩy nhau.',
      },
    ],
    answerKey: [true, true, true, false],
    explanation:
      'a) $F_{\\max} = 0,20\\times 5,0\\times 0,40 = 0,40\\,\\text{N}$ (Đúng). b) $0,40\\sin 30^\\circ = 0,20\\,\\text{N}$ (Đúng). c) Đúng. d) Sai — cùng chiều thì HÚT nhau.',
    points: 1,
  },
  {
    id: 'B15-TLN-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    type: 'TLN',
    page: 42,
    topic: '3.1. Tính độ lớn lực từ F = BIl sin α',
    prompt:
      'Một đoạn dây dẫn thẳng dài $l = 0,50\\,\\text{m}$ mang dòng điện $I = 4,0\\,\\text{A}$ được đặt trong từ trường đều có cảm ứng từ $B = 0,08\\,\\text{T}$ và hợp với đường sức từ một góc $\\alpha = 30^\\circ$. Tính độ lớn lực từ tác dụng lên đoạn dây dẫn (đơn vị: $\\text{N}$, làm tròn đến chữ số thập phân thứ hai).',
    answerKey: '0.08',
    tolerance: 0.005,
    unit: 'N',
    explanation:
      'Áp dụng $F = BIl\\sin\\alpha = 0,08 \\times 4,0 \\times 0,50 \\times \\sin 30^\\circ = 0,08\\,\\text{N}$.',
    points: 0.5,
  },
  {
    id: 'B15-TLN-015',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    type: 'TLN',
    page: 48,
    topic: '3.2. Tính cảm ứng từ từ thí nghiệm cân dòng điện',
    prompt:
      'Một đoạn dây dẫn thẳng dài $0,20\\,\\text{m}$ đặt vuông góc với từ trường đều. Khi dòng điện qua dây có cường độ $2,5\\,\\text{A}$ thì lực từ tác dụng lên đoạn dây có độ lớn $0,15\\,\\text{N}$. Độ lớn cảm ứng từ của từ trường đều này bằng bao nhiêu Tesla ($\text{T}$)?',
    answerKey: '0.3',
    tolerance: 0.01,
    unit: 'T',
    explanation: '$B = \\dfrac{F}{Il\\sin 90^\\circ} = \\dfrac{0,15}{2,5 \\times 0,20} = 0,3\\,\\text{T}$.',
    points: 0.5,
  },
  {
    id: 'B15-TLN-034',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
    type: 'TLN',
    page: 58,
    topic: '3.3. Dây dẫn cân bằng treo trên hai dây mảnh',
    prompt:
      'Một thanh đồng thẳng dài $l = 0,50\\,\\text{m}$, khối lượng $m = 40\\,\\text{g}$ được treo nằm ngang bằng hai sợi dây mảnh đặt trong từ trường đều thẳng đứng có $B = 0,20\\,\\text{T}$. Cho dòng điện $I = 2,0\\,\\text{A}$ chạy qua thanh. Lấy $g = 10\\,\\text{m/s}^2$. Lực từ hướng ngang tác dụng lên thanh bằng bao nhiêu Niutơn ($\text{N}$)?',
    answerKey: '0.2',
    tolerance: 0.005,
    unit: 'N',
    explanation:
      'Thanh nằm ngang và $\\vec{B}$ thẳng đứng nên $\\alpha = 90^\\circ \\Rightarrow F = BIl = 0,20 \\times 2,0 \\times 0,50 = 0,20\\,\\text{N}$.',
    points: 0.5,
  },

  // ================= BÀI 16 · TỪ THÔNG & CẢM ỨNG ĐIỆN TỪ (Tr. 73 - 108) =================
  {
    id: 'B16-TN-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ',
    type: 'TN',
    page: 73,
    topic: '1.1. Khái niệm & công thức từ thông Φ',
    prompt:
      'Một khung dây phẳng diện tích $S$ đặt trong từ trường đều có cảm ứng từ $B$, sao cho **mặt phẳng khung dây** hợp với vectơ cảm ứng từ một góc $30^\\circ$. Từ thông qua khung dây có độ lớn bằng:',
    options: [
      'A. $\\Phi = BS\\cos 30^\\circ$',
      'B. $\\Phi = BS\\cos 60^\\circ$',
      'C. $\\Phi = BS$',
      'D. $\\Phi = 0$',
    ],
    answerKey: 'B',
    explanation:
      'Góc $\\alpha$ trong $\\Phi = BS\\cos\\alpha$ là góc giữa pháp tuyến $\\vec{n}$ và $\\vec{B}$: $\\alpha = 90^\\circ - 30^\\circ = 60^\\circ \\Rightarrow \\Phi = BS\\cos 60^\\circ$.',
    points: 0.25,
  },
  {
    id: 'B16-TN-018',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ',
    type: 'TN',
    page: 77,
    topic: '1.2. Hiện tượng cảm ứng điện từ & Định luật Lenz',
    prompt:
      'Dòng điện cảm ứng xuất hiện trong một mạch kín có chiều như thế nào theo định luật Lenz?',
    options: [
      'A. Luôn cùng chiều với chiều từ trường ngoài.',
      'B. Luôn ngược chiều kim đồng hồ khi nhìn vào khung dây.',
      'C. Sao cho từ trường do nó sinh ra có tác dụng chống lại sự biến thiên của từ thông ban đầu qua mạch.',
      'D. Tỉ lệ nghịch với tốc độ biến thiên của từ thông.',
    ],
    answerKey: 'C',
    explanation:
      'Theo định luật Lenz, dòng điện cảm ứng có chiều sao cho từ trường cảm ứng sinh ra luôn chống lại nguyên nhân gây ra sự biến thiên từ thông ban đầu.',
    points: 0.25,
  },
  {
    id: 'B16-TN-042',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ',
    type: 'TN',
    page: 82,
    topic: '1.3. Định luật Faraday về suất điện động cảm ứng',
    prompt:
      'Độ lớn suất điện động cảm ứng $|e_c|$ trong một khung dây dẫn kín $N$ vòng tỉ lệ thuận với đại lượng nào sau đây?',
    options: [
      'A. Độ lớn của từ thông cực đại qua khung dây.',
      'B. Tốc độ biến thiên từ thông $\\left|\\dfrac{\\Delta \\Phi}{\\Delta t}\\right|$ qua một vòng dây.',
      'C. Điện trở toàn phần của khung dây.',
      'D. Chu vi của khung dây.',
    ],
    answerKey: 'B',
    explanation: 'Định luật Faraday: $|e_c| = \\left|\\dfrac{\\Delta\\Phi_{\\text{toàn mạch}}}{\\Delta t}\\right| = N\\left|\\dfrac{\\Delta\\Phi}{\\Delta t}\\right|$.',
    points: 0.25,
  },
  {
    id: 'B16-DS-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ',
    type: 'DS',
    page: 87,
    topic: '2.1. Đưa nam châm lại gần hoặc ra xa ống dây',
    prompt:
      'Cho một thanh nam châm thẳng đặt dọc trục một cuộn dây kín nối với điện kế nhạy $\\text{G}$. Khi đưa cực Bắc (N) của nam châm **lại gần** cuộn dây, xét các nhận định sau:',
    subQuestions: [
      {
        id: 'a',
        text: 'Từ thông qua mỗi vòng dây của cuộn dây đang tăng lên.',
      },
      {
        id: 'b',
        text: 'Kim điện kế bị lệch khỏi vạch $0$ chỉ khi nam châm đang chuyển động tương đối so với cuộn dây.',
      },
      {
        id: 'c',
        text: 'Từ trường do dòng điện cảm ứng sinh ra sẽ hướng cùng chiều với từ trường của nam châm để kéo nam châm vào nhanh hơn.',
      },
      {
        id: 'd',
        text: 'Nếu dừng nam châm đứng yên hoàn toàn bên trong lòng cuộn dây thì dòng điện cảm ứng triệt tiêu.',
      },
    ],
    answerKey: [true, true, false, true],
    explanation:
      'a) Đúng. b) Đúng. c) Sai — theo định luật Lenz, cuộn dây sinh ra cực Bắc ở đầu đối diện để ĐẨY (chống lại) việc đưa cực Bắc nam châm lại gần. d) Đúng.',
    points: 1,
  },
  {
    id: 'B16-DS-008',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ',
    type: 'DS',
    page: 91,
    topic: '2.2. Đồ thị B(t) & Từ thông biến thiên',
    prompt:
      'Một khung dây phẳng diện tích $S = 200\\,\\text{cm}^2$ gồm $N = 50$ vòng dây đặt vuông góc với cảm ứng từ đều $B$ thay đổi theo thời gian: trong $0,1\\,\\text{s}$ đầu tiên $B$ tăng đều từ $0$ lên $0,4\\,\\text{T}$, sau đó giữ nguyên $B = 0,4\\,\\text{T}$. Xét tính đúng/sai:',
    subQuestions: [
      {
        id: 'a',
        text: 'Tại thời điểm $t = 0,1\\,\\text{s}$, từ thông qua toàn bộ $50$ vòng dây là $0,4\\,\\text{Wb}$.',
      },
      {
        id: 'b',
        text: 'Trong khoảng thời gian $0 \\to 0,1\\,\\text{s}$, suất điện động cảm ứng xuất hiện trong khung có độ lớn bằng $4\\,\\text{V}$.',
      },
      {
        id: 'c',
        text: 'Sau thời điểm $t = 0,1\\,\\text{s}$ khi $B$ không đổi, trong khung dây vẫn có dòng điện cảm ứng không đổi.',
      },
      {
        id: 'd',
        text: 'Đơn vị đo từ thông trong hệ SI là Weber ($\text{Wb}$).',
      },
    ],
    answerKey: [true, true, false, true],
    explanation:
      'a) $\\Phi = NBS = 50 \\times 0,4 \\times 0,02 = 0,4\\,\\text{Wb}$ (Đúng). b) $|e_c| = 0,4 / 0,1 = 4\\,\\text{V}$ (Đúng). c) Sai ($\\Delta\\Phi = 0 \\Rightarrow e_c = 0$). d) Đúng.',
    points: 1,
  },
  {
    id: 'B16-TLN-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ',
    type: 'TLN',
    page: 95,
    topic: '3.1. Tính suất điện động cảm ứng theo định luật Faraday',
    prompt:
      'Một cuộn dây gồm $N = 200$ vòng, diện tích mỗi vòng $S = 40\\,\\text{cm}^2$ đặt vuông góc với cảm ứng từ của một từ trường đều. Trong thời gian $\\Delta t = 0,05\\,\\text{s}$, cảm ứng từ tăng đều từ $0,1\\,\\text{T}$ lên $0,6\\,\\text{T}$. Độ lớn suất điện động cảm ứng xuất hiện trong cuộn dây bằng bao nhiêu Vôn ($\text{V}$)?',
    answerKey: '8',
    tolerance: 0.05,
    unit: 'V',
    explanation:
      '$|e_c| = N\\dfrac{|\\Delta\\Phi|}{\\Delta t} = 200 \\times \\dfrac{(0,6 - 0,1) \\times 40\\times 10^{-4}}{0,05} = 8\\,\\text{V}$.',
    points: 0.5,
  },
  {
    id: 'B16-TLN-014',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ',
    type: 'TLN',
    page: 101,
    topic: '3.2. Đoạn dây chuyển động cắt đường sức từ',
    prompt:
      'Một thanh kim loại dài $l = 0,40\\,\\text{m}$ chuyển động tịnh tiến với tốc độ $v = 5,0\\,\\text{m/s}$ theo phương vuông góc với chính nó và vuông góc với các đường sức từ của một từ trường đều có $B = 0,25\\,\\text{T}$. Độ lớn suất điện động cảm ứng giữa hai đầu thanh bằng bao nhiêu Vôn ($\text{V}$)?',
    answerKey: '0.5',
    tolerance: 0.01,
    unit: 'V',
    explanation: '$|e_c| = B l v\\sin 90^\\circ = 0,25 \\times 0,40 \\times 5,0 = 0,5\\,\\text{V}$.',
    points: 0.5,
  },

  // ================= BÀI 17 · MÁY PHÁT ĐIỆN XOAY CHIỀU (Tr. 109 - 138) =================
  {
    id: 'B17-TN-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 17 · Máy phát điện xoay chiều',
    type: 'TN',
    page: 109,
    topic: '1.1. Tần số và số lần đổi chiều dòng điện xoay chiều',
    prompt:
      'Mạng điện dân dụng ở Việt Nam có tần số $f = 50\\,\\text{Hz}$. Trong mỗi giây, dòng điện xoay chiều này đổi chiều bao nhiêu lần?',
    options: [
      'A. $50$ lần.',
      'B. $100$ lần.',
      'C. $25$ lần.',
      'D. $200$ lần.',
    ],
    answerKey: 'B',
    explanation: 'Trong mỗi chu kì dòng điện đổi chiều 2 lần, nên mỗi giây đổi chiều $2f = 100$ lần.',
    points: 0.25,
  },
  {
    id: 'B17-TN-024',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 17 · Máy phát điện xoay chiều',
    type: 'TN',
    page: 113,
    topic: '1.2. Giá trị hiệu dụng & giá trị cực đại',
    prompt:
      'Một ampe kế nhiệt dùng để đo dòng điện xoay chiều $i = 4\\sqrt{2}\\cos(100\\pi t)\\,\\text{(A)}$ sẽ chỉ giá trị bao nhiêu?',
    options: [
      'A. $4\\sqrt{2}\\,\\text{A}$',
      'B. $4\\,\\text{A}$',
      'C. $2\\sqrt{2}\\,\\text{A}$',
      'D. $8\\,\\text{A}$',
    ],
    answerKey: 'B',
    explanation: 'Ampe kế xoay chiều đo giá trị hiệu dụng: $I = \\dfrac{I_0}{\\sqrt{2}} = \\dfrac{4\\sqrt{2}}{\\sqrt{2}} = 4\\,\\text{A}$.',
    points: 0.25,
  },
  {
    id: 'B17-TN-055',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 17 · Máy phát điện xoay chiều',
    type: 'TN',
    page: 119,
    topic: '1.3. Nguyên tắc hoạt động máy phát điện xoay chiều',
    prompt:
      'Nguyên tắc tạo ra suất điện động xoay chiều trong máy phát điện xoay chiều dựa trên hiện tượng vật lí nào?',
    options: [
      'A. Hiện tượng nhiệt điện.',
      'B. Hiện tượng cảm ứng điện từ.',
      'C. Hiện tượng quang điện.',
      'D. Hiện tượng tự cảm tĩnh điện.',
    ],
    answerKey: 'B',
    explanation:
      'Máy phát điện xoay chiều hoạt động dựa trên hiện tượng cảm ứng điện từ khi từ thông qua các cuộn dây phần ứng biến thiên điều hòa theo thời gian.',
    points: 0.25,
  },
  {
    id: 'B17-DS-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 17 · Máy phát điện xoay chiều',
    type: 'DS',
    page: 127,
    topic: '2.1. Biểu thức điện áp xoay chiều',
    prompt:
      'Đặt điện áp xoay chiều $u = 220\\sqrt{2}\\cos(100\\pi t)\\,\\text{(V)}$ vào hai đầu một đoạn mạch tiêu thụ điện. Xét tính đúng/sai của các phát biểu sau:',
    subQuestions: [
      { id: 'a', text: 'Giá trị cực đại của điện áp là $220\\sqrt{2}\\,\\text{V}$.' },
      { id: 'b', text: 'Giá trị hiệu dụng đo được bằng vôn kế xoay chiều là $220\\,\\text{V}$.' },
      { id: 'c', text: 'Chu kì của dòng điện xoay chiều này là $T = 0,04\\,\\text{s}$.' },
      { id: 'd', text: 'Tần số góc $\\omega = 100\\pi\\,\\text{rad/s}$ tương ứng tần số $f = 50\\,\\text{Hz}$.' },
    ],
    answerKey: [true, true, false, true],
    explanation:
      'a) Đúng. b) Đúng. c) Sai ($T = \\dfrac{2\\pi}{100\\pi} = 0,02\\,\\text{s}$). d) Đúng.',
    points: 1,
  },
  {
    id: 'B17-TLN-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 17 · Máy phát điện xoay chiều',
    type: 'TLN',
    page: 131,
    topic: '3.1. Suất điện động cực đại của khung dây quay đều',
    prompt:
      'Một khung dây dẫn phẳng gồm $N = 100$ vòng, diện tích mỗi vòng $S = 200\\,\\text{cm}^2$ quay đều với tần số góc $\\omega = 50\\,\\text{rad/s}$ quanh một trục vuông góc với đường sức của một từ trường đều có $B = 0,10\\,\\text{T}$. Suất điện động cực đại $E_0$ xuất hiện trong khung dây bằng bao nhiêu Vôn ($\text{V}$)?',
    answerKey: '10',
    tolerance: 0.05,
    unit: 'V',
    explanation:
      '$E_0 = N B S \\omega = 100 \\times 0,10 \\times (200 \\times 10^{-4}) \\times 50 = 10\\,\\text{V}$.',
    points: 0.5,
  },
  {
    id: 'B17-TLN-012',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 17 · Máy phát điện xoay chiều',
    type: 'TLN',
    page: 135,
    topic: '3.2. Tần số máy phát điện xoay chiều p cặp cực',
    prompt:
      'Một máy phát điện xoay chiều một pha có phần cảm gồm $p = 4$ cặp cực từ, quay với tốc độ $n = 750\\,\\text{vòng/phút}$. Tần số của dòng điện xoay chiều do máy phát ra bằng bao nhiêu Hertz ($\text{Hz}$)?',
    answerKey: '50',
    tolerance: 0.1,
    unit: 'Hz',
    explanation:
      '$f = \\dfrac{n\\,p}{60} = \\dfrac{750 \\times 4}{60} = 50\\,\\text{Hz}$.',
    points: 0.5,
  },

  // ================= BÀI 18 · ỨNG DỤNG CẢM ỨNG ĐIỆN TỪ (Tr. 139 - 141) =================
  {
    id: 'B18-TN-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 18 · Ứng dụng hiện tượng cảm ứng điện từ',
    type: 'TN',
    page: 139,
    topic: '1.1. Máy biến áp lí tưởng',
    prompt:
      'Một máy biến áp lí tưởng có số vòng dây cuộn sơ cấp $N_1 = 1000$ vòng, cuộn thứ cấp $N_2 = 250$ vòng. Đặt vào cuộn sơ cấp điện áp hiệu dụng $U_1 = 220\\,\\text{V}$ thì điện áp hiệu dụng ở hai đầu cuộn thứ cấp để hở bằng:',
    options: [
      'A. $880\\,\\text{V}$.',
      'B. $110\\,\\text{V}$.',
      'C. $55\\,\\text{V}$.',
      'D. $440\\,\\text{V}$.',
    ],
    answerKey: 'C',
    explanation: '$\\dfrac{U_2}{U_1} = \\dfrac{N_2}{N_1} \\Rightarrow U_2 = 220 \\times \\dfrac{250}{1000} = 55\\,\\text{V}$.',
    points: 0.25,
  },
  {
    id: 'B18-TN-006',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 18 · Ứng dụng hiện tượng cảm ứng điện từ',
    type: 'TN',
    page: 140,
    topic: '1.2. Dòng điện Foucault (xoáy) & Bếp từ',
    prompt: 'Bếp từ đun nấu trực tiếp làm nóng đáy nồi dựa trên nguyên lí chủ yếu nào?',
    options: [
      'A. Tác dụng nhiệt của dòng điện Foucault (dòng điện xoáy) sinh ra trong đáy nồi kim loại nhiễm từ.',
      'B. Sóng siêu âm làm dao động phân tử thức ăn.',
      'C. Dòng điện một chiều chạy trực tiếp từ mặt bếp sang thân nồi.',
      'D. Phản ứng hóa học giữa từ trường và nước.',
    ],
    answerKey: 'A',
    explanation:
      'Cuộn dây dưới mặt bếp sinh ra từ trường biến thiên tần số cao xuyên qua đáy nồi, tạo ra dòng điện xoáy (Foucault) làm nóng trực tiếp đáy nồi.',
    points: 0.25,
  },
  {
    id: 'B18-DS-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 18 · Ứng dụng hiện tượng cảm ứng điện từ',
    type: 'DS',
    page: 141,
    topic: '2.1. Truyền tải điện năng đi xa & Máy biến áp',
    prompt:
      'Trong hệ thống truyền tải điện năng đi xa bằng dòng điện xoay chiều, người ta dùng máy biến áp để thay đổi điện áp trước khi truyền tải. Xét các nhận định sau:',
    subQuestions: [
      {
        id: 'a',
        text: 'Ở đầu đường dây tải điện tại nhà máy, người ta lắp đặt máy tăng áp để giảm công suất hao phí trên đường dây.',
      },
      {
        id: 'b',
        text: 'Nếu tăng điện áp truyền tải lên $10$ lần (giữ nguyên công suất truyền đi) thì công suất hao phí tỏa nhiệt giảm đi $100$ lần.',
      },
      {
        id: 'c',
        text: 'Máy biến áp có thể biến đổi điện áp của cả nguồn điện một chiều không đổi ($\\text{DC}$) và xoay chiều ($\\text{AC}$).',
      },
      {
        id: 'd',
        text: 'Máy biến áp lí tưởng thay đổi điện áp và cường độ dòng điện hiệu dụng nhưng không làm thay đổi tần số của dòng điện.',
      },
    ],
    answerKey: [true, true, false, true],
    explanation:
      'a) Đúng ($\\Delta P = \\dfrac{P^2 R}{U^2\\cos^2\\varphi}$). b) Đúng ($10^2 = 100$). c) Sai — máy biến áp chỉ hoạt động với dòng xoay chiều/biến thiên. d) Đúng.',
    points: 1,
  },

  // ================= BÀI 19 · ĐIỆN TỪ TRƯỜNG & SÓNG ĐIỆN TỪ (Tr. 142 - 145) =================
  {
    id: 'B19-TN-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 19 · Điện từ trường. Mô hình sóng điện từ',
    type: 'TN',
    page: 142,
    topic: '1.1. Tính chất điện từ trường & Sóng điện từ',
    prompt: 'Phát biểu nào sau đây **không đúng** về sóng điện từ?',
    options: [
      'A. Sóng điện từ là sóng ngang.',
      'B. Tại một điểm trên phương truyền sóng, vectơ $\\vec{E}$ và vectơ $\\vec{B}$ luôn vuông góc với nhau và vuông góc với phương truyền sóng.',
      'C. Sóng điện từ chỉ truyền được trong môi trường vật chất đàn hồi, không truyền được trong chân không.',
      'D. Trong chân không, sóng điện từ truyền với tốc độ $c \\approx 3\\times 10^8\\,\\text{m/s}$.',
    ],
    answerKey: 'C',
    explanation:
      'Sóng điện từ lan truyền được trong cả chân không (khác với sóng cơ) với tốc độ $c \\approx 3\\times 10^8\\,\\text{m/s}$.',
    points: 0.25,
  },
  {
    id: 'B19-TN-007',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 19 · Điện từ trường. Mô hình sóng điện từ',
    type: 'TN',
    page: 143,
    topic: '1.2. Pha dao động của vectơ E và B',
    prompt:
      'Trong quá trình lan truyền sóng điện từ tại một điểm cố định, dao động của cường độ điện trường $\\vec{E}$ và cảm ứng từ $\\vec{B}$ luôn:',
    options: [
      'A. Cùng pha với nhau.',
      'B. Ngược pha với nhau.',
      'C. Vuông pha với nhau ($\\Delta\\varphi = \\pi/2$).',
      'D. Lệch pha góc bất kì phụ thuộc biên độ.',
    ],
    answerKey: 'A',
    explanation:
      'Tại mọi điểm trong không gian có sóng điện từ truyền qua, vectơ $\\vec{E}$ và $\\vec{B}$ luôn dao động CÙNG PHA và có phương vuông góc nhau.',
    points: 0.25,
  },
  {
    id: 'B19-DS-001',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    lesson: 'Bài 19 · Điện từ trường. Mô hình sóng điện từ',
    type: 'DS',
    page: 145,
    topic: '2.1. Tổng hợp Điện từ trường & Sóng điện từ',
    prompt:
      'Xét mô hình lan truyền sóng điện từ trong chân không của một đài phát thanh phát sóng tần số $f = 100\\,\\text{MHz}$. Lấy $c = 3\\times 10^8\\,\\text{m/s}$. Xét tính đúng/sai của các phát biểu:',
    subQuestions: [
      {
        id: 'a',
        text: 'Nơi nào có từ trường biến thiên theo thời gian thì nơi đó xuất hiện điện trường xoáy có các đường sức khép kín.',
      },
      {
        id: 'b',
        text: 'Sóng điện từ có thể phản xạ, khúc xạ, giao thoa và nhiễu xạ giống sóng cơ và ánh sáng.',
      },
      {
        id: 'c',
        text: 'Bước sóng của sóng điện từ do đài phát ra trong chân không bằng $30\\,\\text{m}$.',
      },
      {
        id: 'd',
        text: 'Ba vectơ $(\\vec{E}, \\vec{B}, \\vec{v})$ tại một điểm luôn đôi một vuông góc tạo thành tam diện thuận.',
      },
    ],
    answerKey: [true, true, false, true],
    explanation:
      'a) Đúng (thuyết điện từ Maxwell). b) Đúng. c) Sai — $\\lambda = \\dfrac{c}{f} = \\dfrac{3\\times 10^8}{100\\times 10^6} = 3\\,\\text{m}$. d) Đúng.',
    points: 1,
  },
];

export function buildDefaultVatLi12Chuong3WorkbookBook(
  teacherId: string = 'system_sample'
): WorkbookBook {
  return {
    id: DEFAULT_WORKBOOK_BOOK_ID,
    teacherId,
    title: 'Vở bài tập Vật lí 12 HK2 · Chương 3: Từ trường (Bài 14 – Bài 19)',
    grade: '12',
    semester: 'HK2',
    chapter: 'Chương 3 · Từ trường',
    sourceFileName: 'VatLi12_HK2_Chuong3_BaiTap_HS_db24b522.pdf',
    pdfUrl: CHAPTER3_PDF_URL,
    totalPages: CHAPTER3_TOTAL_PAGES,
    questions: VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS,
    questionCount: VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.length,
    isPublished: true,
  };
}
