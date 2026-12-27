import type { WorkbookQuestion } from '../../types';

const LESSON = 'Bài 17 · Máy phát điện xoay chiều';
const BASE = {
  grade: '12',
  semester: 'HK2',
  chapter: 'Chương 3 · Từ trường',
  lesson: LESSON,
} as const;

type TnDef = [number, number, string, string, [string, string, string, string]];
type DsDef = [number, number, string, string, [string, string, string, string]];
type TlnDef = [number, number, string, string];

function makeTn([num, page, topic, prompt, options]: TnDef): WorkbookQuestion {
  return {
    ...BASE,
    id: `B17-TN-${String(num).padStart(3, '0')}`,
    type: 'TN',
    page,
    topic,
    prompt,
    options: [...options],
    answerKey: 'PENDING',
    points: 0.25,
  };
}

function makeDs([num, page, topic, prompt, subs]: DsDef): WorkbookQuestion {
  return {
    ...BASE,
    id: `B17-DS-${String(num).padStart(3, '0')}`,
    type: 'DS',
    page,
    topic,
    prompt,
    subQuestions: [
      { id: 'a', text: subs[0] },
      { id: 'b', text: subs[1] },
      { id: 'c', text: subs[2] },
      { id: 'd', text: subs[3] },
    ],
    answerKey: [true, true, true, true],
    points: 1,
  };
}

function makeTln([num, page, topic, prompt]: TlnDef): WorkbookQuestion {
  return {
    ...BASE,
    id: `B17-TLN-${String(num).padStart(3, '0')}`,
    type: 'TLN',
    page,
    topic,
    prompt,
    answerKey: 'PENDING',
    points: 0.5,
  };
}

const T1 = '2.1. Điện áp và cường độ dòng điện xoay chiều';
const T2 = '2.2. Bài toán thời gian';
const T3 = '2.3. Công suất tỏa nhiệt';
const T4 = '2.4. Đồ thị điện áp và cường độ dòng điện xoay chiều';
const T5 = '2.5. Máy phát điện xoay chiều';
const T6 = '2.6. Trắc nghiệm Đúng – Sai Dòng điện xoay chiều & Máy phát điện';
const T7 = '2.7. Tự luận trả lời ngắn Máy phát điện xoay chiều';

