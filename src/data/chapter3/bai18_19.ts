import type { WorkbookQuestion } from '../../types';

const L18 = 'Bài 18 · Ứng dụng hiện tượng cảm ứng điện từ';
const L19 = 'Bài 19 · Điện từ trường. Mô hình sóng điện từ';
const BASE = {
  grade: '12',
  semester: 'HK2',
  chapter: 'Chương 3 · Từ trường',
} as const;

type TnDef = [string, number, number, string, string, [string, string, string, string]];
type DsDef = [string, number, number, string, string, [string, string, string, string]];

function makeTn([prefix, num, page, topic, prompt, options]: TnDef): WorkbookQuestion {
  return {
    ...BASE,
    lesson: prefix === 'B18' ? L18 : L19,
    id: `${prefix}-TN-${String(num).padStart(3, '0')}`,
    type: 'TN',
    page,
    topic,
    prompt,
    options: [...options],
    answerKey: 'PENDING',
    points: 0.25,
  };
}

function makeDs([prefix, num, page, topic, prompt, subs]: DsDef): WorkbookQuestion {
  return {
    ...BASE,
    lesson: prefix === 'B18' ? L18 : L19,
    id: `${prefix}-DS-${String(num).padStart(3, '0')}`,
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

const T18 = '1.1. Máy biến áp & Truyền tải điện năng';
const T18_DS = '2.1. Ứng dụng cảm ứng điện từ (Bếp từ, Sạc không dây)';
const T19 = '1.1. Điện từ trường & Mô hình sóng điện từ';

const TN_DEFS: TnDef[] = [
  ['B18', 1, 139, T18, 'Cuộn sơ cấp và cuộn thứ cấp của một máy biến áp lí tưởng có số vòng dây lần lượt là N₁ và N₂. Đặt điện áp xoay chiều có giá trị hiệu dụng U₁ vào hai đầu cuộn sơ cấp thì điện áp hiệu dụng giữa hai đầu cuộn thứ cấp để hở là U₂. Hệ thức đúng là', [
    'A. U₁/U₂ = N₂/N₁.',
    'B. U₁/U₂ = (N₁ + N₂)/N₁.',
    'C. U₁/U₂ = N₁/N₂.',
    'D. U₁/U₂ = (N₁ + N₂)/N₂.',
  ]],
  ['B18', 2, 139, T18, 'Nhận định nào sau đây là đúng khi nói về máy biến áp?', [
    'A. Máy biến áp là thiết bị biến đổi điện áp xoay chiều nhưng không làm thay đổi tần số dòng điện.',
    'B. Máy biến áp là thiết bị biến đổi điện áp xoay chiều cả về độ lớn và tần số của dòng điện.',
    'C. Máy biến áp là thiết bị không tiêu thụ điện năng, chỉ chuyển hoá điện áp của dòng điện.',
    'D. Máy biến áp là thiết bị hoạt động dựa trên hiện tượng cảm ứng điện từ có phần lõi sắt là nam châm vĩnh cửu.',
  ]],
  ['B18', 3, 139, T18, 'Nhận định nào sau đây là không đúng khi nói về vai trò của máy biến áp trong truyền tải điện năng?', [
    'A. Máy biến áp có vai trò quan trọng trong chuyển đổi dòng một chiều thành dòng xoay chiều giúp dòng điện xoay chiều được sử dụng rộng rãi hiện nay.',
    'B. Máy biến áp có vai trò lớn trong truyền tải điện năng đi xa, giúp giảm hao phí trên đường truyền.',
    'C. Máy biến áp có vai trò quan trọng trong truyền tải dòng điện xoay chiều giúp tăng điện áp trước khi truyền và giảm điện áp ở nơi sử dụng.',
    'D. Máy biến áp có vai trò lớn trong việc giảm chi phí truyền tải điện năng từ nhà máy đến nơi sử dụng.',
  ]],
  ['B18', 4, 139, T18, 'Để giảm bớt hao phí do toả nhiệt trên đường dây khi cần tải điện năng đi xa bằng dòng điện xoay chiều, có thể dùng biện pháp', [
    'A. tăng hiệu điện thế ở nơi sản xuất điện lên n lần để giảm hao phí do toả nhiệt trên đường dây n² lần.',
    'B. xây dựng nhà máy gần nơi tiêu thụ điện để giảm chiều dài đường dây truyền tải điện.',
    'C. giảm hiệu điện thế máy phát điện n lần để giảm cường độ dòng điện trên dây n lần, giảm công suất toả nhiệt xuống n² lần.',
    'D. dùng dây dẫn bằng vật liệu siêu dẫn có đường kính lớn.',
  ]],
  ['B18', 5, 139, T18, 'Hoạt động của máy biến áp dựa trên', [
    'A. hiện tượng tự cảm.',
    'B. hiện tượng cảm ứng điện từ.',
    'C. từ trường quay.',
    'D. tác dụng của lực từ.',
  ]],
  ['B18', 6, 140, T18, 'Một máy biến áp lí tưởng có cuộn sơ cấp 1000 vòng dây, mắc vào mạng điện xoay chiều có điện áp U₁ = 200 V, khi đó điện áp ở hai đầu cuộn thứ cấp để hở là U₂ = 10 V. Số vòng dây ở cuộn thứ cấp là', [
    'A. 100 vòng.',
    'B. 50 vòng.',
    'C. 500 vòng.',
    'D. 25 vòng.',
  ]],
  ['B18', 7, 140, T18, 'Một máy biến áp lí tưởng có hiệu suất bằng 1 được nối với nguồn xoay chiều có điện áp hiệu dụng 5 V. Biết số vòng dây của cuộn sơ cấp và thứ cấp lần lượt là 100 vòng và 150 vòng. Do ở cuộn sơ cấp có 10 vòng dây bị quấn ngược nên điện áp thu được ở cuộn thứ cấp là:', [
    'A. 9,37 V.',
    'B. 8,33 V.',
    'C. 7,5 V.',
    'D. 7,78 V.',
  ]],
  ['B18', 8, 140, T18, 'Trong cuộn thứ cấp của máy biến áp có số vòng bằng 1000 xuất hiện suất điện động bằng 600 V. Nếu máy biến áp được nối vào mạng với hiệu điện thế 120 V thì số vòng trong cuộn sơ cấp là', [
    'A. 500 vòng.',
    'B. 400 vòng.',
    'C. 600 vòng.',
    'D. 200 vòng.',
  ]],
  ['B18', 9, 140, T18, 'Một máy biến áp có cuộn sơ cấp gồm 3300 vòng dây. Mắc cuộn sơ cấp vào mạng điện xoay chiều có hiệu điện thế hiệu dụng 220 V thì ở hai đầu cuộn thứ cấp để hở có một hiệu điện thế hiệu dụng 12 V. Bỏ qua hao phí của máy biến áp. Số vòng dây của cuộn thứ cấp bằng', [
    'A. 360 vòng.',
    'B. 180 vòng.',
    'C. 120 vòng.',
    'D. 90 vòng.',
  ]],
  ['B19', 1, 142, T19, 'Chọn câu sai. Điện trường xoáy', [
    'A. có các đường sức bao quanh các đường sức từ.',
    'B. là điện trường do các điện tích điểm đứng yên gây ra.',
    'C. có các đường sức là những đường cong kín.',
    'D. là điện trường sinh ra do có từ trường biến thiên.',
  ]],
  ['B19', 2, 142, T19, 'Khi điện trường biến thiên theo thời gian sẽ làm xuất hiện từ trường, các đường sức của từ trường này có đặc điểm là', [
    'A. những đường tròn đồng tâm có cùng bán kính.',
    'B. song song với các đường sức của điện trường.',
    'C. những đường thẳng song song cách đều nhau.',
    'D. những đường cong khép kín bao quanh các đường sức của điện trường.',
  ]],
  ['B19', 3, 142, T19, 'Tìm phát biểu sai về điện từ trường.', [
    'A. Một từ trường biến thiên theo thời gian sinh ra một điện trường xoáy ở các điểm lân cận.',
    'B. Một điện trường biến thiên theo thời gian sinh ra một từ trường ở các điểm lân cận.',
    'C. Điện trường và từ trường không đổi theo thời gian cùng có các đường sức là những đường cong khép kín.',
    'D. Đường sức của điện trường xoáy là các đường cong kín bao quanh các đường sức từ của từ trường biến thiên.',
  ]],
  ['B19', 4, 142, T19, 'Trường có hai thành phần là điện trường và từ trường biến thiên theo thời gian, liên quan mật thiết với nhau được gọi là', [
    'A. điện từ trường.',
    'B. điện trường xoáy.',
    'C. điện trường tĩnh.',
    'D. trường hấp dẫn.',
  ]],
  ['B19', 5, 142, T19, 'Chỉ ra phát biểu sai. Xung quanh một điện tích dao động', [
    'A. có điện trường.',
    'B. có từ trường.',
    'C. có điện từ trường.',
    'D. không có trường nào cả.',
  ]],
  ['B19', 6, 143, T19, 'Một dòng điện xoay chiều chạy qua một dây dẫn thẳng. Xung quanh dây dẫn đó', [
    'A. chỉ có từ trường.',
    'B. có điện từ trường.',
    'C. chỉ có điện trường.',
    'D. không xuất hiện điện trường, từ trường.',
  ]],
  ['B19', 7, 143, T19, 'Sóng điện từ là', [
    'A. điện trường lan truyền trong không gian.',
    'B. từ trường lan truyền trong không gian.',
    'C. điện từ trường lan truyền trong không gian.',
    'D. dao động cơ lan truyền trong không gian.',
  ]],
  ['B19', 8, 143, T19, 'Đối với sự lan truyền sóng điện từ thì', [
    'A. vectơ cường độ điện trường E cùng phương với phương truyền sóng còn vectơ cảm ứng từ B vuông góc với vectơ cường độ điện trường E.',
    'B. vectơ cường độ điện trường E và vectơ cảm ứng từ B luôn cùng phương với phương truyền sóng.',
    'C. vectơ cường độ điện trường E và vectơ cảm ứng từ B luôn vuông góc với phương truyền sóng.',
    'D. vectơ cảm ứng từ B cùng phương với phương truyền sóng còn vectơ cường độ điện trường E vuông góc với vectơ cảm ứng từ B.',
  ]],
  ['B19', 9, 143, T19, 'Sóng điện từ là quá trình lan truyền của điện từ trường biến thiên trong không gian. Khi nói về quan hệ giữa điện trường và từ trường của điện từ trường trên thì kết luận nào sau đây là đúng?', [
    'A. Véctơ cường độ điện trường và cảm ứng từ cùng phương và cùng độ lớn.',
    'B. Tại mỗi điểm của không gian, điện trường và từ trường luôn luôn dao động ngược pha.',
    'C. Tại mỗi điểm của không gian, điện trường và từ trường luôn luôn dao động lệch pha nhau π/2.',
    'D. Điện trường và từ trường biến thiên theo thời gian với cùng chu kì.',
  ]],
  ['B19', 10, 143, T19, 'Hình vẽ mô tả sự lan truyền của sóng điện từ trong môi trường điện môi với vận tốc truyền sóng v (Xem hình tr. 143–144). Do sơ ý nên học sinh quên kí hiệu các thành phần X (trục thẳng đứng) và Y (trục nằm ngang vuông góc). Em hãy chọn đúng tên gọi của X và Y:', [
    'A. X là cường độ dòng điện i, Y là điện tích trên tụ q.',
    'B. X là cường độ điện trường E, Y là cảm ứng từ B.',
    'C. X là điện tích trên tụ q, Y là cường độ dòng điện i.',
    'D. X là cảm ứng từ B, Y là cường độ điện trường E.',
  ]],
  ['B19', 11, 144, T19, 'Hình vẽ mô tả sự lan truyền của một sóng vô tuyến trong chân không với bước sóng λ = 5 m và tốc độ c = 3·10⁸ m/s (Xem hình tr. 144). Giá trị tần số f của sóng này bằng', [
    'A. 42 MHz.',
    'B. 50 MHz.',
    'C. 17 MHz.',
    'D. 60 MHz.',
  ]],
  ['B19', 12, 144, T19, 'Ở Đài Tiếng nói Việt Nam, một máy đang phát sóng điện từ. Vào thời điểm t tại một điểm xác định ở phương truyền hướng thẳng đứng hướng lên trên, nếu cảm ứng từ đang có độ lớn cực đại và hướng về phía Nam thì cường độ điện trường có', [
    'A. độ lớn cực đại và hướng về phía Đông.',
    'B. độ lớn cực đại và hướng về phía Tây.',
    'C. độ lớn bằng không.',
    'D. độ lớn cực đại và hướng về phía Bắc.',
  ]],
  ['B19', 13, 144, T19, 'Ở trụ sở Ban chỉ huy quân sự huyện đảo Trường Sa có một máy đang phát sóng điện từ. Vào thời điểm t, tại điểm M trên phương truyền theo phương thẳng đứng hướng lên, vectơ cảm ứng từ đang có độ lớn cực đại và hướng về phía Nam. Khi đó, vectơ cường độ điện trường có độ lớn', [
    'A. cực đại và hướng về phía Tây.',
    'B. cực đại và hướng về phía Đông.',
    'C. cực đại và hướng về phía Bắc.',
    'D. bằng không.',
  ]],
];

const DS_DEFS: DsDef[] = [
  ['B18', 1, 141, T18_DS, 'Sơ đồ nguyên tắc hoạt động của bếp từ được mô tả như hình dưới (Xem hình tr. 141). Nhận định nào sau đây là đúng hay sai về nguyên tắc hoạt động của bếp từ?', [
    'Bếp từ hoạt động dựa trên hiện tượng cảm ứng điện từ.',
    'Nồi kim loại nóng lên được là do nhiệt sinh ra từ mặt bếp từ truyền lên nồi như bếp điện.',
    'Nguyên nhân làm nồi kim loại nóng lên là do tác dụng nhiệt của dòng điện cảm ứng sinh ra ở đáy nồi.',
    'Dòng điện cảm ứng xuất hiện ở nồi đun là do dòng Foucault.',
  ]],
  ['B18', 2, 141, T18_DS, 'Sạc điện không dây ngày càng được sử dụng rộng rãi để sạc điện thoại, đồng hồ thông minh, máy hút bụi,… Sạc điện không dây đã truyền điện từ nguồn điện đến điện thoại (Xem hình tr. 141). Nhận định nào sau đây là đúng hay sai?', [
    'Sạc điện không dây hoạt động dựa trên hiện tượng cảm ứng điện từ.',
    'Cuộn dây dẫn được nối với pin điện thoại là cuộn sơ cấp.',
    'Dòng điện nạp cho pin điện thoại di động là dòng điện xoay chiều.',
    'Nhược điểm của sạc điện không dây là hiệu suất chuyển đổi năng lượng từ mặt sạc sang thiết bị không cao và tốc độ sạc chậm hơn so với công nghệ sạc có dây.',
  ]],
  ['B19', 1, 145, T19, 'Hình vẽ mô tả sự lan truyền của một sóng điện từ trong không gian (Xem hình tr. 145). Nhận định nào sau đây là đúng hay sai?', [
    'Sóng điện từ là sóng ngang.',
    'Trong sóng điện từ, hai thành phần cường độ điện trường và cảm ứng từ dao động theo phương vuông góc với nhau và vuông góc với phương truyền sóng.',
    'Trong sóng điện từ, hai thành phần cường độ điện trường và cảm ứng từ dao động vuông pha với nhau.',
    'Sóng điện từ mang năng lượng rất lớn nên có thể lan truyền trong mọi môi trường.',
  ]],
];

export const BAI18_19_QUESTIONS: WorkbookQuestion[] = [
  ...TN_DEFS.map(makeTn),
  ...DS_DEFS.map(makeDs),
];
