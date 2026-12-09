import { VAT_LI_10_THEORY_CHAPTERS } from './vatLi10TheoryData';
import { VAT_LI_11_THEORY_CHAPTERS } from './vatLi11TheoryData';
import {
  VAT_LI_12_THEORY_CHAPTERS,
  type TheoryChapter,
} from './vatLi12TheoryData';

export type PhysicsGradeId = '10' | '11' | '12';

export interface GradeSourcePdfRef {
  id: string;
  title: string;
  subtitle: string;
  url: string;
}

export interface GradeCurriculumMeta {
  grade: PhysicsGradeId;
  label: string;
  shortLabel: string;
  programSubtitle: string;
  description: string;
  chapters: TheoryChapter[];
  sourcePdfs: GradeSourcePdfRef[];
}

export const VAT_LI_12_EXTENDED_CHAPTER: TheoryChapter = {
  id: 'ch5_chuyende',
  code: 'Chuyên đề 12',
  title: 'Lượng tử ánh sáng & Vật lí y học',
  subtitle: 'Lượng tử năng lượng, hiện tượng quang điện, mẫu nguyên tử Bohr, de Broglie và ứng dụng chẩn đoán y học',
  sourceNote: 'Tổng hợp từ Tóm tắt công thức Vật lí THPT (LTU) & Tóm tắt lý thuyết 3 khối',
  topics: [
    {
      id: 'ch5_t1_luongtu',
      order: 'Chuyên đề 1',
      title: 'Lượng tử ánh sáng, Quang điện & Mẫu nguyên tử Bohr',
      summary: 'Giả thuyết Planck, công thoát – giới hạn quang điện, phương trình Einstein, bước sóng de Broglie và tiên đề Bohr.',
      forms: [
        {
          id: 'ch5_t1_f1',
          code: 'Dạng 1',
          title: 'Lượng tử năng lượng, Hiện tượng quang điện & Mẫu Bohr',
          recognition: 'Tính năng lượng photon $\\varepsilon$, kiểm tra điều kiện xảy ra quang điện ($\\lambda \\le \\lambda_0$), tính vận tốc ban đầu cực đại của quang electron hoặc bán kính/năng lượng quỹ đạo dừng.',
          corePoints: [
            'Mỗi chùm sáng đơn sắc gồm các hạt photon mang năng lượng $\\varepsilon = hf = \\frac{hc}{\\lambda}$ như nhau; mọi photon truyền trong chân không với tốc độ $c \\approx 3\\cdot 10^8\\text{ m/s}$ và không tồn tại photon đứng yên.',
            'Hiện tượng quang điện ngoài chỉ xảy ra khi bước sóng ánh sáng kích thích $\\lambda \\le \\lambda_0$ (giới hạn quang điện của kim loại $\\lambda_0 = \\frac{hc}{A}$), KHÔNG phụ thuộc cường độ chùm sáng kích thích.',
            'Lưỡng tính sóng – hạt (de Broglie): mọi hạt vi mô chuyển động với động lượng $p = mv$ đều liên kết với một sóng có bước sóng $\\lambda = \\frac{h}{p}$.',
            'Tiên đề Bohr: Nguyên tử chỉ tồn tại ở các trạng thái dừng có năng lượng xác định $E_n$ (không bức xạ) và bán kính quỹ đạo dừng $r_n = n^2 r_0$. Khi chuyển từ mức cao $E_m$ về mức thấp $E_n$, nguyên tử phát ra photon đúng bằng hiệu $hf = E_m - E_n$.',
          ],
          formulas: [
            {
              label: 'Năng lượng photon & Phương trình Einstein quang điện',
              latex: '\\varepsilon = h f = \\frac{h c}{\\lambda} \\quad ; \\quad \\lambda_0 = \\frac{h c}{A} \\quad ; \\quad \\frac{h c}{\\lambda} = A + \\frac{1}{2}m_e v_{0\\max}^2',
              variables: 'h = 6,625·10⁻³⁴ J·s; c = 3·10⁸ m/s; A: công thoát (J hoặc eV); 1 eV = 1,6·10⁻¹⁹ J',
            },
            {
              label: 'Bước sóng de Broglie & Mẫu nguyên tử Hydro Bohr',
              latex: '\\lambda_{\\text{dB}} = \\frac{h}{m v} \\quad ; \\quad r_n = n^2 r_0\\ (r_0 = 5,3\\cdot 10^{-11}\\text{ m}) \\quad ; \\quad E_n = -\\frac{13,6}{n^2}\\text{ eV}',
              variables: 'n = 1 (K), 2 (L), 3 (M), 4 (N), 5 (O), 6 (P)...; chuyển mức E_cao − E_thấp = hc/λ',
            },
          ],
          pitfalls: [
            'Thay công thoát $A$ theo đơn vị $\\text{eV}$ trực tiếp vào công thức có $h, c$ theo đơn vị SI mà quên nhân với $1,6\\cdot 10^{-19}$ để đổi sang $\\text{J}$.',
            'Nhầm công thức hiệu điện thế hãm $|U_h|$: $e|U_h| = \\frac{1}{2}m_e v_{0\\max}^2 = \\frac{hc}{\\lambda} - A$.',
          ],
          sourceLabel: 'Tóm tắt công thức THPT · Trang 22–23',
        },
      ],
    },
    {
      id: 'ch5_t2_yhoc',
      order: 'Chuyên đề 2',
      title: 'Ứng dụng Vật lí trong Chẩn đoán Y học (X-quang, Siêu âm, MRI)',
      summary: 'Nguyên lí tạo tia X – chụp cắt lớp CT, siêu âm chẩn đoán và cộng hưởng từ hạt nhân MRI.',
      forms: [
        {
          id: 'ch5_t2_f1',
          code: 'Dạng 1',
          title: 'Tia X (Rơnghen), Chụp cắt lớp CT, Siêu âm & MRI',
          recognition: 'Phân biệt cơ chế vật lí của tia X/CT (bức xạ ion hóa), siêu âm (sóng cơ tần số cao) và MRI (cộng hưởng từ hạt nhân proton H⁺).',
          corePoints: [
            'Tia X phát ra từ ống Coolidge khi chùm electron được tăng tốc bởi hiệu điện thế cao $U_{\\text{AK}}$ đập vào đối catot kim loại nặng: động năng cực đại chuyển hóa cho bước sóng ngắn nhất $\\lambda_{\\min} = \\frac{hc}{eU_{\\text{AK}}}$.',
            'Chụp X-quang & CT dựa trên độ suy giảm tia X qua các mô có mật độ khác nhau (xương cản tia X mạnh nhất nên hiện màu trắng).',
            'Siêu âm chẩn đoán dùng sóng âm tần số cao ($> 20\\text{ kHz}$, y học thường $1\\text{–}15\\text{ MHz}$) KHÔNG gây ion hóa, đo khoảng cách vật cản theo thời gian phản xạ $d = \\frac{v\\cdot\\Delta t}{2}$ và hiệu ứng Doppler đo dòng máu.',
            'Cộng hưởng từ (MRI) dùng từ trường mạnh $B_0$ kết hợp sóng vô tuyến (RF) kích thích spin hạt nhân Hydro ($^1\\text{H}$) trong nước/mô mềm, hoàn toàn KHÔNG dùng tia bức xạ ion hóa.',
          ],
          formulas: [
            {
              label: 'Bước sóng ngắn nhất tia X & Đo sâu siêu âm',
              latex: '\\lambda_{\\min} = \\frac{h c}{e U_{\\text{AK}}} \\quad ; \\quad d = \\frac{v\\,\\Delta t}{2}',
              variables: 'U_AK: hiệu điện thế ống tia X (V); Δt: thời gian từ lúc phát đến khi thu xung phản xạ (s)',
            },
          ],
          pitfalls: [
            'Quên chia đôi ($/2$) trong công thức siêu âm $d = \\frac{v\\Delta t}{2}$ vì sóng siêu âm phải đi từ đầu dò đến cơ quan rồi phản xạ quay ngược lại.',
          ],
          sourceLabel: 'Tóm tắt công thức THPT · Trang 24–25',
        },
      ],
    },
  ],
};

