import type { TheoryChapter } from './vatLi12TheoryData';

export const VAT_LI_10_THEORY_CHAPTERS: TheoryChapter[] = [
  {
    id: 'vl10_ch1_modau',
    code: 'Chương 1',
    title: 'Mở đầu, Đo lường & Sai số',
    subtitle: 'Phương pháp nghiên cứu Vật lí, an toàn phòng thực hành, đơn vị SI, sai số và phân tích thứ nguyên',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 10 (Mapstudy), Tóm tắt công thức THPT & Lý thuyết 3 khối',
    topics: [
      {
        id: 'vl10_ch1_t1_phuongphap',
        order: 'Chủ đề 1',
        title: 'Đối tượng nghiên cứu, An toàn thực hành & Hệ đơn vị SI',
        summary: 'Phương pháp thực nghiệm – mô hình, quy tắc an toàn điện/nhiệt/bức xạ và 7 đơn vị cơ bản cùng tiếp đầu ngữ.',
        forms: [
          {
            id: 'vl10_ch1_t1_f1',
            code: 'Dạng 1',
            title: 'Phương pháp nghiên cứu Vật lí & Quy tắc an toàn phòng thí nghiệm',
            recognition: 'Phân biệt phương pháp thực nghiệm và mô hình hóa; nhận diện biển báo an toàn và quy tắc thao tác thiết bị điện.',
            corePoints: [
              'Đối tượng của Vật lí học: các dạng vận động của vật chất (cơ, nhiệt, điện, từ, quang, hạt nhân) và năng lượng.',
              'Phương pháp thực nghiệm (5 bước): Xác định vấn đề $\\rightarrow$ Quan sát, thu thập thông tin $\\rightarrow$ Đưa ra dự đoán/giả thuyết $\\rightarrow$ Thí nghiệm kiểm tra $\\rightarrow$ Kết luận.',
              'Phương pháp mô hình: dùng mô hình vật chất (chất điểm, tia sáng), mô hình lí thuyết (khí lí tưởng) hoặc mô hình toán học (đồ thị, phương trình) để mô phỏng đối tượng thực.',
              'Quy tắc an toàn phòng thực hành: kiểm tra cách điện dây dẫn, ngắt nguồn trước khi lắp/tháo mạch điện, giữ khoảng cách an toàn với nguồn nhiệt/laser/phóng xạ; phân biệt nguồn một chiều (DC) và xoay chiều (AC).',
            ],
            formulas: [],
            tables: [
              {
                title: '7 đơn vị cơ bản trong hệ đo lường quốc tế SI & Tiếp đầu ngữ hay gặp',
                headers: ['Đại lượng cơ bản', 'Đơn vị SI (Kí hiệu)', 'Tiếp đầu ngữ đổi đơn vị', 'Hệ số'],
                rows: [
                  ['Chiều dài ($l$)', 'mét ($\\text{m}$)', 'kilo ($\\text{k}$) / mega ($\\text{M}$) / giga ($\\text{G}$)', '$10^3$ / $10^6$ / $10^9$'],
                  ['Khối lượng ($m$)', 'kilôgam ($\\text{kg}$)', 'mili ($\\text{m}$) / micro ($\\mu$)', '$10^{-3}$ / $10^{-6}$'],
                  ['Thời gian ($t$)', 'giây ($\\text{s}$)', 'nano ($\\text{n}$) / pico ($\\text{p}$)', '$10^{-9}$ / $10^{-12}$'],
                  ['Cường độ dòng điện ($I$)', 'ampe ($\\text{A}$)', 'centi ($\\text{c}$) / deci ($\\text{d}$)', '$10^{-2}$ / $10^{-1}$'],
                  ['Nhiệt độ nhiệt động ($T$)', 'kenvin ($\\text{K}$)', 'Angstrom ($1\\text{ \\AA}$)', '$10^{-10}\\text{ m}$'],
                  ['Lượng chất ($n$) & Cường độ sáng', 'mol ($\\text{mol}$) & candela ($\\text{cd}$)', 'Năm ánh sáng ($1\\text{ ly}$)', '$\\approx 9,46\\cdot 10^{15}\\text{ m}$'],
                ],
              },
            ],
            pitfalls: [
              'Nhầm đơn vị cơ bản của khối lượng là gam ($\\text{g}$) — trong hệ SI, đơn vị cơ bản là kilôgam ($\\text{kg}$), còn $\\text{g} = 10^{-3}\\text{ kg}$.',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 1–3',
          },
        ],
      },
      {
        id: 'vl10_ch1_t2_saiso',
        order: 'Chủ đề 2',
        title: 'Sai số phép đo, Chữ số có nghĩa & Phân tích thứ nguyên',
        summary: 'Phân loại sai số hệ thống và ngẫu nhiên, cách tính sai số trực tiếp/gián tiếp và kiểm tra thứ nguyên công thức.',
        forms: [
          {
            id: 'vl10_ch1_t2_f1',
            code: 'Dạng 1',
            title: 'Sai số phép đo trực tiếp & Sai số phép đo gián tiếp',
            recognition: 'Đọc bảng số liệu thực hành đo nhiều lần để viết kết quả $\\bar{x} \\pm \\Delta x$, hoặc tính sai số đại lượng suy ra từ tổng/hiệu/tích/thương.',
            corePoints: [
              'Phép đo trực tiếp: đọc giá trị trực tiếp trên dụng cụ đo. Phép đo gián tiếp: tính thông qua công thức liên hệ với các đại lượng đo trực tiếp.',
              'Sai số hệ thống: do đặc điểm dụng cụ (lệch điểm 0, độ chia nhỏ nhất) hoặc quy luật cố định; thường lấy bằng nửa hoặc một độ chia nhỏ nhất (ĐCNN) tùy quy ước bài thực hành.',
              'Sai số ngẫu nhiên: do thao tác, môi trường, phản xạ người bấm giờ; giảm thiểu bằng cách ĐO NHIỀU LẦN rồi lấy giá trị trung bình.',
              'Quy tắc chữ số có nghĩa (CSCN): mọi chữ số khác 0 đều có nghĩa; chữ số 0 ở giữa hoặc ở tận cùng bên phải sau dấu phẩy thập phân có nghĩa; các số 0 đứng đầu bên trái (ví dụ $0,0025$) KHÔNG có nghĩa.',
            ],
            formulas: [
              {
                label: 'Giá trị trung bình & Sai số tuyệt đối phép đo trực tiếp',
                latex: '\\bar{A} = \\frac{A_1 + A_2 + \\dots + A_n}{n} \\quad ; \\quad \\overline{\\Delta A} = \\frac{|\\bar{A}-A_1| + \\dots + |\\bar{A}-A_n|}{n}',
                variables: 'A_i: giá trị đo lần i; ΔA = ΔA_ngẫu nhiên + ΔA_dụng cụ',
              },
              {
                label: 'Cách viết kết quả & Sai số tỉ đối (tương đối)',
                latex: 'A = \\bar{A} \\pm \\Delta A \\quad ; \\quad \\delta A = \\frac{\\Delta A}{\\bar{A}}\\cdot 100\\%',
                variables: 'ΔA chỉ giữ tối đa 1 hoặc 2 CSCN; chữ số cuối cùng của Ā cùng hàng thập phân với ΔA',
              },
              {
                label: 'Sai số phép đo gián tiếp (Tổng/Hiệu vs Tích/Thương/Lũy thừa)',
                latex: 'F = X \\pm Y \\Rightarrow \\Delta F = \\Delta X + \\Delta Y \\quad ; \\quad F = \\frac{X^a Y^b}{Z^c} \\Rightarrow \\delta F = |a|\\delta X + |b|\\delta Y + |c|\\delta Z',
                variables: 'Phép cộng/trừ cộng SAI SỐ TUYỆT ĐỐI; phép nhân/chia/lũy thừa cộng SAI SỐ TỈ ĐỐI',
              },
            ],
            pitfalls: [
              'Dùng dấu trừ thay vì dấu cộng khi tính sai số của hiệu $F = X - Y$ — sai số luôn tích lũy nên LUÔN CỘNG ($\\Delta F = \\Delta X + \\Delta Y$).',
              'Không làm tròn $\\bar{A}$ đồng bộ với hàng thập phân của $\\Delta A$.',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 3–4 & LTU Trang 2',
          },
          {
            id: 'vl10_ch1_t2_f2',
            code: 'Dạng 2',
            title: 'Phân tích thứ nguyên',
            recognition: 'Kiểm tra tính đúng đắn của một biểu thức Vật lí hoặc tìm đơn vị của hằng số dựa trên $L, M, T$.',
            corePoints: [
              'Ba thứ nguyên cơ học thường dùng: Chiều dài $[L]$, Khối lượng $[M]$, Thời gian $[T]$ (cùng dòng điện $[I]$, nhiệt độ $[\\Theta]$).',
              'Hai vế của mọi phương trình Vật lí hợp lệ bắt buộc có CÙNG thứ nguyên; các số hạng cộng hoặc trừ nhau phải có cùng thứ nguyên.',
              'Ví dụ: Vận tốc $[v] = L\\cdot T^{-1}$; Gia tốc $[a] = L\\cdot T^{-2}$; Lực $[F] = M\\cdot L\\cdot T^{-2}$; Công/Năng lượng $[W] = M\\cdot L^2\\cdot T^{-2}$.',
            ],
            formulas: [
              {
                label: 'Kiểm tra đồng nhất thứ nguyên',
                latex: '[\\text{Vế trái}] = [\\text{Vế phải}] \\quad ; \\quad [F] = [m][a] = M\\cdot L\\cdot T^{-2}',
                variables: 'Các hàm sin, cos, log, exp chỉ tác dụng lên đại lượng KHÔNG thứ nguyên',
              },
            ],
            pitfalls: [
              'Nhầm thứ nguyên (bản chất vật lí tổng quát như chiều dài $[L]$) với đơn vị đo cụ thể (mét, cm, dặm).',
            ],
            sourceLabel: 'Tóm tắt công thức THPT · Trang 2',
          },
        ],
      },
    ],
  },
  {
    id: 'vl10_ch2_donghoc',
    code: 'Chương 2',
    title: 'Động học chất điểm',
    subtitle: 'Độ dịch chuyển, tốc độ – vận tốc, cộng vận tốc, đồ thị chuyển động, biến đổi đều, rơi tự do & chuyển động ném',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 10 (Mapstudy Trang 5–13), LTU & Tài liệu 3 khối',
    topics: [
      {
        id: 'vl10_ch2_t1_dodichchuyen',
        order: 'Chủ đề 1',
        title: 'Chuyển động cơ, Độ dịch chuyển & Cộng vận tốc',
        summary: 'Phân biệt quãng đường và độ dịch chuyển, tốc độ trung bình và vận tốc trung bình, công thức cộng vận tốc.',
        forms: [
          {
            id: 'vl10_ch2_t1_f1',
            code: 'Dạng 1',
            title: 'Quãng đường, Độ dịch chuyển, Tốc độ & Vận tốc',
            recognition: 'Bài toán vật đi nhiều đoạn đổi chiều hoặc theo hai phương vuông góc, hỏi quãng đường vs độ dịch chuyển, tốc độ TB vs vận tốc TB.',
            corePoints: [
              'Chất điểm: vật có kích thước rất nhỏ so với độ dài quỹ đạo xét. Hệ quy chiếu = Vật làm mốc + Hệ tọa độ + Mốc thời gian + Đồng hồ.',
              'Quãng đường $s$ là đại lượng vô hướng ($s \\ge 0$), phụ thuộc hình dạng quỹ đạo. Độ dịch chuyển $\\vec{d}$ là vectơ nối từ điểm đầu đến điểm cuối, độ lớn $d = |\\Delta\\vec{r}| \\le s$ (dấu bằng chỉ xảy ra khi vật đi thẳng KHÔNG đổi chiều).',
              'Tốc độ trung bình $v_{\\text{tb}} = \\frac{s}{\\Delta t}$ luôn dương; Vận tốc trung bình $\\vec{v}_{\\text{tb}} = \\frac{\\vec{d}}{\\Delta t}$ là đại lượng vectơ, có thể âm hoặc bằng 0 nếu vật quay về chỗ cũ.',
            ],
            formulas: [
              {
                label: 'Độ dịch chuyển & Vận tốc trung bình',
                latex: 'd = \\sqrt{\\Delta x^2 + \\Delta y^2} \\quad ; \\quad v_{\\text{tb}} = \\frac{s}{\\Delta t} \\quad ; \\quad \\vec{v}_{\\text{tb}} = \\frac{\\vec{d}}{\\Delta t}',
                variables: 's: quãng đường đi (m); d: độ dịch chuyển (m); Δt: khoảng thời gian (s)',
              },
              {
                label: 'Tốc độ tức thời & Vận tốc tức thời',
                latex: 'v = \\lim_{\\Delta t\\to 0}\\frac{\\Delta s}{\\Delta t} \\quad ; \\quad \\vec{v} = \\frac{\\Delta\\vec{d}}{\\Delta t} \\ (\\Delta t \\text{ rất nhỏ})',
                variables: 'Số chỉ tốc kế trên xe là TỐC ĐỘ tức thời',
              },
            ],
            pitfalls: [
              'Nhầm tốc độ trung bình khi đi nửa quãng đường $s_1=s_2$ là trung bình cộng $\\frac{v_1+v_2}{2}$ — đúng phải là trung bình điều hòa $v_{\\text{tb}} = \\frac{2v_1v_2}{v_1+v_2}$ (chỉ khi đi nửa THỜI GIAN bằng nhau mới dùng $\\frac{v_1+v_2}{2}$).',
              'Vật đi rồi quay lại vị trí ban đầu thì $d = 0 \\Rightarrow \\vec{v}_{\\text{tb}} = \\vec{0}$, nhưng quãng đường $s > 0$ nên tốc độ trung bình vẫn khác 0.',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 5–7',
          },
          {
            id: 'vl10_ch2_t1_f2',
            code: 'Dạng 2',
            title: 'Tính tương đối của chuyển động & Công thức cộng vận tốc',
            recognition: 'Thuyền xuôi/ngược dòng nước, qua sông vuông góc bờ, người đi trên toa tàu hoặc hai xe chạy cùng/ngược chiều.',
            corePoints: [
              'Hình dạng quỹ đạo và vận tốc có tính tương đối (phụ thuộc vào hệ quy chiếu chọn đứng yên hay chuyển động).',
              'Quy ước chỉ số: (1) Vật chuyển động; (2) Hệ quy chiếu chuyển động (nước, gió, xe B); (3) Hệ quy chiếu đứng yên (bờ, mặt đất).',
              'Công thức vectơ luôn đúng: $\\vec{v}_{13} = \\vec{v}_{12} + \\vec{v}_{23}$ và tính chất $\\vec{v}_{12} = -\\vec{v}_{21}$.',
            ],
            formulas: [
              {
                label: 'Công thức cộng vận tốc tổng quát & các trường hợp đặc biệt',
                latex: '\\vec{v}_{13} = \\vec{v}_{12} + \\vec{v}_{23} \\quad \\Rightarrow \\quad \\begin{cases} v_{13} = v_{12} + v_{23} & (\\text{cùng chiều}) \\\\ v_{13} = |v_{12} - v_{23}| & (\\text{ngược chiều}) \\\\ v_{13} = \\sqrt{v_{12}^2 + v_{23}^2} & (\\vec{v}_{12}\\perp\\vec{v}_{23}) \\end{cases}',
                variables: 'v₁₂: vận tốc tương đối; v₂₃: vận tốc kéo theo; v₁₃: vận tốc tuyệt đối so với đất',
              },
            ],
            pitfalls: [
              'Đảo nhầm vai trò các chỉ số (1), (2), (3) khi tìm vận tốc tương đối của xe 1 so với xe 2: $\\vec{v}_{12} = \\vec{v}_{13} - \\vec{v}_{23}$.',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 8',
          },
        ],
      },
      {
        id: 'vl10_ch2_t2_bien_doi_deu',
        order: 'Chủ đề 2',
        title: 'Đồ thị chuyển động & Chuyển động thẳng biến đổi đều',
        summary: 'Đọc đồ thị d-t, v-t; gia tốc, phương trình chuyển động thẳng biến đổi đều và công thức độc lập thời gian.',
        forms: [
          {
            id: 'vl10_ch2_t2_f1',
            code: 'Dạng 1',
            title: 'Đồ thị Độ dịch chuyển – Thời gian (d–t) & Vận tốc – Thời gian (v–t)',
            recognition: 'Đọc độ dốc trên đồ thị $d-t$ tìm vận tốc; đọc độ dốc và diện tích hình phẳng dưới đồ thị $v-t$.',
            corePoints: [
              'Trên đồ thị $(d - t)$: hệ số góc (độ dốc $\\tan\\alpha = \\frac{\\Delta d}{\\Delta t}$) chính là VẬN TỐC tức thời. Đường thẳng nằm ngang nghĩa là vật đứng yên.',
              'Trên đồ thị $(v - t)$: độ dốc đường thẳng biểu diễn GIA TỐC $a = \\frac{\\Delta v}{\\Delta t}$; diện tích hình phẳng giới hạn giữa đường $v(t)$ và trục $Ot$ có độ lớn bằng ĐỘ DỊCH CHUYỂN $d$ (trên trục $Ot$ là $d > 0$, dưới trục $Ot$ là $d < 0$).',
              'Chuyển động thẳng đều ($a = 0$): $v = \\text{const}$, $d = v\\cdot t$, tọa độ $x = x_0 + v(t - t_0)$.',
            ],
            formulas: [
              {
                label: 'Gia tốc trung bình & Chuyển động thẳng biến đổi đều',
                latex: 'a = \\frac{v - v_0}{\\Delta t} \\quad ; \\quad v = v_0 + a t \\quad ; \\quad d = v_0 t + \\frac{1}{2}a t^2 \\quad ; \\quad v^2 - v_0^2 = 2 a d',
                variables: 'v₀: vận tốc đầu (m/s); a: gia tốc (m/s²); d: độ dịch chuyển (m)',
              },
              {
                label: 'Điều kiện nhanh dần đều vs chậm dần đều',
                latex: 'a\\cdot v > 0 \\Rightarrow \\text{Nhanh dần đều} \\quad ; \\quad a\\cdot v < 0 \\Rightarrow \\text{Chậm dần đều}',
                variables: 'KHÔNG phải cứ a > 0 là nhanh dần và a < 0 là chậm dần!',
              },
            ],
            pitfalls: [
              'Sai lầm kinh điển: cho rằng gia tốc âm ($a < 0$) luôn là chậm dần đều — nếu vật đang chạy theo chiều âm ($v < 0$) và $a < 0$ thì $a\\cdot v > 0$, vật đang NHANH DẦN ĐỀU theo chiều âm.',
              'Quên kiểm tra thời điểm vật dừng lại khi hãm phanh chậm dần đều: khi $t > t_{\\text{dừng}} = -v_0/a$, xe đứng yên chứ không tự lùi lại!',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 7–11',
          },
        ],
      },
      {
        id: 'vl10_ch2_t3_roitudo_nem',
        order: 'Chủ đề 3',
        title: 'Sự rơi tự do & Chuyển động ném ngang – ném xiên',
        summary: 'Đặc điểm rơi tự do, quãng đường trong giây thứ n / n giây cuối; tách thành phần chuyển động ném ngang và ném xiên.',
        forms: [
          {
            id: 'vl10_ch2_t3_f1',
            code: 'Dạng 1',
            title: 'Sự rơi tự do',
            recognition: 'Vật thả rơi không vận tốc đầu ($v_0 = 0$) trong trường trọng lực bỏ qua sức cản không khí.',
            corePoints: [
              'Sự rơi tự do là chuyển động thẳng nhanh dần đều theo phương thẳng đứng, chiều từ trên xuống với gia tốc $g$ như nhau cho mọi vật tại cùng một nơi.',
              'Các công thức rơi tự do thu được bằng cách thay $v_0 = 0$, $a = g$, $d = h$: $v = gt$, $h = \\frac{1}{2}gt^2$, $v^2 = 2gh$.',
              'Thời gian rơi từ độ cao $h$ xuống đất là $t = \\sqrt{\\frac{2h}{g}}$ và vận tốc chạm đất là $v = \\sqrt{2gh}$.',
            ],
            formulas: [
              {
                label: 'Công thức rơi tự do & Quãng đường giây thứ n',
                latex: 'h = \\frac{1}{2}gt^2 \\quad ; \\quad v = gt = \\sqrt{2gh} \\quad ; \\quad \\Delta s_n = \\frac{1}{2}g(2n - 1)',
                variables: 'g ≈ 9,8 m/s² hoặc 10 m/s²; Δs_n: quãng đường rơi trong giây thứ n (từ t = n-1 đến t = n)',
              },
              {
                label: 'Quãng đường đi trong Δt giây cuối trước khi chạm đất',
                latex: '\\Delta s_{\\text{cuối}} = H - \\frac{1}{2}g(t_{\\text{rơi}} - \\Delta t)^2',
                variables: 't_rơi = √(2H/g): tổng thời gian rơi từ độ cao H',
              },
            ],
            pitfalls: [
              'Nhầm "quãng đường trong giây thứ 3" ($n=3$, mất 1 giây từ $t=2\\text{ s}$ đến $t=3\\text{ s}$) với "quãng đường trong 3 giây đầu" ($t=3\\text{ s}$).',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 11–12',
          },
          {
            id: 'vl10_ch2_t3_f2',
            code: 'Dạng 2',
            title: 'Chuyển động ném ngang & Chuyển động ném xiên',
            recognition: 'Phân tích chuyển động hai chiều dưới tác dụng của chỉ trọng lực thành phương $Ox$ (thẳng đều) và phương $Oy$ (biến đổi đều).',
            corePoints: [
              'Nguyên lí độc lập các chuyển động: chuyển động theo phương ngang $Ox$ không có gia tốc ($a_x = 0$, thẳng đều) và chuyển động theo phương thẳng đứng $Oy$ chịu gia tốc rơi tự do $g$.',
              'Ném ngang từ độ cao $h$ với $v_0$: thời gian chạm đất $t = \\sqrt{\\frac{2h}{g}}$ CHỈ phụ thuộc vào độ cao $h$, KHÔNG phụ thuộc vận tốc ném $v_0$ (vật ném ngang và vật thả rơi tự do cùng độ cao chạm đất cùng lúc).',
              'Ném xiên góc $\\alpha$ từ mặt đất: tầm cao cực đại đạt được khi $v_y = 0$; tầm xa cực đại $L_{\\max} = \\frac{v_0^2}{g}$ đạt được khi góc ném $\\alpha = 45^\\circ$. Hai góc phụ nhau ($\\alpha + \\beta = 90^\\circ$) cùng tốc độ $v_0$ cho CÙNG tầm xa.',
            ],
            formulas: [
              {
                label: 'Chuyển động ném ngang (gốc tại điểm ném, Oy hướng xuống)',
                latex: 'x = v_0 t, \\quad y = \\frac{1}{2}gt^2 \\Rightarrow y = \\frac{g}{2v_0^2}x^2 \\quad ; \\quad t = \\sqrt{\\frac{2h}{g}}, \\quad L = v_0\\sqrt{\\frac{2h}{g}}',
                variables: 'Tốc độ tại thời điểm t: v = √(v₀² + (gt)²); góc hợp bởi v và phương ngang: tanθ = gt / v₀',
              },
              {
                label: 'Chuyển động ném xiên góc α so với phương ngang (từ mặt đất)',
                latex: 'H = \\frac{v_0^2\\sin^2\\alpha}{2g} \\quad ; \\quad t_{\\text{bay}} = \\frac{2v_0\\sin\\alpha}{g} \\quad ; \\quad L = \\frac{v_0^2\\sin 2\\alpha}{g}',
                variables: 'H: độ cao cực đại; L: tầm xa trên mặt phẳng ngang',
              },
            ],
            pitfalls: [
              'Dùng sai $L = \\frac{v_0^2\\sin 2\\alpha}{g}$ cho bài ném xiên từ ĐỘ CAO $h > 0$ — công thức này chỉ đúng khi điểm ném và điểm chạm đất ở CÙNG độ cao ($y_{\\text{cuối}} = 0$).',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 12–13 & LTU Trang 4',
          },
        ],
      },
    ],
  },
  {
    id: 'vl10_ch3_dongluchoc',
    code: 'Chương 3',
    title: 'Động lực học & Cân bằng vật rắn',
    subtitle: 'Tổng hợp – phân tích lực, 3 định luật Newton, các lực cơ học, moment lực và điều kiện cân bằng',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 10 (Mapstudy Trang 14–22) & LTU Trang 5–7',
    topics: [
      {
        id: 'vl10_ch3_t1_newton',
        order: 'Chủ đề 1',
        title: 'Tổng hợp lực & Ba định luật Newton',
        summary: 'Quy tắc hình bình hành, phân tích lực trên mặt phẳng nghiêng và nội dung 3 định luật Newton.',
        forms: [
          {
            id: 'vl10_ch3_t1_f1',
            code: 'Dạng 1',
            title: 'Tổng hợp – Phân tích lực & Ba định luật Newton',
            recognition: 'Tìm hợp lực đồng quy, tính gia tốc của vật hoặc hệ vật dưới tác dụng của nhiều lực.',
            corePoints: [
              'Quy tắc hình bình hành: Độ lớn hợp lực của $\\vec{F}_1, \\vec{F}_2$ hợp góc $\\alpha$ thỏa mãn $|F_1 - F_2| \\le F \\le F_1 + F_2$.',
              'Định luật I Newton (Quán tính): Nếu không có lực tác dụng hoặc hợp lực bằng $\\vec{0}$, vật đứng yên tiếp tục đứng yên, vật đang chuyển động tiếp tục chuyển động THẲNG ĐỀU. Khối lượng $m$ là số đo mức quán tính.',
              'Định luật II Newton: Gia tốc cùng hướng với hợp lực $\\vec{F}_{\\text{hl}}$ tác dụng lên vật, tỉ lệ thuận với $\\vec{F}_{\\text{hl}}$ và tỉ lệ nghịch với khối lượng $m$: $\\vec{a} = \\frac{\\Sigma\\vec{F}}{m}$.',
              'Định luật III Newton: Trong mọi trường hợp, lực $\\vec{F}_{AB}$ và phản lực $\\vec{F}_{BA}$ luôn là hai lực TRỰC ĐỐI (cùng phương, ngược chiều, cùng độ lớn, cùng bản chất) nhưng đặt vào HAI VẬT KHÁC NHAU nên KHÔNG cân bằng nhau.',
            ],
            formulas: [
              {
                label: 'Hợp lực của hai lực đồng quy',
                latex: 'F = \\sqrt{F_1^2 + F_2^2 + 2F_1 F_2\\cos\\alpha}',
                variables: 'α: góc giữa hai vectơ F₁ và F₂',
              },
              {
                label: 'Định luật II & III Newton',
                latex: '\\vec{F}_{\\text{hl}} = \\sum \\vec{F} = m\\vec{a} \\quad ; \\quad \\vec{F}_{AB} = -\\vec{F}_{BA}',
                variables: 'Đơn vị lực: 1 N = 1 kg·m/s²',
              },
              {
                label: 'Chiếu trọng lực trên mặt phẳng nghiêng góc α',
                latex: 'P_x = P\\sin\\alpha = mg\\sin\\alpha \\quad ; \\quad P_y = P\\cos\\alpha = mg\\cos\\alpha',
                variables: 'Ox song song mặt nghiêng, Oy vuông góc mặt nghiêng',
              },
            ],
            pitfalls: [
              'Cho rằng lực và phản lực triệt tiêu nhau vì có tổng $\\vec{F}_{AB} + \\vec{F}_{BA} = \\vec{0}$ — chúng tác dụng vào HAI vật khác nhau nên không thể triệt tiêu trên cùng 1 vật.',
              'Nhầm $\\sin\\alpha$ với $\\cos\\alpha$ khi chiếu trọng lực $P$ lên mặt phẳng nghiêng (luôn nhớ khi góc nghiêng $\\alpha \\to 0$ thì $P_x \\to 0 \\Rightarrow P_x = P\\sin\\alpha$).',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 14–16',
          },
        ],
      },
      {
        id: 'vl10_ch3_t2_caclue',
        order: 'Chủ đề 2',
        title: 'Các lực trong thực tiễn: Trọng lực, Ma sát, Lực căng, Archimedes',
        summary: 'Phân biệt trọng lượng và trọng lực, ma sát nghỉ – trượt – lăn, lực cản và lực đẩy Archimedes trong chất lưu.',
        forms: [
          {
            id: 'vl10_ch3_t2_f1',
            code: 'Dạng 1',
            title: 'Trọng lực, Lực ma sát, Lực căng & Lực đẩy Archimedes',
            recognition: 'Lập phương trình động lực học khi có ma sát trượt trên đường ngang/nghiêng hoặc vật nổi/chìm trong chất lỏng.',
            corePoints: [
              'Trọng lực $\\vec{P} = m\\vec{g}$ luôn hướng thẳng đứng xuống tâm Trái Đất; trọng lượng $P$ là độ lớn của trọng lực. Phân biệt lực hấp dẫn, trọng lực và áp lực $\\vec{N}$ (vuông góc bề mặt tiếp xúc).',
              'Lực ma sát nghỉ $F_{\\text{msn}}$ có độ lớn tự điều chỉnh cân bằng với ngoại lực song song mặt tiếp xúc cho tới giá trị cực đại $F_{\\text{msn max}} = \\mu_n N$ (giúp ta bước đi và xe chuyển bánh).',
              'Lực ma sát trượt $F_{\\text{mst}} = \\mu_t N$ KHÔNG phụ thuộc vào diện tích tiếp xúc và tốc độ trượt, chỉ phụ thuộc vật liệu – tình trạng hai mặt và áp lực $N$.',
              'Lực đẩy Archimedes tác dụng lên vật nhúng trong chất lưu có độ lớn bằng trọng lượng phần chất lưu bị vật chiếm chỗ ($F_A = \\rho g V_{\\text{chìm}}$), phương thẳng đứng hướng lên.',
            ],
            formulas: [
              {
                label: 'Lực ma sát trượt & Hệ số ma sát',
                latex: 'F_{\\text{mst}} = \\mu\\,N \\quad ; \\quad 0 \\le F_{\\text{msn}} \\le \\mu_n N',
                variables: 'N: độ lớn phản lực pháp tuyến (N); μ: hệ số ma sát (không thứ nguyên)',
              },
              {
                label: 'Lực đẩy Archimedes & Điều kiện nổi',
                latex: 'F_A = \\rho_{\\text{chất lưu}}\\,g\\,V_{\\text{chìm}}',
                variables: 'Vật nổi khi ρ_vật < ρ_chất lưu (F_A = P lúc cân bằng nổi)',
              },
            ],
            pitfalls: [
              'Mặc định $N = mg$ trong mọi bài toán ma sát — sai khi có lực kéo xiên góc $\\theta$ ($N = mg \\mp F\\sin\\theta$) hoặc trên mặt phẳng nghiêng ($N = mg\\cos\\alpha$).',
              'Dùng toàn bộ thể tích $V$ của vật thay vì thể tích phần CHÌM $V_{\\text{chìm}}$ trong công thức $F_A = \\rho g V_{\\text{chìm}}$.',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 17–20',
          },
        ],
      },
      {
        id: 'vl10_ch3_t3_moment',
        order: 'Chủ đề 3',
        title: 'Moment lực, Ngẫu lực & Điều kiện cân bằng vật rắn',
        summary: 'Quy tắc moment đối với trục quay cố định, ngẫu lực và điều kiện cân bằng tổng quát.',
        forms: [
          {
            id: 'vl10_ch3_t3_f1',
            code: 'Dạng 1',
            title: 'Moment lực, Ngẫu lực & Quy tắc cân bằng tổng quát',
            recognition: 'Thanh/bản phẳng tựa lên điểm tựa, có bản lề hoặc treo dây chịu tác dụng nhiều lực gây quay.',
            corePoints: [
              'Moment lực đối với một trục quay đo tác dụng làm QUAY của lực quanh trục đó: $M = F\\cdot d$, với $d$ là CÁNH TAY ĐÒN (khoảng cách vuông góc từ trục quay đến giá của lực).',
              'Quy tắc moment lực: Để vật có trục quay cố định cân bằng, tổng độ lớn các moment lực làm vật quay cùng chiều kim đồng hồ phải bằng tổng các moment lực làm vật quay ngược chiều kim đồng hồ.',
              'Ngẫu lực: hệ gồm hai lực song song, ngược chiều, có độ lớn bằng nhau và cùng tác dụng vào một vật; chỉ gây ra chuyển động quay thuần túy với $M = F\\cdot d$ ($d$ là khoảng cách giữa hai giá của lực, không phụ thuộc vị trí trục quay vuông góc mặt phẳng chứa ngẫu lực).',
              'Điều kiện cân bằng tổng quát của vật rắn: Tổng hợp lực bằng không VÀ tổng moment lực đối với trục quay bất kì bằng không.',
            ],
            formulas: [
              {
                label: 'Moment lực & Ngẫu lực',
                latex: 'M = F\\cdot d \\quad (\\text{đơn vị: N}\\cdot\\text{m}) \\quad ; \\quad M_{\\text{ngẫu lực}} = F\\cdot d',
                variables: 'd: cánh tay đòn vuông góc từ trục quay đến giá lực (m)',
              },
              {
                label: 'Hai điều kiện cân bằng tổng quát',
                latex: '\\sum \\vec{F} = \\vec{0} \\quad \\text{và} \\quad \\sum M_{\\text{cùng chiều}} = \\sum M_{\\text{ngược chiều}}',
                variables: 'Chọn trục quay đi qua lực chưa biết để triệt tiêu cánh tay đòn của lực đó ($d=0$)',
              },
            ],
            pitfalls: [
              'Lấy độ dài thanh $l$ làm cánh tay đòn $d$ dù lực không vuông góc với thanh — phải nhân thêm $\\sin\\theta$: $d = l\\sin\\theta$.',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 21–22',
          },
        ],
      },
    ],
  },
  {
    id: 'vl10_ch4_nangluong',
    code: 'Chương 4',
    title: 'Năng lượng, Công & Công suất',
    subtitle: 'Công cơ học, công suất tức thời/trung bình, động năng, thế năng, cơ năng và hiệu suất',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 10 (Mapstudy Trang 23–26) & LTU Trang 7–8',
    topics: [
      {
        id: 'vl10_ch4_t1_cong_congsuat',
        order: 'Chủ đề 1',
        title: 'Công cơ học & Công suất',
        summary: 'Công phát động, công cản, đơn vị Jun – kWh và công suất cơ học.',
        forms: [
          {
            id: 'vl10_ch4_t1_f1',
            code: 'Dạng 1',
            title: 'Công của lực không đổi & Công suất',
            recognition: 'Tính công của từng lực khi vật dịch chuyển đoạn $d$, phân biệt $A > 0, A < 0, A = 0$ và tính công suất động cơ.',
            corePoints: [
              'Công cơ học là đại lượng vô hướng ($1\\text{ J} = 1\\text{ N}\\cdot\\text{m}$; $1\\text{ kWh} = 3,6\\cdot 10^6\\text{ J}$).',
              'Xét góc $\\alpha = (\\vec{F}, \\vec{d})$: nếu $0 \\le \\alpha < 90^\\circ$ thì $A > 0$ (công phát động); nếu $\\alpha = 90^\\circ$ thì $A = 0$ (lực vuông góc phương chuyển động như phản lực $\\vec{N}$ trên mặt phẳng không sinh công); nếu $90^\\circ < \\alpha \\le 180^\\circ$ thì $A < 0$ (công cản, như ma sát trượt).',
              'Công suất đặc trưng cho tốc độ thực hiện công (đơn vị Watt: $1\\text{ W} = 1\\text{ J/s}$, $1\\text{ mã lực HP} \\approx 746\\text{ W}$).',
            ],
            formulas: [
              {
                label: 'Công cơ học & Công suất trung bình / tức thời',
                latex: 'A = F\\,d\\,\\cos\\alpha \\quad ; \\quad \\mathscr{P} = \\frac{A}{t} = F\\,v\\,\\cos\\alpha',
                variables: 'F: độ lớn lực (N); d: độ lớn độ dịch chuyển (m); v: vận tốc (m/s)',
              },
            ],
            pitfalls: [
              'Nhầm đơn vị kWh là đơn vị của công suất — kWh là đơn vị của CÔNG / NĂNG LƯỢNG ($1\\text{ kW} \\times 1\\text{ h} = 3,6\\cdot 10^6\\text{ J}$).',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 23–24',
          },
        ],
      },
      {
        id: 'vl10_ch4_t2_conang',
        order: 'Chủ đề 2',
        title: 'Động năng, Thế năng, Cơ năng & Hiệu suất',
        summary: 'Định lí động năng, thế năng trọng trường/đàn hồi, định luật bảo toàn cơ năng và biến thiên cơ năng khi có ma sát.',
        forms: [
          {
            id: 'vl10_ch4_t2_f1',
            code: 'Dạng 1',
            title: 'Động năng, Thế năng & Định luật bảo toàn cơ năng',
            recognition: 'Bài toán trượt dốc, con lắc vung, ném vật cần tìm vận tốc hoặc độ cao cực đại mà không cần tìm thời gian.',
            corePoints: [
              'Động năng $W_{\\text{đ}} = \\frac{1}{2}mv^2 \\ge 0$ mang tính tương đối (phụ thuộc hệ quy chiếu). Định lí động năng: Độ biến thiên động năng bằng TỔNG công của các ngoại lực tác dụng lên vật.',
              'Thế năng trọng trường $W_t = mgz$ phụ thuộc việc chọn MỐC THẾ NĂNG ($z = 0$); hiệu thế năng giữa hai điểm không phụ thuộc gốc thế năng.',
              'Cơ năng $W = W_{\\text{đ}} + W_t$ được BẢO TOÀN ($W_1 = W_2$) khi vật CHỈ chuyển động dưới tác dụng của trọng lực hoặc lực đàn hồi (bỏ qua mọi lực cản, ma sát).',
              'Nếu có lực không thế (lực ma sát, lực kéo ngoài) tác dụng: $W_{\\text{sau}} - W_{\\text{đầu}} = A_{\\text{ngoại lực không thế}}$.',
            ],
            formulas: [
              {
                label: 'Động năng & Định lí biến thiên động năng',
                latex: 'W_{\\text{đ}} = \\frac{1}{2}mv^2 \\quad ; \\quad \\Delta W_{\\text{đ}} = \\frac{1}{2}mv_2^2 - \\frac{1}{2}mv_1^2 = \\sum A_{\\text{ngoại lực}}',
                variables: 'Đơn vị năng lượng: Jun (J)',
              },
              {
                label: 'Thế năng trọng trường, Thế năng đàn hồi & Bảo toàn cơ năng',
                latex: 'W_t = mgz \\quad ; \\quad W_{t\\text{đh}} = \\frac{1}{2}k(\\Delta l)^2 \\quad ; \\quad W = \\frac{1}{2}mv^2 + mgz = \\text{const}',
                variables: 'z: độ cao so với mốc thế năng (m); Hiệu suất H = (E_có ích / E_toàn phần) × 100%',
              },
            ],
            pitfalls: [
              'Áp dụng bảo toàn cơ năng $W_1 = W_2$ khi bài toán CÓ lực ma sát trượt trên mặt dốc — khi có ma sát, phần cơ năng bị hao hụt chuyển thành nhiệt: $|A_{\\text{ms}}| = W_1 - W_2$.',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 25–26',
          },
        ],
      },
    ],
  },
  {
    id: 'vl10_ch5_dongluong',
    code: 'Chương 5',
    title: 'Động lượng & Định luật bảo toàn',
    subtitle: 'Động lượng, xung lượng của lực, hệ kín, va chạm mềm – va chạm đàn hồi và chuyển động phản lực',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 10 (Mapstudy Trang 27–29) & LTU Trang 8–9',
    topics: [
      {
        id: 'vl10_ch5_t1_baotoan',
        order: 'Chủ đề 1',
        title: 'Động lượng, Xung lượng & Các dạng va chạm',
        summary: 'Liên hệ lực và biến thiên động lượng, bảo toàn vectơ động lượng, đạn nổ, va chạm mềm và đàn hồi.',
        forms: [
          {
            id: 'vl10_ch5_t1_f1',
            code: 'Dạng 1',
            title: 'Động lượng, Xung lượng & Định luật bảo toàn động lượng',
            recognition: 'Va chạm giữa 2 vật (dính vào nhau hay bật ra), súng giật khi bắn đạn, đạn nổ giữa không trung hoặc lực tác dụng trong thời gian ngắn $\\Delta t$.',
            corePoints: [
              'Động lượng $\\vec{p} = m\\vec{v}$ là đại lượng VECTƠ cùng hướng với vận tốc (đơn vị $\\text{kg}\\cdot\\text{m/s}$ hoặc $\\text{N}\\cdot\\text{s}$).',
              'Xung lượng của lực $\\vec{F}\\Delta t$ bằng độ biến thiên động lượng: $\\vec{F}\\Delta t = \\Delta\\vec{p}$ $\\Rightarrow$ túi khí ô tô hay nệm nhảy cao làm tăng thời gian va chạm $\\Delta t$ để giảm lực va chạm $F$.',
              'Hệ cô lập (hệ kín): không có ngoại lực hoặc tổng ngoại lực bằng $\\vec{0}$ (hoặc trong va chạm/nổ thời gian rất ngắn, nội lực rất lớn nên gần đúng coi là hệ kín). Tổng vectơ động lượng bảo toàn.',
              'Va chạm mềm (hai vật dính vào nhau): Động lượng BẢO TOÀN, nhưng cơ năng KHÔNG bảo toàn (một phần chuyển hóa thành nội năng). Va chạm đàn hồi: CẢ động lượng và động năng đều BẢO TOÀN.',
            ],
            formulas: [
              {
                label: 'Động lượng, Xung lượng & Định luật bảo toàn',
                latex: '\\vec{p} = m\\vec{v} \\quad ; \\quad \\vec{F}_{\\text{tb}}\\Delta t = \\vec{p}_2 - \\vec{p}_1 \\quad ; \\quad \\sum \\vec{p}_{\\text{trước}} = \\sum \\vec{p}_{\\text{sau}}',
                variables: 'Động lượng toàn phần khi hai vectơ hợp góc α: p = √(p₁² + p₂² + 2p₁p₂cosα)',
              },
              {
                label: 'Va chạm mềm & Chuyển động bằng phản lực (V₀ = 0)',
                latex: 'm_1\\vec{v}_1 + m_2\\vec{v}_2 = (m_1 + m_2)\\vec{V} \\quad ; \\quad \\vec{V}_{\\text{súng/tên lửa}} = -\\frac{m}{M}\\vec{v}',
                variables: 'V: vận tốc chung sau va chạm mềm; dấu (−) thể hiện chuyển động giật lùi ngược chiều khí/đạn',
              },
            ],
            pitfalls: [
              'Cộng đại số độ lớn $p_1 + p_2$ thay vì cộng VECTƠ hoặc quên xét dấu âm khi hai vật chuyển động ngược chiều trên cùng một trục.',
              'Nghĩ rằng va chạm mềm bảo toàn cơ năng — thực tế luôn có nhiệt lượng tỏa ra $\\Delta Q = W_{\\text{đ,trước}} - W_{\\text{đ,sau}} > 0$.',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 27–29',
          },
        ],
      },
    ],
  },
  {
    id: 'vl10_ch6_trondeu_chatluu',
    code: 'Chương 6',
    title: 'Chuyển động tròn đều, Biến dạng & Chất lưu',
    subtitle: 'Tốc độ góc, lực hướng tâm, định luật Hooke, áp suất chất lỏng và trường hấp dẫn mở rộng',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 10 (Mapstudy Trang 30–33) & Tóm tắt THPT (Trang 9–11)',
    topics: [
      {
        id: 'vl10_ch6_t1_trondeu',
        order: 'Chủ đề 1',
        title: 'Động học & Động lực học chuyển động tròn đều',
        summary: 'Radian, tốc độ dài – tốc độ góc, chu kì – tần số, gia tốc hướng tâm và lực hướng tâm.',
        forms: [
          {
            id: 'vl10_ch6_t1_f1',
            code: 'Dạng 1',
            title: 'Chuyển động tròn đều & Lực hướng tâm',
            recognition: 'Vệ tinh quay quanh Trái Đất, xe qua đoạn đường vòng cung / cầu vồng, vật đặt trên đĩa quay hoặc con lắc nón.',
            corePoints: [
              'Đo góc bằng radian: $1\\text{ rad}$ chắn cung tròn có độ dài bằng bán kính $R$ ($s = R\\theta$, $360^\\circ = 2\\pi\\text{ rad}$).',
              'Trong chuyển động tròn đều: tốc độ dài $v$ không đổi độ lớn nhưng vectơ vận tốc $\\vec{v}$ luôn tiếp tuyến quỹ đạo và đổi hướng liên tục $\\Rightarrow$ tồn tại gia tốc hướng tâm $\\vec{a}_{\\text{ht}}$ luôn hướng vào tâm.',
              'Lực hướng tâm KHÔNG phải một loại lực mới — nó là HỢP LỰC (hoặc một lực đóng vai trò) luôn hướng vào tâm quỹ đạo để gây ra gia tốc hướng tâm.',
            ],
            formulas: [
              {
                label: 'Tốc độ góc, Tốc độ dài, Chu kì & Tần số',
                latex: '\\omega = \\frac{\\Delta\\theta}{\\Delta t} = \\frac{2\\pi}{T} = 2\\pi f \\quad ; \\quad v = \\omega r = \\frac{2\\pi r}{T}',
                variables: 'ω: rad/s; T: chu kì (s); f: tần số (Hz = vòng/s); r: bán kính quỹ đạo (m)',
              },
              {
                label: 'Gia tốc hướng tâm & Lực hướng tâm',
                latex: 'a_{\\text{ht}} = \\frac{v^2}{r} = \\omega^2 r \\quad ; \\quad F_{\\text{ht}} = m\\,a_{\\text{ht}} = \\frac{mv^2}{r} = m\\omega^2 r',
                variables: 'F_ht hợp với vectơ v góc 90° nên lực hướng tâm KHÔNG sinh công',
              },
            ],
            pitfalls: [
              'Khi vẽ phân tích lực (ví dụ xe qua cầu hoặc con lắc quay), vẽ thêm một lực thứ ba tên là "lực hướng tâm" bên cạnh trọng lực và lực căng/phản lực — thực chất $F_{\\text{ht}}$ là HỢP của các lực thật hướng vào tâm.',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 30–31',
          },
        ],
      },
      {
        id: 'vl10_ch6_t2_biendang_chatluu',
        order: 'Chủ đề 2',
        title: 'Biến dạng vật rắn, Áp suất chất lỏng & Trường hấp dẫn',
        summary: 'Định luật Hooke lò xo, áp suất thủy tĩnh – Pascal và công thức chuyên đề trường hấp dẫn.',
        forms: [
          {
            id: 'vl10_ch6_t2_f1',
            code: 'Dạng 1',
            title: 'Biến dạng kéo/nén, Định luật Hooke & Áp suất chất lưu',
            recognition: 'Lò xo treo thẳng đứng chịu tải, ghép lò xo, máy ép thủy lực Pascal và áp suất đáy bình chất lỏng.',
            corePoints: [
              'Định luật Hooke (trong giới hạn đàn hồi): Độ lớn lực đàn hồi của lò xo tỉ lệ thuận với độ biến dạng $|\\Delta l| = |l - l_0|$.',
              'Độ cứng $k$ của thanh/lò xo tỉ lệ thuận với tiết diện $S$ và suất Young $E$, tỉ lệ nghịch với chiều dài tự nhiên $l_0$: $k = E\\frac{S}{l_0}$.',
              'Áp suất thủy tĩnh tăng tuyến tính theo độ sâu $h$ dưới mặt thoáng: $p = p_0 + \\rho gh$, không phụ thuộc hình dạng bình chứa.',
              'Nguyên lí Pascal: Độ tăng áp suất lên chất lỏng chứa kín được truyền nguyên vẹn theo mọi hướng (ứng dụng máy nén thủy lực $F_2/F_1 = S_2/S_1$).',
            ],
            formulas: [
              {
                label: 'Định luật Hooke & Ghép lò xo',
                latex: 'F_{\\text{đh}} = k|\\Delta l| \\quad ; \\quad \\text{Nối tiếp: } \\frac{1}{k} = \\frac{1}{k_1} + \\frac{1}{k_2} \\quad ; \\quad \\text{Song song: } k = k_1 + k_2',
                variables: 'k: độ cứng lò xo (N/m); Δl = l − l₀: độ biến dạng (m)',
              },
              {
                label: 'Khối lượng riêng, Áp suất chất lỏng & Máy thủy lực',
                latex: '\\rho = \\frac{m}{V} \\quad ; \\quad p = p_0 + \\rho g h \\quad ; \\quad \\frac{F_1}{S_1} = \\frac{F_2}{S_2}',
                variables: 'p₀ ≈ 1,013·10⁵ Pa (1 atm); h: độ sâu tính từ mặt thoáng (m)',
              },
              {
                label: 'Trường hấp dẫn (Chuyên đề mở rộng Lớp 10)',
                latex: 'F_{\\text{hd}} = G\\frac{m_1 m_2}{r^2} \\quad ; \\quad g(h) = \\frac{GM}{(R+h)^2} \\quad ; \\quad v_{\\text{thoát}} = \\sqrt{\\frac{2GM}{R}}',
                variables: 'G = 6,67·10⁻¹¹ N·m²/kg²; vận tốc vũ trụ cấp I (quỹ đạo tròn sát mặt đất): v_I = √(GM/R) ≈ 7,9 km/s',
              },
            ],
            pitfalls: [
              'Thay độ dài $l$ của lò xo vào công thức $F_{\\text{đh}} = k\\Delta l$ thay vì độ dãn/nén $\\Delta l = l - l_0$.',
              'Nhầm quy tắc ghép lò xo với ghép điện trở: lò xo ghép nối tiếp làm MỀM đi ($k$ giảm), ghép song song làm CỨNG lên ($k = k_1 + k_2$).',
            ],
            sourceLabel: 'Sổ tay VL10 Mapstudy · Trang 32–33 & LTU Trang 10–11',
          },
        ],
      },
    ],
  },
];