const TN_DEFS: TnDef[] = [
  [1, 109, T1, 'Ở Việt Nam, mạng điện dân dụng một pha có điện áp hiệu dụng là', [
    'A. 220√2 V.',
    'B. 100 V.',
    'C. 220 V.',
    'D. 100√2 V.',
  ]],
  [2, 109, T1, 'Dòng điện xoay chiều là dòng điện', [
    'A. có cường độ biến thiên tuần hoàn theo thời gian.',
    'B. có cường độ biến thiên điều hòa theo thời gian.',
    'C. có chiều biến đổi theo thời gian.',
    'D. có chu kỳ thay đổi theo thời gian.',
  ]],
  [3, 109, T1, 'Điện áp hiệu dụng U và điện áp cực đại U₀ ở hai đầu một đoạn mạch xoay chiều liên hệ với nhau theo công thức', [
    'A. U = 2U₀.',
    'B. U = U₀/√2.',
    'C. U = U₀/2.',
    'D. U = U₀√2.',
  ]],
  [4, 109, T1, 'Mối liên hệ giữa cường độ hiệu dụng I và cường độ cực đại I₀ của dòng điện xoay chiều hình sin là', [
    'A. I = I₀/√2',
    'B. I = I₀√2',
    'C. I = 2I₀',
    'D. I = I₀/2',
  ]],
  [5, 109, T1, 'Chọn câu sai trong các phát biểu sau?', [
    'A. Nguyên tắc tạo ra dòng điện xoay chiều dựa trên hiện tượng cảm ứng điện từ.',
    'B. Khi đo cường độ dòng điện xoay chiều, người ta có thể dùng ampe kế nhiệt.',
    'C. Số chỉ của ampe kế xoay chiều cho biết giá trị hiệu dụng của cường độ dòng điện xoay chiều.',
    'D. Giá trị hiệu dụng của dòng điện xoay chiều bằng giá trị trung bình của dòng điện xoay chiều.',
  ]],
  [6, 109, T1, 'Cường độ dòng điện i = 2cos100πt (A) có pha tại thời điểm t là', [
    'A. 50πt.',
    'B. 100πt.',
    'C. 0.',
    'D. 70πt.',
  ]],
  [7, 110, T1, 'Cường độ dòng điện chạy qua một đoạn mạch có biểu thức i = √2cos(100πt) A. Mắc một ampe kế nối tiếp với đoạn mạch. Số chỉ của ampe kế là', [
    'A. 2 A.',
    'B. 1 A.',
    'C. √2 A.',
    'D. 2√2 A.',
  ]],
  [8, 110, T1, 'Cường độ dòng điện i = 4cos(120πt + π/3) có pha ban đầu là', [
    'A. 120π rad',
    'B. 4 rad',
    'C. π/3',
    'D. π/6',
  ]],
  [9, 110, T1, 'Dòng điện xoay chiều trong một đoạn mạch có cường độ là i = I₀cos(ωt + φ) (ω > 0). Đại lượng ω được gọi là', [
    'A. tần số góc của dòng điện',
    'B. cường độ dòng điện cực đại',
    'C. pha của dòng điện',
    'D. chu kỳ của dòng điện',
  ]],
  [10, 110, T1, 'Dòng điện xoay chiều qua một đoạn mạch có cường độ i = 4cos(2πt/T) (A) (T > 0). Đại lượng T được gọi là', [
    'A. tần số góc của dòng điện.',
    'B. chu kì của dòng điện.',
    'C. tần số của dòng điện.',
    'D. pha ban đầu của dòng điện.',
  ]],
  [11, 110, T1, 'Cho dòng điện xoay chiều i = 2cos(50πt + π/4) (A). Tại thời điểm t thì pha của cường độ dòng điện là', [
    'A. 50πt.',
    'B. π/4.',
    'C. 0.',
    'D. 50πt + π/4.',
  ]],
  [12, 110, T1, 'Cường độ dòng điện trong mạch không phân nhánh có dạng i = 2√2cos(100πt) A. Cường độ dòng điện hiệu dụng trong mạch là', [
    'A. I = 4 A.',
    'B. I = 2,83 A.',
    'C. I = 2 A.',
    'D. I = 1,41 A.',
  ]],
  [13, 111, T1, 'Điện áp tức thời giữa hai đầu đoạn mạch có dạng u = 141cos(100πt) V. Điện áp hiệu dụng hai đầu đoạn mạch là', [
    'A. U = 141 V.',
    'B. U = 50 V.',
    'C. U = 100 V.',
    'D. U = 200 V.',
  ]],
  [14, 111, T1, 'Một dòng điện xoay chiều chạy trong một động cơ điện có biểu thức i = 2cos(100πt + π/2) (A) (trong đó t tính bằng giây) thì', [
    'A. giá trị hiệu dụng của cường độ dòng điện I bằng 2 A.',
    'B. cường độ dòng điện i luôn sớm pha π/2 so với điện áp xoay chiều mà động cơ này sử dụng.',
    'C. chu kì dòng điện bằng 0,02 s.',
    'D. tần số dòng điện bằng 100π Hz.',
  ]],
  [15, 111, T1, 'Cường độ dòng điện i = 2√2cos(100πt) (A) có giá trị hiệu dụng là', [
    'A. √2 A',
    'B. 2√2 A',
    'C. 2 A',
    'D. 4 A',
  ]],
  [16, 111, T1, 'Một dòng điện chạy trong một đoạn mạch có cường độ i = 4cos(2πft + π/2) (A) (f > 0). Đại lượng f được gọi là', [
    'A. pha ban đầu của dòng điện.',
    'B. tần số của dòng điện.',
    'C. tần số góc của dòng điện.',
    'D. chu kì của dòng điện.',
  ]],
  [17, 111, T1, 'Điện áp u = 120cos(100πt + π/12) (V) có giá trị cực đại là', [
    'A. 60√2 V.',
    'B. 120 V.',
    'C. 120√2 V.',
    'D. 60 V',
  ]],
  [18, 111, T1, 'Điện áp giữa hai đầu một đoạn mạch là u = 150cos(100πt) (V). Cứ mỗi giây có bao nhiêu lần điện áp này bằng không?', [
    'A. 100 lần.',
    'B. 50 lần.',
    'C. 200 lần.',
    'D. 2 lần.',
  ]],
  [19, 112, T1, 'Biểu thức cường độ dòng điện trong đoạn mạch xoay chiều là i = 10√2sin(100πt − π/3). Ở thời điểm t = 1/200 s cường độ dòng điện trong mạch đạt giá trị', [
    'A. 5√2 A.',
    'B. 5 A.',
    'C. 10√2 A.',
    'D. 10 A.',
  ]],
  [20, 112, T1, 'Cho dòng điện xoay chiều i = I₀cos(ωt + φ). Cường độ dòng điện hiệu dụng trong mạch được xác định theo biểu thức', [
    'A. I = I₀/√2.',
    'B. I = I₀/2.',
    'C. I = 2I₀.',
    'D. I₀ = 2I.',
  ]],
  [21, 112, T1, 'Suất điện động cảm ứng do một máy phát điện xoay chiều một pha tạo ra có biểu thức e = 220√2cos(100πt + 0,25π) (V). Giá trị cực đại của suất điện động này là', [
    'A. 220√2 V',
    'B. 110√2 V.',
    'C. 110 V.',
    'D. 220 V.',
  ]],
  [22, 112, T1, 'Điện áp ở hai đầu một đoạn mạch có biểu thức là u = 220√2cos(100πt − π/4) (V) (t tính bằng s). Giá trị của u ở thời điểm t = 5 ms là', [
    'A. −220 V.',
    'B. 110√2 V.',
    'C. 220 V.',
    'D. 110√2 V.',
  ]],
  [23, 112, T1, 'Một mạng điện xoay chiều 220 V – 50 Hz, khi chọn pha đầu của điện áp bằng không thì biểu thức của điện áp có dạng', [
    'A. u = 220cos(50t) V',
    'B. u = 220cos(50πt) V.',
    'C. u = 220√2cos(100t) V.',
    'D. u = 220√2cos(100πt) V.',
  ]],
  [24, 112, T1, 'Dòng điện chạy qua đoạn mạch xoay chiều có dạng i = 2cos(100πt) A, điện áp giữa hai đầu đoạn mạch có giá trị hiệu dụng là 12 V và sớm pha π/3 so với dòng điện. Biểu thức của điện áp giữa hai đầu đoạn mạch là', [
    'A. u = 12cos(100πt) V.',
    'B. u = 12√2sin(100πt) V.',
    'C. u = 12√2cos(100πt − π/3) V.',
    'D. u = 12√2cos(100πt + π/3) V.',
  ]],
  [25, 113, T2, 'Một dòng điện xoay chiều có tần số 50 Hz, khoảng thời gian giữa hai lần liên tiếp để cường độ dòng điện này bằng không là', [
    'A. 1/100 s',
    'B. 1/50 s',
    'C. 1/200 s',
    'D. 1/300 s',
  ]],
  [26, 113, T2, 'Tại thời điểm t, điện áp u = 400√2cos(100πt − π/2) (trong đó u tính bằng V, t tính bằng s) có giá trị 200√2 V và đang giảm. Sau thời điểm đó 1/300 s, điện áp này có giá trị là', [
    'A. −200 V.',
    'B. 200√3 V.',
    'C. −200√2 V.',
    'D. 400 V.',
  ]],
  [27, 113, T2, 'Cường độ dòng điện chạy trong một đoạn mạch có biểu thức i = I₀cos100πt (A). Khoảng thời gian ngắn nhất giữa hai lần liên tiếp cường độ dòng điện tức thời có giá trị bằng không là', [
    'A. 0,05 s.',
    'B. 0,01 s.',
    'C. 0,02 s.',
    'D. 0,04 s.',
  ]],
  [28, 113, T2, 'Cường độ dòng điện trong một đoạn mạch có biểu thức i = √2sin(100πt + π/6) A. Ở thời điểm t = 1/100 (s) cường độ trong mạch có giá trị', [
    'A. √2 A.',
    'B. −√2/2 A',
    'C. 0.',
    'D. √2/2 A.',
  ]],
  [29, 113, T2, 'Điện áp xoay chiều đặt vào hai đầu một đoạn mạch có biểu thức u = 100√2cos(100πt − π/3) (V). Điện áp tức thời hai đầu mạch tại thời điểm ban đầu t = 0 có giá trị bằng', [
    'A. 100 V.',
    'B. 200 V.',
    'C. 100√2 V.',
    'D. 50√2 V.',
  ]],
  [30, 114, T2, 'Cường độ dòng điện chạy trong một đoạn mạch có biểu thức i = 4cos100πt (A). Tại thời điểm t = 0, cường độ dòng điện tức thời trong mạch có giá trị bằng', [
    'A. 0.',
    'B. 2 A.',
    'C. 4 A.',
    'D. 2√2 A.',
  ]],
  [31, 114, T2, 'Cường độ dòng điện chạy trong một đoạn mạch có biểu thức i = 4cos(100πt − π/6) (A). Tại thời điểm t = 1/200 s, pha của dòng điện có giá trị bằng', [
    'A. π/6 rad.',
    'B. π/2 rad.',
    'C. π/3 rad.',
    'D. π/4 rad.',
  ]],
  [32, 114, T2, 'Điện áp hai đầu đoạn mạch có biểu thức u = U₀cos(100πt + π/3) V. Biết cường độ dòng điện sớm pha π/2 rad so với điện áp và có giá trị cực đại bằng 3 A. Tại thời điểm t = 1,2 s cường độ dòng điện có giá trị bằng', [
    'A. 1,5 A.',
    'B. −1,5√3 A.',
    'C. 1,5√3 A.',
    'D. 3 A.',
  ]],
  [33, 114, T2, 'Dòng điện chạy qua một đoạn mạch có biểu thức i = I₀sin100πt. Trong khoảng thời gian từ 0 đến 0,01 s cường độ dòng điện tức thời có giá trị bằng 0,5I₀ vào những thời điểm', [
    'A. 1/300 s và 2/300 s.',
    'B. 1/400 s và 2/400 s.',
    'C. 1/500 s và 3/500 s.',
    'D. 1/600 s và 5/600 s.',
  ]],
  [34, 114, T2, 'Điện áp hai đầu đoạn mạch có biểu thức u = U₀cos(100πt − π/2) (u đo bằng V, t đo bằng giây). Trong khoảng thời gian từ 0 đến 0,01 s điện áp tức thời có giá trị bằng 0,5U₀√2 vào những thời điểm', [
    'A. 1/300 s và 2/300 s.',
    'B. 1/400 s và 3/400 s.',
    'C. 1/500 s và 3/500 s.',
    'D. 1/600 s và 5/600 s.',
  ]],
  [35, 114, T2, 'Cho biết biểu thức của cường độ dòng điện xoay chiều là i = I₀cos(100πt + π/4) (t đo bằng giây). Cường độ dòng điện tức thời có giá trị bằng giá trị hiệu dụng vào thời điểm nào trong số các thời điểm sau đây:', [
    'A. 3/200 (s).',
    'B. 1/400 (s).',
    'C. 1/100 (s).',
    'D. 1/800 (s).',
  ]],
  [36, 115, T2, 'Cho điện áp có biểu thức u = 120cos(100πt + π/2) V. Vào thời điểm nào dưới đây điện áp này có giá trị tức thời bằng giá trị hiệu dụng của nó?', [
    'A. 17,5 ms.',
    'B. 11,5 ms.',
    'C. 15,0 ms.',
    'D. 1,5 ms.',
  ]],
  [37, 115, T2, 'Một dòng điện xoay chiều có biểu thức i = 2cos(100πt + π/2) A. Cường độ dòng điện bằng 2 A vào thời điểm nào dưới đây?', [
    'A. t = 0.',
    'B. t = 0,05 s.',
    'C. t = 0,015 s.',
    'D. t = 0,005 s.',
  ]],
  [38, 115, T2, 'Dòng điện chạy qua một đoạn mạch có biểu thức i = I₀cos100πt (t đo bằng giây). Trong khoảng thời gian từ 0 đến 0,01 (s) cường độ dòng điện tức thời có giá trị bằng 0,5·I₀ vào những thời điểm', [
    'A. 1/300 s và 5/300 s.',
    'B. 5/300 s.',
    'C. 1/600 s và 3/500 s.',
    'D. 1/300 s.',
  ]],
  [39, 115, T2, 'Điện áp hai đầu đoạn mạch có biểu thức u = 200cos(100πt + 5π/6) (U đo bằng vôn, t đo bằng giây). Trong khoảng thời gian từ 0 đến 0,02 s điện áp tức thời có giá trị bằng 100 V vào những thời điểm?', [
    'A. 3/200 (s) và 5/600 (s).',
    'B. 1/400 (s) và 2/400 (s)',
    'C. 1/500 (s) và 3/500 (s).',
    'D. 1/200 (s) và 7/600 (s)',
  ]],
  [40, 115, T2, 'Điện áp giữa hai đầu một đoạn mạch có biểu thức u = U₀cos(2πt/T). Tính từ thời điểm t = 0, thì thời điểm lần thứ 2014 mà u = 0,5·U₀ và đang tăng là', [
    'A. 12089·T/6.',
    'B. 12055·T/6.',
    'C. 12059·T/6.',
    'D. 12083·T/6',
  ]],
  [41, 115, T2, 'Điện áp giữa hai đầu một đoạn mạch có biểu thức u = U₀cos(2πt/T). Tính từ thời điểm t = 0 s, thì thời điểm lần thứ 2010 mà u = 0,5·U₀ và đang giảm là', [
    'A. 6031·T/6.',
    'B. 12055·T/6.',
    'C. 12059·T/6.',
    'D. 6205·T/6.',
  ]],
  [42, 116, T2, 'Dòng điện xoay chiều qua một đoạn mạch có biểu thức i = I₀cos(100πt − π/3) (A) (t đo bằng giây). Thời điểm thứ 2009 cường độ dòng điện tức thời i = I₀/√2 là', [
    'A. 12049/1440 (s).',
    'B. 24097/1200 (s).',
    'C. 24113/1440 (s).',
    'D. 22049/1440 (s)',
  ]],
  [43, 116, T2, 'Một thiết bị điện được đặt dưới điện áp xoay chiều u = 200cos(100πt) (V), t tính bằng giây (s). Thiết bị chỉ hoạt động khi điện áp tức thời có độ lớn không nhỏ hơn 110 (V). Xác định thời gian thiết bị hoạt động trong 1 chu kì của dòng điện xoay chiều.', [
    'A. 0,0126 s.',
    'B. 0,0063 s',
    'C. 0,006 s.',
    'D. 0,007 s.',
  ]],
  [44, 116, T2, 'Một thiết bị điện được đặt dưới điện áp xoay chiều tần số 50 (Hz) có giá trị hiệu dụng 220 (V) và pha ban đầu không. Thiết bị chỉ hoạt động khi điện áp tức thời có độ lớn không nhỏ hơn 220 (V). Xác định thời gian thiết bị hoạt động trong nửa chu kì của dòng điện xoay chiều.', [
    'A. 0,004 s.',
    'B. 0,005 s.',
    'C. 0,006 s.',
    'D. 0,007 s.',
  ]],
  [45, 116, T2, 'Tại thời điểm t, điện áp u = 200√2cos(100πt − π/2) (trong đó u tính bằng V, t tính bằng s) có giá trị bằng 100√2 V và đang giảm. Sau thời điểm đó 1/300 s, điện áp này có giá trị là', [
    'A. −100 V.',
    'B. 100√3 V',
    'C. −100√2 V',
    'D. 200 V.',
  ]],
  [46, 116, T3, 'Công suất trung bình của đoạn mạch xoay chiều được tính bằng công thức nào sau đây?', [
    'A. P = R·I²·cosφ.',
    'B. P = Z·I²·cosφ.',
    'C. P = U·I.',
    'D. P = U·I·cosφ.',
  ]],
  [47, 116, T3, 'Cho dòng điện xoay chiều có cường độ dòng điện i = I₀cos(ωt) chạy qua một đoạn mạch tiêu thụ chỉ có điện trở R. Khi đó, công suất toả nhiệt trên điện trở R tại thời điểm t (công suất tức thời) được xác định bởi công thức', [
    'A. p = R·I₀².',
    'B. p = R·i².',
    'C. p = (1/2)R·I₀².',
    'D. p = (1/2)R·i².',
  ]],
  [48, 117, T3, 'Biết i, I, I₀ lần lượt là giá trị tức thời, giá trị hiệu dụng, giá trị cực đại của cường độ dòng điện xoay chiều qua một điện trở thuần R trong thời gian t dài. Nhiệt lượng Q tỏa ra trên R được xác định theo công thức', [
    'A. Q = (R·I₀²/2)t.',
    'B. Q = R·i²·t.',
    'C. Q = (R·I²/2)t.',
    'D. Q = R·I²·t.',
  ]],
  [49, 117, T3, 'Đặt điện áp u = 220√2·cos(100πt) (V) vào hai đầu của đoạn mạch thì cường độ dòng điện trong đoạn mạch là i = 2√2·cos(100πt) (A). Công suất tiêu thụ của đoạn mạch là', [
    'A. 110 W',
    'B. 440 W',
    'C. 880 W',
    'D. 220 W',
  ]],
  [50, 117, T3, 'Một dòng điện xoay chiều chạy qua điện trở có giá trị 10 Ω, nhiệt lượng toả ra trong 30 phút là 900 kJ. Cường độ dòng điện cực đại trong mạch là', [
    'A. 0,22 A.',
    'B. 0,32 A.',
    'C. 7,07 A.',
    'D. 10,0 A.',
  ]],
  [51, 117, T3, 'Đặt điện áp xoay chiều vào hai đầu một đoạn mạch thì công suất tiêu thụ của đoạn mạch là 750 W. Trong khoảng thời gian 6 giờ, điện năng mà đoạn mạch tiêu thụ là', [
    'A. 4,5 kWh',
    'B. 4500 kWh',
    'C. 16,2 kWh',
    'D. 16200 kWh',
  ]],
  [52, 117, T3, 'Nhiệt lượng Q do dòng điện có biểu thức i = 2cos(120πt) A toả ra khi đi qua điện trở có giá trị 10 Ω trong thời gian 0,5 phút là', [
    'A. 1 kJ.',
    'B. 600 J.',
    'C. 400 J.',
    'D. 200 J.',
  ]],
  [53, 117, T3, 'Một dòng điện có cường độ i = 2cos(100πt) (A) chạy qua đoạn mạch chỉ có điện trở 100 Ω. Công suất tiêu thụ của đoạn mạch là', [
    'A. 200 W.',
    'B. 100 W.',
    'C. 400 W.',
    'D. 50 W.',
  ]],
  [54, 117, T3, 'Đặt vào hai đầu đoạn mạch RLC mắc nối tiếp một điện áp xoay chiều có biểu thức u = 160√2cos(100πt + π/6) V thì cường độ dòng điện chạy trong mạch là i = 2√2cos(100πt − π/6) A. Công suất tiêu thụ trong mạch là', [
    'A. 160 W.',
    'B. 280 W.',
    'C. 320 W.',
    'D. 640 W.',
  ]],
  [55, 118, T3, 'Đặt vào hai đầu đoạn mạch xoay chiều điện áp u = 180cos(100πt − π/6) V thì cường độ dòng điện qua mạch i = 2sin(100πt + π/6) A. Công suất tiêu thụ trên đoạn mạch bằng', [
    'A. 90√3 W.',
    'B. 90 W.',
    'C. 360 W.',
    'D. 180 W.',
  ]],
  [56, 118, T3, 'Đặt điện áp u = 400cos(100πt + π/3) (V) vào hai đầu đoạn mạch RLC nối tiếp có R = 200 Ω, thấy dòng điện và hiệu điện thế ở hai đầu đoạn mạch lệch pha nhau 60°. Tìm công suất tiêu thụ của đoạn mạch?', [
    'A. 150 W.',
    'B. 250 W.',
    'C. 100 W.',
    'D. 50 W.',
  ]],
  [57, 118, T3, 'Một ấm điện hoạt động bình thường khi nối với mạng điện xoay chiều có điện áp hiệu dụng là 220 V, điện trở của ấm khi đó là 48,4 Ω. Tính nhiệt lượng do ấm tỏa ra trong thời gian 1 phút?', [
    'A. 10 kJ.',
    'B. 60 kJ.',
    'C. 40 kJ.',
    'D. 20 kJ.',
  ]],
  [58, 118, T3, 'Đặt điện áp u = 200√2cos(100πt) (V) vào hai đầu một điện trở thuần 100 Ω. Công suất tiêu thụ của điện trở bằng', [
    'A. 800 W.',
    'B. 200 W.',
    'C. 300 W.',
    'D. 400 W.',
  ]],
  [59, 118, T4, 'Đồ thị phụ thuộc thời gian của điện áp xoay chiều được cho như hình vẽ (biên độ 200 V). Điện áp cực đại giữa hai đầu đoạn mạch bằng (Xem đồ thị tr. 118)', [
    'A. 200 V',
    'B. 400 V',
    'C. 200√2 V',
    'D. 100√2 V',
  ]],
  [60, 118, T4, 'Hình bên là đồ thị biểu diễn sự phụ thuộc của điện áp xoay chiều u ở hai đầu một đoạn mạch vào thời gian t (biên độ 220 V). Điện áp hiệu dụng hai đầu đoạn mạch bằng (Xem đồ thị tr. 118)', [
    'A. 110√2 V.',
    'B. 220√2 V.',
    'C. 110 V.',
    'D. 220 V.',
  ]],
  [61, 119, T4, 'Đồ thị phụ thuộc thời gian của điện áp xoay chiều được cho như hình vẽ (khoảng cách giữa hai đáy liên tiếp từ t = 0,01 s đến t = 0,03 s). Chu kì của điện áp xoay chiều là (Xem đồ thị tr. 119)', [
    'A. 0,02 s',
    'B. 0,01 s',
    'C. 0,03 s',
    'D. 0,06 s',
  ]],
  [62, 119, T4, 'Đồ thị phụ thuộc thời gian của cường độ dòng điện chạy qua mạch như hình vẽ (biên độ I₀ = 5 A). Cường độ hiệu dụng là (Xem đồ thị tr. 119)', [
    'A. 3 A.',
    'B. 3,5 A.',
    'C. 5 A.',
    'D. 2,5√2 A.',
  ]],
  [63, 119, T4, 'Đồ thị phụ thuộc thời gian của cường độ dòng điện được cho như hình vẽ (dao động từ −4 A đến 4 A). Cường độ dòng điện cực đại là (Xem đồ thị tr. 119)', [
    'A. 4 A',
    'B. −4 A',
    'C. 8 A',
    'D. 0,03 A',
  ]],
  [64, 119, T4, 'Hình vẽ bên là đồ thị biểu diễn sự phụ thuộc cường độ i của một dòng điện xoay chiều trong một đoạn mạch theo thời gian (chu kì T = 0,04 s). Trong thời gian một phút, dòng điện qua mạch đổi chiều (Xem đồ thị tr. 119)', [
    'A. 3000 lần.',
    'B. 50 lần.',
    'C. 25 lần.',
    'D. 1500 lần.',
  ]],
  [65, 119, T4, 'Đồ thị phụ thuộc thời gian của điện áp xoay chiều được cho như hình vẽ (biên độ 200√2 V). Điện áp hiệu dụng giữa hai đầu đoạn mạch bằng (Xem đồ thị tr. 119)', [
    'A. 200 V',
    'B. 400 V',
    'C. 220√2 V',
    'D. 200√2 V',
  ]],
  [66, 120, T4, 'Đồ thị điện áp u và dòng điện i chạy qua một đoạn mạch điện xoay chiều được cho như hình vẽ (tại t = 0: i cực đại, u = 0 và đang tăng, tức u trễ pha π/2 so với i). Độ lệch pha giữa u và i là (Xem đồ thị tr. 120)', [
    'A. π/2 rad',
    'B. 3π/4 rad',
    'C. π/3 rad',
    'D. −π/2 rad',
  ]],
  [67, 120, T4, 'Đồ thị điện áp u và dòng điện i chạy qua một đoạn mạch điện xoay chiều được cho như hình vẽ (i đạt đỉnh trước u một khoảng bằng 1/4 chu kì). So với điện áp u thì dòng điện i (Xem đồ thị tr. 120)', [
    'A. cùng pha với u.',
    'B. sớm pha π/2.',
    'C. sớm pha hơn.',
    'D. trễ pha hơn.',
  ]],
  [68, 120, T4, 'Đồ thị điện áp u và dòng điện i chạy qua một đoạn mạch được cho như hình vẽ (mỗi chu kì ứng 8 ô, u lệch i 3 ô). Độ lệch pha giữa u và i là (Xem đồ thị tr. 120)', [
    'A. π/2 rad',
    'B. 3π/4 rad',
    'C. π/3 rad',
    'D. 2π/3 rad',
  ]],
  [69, 120, T4, 'Hình bên là đồ thị biểu diễn sự phụ thuộc của điện áp xoay chiều u ở hai đầu đoạn mạch vào thời gian t (tại t = 0, u = 0 và đang tăng). Pha ban đầu của điện áp là (Xem đồ thị tr. 120)', [
    'A. π/2 rad',
    'B. 3π/4 rad',
    'C. π/3 rad',
    'D. −π/2 rad',
  ]],
  [70, 120, T4, 'Đồ thị phụ thuộc thời gian của cường độ dòng điện được cho như hình vẽ. Cường độ dòng điện tại thời điểm ban đầu là (Xem đồ thị tr. 120)', [
    'A. 0,6 A',
    'B. 1,2 A',
    'C. 1,8 A',
    'D. 0,01 A',
  ]],
  [71, 121, T4, 'Dòng điện xoay chiều chạy qua một đoạn mạch có cường độ biến đổi điều hoà theo thời gian được mô tả bằng đồ thị ở hình bên (tại t = 0, i = 2√2 A đang giảm; t = 0,25·10⁻² s thì i = 0; chu kì T = 0,02 s; đơn vị của t trong đồ thị là 10⁻² s). Biểu thức cường độ dòng điện tức thời của đoạn mạch đó là (Xem đồ thị tr. 121)', [
    'A. i = 4cos(100πt + π/4) A',
    'B. i = 4cos(120πt − π/4) A',
    'C. i = 4cos(100πt − π/4) A',
    'D. i = 4cos(120πt + π/4) A',
  ]],
  [72, 121, T4, 'Hình bên là đồ thị biểu diễn sự biến đổi của điện áp xoay chiều theo thời gian (biên độ 200 V; t = 0: u = 0 đang tăng; t = 0,01 s: u = 0 đang giảm). Biểu thức điện áp trong đoạn mạch này là (Xem đồ thị tr. 121)', [
    'A. u = 200cos(100πt + π/2) V.',
    'B. u = 200cos(100πt − π/2) V.',
    'C. u = 100cos(50πt − π/2) V.',
    'D. u = 200cos(50πt + π/2) V.',
  ]],
  [73, 121, T5, 'Suất điện động xoay chiều được tạo ra bằng cách', [
    'A. làm cho khung dây dẫn dao động điều hoà trong mặt phẳng nằm trong từ trường đều',
    'B. làm cho từ thông qua một khung dây dẫn biến thiên điều hoà',
    'C. cho khung dây dẫn quay đều quanh một trục',
    'D. cho khung dây dẫn chuyển động tịnh tiến trong từ trường đều',
  ]],
  [74, 121, T5, 'Nguyên tắc tạo ra dòng điện xoay chiều dựa trên', [
    'A. từ trường quay.',
    'B. hiện tượng quang điện.',
    'C. hiện tượng tự cảm.',
    'D. hiện tượng cảm ứng điện từ.',
  ]],
  [75, 122, T5, 'Cách nào dưới đây không tạo ra dòng điện xoay chiều?', [
    'A. Cho nam châm quay đều quanh trục của một khung dây đứng yên',
    'B. Cho từ thông qua một khung dây biến thiên điều hoà theo thời gian',
    'C. Cho khung dây quay đều trong từ trường đều quanh một trục vuông góc với đường sức từ',
    'D. Cho khung dây quay đều trong một từ trường đều quanh một trục song song với đường sức từ',
  ]],
  [76, 122, T5, 'Chọn đáp án sai. Để tạo ra suất điện động xoay chiều, người ta cho một khung dây có diện tích không đổi, quay trong từ trường đều. Để tăng suất điện động này người ta có thể', [
    'A. tăng số vòng dây của khung dây',
    'B. tăng pha dao động.',
    'C. tăng tốc độ quay của khung dây.',
    'D. tăng số vòng dây và tốc độ quay của khung dây.',
  ]],
  [77, 122, T5, 'Suất điện động xoay chiều trong máy phát xoay chiều một pha có giá trị hiệu dụng không phụ thuộc vào yếu tố nào sau đây?', [
    'A. Cảm ứng từ của nam châm phần cảm',
    'B. Số vòng dây phần ứng',
    'C. Tốc độ quay của rôto.',
    'D. Vị trí ban đầu của rôto trong từ trường.',
  ]],
  [78, 122, T5, 'Một khung dây phẳng quay đều quanh một trục vuông góc với các đường sức từ của một từ trường đều B⃗. Suất điện động trong khung dây có tần số phụ thuộc vào', [
    'A. số vòng dây N của khung dây.',
    'B. tốc độ góc của khung dây.',
    'C. diện tích của khung dây.',
    'D. độ lớn của cảm ứng từ B⃗ của từ trường.',
  ]],
  [79, 122, T5, 'Cho một khung dây dẫn diện tích S có N vòng dây, quay đều quanh một trục đối xứng xx’ của nó trong một từ trường đều B⃗ (B⃗ vuông góc với xx’) với vận tốc góc ω. Suất điện động cực đại xuất hiện trong khung là', [
    'A. E₀ = NBS',
    'B. E₀ = 2NBS',
    'C. E₀ = NBSω',
    'D. E₀ = 2NBSω',
  ]],
  [80, 122, T5, 'Một khung dây dẫn phẳng gồm N vòng dây, diện tích khung dây là S trong một từ trường đều cảm ứng từ B. Cho khung dây quay đều với tốc độ góc ω quanh một trục nằm trong mặt phẳng của khung và vuông góc với các đường sức từ. Suất điện động cảm ứng trên khung dây có giá trị hiệu dụng là', [
    'A. ωNBS/2',
    'B. NBS/ω',
    'C. ωNBS/√2',
    'D. ωNBS.',
  ]],
  [81, 123, T5, 'Cho khung dây kín, phẳng, hình tròn bán kính R gồm N vòng dây có thể quay quanh trục Δ đi qua tâm và nằm trong mặt phẳng khung dây. Đặt khung dây trong từ trường đều có vectơ cảm ứng từ B⃗ vuông góc với trục Δ. Khung dây quay đều quanh trục Δ với tốc độ n vòng/phút. Suất điện động cảm ứng trong khung dây biến thiên điều hoà với biên độ', [
    'A. NBRn',
    'B. nNBR²π²/60',
    'C. nNBRπ',
    'D. nNBR²π²/30',
  ]],
  [82, 123, T5, 'Từ thông qua một khung dây dẫn phẳng biến thiên điều hòa theo thời gian Φ = Φ₀cos(ωt + φ₁) (Wb), trong khung dây xuất hiện một suất điện động cảm ứng e = E₀cos(ωt + φ₂) (V). Hiệu số φ₁ − φ₂ nhận giá trị nào sau đây?', [
    'A. −π/2',
    'B. 0',
    'C. π/2',
    'D. π.',
  ]],
  [83, 123, T5, 'Một khung dây dẫn có diện tích 50 cm² gồm 250 vòng dây quay đều với vận tốc 3000 vòng/phút trong từ trường đều có vectơ cảm ứng từ vuông góc với trục quay của khung dây và có độ lớn 0,02 T. Từ thông cực đại gửi qua khung là', [
    'A. 0,025 Wb.',
    'B. 0,15 Wb.',
    'C. 1,5 Wb.',
    'D. 15 Wb.',
  ]],
  [84, 123, T5, 'Một khung dây dẫn phẳng có diện tích S = 100 cm² gồm 200 vòng dây quay đều với vận tốc 2400 vòng/phút trong một từ trường đều có cảm ứng từ B⃗ vuông góc trục quay của khung và có độ lớn B = 0,005 T. Từ thông cực đại gửi qua khung là', [
    'A. 24 Wb.',
    'B. 2,5 Wb.',
    'C. 0,4 Wb.',
    'D. 0,01 Wb.',
  ]],
  [85, 123, T5, 'Khung dây kim loại phẳng có diện tích S = 100 cm², có N = 500 vòng dây, quay đều với tốc độ 3000 vòng/phút quanh trục vuông góc với đường sức của một từ trường đều B = 0,01 T. Suất điện động cảm ứng xuất hiện trong khung dây có giá trị hiệu dụng bằng', [
    'A. 6,28 V.',
    'B. 15,71 V.',
    'C. 11,11 V',
    'D. 8,88 V.',
  ]],
  [86, 123, T5, 'Một cuộn dây có 200 vòng, diện tích mỗi vòng dây 300 cm², được đặt trong một từ trường đều, cảm ứng từ 0,015 T. Cuộn dây có thể quay quanh một trục đối xứng của nó, vuông góc với từ trường thì suất điện động cực đại xuất hiện trong cuộn dây là 7,1 V. Tốc độ góc của khung là', [
    'A. 77 rad/s',
    'B. 78 rad/s.',
    'C. 80 rad/s.',
    'D. 79 rad/s.',
  ]],
  [87, 124, T5, 'Một khung dây dẫn phẳng quay đều với tốc độ góc ω quanh một trục cố định nằm trong mặt phẳng khung dây, trong một từ trường đều có vectơ cảm ứng từ vuông góc với trục quay của khung. Suất điện động cảm ứng trong khung có biểu thức: e = E₀cos(ωt + π/6) (V). Tại thời điểm t = 0, vectơ pháp tuyến của mặt phẳng khung dây hợp với vectơ cảm ứng từ một góc', [
    'A. 30°',
    'B. 60°',
    'C. 120°',
    'D. 150°',
  ]],
  [88, 124, T5, 'Một khung dây dẫn phẳng quay đều với tốc độ góc ω quanh một trục cố định nằm trong mặt phẳng khung dây, trong một từ trường đều có vectơ cảm ứng từ vuông góc với trục quay của khung. Suất điện động cảm ứng trong khung có biểu thức: e = E₀cos(ωt + π/2) (V). Tại thời điểm t = 0, vectơ pháp tuyến của mặt phẳng khung dây hợp với vectơ cảm ứng từ một góc', [
    'A. 45°',
    'B. 180°',
    'C. 90°',
    'D. 150°',
  ]],
  [89, 124, T5, 'Khi từ thông qua một khung dây dẫn có biểu thức Φ = Φ₀cos(ωt + π/2) (Wb) thì trong khung dây xuất hiện một suất điện động cảm ứng có biểu thức e = E₀cos(ωt + φ). Giá trị của φ là', [
    'A. −π/2 rad.',
    'B. 0 rad.',
    'C. π/2 rad',
    'D. π rad',
  ]],
  [90, 124, T5, 'Một khung dây dẫn gồm N vòng dây, có diện tích S, quay đều trong miền từ trường đều có độ lớn B, với tốc độ góc không đổi ω. Ở thời điểm t = 0, B⃗ sớm pha hơn pháp tuyến n⃗ của khung dây một góc π/3 rad. Từ thông qua khung dây biến thiên có biểu thức', [
    'A. Φ = NBSω·cos(ωt + π/3) (Wb)',
    'B. Φ = NBS·cos(ωt + π/3) (Wb)',
    'C. Φ = NBS·cos(ωt − π/3) (Wb)',
    'D. Φ = BSω·cos(ωt − π/3) (Wb)',
  ]],
  [91, 125, T5, 'Một khung dây phẳng quay đều với tốc độ ω quanh trục cố định nằm trong mặt phẳng khung dây, trong một từ trường đều có vectơ cảm ứng từ vuông góc với trục quay của khung. Suất điện động cảm ứng trong khung có biểu thức e = E₀cos(ωt). Biểu thức từ thông gửi qua khung dây là', [
    'A. Φ = (E₀/ω)·cos(ωt − π/2) (Wb)',
    'B. Φ = ωE₀·cos(ωt − π/2) (Wb)',
    'C. Φ = ωE₀·cos(ωt + π/2) (Wb)',
    'D. Φ = (E₀/ω)·cos(ωt + π/2) (Wb)',
  ]],
  [92, 125, T5, 'Từ thông qua một khung dây dẫn có biểu thức: Φ = (2·10⁻²/π)·cos(100πt + π/4) (Wb). Biểu thức suất điện động cảm ứng xuất hiện trong vòng dây này là', [
    'A. e = 2·cos(100πt + π/4) (V)',
    'B. e = 2·cos(100πt + π/2) (V)',
    'C. e = 2·cos(100πt − π/4) (V)',
    'D. e = 2·cos(100πt) (V)',
  ]],
  [93, 125, T5, 'Một khung dây dẫn quay đều với tốc độ 150 vòng/phút quanh trục vuông góc với đường sức của một từ trường đều B⃗. Từ thông cực đại gửi qua khung là 10/π (Wb). Chọn gốc thời gian t = 0 là lúc pháp tuyến n⃗ của khung dây có chiều trùng với chiều của vectơ cảm ứng từ B⃗. Biểu thức suất điện động cảm ứng e xuất hiện trong khung dây là', [
    'A. e = 25√2·sin(5πt) (V)',
    'B. e = 25√2·cos(5πt) (V)',
    'C. e = 50·sin(5πt) (V)',
    'D. e = 50·cos(5πt) (V)',
  ]],
  [94, 125, T5, 'Hiện tượng gì xảy ra trong các cuộn dây là phần ứng của các máy phát điện xoay chiều một pha khi nó hoạt động?', [
    'A. Hiện tượng cộng hưởng điện.',
    'B. Hiện tượng cảm ứng điện từ.',
    'C. Hiện tượng đoản mạch.',
    'D. Hiện tượng siêu dẫn.',
  ]],
  [95, 126, T5, 'Khi nói về máy phát điện xoay chiều, điều nào sau đây là không đúng?', [
    'A. Phần cảm gọi là Stato; phần ứng gọi là rôto',
    'B. Phần đứng yên gọi là stato, phần chuyển động gọi là rôto.',
    'C. Cấu tạo bởi hai bộ phận chính: phần cảm và phần ứng.',
    'D. Phần cảm tạo ra từ trường, phần ứng tạo ra suất điện động cảm ứng',
  ]],
  [96, 126, T5, 'Khi máy phát điện xoay chiều hoạt động thì rôto của máy', [
    'A. chuyển động thẳng theo một chiều.',
    'B. dao động quanh một điểm cố định.',
    'C. quay quanh một điểm cố định.',
    'D. quay quanh một trục cố định.',
  ]],
  [97, 126, T5, 'Đối với máy phát điện xoay chiều có cuộn dây quay thì', [
    'A. stato là nam châm.',
    'B. stato là cuộn dây dẫn.',
    'C. stato là thanh quét.',
    'D. stato là 2 vành khuyên',
  ]],
  [98, 126, T5, 'Đối với máy phát điện xoay chiều có nam châm quay thì', [
    'A. stato là nam châm.',
    'B. stato là cuộn dây dẫn.',
    'C. stato là thanh quét.',
    'D. stato là 2 vành khuyên',
  ]],
  [99, 126, T5, 'Bộ góp điện (hai vành khuyên và thanh quét) trong máy phát điện xoay chiều có khung dây quay có tác dụng gì?', [
    'A. Làm cho khung dây quay được chắc chắn.',
    'B. Đưa dòng điện ra khỏi phần ứng tránh cho các dây dẫn của phần ứng bị xoắn',
    'C. Dùng để đổi chiều dòng điện',
    'D. Dùng để tăng tốc độ quay của khung dây.',
  ]],
];

