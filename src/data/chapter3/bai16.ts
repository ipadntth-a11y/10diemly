import type { WorkbookQuestion } from '../../types';

const LESSON = 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ';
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
    id: `B16-TN-${String(num).padStart(3, '0')}`,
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
    id: `B16-DS-${String(num).padStart(3, '0')}`,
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
    id: `B16-TLN-${String(num).padStart(3, '0')}`,
    type: 'TLN',
    page,
    topic,
    prompt,
    answerKey: 'PENDING',
    points: 0.5,
  };
}

const T1 = '2.1. Từ thông – Cảm ứng điện từ';
const T2 = '2.1. Bài tập tính toán Từ thông & Cảm ứng điện từ';
const T3 = '2.2. Bài toán đồ thị trong cảm ứng điện từ';
const T4 = '2.3. Trắc nghiệm Đúng – Sai Từ thông & Cảm ứng điện từ';
const T5 = '1.1. Từ thông – Cảm ứng điện từ';
const T6 = '1.2. Bài toán đồ thị trong cảm ứng điện từ';
const T7 = '1.3. Thanh kim loại chuyển động trong từ trường';

const TN_DEFS: TnDef[] = [
  [1, 73, T1, 'Nội dung nào sau đây là không đúng?', [
    'A. Khi đặt một diện tích S vuông góc với các đường sức từ, nếu S càng lớn thì độ lớn của từ thông gửi qua diện tích S càng lớn.',
    'B. Đơn vị của từ thông là weber (Wb): 1 Wb = 1 T·m².',
    'C. Độ lớn của từ thông qua diện tích S xác định độ lớn của suất điện động cảm ứng.',
    'D. Từ thông là đại lượng vô hướng, có thể dương, âm hoặc bằng 0.',
  ]],
  [2, 73, T1, 'Đơn vị của từ thông là', [
    'A. vebe (Wb).',
    'B. henry (H).',
    'C. tesla (T).',
    'D. vôn (V).',
  ]],
  [3, 73, T1, 'Cho một khung dây có diện tích S đặt trong từ trường đều cảm ứng từ B, α là góc hợp bởi vectơ cảm ứng từ và pháp tuyến của mặt phẳng khung dây. Công thức tính từ thông qua S là', [
    'A. Φ = B·S·sinα',
    'B. Φ = B·S·cosα',
    'C. Φ = B·S·tanα',
    'D. Φ = B·S',
  ]],
  [4, 73, T1, 'Phát biểu nào sau đây về từ thông là không đúng?', [
    'A. Từ thông là đại lượng vectơ, được xác định bằng số đường sức từ xuyên qua tiết diện của cuộn dây.',
    'B. Từ thông là đại lượng vô hướng, được sử dụng để diễn tả số đường sức từ xuyên qua diện tích S nào đó.',
    'C. Đơn vị của từ thông là vêbe, kí hiệu là Wb.',
    'D. Từ thông qua diện tích S nào đó bằng không khi vectơ pháp tuyến của diện tích S vuông góc với vectơ cảm ứng từ của từ trường.',
  ]],
  [5, 73, T1, 'Chọn câu sai. Từ thông qua mặt S đặt trong từ trường phụ thuộc vào độ', [
    'A. nghiêng của mặt S so với vectơ cảm ứng từ.',
    'B. lớn của chu vi của đường giới hạn mặt S.',
    'C. lớn của vectơ cảm ứng từ.',
    'D. lớn của diện tích mặt S.',
  ]],
  [6, 74, T1, 'Chọn câu sai.', [
    'A. Khi đặt diện tích S vuông góc với các đường sức từ, nếu S càng lớn thì từ thông có độ lớn càng lớn.',
    'B. Đơn vị của từ thông là vêbe (Wb).',
    'C. Giá trị của từ thông qua diện tích S cho biết cảm ứng từ của từ trường lớn hay bé.',
    'D. Từ thông là đại lượng vô hướng, có thể dương, âm hoặc bằng 0.',
  ]],
  [7, 74, T1, 'Từ thông qua diện tích S không phụ thuộc yếu tố nào sau đây?', [
    'A. Độ lớn cảm ứng từ.',
    'B. Diện tích đang xét.',
    'C. Nhiệt độ môi trường.',
    'D. Góc tạo bởi pháp tuyến và vectơ cảm ứng từ.',
  ]],
  [8, 74, T1, 'Một vòng dây kín có diện tích S đặt trong một từ trường đều sao cho mặt phẳng vòng dây song song với các đường sức từ. Góc hợp bởi vectơ cảm ứng từ B⃗ của từ trường và vectơ pháp tuyến n⃗ của mặt phẳng vòng dây bằng', [
    'A. 90°',
    'B. 0°',
    'C. 45°',
    'D. 60°',
  ]],
  [9, 74, T1, 'Trong các hình vẽ sau, từ thông gửi qua diện tích khung dây dẫn có giá trị lớn nhất? (Xem hình tr. 74)', [
    'A. Hình A.',
    'B. Hình B.',
    'C. Hình C.',
    'D. Hình D.',
  ]],
  [10, 74, T1, 'Câu nào dưới đây nói về từ thông là không đúng?', [
    'A. Từ thông qua mặt S là đại lượng xác định theo công thức Φ = B·S·cosα, với α là góc tạo bởi cảm ứng từ B⃗ và pháp tuyến dương n⃗ của mặt S.',
    'B. Từ thông là một đại lượng vô hướng, có thể dương, âm hoặc bằng không.',
    'C. Từ thông qua mặt S chỉ phụ thuộc diện tích của mặt S, không phụ thuộc góc nghiêng của mặt đó so với hướng của các đường sức từ.',
    'D. Từ thông qua mặt S được đo bằng đơn vị vêbe (Wb): 1 Wb = 1 T·m², và có giá trị lớn nhất khi mặt này vuông góc với các đường sức từ.',
  ]],
  [11, 75, T1, 'Khung dây dẫn hình tròn, bán kính R, có cường độ dòng điện chạy qua là I, gây ra cảm ứng từ tại tâm có độ lớn B. Biểu thức nào dưới đây biểu diễn một đại lượng có đơn vị là vêbe (Wb)?', [
    'A. B/(πR²).',
    'B. I/(πR)².',
    'C. πR²/B.',
    'D. πR²B.',
  ]],
  [12, 75, T1, 'Một khung dây phẳng gồm N vòng dây, tiết diện hình tròn có bán kính r. Khung dây được đặt trong một từ trường đều có vectơ cảm ứng B⃗ vuông góc với mặt phẳng tiết diện của nó. Từ thông qua khung dây được xác định bởi biểu thức nào sau đây?', [
    'A. NBπr².',
    'B. (1/2)NBπr².',
    'C. Bπr².',
    'D. (1/2)Bπr².',
  ]],
  [13, 75, T1, 'Mạch kín (C) phẳng, không biến dạng trong từ trường đều. Hỏi trường hợp nào dưới đây, từ thông qua mạch biến thiên?', [
    'A. (C) chuyển động tịnh tiến.',
    'B. (C) chuyển động quay xung quanh một trục cố định vuông góc với mặt phẳng chứa mạch.',
    'C. (C) chuyển động trong một mặt phẳng vuông góc với từ trường.',
    'D. (C) quay xung quanh trục cố định nằm trong mặt phẳng chứa mạch và trục này không song song với đường sức từ.',
  ]],
  [14, 75, T1, 'Cách nào sau đây không làm cho từ thông qua tiết diện vòng dây dẫn kín biến thiên?', [
    'A. Quay vòng dây cắt ngang các đường cảm ứng từ của nam châm vĩnh cửu.',
    'B. Dịch chuyển nam châm sao cho các đường sức từ dịch chuyển song song với mặt phẳng khung dây.',
    'C. Đặt mặt phẳng cuộn dây cạnh nam châm điện xoay chiều.',
    'D. Cho nam châm vĩnh cửu rơi qua lòng cuộn dây.',
  ]],
  [15, 75, T1, 'Mạch kín tròn (C) nằm trong cùng mặt phẳng P với dòng điện thẳng I. Hỏi trường hợp nào dưới đây, từ thông qua (C) biến thiên? (Xem hình tr. 75)', [
    'A. (C) dịch chuyển trong mặt phẳng P lại gần I hoặc ra xa I.',
    'B. (C) dịch chuyển trong mặt phẳng P với vận tốc song song với dòng I.',
    'C. (C) cố định, dây dẫn thẳng mang dòng I chuyển động tịnh tiến dọc theo chính nó.',
    'D. (C) quay xung quanh dòng điện thẳng I.',
  ]],
  [16, 76, T1, 'Xét một vòng kim loại đang chuyển động đều từ A đến E như hình. Trong quá trình chuyển động, vòng đi vào vùng từ trường đều có các đường sức từ vuông góc với mặt phẳng vòng dây. Trong quá trình chuyển động, số lượng đường sức từ xuyên qua vòng kim loại này giảm dần trong giai đoạn nào? (Xem hình tr. 76)', [
    'A. Từ A đến B.',
    'B. Từ B đến C.',
    'C. Từ C đến D.',
    'D. Từ D đến E.',
  ]],
  [17, 76, T1, 'Xét một nam châm được treo trên giá treo như hình. Bên dưới có một cuộn dây dẫn kín. Trong quá trình thả cho nam châm dao động số lượng đường sức từ xuyên qua cuộn dây tăng dần trong giai đoạn nào? (Xem hình tr. 76)', [
    'A. Từ M đến N.',
    'B. Từ O đến N.',
    'C. Từ M đến O.',
    'D. Từ O đến M.',
  ]],
  [18, 76, T1, 'Trong một mạch kín dòng điện cảm ứng xuất hiện khi', [
    'A. trong mạch có một nguồn điện.',
    'B. mạch điện được đặt trong một từ trường đều.',
    'C. mạch điện được đặt trong một từ trường không đều.',
    'D. từ thông qua mạch điện biến thiên theo thời gian.',
  ]],
  [19, 76, T1, 'Chọn câu sai. Dòng điện cảm ứng là dòng điện', [
    'A. xuất hiện trong một mạch kín khi từ thông qua mạch kín đó biến thiên.',
    'B. có chiều và cường độ không phụ thuộc chiều và tốc độ biến thiên của từ thông qua mạch kín.',
    'C. chỉ tồn tại trong mạch kín trong thời gian từ thông qua mạch kín đó biến thiên.',
    'D. có chiều phụ thuộc chiều biến thiên từ thông qua mạch kín.',
  ]],
  [20, 77, T1, 'Phát biểu nào sau đây nói đến hiện tượng cảm ứng điện từ?', [
    'A. Sự tạo ra suất điện động qua một dây dẫn khi không có chuyển động tương đối giữa dây dẫn và từ trường.',
    'B. Sự tạo ra suất điện động qua một dây dẫn khi có chuyển động tương đối giữa dây dẫn và dòng điện cảm ứng.',
    'C. Sự tạo ra suất điện động qua một dây dẫn khi không có chuyển động tương đối giữa dây dẫn và dòng điện cảm ứng.',
    'D. Sự tạo ra suất điện động qua một dây dẫn khi có chuyển động tương đối giữa dây dẫn và từ trường.',
  ]],
  [21, 77, T1, 'Phát biểu nào sau đây là đúng khi nói về hiện tượng cảm ứng điện từ?', [
    'A. Hiện tượng cảm ứng điện từ chỉ tồn tại trong khoảng thời gian có từ thông biến thiên.',
    'B. Khi có từ thông biến thiên qua cuộn dây dẫn thì luôn có dòng điện cảm ứng xuất hiện trong cuộn dây, ngay cả khi cuộn dây không kín.',
    'C. Hiện tượng cảm ứng điện từ không xảy ra trong khối vật dẫn, kể cả khi có từ thông biến thiên qua khối vật dẫn đó.',
    'D. Dòng điện cảm ứng chạy trong cuộn dây dẫn kín không gây ra tác dụng nhiệt đối với cuộn dây.',
  ]],
  [22, 77, T1, 'Trong các phát biểu sau, phát biểu nào là đúng? (1) Độ lớn từ thông qua một mạch kín càng lớn khi số lượng đường sức từ xuyên qua mạch kín này càng nhỏ. (2) Đơn vị của từ thông là tesla (T). (3) Khi từ thông qua mặt giới hạn bởi một khung dây dẫn kín biến thiên theo thời gian thì trong khung dây xuất hiện dòng điện cảm ứng. (4) Trong hiện tượng cảm ứng điện từ, dòng điện cảm ứng sinh ra trong một khung dây dẫn kín có tác dụng chống lại sự biến thiên từ thông qua chính khung dây đó.', [
    'A. (1), (2).',
    'B. (2), (3).',
    'C. (3), (4).',
    'D. (1), (4).',
  ]],
  [23, 77, T1, 'Trong hiện tượng cảm ứng điện từ, suất điện động cảm ứng sinh ra do sự biến thiên của từ thông theo thời gian được xác định bằng biểu thức', [
    'A. e = −N·(ΔΦ/Δt).',
    'B. e = N·(ΔΦ/Δt).',
    'C. e = −N·ΔΦ·Δt.',
    'D. e = N·ΔΦ·Δt.',
  ]],
  [24, 77, T1, 'Chọn câu sai. Định luật Len-xơ là định luật', [
    'A. cho phép xác định chiều của dòng điện cảm ứng trong mạch kín.',
    'B. khẳng định dòng điện cảm ứng xuất hiện trong mạch kín có chiều sao cho từ trường cảm ứng có tác dụng chống lại sự biến thiên của từ thông ban đầu qua mạch kín.',
    'C. khẳng định dòng điện cảm ứng xuất hiện khi từ thông qua mạch kín biến thiên do kết quả của một chuyển động nào đó thì từ trường cảm ứng có tác dụng chống lại chuyển động này.',
    'D. cho phép xác định lượng nhiệt toả ra trong vật dẫn có dòng điện chạy qua.',
  ]],
  [25, 78, T1, 'Một mạch kín (C) phẳng không biến dạng đặt vuông góc với từ trường đều, trong trường hợp nào thì trong mạch xuất hiện dòng điện cảm ứng?', [
    'A. Mạch chuyển động tịnh tiến.',
    'B. Mạch quay xung quanh trục vuông góc với mặt phẳng (C).',
    'C. Mạch chuyển động trong mặt phẳng vuông góc với từ trường.',
    'D. Mạch quay quanh trục nằm trong mặt phẳng (C).',
  ]],
  [26, 78, T1, 'Cho một nam châm thẳng rơi theo phương thẳng đứng qua tâm O của vòng dây dẫn tròn nằm ngang như hình vẽ. Trong quá trình nam châm rơi, vòng dây xuất hiện dòng điện cảm ứng có chiều (Xem hình tr. 78)', [
    'A. là chiều dương quy ước trên hình.',
    'B. ngược với chiều dương quy ước trên hình.',
    'C. ngược với chiều dương quy ước khi nam châm ở phía trên vòng dây và chiều ngược lại khi nam châm ở phía dưới.',
    'D. là chiều dương quy ước khi nam châm ở phía trên vòng dây và chiều ngược lại khi nam châm ở phía dưới.',
  ]],
  [27, 78, T1, 'Chiều dòng điện cảm ứng trong vòng dây đúng là (Xem hình tr. 78)', [
    'A. Hình 1 và Hình 2.',
    'B. Hình 1 và Hình 3.',
    'C. Hình 2 và Hình 4.',
    'D. Hình 4 và Hình 3.',
  ]],
  [28, 78, T1, 'Hình vẽ nào sau đây xác định đúng chiều dòng điện cảm ứng khi cho vòng dây dịch chuyển lại gần hoặc ra xa nam châm? (Xem hình tr. 78)', [
    'A. Hình A.',
    'B. Hình B.',
    'C. Hình C.',
    'D. Hình D.',
  ]],
  [29, 79, T1, 'Hình nào sau đây xác định đúng chiều dòng điện cảm ứng khi cho nam châm và vòng dây cùng rơi tự do thẳng đứng đồng thời cùng lúc. (Xem hình tr. 79)', [
    'A. Hình A.',
    'B. Hình B.',
    'C. Hình C.',
    'D. Hình D.',
  ]],
  [30, 79, T1, 'Đặt một nam châm trước cuộn dây, trong trường hợp nào dưới đây, không xuất hiện dòng điện cảm ứng', [
    'A. Cho nam châm tịnh tiến dọc theo trục QP',
    'B. Cho cuộn dây quay xung quanh trục AB',
    'C. Cho nam châm quay quanh trục QP',
    'D. Cho cuộn dây tịnh tiến dọc trục PQ',
  ]],
  [31, 79, T1, 'Cho sơ đồ thí nghiệm như hình vẽ, cuộn dây dẫn kín được mắc với một kim điện kế. Nhận định nào sau đây sai? (Xem hình tr. 79)', [
    'A. Kim điện kế bị lệch trong khoảng thời gian đóng, ngắt khoá K',
    'B. Đóng khoá K, ta thấy kim điện kế bị lệch sau đó trở về vạch số 0',
    'C. Di chuyển con chạy biến trở, kim điện kế bị lệch',
    'D. Tăng điện trở càng lớn, kim điện kế lệch càng nhiều.',
  ]],
  [32, 80, T1, 'Một vòng dây dẫn kín, tròn, phẳng không biến dạng (C), một nam châm thẳng đặt song song với trục vòng dây. Nếu cho (C) quay đều theo chiều như hình vẽ thì (Xem hình tr. 80)', [
    'A. không có dòng điện cảm ứng.',
    'B. có dòng điện cảm ứng chạy theo chiều dương.',
    'C. có dòng điện cảm ứng chạy theo chiều âm.',
    'D. có dòng điện cảm ứng chạy theo chiều dương hoặc chiều âm',
  ]],
  [33, 80, T1, 'Một vòng dây dẫn kín, tròn, phẳng không biến dạng (C), một nam châm thẳng đặt song song với trục MN và chọn chiều dương trên (C) như hình vẽ. Nếu cho nam châm quay đều theo trục PQ thì trong (C) (Xem hình tr. 80)', [
    'A. không có dòng điện cảm ứng.',
    'B. có dòng điện cảm ứng chạy theo chiều dương.',
    'C. có dòng điện cảm ứng chạy theo chiều âm.',
    'D. có dòng điện cảm ứng chạy theo chiều dương hoặc chiều âm.',
  ]],
  [34, 80, T1, 'Đặt một thanh nam châm thẳng ở gần một khung dây kín, phẳng ABCD, song song với mặt phẳng Oxz, nam châm song song với trục Oy như hình vẽ. Đưa nam châm từ xa lại gần khung dây theo chiều dương của trục Oy thì (Xem hình tr. 80)', [
    'A. chiều của dòng điện cảm ứng xuất hiện trong khung dây là ABCD.',
    'B. chiều của dòng điện cảm ứng xuất hiện trong khung dây là ADCB.',
    'C. trong khung dây không có dòng điện cảm ứng.',
    'D. dòng điện cảm ứng luôn được duy trì cho dù nam châm không còn chuyển động.',
  ]],
  [35, 80, T1, 'Một khung dây dẫn tròn, nhẹ, được treo bằng sợi dây mềm, đường thẳng x\'x trùng với trục của khung dây, một nam châm thẳng đặt dọc theo trục x\'x, cực Bắc của nam châm gần khung dây như hình vẽ. Tịnh tiến nam châm (Xem hình tr. 80)', [
    'A. lại gần khung dây thì thấy khung dây chuyển động theo chiều dương trục x’x.',
    'B. lại gần khung dây thì thấy khung dây chuyển động theo chiều âm trục x’x.',
    'C. ra xa khung dây thì thấy khung dây chuyển động theo chiều âm trục x’x.',
    'D. thì chúng luôn đẩy khung dây.',
  ]],
  [36, 81, T1, 'Một vòng dây dẫn hình tròn nhỏ được treo lơ lửng bởi một sợi dây cách điện. Một vòng dây dẫn khác đồng trục với vòng dây nhỏ, mang dòng điện I, dịch chuyển đến gần vòng dây nhỏ như hình bên. Vòng dây nhỏ sẽ (Xem hình tr. 81)', [
    'A. bị hút về phía vòng dây lớn.',
    'B. bị đẩy bởi vòng dây lớn.',
    'C. không chịu tác dụng của lực nào.',
    'D. đứng yên.',
  ]],
  [37, 81, T1, 'Một khung dây dẫn rất nhẹ được treo bằng sợi dây mềm, đường thẳng x\'x trùng với trục của khung dây. Khung dây được đặt gần một nam châm điện, trục nam châm điện trùng với trục x’x. Khi cho con chạy của biến trở dịch chuyển từ M đến N thì (Xem hình tr. 81)', [
    'A. trong khung dây không có dòng điện cảm ứng.',
    'B. trong khung dây xuất hiện dòng điện cảm ứng có chiều ABCD.',
    'C. khung dây bị đẩy ra xa nam châm.',
    'D. khung dây bị hút lại gần nam châm.',
  ]],
  [38, 81, T1, 'Cho một ống dây quấn trên lõi thép có dòng điện chạy qua đặt gần một khung dây kín ABCD như hình vẽ. Cường độ dòng điện trong ống dây có thể thay đổi được nhờ biến trở có con chạy R. Nếu dịch chuyển con chạy của biến trở từ N về phía M thì (Xem hình tr. 81)', [
    'A. chiều của dòng điện cảm ứng xuất hiện trong khung dây là ABCD.',
    'B. chiều của dòng điện cảm ứng xuất hiện trong khung dây là ADCB.',
    'C. trong khung dây không có dòng điện cảm ứng.',
    'D. dòng điện cảm ứng trong khung dây luôn được duy trì cho dù con chạy dừng lại.',
  ]],
  [39, 81, T1, 'Một học sinh tịnh tiến một nam châm đến gần một cuộn dây dẫn như hình bên. Cuộn dây được nối với một ampe kế nhạy. Thay đổi nào sau đây không làm tăng số chỉ của ampe kế', [
    'A. Tăng số vòng của cuộn dây',
    'B. Tăng điện trở của ampe kế',
    'C. Tăng tốc độ dịch chuyển của nam châm',
    'D. Sử dụng nam châm có từ trường mạnh hơn',
  ]],
  [40, 82, T1, 'Một học sinh tiến hành thí nghiệm khảo sát hiện tượng cảm ứng điện từ theo bốn phương án như hình bên dưới. Cuộn dây được nối với một ampe kế nhạy. Hình nào dưới đây không làm tăng số chỉ của ampe kế (Xem hình tr. 82)', [
    'A. Hình a.',
    'B. Hình b.',
    'C. Hình c.',
    'D. Hình d.',
  ]],
  [41, 82, T2, 'Một vòng dây phẳng giới hạn diện tích S = 5 cm² đặt trong từ trường đều cảm ứng từ B = 0,1 T. Mặt phẳng vòng dây làm thành với từ trường một góc α = 30°. Tính từ thông qua S.', [
    'A. 3·10⁻⁴ Wb.',
    'B. 3·10⁻⁵ Wb.',
    'C. 4,5·10⁻⁵ Wb.',
    'D. 2,5·10⁻⁵ Wb',
  ]],
  [42, 82, T2, 'Một khung dây hình tròn đặt trong từ trường đều có cảm ứng từ B = 0,06 T sao cho mặt phẳng khung dây vuông góc với các đường sức từ. Từ thông qua khung dây là 1,2·10⁻⁵ Wb. Bán kính vòng dây gần giá trị nào nhất sau đây?', [
    'A. 12 mm.',
    'B. 6 mm.',
    'C. 7 mm.',
    'D. 8 mm.',
  ]],
  [43, 82, T2, 'Một khung dây phẳng giới hạn diện tích S = 5 cm² gồm 20 vòng dây đặt trong từ trường đều có cảm ứng từ B = 0,1 T sao cho mặt phẳng khung dây hợp với vectơ cảm ứng từ một góc 60°. Tính từ thông qua diện tích giới hạn bởi khung dây.', [
    'A. 8,66·10⁻⁴ Wb.',
    'B. 5·10⁻⁴ Wb.',
    'C. 4,5·10⁻⁵ Wb.',
    'D. 2,5·10⁻⁵ Wb.',
  ]],
  [44, 82, T2, 'Một khung dây hình vuông cạnh 5 cm đặt trong từ trường đều có cảm ứng từ B = 8·10⁻⁴ T. Từ thông qua hình vuông đó bằng 10⁻⁶ Wb. Tính góc hợp giữa vectơ cảm ứng từ và vectơ pháp tuyến của hình vuông đó.', [
    'A. α = 0°.',
    'B. α = 30°.',
    'C. α = 60°.',
    'D. α = 90°.',
  ]],
  [45, 83, T2, 'Một khung dây hình tam giác có cạnh dài 10 cm, đường cao của nó là 8 cm. Cả khung dây được đưa vào một từ trường đều, sao cho các đường sức vuông góc với khung dây, từ thông xuyên qua khung dây là 40 μWb. Tìm độ lớn cảm ứng từ.', [
    'A. 0,01 T.',
    'B. 0,1 T.',
    'C. 10⁻⁴ T.',
    'D. 10⁻³ T.',
  ]],
  [46, 83, T2, 'Một khung dây hình chữ nhật kích thước 3 cm × 4 cm đặt trong từ trường đều có cảm ứng từ B = 5·10⁻⁴ T. Vectơ cảm ứng từ hợp với mặt phẳng khung một góc 30°. Từ thông qua khung dây đó là', [
    'A. 1,5√3·10⁻⁷ Wb.',
    'B. 1,5·10⁻⁷ Wb.',
    'C. 3·10⁻⁷ Wb.',
    'D. 2·10⁻⁷ Wb.',
  ]],
  [47, 83, T2, 'Một hình vuông cạnh 5 cm, đặt trong từ trường đều có cảm ứng từ B = 4·10⁻⁴ T. Từ thông qua diện tích hình vuông đó bằng 10⁻⁶ Wb. Góc hợp giữa vectơ cảm ứng từ và vectơ pháp tuyến của hình vuông đó là', [
    'A. α = 0°.',
    'B. α = 30°.',
    'C. α = 60°.',
    'D. α = 90°.',
  ]],
  [48, 83, T2, 'Từ thông qua một khung dây dẫn tăng đều từ 0,06 Wb đến 1,6 Wb trong thời gian 0,1 s. Suất điện động cảm ứng xuất hiện trong khung có độ lớn bằng', [
    'A. 6 V.',
    'B. 16 V.',
    'C. 10 V.',
    'D. 22 V.',
  ]],
  [49, 83, T2, 'Một vòng dây dẫn kín, phẳng được đặt trong từ trường đều. Trong khoảng thời gian 0,04 s, từ thông qua vòng dây giảm đều từ giá trị 6·10⁻³ Wb về 0 thì suất điện động cảm ứng xuất hiện trong vòng dây có độ lớn là', [
    'A. 0,12 V.',
    'B. 0,15 V.',
    'C. 0,30 V.',
    'D. 0,24 V.',
  ]],
  [50, 83, T2, 'Một vòng dây dẫn kín, phẳng được đặt trong từ trường đều. Trong khoảng thời gian 0,04 s, từ thông qua vòng dây giảm đều từ giá trị 6·10⁻³ Wb về 0 thì suất điện động cảm ứng xuất hiện trong vòng dây có độ lớn là', [
    'A. 0,12 V.',
    'B. 0,15 V.',
    'C. 0,30 V.',
    'D. 0,24 V.',
  ]],
  [51, 83, T2, 'Cuộn dây có N = 100 vòng, mỗi vòng có diện tích S = 300 cm². Đặt trong từ trường đều có cảm ứng từ B = 0,2 T sao cho trục của cuộn dây song song với các đường sức từ. Quay đều cuộn dây để sau Δt = 0,5 s trục của nó vuông góc với các đường sức từ thì suất điện động cảm ứng trong cuộn dây có độ lớn là', [
    'A. 0,6 V.',
    'B. 1,2 V.',
    'C. 3,6 V.',
    'D. 4,8 V.',
  ]],
  [52, 84, T2, 'Một vòng dây dẫn hình vuông, cạnh a = 10 cm, đặt cố định trong một từ trường đều có vectơ cảm ứng từ vuông góc với mặt khung. Trong khoảng thời gian 0,05 s, cho độ lớn của cảm ứng từ tăng đều từ 0 đến 0,5 T. Xác định độ lớn của suất điện động cảm ứng xuất hiện trong vòng dây.', [
    'A. 100 V.',
    'B. 0,1 V.',
    'C. 1,5 V.',
    'D. 0,15 V.',
  ]],
  [53, 84, T2, 'Một khung dây phẳng diện tích 20 cm², gồm 10 vòng được đặt trong từ trường đều. Vectơ cảm ứng từ làm thành với mặt phẳng khung dây góc 30° và có độ lớn bằng 2·10⁻⁴ T. Người ta làm cho từ trường giảm đều đến 0 trong thời gian 0,01 s thì độ lớn suất điện động cảm ứng xuất hiện trong khung dây trong thời gian từ trường biến đổi là', [
    'A. 200 μV.',
    'B. 180 μV.',
    'C. 160 μV.',
    'D. 80 μV.',
  ]],
  [54, 84, T2, 'Một khung dây dẫn hình chữ nhật có diện tích 200 cm², ban đầu ở vị trí song song với các đường sức từ của một từ trường đều có độ lớn B = 0,01 T. Khung quay đều trong thời gian Δt = 0,04 s đến vị trí vuông góc với các đường sức từ. Độ lớn suất điện động cảm ứng xuất hiện trong khung là', [
    'A. 5 mV.',
    'B. 12 mV.',
    'C. 3,6 V.',
    'D. 4,8 V.',
  ]],
  [55, 84, T2, 'Một khung dây dẫn đặt vuông góc với một từ trường đều, cảm ứng từ B có độ lớn biến đổi theo thời gian. Biết rằng cường độ dòng điện cảm ứng là 0,5 A, điện trở của khung là R = 2 Ω và diện tích của khung là S = 100 cm². Tốc độ biến thiên của cảm ứng từ là', [
    'A. 200 T/s.',
    'B. 180 T/s.',
    'C. 100 T/s.',
    'D. 80 T/s.',
  ]],
  [56, 84, T2, 'Một ống dây hình trụ dài gồm 1000 vòng dây, diện tích mỗi vòng dây S = 100 cm². Ống dây có điện trở R = 16 Ω, hai đầu nối đoản mạch và được đặt trong từ trường đều có vectơ cảm ứng từ song song với trục của ống dây và có độ lớn tăng đều 10⁻² T/s. Công suất tỏa nhiệt của ống dây là', [
    'A. 200 μW.',
    'B. 680 μW.',
    'C. 1000 μW.',
    'D. 625 μW.',
  ]],
  [57, 84, T2, 'Một khung dây gồm 1000 vòng, mỗi vòng có diện tích là 80 cm². Khung dây được đặt trong từ trường đều sao cho vectơ cảm ứng từ vuông góc với vectơ đơn vị pháp tuyến của mặt phẳng vòng dây. Độ lớn cảm ứng từ là 0,8 T. Quay khung dây quanh trục quay vuông góc với vectơ cảm ứng từ thì trong khung dây xuất hiện suất điện động cảm ứng trung bình có độ lớn 6,4 V. Sau khoảng thời gian 1 s tính từ lúc khung dây bắt đầu quay, góc hợp bởi vectơ cảm ứng từ và mặt phẳng khung dây có thể nhận giá trị nào dưới đây?', [
    'A. 90°.',
    'B. 0°.',
    'C. 30°.',
    'D. 45°.',
  ]],
  [58, 85, T3, 'Một khung dây dẫn kín, phẳng diện tích 25 cm² gồm 10 vòng dây đặt trong từ trường đều, mặt phẳng khung vuông góc với các đường cảm ứng từ. Cảm ứng từ biến thiên theo thời gian như đồ thị hình vẽ (từ 2,4 mT tại t = 0 giảm đều về 0 tại t = 0,4 s). Biết điện trở của khung dây bằng 2 Ω. Cường độ dòng điện chạy qua khung dây trong khoảng thời gian từ 0 đến 0,4 s là (Xem đồ thị tr. 85)', [
    'A. 0,75·10⁻⁴ A.',
    'B. 3·10⁻⁴ A.',
    'C. 1,5·10⁻⁴ A.',
    'D. 0,65·10⁻⁴ A.',
  ]],
  [59, 85, T3, 'Một vòng dây kín có diện tích 50 dm² đặt trong từ trường đều sao cho vectơ cảm ứng từ song song và cùng chiều với vectơ đơn vị pháp tuyến của mặt phẳng vòng dây. Độ lớn cảm ứng từ biến thiên theo thời gian như đồ thị trong hình (tăng đều từ 0 tại t = 0 đến 0,5 T tại t = 1,0 s). Độ lớn suất điện động cảm ứng sinh ra trong vòng dây bằng bao nhiêu? (Xem đồ thị tr. 85)', [
    'A. 2,5 V.',
    'B. −5 V.',
    'C. −2,5 V.',
    'D. 5 V.',
  ]],
  [60, 85, T3, 'Một khung dây dẫn kín hình vuông có cạnh dài 10 cm gồm 500 vòng được đặt trong từ trường đều sao cho vectơ đơn vị pháp tuyến của mặt phẳng khung dây cùng phương cùng chiều với vectơ cảm ứng từ. Điện trở suất và tiết diện của dây kim loại có giá trị lần lượt là ρ = 2·10⁻⁸ Ωm và 0,4 mm². Giá trị cảm ứng từ biến thiên theo thời gian như đồ thị trong hình (giảm đều từ 0,5 T tại t = 0 xuống 0,2 T tại t = 1,0 s). Công suất toả nhiệt sinh ra trong khung dây có giá trị bao nhiêu? (Xem đồ thị tr. 85)', [
    'A. 225 mW.',
    'B. 22,5 mW.',
    'C. 0,09 mW.',
    'D. 9 W.',
  ]],
  [61, 85, T3, 'Từ thông Φ qua một khung dây biến đổi theo thời gian được diễn tả bằng đồ thị trên hình vẽ (0 → 0,2 s giảm đều từ 1,2 Wb về 0,6 Wb; 0,2 → 0,3 s giảm đều từ 0,6 Wb về 0). Suất điện động cảm ứng trong khung trong khoảng thời gian (Xem đồ thị tr. 85)', [
    'A. 0 s đến 0,1 s là 3 V',
    'B. 0,1 s đến 0,2 s là 6 V',
    'C. 0,2 s đến 0,3 s là 9 V',
    'D. 0 s đến 0,3 s là 4 V',
  ]],
  [62, 86, T3, 'Từ thông gửi qua mặt giới hạn của một khung dây dẫn đặt trong từ trường có giá trị biến thiên theo thời gian được mô tả trong đồ thị ở hình bên (t = 0: Φ = 0,5 Wb; t = 0,08 s: Φ = −0,2 Wb; t = 0,12 s: Φ = 0 Wb). Suất điện động cảm ứng xuất hiện trong khung dây có độ lớn cực đại là (Xem đồ thị tr. 86)', [
    'A. 5 V.',
    'B. 10 V.',
    'C. 8,75 V.',
    'D. 4,16 V',
  ]],
  [63, 86, T3, 'Từ thông Φ qua một khung dây biến đổi theo thời gian được diễn tả bằng đồ thị trên hình vẽ (tam giác tuần hoàn biên độ 0,1 Wb, chu kì 0,1 s). Chọn chiều dương của dòng điện thuận chiều với pháp tuyến khung dây. Khung dây có điện trở 0,5 Ω. Đồ thị biểu diễn sự biến đổi của dòng điện cảm ứng trong khung theo thời gian là hình (Xem đồ thị tr. 86)', [
    'A. Hình 1.',
    'B. Hình 2.',
    'C. Hình 3.',
    'D. Hình 4.',
  ]],
  [64, 86, T3, 'Suất điện động cảm ứng trong một mạch điện biến đổi theo thời gian được diễn tả bằng đồ thị trên hình vẽ (e = 0,5 V ở các đoạn [0; 0,1], [0,2; 0,3] và e = 0 ở [0,1; 0,2], [0,3; 0,4]). Chọn chiều dương của dòng điện thuận chiều với pháp tuyến mạch điện. Biết từ thông cực tiểu bằng 0. Đồ thị biểu diễn sự biến đổi của từ thông qua mạch điện đó theo thời gian là hình (Xem đồ thị tr. 86)', [
    'A. Hình 1.',
    'B. Hình 2.',
    'C. Hình 3.',
    'D. Hình 4.',
  ]],
  [65, 87, T3, 'Một khung dây phẳng diện tích 100 cm² đặt trong từ trường đều. Cảm ứng từ vuông góc với mặt phẳng khung dây (mặt phẳng hình vẽ), hướng từ trong ra. Hai đầu A, B của khung dây nối với điện trở R. Cảm ứng từ biến đổi theo thời gian được diễn tả bằng đồ thị như hình vẽ. Chọn chiều dương của dòng điện thuận chiều với pháp tuyến mạch điện. Đồ thị biểu diễn sự biến đổi của hiệu điện thế U_AB theo thời gian là hình (Xem đồ thị tr. 87)', [
    'A. Hình 1.',
    'B. Hình 2.',
    'C. Hình 3.',
    'D. Hình 4.',
  ]],
];

