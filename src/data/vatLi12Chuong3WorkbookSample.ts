import type { WorkbookBook, WorkbookQuestion } from '../types';
import { BAI14_QUESTIONS } from './chapter3/bai14';
import { BAI15_QUESTIONS } from './chapter3/bai15';
import { BAI16_QUESTIONS } from './chapter3/bai16';
import { BAI17_QUESTIONS } from './chapter3/bai17';
import { BAI18_19_QUESTIONS } from './chapter3/bai18_19';
import {
  applyOfficialAnswerKeysToQuestions,
  countAnsweredWorkbookQuestions,
  TEACHER_ANSWER_KEY_PDF_URL,
} from './vatLi12Chuong3AnswerKey';

export const DEFAULT_WORKBOOK_BOOK_ID = 'VL12_C3';

export const CHAPTER3_PDF_URL = '/assets/aistudio/VatLi12_HK2_Chuong3_BaiTap_HS_db24b522.pdf';
export const CHAPTER3_TOTAL_PAGES = 145;
export { TEACHER_ANSWER_KEY_PDF_URL, countAnsweredWorkbookQuestions };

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

export const VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS: WorkbookQuestion[] =
  applyOfficialAnswerKeysToQuestions([
    ...BAI14_QUESTIONS,
    ...BAI15_QUESTIONS,
    ...BAI16_QUESTIONS,
    ...BAI17_QUESTIONS,
    ...BAI18_19_QUESTIONS,
  ]);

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