const DS_DEFS: DsDef[] = [
  [1, 127, T6, 'Cấu tạo của dynamo (đi-na-mô) xe đạp được mô tả như hình (tr. 127). Nhận định nào sau đây là đúng hay sai về nguyên tắc hoạt động của dynamo?', [
    'Dòng điện được dẫn ra mạch ngoài là dòng điện một chiều.',
    'Dynamo là máy phát điện hoạt động theo cách thứ 2, stato là cuộn dây đứng yên.',
    'Chiều quay của rôto như trên hình chứng tỏ vành xe đạp đang quay ngược chiều kim đồng hồ.',
    'Do nam châm đặt song song với trục cuộn dây nên từ thông qua các vòng dây không biến thiên.',
  ]],
  [2, 127, T6, 'Để tạo ra dòng điện xoay chiều, người ta cho một khung dây dẫn phẳng ABCD gồm 50 vòng dây, mỗi vòng dây có diện tích S = 100 cm², quay đều với tốc độ 3000/π vòng/phút quanh một trục vuông góc với các đường sức của một từ trường đều có cảm ứng từ B = 0,2 T như hình bên (tr. 127: mặt phẳng khung dây vuông góc đường sức từ, n⃗ song song B⃗).', [
    'Dòng điện được tạo ra theo hiện tượng cảm ứng điện từ.',
    'Tại vị trí khung dây như hình vẽ, từ thông qua khung dây bằng 0.',
    'Từ thông cực đại qua khung là 10 Wb.',
    'Suất điện động hiệu dụng trong khung dây là 5√2 V.',
  ]],
  [3, 128, T6, 'Một khung dây dẫn phẳng có N vòng, diện tích mỗi vòng là S, có thể quay đều với tần số góc ω quanh trục Δ như hình (tr. 128). Biết tại thời điểm t = 0 thì góc α = 0° và khung dây được nối với điện trở R thành mạch kín.', [
    'Tần số dòng điện xoay chiều qua điện trở R là f = ω/(2π) (Hz).',
    'Suất điện động cảm ứng ở hai đầu khung dây có dạng là e = ωNBScos(ωt + π/2) (V).',
    'Cường độ dòng điện cực đại qua điện trở R là I₀ = ωNBS/R (A).',
    'Độ lệch pha giữa điện áp đặt vào hai đầu điện trở và cường độ dòng điện qua điện trở là 0 (rad).',
  ]],
  [4, 128, T6, 'Đồ thị bên dưới (tr. 128) biểu diễn sự biến thiên của từ thông và suất điện động xoay chiều trong khung dây của một máy phát điện xoay chiều theo thời gian (t = 0: Φ = Φ₀, e = 0 và đang tăng; t = T/4: Φ = 0, e = E₀), trong đó T là chu kì biến thiên của chúng. Nhận định sau đây là đúng hay sai?', [
    'Pha ban đầu của từ thông bằng 0.',
    'Pha ban đầu của suất điện động biểu diễn dưới dạng hàm sin là π/2 rad.',
    'Độ lệch pha giữa suất điện động và từ thông có độ lớn là π/2 rad.',
    'Tại những thời điểm từ thông có trị số bằng 0 suất điện động có độ lớn cực đại.',
  ]],
  [5, 129, T6, 'Một dòng điện xoay chiều có cường độ dòng điện biến thiên theo thời gian được biểu diễn như đồ thị hình bên (tr. 129: biên độ 4 A, tại t = 0: i = 0 và đang tăng, chu kì T = 0,02 s).', [
    'Giá trị hiệu dụng của cường độ dòng điện là 2√2 A.',
    'Pha ban đầu của cường độ dòng điện trong đoạn mạch là π/2 rad.',
    'Trong 1 giây dòng điện đổi chiều 100 lần.',
    'Khoảng thời gian ngắn nhất giữa hai lần liên tiếp cường độ dòng điện có độ lớn bằng cường độ hiệu dụng là 0,005 giây.',
  ]],
  [6, 129, T6, 'Dòng điện xoay chiều chạy qua một đoạn mạch có cường độ biến đổi điều hoà theo thời gian được mô tả bằng đồ thị ở hình dưới đây (tr. 129: biên độ 4 A; tại t = 0: i = 2√2 A đang tăng; cực đại tại t = 0,25·10⁻² s; cực tiểu tại t = 1,25·10⁻² s; cực đại kế tiếp tại t = 2,25·10⁻² s).', [
    'Cường độ dòng điện cực đại là 4 A.',
    'Tần số góc ω = 100π rad/s.',
    'Pha ban đầu của dòng điện là φ = π/3 rad.',
    'Biểu thức cường độ dòng điện là i = 4cos(100πt − π/4) (A).',
  ]],
  [7, 130, T6, 'Dòng điện xoay chiều chạy qua một đoạn mạch có cường độ biến đổi điều hoà theo thời gian được mô tả bởi đồ thị ở hình dưới đây (tr. 130: biên độ 4 A; cực đại tại t = 0,25·10⁻² s; cực tiểu tại t = 1,25·10⁻² s; cực đại kế tiếp tại t = 2,25·10⁻² s).', [
    'Trong 1 s, dòng điện đổi chiều 100 lần.',
    'Cường độ dòng điện cực đại có giá trị I₀ = −4 A.',
    'Biểu thức cường độ dòng điện là i = 4cos(100πt − π/6) (A).',
    'Độ lớn cường độ dòng điện tức thời bằng cường độ dòng điện hiệu dụng lần thứ 2025 tại thời điểm t = 10,124 s.',
  ]],
  [8, 130, T6, 'Một máy phát điện xoay chiều được sử dụng để cấp điện cho hộ gia đình sử dụng. Biết rằng dòng điện xoay chiều cung cấp có biểu thức i = 5√2cos(100πt) trong đó i tính bằng ampe, t tính bằng giây.', [
    'Tần số của dòng điện là f = 0,02 Hz.',
    'Thời điểm ban đầu dòng điện có độ lớn 5 A.',
    'Thời gian ngắn nhất để cường độ dòng điện giảm từ 5√2 (A) về 0 (A) là t = 0,005 s.',
    'Trong một chu kì, khoảng thời gian để cường độ dòng điện có độ lớn không vượt quá 5 (A) là 0,01 s.',
  ]],
  [9, 130, T6, 'Một đoạn mạch điện xoay chiều chỉ có điện trở thuần với giá trị 200 Ω. Đặt hiệu điện thế u = 100√2cos(100πt) V vào hai đầu đoạn mạch trên thì:', [
    'Hiệu điện thế đặt vào hai đầu đoạn mạch có giá trị hiệu dụng bằng 100 V.',
    'Dòng điện chạy trong mạch có tần số 50 Hz.',
    'Công suất toả nhiệt trên điện trở bằng 50 W.',
    'Dòng điện chạy trong mạch có giá trị hiệu dụng bằng √2/2 A.',
  ]],
  [10, 131, T6, 'Rôtato của một máy phát điện xoay chiều gồm N vòng dây, mỗi vòng có diện tích S, điện trở của rôtato là r. Rôtato quay trong từ trường của stato có độ lớn cảm ứng từ là B với tần số không đổi f. Phát biểu nào sau đây đúng, phát biểu nào sai?', [
    'Suất điện động cảm ứng trên khung dây do máy phát ra có tần số là 2f.',
    'Suất điện động cảm ứng trên khung dây do máy phát ra có độ lớn cực đại là E₀ = ωNBS.',
    'Bỏ qua điện trở mạch ngoài, cường độ dòng điện do máy phát ra có độ lớn cực đại là I₀ = ωNBS/r.',
    'Nếu mạch ngoài có điện trở R cường độ dòng điện do máy phát ra có độ lớn cực đại là I₀ = ωNBS/(R + r).',
  ]],
];