const DS_DEFS: DsDef[] = [
  [1, 87, T4, 'Nối hai đầu cuộn dây dẫn kín với điện kế và cho chuyển động rơi tự do qua một nam châm như hình (tr. 87). Biết khi bắt đầu chuyển động kim điện kế chỉ vạch số 0. Nhận định nào sau đây là đúng hay sai?', [
    'Cuộn dây rơi tự do nên kim điện kế không bị lệch khỏi vạch số 0 khi đi qua đầu trên của nam châm.',
    'Thời điểm cuộn dây rơi đến giữa nam châm thì kim điện kế bị lệch xa nhất khỏi vạch số 0.',
    'Thời điểm cuộn dây rơi ra khỏi đầu dưới của nam châm thì kim điện kế chỉ vạch số 0.',
    'Chiều dòng điện cảm ứng xuất hiện tại thời điểm cuộn dây đi vào nam châm và cuộn dây đi ra khỏi nam châm là như nhau.',
  ]],
  [2, 88, T4, 'Một nam châm nhỏ M được thả rơi xuyên qua một vòng dây R lắp cố định (cực Bắc N hướng xuống, xem hình tr. 88). Gọi g là gia tốc rơi tự do.', [
    'Gia tốc của vật M sẽ lớn hơn g khi nó ở phía trên R và đang chuyển động về phía R.',
    'Gia tốc của vật M sẽ nhỏ hơn g khi nó ở phía dưới R và đang chuyển động ra xa R.',
    'Khi nam châm M đang rơi, trong vòng dây xuất hiện suất điện động cảm ứng.',
    'Khi nam châm M đang rơi, dòng điện cảm ứng xuất hiện trong vòng dây R có chiều kim đồng hồ khi nhìn từ trên xuống.',
  ]],
  [3, 88, T4, 'Một khung dây hình vuông, độ dài mỗi cạnh là ℓ, được đặt trong một từ trường đều có vectơ cảm ứng từ hướng từ ngoài vào trong mặt phẳng hình vẽ. Trong khoảng thời gian Δt, khung dây bị kéo dãn tại hai đỉnh của nó tạo thành một hình thoi góc θ như hình (tr. 88). Gọi R là điện trở của khung dây.', [
    'Độ biến thiên tiết diện của khung dây là: ΔS = ℓ²·(1 − sinθ).',
    'Từ thông gửi qua tiết diện khung dây giảm.',
    'Dòng điện cảm ứng xuất hiện trong khung dây chạy theo chiều kim đồng hồ.',
    'Cường độ dòng điện cảm ứng trung bình xuất hiện trong khung dây là I = B·ℓ²·(1 − sinθ)/(R·Δt).',
  ]],
  [4, 89, T4, 'Nối hai đầu cuộn dây dẫn kín với điện kế. Thả rơi tự do một thanh nam châm thẳng xuyên qua vòng dây (hình tr. 89). Biết khi bắt đầu chuyển động kim điện kế chỉ vạch số 0. Nhận định nào sau đây là đúng hay sai?', [
    'Thời điểm khi nam châm rơi vào đầu trên của cuộn dây, kim điện kế lệch nhiều nhất.',
    'Thời điểm khi nam châm rơi ra đầu dưới cuộn dây, kim điện kế lệch ít nhất.',
    'Chiều dòng điện cảm ứng xuất hiện tại thời điểm cuộn dây đi vào nam châm và cuộn dây đi ra khỏi nam châm ngược nhau.',
    'Trong thí nghiệm này, trọng lực sinh công làm biến thiên từ thông qua cuộn dây để sinh ra suất điện động cảm ứng, nghĩa là cơ năng đã chuyển hoá thành điện năng.',
  ]],
  [5, 89, T4, 'Khi nam châm dịch chuyển ra xa ống dây, trong ống dây có dòng điện cảm ứng (hình tr. 89, cực Bắc N ở bên trái hướng về đầu (1)). Nếu nhìn từ phía thanh nam châm vào đầu ống dây, phát biểu nào sau đây là đúng, sai?', [
    'Kim điện kế bị lệch sau đó trở về vạch số 0.',
    'Dòng điện chạy ngược chiều kim đồng hồ, đầu 1 là cực bắc của ống dây và đẩy cực nam của thanh nam châm.',
    'Dòng điện chạy ngược chiều kim đồng hồ, đầu 1 là cực nam của ống dây và đẩy cực nam của thanh nam châm.',
    'Dòng điện chạy theo chiều kim đồng hồ, đầu 1 là cực nam của ống dây và hút cực bắc của thanh nam châm.',
  ]],
  [6, 90, T4, 'Dịch chuyển cực Bắc của một thanh nam châm đến gần một cuộn dây như hình (tr. 90, mặt X của cuộn dây đối diện cực Bắc nam châm).', [
    'Trong cuộn dây xuất hiện suất điện động cảm ứng và sinh ra dòng điện đi qua điện kế làm kim điện kế bị lệch.',
    'Suất điện động cảm ứng sẽ có độ lớn tăng lên nếu nam châm được dịch chuyển nhanh hơn hoặc cuộn dây có nhiều vòng dây hơn.',
    'Cơ năng đã biến đổi thành điện năng.',
    'Cuộn dây có xu hướng dịch chuyển sang phải, do dòng điện cảm ứng khiến mặt X của cuộn dây thành cực Nam và chịu lực hút của cực Bắc của nam châm.',
  ]],
  [7, 90, T4, 'Khung dây kín ABCD (đặt A trên trái, B trên phải, C dưới phải, D dưới trái) đặt trong cảm ứng từ B⃗ hướng từ ngoài vào trong như hình vẽ (tr. 90).', [
    'Nếu cảm ứng từ B đang giảm thì dòng điện cảm ứng có chiều ABCD.',
    'Nếu cảm ứng từ B đang tăng thì dòng điện cảm ứng có chiều ABCD.',
    'Nếu cảm ứng từ không đổi thì trong khung dây không xuất hiện dòng điện cảm ứng.',
    'Nếu khung dây chuyển động quay xung quanh từ trường theo trục AD thì trong khung dây xuất hiện dòng điện cảm ứng.',
  ]],
  [8, 91, T4, 'Đặt một thanh nam châm thẳng ở gần một khung dây kín ABCD (cực Nam S hướng về khung dây) như hình vẽ (tr. 91).', [
    'Khi nam châm lại gần khung dây thì dòng điện cảm ứng có chiều ABCD.',
    'Khi nam châm ra xa khung dây thì dòng điện cảm ứng có chiều ABCD.',
    'Khi khung dây lại gần nam châm thì trong mạch không xuất hiện dòng điện cảm ứng.',
    'Khi nam châm và khung dây chuyển động cùng hướng, cùng tốc độ thì trong khung dây xuất hiện dòng điện cảm ứng theo chiều ABCD.',
  ]],
  [9, 91, T4, 'Một khung dây cứng, phẳng có diện tích 25 cm², gồm 10 vòng dây. Khung dây được đặt trong từ trường đều có các đường sức từ vuông góc với mặt phẳng khung dây (hướng từ ngoài vào trong) như hình vẽ (tr. 91). Cảm ứng từ B của từ trường biến thiên theo thời gian t theo đồ thị (t = 0: B = 2,4 mT; t = 0,4 s: B = 0).', [
    'Từ thông qua mỗi vòng dây tại thời điểm t = 0 có độ lớn là 60 μWb.',
    'Độ biến thiên của từ thông qua khung dây kể từ lúc t = 0 đến t = 0,4 s có giá trị bằng 60 μWb.',
    'Dòng điện cảm ứng trong khung dây có chiều cùng chiều kim đồng hồ.',
    'Suất điện động cảm ứng trong khung có độ lớn bằng 0,15 mV.',
  ]],
  [10, 92, T4, 'Cho một khung dây dẫn kín đồng chất, cứng, hình chữ nhật ABCD có diện tích 0,02 m². Biết khung dây có điện trở là R = 0,5 Ω. Khung dây dẫn được đặt trong từ trường đều sao cho cảm ứng từ B⃗ vuông góc với mặt phẳng khung dây (hướng từ ngoài vào trong, xem hình tr. 92). Ban đầu, cảm ứng từ có độ lớn 0,9 T. Cho độ lớn cảm ứng từ giảm đều về 0,3 T trong khoảng thời gian Δt = 0,02 s.', [
    'Từ thông ban đầu qua khung dây dẫn có độ lớn 0,018 Wb.',
    'Độ lớn của suất điện động cảm ứng xuất hiện trong khung là 0,9 V.',
    'Dòng điện cảm ứng xuất hiện trong khung có chiều theo thứ tự A − B − C − D.',
    'Cường độ dòng điện cảm ứng chạy trong khung dây trong khoảng thời gian Δt nói trên là 1,2 A.',
  ]],
  [11, 92, T4, 'Từ thông qua vòng dây bán kính 12 cm đặt vuông góc với cảm ứng từ thay đổi theo thời gian như hình vẽ (sửa hình trục trên là từ thông; 0→2 s tăng từ 0 đến 0,5 Wb; 2→4 s giữ 0,5 Wb; 4→6 s giảm về 0, xem hình tr. 92).', [
    'Trong khoảng thời gian từ 2 s − 4 s cảm ứng từ B có độ lớn không đổi và bằng 0,5 T.',
    'Độ biến thiên từ thông trong khoảng thời gian từ 0 − 2 s và trong khoảng thời gian từ 4 s − 6 s là như nhau.',
    'Trong khoảng thời gian từ 0 s − 6 s suất điện động cảm ứng bằng 0.',
    'Trong khoảng thời gian từ 4 s − 6 s suất điện động có độ lớn là 0,0115 V.',
  ]],
  [12, 93, T4, 'Từ trường xuyên qua một vòng dây tròn bán kính 10 cm thay đổi theo thời gian như hình vẽ bên (0→2 ms tăng đều từ 0 đến 3·10⁻³ T; 2→5 ms giữ 3·10⁻³ T; 5→6 ms giảm đều về 0, xem hình tr. 93). Biết từ trường vuông góc với mặt phẳng vòng dây. Xét tính đúng, sai của các phát biểu sau:', [
    'Trong khoảng thời gian 0 s đến 4 s, có dòng điện trong vòng dây và cường độ dòng điện tăng dần.',
    'Trong khoảng thời gian 2 s đến 5 s, có dòng điện trong vòng dây và cường độ dòng điện không đổi.',
    'Trong khoảng thời gian 2 s đến 5 s, trong vòng dây không có dòng điện.',
    'Trong khoảng thời gian 5 s đến 6 s, có dòng điện trong vòng dây và cường độ dòng điện không đổi.',
  ]],
  [13, 93, T4, 'Một học sinh đã làm một thí nghiệm như sau: Đặt một nam châm điện A vào trong lòng ống dây B như hình 1; cho dòng điện i₁ chạy qua ống dây A biến đổi theo thời gian như đồ thị trên hình 2 (0→t₀ tăng đều, sau t₀ không đổi); sau đó học sinh dự đoán rằng dòng điện i₂ trong ống dây B biến đổi theo thời gian như đồ thị trên hình 3 (0→t₀ hằng số, sau t₀ giảm tuyến tính về 0). (Xem hình tr. 93)', [
    'Nếu hai đầu ống dây B tạo thành mạch kín thì dự đoán đúng được một phần đầu, ứng với giai đoạn i₁ tăng đều thì trong ống B xuất hiện dòng điện không đổi.',
    'Khi dòng điện i₁ không đổi thì không có biến thiên từ thông, do đó không có dòng điện cảm ứng trong ống B. Đồ thị hình 3 không thể có đoạn i₂ giảm dần.',
    'Nếu hai đầu ống dây B để hở mạch thì không có dòng điện cảm ứng mà chỉ có suất điện động cảm ứng trong giai đoạn đầu khi i₁ tăng.',
    'Nếu tăng số vòng dây trong cuộn dây B, dòng điện trong cuộn dây A tăng nhanh hơn trong khoảng thời gian từ 0 đến t₀.',
  ]],
  [14, 94, T4, 'Một khung kim loại hình tròn đường kính 5 cm được đặt trong vùng từ trường đều có các đường sức từ vuông góc với mặt phẳng khung dây. Hai đầu của khung dây được nối với một bóng đèn nhỏ tạo thành mạch kín. Lấy π = 3,14; biết điện trở của khung kim loại và bóng đèn lần lượt là R₁ = 2 Ω và R₂ = 1 Ω. Tại thời điểm ban đầu (t = 0 s), người ta bắt đầu thay đổi độ lớn cảm ứng từ theo đồ thị như hình (tr. 94: t=0 B=0; t=1s B=150 mT; t=3s B=150 mT; t=4s B=500 mT; t=5s B=0). Trong mỗi phát biểu sau, em hãy chọn đúng hoặc sai. [Ý bổ trợ PDF tr. 94: e) Độ sáng của đèn trong khoảng thời gian từ t = 0 s đến t = 1 s mạnh hơn trong khoảng thời gian từ t = 3 s đến t = 4 s; f) Nhiệt lượng tỏa ra trên bóng đèn trong một giây cuối cùng của quá trình thay đổi độ lớn cảm ứng từ xấp xỉ 0,11 μJ.]', [
    'Tại thời điểm t = 0 s, không có từ thông xuyên qua khung kim loại.',
    'Tổng thời gian đèn sáng trong quá trình thay đổi nói trên là 3 s.',
    'Mặc dù dòng điện cảm ứng chạy qua đèn trong khoảng thời gian từ t = 3 s đến t = 4 s và từ t = 4 s đến t = 5 s ngược chiều nhau nhưng cường độ dòng điện có cùng độ lớn.',
    'Suất điện động cảm ứng sinh ra trong khoảng thời gian từ t = 0 s đến t = 1 s là 1,1775 mV.',
  ]],
  [15, 94, T4, 'Hình bên (tr. 94) biểu diễn một thanh dẫn điện MN trượt trên hai thanh kim loại theo chiều vuông góc với cảm ứng từ (B⃗ hướng thẳng đứng xuống dưới). Biết B = 0,40 T, MN = PQ = 0,20 m. Thanh MN đang chuyển động về bên trái với vận tốc có độ lớn 0,2 m/s và có hướng vuông góc với nó. Toàn bộ mạch điện có điện trở 2,0 Ω. Các thanh kim loại không nhiễm từ, bỏ qua ma sát.', [
    'Suất điện động cảm ứng trong thanh MN có độ lớn là 0,016 V.',
    'Dòng điện trong mạch có chiều NMQP.',
    'Lực kéo thanh MN chuyển động đều với tốc độ đã cho là 6,4·10⁻⁴ N.',
    'Nếu coi NM là nguồn điện thì M đóng vai trò cực dương.',
  ]],
];

