import type { WorkbookQuestion } from '../../types';

const LESSON = 'Bài 14 · Từ trường';
const BASE = {
  grade: '12',
  semester: 'HK2',
  chapter: 'Chương 3 · Từ trường',
  lesson: LESSON,
} as const;

type TnDef = [number, number, string, string, [string, string, string, string]];
type DsDef = [number, number, string, string, [string, string, string, string]];

function makeTn([num, page, topic, prompt, options]: TnDef): WorkbookQuestion {
  return {
    ...BASE,
    id: `B14-TN-${String(num).padStart(3, '0')}`,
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
    id: `B14-DS-${String(num).padStart(3, '0')}`,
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

const T1 = '1.1. Tính chất cơ bản của từ trường';
const T2 = '1.2. Đường sức từ';

const TN_DEFS: TnDef[] = [
  [1, 4, T1, 'Tương tác từ không xảy ra trong trường hợp nào dưới đây?', [
    'A. Một thanh nam châm và một dòng điện không đổi đặt gần nhau.',
    'B. Hai thanh nam châm đặt gần nhau.',
    'C. Một thanh nam châm và một thanh đồng đặt gần nhau.',
    'D. Một thanh nam châm và một thanh sắt non đặt gần nhau.',
  ]],
  [2, 4, T1, 'Xung quanh vật nào sau đây không có từ trường?', [
    'A. Dòng điện không đổi.',
    'B. Hạt mang điện chuyển động.',
    'C. Hạt mang điện đứng yên.',
    'D. Nam châm hình chữ U.',
  ]],
  [3, 4, T1, 'Từ trường là dạng vật chất tồn tại trong không gian mà biểu hiện cụ thể là sự xuất hiện của', [
    'A. lực từ tác dụng lên một dòng điện hay một nam châm đặt trong đó.',
    'B. trọng lực tác dụng lên một dòng điện hay một nam châm đặt trong đó.',
    'C. lực từ tác dụng lên một vật nặng hay một vật nhẹ đặt trong đó.',
    'D. lực điện tác dụng lên một dòng điện hay một nam châm đặt trong đó.',
  ]],
  [4, 4, T1, 'Trên thanh nam châm thẳng, chỗ có từ trường mạnh nhất là', [
    'A. phần giữa.',
    'B. cực từ Bắc.',
    'C. mọi chỗ đều có từ trường như nhau.',
    'D. ở hai đầu cực từ.',
  ]],
  [5, 4, T1, 'Một thanh nam châm bao giờ cũng có', [
    'A. một loại cực từ.',
    'B. hai loại cực từ.',
    'C. ba loại cực từ.',
    'D. một hoặc hai loại cực từ.',
  ]],
  [6, 5, T1, 'Tính chất cơ bản của từ trường là gây ra', [
    'A. sự biến đổi về tính chất điện của môi trường xung quanh.',
    'B. lực điện trường tác dụng lên các dòng điện và nam châm đặt trong nó.',
    'C. lực hấp dẫn lên các vật đặt trong nó.',
    'D. lực từ tác dụng lên nam châm hoặc lên dòng điện đặt trong nó.',
  ]],
  [7, 5, T1, 'Không gian xung quanh nam châm, xung quanh dòng điện có khả năng tác dụng lực từ lên kim nam châm đặt gần đó. Ta nói trong không gian đó có', [
    'A. Điện trường.',
    'B. Từ trường.',
    'C. Môi trường.',
    'D. Điện môi.',
  ]],
  [8, 5, T1, 'Đặt một kim nam châm song song với dòng điện. Khi cho dòng điện chạy qua dây dẫn, ta thấy', [
    'A. kim nam châm lệch một góc so với phương ban đầu.',
    'B. kim nam châm đứng yên.',
    'C. kim nam châm quay tròn xung quanh trục.',
    'D. kim nam châm quay trái, phải liên tục.',
  ]],
  [9, 5, T1, 'Điền vào chỗ trống. Để phát hiện sự tồn tại của từ trường trong khoảng không gian nào đó, người ta sử dụng ... đặt tại những vị trí bất kì trong khoảng không gian đó.', [
    'A. kim nam châm nhỏ.',
    'B. nguồn điện.',
    'C. điện tích.',
    'D. điện trường.',
  ]],
  [10, 5, T1, 'Khi nói về tương tác từ, điều nào sau đây đúng?', [
    'A. Các cực cùng tên của nam châm thì hút nhau.',
    'B. Hai dòng điện không đổi, đặt song song cùng chiều thì hút nhau.',
    'C. Các cực khác tên của nam châm thì đẩy nhau.',
    'D. Nếu cực Bắc của một nam châm hút một thanh sắt thì cực Nam của thanh nam châm đẩy thanh sắt.',
  ]],
  [11, 5, T1, 'Lõi của thanh nam châm điện thường được dùng bằng vật liệu nào sau đây?', [
    'A. Nhôm.',
    'B. Thép.',
    'C. Đồng.',
    'D. Sắt non.',
  ]],
  [12, 5, T1, 'Khi đưa lại gần nhau,', [
    'A. hai điện tích cùng dấu sẽ hút nhau.',
    'B. hai dây dẫn có dòng điện cùng chiều sẽ đẩy nhau.',
    'C. hai dây dẫn có dòng điện ngược chiều sẽ hút nhau.',
    'D. hai cực cùng loại của hai nam châm sẽ đẩy nhau.',
  ]],
  [13, 6, T1, 'Khi đưa cực từ Bắc của thanh nam châm này lại gần cực từ Nam của thanh nam châm kia thì', [
    'A. chúng hút nhau.',
    'B. tạo ra dòng điện.',
    'C. chúng đẩy nhau.',
    'D. chúng không hút cũng không đẩy nhau.',
  ]],
  [14, 6, T1, 'Hà đưa 1 đầu Nam của 1 thanh nam châm lại gần 1 đầu X của 1 thanh nam châm khác thì thấy chúng đẩy nhau, chứng tỏ đầu X của thanh nam châm là cực:', [
    'A. Nam (kí hiệu S).',
    'B. Bắc (kí hiệu S).',
    'C. Nam (kí hiệu N).',
    'D. Bắc (kí hiệu N).',
  ]],
  [15, 6, T1, 'Lõi sắt non trong ống dây có tác dụng gì?', [
    'A. Làm tăng từ trường của nam châm điện.',
    'B. Làm tăng thời gian tồn tại từ trường của nam châm điện.',
    'C. Làm giảm thời gian tồn tại từ trường của nam châm điện.',
    'D. Làm giảm từ tính của ống dây.',
  ]],
  [16, 6, T1, 'Có hai thanh kim loại bằng sắt, bề ngoài giống nhau. Khi đặt chúng gần nhau thì chúng hút nhau. Kết luận nào sau đây về hai thanh đó là đúng?', [
    'A. Đó là hai thanh nam châm.',
    'B. Một thanh là nam châm, thanh còn lại là thanh sắt.',
    'C. Có thể là hai thanh nam châm, cũng có thể là hai thanh sắt.',
    'D. Có thể là hai thanh nam châm, cũng có thể là một thanh nam châm và một thanh sắt.',
  ]],
  [17, 6, T1, 'Lực hút hoặc đẩy khi đưa hai nam châm lại gần nhau được gọi là:', [
    'A. lực tương tác.',
    'B. lực từ.',
    'C. lực điện từ.',
    'D. lực đẩy và lực kéo.',
  ]],
  [18, 6, T1, 'Phát biểu nào dưới đây là sai? Lực từ là lực tương tác', [
    'A. giữa hai nam châm.',
    'B. giữa hai điện tích đứng yên.',
    'C. giữa hai dòng điện.',
    'D. giữa một nam châm và một dòng điện.',
  ]],
  [19, 6, T2, 'Để mô tả từ trường về phương diện hình học, người ta dùng:', [
    'A. đường sức từ.',
    'B. nam châm thử.',
    'C. từ phổ.',
    'D. các đường tròn đồng tâm.',
  ]],
  [20, 7, T2, 'Đường sức từ được tạo bởi nam châm thẳng có đặc điểm nào sau đây?', [
    'A. Là đường thẳng song song với trục nam châm, hướng từ cực Bắc đến cực Nam.',
    'B. Là đường khép kín, đi ra từ cực Bắc và đi vào cực Nam của nam châm.',
    'C. Là đường tròn nằm trong mặt phẳng vuông góc với trục của thanh nam châm.',
    'D. Là đường tròn nằm trong mặt phẳng chứa trục của thanh nam châm.',
  ]],
  [21, 7, T2, 'Hãy chọn phát biểu đúng:', [
    'A. Xung quanh nam châm, xung quanh dòng điện có từ trường.',
    'B. Ta không nhận biết từ trường bằng mắt thường.',
    'C. Để hình dung ra từ trường và nghiên cứu từ tính của nó ta dùng từ phổ.',
    'D. Cả A, B, C đều đúng.',
  ]],
  [22, 7, T2, 'Chỉ ra câu sai:', [
    'A. Các đường mạt sắt của từ phổ cho biết dạng của đường sức từ.',
    'B. Các đường sức từ của từ trường đều là những đường thẳng song song, cách đều.',
    'C. Nói chung các đường sức điện thì không kín, còn các đường sức từ là những đường cong kín.',
    'D. Một hạt mang điện chuyển động theo quỹ đạo tròn trong từ trường thì quỹ đạo của nó là một đường sức từ của từ trường.',
  ]],
  [23, 7, T2, 'Nhận định nào sau đây về đường sức từ là đúng?', [
    'A. Đường sức từ là những đường vẽ trong không gian có từ trường, sao cho tiếp tuyến với nó tại mỗi điểm có hướng trùng với hướng của từ trường tại điểm đó.',
    'B. Đường sức từ là những đường vẽ trong không gian có từ trường, sao cho cát tuyến với nó có hướng trùng với hướng của từ trường.',
    'C. Đường sức từ là những đường vẽ trong không gian có từ trường, sao cho cát tuyến với nó có hướng ngược với hướng của từ trường.',
    'D. Đường sức từ là những đường vẽ trong không gian có từ trường, sao cho tiếp tuyến với nó tại mỗi điểm có hướng ngược với hướng của từ trường tại điểm đó.',
  ]],
  [24, 7, T2, 'Có thể thu được từ phổ bằng cách:', [
    'A. Rắc mạt sắt lên tấm nhựa đặt trong từ trường.',
    'B. Rắc mạt nhôm lên tấm nhựa đặt trong từ trường và gõ nhẹ.',
    'C. Rắc mạt sắt lên tấm nhựa đặt trong từ trường và gõ nhẹ.',
    'D. Rắc mạt sắt lên tấm nhựa rồi gõ nhẹ.',
  ]],
  [25, 8, T2, 'Một kim nam châm nhỏ nằm cân bằng tại một điểm trong từ trường. Hướng của từ trường tại điểm đó được quy ước là hướng', [
    'A. từ địa cực Bắc sang địa cực Nam của Trái Đất.',
    'B. từ địa cực Nam sang địa cực Bắc của Trái Đất.',
    'C. từ cực Nam sang cực Bắc của kim nam châm nhỏ.',
    'D. từ cực Bắc sang cực Nam của kim nam châm nhỏ.',
  ]],
  [26, 8, T2, 'Từ phổ là', [
    'A. hình ảnh các đường mạt sắt cho ta hình ảnh của các đường sức từ của từ trường.',
    'B. hình ảnh tương tác của hai nam châm với nhau.',
    'C. hình ảnh tương tác giữa dòng điện và nam châm.',
    'D. hình ảnh tương tác giữa hai dòng điện chạy trong hai dây dẫn thẳng song song.',
  ]],
  [27, 8, T2, 'Từ trường của một nam châm thẳng giống từ trường được tạo ra bởi', [
    'A. một dây dẫn thẳng có dòng điện chạy qua.',
    'B. một ống dây có dòng điện chạy qua.',
    'C. một nam châm hình chữ U.',
    'D. một vòng dây tròn có dòng điện chạy qua.',
  ]],
  [28, 8, T2, 'Chiều của đường sức từ trùng với chiều', [
    'A. từ cực Nam tới cực Bắc của kim nam châm thử nằm cân bằng tại mỗi điểm.',
    'B. từ cực Bắc tới cực Nam của kim nam châm thử nằm cân bằng tại mỗi điểm.',
    'C. của dòng điện.',
    'D. chuyển động của điện tích.',
  ]],
  [29, 8, T2, 'Chiều của vectơ cảm ứng từ tại một điểm là', [
    'A. chiều của dòng điện sinh ra từ trường đó.',
    'B. chiều của đường sức từ đi qua điểm đó.',
    'C. chiều của lực điện tác dụng lên điện tích bay qua điểm đó.',
    'D. chiều của dòng điện trong dây dẫn đi qua điểm đó.',
  ]],
  [30, 8, T2, 'Dùng kim nam châm thử đặt cân bằng trong từ trường sẽ không cho biết', [
    'A. phương của vectơ cảm ứng từ.',
    'B. chiều của đường sức từ.',
    'C. dạng đường sức từ.',
    'D. độ lớn của cảm ứng từ.',
  ]],
  [31, 9, T2, 'Chọn phát biểu sai khi mô tả từ phổ của một nam châm thẳng (Xem hình tr. 9)', [
    'A. Các mạt sắt xung quanh nam châm được sắp xếp thành những đường cong.',
    'B. Các đường cong này nối từ cực này sang cực kia của thanh nam châm.',
    'C. Các mạt sắt được sắp xếp dày hơn ở hai cực nam châm.',
    'D. Dùng mạt sắt hay mạt nhôm thì từ phổ đều có dạng giống nhau.',
  ]],
  [32, 9, T2, 'Để đặc trưng cho từ trường về phương diện tác dụng lực, người ta dùng:', [
    'A. Véctơ cảm ứng từ.',
    'B. Đường sức từ.',
    'C. Nam châm thử.',
    'D. Phương pháp từ phổ.',
  ]],
  [33, 9, T2, 'Phát biểu nào sau đây là đúng?', [
    'A. Các đường sức điện bắt đầu từ điện tích âm và kết thúc ở điện tích dương.',
    'B. Các đường sức từ đi ra ngoài thanh nam châm từ cực Nam và đi vào trong thanh nam châm từ cực Bắc.',
    'C. Các đường sức từ của dòng điện tròn có chiều đi vào mặt Bắc và đi ra mặt Nam của dòng điện tròn ấy.',
    'D. Đường sức từ của dòng điện thẳng là những đường tròn nằm trong những mặt phẳng vuông góc với dòng điện có tâm là giao điểm giữa dòng điện và mặt phẳng đó.',
  ]],
  [34, 9, T2, 'Đặt một kim nam châm nhỏ trên mặt phẳng vuông góc với một dòng điện thẳng. Khi cân bằng, kim nam châm đó sẽ nằm theo hướng', [
    'A. song song với dòng điện.',
    'B. cắt dòng điện.',
    'C. theo hướng một đường sức từ của dòng điện thẳng.',
    'D. theo hướng vuông góc với một đường sức từ của dòng điện thẳng.',
  ]],
  [35, 9, T2, 'Điểm khác nhau cơ bản của đường sức điện tĩnh và đường sức từ là', [
    'A. đường sức điện luôn là đường thẳng, đường sức từ luôn là đường cong.',
    'B. đường sức điện luôn được vẽ mau hơn đường sức từ.',
    'C. đường sức điện luôn là những đường cong hở, đường sức từ là những đường cong kín.',
    'D. đường sức điện luôn ngược chiều với đường sức từ.',
  ]],
  [36, 10, T2, 'Phát biểu nào sau đây mô tả đúng đường sức từ được tạo ra bởi một dây dẫn thẳng dài mang dòng điện?', [
    'A. Tia phát ra từ dây.',
    'B. Đường tròn có tâm trên dây.',
    'C. Đường thẳng song song với dây.',
    'D. Hình elip có tâm trên dây.',
  ]],
  [37, 10, T2, 'Các đường sức từ xung quanh một dây dẫn thẳng dài mang dòng điện I hướng lên (Xem hình tr. 10) có hình dạng nào sau đây?', [
    'A. Các đường thẳng từ trái qua phải.',
    'B. Các đường thẳng từ phải qua trái.',
    'C. Các vòng tròn theo chiều kim đồng hồ.',
    'D. Các vòng tròn ngược chiều kim đồng hồ.',
  ]],
  [38, 10, T2, 'Một học sinh dùng một la bàn nhỏ đặt phía trên một đoạn dây dẫn thẳng dài mang dòng điện để tìm hiểu về chiều đường sức của dòng điện thẳng. Hình vẽ mô tả bốn thử nghiệm của học sinh này với một đoạn dây dẫn có dòng điện chạy qua (Xem hình tr. 10). Hình đúng là:', [
    'A. Hình 1.',
    'B. Hình 2.',
    'C. Hình 3.',
    'D. Hình 4.',
  ]],
  [39, 10, T2, 'Mặt phẳng khung dây tròn trùng với mặt phẳng giấy của chúng ta. Nếu cho dòng điện chạy vào khung dây theo chiều ngược chiều quay của kim đồng hồ thì cảm ứng từ tại tâm khung dây sẽ có hướng', [
    'A. vuông góc với mặt giấy, chiều từ ngoài đi vào trong mặt phẳng giấy.',
    'B. thẳng đứng song song với mặt phẳng giấy, chiều từ trên xuống.',
    'C. vuông góc với mặt giấy, chiều từ mặt phẳng giấy đi ra.',
    'D. thẳng đứng song song với mặt phẳng giấy, chiều từ dưới lên.',
  ]],
  [40, 10, T2, 'Một dây dẫn điện thẳng được đặt vuông góc với mặt phẳng như hình vẽ (Xem hình tr. 10). Đường sức từ quay ngược chiều kim đồng hồ. Chiều của dòng điện là', [
    'A. đi vào mặt phẳng.',
    'B. đi ra khỏi mặt phẳng và vuông góc với mặt phẳng.',
    'C. quay ngược chiều kim đồng hồ.',
    'D. quay theo chiều kim đồng hồ.',
  ]],
  [41, 11, T2, 'Các đường sức từ trong lòng ống dây có dòng điện không đổi chạy qua (Xem hình tr. 11) có hình dạng và chiều nào sau đây?', [
    'A. Các đường thẳng từ trái qua phải.',
    'B. Các đường thẳng từ phải qua trái.',
    'C. Các vòng tròn theo chiều kim đồng hồ.',
    'D. Các vòng tròn ngược chiều kim đồng hồ.',
  ]],
  [42, 11, T2, 'Các đường sức từ xung quanh dây dẫn thẳng có dòng điện không đổi chạy qua có dạng là', [
    'A. những đường thẳng song song với dòng điện.',
    'B. những đường thẳng vuông góc với dòng điện.',
    'C. những vòng tròn đồng tâm với tâm nằm tại vị trí nơi dòng điện chạy qua.',
    'D. những đường xoắn ốc đồng trục với trục là dòng điện.',
  ]],
  [43, 11, T2, 'Giả sử có một dây dẫn thẳng dài vô hạn có dòng điện chạy qua theo phương vuông góc với mặt phẳng giấy và có chiều từ trong ra ngoài (Xem hình tr. 11). Hình nào dưới đây mô tả đúng đường sức từ trên mặt phẳng giấy của dây dẫn đang xét?', [
    'A. Hình 1.',
    'B. Hình 2.',
    'C. Hình 3.',
    'D. Hình 4.',
  ]],
  [44, 11, T2, 'Một học sinh đặt 4 nam châm thử tại 4 vị trí khác nhau trong từ trường gây ra bởi thanh nam châm thẳng. Một học sinh khác mô tả sự định hướng của các nam châm thử này (Xem hình tr. 11). Trong hình này có bao nhiêu nam châm thử được mô tả đúng sự định hướng?', [
    'A. 1.',
    'B. 2.',
    'C. 3.',
    'D. 4.',
  ]],
  [45, 11, T2, 'Tại điểm nào có kí hiệu không đúng với chiều của từ trường tạo bởi dòng điện không đổi I chạy trong một vòng dây dẫn hình tròn nằm trên mặt phẳng (Xem hình tr. 11)?', [
    'A. Điểm 1.',
    'B. Điểm 2.',
    'C. Điểm 3.',
    'D. Điểm 4.',
  ]],
  [46, 12, T2, 'Với một ống dây có chiều dài đủ lớn, khi có dòng điện chạy qua thì các đường sức từ trong lòng ống dây có dạng là', [
    'A. những vòng tròn cách đều nhau.',
    'B. những đường thẳng song song với trục ống dây và cách đều nhau.',
    'C. những đường cong giống như đường sức từ bên ngoài thanh nam châm thẳng.',
    'D. những đường thẳng song song và vuông góc với trục ống dây.',
  ]],
  [47, 12, T2, 'Từ trường của dòng điện trong ống dây dài có đường sức từ bên ngoài ống dây là', [
    'A. những đường thẳng song song với trục của ống dây.',
    'B. những đường parabol, hình dạng đối xứng với trục của ống dây.',
    'C. những đường cong, hình dạng đối xứng qua trục của ống dây.',
    'D. những đường tròn, hình dạng đối xứng với trục của ống dây.',
  ]],
  [48, 12, T2, 'Câu nào sau đây là đúng khi nói về đường sức từ của ống dây có dòng điện một chiều chạy qua?', [
    'A. Đường sức từ ở trong và ở ngoài ống dây tạo thành những đường cong khép kín.',
    'B. Trục của các kim nam châm khi nằm cân bằng trên đường sức từ thì vuông góc với đường sức từ tại điểm đó.',
    'C. Trong lòng ống dây, các đường sức từ cách đều nhưng không song song nhau.',
    'D. Các đường sức từ có chiều đi vào ở cực Bắc và đi ra ở cực Nam của ống dây.',
  ]],
  [49, 12, T2, 'Từ trường đều tồn tại ở', [
    'A. xung quanh nam châm thẳng.',
    'B. trong lòng ống dây dài có dòng điện.',
    'C. xung quanh dòng điện thẳng dài.',
    'D. xung quanh dòng điện tròn.',
  ]],
  [50, 12, T2, 'Phát biểu nào sau đây là sai khi nói về từ trường đều?', [
    'A. Có các đường sức từ thẳng, song song và cách đều nhau.',
    'B. Chỉ có độ lớn cảm ứng từ tại mọi điểm bằng nhau.',
    'C. Véctơ cảm ứng từ tại mọi điểm đều bằng nhau.',
    'D. Véctơ cảm ứng từ tại mọi điểm cùng hướng và cùng độ lớn.',
  ]],
  [51, 12, T2, 'Phát biểu nào sau đây không đúng khi nói về từ trường của nam châm hình chữ U?', [
    'A. Các đường sức được bắt đầu từ cực Bắc.',
    'B. Các đường sức kết thúc ở cực Bắc.',
    'C. Từ trường giữa hai cực là từ trường đều.',
    'D. Các đường sức từ giữa hai cực của nam châm là những đường thẳng.',
  ]],
  [52, 13, T2, 'Cho sơ đồ mạch điện và kim nam châm được treo như hình (Xem hình tr. 13). Khi đóng công tắc K thì kim nam châm sẽ', [
    'A. bị hút sang trái.',
    'B. bị đẩy sang phải.',
    'C. vẫn đứng yên.',
    'D. bị đẩy sang trái rồi bị đẩy sang phải.',
  ]],
  [53, 13, T2, 'Sự sắp xếp kim nam châm ở hình nào sau đây là đúng (Xem hình tr. 13)?', [
    'A. Hình A.',
    'B. Hình B.',
    'C. Hình C.',
    'D. Hình D.',
  ]],
];

const DS_DEFS: DsDef[] = [
  [1, 13, T1, 'Hai dây dẫn thẳng được mắc song song gần nhau vào một giá treo. Sau khi cho dòng điện đi qua, hai dây dẫn hút lại gần nhau (Xem hình tr. 13). Trong các câu sau đây, câu nào đúng, sai?', [
    'Tương tác của hai dòng điện là tương tác từ.',
    'Hai dây dẫn hút nhau chứng tỏ hai dòng điện chạy trong hai dây dẫn này cùng chiều.',
    'Nếu chiều dòng điện chạy trong hai dây dẫn ngược chiều nhau thì chúng vẫn hút nhau như trạng thái cũ.',
    'Sau khi ngắt dòng điện, hai dây dẫn vẫn hút nhau.',
  ]],
  [2, 14, T1, 'Bố trí một thí nghiệm khảo sát tương tác của hai dây dẫn thẳng mang dòng điện như hình vẽ (Xem hình tr. 14). Trong các câu sau đây, câu nào đúng, sai?', [
    'Tương tác của hai dòng điện là tương tác tĩnh điện.',
    'Khi khoá K đóng, hai dây dẫn đẩy nhau ra xa vì dòng điện chạy trong hai dây ngược chiều.',
    'Sau khi ngắt khoá K, hai dây dẫn trở lại trạng thái ban đầu.',
    'Đóng khoá K, di chuyển con chạy biến trở về bên trái thì thấy hai dây dẫn đẩy nhau với một lực mạnh hơn lúc đầu.',
  ]],
  [3, 14, T2, 'Cho một ống dây dẫn quấn quanh một lõi sắt non, mắc hai đầu dây vào nguồn điện thì ống dây hút được một số ghim bằng sắt như hình (Xem hình tr. 14). Các nhận định sau đây, nhận định nào đúng, sai?', [
    'Đường sức từ của ống dây có hình dạng giống với đường sức từ của dòng điện thẳng dài vô hạn đặt nằm ngang.',
    'Đường sức từ của ống dây có hướng đi vào đầu B và đi ra ở đầu A của thanh sắt non.',
    'Nếu đổi chiều dòng điện ngược lại so với lúc ban đầu thì đầu A là cực từ Bắc, đầu B là cực từ Nam.',
    'Khi ngắt dòng điện, các ghim sắt vẫn bị hút dính chặt ở đầu A do thanh sắt non vẫn còn từ tính.',
  ]],
  [4, 15, T2, 'Trong các câu sau đây về từ trường và đường sức từ, câu nào đúng, sai? (Đề gốc có thêm ý e: Đường sức từ của dòng điện chạy qua dây dẫn tròn là những đường tròn đồng tâm với tâm của dây dẫn).', [
    'Cảm ứng từ là một đại lượng vô hướng.',
    'Tiếp tuyến tại bất kì điểm nào trên đường sức từ đều có phương, chiều trùng với phương và chiều của vectơ cảm ứng từ tại điểm đó.',
    'Từ trường ở vùng không gian giữa hai cực của nam châm chữ U được xem là từ trường đều.',
    'Trong từ trường đều, các đường sức từ song song nhau nhưng vectơ cảm ứng từ tại các điểm khác nhau lại không bằng nhau về độ lớn.',
  ]],
  [5, 15, T1, 'Trong các phát biểu sau, phát biểu nào đúng, sai?', [
    'Mỗi nam châm đều có hai cực: cực âm (−) và cực dương (+).',
    'Khi đặt một kim la bàn gần một dây dẫn có dòng điện chạy qua, kim la bàn sẽ bị lệch so với vị trí ban đầu.',
    'Trái Đất là một nam châm khổng lồ, cực Bắc nam châm Trái Đất chính là cực Bắc địa lí và ngược lại.',
    'Cảm ứng từ là đại lượng đặc trưng cho từ trường về mặt năng lượng.',
  ]],
  [6, 15, T2, 'Chỉ ra câu đúng, sai trong các câu sau về đường sức từ và từ phổ:', [
    'Các đường mạt sắt của từ phổ cho biết dạng của đường sức từ.',
    'Các đường sức từ của từ trường đều là những đường thẳng song song.',
    'Nói chung các đường sức điện là những đường cong kín, còn các đường sức từ là những đường cong không kín.',
    'Qua mỗi điểm trong không gian vẽ được vô số đường sức từ.',
  ]],
  [7, 15, T1, 'Chỉ ra câu đúng, sai trong các câu sau về tương tác từ:', [
    'Dòng điện có thể tác dụng lực lên nam châm.',
    'Nam châm thẳng không thể tác dụng lực lên nam châm hình chữ U.',
    'Hai dòng điện có thể tương tác với nhau.',
    'Hai dòng điện không thể tương tác với nhau.',
  ]],
  [8, 16, T1, 'Để làm tăng từ trường của một nam châm điện, trong các phát biểu sau đây, phát biểu nào đúng, phát biểu nào sai?', [
    'Tăng cường độ dòng điện của nó.',
    'Đảo ngược chiều dòng điện chạy trong nó.',
    'Thay lõi sắt của nó bằng lõi nhôm.',
    'Giữ nguyên cường độ dòng điện, tăng số vòng dây của nó.',
  ]],
];

export const BAI14_QUESTIONS: WorkbookQuestion[] = [
  ...TN_DEFS.map(makeTn),
  ...DS_DEFS.map(makeDs),
];