const TLN_DEFS: TlnDef[] = [
  [1, 131, T7, 'Xét dòng điện xoay chiều đi qua đoạn mạch chỉ chứa điện trở R. Đồ thị điện áp – thời gian (biên độ 200 V, chu kì 0,02 s) và cường độ dòng điện – thời gian (biên độ √2 A, chu kì 0,02 s, cùng pha với u) được mô tả trong hình (tr. 131).\na) Xác định giá trị cực đại, giá trị hiệu dụng, chu kì và tần số của cường độ dòng điện và điện áp.\nb) Nhận xét về pha dao động của cường độ dòng điện và điện áp.'],
  [2, 132, T7, 'Đặt điện áp xoay chiều có biểu thức u = 220√2cos(100πt) (V) vào một đoạn mạch chứa các linh kiện điện tử. Biểu thức cường độ dòng điện i = 5cos(100πt + π/12) (A). Tính độ lệch pha giữa điện áp và cường độ dòng điện.'],
  [3, 132, T7, 'Cường độ dòng điện xoay chiều qua một đoạn mạch có biểu thức i = cos(20πt + π/6) (mA). Hãy xác định cường độ dòng điện tại thời điểm ban đầu.'],
  [4, 132, T7, 'Một khung dây dẫn có diện tích 50 cm² gồm 500 vòng dây quay đều với tốc độ 2000 (vòng/phút) trong một từ trường đều B⃗ có phương vuông góc với trục quay của khung và có độ lớn cảm ứng từ 0,02 T. Giá trị cực đại của suất điện động cảm ứng trong khung dây là bao nhiêu?'],
  [5, 133, T7, 'Cường độ dòng điện xoay chiều qua một đoạn mạch có biểu thức i = 3cos(ωt) (A), trong đó t được đo bằng s. Biết rằng trong thời gian 0,1 s thì dòng điện tăng từ giá trị 0 A đến 3 A. Hãy tính tần số góc của dòng điện xoay chiều qua đoạn mạch.'],
  [6, 133, T7, 'Rotato của một máy phát điện xoay chiều gồm tám vòng dây, mỗi vòng có diện tích S = 0,09 m², điện trở của rotato là 6,0 Ω. Rotato quay trong từ trường của stato có độ lớn cảm ứng từ là 0,500 T với tần số không đổi 50,0 Hz. Xác định Đúng/Sai cho các nhận định sau:\na) Tần số góc là 377 rad/s.\nb) Suất điện động cực đại do máy phát ra là 123 V.\nc) Bỏ qua điện trở mạch ngoài, cường độ dòng điện cực đại là 20,5 A.\nd) Nếu mạch ngoài có điện trở 6,0 Ω, cường độ dòng điện cực đại là 15,5 A.'],
  [7, 133, T7, 'Một khung dây dẫn phẳng có diện tích S = 20 cm², có N = 100 vòng dây, quay đều với tốc độ 50 vòng/giây quanh một trục vuông góc với các đường sức của một từ trường đều có cảm ứng từ B = 0,1 T. Chọn gốc thời gian t = 0 là lúc vectơ pháp tuyến n⃗ của diện tích S của khung dây cùng chiều với vectơ cảm ứng từ B⃗ và chiều dương là chiều quay của khung dây.\na) Viết biểu thức xác định từ thông qua khung dây.\nb) Viết biểu thức xác định suất điện động xuất hiện trong khung dây.'],
  [8, 134, T7, 'Công suất 4,4 kW được truyền đến nơi tiêu thụ bằng đường dây có điện trở 5 Ω. Công suất hao phí trên đường dây truyền tải là bao nhiêu W (hoặc kW) khi điện áp ở đầu đường dây truyền đi là 220 V?'],
  [9, 134, T7, 'Một máy phát điện xoay chiều có khung dây phẳng gồm 50 vòng dây, mỗi vòng dây có diện tích 2,0 cm². Khung dây quay trong một từ trường đều có độ lớn cảm ứng từ là 0,01 T và hướng vuông góc với trục quay, tốc độ quay ổn định là 20 vòng/giây. Suất điện động cảm ứng cực đại là bao nhiêu mV? (viết kết quả gồm hai chữ số).'],
  [10, 134, T7, 'Rotato của một máy phát điện xoay chiều là khung dây dẫn hình vuông với cạnh 25 cm quay 40,0 vòng trong một giây. Từ trường của stato có độ lớn B = 0,5 T.\na) Biên độ của suất điện động của máy là bao nhiêu Volt (Viết kết quả làm tròn đến hai chữ số sau dấu phẩy thập phân)?\nb) Biết điện trở của máy là 4,00 Ω. Biên độ của dòng điện do máy phát ra là bao nhiêu ampe (viết kết quả làm tròn đến hai chữ số sau dấu phẩy thập phân)?'],
  [11, 135, T7, 'Từ thông gửi qua một khung dây có biểu thức: Φ = 2√2cos(300t) (mWb). Suất điện động hiệu dụng xuất hiện trong khung dây có độ lớn bao nhiêu mV?'],
  [12, 135, T7, 'Một điện áp xoay chiều được đặt vào hai đầu của một điện trở có giá trị 100 Ω. Nhiệt lượng mà điện trở toả ra trong 5 phút là 3600 J. Điện áp cực đại có giá trị là bao nhiêu?'],
  [13, 136, T7, 'Cho một dòng điện xoay chiều i = 4√2cos(100πt + π/4) (A) đi qua một vật dẫn có điện trở không đổi R = 1200 Ω. Nhiệt lượng toả ra bởi dòng điện trên vật dẫn trong thời gian 15 phút là bao nhiêu MJ? (Kết quả làm tròn đến hai chữ số thập phân.)'],
  [14, 136, T7, 'Một bếp điện có điện trở R khi được mắc vào một điện áp xoay chiều có cường độ dòng điện cực đại là 6,4 A thì có công suất tỏa nhiệt trung bình của bếp là 1000 W. Giá trị điện trở của bếp điện là bao nhiêu?'],
  [15, 136, T7, 'Một khung dây dẫn có diện tích 50 cm² gồm 500 vòng dây quay đều với tốc độ 2000 vòng/phút trong một từ trường đều B⃗ có phương vuông góc với trục quay của khung và có độ lớn cảm ứng từ 0,02 T. Xem khung dây như một điện trở thuần có điện trở 50 Ω. Hãy tính nhiệt lượng toả ra trên khung dây trong 10 phút.'],
  [16, 137, T7, 'Một dòng điện có biểu thức i = 2cos(100t − π/2) (A) (t tính bằng s). Trong khoảng thời gian kể từ thời điểm ban đầu (t = 0) đến thời điểm t = π/200 (s), điện lượng chuyển qua tiết diện thẳng của dây dẫn là bao nhiêu C? (kết quả làm tròn đến một chữ số có nghĩa)'],
  [17, 137, T7, 'Cường độ dòng điện xoay chiều qua một đoạn mạch có biểu thức i = I₀cos(100πt + φ). Trong một giây dòng điện có độ lớn bằng không bao nhiêu lần?'],
  [18, 137, T7, 'Cường độ dòng điện xoay chiều qua một đoạn mạch có biểu thức i = 4cos(ωt) (A). Biết rằng trong thời gian 0,01 s, dòng điện giảm từ giá trị 0 A đến −4 A. Tần số của dòng điện xoay chiều là bao nhiêu Hz?'],
  [19, 138, T7, 'Đặt điện áp xoay chiều có giá trị hiệu dụng 120 V tần số 60 Hz vào hai đầu một bóng đèn huỳnh quang. Biết rằng đèn chỉ sáng lên khi điện áp đặt vào đèn không nhỏ hơn 60√2 V. Trong ba chu kỳ, đèn sáng được bao nhiêu giây?'],
];

export const BAI17_QUESTIONS: WorkbookQuestion[] = [
  ...TN_DEFS.map(makeTn),
  ...DS_DEFS.map(makeDs),
  ...TLN_DEFS.map(makeTln),
];