export const VAT_LI_12_FULL_CHAPTERS: TheoryChapter[] = [
  ...VAT_LI_12_THEORY_CHAPTERS,
  VAT_LI_12_EXTENDED_CHAPTER,
];

export const PDF_REFS = {
  mapstudy10: {
    id: 'pdf_mapstudy_10',
    title: 'Sổ tay kiến thức Vật lí 10 — Thầy VNA (Mapstudy)',
    subtitle: '33 trang · Trọn bộ Đo lường, Động học, Newton, Năng lượng, Động lượng, Tròn đều & Chất rắn',
    url: '/assets/aistudio/S__tay_ki_n_th_c_V_t_L__10_-_Th_y_VNA_Mapstudy_56e4be4c.pdf',
  },
  mapstudy11: {
    id: 'pdf_mapstudy_11',
    title: 'Sổ tay kiến thức Vật lí 11 — Thầy VNA (Mapstudy)',
    subtitle: '25 trang · Trọn bộ Dao động, Sóng cơ/điện từ, Giao thoa, Sóng dừng, Điện trường & Dòng điện',
    url: '/assets/aistudio/S__tay_ki_n_th_c_V_t_L__11_-_Th_y_VNA_Mapstudy_48e18fef.pdf',
  },
  ltuThpt: {
    id: 'pdf_ltu_thpt',
    title: 'Tóm tắt công thức Vật lí THPT (Lớp 10 · 11 · 12 KNTT)',
    subtitle: '28 trang · Hệ thống công thức giải nhanh, điều kiện áp dụng, chuyên đề mở rộng & bảng tra cứu',
    url: '/assets/aistudio/T_M_T_T_C_NG_TH_C_V_T_L__THPT_8e2cf824.pdf',
  },
  turing3Khoi: {
    id: 'pdf_turing_3khoi',
    title: 'Tóm tắt lý thuyết Vật lí THPT 3 Khối (10 · 11 · 12)',
    subtitle: '50 trang · Hệ thống lý thuyết trọng tâm ôn thi THPT môn Vật lí xuyên suốt 3 khối lớp',
    url: '/assets/aistudio/-VL24-_T_M_T_T_LT_3_KH_I_0ab9c492.pdf',
  },
} as const;

