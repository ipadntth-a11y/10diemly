import type { WorkbookQuestion } from '../../types';

const LESSON = 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ';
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
    id: `B15-TN-${String(num).padStart(3, '0')}`,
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
    id: `B15-DS-${String(num).padStart(3, '0')}`,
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
    id: `B15-TLN-${String(num).padStart(3, '0')}`,
    type: 'TLN',
    page,
    topic,
    prompt,
    answerKey: 'PENDING',
    points: 0.5,
  };
}

const T1 = '1.1.1. Lực từ tác dụng lên đoạn dây dẫn thẳng';
const T2 = '1.1.2. Tương tác giữa hai dòng điện thẳng song song';
const T3 = '1.1.3. Đoạn dây dẫn có khối lượng m trong từ trường';
const T4 = '1.1.4. Quy tắc momen lực & khung dây trong từ trường';
const T5 = '1.2. Đo cảm ứng từ bằng cân dòng điện';
const T6 = '1.3.1. Cảm ứng từ của dòng điện thẳng';
const T7 = '1.3.2. Cảm ứng từ của dòng điện tròn';
const T8 = '1.3.3. Cảm ứng từ trong lòng ống dây';

const TN_DEFS: TnDef[] = [
  [1, 17, T1, 'Xét đoạn dây dẫn thẳng, dài mang dòng điện đặt trong từ trường đều theo phương vuông góc với đường sức từ. Hình vẽ nào dưới đây biểu diễn đúng phương, chiều của lực từ tác dụng lên dây dẫn? (Xem hình tr. 17)', [
    'A. Hình A (Xem hình tr. 17).',
    'B. Hình B (Xem hình tr. 17).',
    'C. Hình C (Xem hình tr. 17).',
    'D. Hình D (Xem hình tr. 17).',
  ]],
  [2, 17, T1, 'Chọn hình vẽ đúng? (Xem hình 1–4 tr. 17)', [
    'A. Hình 1.',
    'B. Hình 2.',
    'C. Hình 3.',
    'D. Hình 4.',
  ]],
  [3, 17, T1, 'Trong các hình vẽ bên (tr. 17), MN là đoạn dây dẫn mang dòng điện I đặt trong từ trường đều vuông góc với mặt phẳng hình vẽ, đoạn dây MN và vectơ lực từ F đều nằm trong mặt phẳng hình vẽ. Hình vẽ đúng là', [
    'A. Hình 1.',
    'B. Hình 2.',
    'C. Hình 3.',
    'D. Hình 4.',
  ]],
  [4, 18, T1, 'Hình vẽ mô tả đoạn dây dẫn AB và lực từ tác dụng lên đoạn dây dẫn đó đều nằm trong mặt phẳng hình vẽ (tr. 18). Từ chiều của lực từ và chiều của dòng điện đã chỉ ra trong hình vẽ thì đường sức từ', [
    'A. nằm trong mặt phẳng hình vẽ và có chiều từ trái sang phải.',
    'B. nằm trong mặt phẳng hình vẽ và có chiều từ phải sang trái.',
    'C. vuông góc với mặt phẳng hình vẽ và hướng từ trước ra sau.',
    'D. vuông góc với mặt phẳng hình vẽ và hướng từ sau ra trước.',
  ]],
  [5, 18, T1, 'Lực từ tác dụng lên một đoạn dây dẫn có dòng điện chạy qua và được đặt cùng phương với cảm ứng từ', [
    'A. cùng hướng với cảm ứng từ.',
    'B. ngược hướng với cảm ứng từ.',
    'C. vuông góc với cảm ứng từ.',
    'D. bằng 0.',
  ]],
  [6, 18, T1, 'Phát biểu nào sau đây không đúng? Lực từ tác dụng lên đoạn dây mang dòng điện đặt trong từ trường', [
    'A. có phương vuông góc với mặt phẳng chứa đoạn dây và đường sức từ.',
    'B. có phương vuông góc với đoạn dây.',
    'C. có phương vuông góc với đường sức từ.',
    'D. có phương tiếp tuyến với các đường sức từ.',
  ]],
  [7, 18, T1, 'Đặt bàn tay trái sao cho các đường cảm ứng từ xuyên vào lòng bàn tay, chiều từ cổ tay đến các ngón tay là chiều dòng điện, khi đó chiều lực từ tác dụng lên dòng điện', [
    'A. ngược chiều từ cổ tay đến ngón tay.',
    'B. cùng chiều với đường sức từ.',
    'C. ngược chiều của ngón cái choãi ra 90°.',
    'D. là chiều của ngón cái choãi ra 90°.',
  ]],
  [8, 18, T1, 'Một dây dẫn được đặt nằm ngang theo hướng nam bắc trong một từ trường đều có cảm ứng từ nằm ngang hướng về phía đông. Trong dây dẫn có dòng electron chuyển động theo chiều về phía nam. Phát biểu nào sau đây là đúng?', [
    'A. Lực tác dụng lên dây có hướng là hướng đông.',
    'B. Lực tác dụng lên dây có hướng vuông góc và đi vào trang giấy.',
    'C. Lực tác dụng lên dây có hướng vuông góc và ra khỏi trang.',
    'D. Không có lực từ tác dụng lên dây.',
  ]],
  [9, 19, T1, 'Bố trí thí nghiệm khảo sát tương tác từ giữa hai dòng điện như hình vẽ (tr. 19). Đặt một vòng dây nhỏ có dòng điện chạy qua lên trên vòng dây lớn. Kết luận nào sau đây là sai?', [
    'A. Đóng công tắc K, vòng dây nhỏ bị đẩy lên phía trên.',
    'B. Lực tương tác từ của hai vòng dây càng mạnh khi dòng điện qua cuộn dây càng lớn.',
    'C. Đóng công tắc K, vòng dây nhỏ bị hút dính chặt ở phía trên vòng dây lớn.',
    'D. Không có hiện tượng nào xảy ra nếu vòng dây nhỏ không có dòng điện chạy qua.',
  ]],
  [10, 19, T1, 'Tìm phát biểu đúng trong các phát biểu sau. Một dòng điện đặt vuông góc với đường sức từ trong từ trường, chiều của lực từ tác dụng vào dòng điện sẽ không thay đổi khi', [
    'A. đổi chiều dòng điện ngược lại.',
    'B. đổi chiều cảm ứng từ ngược lại.',
    'C. đồng thời đổi chiều dòng điện và đổi chiều cảm ứng từ.',
    'D. quay dòng điện một góc 90° xung quanh đường sức từ.',
  ]],
  [11, 19, T1, 'Chỉ ra phát biểu sai.', [
    'A. Lực từ tác dụng lên đoạn dây dẫn mang dòng điện có phương vuông góc với dòng điện.',
    'B. Lực từ tác dụng lên đoạn dây dẫn mang dòng điện có phương vuông góc với đường cảm ứng từ.',
    'C. Lực từ tác dụng lên đoạn dây dẫn mang dòng điện có phương vuông góc với mặt phẳng chứa dòng điện và đường cảm ứng từ.',
    'D. Lực từ tác dụng lên đoạn dây dẫn mang dòng điện có phương tiếp tuyến với các đường cảm ứng từ.',
  ]],
  [12, 20, T1, 'Phát biểu nào sau đây không đúng?', [
    'A. Lực từ tác dụng lên một đoạn dây dẫn mang dòng điện đặt trong từ trường đều tỉ lệ thuận với cường độ dòng điện chạy qua đoạn dây dẫn.',
    'B. Lực từ tác dụng lên một đoạn dây dẫn mang dòng điện đặt trong từ trường đều tỉ lệ thuận với chiều dài của đoạn dây dẫn.',
    'C. Lực từ tác dụng lên một đoạn dây dẫn mang dòng điện đặt trong từ trường đều tỉ lệ thuận với góc hợp bởi đoạn dây dẫn và đường sức từ.',
    'D. Lực từ tác dụng lên một đoạn dây dẫn mang dòng điện đặt trong từ trường đều tỉ lệ thuận với cảm ứng từ tại điểm đặt đoạn dây dẫn.',
  ]],
  [13, 20, T1, 'Phát biểu nào dưới đây đúng? Cho một đoạn dây dẫn mang dòng điện I đặt song song với đường sức từ, chiều của dòng điện ngược chiều với chiều của đường sức từ.', [
    'A. Lực từ luôn bằng không khi tăng cường độ dòng điện.',
    'B. Lực từ tăng khi tăng cường độ dòng điện.',
    'C. Lực từ giảm khi tăng cường độ dòng điện.',
    'D. Lực từ đổi chiều khi ta đổi chiều dòng điện.',
  ]],
  [14, 20, T1, 'Một đoạn dây dẫn mang dòng điện đặt trong từ trường đều. Lực từ lớn nhất tác dụng lên đoạn dây dẫn khi đoạn dây dẫn đặt', [
    'A. song song với các đường sức từ.',
    'B. vuông góc với các đường sức từ.',
    'C. hợp với các đường sức từ góc 45°.',
    'D. hợp với các đường sức từ góc 60°.',
  ]],
  [15, 20, T1, 'Chọn phương án đúng. Một đoạn dòng điện nằm song song với đường sức từ và có chiều ngược với chiều của đường sức từ. Gọi F là lực từ tác dụng lên đoạn dòng điện đó thì', [
    'A. F > 0.',
    'B. F < 0.',
    'C. F = 0.',
    'D. Chưa kết luận được.',
  ]],
  [16, 20, T1, 'Xét dây dẫn có chiều dài L, có dòng điện I chạy qua đặt tại điểm M trong từ trường đều, chịu tác dụng của lực điện từ F. Khi thay đổi L hoặc I thì F thay đổi nhưng tỉ số nào sau đây luôn không đổi?', [
    'A. FI/(2L).',
    'B. FI/L.',
    'C. F/(IL).',
    'D. FI/(2IL).',
  ]],
  [17, 21, T1, 'Phần tử dòng điện Il được treo nằm ngang trong một từ trường đều B. Gọi α là góc hợp bởi Il và đường sức từ. Biết lực từ cân bằng với trọng lực mg của phần tử dòng điện. Chọn câu sai.', [
    'A. Từ trường nằm trong mặt phẳng nằm ngang sao cho α khác 0 và khác π.',
    'B. Lực từ trường hướng thẳng đứng từ dưới lên.',
    'C. BIl·sinα = mg.',
    'D. BIl·sinα = 2mg.',
  ]],
  [18, 21, T1, 'Một khung dây dẫn có dòng điện chạy qua nằm trong từ trường luôn luôn có xu hướng quay mặt phẳng của khung dây đến vị trí', [
    'A. vuông góc với các đường sức từ.',
    'B. song song với các đường sức từ.',
    'C. song song hoặc vuông góc với đường sức từ tùy theo chiều dòng điện chạy trong khung dây.',
    'D. tạo với các đường sức từ góc 45°.',
  ]],
  [19, 21, T1, 'Lực từ tác dụng lên một đoạn dây dẫn thẳng mang dòng điện tỉ lệ với', [
    'A. điện trở của đoạn dây.',
    'B. bình phương hiệu điện thế giữa hai đầu đoạn dây.',
    'C. căn bậc hai của hiệu điện thế giữa hai đầu đoạn dây.',
    'D. cường độ dòng điện qua đoạn dây.',
  ]],
  [20, 21, T1, 'Một đoạn dây dẫn đặt trong từ trường đều. Nếu chiều dài dây dẫn và cường độ dòng điện qua dây dẫn tăng 2 lần thì độ lớn lực từ tác dụng lên dây dẫn', [
    'A. tăng 2 lần.',
    'B. giảm 2 lần.',
    'C. tăng 4 lần.',
    'D. không đổi.',
  ]],
  [21, 21, T1, 'Đặt một dây dẫn có chiều dài là l mang dòng điện I trong từ trường có độ lớn cảm ứng từ B và tạo với cảm ứng từ góc θ. Lực từ tác dụng lên dây dẫn có độ lớn là', [
    'A. I.',
    'B. B.',
    'C. BIl·sinθ.',
    'D. sinθ.',
  ]],
  [22, 21, T1, 'Một đoạn dây có dòng điện được đặt trong một từ trường đều. Để độ lớn lực từ tác dụng lên dây đạt cực đại thì độ lớn góc α giữa vectơ phần tử dòng điện và vectơ cảm ứng từ phải bằng', [
    'A. α = 0°.',
    'B. α = 30°.',
    'C. α = 60°.',
    'D. α = 90°.',
  ]],
  [23, 22, T1, 'Một đoạn dây có dòng điện được đặt trong một từ trường đều. Để độ lớn lực từ tác dụng lên dây đạt cực tiểu thì độ lớn góc α giữa vectơ phần tử dòng điện và vectơ cảm ứng từ phải bằng', [
    'A. α = 0° hoặc α = 180°.',
    'B. α = 0° hoặc α = 60°.',
    'C. α = 0° hoặc α = 90°.',
    'D. α = 90° hoặc α = 180°.',
  ]],
  [24, 22, T1, 'Trong hình vẽ (tr. 22) đoạn dòng điện MN đặt trong mặt phẳng chứa các đường sức từ của một từ trường đều ở các vị trí khác nhau. Độ lớn lực từ tác dụng lên đoạn dòng điện MN trong hình nào lớn nhất?', [
    'A. Hình 4.',
    'B. Hình 3.',
    'C. Hình 2.',
    'D. Hình 1.',
  ]],
  [25, 22, T1, 'Trong hình vẽ (tr. 22) đoạn dòng điện MN đặt trong mặt phẳng chứa các đường sức từ của một từ trường đều ở các vị trí khác nhau. Độ lớn lực từ tác dụng lên đoạn dòng điện MN trong hình nào bé nhất?', [
    'A. Hình 4.',
    'B. Hình 3.',
    'C. Hình 2.',
    'D. Hình 1.',
  ]],
  [26, 22, T1, 'Trong biểu thức tính độ lớn của lực từ tác dụng lên đoạn dây dẫn có chiều dài l mang dòng điện F = B·I·l·sinα thì α không phải là góc tạo bởi', [
    'A. lực từ và dây dẫn mang dòng điện.',
    'B. vectơ phần tử dòng điện và các đường sức.',
    'C. dây dẫn mang dòng điện và đường sức.',
    'D. chiều dòng điện và đường sức.',
  ]],
  [27, 22, T1, 'Khi đặt đoạn dây dẫn có dòng điện trong từ trường đều có vectơ cảm ứng từ B, dây dẫn không chịu tác dụng của lực từ nếu dây dẫn đó', [
    'A. Hợp với vectơ cảm ứng từ một góc tù.',
    'B. Song song với vectơ cảm ứng từ.',
    'C. Vuông góc với vectơ cảm ứng từ.',
    'D. Hợp với vectơ cảm ứng từ một góc nhọn.',
  ]],
  [28, 23, T1, 'Một đoạn dây dài 2,0 m mang dòng điện 0,60 A được đặt trong vùng từ trường đều có độ lớn cảm ứng từ là 0,50 T, theo phương song song với phương của cảm ứng từ. Lực từ tác dụng lên dây có độ lớn là', [
    'A. 6,7 N.',
    'B. 0,30 N.',
    'C. 0,15 N.',
    'D. 0 N.',
  ]],
  [29, 23, T1, 'Một dây dẫn thẳng dài 1,4 m đặt trong từ trường đều có cảm ứng từ 0,25 T. Khi dòng điện cường độ 12 A chạy qua dây dẫn thì dây dẫn này bị tác dụng một lực bằng 2,1 N. Góc hợp bởi hướng của dòng điện chạy qua dây dẫn và hướng của cảm ứng từ gần giá trị nào nhất sau đây?', [
    'A. 29°.',
    'B. 56°.',
    'C. 45°.',
    'D. 90°.',
  ]],
  [30, 23, T1, 'Một dây dẫn thẳng có chiều dài 3,0 m mang dòng điện 6,0 A được đặt nằm ngang, hướng của dòng điện tạo với hướng bắc một góc 50° lệch về phía tây. Tại điểm này, cảm ứng từ của từ trường Trái Đất có độ lớn là 0,14·10⁻⁴ T và hướng bắc. Lực tác dụng lên dây có độ lớn là', [
    'A. 0,28·10⁻⁴ N.',
    'B. 2,5·10⁻⁴ N.',
    'C. 1,9·10⁻⁴ N.',
    'D. 1,6·10⁻⁴ N.',
  ]],
  [31, 23, T1, 'Ở gần xích đạo, từ trường Trái Đất có thành phần nằm ngang bằng 3·10⁻⁵ T còn thành phần thẳng đứng rất nhỏ. Một đường dây điện đặt nằm ngang theo hướng Đông – Tây với cường độ không đổi là 1400 A. Lực từ của Trái Đất tác dụng lên đoạn dây 100 m là', [
    'A. 19 N.',
    'B. 1,9 N.',
    'C. 4,5 N.',
    'D. 4,2 N.',
  ]],
  [32, 23, T1, 'Một đoạn dây dẫn dài l = 0,8 m đặt trong từ trường đều sao cho dây dẫn hợp với vectơ cảm ứng từ một góc 60°. Biết dòng điện I = 20 A và dây dẫn chịu một lực là F = 2·10⁻² N. Độ lớn của cảm ứng từ là', [
    'A. 0,8·10⁻³ T.',
    'B. 10⁻³ T.',
    'C. 1,4·10⁻³ T.',
    'D. 1,6·10⁻³ T.',
  ]],
  [33, 23, T1, 'Một đoạn dây dẫn dài 2 cm nằm trong từ trường, dòng điện chạy qua có cường độ 1 A. Một nam châm tạo từ trường có cường độ cảm ứng từ 0,5 T và hợp với dây dẫn một góc 30°. Lực từ tác dụng lên dây dẫn có độ lớn là', [
    'A. 10·10⁻² N.',
    'B. 0,5·10⁻² N.',
    'C. 1,0·10⁻² N.',
    'D. 50·10⁻² N.',
  ]],
  [34, 23, T1, 'Khi góc hợp bởi vectơ cảm ứng từ với đoạn dây dẫn có dòng điện là α = 90° thì lực từ tác dụng có giá trị là 0,4 N. Nếu thay đổi góc α nhỏ dần đến 0°, thì lực tác dụng thay đổi như thế nào?', [
    'A. Lực cũng giảm dần đến 0.',
    'B. Lực không đổi.',
    'C. Lực tăng lên đến 0,8 N.',
    'D. Lực giảm xuống 0,2 N.',
  ]],
  [35, 24, T1, 'Lực từ tác dụng lên đoạn dây mang dòng điện lớn nhất khi', [
    'A. Dòng điện hợp với đường sức từ một góc 60°.',
    'B. Dòng điện hợp với đường sức từ một góc 0°.',
    'C. Dòng điện hợp với đường sức từ một góc 45°.',
    'D. Dòng điện hợp với đường sức từ một góc 90°.',
  ]],
  [36, 24, T1, 'Một dây đồng dài 25 cm, có khối lượng là 10 g nằm trong từ trường 0,20 T. Cường độ dòng điện nhỏ nhất chạy qua dây gây ra lực từ có độ lớn bằng trọng lượng của dây là (lấy g = 9,8 m/s²)', [
    'A. 1,3 A.',
    'B. 1,5 A.',
    'C. 2,0 A.',
    'D. 4,9 A.',
  ]],
  [37, 24, T1, 'Một đoạn dây dẫn dài 0,80 m đặt nghiêng một góc 60° so với hướng của các đường sức từ trong một từ trường đều có cảm ứng từ 0,50 T. Khi dòng điện chạy qua đoạn dây dẫn này có cường độ 7,5 A, thì đoạn dây dẫn bị tác dụng một lực từ bằng bao nhiêu?', [
    'A. 4,2 N.',
    'B. 2,6 N.',
    'C. 3,6 N.',
    'D. 1,5 N.',
  ]],
  [38, 24, T1, 'Hai thanh ray nằm ngang, song song và cách nhau 10 cm, đặt trong từ trường đều B thẳng đứng B = 0,1 T. Một thanh kim loại đặt trên ray và vuông góc với ray. Nối ray với nguồn điện E = 12 V, điện trở trong r = 1 Ω, điện trở thanh kim loại, ray và dây nối là R = 5 Ω. Tìm lực từ tác dụng lên thanh kim loại.', [
    'A. 0,02 N.',
    'B. 0,04 N.',
    'C. 0,01 N.',
    'D. 0,03 N.',
  ]],
  [39, 24, T1, 'Một đoạn dây dẫn thẳng dài 128 cm được đặt vuông góc với các đường sức từ trong một từ trường đều có cảm ứng từ 0,83 T. Xác định lực từ tác dụng lên đoạn dây dẫn khi dòng điện chạy qua đoạn dây dẫn này có cường độ 18 A.', [
    'A. 19 N.',
    'B. 1,9 N.',
    'C. 191 N.',
    'D. 1910 N.',
  ]],
  [40, 24, T1, 'Một đoạn dây dẫn thẳng dài 89 cm được đặt vuông góc với các đường sức từ trong một từ trường đều. Cho biết khi dòng điện chạy qua đoạn dây dẫn có cường độ 23 A, thì đoạn dây dẫn này bị tác dụng một lực từ bằng 1,6 N. Xác định cảm ứng từ của từ trường đều.', [
    'A. 78·10⁻⁵ T.',
    'B. 78·10⁻³ T.',
    'C. 78 T.',
    'D. 7,8·10⁻³ T.',
  ]],
  [41, 25, T1, 'Một đoạn dây dẫn đặt trong một từ trường đều có cảm ứng từ 0,35 T. Khi dòng điện cường độ 14,5 A chạy qua đoạn dây dẫn, thì đoạn dây dẫn này bị tác dụng một lực từ bằng 1,65 N. Biết hướng của dòng điện hợp với hướng của từ trường một góc 30°. Tính độ dài của đoạn dây dẫn đặt trong từ trường.', [
    'A. 0,45 m.',
    'B. 0,25 m.',
    'C. 0,65 m.',
    'D. 0,75 m.',
  ]],
  [42, 25, T2, 'Phát biểu nào sau đây đúng?', [
    'A. Hai dòng điện thẳng song song ngược chiều thì hút nhau, cùng chiều thì đẩy nhau.',
    'B. Lực từ tương tác giữa hai dây dẫn thẳng song song đặt gần nhau có dòng điện không đổi cùng chiều chạy qua là các lực đẩy vuông góc với hai dây.',
    'C. Dòng điện và nam châm không tương tác được với nhau.',
    'D. Hai dòng điện thẳng song song cùng chiều hút nhau, ngược chiều thì đẩy nhau.',
  ]],
  [43, 25, T2, 'Bố trí một thí nghiệm như hình (tr. 25). Kết luận nào sau đây là sai?', [
    'A. Dòng điện chạy trong hai dây dẫn có chiều ngược nhau.',
    'B. Lực từ tác dụng lên hai dây dẫn mang dòng điện là lực đẩy có chiều ngược nhau và vuông góc với hai dây dẫn.',
    'C. Lực từ tác dụng lên hai dây dẫn mang dòng điện là lực hút có chiều ngược nhau và vuông góc với hai dây dẫn.',
    'D. Độ lớn lực tương tác từ giữa hai dây dẫn thay đổi khi thay đổi giá trị của biến trở.',
  ]],
  [44, 25, T2, 'Hai dây dẫn thẳng, dài, song song được đặt trong không khí. Cường độ dòng điện trong hai dây dẫn đó bằng nhau và bằng 1 A. Lực từ tác dụng lên mỗi đơn vị dài của mỗi dây bằng 2·10⁻⁵ N. Hỏi hai dây dẫn đó cách nhau bao nhiêu?', [
    'A. 0,04 m.',
    'B. 0,02 m.',
    'C. 0,01 m.',
    'D. 0,03 m.',
  ]],
  [45, 26, T2, 'Hai dây dẫn thẳng dài có dòng điện chạy qua được đặt song song và cách nhau 12 cm trong không khí, có cường độ lần lượt I₁ = 58 A và I₂. Dây dẫn thứ nhất dài 2,8 m bị dây dẫn thứ hai hút bởi một lực 3,4·10⁻³ N. Dòng điện chạy trong dây dẫn thứ hai có cường độ', [
    'A. 12,56 A và cùng chiều với dòng I₁.',
    'B. 12,56 A và ngược chiều với dòng I₁.',
    'C. 16,52 A và cùng chiều với dòng I₁.',
    'D. 16,52 A và ngược chiều với dòng I₁.',
  ]],
  [46, 26, T2, 'Có ba dòng điện thẳng, dài, song song, I₁ = 12 A; I₂ = 6 A; I₃ = 8,4 A nằm trong mặt phẳng hình vẽ (tr. 26). Khoảng cách giữa I₁, I₂ bằng a = 5 cm; giữa I₂, I₃ bằng b = 7 cm. Độ lớn lực tác dụng của các dòng I₁ và I₃ lên 1 mét của dòng điện I₂ gần giá trị nào nhất sau đây?', [
    'A. 2,41·10⁻⁵ N.',
    'B. 26,4·10⁻⁵ N.',
    'C. 45,4·10⁻⁵ N.',
    'D. 43,7·10⁻⁵ N.',
  ]],
  [47, 26, T2, 'Cho hai dây dẫn thẳng, dài, song song và một khung dây hình chữ nhật cùng nằm trong một mặt phẳng đặt trong không khí, có các dòng điện chạy qua như hình vẽ (tr. 26). Biết I₁ = 15 A; I₂ = 10 A; I₃ = 4 A; a = 15 cm; b = 10 cm; AB = 15 cm; BC = 20 cm. Độ lớn lực tổng hợp của hai dòng điện chạy trong hai dây dẫn thẳng tác dụng lên cạnh BC là', [
    'A. 30 μN.',
    'B. 26 μN.',
    'C. 8 μN.',
    'D. 24 μN.',
  ]],
  [48, 26, T2, 'Cho hai dây dẫn thẳng, dài, song song và một khung dây hình chữ nhật cùng nằm trong một mặt phẳng đặt trong không khí, có các dòng điện chạy qua như hình vẽ (tr. 26). Biết I₁ = 12 A; I₂ = 15 A; I₃ = 4 A; a = 20 cm; b = 10 cm; AB = 10 cm; BC = 20 cm. Độ lớn lực tổng hợp của hai dòng điện chạy trong hai dây dẫn thẳng tác dụng lên cạnh BC là', [
    'A. 27,2 μN.',
    'B. 26 μN.',
    'C. 11,2 μN.',
    'D. 24 μN.',
  ]],
  [49, 27, T3, 'Một đoạn dây đồng CD chiều dài l, có khối lượng m được treo ở hai đầu bằng hai sợi dây mềm, rất nhẹ, cách điện sao cho đoạn dây CD nằm ngang, tại nơi có gia tốc trọng trường g. Đưa đoạn dây đồng vào trong từ trường đều có cảm ứng từ B và các đường sức từ là những đường thẳng đứng hướng lên. Cho dòng điện qua dây CD có cường độ I sao cho BIl = 2mg thì dây treo lệch so với phương thẳng đứng một góc gần góc nào nhất sau đây?', [
    'A. 45°.',
    'B. 85°.',
    'C. 25°.',
    'D. 63°.',
  ]],
  [50, 27, T3, 'Một đoạn dây đồng CD dài 20 cm, nặng 15 g được treo ở hai đầu bằng hai sợi dây mềm, rất nhẹ, cách điện sao cho đoạn dây CD nằm ngang. Đưa đoạn dây đồng vào trong từ trường đều có cảm ứng từ B = 0,5 T và các đường sức từ là những đường thẳng đứng hướng lên. Lấy g = 10 m/s². Cho dòng điện qua dây CD có cường độ I = 2 A thì lực căng mỗi sợi dây treo có độ lớn là', [
    'A. 0,18 N.',
    'B. 0,125 N.',
    'C. 0,25 N.',
    'D. 0,36 N.',
  ]],
  [51, 27, T3, 'Một đoạn dây dẫn thẳng MN = 5 cm, khối lượng 10 g được treo vào hai sợi dây mảnh, nhẹ MC và ND sao cho MN nằm ngang và CMND nằm trong mặt phẳng thẳng đứng. Cả hệ đặt trong từ trường đều có độ lớn B = 0,25 T, có hướng thẳng đứng từ dưới lên. Cho dòng điện có cường độ I chạy qua MN thì dây treo lệch một góc 30° so với phương thẳng đứng. Lấy g = 10 m/s². Giá trị I gần giá trị nào nhất sau đây?', [
    'A. 4,62 A.',
    'B. 6,93 A.',
    'C. 4,12 A.',
    'D. 6,62 A.',
  ]],
  [52, 27, T3, 'Một đoạn dây đồng CD dài 20 cm, nặng 12 g được treo ở hai đầu bằng hai sợi dây mềm, rất nhẹ, cách điện sao cho đoạn dây CD nằm ngang. Đưa đoạn dây đồng vào trong từ trường đều có cảm ứng từ B = 0,5 T và các đường sức từ là những đường thẳng đứng hướng lên. Lấy g = 10 m/s². Cho dòng điện qua dây CD có cường độ I = 0,5 A thì lực căng mỗi sợi dây treo có độ lớn là', [
    'A. 0,13 N.',
    'B. 0,125 N.',
    'C. 0,25 N.',
    'D. 0,065 N.',
  ]],
  [53, 27, T4, 'Một khung dây dẫn hình chữ nhật ABCD, có chu vi l, có dòng điện cường độ I chạy qua, được đặt trong một từ trường đều có phương vuông góc với mặt phẳng của khung dây và có cảm ứng từ B. Lực từ tổng hợp tác dụng lên khung dây dẫn có', [
    'A. hướng vuông góc với mặt phẳng khung dây.',
    'B. hướng song song với mặt phẳng khung dây.',
    'C. độ lớn bằng 0.',
    'D. độ lớn bằng BIl.',
  ]],
  [54, 28, T4, 'Một khung dây dẫn hình chữ nhật ABCD, với AB = 30 cm, BC = 20 cm, được đặt trong một từ trường đều có phương vuông góc với mặt phẳng của khung dây và có cảm ứng từ 0,10 T. Cho dòng điện cường độ 5,0 A chạy qua khung dây dẫn theo chiều A, B, C, D thì độ lớn lực từ tác dụng lên cạnh AB, BC, CD và DA lần lượt là F₁, F₂, F₃ và F₄. Giá trị của (F₁ + 2F₂ + 3F₃ + 4F₄) là', [
    'A. 0,9 N.',
    'B. 1,8 N.',
    'C. 1,2 N.',
    'D. 4,2 N.',
  ]],
  [55, 28, T4, 'Một dây dẫn được uốn thành một khung dây có dạng hình tam giác vuông ABC có AB = 8 cm, AC = 6 cm như hình vẽ (tr. 28). Đặt khung dây vào trong từ trường đều có vectơ cảm ứng từ song song với cạnh AC, có độ lớn B = 5 T. Coi khung dây nằm cố định trong mặt phẳng hình vẽ. Khi dòng điện chạy trong khung dây có cường độ I = 5 A thì độ lớn lực từ do từ trường đều tác dụng lên các cạnh AB, BC và CA lần lượt là F₁, F₂ và F₃. Giá trị của (F₁ + F₂ + F₃) là', [
    'A. 3 N.',
    'B. 6 N.',
    'C. 5 N.',
    'D. 4 N.',
  ]],
  [56, 28, T4, 'Một dây dẫn được uốn gập thành một khung dây có dạng tam giác vuông AMN nằm trong mặt phẳng hình vẽ (tr. 28), cạnh AM = 8 cm và cạnh AN = 6 cm. Đặt khung dây vào trong từ trường đều, cảm ứng từ có độ lớn 3·10⁻³ T, có phương song song với cạnh AN và chiều từ trái sang phải. Khi dòng điện chạy trong khung dây có cường độ I = 5 A thì độ lớn lực từ do từ trường đều tác dụng lên các cạnh AM, MN và NA lần lượt là F₁, F₂ và F₃. Giá trị của (F₁ + F₂ + F₃) là', [
    'A. 3 mN.',
    'B. 2,4 mN.',
    'C. 5 mN.',
    'D. 4 mN.',
  ]],
  [57, 28, T4, 'Cho một khung dây hình chữ nhật ABCD có AB = 10√3 cm; BC = 20 cm, có dòng điện I = 5 A chạy qua đặt trong một từ trường đều có độ lớn B = 1 T, có các đường sức từ song song với mặt phẳng chứa khung dây và hợp với cạnh AD một góc α = 30° như hình vẽ (tr. 28). Độ lớn lực từ do từ trường đều tác dụng lên các cạnh AB, BC, CD và DA lần lượt là F₁, F₂, F₃ và F₄. Giá trị của (F₁ + 2F₂ + 3F₃ + 4F₄) là', [
    'A. 3 N.',
    'B. 6 N.',
    'C. 5 N.',
    'D. 4 N.',
  ]],
  [58, 28, T4, 'Một thanh dẫn điện đồng chất có khối lượng m = 10 g, dài l = 1 m được treo trong từ trường đều có phương vuông góc với mặt phẳng hình vẽ, chiều từ trong ra ngoài (tr. 28). Đầu trên O của thanh có thể quay tự do xung quanh một trục nằm ngang. Khi cho dòng điện cường độ I = 8 A qua thanh thì đầu dưới M của thanh di chuyển một đoạn d = 26 cm. Lấy g = 9,8 m/s². Độ lớn cảm ứng từ B là', [
    'A. 3,18·10⁻⁴ T.',
    'B. 5,6·10⁻⁶ T.',
    'C. 3,185 mT.',
    'D. 3,149·10⁻³ T.',
  ]],
  [59, 29, T4, 'Dùng một dây đồng gập lại thành ba cạnh của một hình chữ nhật. Hai đầu M, N có thể quay xung quanh một trục cách điện nằm ngang như trên hình vẽ (tr. 29). Khung dây được đặt trong từ trường đều có độ lớn cảm ứng từ B = 0,03 T, có phương thẳng đứng, có chiều từ dưới lên trên. Khi cho dòng điện cường độ I = 5 A chạy vào khung thì khung lệch ra khỏi mặt phẳng thẳng đứng, khi đó cạnh KS cách mặt phẳng thẳng đứng 1 cm. Cho MK = NS = a = 10 cm, KS = b = 15 cm. Lấy g = 10 m/s². Khối lượng của khung dây gần giá trị nào nhất sau đây?', [
    'A. 31,5 g.',
    'B. 32,5 g.',
    'C. 33,5 g.',
    'D. 31,3 g.',
  ]],
  [60, 29, T5, 'Quan sát hình vẽ bố trí thí nghiệm để đo cảm ứng từ bằng cân “dòng điện” (tr. 29), ý nào sau đây không đúng.', [
    'A. Bộ phận số (4) là nam châm vĩnh cửu.',
    'B. Công tắc (5), (6) có tác dụng đảo chiều dòng điện qua nam châm và khung dây.',
    'C. Hai núm xoay (1), (2) dùng để điều chỉnh cường độ dòng điện qua khung dây và nam châm.',
    'D. Quả nặng (10) là đối trọng để điều chỉnh trạng thái cân bằng của đòn cân.',
  ]],
  [61, 29, T5, 'Công thức nào sau đây được dùng để xác định độ lớn cảm ứng từ B trong thí nghiệm đo cảm ứng từ bằng cân “dòng điện”?', [
    'A. B = F / (NIl·sinθ).',
    'B. B = F / (NI·sinθ).',
    'C. B = I / (FIl·sinθ).',
    'D. B = F / (Nl·sinθ).',
  ]],
  [62, 30, T5, 'Để đo cảm ứng từ của một nam châm, một học sinh bố trí thí nghiệm như hình bên dưới (tr. 30). Khi cho dòng điện có cường độ I (A) chạy qua đoạn dây dẫn có phần nằm trong từ trường của nam châm là l, cân chỉ giá trị m. Lấy g = 9,8 m/s². Độ lớn cảm ứng từ được xác định bằng công thức', [
    'A. B = (I·l)/(mg).',
    'B. B = (m·g·I)/l.',
    'C. B = (m·g)/(l·I).',
    'D. B = I/(m·g·l).',
  ]],
  [63, 30, T5, 'Để đo cảm ứng từ của một nam châm, một học sinh bố trí thí nghiệm như hình (tr. 30). Khi cho dòng điện có cường độ 0,6 A chạy qua đoạn dây dẫn có phần nằm trong từ trường của nam châm là 5 cm, cân chỉ giá trị 0,64 g. Lấy g = 9,8 m/s². Độ lớn cảm ứng từ đo được bằng', [
    'A. 2,1 T.',
    'B. 0,21 T.',
    'C. 0,43 T.',
    'D. 4,3 T.',
  ]],
  [64, 30, T5, 'Khi đo cảm ứng từ bằng phương pháp cân dòng điện, một học sinh bố trí thí nghiệm như hình (tr. 30). Sau khi hiệu chỉnh cân về số 0, thay đổi lần lượt các giá trị cường độ dòng điện chạy qua dây dẫn và ghi lại số chỉ của cân. Đồ thị biểu diễn sự thay đổi chỉ số của cân m (kg) theo cường độ dòng điện I (A) có góc nghiêng α (hình tr. 30). Biểu thức nào sau đây đúng?', [
    'A. tanα = (B·g)/l.',
    'B. tanα = (B·g)/m.',
    'C. tanα = (B·l)/g.',
    'D. tanα = (B·m)/g.',
  ]],
  [65, 31, T5, 'Trong giờ thực hành đo độ lớn cảm ứng từ bằng “cân dòng điện” (θ = 90°; L = 0,08 m; N = 200 vòng), một học sinh thu được bảng số liệu (tr. 31): lần 1 (I = 0,2 A; F₁ = 0,220 N; F₂ = 0,280 N), lần 2 (I = 0,4 A; F₁ = 0,220 N; F₂ = 0,330 N), lần 3 (I = 0,6 A; F₁ = 0,220 N; F₂ = 0,390 N). Giá trị trung bình của cảm ứng từ bằng', [
    'A. 0,014 T.',
    'B. 0,018 T.',
    'C. 0,019 T.',
    'D. 0,017 T.',
  ]],
  [66, 31, T6, 'Một Tesla bằng', [
    'A. 50 N·A⁻¹·m⁻¹.',
    'B. 100 N·A⁻¹·m⁻¹.',
    'C. 1 N·A⁻¹·m⁻¹.',
    'D. 1000 N·A⁻¹·m⁻¹.',
  ]],
  [67, 31, T6, 'Hình nào sau đây mô tả đúng hướng của vectơ cảm ứng từ B xung quanh dòng điện thẳng dài? (Xem hình tr. 31)', [
    'A. Hình A (Xem hình tr. 31).',
    'B. Hình B (Xem hình tr. 31).',
    'C. Hình C (Xem hình tr. 31).',
    'D. Hình D (Xem hình tr. 31).',
  ]],
  [68, 31, T6, 'Hình vẽ nào dưới đây xác định đúng hướng của vectơ cảm ứng từ tại M gây ra bởi dòng điện trong dây dẫn thẳng dài vô hạn? (Xem hình tr. 31 · Có 2 hình đúng)', [
    'A. Hình A (Xem hình tr. 31).',
    'B. Hình B (Xem hình tr. 31).',
    'C. Hình C (Xem hình tr. 31).',
    'D. Hình D (Xem hình tr. 31).',
  ]],
  [69, 32, T6, 'Hình vẽ nào sau đây xác định sai hướng của vectơ cảm ứng từ tại M gây ra bởi dòng điện trong dây dẫn thẳng dài vô hạn? (Xem hình tr. 32)', [
    'A. Hình A (Xem hình tr. 32).',
    'B. Hình B (Xem hình tr. 32).',
    'C. Hình C (Xem hình tr. 32).',
    'D. Hình D (Xem hình tr. 32).',
  ]],
  [70, 32, T6, 'Đặt hai dây dẫn thẳng có dòng điện I₁ và I₂ chạy qua trong cùng một mặt phẳng, nằm vuông góc với nhau như hình (tr. 32). Tại 4 điểm M, N, P, Q, các điểm có vectơ cảm ứng từ do hai dây dẫn gây ra ngược hướng với nhau là', [
    'A. M và N.',
    'B. N và P.',
    'C. P và M.',
    'D. Q và N.',
  ]],
  [71, 32, T6, 'Hình vẽ nào dưới đây xác định đúng hướng của vectơ cảm ứng từ tại tâm dây dẫn tròn gây ra bởi dòng điện trong dây dẫn tròn? (Xem hình tr. 32)', [
    'A. Hình A (Xem hình tr. 32).',
    'B. Hình B (Xem hình tr. 32).',
    'C. Hình C (Xem hình tr. 32).',
    'D. Hình D (Xem hình tr. 32).',
  ]],
  [72, 32, T6, 'Trong các hình vẽ sau (tr. 32), hình vẽ nào biểu diễn đúng hướng của vectơ cảm ứng từ do dòng điện chạy trong dây dẫn tròn gây ra tại tâm vòng dây?', [
    'A. Hình A (Xem hình tr. 32).',
    'B. Hình B (Xem hình tr. 32).',
    'C. Hình C (Xem hình tr. 32).',
    'D. Hình D (Xem hình tr. 32).',
  ]],
  [73, 33, T6, 'Trong các hình vẽ sau (tr. 33), hình vẽ nào biểu diễn sai hướng của vectơ cảm ứng từ do dòng điện chạy trong dây dẫn tròn gây ra tại tâm vòng dây?', [
    'A. Hình A (Xem hình tr. 33).',
    'B. Hình B (Xem hình tr. 33).',
    'C. Hình C (Xem hình tr. 33).',
    'D. Hình D (Xem hình tr. 33).',
  ]],
  [74, 33, T6, 'Hình vẽ trên (tr. 33) có hai kim nam châm bị vẽ sai chiều. Hãy chỉ ra đó là kim nam châm nào.', [
    'A. (1) và (2).',
    'B. (1) và (4).',
    'C. (3) và (4).',
    'D. (2) và (5).',
  ]],
  [75, 33, T6, 'Các đường sức từ ở trong lòng ống dây có dòng điện một chiều chạy qua có những đặc điểm gì?', [
    'A. Là những đường thẳng song song, cách đều nhau và vuông góc với trục của ống dây.',
    'B. Là những vòng tròn cách đều nhau, có tâm nằm trên trục của ống dây.',
    'C. Là những đường thẳng song song, cách đều nhau và hướng từ cực Bắc đến cực Nam của ống dây.',
    'D. Là những đường thẳng song song, cách đều nhau và hướng từ cực Nam đến cực Bắc của ống dây.',
  ]],
  [76, 33, T6, 'Đặt ống dây có thanh nam châm như hình (tr. 33). Đóng mạch điện ta thấy thanh nam châm bị đẩy ra xa. Thông tin nào sau đây là sai?', [
    'A. Khi đóng mạch điện ống dây có tác dụng như một nam châm.',
    'B. Khi đóng mạch điện đầu P của ống dây là cực từ Nam.',
    'C. Đầu A của nam châm là cực từ Nam.',
    'D. Đầu A của nam châm là cực từ Bắc.',
  ]],
  [77, 34, T6, 'Độ lớn cảm ứng từ tại một điểm cách dây dẫn thẳng dài vô hạn mang dòng điện một đoạn r được cho bởi công thức B = 2·10⁻⁷·I/r. Tại vị trí cách dây dẫn 20 cm đo được độ lớn cảm ứng từ 1,2 T. Tại vị trí cách dây dẫn 60 cm có độ lớn cảm ứng từ là', [
    'A. 0,4 T.',
    'B. 0,8 T.',
    'C. 1,0 T.',
    'D. 1,2 T.',
  ]],
  [78, 34, T6, 'Độ lớn cảm ứng từ tại một điểm cách dây dẫn thẳng dài vô hạn mang dòng điện 1 A một đoạn r được cho bởi công thức B = 2·10⁻⁷·I/r. Cảm ứng từ tại một điểm cách dây 10 cm có độ lớn là', [
    'A. 2·10⁻⁶ T.',
    'B. 2·10⁻⁵ T.',
    'C. 5·10⁻⁶ T.',
    'D. 0,5·10⁻⁶ T.',
  ]],
  [79, 34, T6, 'Độ lớn cảm ứng từ tại một điểm cách dây dẫn thẳng dài vô hạn mang dòng điện một đoạn r được cho bởi công thức B = 2·10⁻⁷·I/r. Biết cường độ dòng điện chạy trong dây dẫn là 5 A, cảm ứng từ đo được tại một điểm M có độ lớn 4·10⁻⁵ T. Điểm M cách dây một khoảng bằng', [
    'A. 25 cm.',
    'B. 10 cm.',
    'C. 5,0 cm.',
    'D. 2,5 cm.',
  ]],
  [80, 34, T6, 'Một dòng điện có cường độ I = 5 A chạy trong một dây dẫn thẳng, dài. Hai điểm M, N nằm trong mặt phẳng hình vẽ, trong không khí chứa dòng điện và M, N cách dòng điện đều bằng d = 4 cm (tr. 34). Cảm ứng từ tại', [
    'A. M có phương thẳng góc với mặt phẳng hình vẽ, chiều từ ngoài vào trong.',
    'B. N có phương thẳng góc với mặt phẳng hình vẽ, chiều từ trong ra ngoài.',
    'C. M có độ lớn 2,5·10⁻⁵ T.',
    'D. N có độ lớn 1,5·10⁻⁵ T.',
  ]],
  [81, 35, T6, 'Dòng điện chạy qua một dây dẫn thẳng dài đặt nằm ngang trong không khí gây ra tại một điểm cách nó 4,5 cm một cảm ứng từ có độ lớn 2,8·10⁻⁵ T. Độ lớn của cảm ứng từ do dòng điện này gây ra tại điểm cách nó 10 cm là', [
    'A. 1,26·10⁻⁵ T.',
    'B. 1,24·10⁻⁵ T.',
    'C. 1,38·10⁻⁵ T.',
    'D. 8,6·10⁻⁵ T.',
  ]],
  [82, 35, T6, 'Dòng điện thẳng dài I và hai điểm M, N nằm trong cùng mặt phẳng, nằm hai phía so với dòng điện sao cho MN vuông góc với dòng điện. Gọi O là điểm thuộc đoạn MN sao cho OM = 1,5·ON. Nếu độ lớn cảm ứng từ tại M và N lần lượt là B_M = 2,8·10⁻⁵ T, B_N = 4,8·10⁻⁵ T thì độ lớn cảm ứng từ tại O là', [
    'A. 3,36·10⁻⁵ T.',
    'B. 16,8·10⁻⁵ T.',
    'C. 3,5·10⁻⁵ T.',
    'D. 56·10⁻⁵ T.',
  ]],
  [83, 35, T6, 'Hai dây dẫn thẳng, rất dài, đặt song song, cách nhau 20 cm trong không khí, có hai dòng điện ngược chiều, có cường độ lần lượt là I₁ = 12 A; I₂ = 15 A chạy qua. Xác định độ lớn cảm ứng từ tổng hợp do hai dòng điện này gây ra tại điểm M cách dây dẫn mang dòng I₁ là 15 cm và cách dây dẫn mang dòng I₂ là 5 cm.', [
    'A. 7,6·10⁻⁵ T.',
    'B. 4,4·10⁻⁵ T.',
    'C. 3,8·10⁻⁵ T.',
    'D. 8,6·10⁻⁵ T.',
  ]],
  [84, 35, T6, 'Hai dây dẫn thẳng, rất dài, đặt song song, cách nhau 10 cm trong không khí, có hai dòng điện ngược chiều, có cường độ lần lượt là I₁ = 6 A; I₂ = 12 A chạy qua. Xác định độ lớn cảm ứng từ tổng hợp do hai dòng điện này gây ra tại điểm M cách dây dẫn mang dòng I₁ là 5 cm và cách dây dẫn mang dòng I₂ là 15 cm.', [
    'A. 7,6·10⁻⁵ T.',
    'B. 4,4·10⁻⁵ T.',
    'C. 0,8·10⁻⁵ T.',
    'D. 4,0·10⁻⁵ T.',
  ]],
  [85, 35, T7, 'Một vòng dây tròn đặt trong chân không có bán kính R mang dòng điện có cường độ I thì cảm ứng từ tại tâm vòng dây là 10 μT. Nếu cho dòng điện trên qua vòng dây có bán kính 4R thì cảm ứng từ tại tâm vòng dây có độ lớn là', [
    'A. 6·10⁻⁶ T.',
    'B. 1,2·10⁻⁶ T.',
    'C. 15·10⁻⁶ T.',
    'D. 2,5·10⁻⁶ T.',
  ]],
  [86, 35, T7, 'Khi cho dòng điện cường độ 10 A chạy qua một vòng dây dẫn đặt trong không khí thì cảm ứng từ tại tâm của vòng dây dẫn có độ lớn là 2,1·10⁻⁴ T. Xác định bán kính của vòng dây.', [
    'A. 5,0 cm.',
    'B. 0,30 cm.',
    'C. 3,0 cm.',
    'D. 2,5 cm.',
  ]],
  [87, 36, T7, 'Khung dây tròn đặt trong không khí bán kính 30 cm có 100 vòng dây. Cường độ dòng điện qua khung dây là 0,3/π A. Độ lớn cảm ứng từ tại tâm khung dây là', [
    'A. 4·10⁻⁵ T.',
    'B. 2·10⁻⁵ T.',
    'C. 6,28·10⁻⁵ T.',
    'D. 9,42·10⁻⁵ T.',
  ]],
  [88, 36, T7, 'Một dây dẫn rất dài, cách điện được căng thẳng, trong đó có một đoạn nhỏ ở khoảng giữa dây được uốn thành một vòng tròn bán kính 1,5 cm. Cho dòng điện cường độ I = 3 A chạy trong dây dẫn như hình vẽ (tr. 36). Độ lớn cảm ứng từ tại tâm O của vòng tròn là', [
    'A. 16,57·10⁻⁵ T.',
    'B. 8,57·10⁻⁵ T.',
    'C. 9,7·10⁻⁵ T.',
    'D. 10,7·10⁻⁵ T.',
  ]],
  [89, 36, T8, 'Ống dây hình trụ dài 30 cm đặt trong không khí có 100 vòng dây. Cường độ dòng điện qua ống dây là 0,3/π A. Độ lớn cảm ứng từ trong lòng ống dây là', [
    'A. 4·10⁻⁵ T.',
    'B. 2·10⁻⁵ T.',
    'C. 6,28·10⁻⁵ T.',
    'D. 9,42·10⁻⁵ T.',
  ]],
  [90, 36, T8, 'Một ống dây dài 20 cm, có 1200 vòng dây đặt trong không khí. Độ lớn cảm ứng từ bên trong ống dây là 75·10⁻³ T. Cường độ dòng điện chạy trong ống dây là', [
    'A. 5 A.',
    'B. 9,9 A.',
    'C. 15 A.',
    'D. 20 A.',
  ]],
  [91, 36, T8, 'Xác định số vòng dây có trên mỗi mét dọc theo chiều dài của ống dây dẫn hình trụ đặt trong không khí (không lõi sắt) để cảm ứng từ bên trong ống dây dẫn có độ lớn 8,2·10⁻³ T khi dòng điện trong ống dây dẫn có cường độ 4,35 A.', [
    'A. 1500 vòng/m.',
    'B. 3000 vòng/m.',
    'C. 1800 vòng/m.',
    'D. 900 vòng/m.',
  ]],
  [92, 36, T8, 'Một dây dẫn đường kính tiết diện d = 0,5 mm được phủ một lớp sơn cách điện mỏng và quấn một lớp thành một ống dây, các vòng dây quấn sát nhau. Cho dòng điện có cường độ I = 2 A chạy qua ống dây. Độ lớn cảm ứng từ tại một điểm trên trục trong ống dây là', [
    'A. 6,2·10⁻³ T.',
    'B. 4·10⁻³ T.',
    'C. 5·10⁻³ T.',
    'D. 3·10⁻³ T.',
  ]],
];