const TLN_DEFS: TlnDef[] = [
  [1, 95, T5, 'Một vòng dây tròn tiết diện 20 cm² được lắp một trục thẳng đứng và quay tròn xung quanh trục đó với tốc độ không đổi ω trong một từ trường đều B = 0,05 T có các đường sức vuông góc với trục quay của vòng dây (hình tr. 95). Từ thông cực đại qua vòng dây là bao nhiêu mWb (Kết quả làm tròn đến một chữ số có nghĩa)?'],
  [2, 95, T5, 'Một mặt có diện tích S = 4,0 dm² được đặt trong từ trường đều và tạo với cảm ứng từ góc α = 30° (xem hình tr. 95, góc giữa n⃗ và B⃗ là 30°). Từ thông qua mặt S là Φ = 12 mWb. Độ lớn của cảm ứng từ là bao nhiêu tesla (Kết quả làm tròn đến hai chữ số sau dấu phẩy thập phân)?'],
  [3, 96, T5, 'Một vòng dây dẫn phẳng hình tròn có diện tích S = 30 cm² được đặt trong một từ trường đều có B = 0,2 T. Gọi α là góc hợp bởi chiều của vectơ pháp tuyến của mặt phẳng vòng dây dẫn và chiều của cảm ứng từ. Tính từ thông qua diện tích giới hạn bởi vòng dây dẫn trong các trường hợp sau đây:\na) Mặt phẳng vòng dây dẫn vuông góc với hướng của cảm ứng từ.\nb) Mặt phẳng vòng dây dẫn tạo với hướng của cảm ứng từ sao cho góc α = 60°.\nc) Mặt phẳng vòng dây dẫn tạo với hướng của cảm ứng từ sao cho góc α = 30°.'],
  [4, 96, T5, 'Một khung dây dẫn hình vuông, cạnh a = 10 cm, đặt cố định trong từ trường đều có vectơ cảm ứng từ B⃗ vuông góc với mặt phẳng khung. Trong khoảng thời gian Δt = 0,05 s, cho độ lớn của B⃗ tăng đều từ 0 đến 0,5 T. Xác định độ lớn của suất điện động cảm ứng xuất hiện trong khung.'],
  [5, 96, T5, 'Một khung dây dẫn gồm 200 vòng có diện tích 8,5·10⁻⁴ m² và mặt phẳng khung dây vuông góc với cảm ứng từ có độ lớn thay đổi từ 0,03 T đến 0,12 T trong 15 ms. Tính độ lớn suất điện động cảm ứng trong khung dây.'],
  [6, 97, T5, 'Một cuộn dây phẳng gồm 200 vòng dây. Mỗi vòng dây là một hình vuông có cạnh 18 cm. Một từ trường đều hướng vuông góc với mặt phẳng cuộn dây được thiết lập. Giả sử độ lớn cảm ứng từ tăng đều từ 0 đến 0,5 T trong 0,8 s. Độ lớn suất điện động cảm ứng xuất hiện trong cuộn dây trong thời gian trên là bao nhiêu V? (Kết quả làm tròn đến hai chữ số thập phân)'],
  [7, 97, T5, 'Một vòng dây phẳng có diện tích S = 160 cm² được đặt vuông góc với cảm ứng từ trong một từ trường đồng nhất nhưng có độ lớn tăng đều với tốc độ 0,020 T/s.\na) Tìm độ lớn suất điện động cảm ứng trong vòng dây.\nb) Biết tổng điện trở của mạch là 5,0 Ω, tính cường độ dòng điện cảm ứng trong vòng dây.'],
  [8, 97, T5, 'Một cuộn dây phẳng gồm 200 vòng dây. Mỗi vòng dây là một hình vuông có cạnh 18 cm. Một từ trường đều hướng vuông góc với mặt phẳng cuộn dây được thiết lập. Giả sử độ lớn cảm ứng từ tăng đều từ 0 đến 0,5 T trong 0,8 s. Độ lớn suất điện động cảm ứng xuất hiện trong cuộn dây trong thời gian trên là bao nhiêu V? (Kết quả làm tròn đến hai chữ số thập phân)'],
  [9, 98, T5, 'Một vòng dây dẫn phẳng hình tròn có diện tích S = 30 cm² ở trong một từ trường đều có B = 0,2 T. Trong 0,5 s vòng dây quay đều được một góc 60° (xem hình tr. 98).\na) Độ lớn suất điện động cảm ứng trong vòng dây.\nb) Chiều của dòng điện cảm ứng trong vòng dây.'],
  [10, 98, T5, 'Một khung dây dẫn hình chữ nhật gồm 50 vòng có kích thước (0,10 m) × (0,20 m). Trong khoảng thời gian 0,10 s, khung dây quay từ vị trí mặt phẳng của khung vuông góc đến vị trí mặt phẳng của khung song song với hướng của cảm ứng từ. Biết B = 0,50 T. Tìm độ lớn suất điện động cảm ứng xuất hiện trong khung dây dẫn.'],
  [11, 99, T5, 'Một cuộn dây dẫn kín, dẹt hình tròn, gồm N = 100 vòng, mỗi vòng có bán kính r = 10 cm, mỗi mét dài của dây dẫn có điện trở R₀ = 0,5 Ω. Cuộn dây đặt trong một từ trường đều có vectơ cảm ứng từ B⃗ vuông góc với mặt phẳng các vòng dây và có độ lớn B = 10⁻² T giảm đều đến 0 trong thời gian Δt = 10⁻² s. Tính cường độ dòng điện cảm ứng xuất hiện trong cuộn dây.'],
  [12, 99, T5, 'Một khung dây phẳng có diện tích tiết diện 40 cm², gồm 800 vòng dây. Trong khoảng thời gian 1,0 ms, khung dây quay từ vị trí có mặt phẳng khung dây vuông góc với các đường sức từ đến vị trí có mặt phẳng khung dây song song với các đường sức từ của một từ trường đều có độ lớn 5,0·10⁻⁴ T. Độ lớn suất điện động cảm ứng trung bình xuất hiện trong khung dây là bao nhiêu V? (Viết kết quả làm tròn đến hai chữ số có nghĩa)'],
  [13, 100, T6, 'Một vòng dây kín có diện tích 50 dm² đặt trong từ trường đều sao cho vectơ cảm ứng từ song song và cùng chiều với vectơ đơn vị pháp tuyến của mặt phẳng vòng dây. Độ lớn cảm ứng từ biến thiên theo thời gian như đồ thị hình bên (tr. 100: tăng đều từ 0 tại t = 0 đến 0,5 T tại t = 0,10 s). Độ lớn suất điện động cảm ứng sinh ra trong vòng dây bằng bao nhiêu V?'],
  [14, 100, T6, 'Một khung dây dẫn kín hình vuông có cạnh dài 10 cm gồm 500 vòng được đặt trong từ trường đều sao cho vectơ đơn vị pháp tuyến của mặt phẳng khung dây cùng phương cùng chiều với vectơ cảm ứng từ. Điện trở suất và tiết diện của dây kim loại có giá trị lần lượt là ρ = 2·10⁻⁸ Ωm và 0,4 mm². Giá trị cảm ứng từ biến thiên theo thời gian như đồ thị trong hình bên (tr. 100: giảm đều từ 0,5 T tại t = 0 xuống 0,2 T tại t = 1,0 s). Công suất toả nhiệt sinh ra trong khung dây có giá trị bao nhiêu mW?'],
  [15, 101, T6, 'Từ thông Φ qua một khung dây biến đổi theo thời gian được diễn tả bằng đồ thị trên hình vẽ (tr. 101: 0 → 0,2 s giảm đều từ 1,2 Wb về 0,6 Wb; 0,2 → 0,3 s giảm đều từ 0,6 Wb về 0). Tính suất điện động cảm ứng trong khung trong khoảng thời gian 0,2 giây đầu tiên và 0,1 giây cuối.'],
  [16, 101, T6, 'Suất điện động cảm ứng trong một mạch điện biến đổi theo thời gian được diễn tả bằng đồ thị trên hình vẽ (tr. 101: e = 0,5 V ở [0; 0,1], [0,2; 0,3], [0,4; 0,5] và e = 0 ở [0,1; 0,2], [0,3; 0,4]). Chọn chiều dương của dòng điện thuận chiều với pháp tuyến mạch điện. Biết từ thông cực tiểu bằng 0.\na) Tính từ thông trong khoảng 0,1 s − 0,2 s và 0,3 s − 0,4 s.\nb) Xác định từ thông tại thời điểm 0 giây, 0,2 giây và 0,4 giây.'],
  [17, 102, T6, 'Một khung dây kín có 100 vòng, mỗi vòng có diện tích 80 dm². Vòng dây được đặt trong từ trường đều sao cho vectơ cảm ứng từ hợp với vectơ đơn vị pháp tuyến của mặt phẳng khung dây một góc α. Độ lớn cảm ứng từ biến thiên theo thời gian như đồ thị trong hình (tr. 102: tăng đều từ 0,4 T tại t = 0 lên 2,4 T tại t = 1,0 s). Độ lớn suất điện động cảm ứng trong vòng dây có giá trị 40 V. Góc α có giá trị là bao nhiêu?'],
  [18, 103, T7, 'Cho thanh dẫn điện MN dài 100 cm chuyển động tịnh tiến đều trong từ trường đều B = 0,06 T. Vectơ vận tốc của thanh vuông góc với thanh, có độ lớn 100 cm/s. Vectơ cảm ứng từ vuông góc với thanh và hợp với vectơ vận tốc góc 30°. Độ lớn suất điện động cảm ứng xuất hiện trong thanh bằng bao nhiêu mV?'],
  [19, 104, T7, 'Đoạn dây dẫn ℓ = 1 m chuyển động với vận tốc v = 0,5 m/s theo phương hợp với B⃗ của từ trường đều góc α = 30°, B = 0,2 T. Tính suất điện động xuất hiện trong dây.'],
  [20, 104, T7, 'Máy bay có chiều dài sải cánh ℓ = 50 m bay theo phương ngang với vận tốc v = 720 km/h. Biết thành phần thẳng đứng của cảm ứng từ Trái Đất có độ lớn B = 5·10⁻⁵ T. Tìm hiệu điện thế xuất hiện ở hai đầu cánh.'],
  [21, 104, T7, 'Thanh kim loại AB = ℓ = 20 cm được kéo trượt đều trên hai thanh ray kim loại nằm ngang như hình vẽ. Các ray nối với nhau bằng điện trở R = 1,5 Ω. Vận tốc di chuyển của thanh AB là v = 6 m/s. Hệ thống đặt trong một từ trường đều B⃗ thẳng đứng có độ lớn B = 0,4 T. Bỏ qua điện trở thanh ray và thanh AB. Cường độ dòng điện cảm ứng qua R bằng bao nhiêu A?'],
  [22, 105, T7, 'Cho mạch điện trong từ trường giống như bài trên (ℓ = 20 cm). Vận tốc chuyển động của thanh AB là v = 10 m/s, điện trở R = 150 Ω, cường độ dòng điện cảm ứng I = 0,2 A. Bỏ qua ma sát. Tìm lực kéo tác dụng lên thanh AB.'],
  [23, 105, T7, 'Thanh đồng MN khối lượng m = 2 kg trượt đều không ma sát với v = 5 m/s trên hai thanh đồng thẳng song song cách nhau khoảng ℓ = 50 cm (nằm trên mặt phẳng thẳng đứng, xem hình tr. 105). Từ trường B⃗ có hướng vuông góc mặt phẳng hình vẽ hướng ra ngoài, độ lớn B = 0,2 T. Bỏ qua điện trở các thanh và điện trở tiếp xúc.\na) Suất điện động cảm ứng trong thanh MN bằng bao nhiêu V?\nb) Tính lực điện từ, chiều và độ lớn dòng điện cảm ứng.\nc) Tính giá trị R?'],
  [24, 105, T7, 'Một thanh kim loại MN dài 1 m trượt trên hai thanh ray song song đặt nằm ngang với vận tốc không đổi 2 m/s về phía tụ điện. Hai thanh ray đặt trong từ trường đều B = 1,5 T có phương thẳng đứng, có chiều hướng từ phía sau ra phía trước mặt phẳng hình vẽ. Hai thanh ray được nối với một ống dây và một tụ điện (hình tr. 105). Ống dây có hệ số tự cảm L = 5 mH, có điện trở R = 0,5 Ω. Tụ điện có điện dung C = 2 μF. Cho biết điện trở của hai thanh ray và thanh MN rất nhỏ.\na) Độ lớn cường độ dòng điện qua ống dây bằng bao nhiêu A?\nb) Điện tích trên tụ bằng bao nhiêu μC?\nc) Công suất toả nhiệt trên ống dây là bao nhiêu W?'],
  [25, 106, T7, 'Cho thanh dẫn điện MN dài 80 cm chuyển động tịnh tiến đều trong từ trường đều B = 0,06 T. Vectơ vận tốc của thanh vuông góc với thanh, có độ lớn 50 cm/s. Vectơ cảm ứng từ vuông góc với thanh và hợp với vectơ vận tốc góc 30° (xem hình tr. 106). Hiệu điện thế giữa N và M (U_NM) bằng bao nhiêu mV?'],
  [26, 106, T7, 'Cho hệ thống như hình vẽ (tr. 106), thanh kim loại AB = ℓ = 20 cm, khối lượng m = 10 g, B⃗ vuông góc với khung dây có độ lớn B = 0,1 T. Suất điện động và điện trở trong của nguồn là E = 1,2 V; r = 0,5 Ω. Do lực điện từ và ma sát, AB trượt đều với vận tốc v = 10 m/s. Bỏ qua điện trở các thanh ray và các nơi tiếp xúc.\na) Tính độ lớn và chiều dòng điện trong mạch, hệ số ma sát giữa AB và ray.\nb) Muốn dòng điện trong thanh AB chạy từ B đến A, cường độ 1,8 A phải kéo AB trượt theo chiều nào, với vận tốc bao nhiêu m/s và lực kéo bằng bao nhiêu mN?'],
  [27, 107, T7, 'Thanh dẫn điện MN dài 60 cm, chuyển động trên hai thanh ray song song x\'x, y\'y đặt trên mặt phẳng nằm ngang (hình tr. 107). Hai thanh ray đặt trong từ trường đều B = 1,6 T có phương thẳng đứng có chiều hướng từ phía sau ra phía trước mặt phẳng hình vẽ. Hai đầu x\'y\' của hai thanh ray nối với một nguồn điện có suất điện động 0,96 V, điện trở trong 0,1 Ω và một điện trở R = 0,2 Ω. Dưới tác dụng của lực F không đổi nằm trong mặt phẳng hình vẽ, vuông góc với MN thì thanh chuyển động đều về bên phải (phía x, y) với tốc độ 0,5 m/s. Cho biết điện trở của hai thanh ray và thanh MN rất nhỏ. Giá trị của lực F bằng bao nhiêu N? (Viết kết quả làm tròn đến 1 chữ số sau dấu phẩy)'],
  [28, 108, T7, 'Hai thanh ray dẫn điện dài song song với nhau, khoảng cách giữa hai thanh ray là 0,4 m. Hai thanh dẫn điện MN và PQ có cùng điện trở 0,25 Ω, được gác tiếp xúc điện lên hai thanh ray và vuông góc với hai ray. Điện trở R = 0,5 Ω, tụ điện C = 20 μF ban đầu chưa tích điện, bỏ qua điện trở của hai ray và điện trở tiếp xúc. Tất cả hệ thống được đặt trong một từ trường đều có vectơ cảm ứng từ vuông góc với mặt phẳng hình vẽ chiều đi vào trong, độ lớn B = 2 T (hình tr. 108). Cho thanh MN và PQ trượt hai hướng ngược nhau với tốc độ lần lượt là 0,5 m/s và 1 m/s. Công suất toả nhiệt trên điện trở R bằng bao nhiêu mW?'],
  [29, 108, T7, 'Trên mặt phẳng nghiêng góc α = 60° so với mặt phẳng ngang có hai thanh kim loại siêu dẫn cố định, song song theo đường dốc chính, cách nhau một khoảng 20 cm, nối với nhau bằng điện trở 2 Ω. Đoạn dây dẫn AB có điện trở 1 Ω, có khối lượng 10 g, đặt vuông góc với hai thanh siêu dẫn nói trên và có thể trượt không ma sát trên hai thanh đó. Hệ thống được đặt trong từ trường đều thẳng đứng cảm ứng từ 2,5 T (hình tr. 108). Lấy g = 10 m/s². Tại thời điểm t = 0, thả nhẹ để AB trượt không vận tốc và luôn vuông góc với hai thanh. Sau một thời gian thanh chuyển động đều với tốc độ bao nhiêu m/s? (Viết kết quả làm tròn đến 2 chữ số sau dấu phẩy)'],
];

export const BAI16_QUESTIONS: WorkbookQuestion[] = [
  ...TN_DEFS.map(makeTn),
  ...DS_DEFS.map(makeDs),
  ...TLN_DEFS.map(makeTln),
];
