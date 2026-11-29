export type TheoryDiagramKind =
  | 'molecular_states_forces'
  | 'phase_triangle'
  | 'water_heating_curve'
  | 'thermometer_scales'
  | 'first_law_signs'
  | 'gas_process_graphs'
  | 'mercury_tube_orientations'
  | 'magnetic_right_hand'
  | 'em_wave_lorentz'
  | 'nuclear_radiation_deflection';

export interface TheoryFormula {
  label: string;
  latex: string;
  variables: string;
  condition?: string;
}

export interface TheoryTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface TheoryForm {
  id: string;
  code: string;
  title: string;
  recognition: string;
  corePoints: string[];
  formulas: TheoryFormula[];
  tables?: TheoryTable[];
  pitfalls: string[];
  diagram?: TheoryDiagramKind;
  sourceLabel: string;
}

export interface TheoryTopic {
  id: string;
  order: string;
  title: string;
  summary: string;
  forms: TheoryForm[];
}

export interface TheoryChapter {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  sourceNote: string;
  topics: TheoryTopic[];
}

export const VAT_LI_12_THEORY_CHAPTERS: TheoryChapter[] = [
  {
    id: 'ch1_nhiet',
    code: 'Chương 1',
    title: 'Vật lí nhiệt',
    subtitle: 'Cấu trúc chất, chuyển thể, nội năng, thang nhiệt độ và nhiệt dung — ẩn nhiệt',
    sourceNote: 'Tổng hợp từ Bản đồ kiến thức Vật lí 12 & Bảng công thức Vật lí 12',
    topics: [
      {
        id: 'ch1_t1_cautruc',
        order: 'Chủ đề 1',
        title: 'Cấu trúc của chất & Mô hình động học phân tử',
        summary: 'Bản chất cấu tạo hạt của vật chất, lực tương tác phân tử và sự khác biệt giữa các thể rắn, lỏng, khí.',
        forms: [
          {
            id: 'ch1_t1_f1',
            code: 'Dạng 1',
            title: 'Mô hình động học phân tử & Lực liên kết phân tử',
            recognition: 'Nhận biết bản chất chuyển động nhiệt và sự cân bằng giữa lực hút – lực đẩy theo khoảng cách r giữa hai phân tử.',
            corePoints: [
              'Các chất được cấu tạo từ các hạt riêng biệt gọi là phân tử (hoặc nguyên tử). Giữa các phân tử luôn có khoảng trống.',
              'Các phân tử chuyển động hỗn loạn không ngừng (chuyển động nhiệt). Nhiệt độ của vật càng cao thì tốc độ chuyển động nhiệt trung bình của các phân tử càng lớn.',
              'Giữa các phân tử luôn tồn tại đồng thời cả lực hút và lực đẩy; hợp lực liên kết phụ thuộc vào khoảng cách r giữa chúng.',
              'Khi r rất nhỏ (các phân tử bị ép sát lại): lực đẩy > lực hút → vật khó bị nén. Khi r lớn hơn kích thước phân tử (trạng thái kéo dãn): lực hút > lực đẩy. Khi r rất lớn so với kích thước phân tử: lực tương tác không đáng kể ($F_{\\text{lk}} \\approx 0$).',
            ],
            formulas: [
              {
                label: 'Quan hệ khoảng cách – lực tương tác',
                latex: 'r < r_0 \\Rightarrow F_{\\text{đẩy}} > F_{\\text{hút}}; \\quad r > r_0 \\Rightarrow F_{\\text{hút}} > F_{\\text{đẩy}}; \\quad r \\gg r_0 \\Rightarrow F_{\\text{lk}} \\approx 0',
                variables: 'r: khoảng cách giữa tâm hai phân tử; r_0: khoảng cách cân bằng (cỡ kích thước phân tử)',
                condition: 'Áp dụng cho mọi thể rắn, lỏng, khí ở mức độ tương tác khác nhau',
              },
            ],
            pitfalls: [
              'Nhầm rằng khi vật ở trạng thái cân bằng hoặc đứng yên thì phân tử ngừng chuyển động — thực tế phân tử chỉ có thể giảm tốc độ khi hạ nhiệt độ, không bao giờ ngừng hẳn ở T > 0 K.',
              'Nhầm rằng chỉ có lực hút khi kéo vật hoặc chỉ có lực đẩy khi nén vật — thực tế lực hút và lực đẩy luôn tồn tại đồng thời, chỉ khác nhau về độ lớn chiếm ưu thế.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 1',
          },
          {
            id: 'ch1_t1_f2',
            code: 'Dạng 2',
            title: 'Đặc điểm 3 thể Rắn – Lỏng – Khí & Phân loại chất rắn',
            recognition: 'So sánh khoảng cách phân tử, mức độ liên kết, kiểu chuyển động, hình dạng – thể tích và phân biệt chất rắn kết tinh với vô định hình.',
            corePoints: [
              'Thể rắn: khoảng cách phân tử rất nhỏ, lực liên kết rất mạnh; phân tử dao động quanh vị trí cân bằng cố định → có hình dạng và thể tích xác định, rất khó nén.',
              'Thể lỏng: khoảng cách trung bình, lực liên kết yếu hơn thể rắn; phân tử dao động quanh vị trí cân bằng có thể di chuyển → có thể tích xác định nhưng không có hình dạng riêng (có hình dạng bình chứa), khó nén.',
              'Thể khí: khoảng cách rất lớn, lực liên kết rất yếu; phân tử chuyển động hỗn loạn về mọi phía → không có hình dạng và thể tích riêng (chiếm toàn bộ bình chứa), dễ nén.',
              'Chất rắn kết tinh (muối ăn, thạch anh, kim cương, kim loại): có cấu trúc mạng tinh thể xác định → có nhiệt độ nóng chảy xác định. Đơn tinh thể có tính dị hướng; đa tinh thể có tính đẳng hướng.',
              'Chất rắn vô định hình (thủy tinh, nhựa, cao su, sáp nến): không có cấu trúc tinh thể → không có nhiệt độ nóng chảy xác định (mềm dần khi đun), có tính đẳng hướng.',
            ],
            formulas: [],
            tables: [
              {
                title: 'Bảng so sánh đặc điểm 3 thể của chất',
                headers: ['Tiêu chí', 'Thể rắn', 'Thể lỏng', 'Thể khí'],
                rows: [
                  ['Khoảng cách phân tử', 'Rất nhỏ (sắp xếp trật tự)', 'Trung bình', 'Rất lớn (gấp nhiều lần kích thước)'],
                  ['Lực liên kết', 'Rất mạnh', 'Trung bình (lớn hơn khí)', 'Rất yếu'],
                  ['Chuyển động phân tử', 'Dao động quanh VTCB cố định', 'Dao động quanh VTCB di chuyển được', 'Chuyển động hỗn loạn mọi phía'],
                  ['Hình dạng & thể tích', 'Hình dạng & thể tích riêng', 'Thể tích riêng, hình dạng bình chứa', 'Không có hình dạng & thể tích riêng'],
                  ['Tính chịu nén', 'Rất khó nén', 'Khó nén', 'Rất dễ nén'],
                ],
              },
            ],
            diagram: 'molecular_states_forces',
            pitfalls: [
              'Nhầm đa tinh thể (ví dụ: sắt, đồng thông thường) là chất vô định hình vì đều đẳng hướng — thực tế đa tinh thể gồm vô số tinh thể nhỏ sắp xếp hỗn loạn nên đẳng hướng nhưng VẪN có nhiệt độ nóng chảy xác định.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 1',
          },
        ],
      },
      {
        id: 'ch1_t2_chuyenthe',
        order: 'Chủ đề 2',
        title: 'Sự chuyển thể của các chất',
        summary: 'Các quá trình thu nhiệt – tỏa nhiệt khi chuyển giữa rắn, lỏng, khí; nóng chảy, đông đặc, bay hơi và sôi.',
        forms: [
          {
            id: 'ch1_t2_f1',
            code: 'Dạng 1',
            title: 'Bản đồ 6 quá trình chuyển thể & Chiều trao đổi nhiệt',
            recognition: 'Xác định tên gọi quá trình chuyển pha (nóng chảy, đông đặc, hóa hơi, ngưng tụ, thăng hoa, ngưng kết) và chiều thu/tỏa nhiệt lượng.',
            corePoints: [
              'Các quá trình THU nhiệt lượng (tăng mức độ tự do của phân tử): Nóng chảy (Rắn → Lỏng), Hóa hơi (Lỏng → Khí), Thăng hoa (Rắn → Khí trực tiếp, ví dụ băng khô CO₂, iốt).',
              'Các quá trình TỎA nhiệt lượng (các phân tử liên kết chặt chẽ lại): Đông đặc (Lỏng → Rắn), Ngưng tụ (Khí → Lỏng), Ngưng kết (Khí → Rắn trực tiếp).',
              'Trong suốt thời gian diễn ra quá trình chuyển thể của chất nguyên chất (nóng chảy kết tinh, đông đặc kết tinh, sôi) ở áp suất không đổi: nhiệt độ của chất KHÔNG ĐỔI.',
            ],
            formulas: [],
            diagram: 'phase_triangle',
            pitfalls: [
              'Nhầm rằng vật đang thu nhiệt thì nhiệt độ bắt buộc phải tăng — khi đang nóng chảy hoặc đang sôi, nhiệt lượng thu vào dùng để phá vỡ liên kết phân tử (tăng thế năng phân tử) nên nhiệt độ đứng yên.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 2',
          },
          {
            id: 'ch1_t2_f2',
            code: 'Dạng 2',
            title: 'Sự nóng chảy, đông đặc & Sự hóa hơi (Bay hơi – Sôi)',
            recognition: 'Phân biệt cơ chế bay hơi và sôi; nắm các yếu tố làm thay đổi tốc độ bay hơi và nhiệt độ sôi.',
            corePoints: [
              'Nóng chảy & Đông đặc: Đa số chất kết tinh tăng thể tích khi nóng chảy, trừ ngoại lệ quan trọng là nước đá (giảm thể tích khi tan → nước đá nhẹ hơn nên nổi trên mặt nước; nước đặc nhất ở $4^\\circ\\text{C}$).',
              'Sự bay hơi: Xảy ra chỉ trên MẶT THOÁNG chất lỏng, ở MỌI nhiệt độ. Tốc độ bay hơi tăng khi: diện tích mặt thoáng lớn, nhiệt độ cao, có gió thổi mạnh, độ ẩm không khí thấp (và phụ thuộc bản chất chất lỏng).',
              'Quá trình ngưng tụ luôn xảy ra đồng thời với bay hơi; chất lỏng cạn dần khi tốc độ bay hơi > tốc độ ngưng tụ. Vì các phân tử có động năng lớn thoát ra khỏi mặt thoáng nên sự bay hơi làm chất lỏng còn lại bị lạnh đi.',
              'Sự sôi: Xảy ra đồng thời cả TRONG LÒNG và TRÊN MẶT THOÁNG chất lỏng tại một nhiệt độ xác định ($t_{\\text{sôi}}$).',
              'Nhiệt độ sôi phụ thuộc vào BẢN CHẤT chất lỏng và ÁP SUẤT bên trên mặt thoáng: áp suất ngoài càng cao thì nhiệt độ sôi càng tăng (nguyên lí nồi áp suất); lên núi cao áp suất giảm nên nước sôi dưới $100^\\circ\\text{C}$.',
            ],
            formulas: [],
            tables: [
              {
                title: 'Phân biệt Bay hơi và Sôi',
                headers: ['Đặc điểm', 'Bay hơi', 'Sôi'],
                rows: [
                  ['Vị trí xảy ra', 'Chỉ ở mặt thoáng chất lỏng', 'Cả trong lòng (bọt khí) và trên mặt thoáng'],
                  ['Nhiệt độ xảy ra', 'Mọi nhiệt độ', 'Chỉ ở nhiệt độ sôi xác định (ứng với áp suất ngoài)'],
                  ['Ảnh hưởng nhiệt độ', 'Làm lạnh chất lỏng nếu không cấp nhiệt', 'Nhiệt độ giữ không đổi trong suốt lúc sôi'],
                ],
              },
            ],
            pitfalls: [
              'Cho rằng nước chỉ hóa hơi ở $100^\\circ\\text{C}$ — thực chất bay hơi xảy ra ở mọi nhiệt độ (ví dụ phơi quần áo ở $25^\\circ\\text{C}$ vẫn khô), còn $100^\\circ\\text{C}$ ở 1 atm là nhiệt độ SÔI.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 2',
          },
        ],
      },
      {
        id: 'ch1_t3_noinang',
        order: 'Chủ đề 3',
        title: 'Nội năng & Định luật I Nhiệt động lực học',
        summary: 'Khái niệm nội năng, hai cách biến đổi nội năng, công thức ΔU = A + Q, quy ước dấu và động cơ nhiệt.',
        forms: [
          {
            id: 'ch1_t3_f1',
            code: 'Dạng 1',
            title: 'Nội năng & Hai cách làm biến đổi nội năng',
            recognition: 'Phân biệt nội năng với nhiệt năng/cơ năng; nhận diện quá trình thực hiện công hay truyền nhiệt.',
            corePoints: [
              'Nội năng $U$ (đơn vị Jun, $\\text{J}$) của một vật là tổng động năng chuyển động nhiệt ($W_đ$) và thế năng tương tác ($W_t$) của các phân tử cấu tạo nên vật.',
              'Nội năng phụ thuộc vào nhiệt độ $T$ và thể tích $V$: $U = f(T, V)$. Riêng đối với khí lí tưởng (bỏ qua thế năng tương tác phân tử), nội năng CHỈ phụ thuộc vào nhiệt độ $T$: $U = \\frac{i}{2}nRT$.',
              'Thực hiện công: có sự chuyển hóa giữa cơ năng (hoặc dạng năng lượng khác) sang nội năng (ví dụ: cọ xát hai bàn tay, nén pit-tông xi-lanh).',
              'Truyền nhiệt: có sự truyền trực tiếp nội năng từ vật có nhiệt độ cao sang vật có nhiệt độ thấp thông qua dẫn nhiệt, đối lưu hoặc bức xạ nhiệt (không có sự thực hiện công cơ học).',
            ],
            formulas: [
              {
                label: 'Nội năng tổng quát & khí lí tưởng',
                latex: 'U = \\sum W_{\\text{đ}} + \\sum W_{\\text{t}} \\quad ; \\quad U_{\\text{khí lí tưởng}} = f(T)',
                variables: 'U: nội năng (J); T: nhiệt độ tuyệt đối (K)',
                condition: 'Khí lí tưởng có thế năng tương tác phân tử bằng 0 nên U chỉ phụ thuộc T',
              },
            ],
            pitfalls: [
              'Nhầm "nhiệt lượng" là nội năng của vật — nhiệt lượng $Q$ không phải hàm trạng thái mà là SỐ ĐO phần nội năng vật nhận thêm hoặc mất đi trong quá trình truyền nhiệt.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 3 & Công thức VL12',
          },
          {
            id: 'ch1_t3_f2',
            code: 'Dạng 2',
            title: 'Định luật I Nhiệt động lực học & Động cơ nhiệt',
            recognition: 'Xác định đúng dấu của $Q, A, \\Delta U$ trong hệ thức $\\Delta U = A + Q$; tính công khí đẳng áp và hiệu suất động cơ nhiệt.',
            corePoints: [
              'Định luật I NĐLH: Độ biến thiên nội năng của hệ bằng tổng công và nhiệt lượng mà hệ nhận được: $\\Delta U = A + Q$.',
              'Quy ước dấu chuẩn (hệ là vật đang xét): $Q > 0$ khi hệ NHẬN nhiệt, $Q < 0$ khi hệ TRUYỀN/TỎA nhiệt; $A > 0$ khi hệ NHẬN công (bị nén), $A < 0$ khi hệ THỰC HIỆN/SINH công (khí dãn nở đẩy pit-tông).',
              'Khi khí dãn nở hoặc bị nén đẳng áp dưới áp suất $p$: công mà khối khí NHẬN được là $A = -p\\Delta V = -p(V_2 - V_1)$ (chú ý: khí dãn nở $\\Delta V > 0 \\Rightarrow A < 0$; khí bị nén $\\Delta V < 0 \\Rightarrow A > 0$).',
              'Động cơ nhiệt gồm 3 bộ phận: Nguồn nóng ($T_1$, cung cấp nhiệt $Q_1$), Bộ phận phát động (tác nhân sinh công có ích $|A|$), Nguồn lạnh ($T_2$, nhận nhiệt thải $Q_2$).',
              'Hiệu suất động cơ nhiệt thực tế luôn nhỏ hơn 1 (và nhỏ hơn hiệu suất lí tưởng Carnot $H_{\\max} = 1 - \\frac{T_2}{T_1}$) vì luôn có nhiệt $Q_2$ tỏa ra nguồn lạnh.',
            ],
            formulas: [
              {
                label: 'Định luật I NĐLH',
                latex: '\\Delta U = A + Q',
                variables: 'ΔU: độ biến thiên nội năng (J); A: công (J); Q: nhiệt lượng (J)',
                condition: 'Theo đúng quy ước dấu nhận (+) / tỏa hoặc sinh (−)',
              },
              {
                label: 'Công đẳng áp (hệ nhận)',
                latex: 'A = -p\\Delta V = -p(V_2 - V_1)',
                variables: 'p: áp suất không đổi (Pa); V_1, V_2: thể tích đầu/cuối (m³)',
                condition: 'Quá trình đẳng áp; dùng đơn vị chuẩn SI (Pa và m³)',
              },
              {
                label: 'Hiệu suất động cơ nhiệt',
                latex: 'H = \\frac{|A|}{Q_1} = \\frac{Q_1 - Q_2}{Q_1} \\le H_{\\text{Carnot}} = 1 - \\frac{T_2}{T_1}',
                variables: 'Q_1: nhiệt nhận từ nguồn nóng; Q_2: nhiệt nhả cho nguồn lạnh; T_1, T_2 (K)',
                condition: 'T_1 > T_2 (tính bằng Kelvin)',
              },
            ],
            diagram: 'first_law_signs',
            pitfalls: [
              'Lỗi dấu phổ biến nhất: Đề bài cho "khí thực hiện công 50 J" nhưng thay $A = +50$ thay vì $A = -50\\text{ J}$.',
              'Quên đổi $\\Delta V$ từ lít sang $\\text{m}^3$ ($1\\text{ lít} = 10^{-3}\\text{ m}^3$) hoặc $p$ sang $\\text{Pa}$ khi tính $A = -p\\Delta V$.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 3 & Công thức VL12',
          },
        ],
      },
      {
        id: 'ch1_t4_nhietdo',
        order: 'Chủ đề 4',
        title: 'Nhiệt độ, Thang nhiệt độ & Nhiệt kế',
        summary: 'Trạng thái cân bằng nhiệt, 3 thang nhiệt độ Celsius – Kelvin – Fahrenheit và cách quy đổi thang đo bất kì.',
        forms: [
          {
            id: 'ch1_t4_f1',
            code: 'Dạng 1',
            title: 'Thang nhiệt độ Celsius, Kelvin, Fahrenheit & Quy đổi thang bất kì',
            recognition: 'Chuyển đổi giữa $t(^\\circ\\text{C})$, $T(\\text{K})$, $t(^\\circ\\text{F})$, độ biến thiên nhiệt độ và thang đo tuyến tính $X$ bất kì.',
            corePoints: [
              'Nhiệt năng chỉ tự truyền từ vật có nhiệt độ cao hơn sang vật có nhiệt độ thấp hơn cho tới khi đạt trạng thái CÂN BẰNG NHIỆT (nhiệt độ bằng nhau, ngừng trao đổi nhiệt thực chất).',
              'Thang Celsius ($^\circ\\text{C}$): chọn $0^\\circ\\text{C}$ là điểm đóng băng và $100^\\circ\\text{C}$ là điểm sôi của nước tinh khiết ở áp suất tiêu chuẩn $1\\text{ atm}$.',
              'Thang Kelvin ($\\text{K}$ — thang nhiệt độ tuyệt đối, đơn vị chuẩn SI): độ không tuyệt đối $0\\text{ K} = -273,15^\\circ\\text{C}$ (thường lấy $-273^\\circ\\text{C}$), ứng với trạng thái động năng chuyển động nhiệt phân tử bằng 0 và thế năng nhỏ nhất. Điểm ba của nước là $273,16\\text{ K}$ ($0,01^\\circ\\text{C}$); $1\\text{ K} = \\frac{1}{273,16}$ nhiệt độ điểm ba.',
              'Thang Fahrenheit ($^\\circ\\text{F}$): điểm đóng băng nước là $32^\\circ\\text{F}$, điểm sôi nước là $212^\\circ\\text{F}$ (chia làm 180 khoảng).',
              'Độ chia trong thang Kelvin và thang Celsius BẰNG NHAU nên ĐỘ BIẾN THIÊN nhiệt độ bằng nhau: $\\Delta T(\\text{K}) = \\Delta t(^\\circ\\text{C})$. Còn với thang Fahrenheit: $\\Delta t(^\\circ\\text{F}) = 1,8\\Delta t(^\\circ\\text{C})$.',
              'Với nhiệt kế bất kì có thang đo tuyến tính $X$ (biết hai mốc tương ứng với nước đá tan $X_0$ và nước sôi $X_{100}$): dùng tỉ lệ tam giác/tuyến tính $\\frac{X - X_0}{X_{100} - X_0} = \\frac{t - 0}{100 - 0}$.',
            ],
            formulas: [
              {
                label: 'Đổi Celsius ↔ Kelvin',
                latex: 'T(\\text{K}) = t(^\\circ\\text{C}) + 273,15 \\approx t(^\\circ\\text{C}) + 273',
                variables: 'T: nhiệt độ tuyệt đối (K); t: nhiệt độ Celsius (°C)',
              },
              {
                label: 'Đổi Celsius ↔ Fahrenheit',
                latex: 't(^\\circ\\text{F}) = 32 + 1,8\\,t(^\\circ\\text{C}) = 32 + \\frac{9}{5}t(^\\circ\\text{C})',
                variables: 't(°F): nhiệt độ Fahrenheit; t(°C): nhiệt độ Celsius',
              },
              {
                label: 'Độ biến thiên nhiệt độ',
                latex: '\\Delta T(\\text{K}) = \\Delta t(^\\circ\\text{C}) \\quad ; \\quad \\Delta t(^\\circ\\text{F}) = 1,8\\,\\Delta t(^\\circ\\text{C})',
                variables: 'ΔT, Δt: độ tăng hoặc giảm nhiệt độ',
                condition: 'Không cộng thêm 273 khi tính ĐỘ CHÊNH LỆCH nhiệt độ!',
              },
              {
                label: 'Nội suy thang nhiệt kế tuyến tính X',
                latex: '\\frac{X - X_{\\text{đóng băng}}}{X_{\\text{sôi}} - X_{\\text{đóng băng}}} = \\frac{t(^\\circ\\text{C}) - 0}{100 - 0}',
                variables: 'X: số chỉ nhiệt kế X; X_đóng băng, X_sôi: mốc ứng với 0°C và 100°C',
              },
            ],
            diagram: 'thermometer_scales',
            pitfalls: [
              'Cộng nhầm 273 vào ĐỘ TĂNG nhiệt độ (ví dụ "tăng thêm $20^\\circ\\text{C}$" tức là $\\Delta T = 20\\text{ K}$, KHÔNG phải $293\\text{ K}$!).',
              'Nhầm điểm cắt $-273,15^\\circ\\text{C}$ thành $-273,15\\text{ K}$ — thực tế $0\\text{ K}$ mới là độ không tuyệt đối, không có nhiệt độ âm trên thang Kelvin.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 4 & Công thức VL12',
          },
          {
            id: 'ch1_t4_f2',
            code: 'Dạng 2',
            title: 'Cơ sở vật lí & Phạm vi ứng dụng các loại nhiệt kế',
            recognition: 'Chọn loại nhiệt kế phù hợp với dải đo và giải thích đại lượng vật lí biến đổi theo nhiệt độ.',
            corePoints: [
              'Nhiệt kế chất lỏng (thủy ngân $-39^\\circ\\text{C}\\to 357^\\circ\\text{C}$, rượu $-114^\\circ\\text{C}\\to 78^\\circ\\text{C}$): dựa trên sự dãn nở vì nhiệt của chất lỏng.',
              'Nhiệt kế khí: dựa trên sự thay đổi áp suất (khi giữ $V$ không đổi) theo nhiệt độ — độ chính xác cao, dải đo rộng.',
              'Nhiệt kế kim loại (lưỡng kim): dựa trên sự dãn nở vì nhiệt khác nhau của hai thanh kim loại ghép chặt.',
              'Nhiệt kế điện trở & cặp nhiệt điện: dựa trên sự phụ thuộc của điện trở kim loại hoặc suất điện động nhiệt điện vào nhiệt độ — đo được nhiệt độ rất cao hoặc rất thấp.',
              'Nhiệt kế hồng ngoại (không tiếp xúc): đo cường độ bức xạ hồng ngoại do vật phát ra.',
            ],
            formulas: [],
            pitfalls: [
              'Dùng nhiệt kế rượu đo nhiệt độ nước sôi ($100^\\circ\\text{C} > 78^\\circ\\text{C}$ sôi của rượu) hoặc dùng nhiệt kế thủy ngân ở vùng cực lạnh dưới $-40^\\circ\\text{C}$ (thủy ngân đông đặc ở $-39^\\circ\\text{C}$).',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 4',
          },
        ],
      },
      {
        id: 'ch1_t5_nhietdungrieng',
        order: 'Chủ đề 5',
        title: 'Nhiệt dung riêng & Phương trình cân bằng nhiệt',
        summary: 'Định nghĩa nhiệt dung riêng, công thức Q = mcΔt, bảng tra cứu giá trị và phương trình cân bằng nhiệt.',
        forms: [
          {
            id: 'ch1_t5_f1',
            code: 'Dạng 1',
            title: 'Nhiệt dung riêng c & Phương trình cân bằng nhiệt',
            recognition: 'Tính nhiệt lượng làm tăng/giảm nhiệt độ của một chất (chưa chuyển thể) hoặc tìm nhiệt độ cân bằng khi trộn nhiều vật.',
            corePoints: [
              'Nhiệt dung riêng $c$ (đơn vị $\\text{J/(kg}\\cdot\\text{K)}$ hoặc $\\text{J/(kg}\\cdot^\\circ\\text{C)}$) của một chất là nhiệt lượng cần truyền cho $1\\text{ kg}$ chất đó để làm nhiệt độ của nó tăng thêm $1\\text{ K}$ (hay $1^\\circ\\text{C}$).',
              'Nước có nhiệt dung riêng rất lớn ($c \\approx 4180\\text{–}4200\\text{ J/(kg}\\cdot\\text{K)}$) nên nóng chậm, nguội chậm — giúp điều hòa khí hậu và làm chất tải nhiệt tốt.',
              'Nguyên lí cân bằng nhiệt (hệ cô lập, bỏ qua trao đổi nhiệt với môi trường): tổng đại số các nhiệt lượng trao đổi bằng 0, hay tổng nhiệt lượng tỏa ra bằng tổng nhiệt lượng thu vào ($Q_{\\text{tỏa}} = Q_{\\text{thu}}$).',
              'Nếu có nguồn điện/bếp cấp nhiệt công suất $P$ với hiệu suất $H$: $Q_{\\text{có ích}} = H\\cdot P\\cdot \\tau$ (với $\\tau$ là thời gian đun tính bằng giây).',
            ],
            formulas: [
              {
                label: 'Nhiệt lượng làm đổi nhiệt độ',
                latex: 'Q = m\\,c\\,\\Delta T = m\\,c\\,(t_2 - t_1)',
                variables: 'm: khối lượng (kg); c: nhiệt dung riêng (J/kg·K); ΔT: độ biến thiên nhiệt độ (K hoặc °C)',
                condition: 'Không xảy ra sự chuyển thể trong khoảng nhiệt độ xét',
              },
              {
                label: 'Phương trình cân bằng nhiệt & Nhiệt độ cân bằng',
                latex: '\\sum Q_{\\text{tỏa}} = \\sum Q_{\\text{thu}} \\quad \\Rightarrow \\quad t_{\\text{cb}} = \\frac{\\sum m_i c_i t_i}{\\sum m_i c_i}',
                variables: 'm_i, c_i, t_i: khối lượng, nhiệt dung riêng, nhiệt độ ban đầu của vật thứ i',
                condition: 'Áp dụng công thức tường minh t_cb khi các vật KHÔNG chuyển thể',
              },
              {
                label: 'Công suất nguồn nhiệt & hiệu suất',
                latex: 'Q_{\\text{toàn phần}} = P\\cdot \\tau \\quad ; \\quad Q_{\\text{thu}} = H \\cdot P \\cdot \\tau',
                variables: 'P: công suất (W = J/s); τ: thời gian đun (s); H: hiệu suất (0 < H ≤ 1)',
              },
            ],
            tables: [
              {
                title: 'Bảng nhiệt dung riêng thường gặp (J/kg·K)',
                headers: ['Chất', 'c (J/kg·K)', 'Chất', 'c (J/kg·K)'],
                rows: [
                  ['Nước lỏng', '4180 – 4200', 'Nhôm', '880'],
                  ['Nước đá', '2100', 'Sắt / Thép', '460'],
                  ['Rượu', '2500', 'Đồng', '380'],
                  ['Đất / Bê tông', '800 – 880', 'Chì / Thủy ngân', '126 – 140'],
                ],
              },
            ],
            pitfalls: [
              'Áp dụng máy móc công thức $t_{\\text{cb}} = \\frac{\\sum m_i c_i t_i}{\\sum m_i c_i}$ khi có nước đá tan hoặc nước hóa hơi — nếu có chuyển thể bắt buộc phải kiểm tra ngưỡng $0^\\circ\\text{C}$ hoặc $100^\\circ\\text{C}$ trước!',
              'Quên đổi khối lượng từ gam sang kilôgam ($1\\text{ g} = 10^{-3}\\text{ kg}$) hoặc quên đổi thời gian từ phút sang giây.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 5 & Công thức VL12',
          },
        ],
      },
      {
        id: 'ch1_t6_annhiet',
        order: 'Chủ đề 6',
        title: 'Nhiệt nóng chảy riêng, Nhiệt hóa hơi riêng & Đồ thị chuyển thể',
        summary: 'Ẩn nhiệt nóng chảy λ, ẩn nhiệt hóa hơi L và đọc hiểu đường biểu diễn nhiệt độ theo nhiệt lượng/thời gian.',
        forms: [
          {
            id: 'ch1_t6_f1',
            code: 'Dạng 1',
            title: 'Nhiệt nóng chảy riêng λ & Nhiệt hóa hơi riêng L',
            recognition: 'Nhiệt lượng cần cung cấp hoặc tỏa ra đúng tại nhiệt độ nóng chảy / nhiệt độ sôi để chuyển hoàn toàn pha của một lượng chất.',
            corePoints: [
              'Nhiệt nóng chảy riêng $\\lambda$ (đơn vị $\\text{J/kg}$) của một chất rắn kết tinh là nhiệt lượng cần để làm nóng chảy hoàn toàn $1\\text{ kg}$ chất đó ở nhiệt độ nóng chảy. Với nước đá: $\\lambda \\approx 3,34\\cdot 10^5\\text{ J/kg}$.',
              'Nhiệt hóa hơi riêng $L$ (đơn vị $\\text{J/kg}$) của một chất lỏng là nhiệt lượng cần để làm hóa hơi hoàn toàn $1\\text{ kg}$ chất lỏng đó ở nhiệt độ sôi (và áp suất xác định). Với nước ở $100^\\circ\\text{C}$: $L \\approx 2,26\\cdot 10^6 \\text{–} 2,3\\cdot 10^6\\text{ J/kg}$.',
              'Lưu ý: Nhiệt hóa hơi riêng của nước rất lớn (gấp ~6,8 lần nhiệt nóng chảy riêng của nước đá và gấp ~5,4 lần nhiệt lượng đun $1\\text{ kg}$ nước từ $0^\\circ\\text{C}$ lên $100^\\circ\\text{C}$), nên hơi nước $100^\\circ\\text{C}$ gây bỏng nặng hơn nước sôi $100^\\circ\\text{C}$ rất nhiều.',
            ],
            formulas: [
              {
                label: 'Nhiệt lượng nóng chảy / đông đặc',
                latex: 'Q_{\\text{nc}} = \\lambda\\,m',
                variables: 'λ: nhiệt nóng chảy riêng (J/kg); m: khối lượng phần chất bị nóng chảy (kg)',
                condition: 'Chỉ áp dụng cho chất rắn kết tinh tại đúng nhiệt độ nóng chảy',
              },
              {
                label: 'Nhiệt lượng hóa hơi / ngưng tụ',
                latex: 'Q_{\\text{hh}} = L\\,m',
                variables: 'L: nhiệt hóa hơi riêng (J/kg); m: khối lượng phần chất hóa hơi/ngưng tụ (kg)',
                condition: 'Thường xét tại nhiệt độ sôi; m là khối lượng phần ĐÃ chuyển thể (không nhất thiết toàn bộ bình)',
              },
            ],
            pitfalls: [
              'Thay nhầm khối lượng toàn bộ nước ban đầu vào $Q = Lm$ khi chỉ có một phần khối lượng $\\Delta m$ bay hơi đi.',
              'Quên bước kiểm tra xem nhiệt lượng tỏa ra có đủ làm tan hết đá (hoặc đun sôi hết nước) hay chỉ làm chuyển thể một phần.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 6 & Công thức VL12',
          },
          {
            id: 'ch1_t6_f2',
            code: 'Dạng 2',
            title: 'Đọc hiểu đồ thị chuyển thể của nước (t, Q) hoặc (t, τ)',
            recognition: 'Phân tích các đoạn nghiêng (tăng nhiệt độ) và các đoạn nằm ngang (chuyển thể) trên đồ thị nhiệt độ – thời gian / nhiệt lượng.',
            corePoints: [
              'Đoạn đi lên nghiêng: vật đang ở MỘT thể duy nhất và tăng nhiệt độ ($Q = mc\\Delta t$). Độ dốc $\\frac{\\Delta t}{\\Delta Q} = \\frac{1}{mc}$ càng lớn thì nhiệt dung riêng $c$ của thể đó càng nhỏ (ví dụ $c_{\\text{đá}} < c_{\\text{nước}}$ nên đoạn đun đá dốc hơn đoạn đun nước lỏng).',
              'Đoạn nằm ngang (nhiệt độ không đổi): vật đang CHUYỂN THỂ ($0^\\circ\\text{C}$: Rắn + Lỏng cùng tồn tại khi nóng chảy; $100^\\circ\\text{C}$: Lỏng + Hơi cùng tồn tại khi sôi).',
              'Độ dài đoạn nằm ngang tỉ lệ thuận với nhiệt lượng chuyển thể ($\\lambda m$ hoặc $Lm$). Khi nguồn cấp công suất $P$ không đổi, thời gian $\\Delta \\tau$ tỉ lệ thuận trực tiếp với nhiệt lượng $Q = P\\Delta \\tau$.',
            ],
            formulas: [
              {
                label: 'Tổng nhiệt lượng chuyển nước đá từ t₁ < 0°C thành hơi nước ở t₂ ≥ 100°C',
                latex: 'Q_{\\text{tổng}} = m c_{\\text{đá}}(0 - t_1) + \\lambda m + m c_{\\text{nước}}(100 - 0) + L m + m c_{\\text{hơi}}(t_2 - 100)',
                variables: 'Gồm tối đa 5 giai đoạn liên tiếp',
              },
            ],
            diagram: 'water_heating_curve',
            pitfalls: [
              'Nhầm trục hoành là thời gian $\\tau$ với nhiệt lượng $Q$: nếu đồ thị cho $\\tau$ (giây/phút), phải nhân với công suất có ích $P_{\\text{ích}} = H\\cdot P$ để ra nhiệt lượng $Q$.',
            ],
            sourceLabel: 'Bản đồ kiến thức VL12 · Bài 6',
          },
        ],
      },
    ],
  },
  {
    id: 'ch2_khi',
    code: 'Chương 2',
    title: 'Khí lí tưởng',
    subtitle: 'Động học phân tử khí, 3 đẳng quá trình, phương trình trạng thái – Clapeyron, đồ thị và áp suất khí',
    sourceNote: 'Tổng hợp từ Phong tỏa Vật lí 12 (Thầy Vũ Ngọc Anh), Tổng hợp Chương 2 & Bản đồ kiến thức',
    topics: [
      {
        id: 'ch2_t1_mohinh',
        order: 'Chủ đề 1',
        title: 'Mô hình động học phân tử chất khí & Lượng chất',
        summary: 'Chuyển động Brown, các giả thuyết của khí lí tưởng và công thức cầu nối số mol – số phân tử – khối lượng.',
        forms: [
          {
            id: 'ch2_t1_f1',
            code: 'Dạng 1',
            title: 'Chuyển động Brown, Khí lí tưởng & Cầu nối lượng chất',
            recognition: 'Nhận biết giả thuyết mô hình khí lí tưởng và quy đổi giữa số mol $n$, khối lượng $m$, số phân tử $N$, thể tích đktc.',
            corePoints: [
              'Chuyển động Brown (1827): chuyển động hỗn loạn, không ngừng của các hạt nhỏ lơ lửng trong chất lỏng hoặc chất khí do va chạm không cân bằng của các phân tử môi trường từ mọi phía. Nhiệt độ càng cao, hạt càng chuyển động mạnh.',
              'Mô hình khí lí tưởng: (1) Các phân tử được coi là chất điểm (kích thước rất nhỏ so với khoảng cách giữa chúng); (2) Không tương tác với nhau khi chưa va chạm; (3) Giữa hai lần va chạm liên tiếp, phân tử chuyển động thẳng đều; (4) Va chạm với nhau và với thành bình là va chạm hoàn toàn đàn hồi.',
              'Số Avogadro $N_A = 6,02\\cdot 10^{23}\\text{ mol}^{-1}$ là số phân tử có trong $1\\text{ mol}$ chất bất kì.',
              'Khối lượng mol hay dùng: $M_{\\text{H}_2} = 2$, $M_{\\text{He}} = 4$, $M_{\\text{N}_2} = 28$, $M_{\\text{O}_2} = 32$, $M_{\\text{CO}_2} = 44$, $M_{\\text{không khí}} \\approx 29\\text{ (g/mol)}$.',
            ],
            formulas: [
              {
                label: 'Cầu nối lượng chất (mol)',
                latex: 'n = \\frac{m}{M} = \\frac{N}{N_A} = \\frac{V_{\\text{đktc}}}{22,4}',
                variables: 'n: số mol; m: khối lượng (g); M: khối lượng mol (g/mol); N: số phân tử; N_A = 6,02·10²³ mol⁻¹',
                condition: 'V/22,4 chỉ đúng ở điều kiện tiêu chuẩn cũ (0°C, 1 atm); dùng R=8,31 hoặc R=0,082 cho mọi điều kiện',
              },
              {
                label: 'Khối lượng một phân tử',
                latex: 'm_0 = \\frac{M}{N_A}',
                variables: 'm_0: khối lượng 1 phân tử (kg nếu đổi M sang kg/mol)',
              },
            ],
            pitfalls: [
              'Nhầm khối lượng mol $M$ của khí nguyên tử với khí phân tử (ví dụ khí ôxi là $\\text{O}_2 \\Rightarrow M = 32\\text{ g/mol}$, KHÔNG phải 16; khí hiđrô $\\text{H}_2 \\Rightarrow M = 2$, còn heli đơn nguyên tử $\\text{He} \\Rightarrow M = 4$).',
              'Quên đổi $M$ từ $\\text{g/mol}$ sang $\\text{kg/mol}$ ($\\times 10^{-3}$) khi thay vào hệ SI.',
            ],
            sourceLabel: 'Phong tỏa VL12 · Chương 2 & Tổng hợp Chương 2 (Dạng 1)',
          },
        ],
      },
      {
        id: 'ch2_t2_boyle',
        order: 'Chủ đề 2',
        title: 'Thông số trạng thái & Quá trình đẳng nhiệt (Định luật Boyle)',
        summary: 'Ba thông số (p, V, T), bảng quy đổi đơn vị áp suất – thể tích và định luật Boyle cho lượng khí không đổi.',
        forms: [
          {
            id: 'ch2_t2_f1',
            code: 'Dạng 2A',
            title: 'Ba thông số trạng thái (p, V, T) & Quy đổi đơn vị chuẩn',
            recognition: 'Đọc và đồng bộ đơn vị áp suất, thể tích, nhiệt độ tuyệt đối trước khi giải mọi phương trình chất khí.',
            corePoints: [
              'Trạng thái một lượng khí xác định được mô tả bởi 3 thông số trạng thái: áp suất $p$, thể tích $V$ và nhiệt độ tuyệt đối $T(\\text{K}) = t(^\\circ\\text{C}) + 273$.',
              'Bắt buộc sử dụng nhiệt độ tuyệt đối $T(\\text{K})$ trong mọi định luật chất khí (Charles, đẳng tích, Clapeyron).',
              'Đơn vị áp suất chuẩn SI là Pascal ($\\text{Pa} = \\text{N/m}^2$); trong công thức đẳng quá trình $p_1V_1 = p_2V_2$ chỉ cần $p_1, p_2$ cùng đơn vị và $V_1, V_2$ cùng đơn vị.',
            ],
            formulas: [
              {
                label: 'Áp suất định nghĩa & Hệ số đổi đơn vị áp suất',
                latex: 'p = \\frac{F}{S} \\quad ; \\quad 1\\text{ atm} = 1,013\\cdot 10^5\\text{ Pa} = 760\\text{ mmHg} \\quad ; \\quad 1\\text{ bar} = 10^5\\text{ Pa}',
                variables: '1 mmHg ≈ 133,3 Pa; 1 at ≈ 9,81·10⁴ Pa',
              },
              {
                label: 'Quy đổi thể tích',
                latex: '1\\text{ m}^3 = 10^3\\text{ lít (dm}^3) = 10^6\\text{ cm}^3\\text{ (ml)}',
                variables: '1 lít = 10⁻³ m³; 1 cm³ = 10⁻⁶ m³',
              },
            ],
            pitfalls: [
              'Lẫn lộn $1\\text{ cm}^3 = 10^{-3}\\text{ m}^3$ — sai! Phải là $1\\text{ cm}^3 = 10^{-6}\\text{ m}^3$, còn $1\\text{ lít} = 1\\text{ dm}^3 = 10^{-3}\\text{ m}^3$.',
            ],
            sourceLabel: 'Tổng hợp Chương 2 · Dạng 2 & Phong tỏa VL12',
          },
          {
            id: 'ch2_t2_f2',
            code: 'Dạng 2B',
            title: 'Quá trình đẳng nhiệt — Định luật Boyle & Lý thuyết bơm khí',
            recognition: 'Lượng khí xác định ($m = \\text{const}$) biến đổi ở nhiệt độ không đổi ($T = \\text{const}$), hoặc bơm khí đẳng nhiệt nhiều lần.',
            corePoints: [
              'Định luật Boyle: Trong quá trình đẳng nhiệt của một lượng khí nhất định, áp suất tỉ lệ nghịch với thể tích ($p \\sim \\frac{1}{V}$).',
              'Với xi-lanh tiết diện đều $S$: thể tích tỉ lệ với chiều dài cột khí $V = S\\cdot l \\Rightarrow p_1 l_1 = p_2 l_2$.',
              'Lý thuyết bơm khí đẳng nhiệt $n$ lần mỗi lần hút thể tích $V_0$ ở áp suất $p_0$ vào bình dung tích $V$: áp dụng bảo toàn lượng khí (quy đổi tất cả về cùng một thể tích ở trạng thái cuối): Nếu ban đầu bình ĐÃ CÓ sẵn khí ở áp suất $p_0$: $p V = p_0(V + nV_0)$. Nếu ban đầu bình CHÂN KHÔNG (rỗng): $p V = p_0 n V_0$.',
              'Hình dạng đường đẳng nhiệt: Đường hypebol trong hệ $(p, V)$ (đường nằm xa gốc tọa độ hơn có nhiệt độ $T$ cao hơn); đường thẳng vuông góc trục $T$ trong $(V, T)$ và $(p, T)$; đường thẳng kéo dài qua gốc $O$ trong $(p, 1/V)$.',
            ],
            formulas: [
              {
                label: 'Định luật Boyle',
                latex: 'p_1 V_1 = p_2 V_2 \\quad (\\text{hay } pV = \\text{const})',
                variables: 'p_1, p_2: áp suất; V_1, V_2: thể tích',
                condition: 'Khối lượng khí m và nhiệt độ T không đổi',
              },
              {
                label: 'Bơm khí đẳng nhiệt n lần vào bình dung tích V',
                latex: 'p_{\\text{sau}} V = p_0 (V_{\\text{ban đầu nếu có}} + n V_0)',
                variables: 'V_0: thể tích 1 lần bơm ở áp suất p_0; n: số lần bơm',
                condition: 'Bình có sẵn khí ở áp suất p_0 (hoặc p_đầu V + p_0 nV_0 = p_sau V); nếu bình chân không thì bỏ V ở vế phải',
              },
            ],
            pitfalls: [
              'Quên phần khí CÓ SẴN trong bình/lốp xe trước khi bơm ở bài toán bơm khí đẳng nhiệt.',
              'Quên mất đường hypebol trong $(p, V)$ nằm càng xa trục tọa độ thì nhiệt độ $T$ càng LỚN ($T_2 > T_1$).',
            ],
            sourceLabel: 'Phong tỏa VL12 · Dạng 2 & Tổng hợp Chương 2',
          },
        ],
      },
      {
        id: 'ch2_t3_charles',
        order: 'Chủ đề 3',
        title: 'Quá trình đẳng áp — Định luật Charles',
        summary: 'Mối quan hệ tỉ lệ thuận giữa thể tích và nhiệt độ tuyệt đối khi áp suất không đổi.',
        forms: [
          {
            id: 'ch2_t3_f1',
            code: 'Dạng 3',
            title: 'Định luật Charles & Đường đẳng áp',
            recognition: 'Lượng khí xác định biến đổi ở áp suất không đổi ($p = \\text{const}$), ví dụ pit-tông di chuyển tự do không ma sát trong xi-lanh hở.',
            corePoints: [
              'Định luật Charles: Trong quá trình đẳng áp của một lượng khí nhất định, thể tích tỉ lệ thuận với nhiệt độ tuyệt đối ($V \\sim T$).',
              'Hình dạng đường đẳng áp: Trong hệ $(V, T)$, là đường thẳng có đường kéo dài đi qua gốc tọa độ $O(0\\text{ K}, 0)$. Trên đồ thị $(V, t^\\circ\\text{C})$, đường thẳng cắt trục hoành tại $-273^\\circ\\text{C}$.',
              'Quy tắc so sánh áp suất các đường đẳng áp trên $(V, T)$: Kẻ một đường thẳng đứng $T = \\text{const}$ cắt các đường đẳng áp — đường nào nằm TRÊN (thể tích $V$ lớn hơn, độ dốc lớn hơn) thì có áp suất NHỎ HƠN ($p_1 < p_2$ vì $pV = nRT \\Rightarrow \\frac{V}{T} = \\frac{nR}{p}$).',
              'Giới hạn áp dụng với khí thực: định luật chuẩn xác nhất khi áp suất không quá lớn ($p \\le 10^6\\text{ Pa}$) và nhiệt độ không quá thấp ($T \\ge 200\\text{ K}$).',
            ],
            formulas: [
              {
                label: 'Định luật Charles',
                latex: '\\frac{V_1}{T_1} = \\frac{V_2}{T_2} \\quad \\Rightarrow \\quad \\frac{\\Delta V}{V_1} = \\frac{\\Delta T}{T_1}',
                variables: 'V: thể tích (cùng đơn vị); T: nhiệt độ tuyệt đối (bắt buộc đơn vị K)',
                condition: 'm = const và p = const; khí lí tưởng',
              },
            ],
            pitfalls: [
              'Lập tỉ số trực tiếp bằng độ C ($\\frac{V_1}{t_1} = \\frac{V_2}{t_2}$) — SAI NGHIÊM TRỌNG, phải đổi sang Kelvin $T = t + 273$.',
              'Nhầm quy tắc so sánh hai đường đẳng áp trên $(V, T)$: đường dốc hơn có $p$ NHỎ hơn, không phải lớn hơn!',
            ],
            sourceLabel: 'Phong tỏa VL12 · Dạng 3 & Tổng hợp Chương 2',
          },
        ],
      },
      {
        id: 'ch2_t4_dangtich',
        order: 'Chủ đề 4',
        title: 'Quá trình đẳng tích',
        summary: 'Mối quan hệ tỉ lệ thuận giữa áp suất và nhiệt độ tuyệt đối trong bình kín thể tích không đổi.',
        forms: [
          {
            id: 'ch2_t4_f1',
            code: 'Dạng 4',
            title: 'Định luật đẳng tích & Đường đẳng tích',
            recognition: 'Lượng khí kín đựng trong bình cứng, chai thủy tinh, bóng đèn hoặc xi-lanh khóa chặt pit-tông ($V = \\text{const}, m = \\text{const}$).',
            corePoints: [
              'Trong quá trình đẳng tích của một lượng khí nhất định, áp suất tỉ lệ thuận với nhiệt độ tuyệt đối ($p \\sim T$).',
              'Khi nhiệt độ tăng thêm $\\Delta T$: độ tăng áp suất $\\Delta p = p_2 - p_1$ thỏa mãn $\\frac{\\Delta p}{p_1} = \\frac{\\Delta T}{T_1}$ (rất hay dùng khi đề chỉ cho độ tăng/giảm nhiệt độ và độ tăng/giảm áp suất).',
              'Đường đẳng tích trong $(p, T)$: đường thẳng có đường kéo dài đi qua gốc tọa độ $O(0\\text{ K}, 0)$. Đường nằm TRÊN (dốc hơn) có thể tích NHỎ HƠN ($V_1 < V_2$ vì $\\frac{p}{T} = \\frac{nR}{V}$).',
            ],
            formulas: [
              {
                label: 'Hệ thức đẳng tích',
                latex: '\\frac{p_1}{T_1} = \\frac{p_2}{T_2} \\quad \\Rightarrow \\quad \\frac{\\Delta p}{p_1} = \\frac{\\Delta T}{T_1}',
                variables: 'p: áp suất (cùng đơn vị); T: nhiệt độ tuyệt đối (K)',
                condition: 'm = const và V = const',
              },
            ],
            pitfalls: [
              'Quên kiểm tra xem bình có van xả hay nắp bật ra không — nếu khí thoát ra ngoài thì $m$ đổi, không còn là đẳng tích của cùng lượng khí.',
              'Trên $(p, T)$, đường đẳng tích dốc hơn ứng với thể tích $V$ NHỎ hơn.',
            ],
            sourceLabel: 'Phong tỏa VL12 · Dạng 4 & Tổng hợp Chương 2',
          },
        ],
      },
      {
        id: 'ch2_t5_clapeyron',
        order: 'Chủ đề 5',
        title: 'Phương trình trạng thái & Phương trình Clapeyron',
        summary: 'Xử lí khi cả 3 thông số (p, V, T) đồng thời thay đổi và bài toán thay đổi lượng khí / khối lượng riêng.',
        forms: [
          {
            id: 'ch2_t5_f1',
            code: 'Dạng 5 & 6',
            title: 'Phương trình trạng thái & Phương trình Clapeyron — Khối lượng riêng',
            recognition: 'Dùng Phương trình trạng thái khi 3 thông số đều đổi ($m$ giữ nguyên); dùng Clapeyron khi đề bài nhắc tới khối lượng $m$, số mol $n$, khối lượng riêng $\\rho$ hoặc khí bị rò rỉ/xả/bơm thêm.',
            corePoints: [
              'Phương trình trạng thái khí lí tưởng (lượng khí không đổi): $\\frac{pV}{T} = \\text{const}$. Đây là phương trình tổng quát chứa cả 3 định luật Boyle, Charles và đẳng tích.',
              'Phương trình Clapeyron: $pV = nRT = \\frac{m}{M}RT$. Hằng số khí lí tưởng $R = 8,31\\text{ J/(mol}\\cdot\\text{K)}$ khi dùng chuẩn SI ($p$: Pa, $V$: $\\text{m}^3$, $T$: K); hoặc $R \\approx 0,082\\text{ atm}\\cdot\\text{lít/(mol}\\cdot\\text{K)}$ khi dùng $p$: atm, $V$: lít.',
              'Công thức khối lượng riêng chất khí: $\\rho = \\frac{m}{V} = \\frac{pM}{RT}$ (chú ý đơn vị đồng bộ: nếu dùng $R = 8,31$ thì đổi $M$ sang $\\text{kg/mol}$ để $\\rho$ ra $\\text{kg/m}^3$).',
              'Khi lượng khí thay đổi (thoát khí, bơm thêm, thông hai bình): so sánh theo số mol $n = \\frac{pV}{RT}$ hoặc khối lượng $m = \\frac{pVM}{RT}$. Với bình kín thông nhau: tổng số mol bảo toàn $n_{\\text{trước}} = n_{\\text{sau}} \\Rightarrow \\frac{p_1V_1}{T_1} + \\frac{p_2V_2}{T_2} = \\frac{p(V_1 + V_2)}{T}$.',
            ],
            formulas: [
              {
                label: 'Phương trình trạng thái (m = const)',
                latex: '\\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2}',
                variables: 'T_1, T_2 bắt buộc tính bằng Kelvin (K)',
              },
              {
                label: 'Phương trình Clapeyron',
                latex: 'pV = nRT = \\frac{m}{M}RT',
                variables: 'R = 8,31 J/(mol·K) với (Pa, m³, K); hoặc R = 0,082 atm·lít/(mol·K)',
                condition: 'Áp dụng được ngay cả khi lượng khí m hoặc n thay đổi giữa hai trạng thái',
              },
              {
                label: 'Khối lượng riêng chất khí & Tỉ số lượng khí',
                latex: '\\rho = \\frac{m}{V} = \\frac{pM}{RT} \\quad ; \\quad \\frac{m_1}{m_2} = \\frac{p_1 V_1 T_2}{p_2 V_2 T_1}',
                variables: 'ρ: khối lượng riêng (kg/m³); M: khối lượng mol (kg/mol khi dùng R = 8,31)',
              },
            ],
            pitfalls: [
              'Sai hệ số $R$: Lấy $R = 8,31$ nhưng vẫn giữ $V$ theo lít và $p$ theo $\\text{atm}$ — dẫn tới lệch kết quả hàng trăm lần!',
              'Quên đổi $M$ từ $\\text{g/mol}$ sang $\\text{kg/mol}$ (nhân $10^{-3}$) khi tính khối lượng $m$ (kg) hoặc khối lượng riêng $\\rho$ ($\text{kg/m}^3$) bằng $R = 8,31$.',
            ],
            sourceLabel: 'Phong tỏa VL12 · Dạng 5, 6 & Tổng hợp Chương 2',
          },
        ],
      },
      {
        id: 'ch2_t6_ong_dothi',
        order: 'Chủ đề 6',
        title: 'Áp suất cột chất lỏng, Ống thủy ngân, Đồ thị & Tình huống thực tế',
        summary: '5 tư thế ống thủy ngân, cân bằng pit-tông, ma trận nhận dạng 3 đồ thị và nguyên lí khinh khí cầu.',
        forms: [
          {
            id: 'ch2_t6_f1',
            code: 'Dạng 7',
            title: 'Cột thủy ngân (5 tư thế), Cột nước & Cân bằng Pit-tông',
            recognition: 'Tính áp suất khối khí bị giam bởi cột thủy ngân có chiều dài $h$ (mmHg/cmHg), cột nước độ sâu $h$, hoặc pit-tông khối lượng $M$ tiết diện $S$.',
            corePoints: [
              'Áp suất thủy tĩnh tại độ sâu $h$ trong chất lỏng khối lượng riêng $\\rho$ dưới khí quyển $p_0$: $p = p_0 + \\rho g h$ (ví dụ với nước $\\rho = 1000\\text{ kg/m}^3$, cứ xuống sâu $10\\text{ m}$ áp suất tăng thêm cỡ $1\\text{ atm}$).',
              'Với ống thủy tinh chứa cột thủy ngân dài $h$ (tính bằng $\\text{mm}$ hoặc $\\text{cm}$) giam khí ở đáy ống, khí quyển $p_0$ (cùng đơn vị $\\text{mmHg}$ hoặc $\\text{cmHg}$): áp suất khí bằng tổng hoặc hiệu áp suất khí quyển và thành phần trọng lực cột $\\text{Hg}$ chiếu lên trục ống.',
              'Với pit-tông khối lượng $M$, tiết diện $S$: áp suất do trọng lượng pit-tông gây thêm là $\\Delta p = \\frac{Mg}{S}$. Nằm ngang: $p = p_0$; Thẳng đứng miệng hướng lên: $p = p_0 + \\frac{Mg}{S}$; Miệng hướng xuống: $p = p_0 - \\frac{Mg}{S}$.',
            ],
            formulas: [
              {
                label: '5 tư thế ống thủy ngân (đơn vị mmHg hoặc cmHg)',
                latex: 'p = \\begin{cases} p_0 & \\text{(nằm ngang)} \\\\ p_0 + h & \\text{(đứng, miệng lên)} \\\\ p_0 - h & \\text{(đứng, miệng xuống)} \\\\ p_0 + h\\sin\\alpha & \\text{(nghiêng góc } \\alpha \\text{ so với ngang, miệng lên)} \\\\ p_0 - h\\sin\\alpha & \\text{(nghiêng góc } \\alpha \\text{ so với ngang, miệng xuống)} \\end{cases}',
                variables: 'h: độ dài cột Hg; α: góc giữa ống và phương ngang (nếu đề cho góc β so với phương thẳng đứng thì thay sinα bằng cosβ)',
              },
              {
                label: 'Áp suất thủy tĩnh & Pit-tông',
                latex: 'p = p_0 + \\rho g h \\quad ; \\quad p_{\\text{pit-tông}} = p_0 \\pm \\frac{Mg}{S}',
                variables: 'ρ: KLR chất lỏng (kg/m³); h: độ sâu (m); M: khối lượng pit-tông (kg); S: tiết diện (m²)',
              },
            ],
            diagram: 'mercury_tube_orientations',
            pitfalls: [
              'Đề bài cho góc hợp với phương THẲNG ĐỨNG nhưng vẫn dùng $\\sin\\alpha$ theo thói quen thay vì $\\cos\\beta$.',
              'Trộn đơn vị $\\text{cmHg}$ với $\\text{mmHg}$ hoặc $\\text{Pa}$ khi cộng $p_0 \\pm h$.',
            ],
            sourceLabel: 'Phong tỏa VL12 · Dạng 7 & Tổng hợp Chương 2',
          },
          {
            id: 'ch2_t6_f2',
            code: 'Dạng 8',
            title: 'Ma trận nhận dạng & chuyển đổi 3 hệ trục đồ thị (p–V, V–T, p–T)',
            recognition: 'Nhận dạng đẳng quá trình từ đồ thị, so sánh thông số thứ ba giữa 2 đường đồng đẳng và chuyển vẽ chu trình sang hệ trục khác.',
            corePoints: [
              'Nguyên tắc vàng đọc đồ thị: Đường thẳng song song (vuông góc) với trục nào thì đại lượng trên trục còn lại (hoặc trục vuông góc) KHÔNG ĐỔI.',
              'Trên $(p, V)$: đường vuông góc $p$ là Đẳng áp; đường vuông góc $V$ là Đẳng tích; đường Hypebol là Đẳng nhiệt (đường nằm trên/xa gốc hơn có $T$ lớn hơn).',
              'Trên $(V, T)$: đường thẳng qua $O$ là Đẳng áp (đường dốc hơn có $p$ NHỎ hơn); đường vuông góc $V$ là Đẳng tích; đường vuông góc $T$ là Đẳng nhiệt.',
              'Trên $(p, T)$: đường thẳng qua $O$ là Đẳng tích (đường dốc hơn có $V$ NHỎ hơn); đường vuông góc $p$ là Đẳng áp; đường vuông góc $T$ là Đẳng nhiệt.',
              'Quy trình chuyển chu trình sang hệ trục mới: (1) Gọi tên từng giai đoạn $1\\to 2$, $2\\to 3$, ... và chiều tăng/giảm của $(p, V, T)$; (2) Xác định hình dạng chuẩn của từng quá trình trên hệ trục mới; (3) Vẽ nối tiếp khép kín đúng chiều mũi tên.',
            ],
            formulas: [],
            diagram: 'gas_process_graphs',
            pitfalls: [
              'Thấy đường thẳng trong $(p, V)$ nối hai điểm có đường kéo dài qua $O$ rồi kết luận là đẳng nhiệt/đẳng tích — thực tế đường thẳng nghiêng trong $(p, V)$ là quá trình tổng quát (cả $p, V, T$ đều đổi), tuyệt đối không phải đẳng quá trình!',
              'Đồ thị cho trục $t(^\\circ\\text{C})$ thay vì $T(\\text{K})$: đường đẳng áp/đẳng tích sẽ cắt trục hoành tại $-273^\\circ\\text{C}$, không đi qua số $0^\\circ\\text{C}$!',
            ],
            sourceLabel: 'Tổng hợp Chương 2 · Dạng 8 & Phong tỏa VL12',
          },
          {
            id: 'ch2_t6_f3',
            code: 'Dạng 10',
            title: 'Tổng hợp lý thuyết Khinh khí cầu & Ứng dụng thực tế',
            recognition: 'Phân biệt khinh khí cầu vỏ HỞ (áp suất không đổi, thoát bớt khí khi nóng) với bóng bay/vỏ KÍN; giải thích hiện tượng thực tế.',
            corePoints: [
              'Khinh khí cầu vỏ hở: luôn thông với không khí bên ngoài nên áp suất trong bằng áp suất ngoài ($p_{\\text{trong}} = p_{\\text{ngoài}}$). Khi đốt nóng khí bên trong, một phần khí thoát ra ngoài nên khối lượng riêng $\\rho_2$ trong khinh khí cầu GIẢM xuống ($\\rho_2 = \\rho_1\\frac{T_1}{T_2}$).',
              'Điều kiện khinh khí cầu bay lên: Lực đẩy Archimedes của không khí ngoài lớn hơn hoặc bằng tổng trọng lượng vỏ và lượng khí nóng bên trong: $F_A = P_{\\text{vỏ}} + P_{\\text{khí nóng}} \\Leftrightarrow \\rho_1 g V = (m_{\\text{vỏ}} + \\rho_2 V)g \\Rightarrow \\rho_2 = \\rho_1 - \\frac{m_{\\text{vỏ}}}{V}$.',
              'Bong bóng khí nổi từ đáy hồ lên mặt nước (nhiệt độ coi như không đổi): áp suất ngoài giảm ($p = p_0 + \\rho g h$ giảm khi $h$ giảm) $\\Rightarrow$ thể tích $V$ TĂNG lên theo định luật Boyle.',
              'Ống nghiệm/chuông lặn úp ngược dìm xuống nước: áp suất khí trong ống tăng $\\Rightarrow$ thể tích giảm $\\Rightarrow$ nước tràn vào một phần cột ống.',
            ],
            formulas: [
              {
                label: 'Cân bằng lực & Nhiệt độ tối thiểu khinh khí cầu vỏ hở',
                latex: '\\rho_{\\text{ngoài}} V = m_{\\text{vỏ}} + \\rho_{\\text{trong}} V \\quad ; \\quad \\frac{T_{\\text{trong}}}{T_{\\text{ngoài}}} = \\frac{\\rho_{\\text{ngoài}}}{\\rho_{\\text{trong}}}',
                variables: 'ρ_ngoài: KLR không khí lạnh ngoài; m_vỏ: khối lượng vỏ + tải; V: dung tích khinh khí cầu',
                condition: 'Áp suất khí trong và ngoài bằng nhau (p = const)',
              },
            ],
            pitfalls: [
              'Áp dụng nhầm $V_1/T_1 = V_2/T_2$ cho khinh khí cầu vỏ hở — khinh khí cầu có thể tích $V$ cố định nhưng LƯỢNG KHÍ thay đổi (thoát khí ra dưới đáy), phải dùng $\\rho T = \\text{const}$ (do $p = \\text{const}$).',
            ],
            sourceLabel: 'Phong tỏa VL12 · Khí lí tưởng & Tổng hợp Chương 2',
          },
        ],
      },
      {
        id: 'ch2_t7_dongnang',
        order: 'Chủ đề 7',
        title: 'Áp suất khí theo mô hình ĐHPT & Động năng phân tử',
        summary: 'Liên hệ đại lượng vĩ mô (p, T) với đại lượng vi mô (mật độ phân tử μ, động năng trung bình E_đ, tốc độ v_rms).',
        forms: [
          {
            id: 'ch2_t7_f1',
            code: 'Dạng 9',
            title: 'Áp suất chất khí, Động năng tịnh tiến & Tốc độ căn quân phương',
            recognition: 'Liên hệ giữa áp suất $p$, mật độ phân tử $\\mu = N/V$, động năng tịnh tiến trung bình $\\overline{E_đ}$, hằng số Boltzmann $k$ và tốc độ $v_{\\text{rms}}$.',
            corePoints: [
              'Áp suất chất khí tác dụng lên thành bình do vô số phân tử khí chuyển động hỗn loạn va chạm đàn hồi liên tục vào thành bình: $p = \\frac{1}{3}\\mu m_0 \\overline{v^2} = \\frac{1}{3}\\rho \\overline{v^2} = \\frac{2}{3}\\mu \\overline{E_đ}$.',
              'Động năng tịnh tiến trung bình của phân tử khí: $\\overline{E_đ} = \\frac{3}{2}kT$ với hằng số Boltzmann $k = \\frac{R}{N_A} \\approx 1,38\\cdot 10^{-23}\\text{ J/K}$.',
              'KẾT LUẬN QUAN TRỌNG: Động năng tịnh tiến trung bình $\\overline{E_đ}$ CHỈ phụ thuộc vào nhiệt độ tuyệt đối $T$, KHÔNG phụ thuộc vào bản chất khí ($M$ hay $m_0$) hay áp suất! Hai khí khác nhau ở cùng nhiệt độ $T$ luôn có cùng $\\overline{E_đ}$.',
              'Tốc độ căn quân phương $v_{\\text{rms}} = \\sqrt{\\overline{v^2}} = \\sqrt{\\frac{3kT}{m_0}} = \\sqrt{\\frac{3RT}{M}}$: ở cùng nhiệt độ, phân tử khí có khối lượng mol $M$ càng nhỏ (như $\\text{H}_2, \\text{He}$) thì chuyển động càng nhanh.',
            ],
            formulas: [
              {
                label: 'Áp suất khí theo mô hình ĐHPT',
                latex: 'p = \\frac{1}{3}\\mu m_0 \\overline{v^2} = \\frac{1}{3}\\rho \\overline{v^2} = \\frac{2}{3}\\mu \\overline{E_đ} \\quad \\left(\\mu = \\frac{N}{V}\\right)',
                variables: 'μ: mật độ phân tử (phân tử/m³); m_0: khối lượng 1 phân tử (kg); ρ: KLR (kg/m³)',
              },
              {
                label: 'Động năng tịnh tiến trung bình của 1 phân tử',
                latex: '\\overline{E_đ} = \\frac{1}{2}m_0 \\overline{v^2} = \\frac{3}{2}kT \\quad \\left(k = \\frac{R}{N_A} = 1,38\\cdot 10^{-23}\\text{ J/K}\\right)',
                variables: 'T: nhiệt độ tuyệt đối (K)',
                condition: 'Chỉ phụ thuộc T, không phụ thuộc loại khí',
              },
              {
                label: 'Tốc độ căn quân phương',
                latex: 'v_{\\text{rms}} = \\sqrt{\\overline{v^2}} = \\sqrt{\\frac{3kT}{m_0}} = \\sqrt{\\frac{3RT}{M}}',
                variables: 'R = 8,31 J/(mol·K); M: khối lượng mol đổi sang kg/mol (VD: O₂ = 32·10⁻³ kg/mol)',
                condition: 'Bắt buộc đổi M sang kg/mol để v_rms ra m/s',
              },
            ],
            pitfalls: [
              'Thay $M = 32\\text{ g/mol}$ thẳng vào $\\sqrt{\\frac{3RT}{M}}$ mà quên nhân $10^{-3}$ — tốc độ bị sai lệch $\\sqrt{1000} \\approx 31,6$ lần!',
              'Nghĩ rằng khí nặng hơn ($\\text{O}_2$) ở cùng nhiệt độ thì có động năng trung bình lớn hơn khí nhẹ ($\\text{H}_2$) — thực tế $\\overline{E_đ} = \\frac{3}{2}kT$ BẰNG NHAU, chỉ có tốc độ $v_{\\text{rms}}$ khác nhau.',
            ],
            sourceLabel: 'Phong tỏa VL12 · Dạng 9 & Công thức VL12',
          },
        ],
      },
      {
        id: 'ch2_t8_tongket',
        order: 'Chủ đề 8',
        title: 'Tổng kết lỗi sai kinh điển & Bảng tra nhanh Chương 2',
        summary: 'Hệ thống 8 lỗi sai phổ biến nhất khi học Chương Khí lí tưởng và quy tắc kiểm tra nhanh.',
        forms: [
          {
            id: 'ch2_t8_f1',
            code: 'Tổng hợp',
            title: 'Bảng đối chiếu 8 lỗi sai hay gặp & Nguyên tắc khắc phục',
            recognition: 'Rà soát điều kiện áp dụng và đơn vị trước khi kết luận bất kì nhận định lí thuyết nào.',
            corePoints: [
              'Luôn kiểm tra 2 câu hỏi trước khi áp dụng định luật đẳng quá trình: (1) Khối lượng khí $m$ có thực sự không đổi không (có bị bơm thêm hay rò rỉ)? (2) Đã đổi nhiệt độ sang Kelvin ($T = t + 273$) chưa?',
              'Luôn đồng bộ cặp $(p, V, R)$: dùng $R = 8,31$ đi với $(\\text{Pa}, \\text{m}^3, \\text{kg/mol})$; dùng $R = 0,082$ đi với $(\\text{atm}, \\text{lít})$.',
            ],
            formulas: [],
            tables: [
              {
                title: '8 lỗi sai thường gặp & Cách khắc phục chuẩn',
                headers: ['Lỗi sai thường gặp', 'Cách khắc phục đúng'],
                rows: [
                  ['Quên đổi °C sang Kelvin (K)', 'Mọi công thức $T$ đều dùng $T(\\text{K}) = t(^\\circ\\text{C}) + 273$'],
                  ['Dùng $R = 8,31$ với $V$ (lít) hoặc $p$ (atm)', 'Đổi $1\\text{ lít} = 10^{-3}\\text{ m}^3$, $1\\text{ atm} = 1,013\\cdot 10^5\\text{ Pa}$ (hoặc dùng $R = 0,082$)'],
                  ['Quên đổi $M$ sang kg/mol khi tính $v_{\\text{rms}}, \\rho$', 'Lấy $M(\\text{g/mol}) \\times 10^{-3}$ khi ghép với $R = 8,31$'],
                  ['Nhầm dấu $\\pm h$ ở ống thủy ngân', 'Miệng lên: trọng lực Hg đè xuống $\\Rightarrow p = p_0 + h$; Miệng xuống: $p = p_0 - h$'],
                  ['Nhầm góc nghiêng với phương thẳng đứng/ngang', 'Vẽ nhanh hình chiếu trọng lực cột Hg theo đúng phương ống'],
                  ['Quên khí có sẵn trong bình khi bơm đẳng nhiệt', 'Tính tổng lượng khí: $n_{\\text{sau}} = n_{\\text{có sẵn}} + n_{\\text{bơm thêm}}$'],
                  ['Nhìn đồ thị đường dốc hơn tưởng thông số kia lớn hơn', 'Trong $(V,T)$ dốc hơn $\\Rightarrow p$ NHỎ hơn; trong $(p,T)$ dốc hơn $\\Rightarrow V$ NHỎ hơn'],
                  ['Áp dụng Boyle/Charles khi $m$ đã thay đổi', 'Dùng $pV = \\frac{m}{M}RT$ để lập tỉ số khi có thoát khí hoặc bơm thêm'],
                ],
              },
            ],
            pitfalls: [
              'Đừng bao giờ bỏ qua bước kiểm tra thứ nguyên (đơn vị) của vế trái và vế phải trong các câu nhận định lí thuyết.',
            ],
            sourceLabel: 'Tổng hợp Chương 2 · Trang 20–21',
          },
        ],
      },
    ],
  },
  {
    id: 'ch3_tutruong',
    code: 'Chương 3',
    title: 'Từ trường & Cảm ứng điện từ',
    subtitle: 'Từ trường dòng điện, lực từ, lực Lorentz, từ thông, định luật Faraday – Lenz và sóng điện từ',
    sourceNote: 'Tổng hợp từ Bảng công thức Vật lí 12 (Trang 2–3)',
    topics: [
      {
        id: 'ch3_t1_tutruong',
        order: 'Chủ đề 1',
        title: 'Từ trường & Cảm ứng từ của dòng điện',
        summary: 'Quy tắc nắm tay phải, cảm ứng từ dòng điện thẳng, tròn, ống dây và nguyên lí chồng chất.',
        forms: [
          {
            id: 'ch3_t1_f1',
            code: 'Dạng 1',
            title: 'Cảm ứng từ B & Nguyên lí chồng chất từ trường',
            recognition: 'Xác định phương, chiều (quy tắc nắm tay phải) và độ lớn cảm ứng từ của 3 dạng dòng điện cơ bản và hợp cảm ứng từ.',
            corePoints: [
              'Từ trường là dạng vật chất tồn tại xung quanh nam châm hoặc dòng điện (điện tích chuyển động), biểu hiện qua việc tác dụng lực từ lên nam châm khác hay dòng điện đặt trong nó.',
              'Quy tắc nắm tay phải: (Dây thẳng dài) Ngón cái chỉ chiều dòng điện $I$ $\\Rightarrow$ 4 ngón khum chỉ chiều đường sức từ. (Khung tròn / Ống dây) 4 ngón khum theo chiều $I$ $\\Rightarrow$ ngón cái choãi ra chỉ chiều $\\vec{B}$ trong lòng ống dây (đi vào cực Nam, đi ra cực Bắc).',
              'Nguyên lí chồng chất: $\\vec{B} = \\vec{B}_1 + \\vec{B}_2$. Nếu cùng chiều $B = B_1 + B_2$; ngược chiều $B = |B_1 - B_2|$; vuông góc $B = \\sqrt{B_1^2 + B_2^2}$; hợp góc $\\alpha$: $B^2 = B_1^2 + B_2^2 + 2B_1B_2\\cos\\alpha$.',
              'Vị trí cảm ứng từ tổng hợp bằng 0 ($\\vec{B}_1 + \\vec{B}_2 = \\vec{0}$): $\\vec{B}_1$ và $\\vec{B}_2$ phải cùng phương, ngược chiều và có độ lớn bằng nhau ($B_1 = B_2$).',
            ],
            formulas: [
              {
                label: 'Dòng điện thẳng dài',
                latex: 'B = 2\\cdot 10^{-7}\\frac{I}{r}',
                variables: 'I: cường độ dòng điện (A); r: khoảng cách từ điểm xét đến dây dẫn (m); B: cảm ứng từ (T)',
              },
              {
                label: 'Tại tâm khung dây tròn N vòng',
                latex: 'B = 2\\pi\\cdot 10^{-7}\\frac{N I}{R}',
                variables: 'N: số vòng dây; R: bán kính vòng dây (m)',
              },
              {
                label: 'Trong lòng ống dây hình trụ dài',
                latex: 'B = 4\\pi\\cdot 10^{-7}\\frac{N I}{l} = 4\\pi\\cdot 10^{-7} n I \\quad \\left(n = \\frac{N}{l}\\right)',
                variables: 'l: chiều dài ống dây (m); n: mật độ vòng dây (vòng/m)',
              },
            ],
            diagram: 'magnetic_right_hand',
            pitfalls: [
              'Nhầm đơn vị chiều dài $r, R, l$ theo cm mà không đổi sang mét ($\text{m}$).',
              'Nhầm quy tắc nắm tay phải (xác định chiều $\\vec{B}$) với quy tắc bàn tay trái (xác định chiều lực từ $\\vec{F}$).',
            ],
            sourceLabel: 'Công thức Vật lí 12 · Trang 2',
          },
        ],
      },
      {
        id: 'ch3_t2_luctu',
        order: 'Chủ đề 2',
        title: 'Lực từ, Momen từ & Lực Lorentz',
        summary: 'Lực từ tác dụng lên đoạn dây dẫn mang dòng điện, lực tương tác hai dây song song và lực Lorentz lên hạt mang điện.',
        forms: [
          {
            id: 'ch3_t2_f1',
            code: 'Dạng 1',
            title: 'Lực từ tác dụng lên dây dẫn & Momen ngẫu lực từ',
            recognition: 'Xác định chiều (bàn tay trái) và độ lớn lực từ, lực giữa hai dòng điện song song hoặc momen quay khung dây.',
            corePoints: [
              'Quy tắc bàn tay trái: Đặt bàn tay trái hứng các đường sức từ $\\vec{B}$ đâm xuyên vào lòng bàn tay, chiều từ cổ tay đến ngón giữa chỉ chiều dòng điện $I$ $\\Rightarrow$ ngón cái choãi $90^\\circ$ chỉ chiều lực từ $\\vec{F}$.',
              'Hai dòng điện thẳng dài đặt song song: cùng chiều thì HÚT nhau, ngược chiều thì ĐẨY nhau.',
              'Lực từ triệt tiêu ($F = 0$) khi đoạn dây dẫn đặt SONG SONG với đường sức từ ($\\alpha = 0^\\circ$ hoặc $180^\\circ$).',
            ],
            formulas: [
              {
                label: 'Lực từ tác dụng lên đoạn dây dài l',
                latex: 'F = B I l \\sin\\alpha',
                variables: 'α: góc hợp bởi vectơ chiều dòng điện và vectơ B',
              },
              {
                label: 'Lực tương tác giữa 2 dây thẳng song song',
                latex: 'F = 2\\cdot 10^{-7}\\frac{I_1 I_2}{r}\\cdot l',
                variables: 'r: khoảng cách giữa hai dây (m); l: chiều dài đoạn dây xét (m)',
              },
              {
                label: 'Momen ngẫu lực từ tác dụng lên khung dây',
                latex: 'M = N B I S \\sin\\varphi',
                variables: 'S: diện tích khung dây (m²); φ: góc giữa pháp tuyến khung dây và B',
              },
            ],
            pitfalls: [
              'Nhầm góc $\\alpha$ với góc hợp bởi mặt phẳng khung dây thay vì góc hợp bởi pháp tuyến khung dây $\\vec{n}$ trong công thức momen $M = NBIS\\sin\\varphi$.',
            ],
            sourceLabel: 'Công thức Vật lí 12 · Trang 2',
          },
          {
            id: 'ch3_t2_f2',
            code: 'Dạng 2',
            title: 'Lực Lorentz & Chuyển động hạt mang điện trong từ trường',
            recognition: 'Hạt điện tích $q$ chuyển động với vận tốc $\\vec{v}$ vào vùng từ trường $\\vec{B}$.',
            corePoints: [
              'Đặt bàn tay trái cho $\\vec{B}$ xuyên lòng bàn tay, chiều từ cổ tay đến ngón tay theo chiều $\\vec{v}$: nếu $q > 0$ ngón cái chỉ chiều lực Lorentz $\\vec{f}$; nếu $q < 0$ (như electron) lực Lorentz có chiều NGƯỢC lại.',
              'Lực Lorentz luôn vuông góc với vận tốc $\\vec{v}$ nên KHÔNG sinh công (không làm đổi độ lớn vận tốc, chỉ làm đổi hướng chuyển động).',
              'Khi $\\vec{v} \\perp \\vec{B}$: hạt chuyển động tròn đều với lực Lorentz đóng vai trò lực hướng tâm.',
            ],
            formulas: [
              {
                label: 'Độ lớn lực Lorentz',
                latex: 'f = |q|\\,v\\,B\\,\\sin\\alpha',
                variables: 'q: điện tích (C); v: vận tốc (m/s); α: góc giữa v và B',
              },
              {
                label: 'Bán kính & Chu kì quỹ đạo tròn (v ⊥ B)',
                latex: 'R = \\frac{m v}{|q| B} \\quad ; \\quad T = \\frac{2\\pi R}{v} = \\frac{2\\pi m}{|q| B}',
                variables: 'm: khối lượng hạt (kg); T không phụ thuộc vào vận tốc v',
              },
            ],
            pitfalls: [
              'Quên đảo ngược chiều lực Lorentz khi hạt mang điện âm ($q < 0$, electron).',
            ],
            sourceLabel: 'Công thức Vật lí 12 · Trang 2',
          },
        ],
      },
      {
        id: 'ch3_t3_camung',
        order: 'Chủ đề 3',
        title: 'Từ thông, Cảm ứng điện từ & Điện từ trường',
        summary: 'Từ thông Φ, định luật Faraday – Lenz, máy phát điện – máy biến áp và thang sóng điện từ.',
        forms: [
          {
            id: 'ch3_t3_f1',
            code: 'Dạng 1',
            title: 'Từ thông, Định luật Faraday & Định luật Lenz',
            recognition: 'Dòng điện cảm ứng xuất hiện khi từ thông qua mạch kín biến thiên; xác định chiều dòng điện cảm ứng và suất điện động.',
            corePoints: [
              'Định luật Lenz: Dòng điện cảm ứng có chiều sao cho từ trường do nó sinh ra có tác dụng CHỐNG LẠI sự biến thiên của từ thông ban đầu qua mạch kín (tăng thì chống lại bằng cách sinh $\\vec{B}_c$ ngược chiều $\\vec{B}$; giảm thì sinh $\\vec{B}_c$ cùng chiều $\\vec{B}$).',
              'Độ lớn suất điện động cảm ứng tỉ lệ với tốc độ biến thiên từ thông qua mạch kín.',
              'Điện từ trường: Nơi nào có từ trường biến thiên theo thời gian thì nơi đó xuất hiện điện trường xoáy (đường sức khép kín); nơi nào có điện trường biến thiên thì sinh ra từ trường. Sóng điện từ truyền được cả trong chân không với $\\vec{E} \\perp \\vec{B} \\perp \\vec{v}$ ($\vec{E}, \\vec{B}$ cùng pha).',
            ],
            formulas: [
              {
                label: 'Từ thông qua khung dây N vòng',
                latex: '\\Phi = N B S \\cos\\varphi \\quad (\\text{đơn vị: Weber, Wb})',
                variables: 'φ: góc giữa pháp tuyến mặt phẳng khung dây và vectơ cảm ứng từ B',
              },
              {
                label: 'Định luật Faraday & Đoạn dây chuyển động',
                latex: '|e_c| = \\left|\\frac{\\Delta \\Phi}{\\Delta t}\\right| = N\\left|\\frac{\\Delta (BS\\cos\\varphi)}{\\Delta t}\\right| \\quad ; \\quad |e_c| = B l v \\sin\\alpha',
                variables: 'l: chiều dài đoạn dây (m); v: tốc độ cắt đường sức (m/s)',
              },
              {
                label: 'Dòng điện xoay chiều & Máy biến áp lí tưởng',
                latex: 'I = \\frac{I_0}{\\sqrt{2}}, \\quad U = \\frac{U_0}{\\sqrt{2}} \\quad ; \\quad \\frac{U_1}{U_2} = \\frac{N_1}{N_2} = \\frac{I_2}{I_1}',
                variables: 'U, I: giá trị hiệu dụng; N_1, N_2: số vòng cuộn sơ cấp/thứ cấp',
                condition: 'Máy biến áp lí tưởng (bỏ qua hao phí)',
              },
            ],
            diagram: 'em_wave_lorentz',
            pitfalls: [
              'Đề cho góc giữa $\\vec{B}$ và MẶT PHẲNG khung dây $\\beta$, thay thẳng $\\cos\\beta$ thay vì $\\cos(90^\\circ - \\beta) = \\sin\\beta$ vào công thức $\\Phi = NBS\\cos\\varphi$.',
              'Nhầm giá trị cực đại ($U_0, I_0$) với giá trị hiệu dụng ($U, I$) trong các công thức công suất $P = UI\\cos\\varphi$ và máy biến áp.',
            ],
            sourceLabel: 'Công thức Vật lí 12 · Trang 2–3',
          },
        ],
      },
    ],
  },
  {
    id: 'ch4_hatnhan',
    code: 'Chương 4',
    title: 'Vật lí hạt nhân',
    subtitle: 'Cấu tạo hạt nhân, năng lượng liên kết, phản ứng hạt nhân và định luật phóng xạ',
    sourceNote: 'Tổng hợp từ Bảng công thức Vật lí 12 (Trang 3–4)',
    topics: [
      {
        id: 'ch4_t1_cautao',
        order: 'Chủ đề 1',
        title: 'Cấu tạo hạt nhân, Độ hụt khối & Năng lượng liên kết',
        summary: 'Kí hiệu hạt nhân, đồng vị, độ hụt khối Δm, năng lượng liên kết riêng và độ bền vững của hạt nhân.',
        forms: [
          {
            id: 'ch4_t1_f1',
            code: 'Dạng 1',
            title: 'Cấu trúc hạt nhân, Độ hụt khối & Năng lượng liên kết riêng',
            recognition: 'So sánh độ bền vững của các hạt nhân và liên hệ giữa khối lượng với năng lượng nghỉ $E = mc^2$.',
            corePoints: [
              'Hạt nhân $_Z^A X$ gồm $Z$ proton (điện tích $+e$) và $N = A - Z$ neutron (không mang điện); tổng $A$ gọi là số khối (số nucleon).',
              'Các đồng vị là những hạt nhân có cùng số $Z$ (cùng tính chất hóa học) nhưng khác số $N$ (khác số khối $A$).',
              'Đơn vị khối lượng nguyên tử $1\\text{ u} = \\frac{1}{12}$ khối lượng nguyên tử $^{12}_6\\text{C}$; năng lượng tương đương $1\\text{ u}c^2 \\approx 931,5\\text{ MeV}$.',
              'Khối lượng hạt nhân tạo thành luôn NHỎ HƠN tổng khối lượng các nucleon riêng lẻ cấu tạo nên nó — phần chênh lệch gọi là độ hụt khối $\\Delta m$.',
              'Hạt nhân có NĂNG LƯỢNG LIÊN KẾT RIÊNG ($E_{\\text{lkr}} = \\frac{E_{\\text{lk}}}{A}$) càng LỚN thì càng BỀN VỮNG (bền vững nhất ở khoảng $50 \\le A \\le 80$, như $^{56}\\text{Fe}$).',
            ],
            formulas: [
              {
                label: 'Bán kính hạt nhân',
                latex: 'R = R_0 A^{1/3} \\quad (R_0 \\approx 1,2\\cdot 10^{-15}\\text{ m})',
                variables: 'A: số khối; mật độ hạt nhân gần như không đổi với mọi hạt nhân',
              },
              {
                label: 'Độ hụt khối & Năng lượng liên kết',
                latex: '\\Delta m = Z m_p + (A - Z) m_n - m_{\\text{hn}} \\quad ; \\quad E_{\\text{lk}} = \\Delta m\\,c^2',
                variables: 'm_p, m_n, m_hn: khối lượng proton, neutron và hạt nhân',
              },
              {
                label: 'Năng lượng liên kết riêng (đo độ bền vững)',
                latex: 'E_{\\text{lkr}} = \\frac{E_{\\text{lk}}}{A}',
                variables: 'Đơn vị thường dùng: MeV/nucleon',
              },
            ],
            pitfalls: [
              'Nhầm rằng $E_{\\text{lk}}$ lớn hơn thì hạt nhân bền vững hơn — phải xét $E_{\\text{lkr}} = E_{\\text{lk}}/A$!',
              'Quên trừ khối lượng electron nếu đề cho khối lượng NGUYÊN TỬ thay vì khối lượng HẠT NHÂN.',
            ],
            sourceLabel: 'Công thức Vật lí 12 · Trang 3–4',
          },
        ],
      },
      {
        id: 'ch4_t2_phanung',
        order: 'Chủ đề 2',
        title: 'Phản ứng hạt nhân & Các định luật bảo toàn',
        summary: '4 định luật bảo toàn, năng lượng phản ứng tỏa/thu và phân biệt phản ứng phân hạch – nhiệt hạch.',
        forms: [
          {
            id: 'ch4_t2_f1',
            code: 'Dạng 1',
            title: 'Định luật bảo toàn & Năng lượng phản ứng hạt nhân',
            recognition: 'Phản ứng hạt nhân $A + B \\to C + D$: tìm hạt còn thiếu, xác định tỏa hay thu năng lượng và áp dụng bảo toàn năng lượng – động lượng.',
            corePoints: [
              '4 định luật bảo toàn trong phản ứng hạt nhân: (1) Bảo toàn số nucleon (số khối $A$); (2) Bảo toàn điện tích ($Z$); (3) Bảo toàn động lượng ($\\vec{p}_{\\text{trước}} = \\vec{p}_{\\text{sau}}$); (4) Bảo toàn năng lượng toàn phần.',
              'KHÔNG có định luật bảo toàn khối lượng nghỉ, KHÔNG bảo toàn số proton/neutron riêng lẻ, KHÔNG bảo toàn cơ năng.',
              'Nếu $\\Delta E > 0$: phản ứng TỎA năng lượng (các hạt sinh ra bền vững hơn). Nếu $\\Delta E < 0$: phản ứng THU năng lượng.',
              'Phân hạch: hạt nhân rất nặng ($^{235}\\text{U}, ^{239}\\text{Pu}$) hấp thụ neutron chậm vỡ thành hai hạt nhân trung bình (tỏa năng lượng). Nhiệt hạch: hai hạt nhân rất nhẹ ($^2\\text{H}, ^3\\text{H}$) tổng hợp thành hạt nhân nặng hơn ($^4\\text{He}$) ở nhiệt độ cực cao ($10^7\\text{–}10^8\\text{ K}$).',
            ],
            formulas: [
              {
                label: 'Bảo toàn số khối & điện tích',
                latex: 'A_1 + A_2 = A_3 + A_4 \\quad ; \\quad Z_1 + Z_2 = Z_3 + Z_4',
                variables: 'Áp dụng cho mọi phản ứng hạt nhân và phóng xạ',
              },
              {
                label: 'Năng lượng phản ứng hạt nhân ΔE',
                latex: '\\Delta E = (m_{\\text{tr}} - m_{\\text{sau}})c^2 = (\\Delta m_{\\text{sau}} - \\Delta m_{\\text{tr}})c^2 = E_{\\text{lk sau}} - E_{\\text{lk tr}} = K_{\\text{sau}} - K_{\\text{tr}}',
                variables: 'Chú ý thứ tự dấu: khối lượng lấy (Trước − Sau), còn E_lk và động năng K lấy (Sau − Trước)!',
              },
              {
                label: 'Liên hệ động lượng – động năng',
                latex: 'p^2 = 2 m K \\quad ; \\quad \\vec{p}_A + \\vec{p}_B = \\vec{p}_C + \\vec{p}_D',
                variables: 'p: động lượng; m: khối lượng hạt; K: động năng hạt',
              },
            ],
            pitfalls: [
              'Đảo nhầm dấu trong công thức $\\Delta E$: luôn nhớ "Khối lượng trước trừ sau; Liên kết/Động năng sau trừ trước".',
              'Tưởng rằng có định luật bảo toàn khối lượng hoặc bảo toàn số proton.',
            ],
            sourceLabel: 'Công thức Vật lí 12 · Trang 4',
          },
        ],
      },
      {
        id: 'ch4_t3_phongxa',
        order: 'Chủ đề 3',
        title: 'Hiện tượng phóng xạ & Định luật phóng xạ',
        summary: 'Bản chất các tia phóng xạ α, β⁻, β⁺, γ, chu kì bán rã T, hằng số phóng xạ λ và độ phóng xạ H.',
        forms: [
          {
            id: 'ch4_t3_f1',
            code: 'Dạng 1',
            title: 'Bản chất các tia phóng xạ & Định luật phóng xạ',
            recognition: 'Phân biệt tia $\\alpha, \\beta, \\gamma$ trong điện/từ trường và công thức tính số hạt còn lại, bị phân rã, độ phóng xạ $H$ theo thời gian $t$.',
            corePoints: [
              'Phóng xạ là quá trình phân rã tự phát của một hạt nhân không bền vững, hoàn toàn ngẫu nhiên và KHÔNG phụ thuộc vào các tác động bên ngoài như nhiệt độ, áp suất hay hóa chất.',
              'Tia $\\alpha$ ($^4_2\\text{He}$): mang điện $+2e$, đi được vài cm trong không khí, lệch về bản âm trong điện trường. Tia $\\beta^-$ ($^0_{-1}e$) và $\\beta^+$ ($^0_{+1}e$): lệch mạnh hơn $\\alpha$ vì khối lượng rất nhỏ. Tia $\\gamma$: sóng điện từ bước sóng cực ngắn, không mang điện $\\Rightarrow$ KHÔNG bị lệch trong điện trường và từ trường, đâm xuyên mạnh nhất.',
              'Sau mỗi chu kì bán rã $T$: số hạt nhân và khối lượng chất phóng xạ còn lại giảm đi một nửa ($50\\%$).',
              'Trong phản ứng phóng xạ $X \\to Y + \\text{tia}$: số hạt nhân con $Y$ tạo thành bằng đúng số hạt nhân mẹ $X$ ĐÃ BỊ PHÂN RÃ ($N_Y = \\Delta N_X = N_0(1 - 2^{-t/T})$).',
            ],
            formulas: [
              {
                label: 'Hằng số phóng xạ & Số hạt / Khối lượng còn lại',
                latex: '\\lambda = \\frac{\\ln 2}{T} \\quad ; \\quad N = N_0 2^{-t/T} = N_0 e^{-\\lambda t} \\quad ; \\quad m = m_0 2^{-t/T}',
                variables: 'T: chu kì bán rã; λ: hằng số phóng xạ (s⁻¹); N_0, m_0: ban đầu',
              },
              {
                label: 'Số hạt đã bị phân rã & Số hạt con sinh ra',
                latex: '\\Delta N = N_0 - N = N_0\\left(1 - 2^{-t/T}\\right) = N_Y',
                variables: 'Tỉ số hạt con / hạt mẹ còn lại: N_Y / N_X = 2^(t/T) − 1',
              },
              {
                label: 'Độ phóng xạ H (đơn vị Becquerel: 1 Bq = 1 phân rã/s)',
                latex: 'H = \\lambda N = H_0 2^{-t/T} = H_0 e^{-\\lambda t} \\quad (1\\text{ Ci} = 3,7\\cdot 10^{10}\\text{ Bq})',
                variables: 'Khi tính H theo Bq bắt buộc đổi T sang giây (s) để λ có đơn vị s⁻¹',
              },
            ],
            diagram: 'nuclear_radiation_deflection',
            pitfalls: [
              'Đề hỏi "tỉ số khối lượng hạt con và hạt mẹ" nhưng lại bỏ qua hệ số khối lượng mol $\\frac{m_Y}{m_X} = \\frac{A_Y}{A_X}(2^{t/T} - 1)$ (chỉ khi tính tỉ số SỐ HẠT mới không nhân $A_Y/A_X$).',
              'Quên đổi chu kì bán rã $T$ sang giây khi tính độ phóng xạ $H = \\frac{\\ln 2}{T}N$ ra $\\text{Bq}$.',
            ],
            sourceLabel: 'Công thức Vật lí 12 · Trang 4',
          },
        ],
      },
    ],
  },
];