const TDS = '2. Trắc nghiệm Đúng / Sai · Lực từ & Cảm ứng từ';

const DS_DEFS: DsDef[] = [
  [1, 37, TDS, 'Một dây dẫn thẳng dài, mang dòng điện I được bố trí xuyên qua một tấm giấy bìa tại điểm X như hình bên (tr. 37).', [
    'a) Vectơ cảm ứng từ B do dòng điện I gây ra tại điểm Y có chiều như hình vẽ.',
    'b) Tại điểm Z, vectơ cảm ứng từ do dòng điện I gây ra có chiều và độ lớn bằng với vectơ cảm ứng từ tại điểm Y.',
    'c) Nếu tịnh tiến đoạn dây dẫn sang vị trí Y thì vectơ cảm ứng từ tại điểm X do dòng điện I gây ra có chiều và độ lớn bằng với vectơ cảm ứng từ tại điểm Y trước khi tịnh tiến.',
    'd) Nếu bố trí thêm một dây dẫn thứ hai song song với dây dẫn đã cho, đi qua điểm Y và mang dòng điện I\' cùng chiều với I thì vectơ cảm ứng từ tại điểm Z có chiều như cũ nhưng độ lớn tăng lên.',
  ]],
  [2, 37, TDS, 'Một đoạn dây dẫn MN có khối lượng m, độ dài L, mang dòng điện I, được giữ lơ lửng trong một mặt phẳng nằm ngang nhờ một từ trường đều có các đường sức từ hợp một góc θ với đoạn dây và cũng nằm trong mặt phẳng ngang như hình (tr. 37).', [
    'a) Dòng điện qua đoạn dây có chiều từ M sang N.',
    'b) Cường độ dòng điện qua đoạn dây là I = mg/(B·L·sinθ).',
    'c) Khi đoạn dây quay tròn trong mặt phẳng nằm ngang thì lực từ tác dụng lên nó có độ lớn không đổi.',
    'd) Nếu đồng thời đổi chiều của các đường sức từ và chiều dòng điện thì lực từ tác dụng lên đoạn dây vẫn có chiều như cũ.',
  ]],
  [3, 38, TDS, 'Theo lí thuyết cổ điển, mô hình nguyên tử hydrogen gồm electron quay quanh hạt nhân trên quỹ đạo tròn có bán kính 5,3·10⁻¹¹ m với tốc độ v (Xem hình tr. 38).', [
    'a) Sự chuyển động của electron quanh hạt nhân tạo nên dòng điện tròn.',
    'b) Tốc độ của electron không phụ thuộc vào chuyển động nhiệt của nguyên tử hydrogen.',
    'c) Chiều của vectơ cảm ứng từ do dòng điện này tạo ra tại tâm của nguyên tử được biểu diễn như hình bên.',
    'd) Độ lớn cảm ứng từ do dòng điện này gây ra tại vị trí hạt nhân có giá trị không đổi.',
  ]],
  [4, 38, TDS, 'Để làm tăng từ trường của nam châm điện ta cần:', [
    'a) Tăng cường độ dòng điện của nó.',
    'b) Đảo ngược chiều dòng điện trong nó.',
    'c) Thay lõi sắt của nó bằng lõi nhôm.',
    'd) Giữ nguyên cường độ dòng điện, tăng số vòng dây của nó.',
  ]],
  [5, 38, TDS, 'Hai dây thẳng dài nằm song song với nhau và cách nhau một đoạn 4,00 cm như hình vẽ (tr. 38). Điểm M cách dây có dòng điện I₂ một đoạn là 4,00 cm. Dòng điện trong hai dây này có cùng cường độ là 5,00 A, nhưng ngược chiều nhau. Biết B = 2,0·10⁻⁷·(I/r).', [
    'a) Cảm ứng từ do dòng điện I₂ gây ra tại M có chiều hướng sang trái.',
    'b) Cảm ứng từ do dòng điện I₁ gây ra tại M có độ lớn 1,25·10⁻⁵ T.',
    'c) Cảm ứng từ do dòng điện I₁ gây ra tại M có chiều hướng sang phải.',
    'd) Cảm ứng từ do cả hai dòng điện gây ra tại M có độ lớn là 1,25·10⁻⁵ T.',
  ]],
  [6, 39, TDS, 'Hai dây dẫn thẳng song song dài vô hạn và đồng phẳng cách nhau 10 cm đặt trong không khí. Dòng điện chạy trong 2 dây dẫn ngược chiều nhau và có cường độ I₁ = 10 A, I₂ = 20 A. Biết B = 2,0·10⁻⁷·(I/r).', [
    'a) Vectơ cảm ứng từ do hai dòng điện I₁ và I₂ gây ra tại điểm ở giữa hai dây (trên đoạn nối hai dây) cùng chiều nhau, nhưng tại các điểm ngoài khoảng hai dây ngược chiều nhau.',
    'b) Độ lớn cảm ứng từ do dòng điện I₁ gây ra tại điểm M cách đó 5 cm là 2·10⁻⁵ T.',
    'c) Lực tương tác giữa hai dây dẫn là lực đẩy.',
    'd) Độ lớn lực tương tác trên mỗi mét chiều dài giữa hai dây dẫn là 4·10⁻⁴ N/m.',
  ]],
  [7, 39, TDS, 'Hai dây dẫn thẳng, rất dài, đặt song song, cách nhau 20 cm trong không khí, có hai dòng điện ngược chiều nhau. Cường độ dòng điện chạy qua mỗi dây I₁ = I₂ = 12 A. Gọi M là một điểm cách dây mang dòng điện I₁ 16 cm và cách dây mang dòng I₂ 12 cm. Biết B = 2,0·10⁻⁷·(I/r).', [
    'a) Vectơ cảm ứng từ B₁ và B₂ do dòng điện I₁ và I₂ gây ra tại M có phương vuông góc với nhau.',
    'b) Lực tương tác giữa hai dòng điện là lực hút.',
    'c) Độ lớn vectơ cảm ứng từ tại M do dòng điện I₁ và I₂ gây ra lần lượt là 1,5·10⁻⁵ T và 2·10⁻⁵ T.',
    'd) Cảm ứng từ tổng hợp tại M có độ lớn là 2,5·10⁻⁵ T.',
  ]],
  [8, 40, TDS, 'Thiết lập một thí nghiệm cân dòng điện như hình vẽ (tr. 40), khung dây gồm 100 vòng, cạnh a = 5 cm. Cho dòng điện I = 5 A chạy qua khung dây.', [
    'a) Các lực tác dụng vào khung dây gồm: Trọng lực P của khung dây, lực từ F tác dụng vào cạnh dưới của khung.',
    'b) Lực từ F tác dụng vào cạnh dưới của khung hướng thẳng đứng xuống dưới.',
    'c) Điều kiện để cân thăng bằng là: m₁·g = P - N·I·B·l.',
    'd) Nếu xoay nam châm 180° để đổi chiều từ trường thì phải thêm vào đĩa cân bên kia một quả cân có khối lượng 200 g thì cân mới thăng bằng. Độ lớn cảm ứng từ của nam châm bằng 0,04 T.',
  ]],
  [9, 40, TDS, 'Một đoạn dây dẫn nằm ngang được giữ cố định ở vùng từ trường đều trong khoảng không gian giữa hai cực của nam châm. Nam châm này được đặt trên một cái cân, phần nằm trong từ trường của đoạn dây dẫn có chiều dài là 1,0 cm. Khi không có dòng điện chạy trong đoạn dây, số chỉ của cân là 500,68 g. Khi có dòng điện cường độ 0,34 A chạy trong đoạn dây, số chỉ của cân là 500,12 g. Lấy g = 9,8 m/s².', [
    'a) Số chỉ của cân giảm đi chứng tỏ có một lực tác dụng vào cân theo chiều thẳng đứng lên trên.',
    'b) Lực tác dụng làm cho số chỉ của cân giảm là lực từ tác dụng lên đoạn dây và có chiều hướng lên.',
    'c) Dòng điện trong dây có chiều từ trái sang phải.',
    'd) Độ lớn cảm ứng từ giữa các cực của nam châm là 0,16 T.',
  ]],
  [10, 41, TDS, 'Bố trí thí nghiệm xác định độ lớn cảm ứng từ của nam châm bằng phương pháp “cân dòng điện” như hình vẽ (tr. 41). Đặt nam châm này lên một cái cân và hiệu chỉnh cân về số 0. Đoạn dây dẫn nằm trong từ trường của nam châm có chiều dài 3 cm. Cho dòng điện có cường độ 0,45 A chạy qua dây dẫn. Lấy g = 10 m/s².', [
    'a) Nếu cho dòng điện qua theo chiều từ M đến N, số chỉ của cân tăng lên.',
    'b) Số chỉ của cân tăng lên chứng tỏ có một lực tác dụng vào cân hướng thẳng đứng xuống dưới.',
    'c) Trọng lực của nam châm là nguyên nhân làm số chỉ của cân tăng.',
    'd) Nếu cân chỉ 0,34 gam thì độ lớn cảm ứng từ của nam châm bằng 0,25 T.',
  ]],
  [11, 41, TDS, 'Đoạn dây AB có chiều dài L = 20 cm, khối lượng m = 10 g được treo nằm ngang trong một từ trường đều có vectơ cảm ứng từ thẳng đứng. Hai dây treo thẳng đứng, mảnh và nhẹ, chiều dài mỗi dây l = 40 cm. Cho dòng điện I = 2 A qua dây AB thì dây bị lệch sang một bên và cân bằng khi dây treo lệch góc 30° so với phương thẳng đứng. Bỏ qua mọi ma sát và lực cản.', [
    'a) Các lực tác dụng lên đoạn dây AB gồm: Trọng lực của đoạn dây P, lực từ F.',
    'b) Đoạn dây AB cân bằng nên: P + F + 2T = 0.',
    'c) Độ lớn cảm ứng từ bằng 0,14 T.',
    'd) Lực căng của mỗi sợi dây có độ lớn bằng √3/15 (N).',
  ]],
  [12, 42, TDS, 'Quan sát mô hình loa điện động và đồ thị điện áp u(t) nối vào loa được mô tả như hình (tr. 42).', [
    'a) Khi cho dòng điện không đổi vào hai điểm nối tín hiệu thì loa chỉ phát ra âm với tần số không đổi.',
    'b) Loa hoạt động dựa trên hiện tượng cảm ứng điện từ.',
    'c) Khi có dòng điện chạy qua cuộn dây thì nam châm vĩnh cửu sẽ dao động làm cho màng loa dao động với tần số âm.',
    'd) Nếu nối hai điểm nối tín hiệu vào loa với điện áp biểu diễn như đồ thị thì tần số âm loa phát ra là 13333 Hz.',
  ]],
];