export const GRADE_CURRICULUM_PACKS: Record<PhysicsGradeId, GradeCurriculumMeta> = {
  '10': {
    grade: '10',
    label: 'Vật lí 10',
    shortLabel: 'Lớp 10',
    programSubtitle: 'Mở đầu · Động học · Động lực học · Năng lượng · Động lượng · Tròn đều & Chất lưu',
    description:
      'Hệ thống trọn vẹn 6 chương Vật lí 10 (chương trình GDPT 2018) được biên soạn từ Sổ tay Mapstudy 10, Tóm tắt công thức THPT và Lý thuyết 3 khối.',
    chapters: VAT_LI_10_THEORY_CHAPTERS,
    sourcePdfs: [PDF_REFS.mapstudy10, PDF_REFS.ltuThpt, PDF_REFS.turing3Khoi],
  },
  '11': {
    grade: '11',
    label: 'Vật lí 11',
    shortLabel: 'Lớp 11',
    programSubtitle: 'Dao động điều hòa · Sóng cơ & Sóng điện từ · Điện trường & Tụ điện · Dòng điện',
    description:
      'Hệ thống trọn vẹn 4 chương trọng tâm Vật lí 11 (Dao động, Sóng & Giao thoa, Tĩnh điện & Mạch điện) kèm đường tròn lượng giác và lỗi hay sai.',
    chapters: VAT_LI_11_THEORY_CHAPTERS,
    sourcePdfs: [PDF_REFS.mapstudy11, PDF_REFS.ltuThpt, PDF_REFS.turing3Khoi],
  },
  '12': {
    grade: '12',
    label: 'Vật lí 12',
    shortLabel: 'Lớp 12',
    programSubtitle: 'Vật lí nhiệt · Khí lí tưởng · Từ trường & AC · Vật lí hạt nhân · Chuyên đề mở rộng',
    description:
      'Hệ thống 4 chương trọng tâm thi tốt nghiệp THPT cùng Chuyên đề Lượng tử & Y học, tích hợp sơ đồ tương tác và bảng so sánh công thức chuẩn SI.',
    chapters: VAT_LI_12_FULL_CHAPTERS,
    sourcePdfs: [PDF_REFS.ltuThpt, PDF_REFS.turing3Khoi],
  },
};

export const ALL_THEORY_CHAPTERS: TheoryChapter[] = [
  ...VAT_LI_10_THEORY_CHAPTERS,
  ...VAT_LI_11_THEORY_CHAPTERS,
  ...VAT_LI_12_FULL_CHAPTERS,
];

export function findGradeForChapterId(chapterId: string): PhysicsGradeId {
  if (chapterId.startsWith('vl10_')) return '10';
  if (chapterId.startsWith('vl11_')) return '11';
  return '12';
}
