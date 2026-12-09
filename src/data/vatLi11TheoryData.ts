import type { TheoryChapter } from './vatLi12TheoryData';

export const VAT_LI_11_THEORY_CHAPTERS: TheoryChapter[] = [
  {
    id: 'vl11_ch1_daodong',
    code: 'Chương 1',
    title: 'Dao động cơ học',
    subtitle: 'Dao động điều hòa, đường tròn lượng giác, vận tốc – gia tốc, năng lượng, con lắc & cộng hưởng',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 11 (Mapstudy Trang 1–9), LTU Trang 11–14 & Tài liệu 3 khối',
    topics: [
      {
        id: 'vl11_ch1_t1_dddh',
        order: 'Chủ đề 1',
        title: 'Dao động điều hòa, Vận tốc – Gia tốc & Đường tròn lượng giác',
        summary: 'Phương trình li độ, vận tốc, gia tốc, độ lệch pha, công thức độc lập thời gian và liên hệ chuyển động tròn đều.',
        forms: [
          {
            id: 'vl11_ch1_t1_f1',
            code: 'Dạng 1',
            title: 'Phương trình dao động điều hòa & Đường tròn lượng giác',
            recognition: 'Xác định biên độ $A$, tần số góc $\\omega$, chu kì $T$, tần số $f$, pha ban đầu $\\varphi$ và thời gian ngắn nhất đi giữa hai li độ.',
            corePoints: [
              'Dao động điều hòa là dao động trong đó li độ $x$ của vật là hàm cosin (hoặc sin) của thời gian: $x = A\\cos(\\omega t + \\varphi)$.',
              'Quỹ đạo là đoạn thẳng dài $L = 2A$. Trong 1 chu kì $T$, vật đi được quãng đường $S = 4A$; trong $T/2$ luôn đi được $S = 2A$.',
              'Tại vị trí cân bằng ($x = 0$): $|v|_{\\max} = \\omega A$, $a = 0$. Tại hai biên ($x = \\pm A$): $v = 0$, $|a|_{\\max} = \\omega^2 A$.',
              'Vectơ vận tốc $\\vec{v}$ luôn cùng chiều chuyển động; vectơ gia tốc $\\vec{a}$ và lực kéo về $\\vec{F}_{\\text{kv}} = -kx$ luôn hướng về VỊ TRÍ CÂN BẰNG.',
              'Mối liên hệ pha: Vận tốc $v$ sớm pha $\\frac{\\pi}{2}$ so với li độ $x$; Gia tốc $a$ sớm pha $\\frac{\\pi}{2}$ so với $v$ và NGƯỢC PHA ($\\pi$) với $x$.',
            ],
            formulas: [
              {
                label: 'Phương trình li độ, vận tốc, gia tốc & lực kéo về',
                latex: 'x = A\\cos(\\omega t + \\varphi) \\quad ; \\quad v = -\\omega A\\sin(\\omega t + \\varphi) \\quad ; \\quad a = -\\omega^2 x \\quad ; \\quad F_{\\text{kv}} = m a = -m\\omega^2 x',
                variables: 'A: biên độ (cm hoặc m); ω = 2π/T = 2πf (rad/s); (ωt + φ): pha dao động tại t',
              },
              {
                label: 'Hệ thức độc lập theo thời gian (không chứa t)',
                latex: 'A^2 = x^2 + \\frac{v^2}{\\omega^2} \\quad ; \\quad \\left(\\frac{x}{A}\\right)^2 + \\left(\\frac{v}{v_{\\max}}\\right)^2 = 1 \\quad ; \\quad \\left(\\frac{v}{v_{\\max}}\\right)^2 + \\left(\\frac{a}{a_{\\max}}\\right)^2 = 1',
                variables: 'Đồ thị (x, v) và (v, a) là đường ELIP; đồ thị (a, x) là ĐOẠN THẲNG đi qua gốc tọa độ có hệ số góc âm (-ω²)',
              },
              {
                label: 'Độ lệch pha hai dao động cùng tần số',
                latex: '\\Delta\\varphi = \\varphi_2 - \\varphi_1 \\quad (\\text{Cùng pha: } 2k\\pi;\\ \\text{Ngược pha: } (2k+1)\\pi;\\ \\text{Vuông pha: } (2k+1)\\frac{\\pi}{2})',
                variables: 'Tương quan đường tròn: đi góc Δθ mất thời gian Δt = Δθ / ω = (Δθ / 2π)·T',
              },
            ],
            pitfalls: [
              'Đổi nhầm dấu pha ban đầu $\\varphi$ trên đường tròn lượng giác: vật đi theo chiều ÂM ($v < 0$) $\\Rightarrow \\varphi \\in (0; \\pi)$ (nửa trên đường tròn); vật đi theo chiều DƯƠNG ($v > 0$) $\\Rightarrow \\varphi \\in (-\\pi; 0)$ (nửa dưới đường tròn).',
              'Tính $v_{\\max} = \\omega A$ theo $\\text{cm/s}$ nhưng lại giữ $A$ theo $\\text{cm}$ khi tính năng lượng $W = \\frac{1}{2}m\\omega^2 A^2$ (bắt buộc đổi $A$ sang $\\text{m}$ khi tính Jun).',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 1–4 & LTU Trang 11',
          },
        ],
      },
      {
        id: 'vl11_ch1_t2_nangluong_conlac',
        order: 'Chủ đề 2',
        title: 'Năng lượng, Con lắc lò xo, Con lắc đơn & Cộng hưởng',
        summary: 'Động năng – thế năng – cơ năng ĐĐH, chu kì con lắc lò xo/đơn và các loại dao động tắt dần – cưỡng bức – cộng hưởng.',
        forms: [
          {
            id: 'vl11_ch1_t2_f1',
            code: 'Dạng 1',
            title: 'Động năng, Thế năng & Cơ năng trong dao động điều hòa',
            recognition: 'Tìm li độ khi $W_{\\text{đ}} = n W_t$, tính chu kì biến thiên của năng lượng hoặc cơ năng toàn phần.',
            corePoints: [
              'Trong dao động điều hòa lí tưởng (không ma sát), cơ năng $W = W_{\\text{đ}} + W_t$ được BẢO TOÀN và tỉ lệ với BÌNH PHƯƠNG biên độ $A^2$.',
              'Động năng và thế năng biến thiên tuần hoàn với tần số góc $2\\omega$, tần số $2f$, chu kì $T\' = \\frac{T}{2}$.',
              'Trong mỗi chu kì $T$, có 4 lần động năng bằng thế năng ($W_{\\text{đ}} = W_t \\Leftrightarrow x = \\pm\\frac{A}{\\sqrt{2}}$), cách đều nhau khoảng thời gian $\\Delta t = \\frac{T}{4}$.',
            ],
            formulas: [
              {
                label: 'Thế năng, Động năng & Cơ năng toàn phần',
                latex: 'W_t = \\frac{1}{2}m\\omega^2 x^2 \\quad ; \\quad W_{\\text{đ}} = \\frac{1}{2}mv^2 = \\frac{1}{2}m\\omega^2(A^2 - x^2) \\quad ; \\quad W = \\frac{1}{2}m\\omega^2 A^2 = \\frac{1}{2}kA^2',
                variables: 'A bắt buộc đổi ra mét (m), m đổi ra kg để W có đơn vị Jun (J)',
              },
              {
                label: 'Vị trí khi W_đ = n W_t',
                latex: 'x = \\pm\\frac{A}{\\sqrt{n+1}} \\quad ; \\quad v = \\pm v_{\\max}\\sqrt{\\frac{n}{n+1}}',
                variables: 'Ví dụ: W_đ = 3 W_t ⇒ x = ±A/2; W_đ = W_t ⇒ x = ±A/√2',
              },
            ],
            pitfalls: [
              'Nhầm chu kì biến thiên của động năng/thế năng bằng $T$ — đúng phải là $T/2$ (tần số $2f$).',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 5–6',
          },
          {
            id: 'vl11_ch1_t2_f2',
            code: 'Dạng 2',
            title: 'Con lắc lò xo, Con lắc đơn & Hiện tượng Cộng hưởng',
            recognition: 'Tính tần số/chu kì con lắc lò xo, con lắc đơn, hoặc phân biệt dao động tắt dần – duy trì – cưỡng bức – cộng hưởng.',
            corePoints: [
              'Con lắc lò xo: Chu kì $T = 2\\pi\\sqrt{\\frac{m}{k}}$ phụ thuộc $m, k$, KHÔNG phụ thuộc biên độ $A$ hay gia tốc trọng trường $g$. Với lò xo treo thẳng đứng, tại VTCB lò xo đã dãn $\\Delta l_0 = \\frac{mg}{k}$ nên $T = 2\\pi\\sqrt{\\frac{\\Delta l_0}{g}}$.',
              'Con lắc đơn (góc nhỏ $\\alpha_0 \\le 10^\\circ$): $T = 2\\pi\\sqrt{\\frac{l}{g}}$ KHÔNG phụ thuộc khối lượng $m$ của quả nặng.',
              'Dao động tắt dần: biên độ giảm dần theo thời gian do lực cản/ma sát làm cơ năng chuyển hóa thành nhiệt; ma sát càng lớn tắt dần càng nhanh.',
              'Dao động duy trì: bù đúng phần năng lượng tiêu hao sau mỗi chu kì nên dao động với biên độ không đổi và tần số RIÊNG $f_0$.',
              'Dao động cưỡng bức: xảy ra dưới tác dụng ngoại lực tuần hoàn $F = F_0\\cos(2\\pi f t)$, có tần số BẰNG tần số ngoại lực $f$; biên độ cực đại (CỘNG HƯỞNG) khi $f = f_0$.',
            ],
            formulas: [
              {
                label: 'Con lắc lò xo & Con lắc đơn (góc nhỏ)',
                latex: 'T_{\\text{CLLX}} = 2\\pi\\sqrt{\\frac{m}{k}} = 2\\pi\\sqrt{\\frac{\\Delta l_0}{g}} \\quad ; \\quad T_{\\text{CLĐ}} = 2\\pi\\sqrt{\\frac{l}{g}}',
                variables: 'Thế năng con lắc đơn: W_t = mgl(1 - cosα) ≈ ½mglα² (với α tính theo rad)',
              },
              {
                label: 'Điều kiện cộng hưởng cơ học',
                latex: 'f_{\\text{ngoại lực}} = f_0 \\quad (\\text{hoặc } T = T_0,\\ \\omega = \\omega_0)',
                variables: 'Ma sát càng nhỏ thì đỉnh cộng hưởng càng cao và nhọn',
              },
            ],
            pitfalls: [
              'Nhầm tần số của dao động cưỡng bức khi ổn định là $f_0$ — nó luôn dao động theo tần số $f$ của NGOẠI LỰC (chỉ khi xảy ra cộng hưởng thì $f = f_0$).',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 6–9 & LTU Trang 12–13',
          },
        ],
      },
    ],
  },
  {
    id: 'vl11_ch2_song',
    code: 'Chương 2',
    title: 'Sóng cơ, Sóng điện từ, Giao thoa & Sóng dừng',
    subtitle: 'Đại cương sóng, phương trình truyền sóng, thang sóng điện từ, giao thoa cơ – ánh sáng Young và sóng dừng',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 11 (Mapstudy Trang 10–17) & LTU Trang 14–16',
    topics: [
      {
        id: 'vl11_ch2_t1_daicuong_sdt',
        order: 'Chủ đề 1',
        title: 'Đại cương sóng cơ, Phương trình sóng & Sóng điện từ',
        summary: 'Sóng ngang – sóng dọc, bước sóng, tốc độ truyền sóng, độ lệch pha theo khoảng cách và thang sóng điện từ.',
        forms: [
          {
            id: 'vl11_ch2_t1_f1',
            code: 'Dạng 1',
            title: 'Đặc trưng sóng, Phương trình sóng & Sóng âm',
            recognition: 'Tính bước sóng $\\lambda$, tốc độ truyền sóng $v$, độ lệch pha giữa hai điểm trên phương truyền sóng hoặc cường độ sóng.',
            corePoints: [
              'Sóng cơ là dao động cơ lan truyền trong môi trường vật chất đàn hồi (KHÔNG truyền được trong chân không). Sóng truyền pha dao động và năng lượng, KHÔNG truyền các phần tử vật chất đi theo sóng.',
              'Sóng ngang (phần tử dao động vuông góc phương truyền): truyền được trong chất RẮN và trên MẶT THOÁNG chất lỏng. Sóng dọc (dao động trùng phương truyền): truyền được trong RẮN, LỎNG, KHÍ.',
              'Tốc độ truyền sóng $v$ chỉ phụ thuộc bản chất môi trường ($v_{\\text{rắn}} > v_{\\text{lỏng}} > v_{\\text{khí}}$) và nhiệt độ; khi truyền từ môi trường này sang môi trường khác, TẦN SỐ $f$ không đổi, chỉ $v$ và $\\lambda$ đổi tỉ lệ thuận.',
              'Bước sóng $\\lambda$ là quãng đường sóng truyền đi trong 1 chu kì, cũng là khoảng cách ngắn nhất giữa hai điểm trên cùng phương truyền dao động CÙNG PHA.',
            ],
            formulas: [
              {
                label: 'Bước sóng, Phương trình sóng & Độ lệch pha',
                latex: '\\lambda = v T = \\frac{v}{f} \\quad ; \\quad u_M = A\\cos\\left(\\omega t - \\frac{2\\pi x}{\\lambda} + \\varphi\\right) \\quad ; \\quad \\Delta\\varphi = \\frac{2\\pi d}{\\lambda}',
                variables: 'Cùng pha: d = kλ; Ngược pha: d = (k + 0,5)λ; Vuông pha: d = (k + 0,5)λ/2',
              },
              {
                label: 'Cường độ sóng / Cường độ âm & Mức cường độ âm',
                latex: 'I = \\frac{\\mathscr{P}}{S} = \\frac{\\mathscr{P}}{4\\pi r^2} \\quad ; \\quad L\\,(\\text{dB}) = 10\\log_{10}\\left(\\frac{I}{I_0}\\right)',
                variables: 'I: W/m²; I₀ = 10⁻¹² W/m² (chuẩn âm 1000 Hz); r: khoảng cách tới nguồn điểm',
              },
            ],
            pitfalls: [
              'Nhầm tốc độ truyền sóng $v = \\lambda f$ (hằng số trong một môi trường đồng tính) với tốc độ dao động tức thời $v_{\\text{dd}} = -\\omega A\\sin(\\dots)$ của phần tử vật chất.',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 10–12',
          },
          {
            id: 'vl11_ch2_t1_f2',
            code: 'Dạng 2',
            title: 'Sóng điện từ & Thang sóng điện từ',
            recognition: 'Sắp xếp thứ tự bước sóng / tần số trong thang sóng điện từ và tính bước sóng theo $c = 3\\cdot 10^8\\text{ m/s}$.',
            corePoints: [
              'Sóng điện từ là sóng NGANG, truyền được cả trong CHÂN KHÔNG với tốc độ $c \\approx 3\\cdot 10^8\\text{ m/s}$ (trong môi trường chiết suất $n$, $v = \\frac{c}{n}$).',
              'Tại mọi điểm trên phương truyền sóng điện từ: ba vectơ $\\vec{E}, \\vec{B}, \\vec{v}$ đôi một VUÔNG GÓC tạo thành tam diện thuận (quy tắc bàn tay phải) và $\\vec{E}, \\vec{B}$ luôn dao động CÙNG PHA.',
              'Thang sóng điện từ theo thứ tự BƯỚC SÓNG GIẢM DẦN (TẦN SỐ & NĂNG LƯỢNG PHOTON TĂNG DẦN): Sóng vô tuyến $\\rightarrow$ Tia hồng ngoại $\\rightarrow$ Ánh sáng nhìn thấy ($0,38\\text{–}0,76\\ \\mu\\text{m}$) $\\rightarrow$ Tia tử ngoại $\\rightarrow$ Tia X (Rơnghen) $\\rightarrow$ Tia gamma ($\\gamma$).',
            ],
            formulas: [
              {
                label: 'Quan hệ tốc độ – bước sóng – tần số sóng điện từ',
                latex: '\\lambda = \\frac{c}{f} \\quad (c = 3\\cdot 10^8\\text{ m/s trong chân không}) \\quad ; \\quad v = \\frac{c}{n}',
                variables: 'Ánh sáng nhìn thấy: Đỏ (~0,76 μm) có λ lớn nhất, Tím (~0,38 μm) có λ nhỏ nhất',
              },
            ],
            pitfalls: [
              'Nhầm rằng $\\vec{E}$ và $\\vec{B}$ vuông pha vì thấy hình vẽ không gian của chúng vuông góc nhau — chúng vuông PHƯƠNG ($\\vec{E} \\perp \\vec{B}$) nhưng luôn CÙNG PHA biến thiên.',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 13',
          },
        ],
      },
      {
        id: 'vl11_ch2_t2_giaothoa_songdung',
        order: 'Chủ đề 2',
        title: 'Giao thoa sóng cơ, Giao thoa Young & Sóng dừng',
        summary: 'Điều kiện cực đại – cực tiểu giao thoa 2 nguồn cùng pha, thí nghiệm khe Young ánh sáng và điều kiện sóng dừng.',
        forms: [
          {
            id: 'vl11_ch2_t2_f1',
            code: 'Dạng 1',
            title: 'Giao thoa sóng cơ & Giao thoa ánh sáng khe Young',
            recognition: 'Tìm vị trí cực đại/cực tiểu giao thoa hai nguồn kết hợp, số vân giao thoa trên đoạn thẳng nối hai nguồn hoặc khoảng vân $i$ khe Young.',
            corePoints: [
              'Điều kiện giao thoa: hai nguồn KẾT HỢP phải dao động cùng phương, cùng tần số và có hiệu số pha không đổi theo thời gian.',
              'Với hai nguồn cùng pha: cực đại khi hiệu đường đi bằng số nguyên lần bước sóng ($d_2 - d_1 = k\\lambda$); cực tiểu khi bằng số bán nguyên lần bước sóng ($d_2 - d_1 = (k + 0,5)\\lambda$). Nếu hai nguồn NGƯỢC PHA thì điều kiện cực đại và cực tiểu đảo ngược.',
              'Giao thoa ánh sáng đơn sắc khe Young chứng minh ánh sáng có tính chất SÓNG: khoảng vân $i = \\frac{\\lambda D}{a}$ là khoảng cách giữa hai vân sáng (hoặc hai vân tối) liên tiếp.',
            ],
            formulas: [
              {
                label: 'Giao thoa sóng cơ (2 nguồn cùng pha)',
                latex: 'd_2 - d_1 = k\\lambda \\ (\\text{cực đại}) \\quad ; \\quad d_2 - d_1 = \\left(k + \\frac{1}{2}\\right)\\lambda \\ (\\text{cực tiểu}) \\quad ; \\quad A_M = 2A\\left|\\cos\\frac{\\pi(d_2-d_1)}{\\lambda}\\right|',
                variables: 'Số cực đại trên đoạn AB: −AB/λ < k < AB/λ (k ∈ Z)',
              },
              {
                label: 'Giao thoa ánh sáng khe Young',
                latex: 'i = \\frac{\\lambda D}{a} \\quad ; \\quad x_{\\text{sáng}} = k\\,i \\quad ; \\quad x_{\\text{tối}} = \\left(k + \\frac{1}{2}\\right)i',
                variables: 'a: khoảng cách 2 khe (mm); D: khoảng cách 2 khe tới màn (m); λ (μm) ⇒ i (mm)',
              },
            ],
            pitfalls: [
              'Nhầm công thức tính vị trí vân tối bậc $k$: vân tối thứ nhất (gần vân trung tâm nhất) ứng với $x = \\pm 0,5i$ (tức $k = 0$ hoặc $k = -1$); vân tối thứ $n$ cách vân trung tâm $(n - 0,5)i$.',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 14–16',
          },
          {
            id: 'vl11_ch2_t2_f2',
            code: 'Dạng 2',
            title: 'Sóng dừng trên dây',
            recognition: 'Tìm chiều dài dây $l$, bước sóng $\\lambda$, số bụng sóng, số nút sóng trong hai trường hợp 2 đầu cố định hoặc 1 đầu tự do.',
            corePoints: [
              'Sóng dừng hình thành do giao thoa giữa sóng tới và sóng phản xạ trên cùng một phương truyền.',
              'Tại vật cản CỐ ĐỊNH: sóng phản xạ luôn NGƯỢC PHA với sóng tới tại điểm phản xạ (hình thành NÚT sóng). Tại đầu TỰ DO: sóng phản xạ CÙNG PHA với sóng tới (hình thành BỤNG sóng).',
              'Khoảng cách giữa 2 nút liên tiếp (hoặc 2 bụng liên tiếp) là $\\frac{\\lambda}{2}$; khoảng cách giữa 1 nút và 1 bụng kề nhau là $\\frac{\\lambda}{4}$.',
              'Các điểm thuộc CÙNG một bó sóng luôn dao động CÙNG PHA; các điểm thuộc hai bó sóng kề nhau luôn dao động NGƯỢC PHA.',
            ],
            formulas: [
              {
                label: 'Điều kiện sóng dừng trên dây dài l',
                latex: '\\text{2 đầu cố định: } l = k\\frac{\\lambda}{2} \\ (k = \\text{số bụng},\\ \\text{số nút} = k + 1) \\quad ; \\quad \\text{1 đầu tự do: } l = (2k+1)\\frac{\\lambda}{4}',
                variables: '1 đầu cố định – 1 đầu tự do: số bụng = số nút = k + 1',
              },
              {
                label: 'Biên độ điểm M cách nút hoặc cách bụng đoạn d',
                latex: 'A_M = A_{\\text{bụng}}\\left|\\sin\\frac{2\\pi d_{\\text{nút}}}{\\lambda}\\right| = A_{\\text{bụng}}\\left|\\cos\\frac{2\\pi d_{\\text{bụng}}}{\\lambda}\\right|',
                variables: 'Khoảng thời gian giữa 2 lần liên tiếp sợi dây duỗi thẳng là T/2',
              },
            ],
            pitfalls: [
              'Đếm sai số nút khi sợi dây có 1 đầu tự do: ở dây 1 đầu cố định – 1 đầu tự do, số nút BẰNG số bụng ($k+1$), khác với dây 2 đầu cố định (số nút = số bụng + 1).',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 16–17',
          },
        ],
      },
    ],
  },
  {
    id: 'vl11_ch3_dientruong',
    code: 'Chương 3',
    title: 'Điện trường & Tụ điện',
    subtitle: 'Định luật Coulomb, cường độ điện trường, công lực điện, điện thế – hiệu điện thế và tụ điện',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 11 (Mapstudy Trang 18–21) & LTU Trang 17–19',
    topics: [
      {
        id: 'vl11_ch3_t1_coulomb_e',
        order: 'Chủ đề 1',
        title: 'Định luật Coulomb & Cường độ điện trường',
        summary: 'Tương tác giữa hai điện tích điểm, nguyên lí chồng chất, điện trường đều và chuyển động hạt điện tích.',
        forms: [
          {
            id: 'vl11_ch3_t1_f1',
            code: 'Dạng 1',
            title: 'Định luật Coulomb & Cường độ điện trường',
            recognition: 'Tính lực tương tác tĩnh điện, tìm vị trí cân bằng của điện tích thứ 3 hoặc cường độ điện trường tổng hợp $\\vec{E}$.',
            corePoints: [
              'Điện tích nguyên tố $e = 1,6\\cdot 10^{-19}\\text{ C}$. Theo định luật bảo toàn điện tích, tổng đại số điện tích của hệ cô lập không đổi; hai quả cầu giống nhau tiếp xúc rồi tách ra có điện tích $q_1\' = q_2\' = \\frac{q_1 + q_2}{2}$.',
              'Định luật Coulomb: lực hút (nếu trái dấu) hoặc đẩy (nếu cùng dấu) tỉ lệ thuận với $|q_1 q_2|$ và tỉ lệ nghịch với hằng số điện môi $\\varepsilon$ và bình phương khoảng cách $r^2$.',
              'Vectơ cường độ điện trường $\\vec{E}$ do điện tích điểm $Q$ gây ra có chiều HƯỚNG RA XA nếu $Q > 0$ và HƯỚNG VÀO nếu $Q < 0$. Lực điện tác dụng lên điện tích thử $q$ là $\\vec{F} = q\\vec{E}$.',
            ],
            formulas: [
              {
                label: 'Định luật Coulomb & Cường độ điện trường điểm',
                latex: 'F = k\\frac{|q_1 q_2|}{\\varepsilon r^2} \\quad ; \\quad E = k\\frac{|Q|}{\\varepsilon r^2} \\quad \\left(k = 9\\cdot 10^9\\ \\frac{\\text{N}\\cdot\\text{m}^2}{\\text{C}^2}\\right)',
                variables: 'ε ≥ 1: hằng số điện môi (chân không ε = 1); r tính bằng mét (m)',
              },
              {
                label: 'Nguyên lí chồng chất & Điện trường đều giữa 2 bản tụ',
                latex: '\\vec{E} = \\vec{E}_1 + \\vec{E}_2 + \\dots \\quad ; \\quad E = \\frac{U}{d}',
                variables: 'U: hiệu điện thế giữa 2 bản phẳng song song (V); d: khoảng cách 2 bản (m)',
              },
            ],
            pitfalls: [
              'Đặt công thức $F$ hay $E$ nhưng quên bình phương khoảng cách $r^2$ hoặc quên đổi cm sang mét.',
              'Quên đảo chiều vectơ $\\vec{F} = q\\vec{E}$ ngược chiều $\\vec{E}$ khi $q < 0$ (electron).',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 18–19',
          },
          {
            id: 'vl11_ch3_t1_f2',
            code: 'Dạng 2',
            title: 'Công của lực điện, Thế năng, Điện thế & Chuyển động điện tích',
            recognition: 'Tính công lực điện $A_{MN}$, hiệu điện thế $U_{MN}$, vận tốc tăng tốc $v$ hoặc quỹ đạo hạt bay vuông góc vào tụ điện.',
            corePoints: [
              'Công của lực điện trường tĩnh KHÔNG phụ thuộc vào hình dạng đường đi mà chỉ phụ thuộc vào vị trí điểm đầu $M$ và điểm cuối $N$ (trường thế).',
              'Trong biểu thức $A_{MN} = qEd$: $d = \\overline{M\'N\'}$ là hình chiếu ĐẠI SỐ của độ dịch chuyển $\\overrightarrow{MN}$ lên phương đường sức điện (cùng chiều $\\vec{E}$ thì $d > 0$, ngược chiều $\\vec{E}$ thì $d < 0$).',
              'Hạt mang điện $q$ bay vuông góc vào điện trường đều có quỹ đạo PARABOL tương tự chuyển động ném ngang với gia tốc $a_y = \\frac{|q|E}{m}$ thay cho $g$.',
            ],
            formulas: [
              {
                label: 'Công lực điện, Thế năng điện & Hiệu điện thế',
                latex: 'A_{MN} = q\\,E\\,d_{MN} = W_{tM} - W_{tN} = q\\,U_{MN} \\quad ; \\quad U_{MN} = V_M - V_N = E\\,d_{MN}',
                variables: '1 eV = 1,6·10⁻¹⁹ J; Định lí động năng tăng tốc: ½mv² − ½mv₀² = qU_MN',
              },
            ],
            pitfalls: [
              'Thay độ dài quãng đường $s = MN$ vào công thức $A = qEd$ mà quên nhân với $\\cos\\alpha$ ($d = MN\\cos\\alpha$).',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 19–20',
          },
        ],
      },
      {
        id: 'vl11_ch3_t2_tudien',
        order: 'Chủ đề 2',
        title: 'Tụ điện, Ghép tụ & Năng lượng điện trường',
        summary: 'Điện dung tụ điện, bản tụ phẳng, ghép nối tiếp/song song và bài toán giữ nguồn hay ngắt nguồn.',
        forms: [
          {
            id: 'vl11_ch3_t2_f1',
            code: 'Dạng 1',
            title: 'Điện dung, Ghép tụ & Năng lượng tụ điện',
            recognition: 'Tính điện tích $Q$, hiệu điện thế $U$, năng lượng $W$ của tụ đơn hoặc bộ tụ ghép nối tiếp/song song.',
            corePoints: [
              'Điện dung $C$ đặc trưng cho khả năng tích điện của tụ (đơn vị Farad, $\\text{F}$): $C$ phụ thuộc cấu tạo hình học của tụ ($S, d, \\varepsilon$), KHÔNG phụ thuộc vào $Q$ hay $U$ đặt vào tụ.',
              'Nếu tụ VẪN NỐI NGUỒN điện thì $U = \\text{const}$; nếu ĐÃ NGẮT NGUỒN (cô lập) thì điện tích $Q = \\text{const}$.',
              'Ghép nối tiếp: điện tích các tụ bằng nhau ($Q = Q_1 = Q_2$), điện áp cộng lại ($U = U_1 + U_2$), điện dung bộ giảm đi. Ghép song song: điện áp bằng nhau ($U = U_1 = U_2$), điện tích và điện dung cộng lại.',
            ],
            formulas: [
              {
                label: 'Điện dung tụ phẳng & Hệ thức Q = CU',
                latex: 'Q = C\\,U \\quad ; \\quad C = \\frac{\\varepsilon S}{9\\cdot 10^9 \\cdot 4\\pi d}',
                variables: '1 μF = 10⁻⁶ F; 1 nF = 10⁻⁹ F; 1 pF = 10⁻¹² F',
              },
              {
                label: 'Ghép tụ & Năng lượng điện trường trong tụ',
                latex: '\\text{Nối tiếp: } \\frac{1}{C} = \\frac{1}{C_1} + \\frac{1}{C_2} \\quad ; \\quad \\text{Song song: } C = C_1 + C_2 \\quad ; \\quad W = \\frac{1}{2}CU^2 = \\frac{1}{2}QU = \\frac{Q^2}{2C}',
                variables: 'Chú ý tụ bị đánh thủng nếu hiệu điện thế vượt quá U_giới hạn ghi trên vỏ tụ',
              },
            ],
            pitfalls: [
              'Nhầm quy tắc ghép tụ điện với ghép điện trở: tụ điện ghép NỐI TIẾP dùng cộng nghịch đảo $\\frac{1}{C}$, ghép SONG SONG mới cộng thẳng $C = C_1 + C_2$.',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 21 & LTU Trang 19',
          },
        ],
      },
    ],
  },
  {
    id: 'vl11_ch4_dongdien',
    code: 'Chương 4',
    title: 'Dòng điện & Mạch điện',
    subtitle: 'Cường độ dòng điện, điện trở, biến trở – nhiệt độ, nguồn điện, định luật Ohm toàn mạch & Joule-Lenz',
    sourceNote: 'Tổng hợp từ Sổ tay Vật lí 11 (Mapstudy Trang 22–25) & LTU Trang 20–21',
    topics: [
      {
        id: 'vl11_ch4_t1_ohm_nhietdo',
        order: 'Chủ đề 1',
        title: 'Cường độ dòng điện, Điện trở & Định luật Ohm',
        summary: 'Bản chất dòng điện trong kim loại, tốc độ trôi, đường đặc trưng V–A và ảnh hưởng nhiệt độ lên điện trở.',
        forms: [
          {
            id: 'vl11_ch4_t1_f1',
            code: 'Dạng 1',
            title: 'Cường độ dòng điện, Điện trở & Linh kiện phi tuyến',
            recognition: 'Tính số electron qua tiết diện dây, đọc đường đặc trưng $I-U$ hoặc phân biệt điện trở kim loại, NTC/PTC, đèn sợi đốt.',
            corePoints: [
              'Chiều quy ước của dòng điện đi từ cực dương sang cực âm ở mạch ngoài (ngược chiều dịch chuyển có hướng của các electron tự do trong kim loại).',
              'Cường độ dòng điện $I = \\frac{\\Delta q}{\\Delta t} = n S v e$ ($n$: mật độ hạt tải điện, $v$: tốc độ dịch chuyển có hướng rất nhỏ cỡ vài mm/s).',
              'Ở nhiệt độ tăng: điện trở KIM LOẠI tăng tuyến tính (do mạng tinh thể dao động mạnh cản trở electron); dưới nhiệt độ tới hạn $T_c$ một số vật liệu trở thành SIÊU DẪN ($R = 0$). Điện trở nhiệt NTC giảm nhanh khi nhiệt độ tăng; PTC tăng khi nhiệt độ tăng.',
            ],
            formulas: [
              {
                label: 'Cường độ dòng điện & Điện trở dây dẫn',
                latex: 'I = \\frac{\\Delta q}{\\Delta t} = n\\,S\\,v\\,|q_0| \\quad ; \\quad R = \\rho\\frac{l}{S} \\quad ; \\quad I = \\frac{U}{R}',
                variables: 'Δq = N·|e| (e = 1,6·10⁻¹⁹ C); ρ: điện trở suất (Ω·m)',
              },
              {
                label: 'Ảnh hưởng nhiệt độ & Ghép điện trở',
                latex: 'R = R_0\\left[1 + \\alpha(t - t_0)\\right] \\quad ; \\quad \\text{Nối tiếp: } R = R_1 + R_2 \\quad ; \\quad \\text{Song song: } \\frac{1}{R} = \\frac{1}{R_1} + \\frac{1}{R_2}',
                variables: 'Đoạn mạch nối tiếp cùng I; đoạn mạch song song cùng U',
              },
            ],
            pitfalls: [
              'Nhầm tốc độ truyền tín hiệu điện (gần bằng $c$) với tốc độ dịch chuyển có hướng $v$ của electron (rất chậm, dưới 1 mm/s).',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 22–23',
          },
        ],
      },
      {
        id: 'vl11_ch4_t2_nguondien',
        order: 'Chủ đề 2',
        title: 'Nguồn điện, Định luật Ohm toàn mạch & Công – Công suất điện',
        summary: 'Suất điện động, hiệu điện thế hai cực nguồn, ghép nguồn thành bộ, điện năng – công suất và cực trị công suất mạch ngoài.',
        forms: [
          {
            id: 'vl11_ch4_t2_f1',
            code: 'Dạng 1',
            title: 'Nguồn điện, Định luật Ohm toàn mạch & Ghép nguồn',
            recognition: 'Mạch kín gồm nguồn $(\\mathscr{E}, r)$ nối với mạch ngoài $R_N$, đo $U_N$ khi mạch hở/kín hoặc hiện tượng đoản mạch.',
            corePoints: [
              'Suất điện động $\\mathscr{E} = \\frac{A_{\\text{lạ}}}{q}$ (V) đặc trưng cho khả năng sinh công của nguồn điện (đo bằng vôn kế mắc trực tiếp hai cực khi mạch HỞ).',
              'Khi nguồn đang phát điện: hiệu điện thế mạch ngoài $U_N = \\mathscr{E} - I r$ (giảm khi dòng $I$ tăng). Khi mạch hở ($I=0$): $U_N = \\mathscr{E}$. Khi đoản mạch ($R_N \\approx 0$): $I_{\\max} = \\frac{\\mathscr{E}}{r}$ rất lớn gây cháy nổ.',
              'Ghép $n$ nguồn giống nhau song song không làm tăng $\\mathscr{E}$, chỉ giảm điện trở trong $r_b = r/n$; ghép nối tiếp làm tăng cả suất điện động và điện trở trong.',
            ],
            formulas: [
              {
                label: 'Định luật Ohm cho toàn mạch & Hiệu suất nguồn',
                latex: 'I = \\frac{\\mathscr{E}}{R_N + r} \\quad ; \\quad U_N = I R_N = \\mathscr{E} - I r \\quad ; \\quad H = \\frac{U_N}{\\mathscr{E}} = \\frac{R_N}{R_N + r}',
                variables: 'r: điện trở trong của nguồn (Ω); R_N: điện trở tương đương mạch ngoài (Ω)',
              },
              {
                label: 'Ghép bộ nguồn điện',
                latex: '\\text{Nối tiếp: } \\mathscr{E}_b = \\sum\\mathscr{E}_i,\\ r_b = \\sum r_i \\quad ; \\quad \\text{Song song (n nguồn giống nhau): } \\mathscr{E}_b = \\mathscr{E},\\ r_b = \\frac{r}{n}',
                variables: 'Hai nguồn mắc xung đối (cùng cực nối nhau): E_b = |E₁ − E₂|, r_b = r₁ + r₂',
              },
              {
                label: 'Điện năng, Công suất & Định luật Joule-Lenz',
                latex: 'A = U I t \\quad ; \\quad \\mathscr{P} = U I = I^2 R = \\frac{U^2}{R} \\quad ; \\quad Q = I^2 R t \\quad ; \\quad \\mathscr{P}_{N\\max} = \\frac{\\mathscr{E}^2}{4r}\\ (\\text{khi } R_N = r)',
                variables: 'A_nguồn = E·I·t; P_nguồn = E·I; Bóng đèn sáng bình thường khi I = I_đm = P_đm / U_đm',
              },
            ],
            pitfalls: [
              'Đánh đồng điện trở định mức của bóng đèn $R_{\\text{đ}} = \\frac{U_{\\text{đm}}^2}{\\mathscr{P}_{\\text{đm}}}$ rồi nhầm rằng đèn luôn tiêu thụ đúng công suất $\\mathscr{P}_{\\text{đm}}$ bất chấp nguồn — công suất thực tế phụ thuộc vào $I$ qua đèn trong mạch kín!',
            ],
            sourceLabel: 'Sổ tay VL11 Mapstudy · Trang 24–25 & LTU Trang 20–21',
          },
        ],
      },
    ],
  },
];