const C1 = '3.1.1. Lực từ tác dụng lên đoạn dây dẫn';
const C2 = '3.1.2. Tương tác giữa hai dòng điện thẳng song song';
const C3 = '3.1.3. Cân bằng đoạn dây trong từ trường';
const C4 = '3.1.4. Momen ngẫu lực & quy tắc momen';
const C5 = '3.1.5. Chuyển động thanh kim loại trên hai thanh ray';
const C6 = '3.2. Thí nghiệm cân dòng điện';
const C7 = '3.3.1. Cảm ứng từ của dòng điện thẳng & nguyên lí chồng chất';
const C8 = '3.3.2. Cảm ứng từ của dòng điện tròn';
const C9 = '3.3.3. Cảm ứng từ trong lòng ống dây';

const TLN_DEFS: TlnDef[] = [
  [1, 42, C1, 'Một dây dẫn có chiều dài L = 1,2 m, được đặt trong từ trường đều có độ lớn B = 5·10⁻² T. Cường độ dòng điện chạy trong dây dẫn có giá trị 3 A. Hãy xác định độ lớn của lực từ tác dụng lên dây dẫn (N) trong các trường hợp a) vuông góc | b) song song | c) hợp góc 45° (làm tròn 2 chữ số thập phân).'],
  [2, 43, C1, 'Một đoạn dây dẫn dài 5 cm đặt trong từ trường đều và vuông góc với vectơ cảm ứng từ. Dòng điện chạy qua dây có cường độ 0,75 A. Lực từ tác dụng lên đoạn dây đó là 3·10⁻² N. Độ lớn cảm ứng từ bằng bao nhiêu Tesla? (kết quả lấy sau dấu phẩy 1 chữ số)'],
  [3, 43, C1, 'Một đoạn dây dẫn dài 10 cm đặt trong từ trường đều, hợp với vectơ cảm ứng từ một góc 30°. Dòng điện có cường độ 2 A chạy qua dây dẫn thì lực từ tác dụng lên đoạn dây dẫn có độ lớn là 4·10⁻² N. Độ lớn cảm ứng từ bằng bao nhiêu Tesla? (kết quả lấy sau dấu phẩy 1 chữ số)'],
  [4, 43, C1, 'Một dây dẫn thẳng MN có chiều dài 6 cm, có cường độ dòng điện I = 5 A chạy qua đặt trong từ trường đều có cảm ứng từ B = 0,5 T. Lực từ tác dụng lên đoạn dây dẫn có độ lớn F = 7,5·10⁻² N. Tính góc hợp bởi đoạn dây mang dòng điện và vectơ cảm ứng từ (độ).'],
  [5, 44, C1, 'Một đoạn dây dài L đặt trong từ trường đều có cảm ứng từ B = 0,5 T hợp với đường cảm ứng từ một góc 30°. Dòng điện qua dây có cường độ 0,5 A, thì lực từ tác dụng lên đoạn dây là 4·10⁻² N. Chiều dài đoạn dây dẫn bằng bao nhiêu cm?'],
  [6, 44, C1, 'Một đoạn dây dẫn dài L = 0,5 m đặt trong từ trường đều sao cho dây dẫn hợp với vectơ cảm ứng từ một góc 45°. Biết cảm ứng từ B = 0,2 T và dây dẫn chịu lực từ F = 4·10⁻² N. Tính cường độ dòng điện chạy qua dây dẫn (A). (Kết quả làm tròn đến hai chữ số thập phân)'],
  [7, 44, C1, 'Một đoạn dây dẫn dài 5 cm được đặt trong từ trường đều và vuông góc với cảm ứng từ B. Cường độ dòng điện qua đoạn dây là 0,75 A, lực từ tác dụng lên đoạn dây có độ lớn là 3·10⁻³ N. Bỏ qua sự ảnh hưởng của từ trường Trái Đất lên đoạn dây. Xác định độ lớn của B (T, kết quả lấy sau dấu phẩy 2 chữ số).'],
  [8, 45, C1, 'Một đoạn dây dẫn dài 0,3 m mang dòng điện có độ lớn 3 A hướng theo phương nằm ngang, từ trái sang phải. Đoạn dây này nằm trong một từ trường có độ lớn cảm ứng từ là 0,02 T. Trong mặt phẳng thẳng đứng chứa đoạn dây nằm ngang, cảm ứng từ hướng sang phải, xiên lên so với chiều dòng điện một góc 30°. Lực từ tác dụng lên đoạn dây có độ lớn là bao nhiêu mN và hướng như thế nào?'],
  [9, 45, C1, 'Một dây dẫn được gập thành khung dây dạng tam giác vuông MNP (hình tr. 45). Biết MN = 30 cm, NP = 40 cm. Đặt khung dây vào từ trường đều B = 0,01 T (B vuông góc với mặt phẳng hình vẽ, chiều từ ngoài vào trong). Cho dòng điện I = 10 A vào khung có chiều MNPM. Tính lực từ tác dụng vào các cạnh MN | NP | PM (N).'],
  [10, 46, C1, 'Một khung dây dẫn được gập thành khung dây dạng tam giác vuông cân MNP. Biết MN = NP = 10 cm. Đặt khung dây vào từ trường B = 0,01 T nằm trong mặt phẳng khung, song song với NP. Cho dòng điện I = 10 A vào khung có chiều MNPM. Lực từ tác dụng vào các cạnh MN | NP | PM (N) là bao nhiêu?'],
  [11, 47, C2, 'Hai dây dẫn dài, đặt song song với nhau và cách nhau 10 cm đặt trong không khí. Dòng điện chạy trong dây dẫn có cường độ là I₁ = 2 A, I₂ = 5 A. Tính a) lực từ tác dụng lên 1 m chiều dài (N) | b) lực từ tác dụng lên đoạn 0,2 m (N).'],
  [12, 47, C2, 'Hai dòng điện có cường độ 4,0 A và 6,0 A chạy ngược chiều nhau trong hai dây dẫn thẳng dài song song, đặt cách nhau 5,0 cm trong không khí. Gọi F₂₁ và F₁₂ lần lượt là độ lớn lực từ tác dụng lên một đơn vị dài của dây dẫn thứ nhất và dây dẫn thứ hai. Tính độ lớn lực từ (N) tác dụng lên hai dây dẫn.'],
  [13, 47, C2, 'Một dây dẫn mang dòng điện I₁ = 5 A đặt tại điểm A. Tại điểm B cách A 5 cm người ta đặt dòng điện I₂ ngược chiều với I₁. a) Dây dẫn hút hay đẩy nhau | b) Lực tương tác trên 1 m là 2,5·10⁻⁴ N, tìm I₂ (A) | c) Nếu I₂ = 10 A, tính lực tương tác trên 1 m (mN).'],
  [14, 48, C2, 'Ba dòng điện cùng chiều cùng cường độ 10 A chạy qua ba dây dẫn thẳng đặt đồng phẳng và dài vô hạn. Biết khoảng cách giữa dây (1) và (2) là 10 cm, dây (2) và (3) là 5 cm và dây (1) và (3) là 15 cm. Xác định lực từ tác dụng lên 1 m chiều dài do a) dây (1) và (2) tác dụng lên dây (3) | b) dây (1) và (3) tác dụng lên dây (2).'],
  [15, 48, C2, 'Ba dây dẫn thẳng dài mang dòng điện I₁, I₂, I₃ theo thứ tự như hình (tr. 48), đặt song song cách đều nhau, khoảng cách giữa hai dây là a = 4 cm. Biết chiều của I₁ và I₃ hướng vào, I₂ hướng ra mặt phẳng hình vẽ, cường độ I₁ = 10 A, I₂ = I₃ = 20 A. Xác định lực F tác dụng lên 1 mét dòng điện I₁ (N).'],
  [16, 49, C2, 'Ba dây dẫn thẳng dài đặt song song cùng nằm trong một mặt phẳng thẳng đứng có khoảng cách a = 5 cm (hình tr. 49). Dây (1) và (3) cố định, I₁ = 2I₃ = 4 A. Dây (2) có dòng I₂ = 5 A đi qua. Tính độ lớn lực từ tổng hợp tác dụng lên 1 mét chiều dài dây (2) khi a) I₂ đi lên | b) I₂ đi xuống.'],
  [17, 49, C2, 'Cho hai dây dẫn thẳng, dài, song song và một khung dây hình chữ nhật cùng nằm trong một mặt phẳng đặt trong không khí và có các dòng điện chạy qua như hình vẽ (tr. 49). Biết I₁ = 15 A, I₂ = 10 A, I₃ = 4 A, a = 15 cm; b = 10 cm; AB = 15 cm; BC = 25 cm. Xác định lực từ do hai dòng điện thẳng tác dụng lên cạnh BC của khung dây (N).'],
  [18, 49, C3, 'Một đoạn dây dẫn bằng đồng dài 20,0 m có diện tích mặt cắt ngang là 2,50·10⁻⁶ m² đặt nằm ngang cho dòng điện 20,0 A chạy từ Đông sang Tây. Từ trường Trái Đất nằm ngang hướng từ Nam lên Bắc có B = 0,500·10⁻⁴ T. Biết ρ_Cu = 8,90·10³ kg/m³; g = 9,8 m/s². Tính a) độ lớn lực từ (N) | b) lực hấp dẫn tác dụng lên đoạn dây (N).'],
  [19, 50, C3, 'Một dây dẫn thẳng, cứng, dài 20 cm, có khối lượng 50 g được giữ nằm yên theo phương ngang trong một từ trường có độ lớn cảm ứng từ là 0,49 T và có hướng nằm ngang, vuông góc với dây. Cường độ dòng điện chạy trong dây là bao nhiêu (A) để khi dây được thả ra thì nó vẫn nằm yên? Lấy g = 9,8 m/s².'],
  [20, 50, C3, 'Treo đoạn dây dẫn có chiều dài l = 5 cm, khối lượng m = 5 g bằng hai dây mảnh, nhẹ sao cho dây dẫn nằm ngang. Biết cảm ứng từ hướng thẳng đứng xuống dưới, có độ lớn B = 0,5 T và dòng điện đi qua dây dẫn là I = 2 A. Lấy g = 10 m/s², góc lệch α của dây treo so với phương thẳng đứng là bao nhiêu độ?'],
  [21, 51, C3, 'Một đoạn dây đồng CD dài 20 cm, nặng 12 g được treo ở hai đầu bằng hai sợi dây mềm, rất nhẹ, cách điện sao cho đoạn dây CD nằm ngang trong từ trường đều B = 0,2 T thẳng đứng hướng lên. Dây treo có thể chịu được lực kéo lớn nhất là 0,075 N. Lấy g = 10 m/s². Hỏi có thể cho dòng điện qua dây CD có cường độ lớn nhất là bao nhiêu A để dây treo không bị đứt?'],
  [22, 51, C3, 'Giữa hai cực nam châm có cảm ứng từ B nằm ngang, B = 0,01 T người ta đặt một dây dẫn có chiều dài l nằm ngang vuông góc với B. Khối lượng của một đơn vị chiều dài là d = 0,01 kg/m. Tìm cường độ dòng điện I qua dây (A) để dây nằm lơ lửng không rơi? Cho g = 10 m/s².'],
  [23, 51, C3, 'Treo đoạn dây dẫn MN có chiều dài l = 25 cm, khối lượng của một đơn vị chiều dài là 0,04 kg/m bằng hai dây mảnh, nhẹ sao cho dây dẫn nằm ngang, biết cảm ứng từ có chiều từ trong ra ngoài (tr. 51), độ lớn B = 0,04 T. Cho g = 10 m/s². Tìm a) cường độ dòng điện để lực căng dây bằng 0 (A) | b) lực căng mỗi dây khi I = 16 A từ M đến N (N).'],
  [24, 52, C3, 'Một thanh kim loại MN có chiều dài l = 4,0 cm và khối lượng m = 4,0 g được treo thẳng ngang bằng hai dây kim loại, nhẹ, cứng song song cùng độ dài AM và CN trong từ trường đều có B = 0,1 T, hướng vuông góc với thanh MN và chếch lên phía trên hợp với phương thẳng đứng một góc α = 60°. Cho dòng điện 10 A chạy qua MN hướng từ ngoài vào trong. Lấy g = 10 m/s². Góc lệch γ của mặt phẳng chứa hai dây treo so với phương thẳng đứng bằng bao nhiêu độ?'],
  [25, 53, C3, 'Một thanh kim loại có chiều dài l = 0,50 m; khối lượng m = 10 g được treo cân bằng bởi hai lò xo nhẹ giống nhau và nằm trong từ trường đều có cảm ứng từ B = 0,20 T như hình (tr. 53). Mỗi lò xo có độ cứng k = 5 N/m. Khi cho dòng điện I chạy qua thanh thì mỗi lò xo bị biến dạng một đoạn 2 cm so với trạng thái cân bằng trước đó. Lấy g = 10 m/s². Cường độ dòng điện I có giá trị bao nhiêu A?'],
  [26, 53, C3, 'Một khung dây dẫn hình vuông cạnh a = 10 cm có số vòng dây n = 200 vòng. Khung được treo thẳng đứng dưới một đĩa cân. Cạnh dưới của khung nằm ngang trong từ trường đều của nam châm chữ U và vuông góc với đường sức từ. Khi cho dòng điện I = 0,5 A qua khung trong từ trường B = 0,002 T, hỏi phải bớt ở đĩa cân bên kia một khối lượng bao nhiêu gam để cân thăng bằng?'],
  [27, 54, C4, 'Một khung dây dẫn hình chữ nhật ABCD, có dòng điện cường độ I chạy qua, được đặt trong một từ trường đều có phương vuông góc với mặt phẳng của khung dây và có cảm ứng từ có độ lớn B. Tìm lực tổng hợp tác dụng lên khung dây dẫn đó (N).'],
  [28, 55, C4, 'Cho một khung dây hình chữ nhật ABCD có AB = 10√3 cm; BC = 20 cm, dòng điện I = 5 A chạy qua đặt trong một từ trường có độ lớn B = 1 T, các đường sức song song với mặt phẳng chứa khung dây và hợp với cạnh AD một góc α = 30° như hình (tr. 55). Tính lực từ lên cạnh AB, CD | lực từ lên cạnh BC, DA | lực tổng hợp lên khung (N).'],
  [29, 55, C4, 'Cho một khung dây hình chữ nhật ABCD có AB = 10 cm; BC = 20 cm, có dòng điện I = 4 A chạy qua đặt trong một từ trường đều có các đường sức từ song song với mặt phẳng chứa khung dây như hình vẽ (tr. 55). Biết B = 0,04 T. Độ lớn mômen của lực từ do từ trường đều tác dụng lên khung dây là bao nhiêu (N·m)?'],
  [30, 56, C4, 'Một khung dây dẫn hình chữ nhật có AB = CD = 0,05 m; BC = 0,08 m. Khung dây nằm trong từ trường có B = 0,10 T. Cường độ dòng điện trong khung dây là 2 A. Tính moment quay tác dụng lên khung dây ở vị trí như hình (tr. 56) (N·m).'],
  [31, 56, C4, 'Cho một khung dây dẫn cứng hình chữ nhật ABCD có AB = 10 cm; BC = 20 cm, có dòng điện I = 4 A chạy qua đặt trong một từ trường đều có các đường sức từ hợp với mặt phẳng chứa khung dây một góc 60° như hình vẽ (tr. 56). Biết B = 0,04 T. Độ lớn mômen ngẫu lực của lực từ do từ trường đều tác dụng lên khung dây là bao nhiêu mN·m (hay N·m)?'],
  [32, 57, C4, 'Một thanh dẫn điện đồng chất có khối lượng m = 10 g, dài l = 1 m được treo trong từ trường đều có phương vuông góc với mặt phẳng hình vẽ, chiều từ trong ra ngoài. Đầu trên O của thanh có thể quay tự do xung quanh một trục nằm ngang. Khi cho dòng điện I = 8 A qua thanh thì đầu dưới M của thanh di chuyển một đoạn d = 2,6 cm. Lấy g = 9,8 m/s². Độ lớn cảm ứng từ B bằng bao nhiêu mT? (làm tròn 2 chữ số sau dấu phẩy)'],
  [33, 57, C4, 'Dùng một dây đồng gập lại thành ba cạnh của một hình chữ nhật. Hai đầu M, N có thể quay xung quanh một trục cách điện nằm ngang như hình (tr. 29/57). Khung dây đặt trong từ trường đều B = 0,03 T thẳng đứng hướng lên. Khi cho I = 5 A thì cạnh KS cách mặt phẳng thẳng đứng 1 cm. Cho MK = NS = a = 10 cm, KS = b = 15 cm, g = 10 m/s². Khối lượng của khung bằng bao nhiêu kg? (làm tròn 2 chữ số sau dấu phẩy)'],
  [34, 58, C4, 'Một dây dẫn bằng đồng, khối lượng 50 g. Dây được uốn thành ba cạnh AB, BC, CD của một hình vuông cạnh a = 5 cm. Khung có thể quay quanh một trục nằm ngang OO\' đi qua A, D và đặt trong một từ trường đều B thẳng đứng có chiều hướng xuống, độ lớn B = 0,2 T. Cho dòng điện I = 5 A đi qua dây, mặt phẳng dây hợp với phương thẳng đứng một góc α. Lấy g = 9,8 m/s². Tính α (độ, làm tròn đến phần nguyên).'],
  [35, 58, C5, 'Thanh kim loại dẫn điện có thể lăn không ma sát dọc theo hai đoạn dây dẫn không nhiễm từ (xem hình tr. 58). a) Khi cho dòng điện chạy theo chiều mũi tên, thanh kim loại sẽ lăn theo hướng nào? | b) Nêu cách làm thanh kim loại lăn theo hướng ngược lại.'],
  [36, 59, C5, 'Một thanh nhôm MN, khối lượng 0,20 kg chuyển động trong từ trường đều và luôn tiếp xúc với hai thanh ray đặt song song cách nhau 1,6 m, nằm ngang. Từ trường ngược hướng với trọng lực, có độ lớn B = 0,05 T. Hệ số ma sát giữa thanh nhôm MN và hai thanh ray là μ = 0,40. Thanh nhôm chuyển động đều. Lấy g = 10 m/s². Cường độ dòng điện chạy qua thanh bằng bao nhiêu A?'],
  [37, 59, C5, 'Hai thanh ray nằm song song cách nhau l = 10 cm đặt trong từ trường đều B thẳng đứng, B = 0,1 T. Một thanh kim loại đặt trên ray vuông góc với ray. Nối thanh ray với nguồn điện có suất điện động E = 12 V, r = 1 Ω, điện trở của thanh kim loại và dây nối là R = 5 Ω. Lực từ tác dụng lên thanh kim loại bằng bao nhiêu N?'],
  [38, 60, C5, 'Có hai thanh ray song song, cách nhau 1 m, đặt trong mặt phẳng nghiêng góc α = 30° so với mặt phẳng nằm ngang trong từ trường đều B = 0,05 T thẳng đứng hướng xuống. Một thanh nhôm khối lượng 0,16 kg trượt không ma sát trên hai thanh ray xuống dưới với vận tốc không đổi. Lấy g = 10 m/s². Cường độ dòng điện bằng bao nhiêu A? (làm tròn 1 chữ số thập phân)'],
  [39, 60, C5, 'Thanh kim loại CD có chiều dài l = 20 cm, khối lượng m = 100 g đặt vuông góc với hai thanh ray song song nằm ngang trong từ trường đều B = 0,2 T hướng thẳng đứng từ trên xuống. Hệ số ma sát μ = 0,1. Biết thanh CD trượt sang trái với gia tốc a = 3 m/s² (lấy g = 10 m/s²). Xác định chiều và độ lớn dòng điện chạy qua CD (A).'],
  [40, 61, C6, 'Một đoạn dây dẫn nằm ngang được giữ cố định ở vùng từ trường đều giữa hai cực của nam châm đặt trên cái cân. Phần nằm trong từ trường của đoạn dây có chiều dài 1,0 cm. Khi không có dòng điện, số chỉ cân là 500,68 g. Khi có dòng điện 0,34 A, số chỉ cân là 500,12 g. Lấy g = 9,8 m/s². Độ lớn cảm ứng từ giữa hai cực của nam châm là bao nhiêu T?'],
  [41, 61, C6, 'Một đoạn dây được giữ cố định, vuông góc với các đường sức từ trong khoảng không gian giữa hai cực của nam châm đặt trên cái cân đã hiệu chỉnh về số 0. Cho dòng điện 0,4 A chạy qua dây dẫn thì thấy cân chỉ 0,57 gam. Biết chiều dài đoạn dây nằm trong từ trường là 3,5 cm. Lấy g = 9,8 m/s². Độ lớn cảm ứng từ giữa hai cực của nam châm là bao nhiêu T? (làm tròn 1 chữ số sau dấu phẩy)'],
  [42, 61, C6, 'Trong một thí nghiệm đo cảm ứng từ bằng phương pháp cân “dòng điện” với chiều dài tương đương đoạn dây dẫn đặt trong từ trường của nam châm là 10 m và góc θ = 90°, người ta thu được: Lần 1 (0,1 A; 0,02 N), Lần 2 (0,2 A; 0,05 N), Lần 3 (0,3 A; 0,07 N). Giá trị trung bình của độ lớn cảm ứng từ là bao nhiêu T? (làm tròn 3 chữ số thập phân)'],
  [43, 62, C6, 'Một học sinh bố trí thí nghiệm đo cảm ứng từ của nam châm như hình vẽ (tr. 62). Biết chiều dài đoạn dây dẫn nằm trong từ trường của nam châm là 4 cm. Kết quả vẽ được đồ thị sự phụ thuộc của m (kg) theo I (A) có độ dốc Δm/ΔI = 0,66·10⁻³/3 (lấy g = 9,8 m/s²). Độ lớn cảm ứng từ bằng bao nhiêu mT?'],
  [44, 63, C7, 'Một dây thẳng dài vô hạn mang dòng điện I = 0,5 A đặt trong không khí (B = 2·10⁻⁷·I/r). a) Tính cảm ứng từ tại M cách dòng điện 4 cm (T) | b) Cảm ứng từ tại N bằng 10⁻⁶ T, tính khoảng cách từ N đến dòng điện (m).'],
  [45, 63, C7, 'Độ lớn cảm ứng từ tại một điểm cách dòng điện thẳng dài một khoảng r là B = 2·10⁻⁷·I/r. Hai điểm M, N nằm cùng phía so với dòng điện sao cho MN vuông góc với dòng điện, O là trung điểm của MN. Nếu B_M = 2,8·10⁻⁵ T, B_N = 4,2·10⁻⁵ T thì độ lớn cảm ứng từ tại O là bao nhiêu μT?'],
  [46, 64, C7, 'Độ lớn cảm ứng từ tại một điểm cách dòng điện thẳng dài một khoảng r là B = 2·10⁻⁷·I/r. Hai điểm M, N nằm hai phía so với dòng điện sao cho MN vuông góc với dòng điện, O là trung điểm của MN. Nếu B_M = 2,8·10⁻⁵ T, B_N = 4,2·10⁻⁵ T thì độ lớn cảm ứng từ tại O là bao nhiêu μT?'],
  [47, 64, C7, 'Độ lớn cảm ứng từ tại một điểm cách dòng điện thẳng dài I một khoảng r là B = 2·10⁻⁷·I/r. Hai điểm M, N nằm cùng phía so với dòng điện sao cho MN vuông góc với dòng điện. Gọi O thuộc đoạn MN sao cho OM = 1,5·ON. Nếu B_M = 2,8·10⁻⁵ T, B_N = 4,2·10⁻⁵ T thì độ lớn cảm ứng từ tại O là bao nhiêu μT?'],
  [48, 65, C7, 'Một dây dẫn thẳng dài xuyên qua và vuông góc với mặt phẳng hình vẽ tại điểm O. Cho dòng điện I = 6 A có chiều như hình vẽ (tr. 65). Xác định độ lớn vectơ cảm ứng từ tại các điểm N(0, 5) | P(3, -4) (đơn vị trên trục Ox, Oy là cm; B = 2·10⁻⁷·I/r).'],
  [49, 65, C7, 'Cho hai dây dẫn thẳng song song dài vô hạn đặt cách nhau 8 cm trong không khí. Dòng điện chạy trong hai dây là I₁ = 10 A, I₂ = 20 A, cùng chiều nhau. Xác định cảm ứng từ tổng hợp tại M khi: a) cách đều hai dây 4 cm | b) cách I₁ 2 cm, cách I₂ 6 cm | c) cách I₁ 2 cm, cách I₂ 10 cm | d) cách I₁ 6 cm, cách I₂ 10 cm.'],
  [50, 66, C7, 'Hai dây dẫn thẳng song song dài vô hạn đặt cách nhau d = 20√2 cm trong không khí. Dòng điện chạy trong hai dây có cường độ I₁ = I₂ = 1,25 A (hình tr. 66). Gọi M là một điểm cách đều mỗi dây 20 cm. Độ lớn cảm ứng từ tổng hợp tại M bằng bao nhiêu μT? (làm tròn 2 chữ số thập phân)'],
  [51, 67, C7, 'Hai dây dẫn thẳng, rất dài, đặt song song, cách nhau 20 cm trong không khí, có hai dòng điện ngược chiều, cùng cường độ I₁ = I₂ = 9 A chạy qua. Xét điểm M cách đều hai dây dẫn một khoảng 30 cm. Độ lớn cảm ứng từ tổng hợp do hai dòng điện này gây ra tại M bằng bao nhiêu μT (hay T)?'],
  [52, 67, C7, 'Ba dòng điện thẳng song song vuông góc với mặt phẳng hình vẽ (tr. 67). Khoảng cách từ điểm M đến ba dòng điện lần lượt là 2 cm, 2 cm, 2 cm (M là trung điểm I₁I₂, I₃ cách M 2 cm). Cả ba dòng điện hướng ra trước, I₁ = I₂ = I₃ = 10 A. Độ lớn vectơ cảm ứng từ tại M theo đơn vị μT là bao nhiêu?'],
  [53, 68, C7, 'Ba dòng điện thẳng song song vuông góc với mặt phẳng hình vẽ (hình tr. 67/18 đáp án). Biết I₁ = I₂ = I₃ = 10 A (I₁ hướng vào, I₂ và I₃ hướng ra), độ lớn cảm ứng từ tổng hợp tại M bằng bao nhiêu μT? (làm tròn đến phần nguyên)'],
  [54, 68, C7, 'Hai dây dẫn thẳng dài vô hạn, đặt song song trong không khí, mang dòng điện cùng chiều, dòng điện I₁ có cường độ 4 A, dòng điện I₂ có cường độ 1 A, đặt cách nhau 6 cm. Điểm M có cảm ứng từ tổng hợp bằng 0 cách dòng điện I₁ một đoạn bao nhiêu cm?'],
  [55, 68, C7, 'Hai dây dẫn thẳng, rất dài, đặt song song, cách nhau 10 cm trong không khí, có hai dòng điện ngược chiều, có cường độ I₁ = 20 A, I₂ = 10 A chạy qua. Điểm M mà tại đó cảm ứng từ tổng hợp bằng 0 cách dòng điện I₂ bao nhiêu cm?'],
  [56, 69, C8, 'Một khung dây có 10 vòng dây như nhau dạng hình tròn có bán kính 5 cm. Cho dòng điện có cường độ I = 5 A chạy qua khung dây. Độ lớn cảm ứng từ tại tâm vòng dây bằng bao nhiêu mT? (làm tròn đến 3 chữ số sau dấu phẩy)'],
  [57, 69, C8, 'Một vòng dây tròn đặt trong chân không có bán kính R = 10 cm mang dòng điện I = 50 A. Tính độ lớn cảm ứng từ tại tâm vòng dây (mT, làm tròn 3 chữ số thập phân) khi: a) bán kính R | b) bán kính R\' = 4R.'],
  [58, 70, C8, 'Một dây dẫn thẳng, dài có vỏ bọc cách điện, ở khoảng giữa được uốn thành vòng tròn, bán kính R = 20 cm (dòng qua vòng tròn và dây thẳng cùng chiều tại tâm). Dòng điện chạy qua dây dẫn có cường độ 5 A. Độ lớn cảm ứng từ tại tâm O của vòng dây bằng bao nhiêu μT?'],
  [59, 70, C9, 'Một ống dây có chiều dài 20 cm, gồm 500 vòng dây, cho cường độ dòng điện I = 5 A chạy trong ống dây. Tính: a) cảm ứng từ bên trong ống dây (T) | b) nếu đồng thời tăng chiều dài, số vòng dây và cường độ lên 2 lần (T) | c) cường độ dòng điện để cảm ứng từ giảm đi một nửa so với câu a (A).'],
  [60, 71, C9, 'Dùng một dây đồng có đường kính d = 0,5 mm có một lớp sơn cách điện mỏng, quấn quanh một hình trụ để làm một ống dây, các vòng dây quấn sát nhau. Cho dòng điện I = 0,4 A chạy qua ống dây. Xác định cảm ứng từ trong ống dây (T).'],
  [61, 71, C9, 'Một ống dây dài 50 cm, cường độ dòng điện chạy qua mỗi vòng dây là 2 A. Cảm ứng từ bên trong ống dây có độ lớn B = 25·10⁻⁴ T. Tính số vòng dây của ống dây.'],
  [62, 71, C9, 'Một sợi dây đồng có đường kính 0,8 mm, lớp sơn cách điện bên ngoài rất mỏng. Dùng sợi dây này để quấn một ống dây dài l = 40 cm (các vòng sát nhau một lớp). Số vòng dây trên mỗi mét chiều dài của ống dây là bao nhiêu?'],
  [63, 72, C9, 'Một dây dẫn có đường kính tiết diện d = 0,5 mm được phủ một lớp sơn cách điện và quấn thành một ống dây, các vòng dây quấn sát nhau. Cho dòng điện có cường độ I = 2 A chạy qua ống dây. Độ lớn cảm ứng từ tại một điểm trên trục trong ống dây bằng bao nhiêu mT? (làm tròn đến phần nguyên)'],
  [64, 72, C9, 'Cho dòng điện cường độ I = 0,15 A chạy qua các vòng dây của ống dây, thì cảm ứng từ bên trong ống dây là B = 35·10⁻⁵ T. Ống dây dài 50 cm. Tính số vòng dây của ống dây.'],
];

export const BAI15_QUESTIONS: WorkbookQuestion[] = [
  ...TN_DEFS.map(makeTn),
  ...DS_DEFS.map(makeDs),
  ...TLN_DEFS.map(makeTln),
];
