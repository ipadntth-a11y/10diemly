export function TheoryTopicSchematic({
  chapterId,
  captionTitle,
  captionSubtitle,
  compact = false,
}: {
  chapterId: string;
  captionTitle: string;
  captionSubtitle: string;
  compact?: boolean;
}) {
  const renderSvg = () => {
    // Vật lí 10 - Chương 1: Mở đầu & Sai số (Thước đo & Trục phân bố sai số)
    if (chapterId === 'vl10_ch1_modau') {
      return (
        <svg viewBox="0 0 360 210" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bg10_1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
          </defs>
          <rect width="360" height="210" fill="url(#bg10_1)" />
          <g stroke="#38BDF8" strokeOpacity="0.2" strokeWidth="1">
            {[40, 80, 120, 160].map((y) => (
              <line key={y} x1="20" y1={y} x2="340" y2={y} />
            ))}
            {[60, 120, 180, 240, 300].map((x) => (
              <line key={x} x1={x} y1="20" x2={x} y2="180" />
            ))}
          </g>
          {/* Gaussian measurement error bell curve */}
          <path
            d="M 45 145 Q 110 142 140 92 T 180 42 T 220 92 Q 250 142 315 145"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3"
          />
          <line x1="180" y1="36" x2="180" y2="152" stroke="#FBBF24" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="138" y1="145" x2="222" y2="145" stroke="#34D399" strokeWidth="3" />
          <circle cx="180" cy="42" r="4.5" fill="#FBBF24" />
          <text x="180" y="28" textAnchor="middle" fill="#FDE68A" fontSize="11" fontWeight="700">
            x̄ ± Δx (SI)
          </text>
          <text x="180" y="164" textAnchor="middle" fill="#A7F3D0" fontSize="10" fontWeight="600">
            Đo lường · Sai số · Thứ nguyên [M·L·T]
          </text>
        </svg>
      );
    }

    // Vật lí 10 - Chương 2: Động học & Ném xiên
    if (chapterId === 'vl10_ch2_donghoc') {
      return (
        <svg viewBox="0 0 360 210" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bg10_2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <rect width="360" height="210" fill="url(#bg10_2)" />
          {/* Axes */}
          <line x1="40" y1="160" x2="325" y2="160" stroke="#93C5FD" strokeWidth="1.5" />
          <line x1="40" y1="160" x2="40" y2="30" stroke="#93C5FD" strokeWidth="1.5" />
          {/* Parabolic trajectory */}
          <path
            d="M 40 160 Q 175 18 310 160"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="3"
          />
          {/* Apex */}
          <circle cx="175" cy="89" r="5" fill="#38BDF8" />
          <line x1="175" y1="89" x2="215" y2="89" stroke="#34D399" strokeWidth="2.5" />
          <polygon points="215,89 208,85 208,93" fill="#34D399" />
          <text x="218" y="85" fill="#A7F3D0" fontSize="10" fontWeight="700">
            vₓ = v₀cosα
          </text>
          {/* Launch vector */}
          <line x1="40" y1="160" x2="96" y2="104" stroke="#FB7185" strokeWidth="2.5" />
          <polygon points="96,104 88,107 93,112" fill="#FB7185" />
          <text x="86" y="96" fill="#FECDD3" fontSize="11" fontWeight="700">
            v₀
          </text>
          <text x="175" y="176" textAnchor="middle" fill="#DBEAFE" fontSize="10" fontWeight="600">
            Quỹ đạo Parabol · Tầm xa L · Độ cao H
          </text>
        </svg>
      );
    }

    // Vật lí 10 - Chương 3: Động lực học (Mặt phẳng nghiêng & vectơ lực)
    if (chapterId === 'vl10_ch3_dongluchoc') {
      return (
        <svg viewBox="0 0 360 210" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bg10_3" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#064E3B" />
              <stop offset="100%" stopColor="#0F766E" />
            </linearGradient>
          </defs>
          <rect width="360" height="210" fill="url(#bg10_3)" />
          {/* Inclined plane */}
          <polygon points="45,160 300,160 300,62" fill="#065F46" stroke="#6EE7B7" strokeWidth="2" />
          {/* Block */}
          <g transform="translate(185, 92) rotate(-21)">
            <rect x="-22" y="-14" width="44" height="28" rx="4" fill="#A7F3D0" stroke="#ECFDF5" strokeWidth="1.5" />
          </g>
          {/* Gravity P downward */}
          <line x1="185" y1="92" x2="185" y2="152" stroke="#FBBF24" strokeWidth="2.5" />
          <polygon points="185,152 181,144 189,144" fill="#FBBF24" />
          <text x="193" y="148" fill="#FDE68A" fontSize="11" fontWeight="700">P = mg</text>
          {/* Normal N */}
          <line x1="185" y1="92" x2="164" y2="40" stroke="#38BDF8" strokeWidth="2.5" />
          <polygon points="164,40 164,49 171,46" fill="#38BDF8" />
          <text x="150" y="42" fill="#BAE6FD" fontSize="11" fontWeight="700">N</text>
          {/* Friction F_ms */}
          <line x1="185" y1="92" x2="235" y2="72" stroke="#FB7185" strokeWidth="2.5" />
          <polygon points="235,72 226,71 229,79" fill="#FB7185" />
          <text x="240" y="70" fill="#FECDD3" fontSize="10" fontWeight="700">Fₘₛ</text>
        </svg>
      );
    }

    // Vật lí 10 - Chương 4 & 5: Năng lượng & Động lượng
    if (chapterId === 'vl10_ch4_nangluong' || chapterId === 'vl10_ch5_dongluong') {
      return (
        <svg viewBox="0 0 360 210" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bg10_4" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#451A03" />
              <stop offset="100%" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
          <rect width="360" height="210" fill="url(#bg10_4)" />
          {/* Two colliding spheres */}
          <circle cx="115" cy="95" r="24" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="2" />
          <text x="115" y="100" textAnchor="middle" fill="#451A03" fontSize="13" fontWeight="800">m₁</text>
          <line x1="143" y1="95" x2="176" y2="95" stroke="#FDE68A" strokeWidth="3" />
          <polygon points="176,95 168,90 168,100" fill="#FDE68A" />
          <text x="158" y="84" textAnchor="middle" fill="#FEF3C7" fontSize="10" fontWeight="700">p₁</text>

          <circle cx="245" cy="95" r="20" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="2" />
          <text x="245" y="100" textAnchor="middle" fill="#0C4A6E" fontSize="12" fontWeight="800">m₂</text>
          <line x1="221" y1="95" x2="190" y2="95" stroke="#BAE6FD" strokeWidth="3" />
          <polygon points="190,95 198,90 198,100" fill="#BAE6FD" />
          <text x="206" y="84" textAnchor="middle" fill="#E0F2FE" fontSize="10" fontWeight="700">p₂</text>

          <text x="180" y="150" textAnchor="middle" fill="#FDE68A" fontSize="12" fontWeight="700">
            Σp⃗ = const · W = ½mv² + mgz
          </text>
        </svg>
      );
    }

    // Vật lí 10 - Chương 6: Chuyển động tròn & Chất lưu
    if (chapterId === 'vl10_ch6_trondeu_chatluu') {
      return (
        <svg viewBox="0 0 360 210" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bg10_6" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4C0519" />
              <stop offset="100%" stopColor="#9D174D" />
            </linearGradient>
          </defs>
          <rect width="360" height="210" fill="url(#bg10_6)" />
          <circle cx="180" cy="98" r="56" fill="none" stroke="#FDA4AF" strokeWidth="2" strokeDasharray="6 4" />
          <circle cx="180" cy="98" r="4" fill="#FEF3C7" />
          <circle cx="236" cy="98" r="9" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2" />
          {/* F_ht inward */}
          <line x1="226" y1="98" x2="190" y2="98" stroke="#FBBF24" strokeWidth="2.5" />
          <polygon points="190,98 197,94 197,102" fill="#FBBF24" />
          <text x="208" y="89" textAnchor="middle" fill="#FDE68A" fontSize="10" fontWeight="700">Fₕₜ</text>
          {/* v tangent */}
          <line x1="236" y1="88" x2="236" y2="42" stroke="#34D399" strokeWidth="2.5" />
          <polygon points="236,42 232,50 240,50" fill="#34D399" />
          <text x="247" y="55" fill="#A7F3D0" fontSize="10" fontWeight="700">v⃗ = ω×r</text>
        </svg>
      );
    }

    // Vật lí 11 - Chương 1: Dao động điều hòa & Đường tròn lượng giác
    if (chapterId === 'vl11_ch1_daodong') {
      return (
        <svg viewBox="0 0 360 210" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bg11_1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2E1065" />
              <stop offset="100%" stopColor="#5B21B6" />
            </linearGradient>
          </defs>
          <rect width="360" height="210" fill="url(#bg11_1)" />
          {/* Reference Circle */}
          <circle cx="90" cy="95" r="46" fill="none" stroke="#C4B5FD" strokeWidth="2" />
          <line x1="36" y1="95" x2="144" y2="95" stroke="#DDD6FE" strokeOpacity="0.6" strokeWidth="1" />
          <line x1="90" y1="40" x2="90" y2="150" stroke="#DDD6FE" strokeOpacity="0.6" strokeWidth="1" />
          <line x1="90" y1="95" x2="122" y2="63" stroke="#FBBF24" strokeWidth="2" />
          <circle cx="122" cy="63" r="4.5" fill="#FBBF24" />
          {/* Sinusoidal waveform */}
          <path
            d="M 162 95 C 180 45, 200 45, 218 95 C 236 145, 256 145, 274 95 C 292 45, 312 45, 330 95"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3"
          />
          <line x1="158" y1="95" x2="338" y2="95" stroke="#A78BFA" strokeOpacity="0.5" strokeWidth="1" />
          <text x="180" y="166" textAnchor="middle" fill="#EDE9FE" fontSize="11" fontWeight="700">
            x = Acos(ωt + φ) · v²/ω² + x² = A²
          </text>
        </svg>
      );
    }

    // Vật lí 11 - Chương 2: Sóng & Giao thoa
    if (chapterId === 'vl11_ch2_song') {
      return (
        <svg viewBox="0 0 360 210" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bg11_2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#083344" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect width="360" height="210" fill="url(#bg11_2)" />
          {/* Standing wave loops */}
          <path
            d="M 40 95 Q 110 30 180 95 T 320 95"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3"
          />
          <path
            d="M 40 95 Q 110 160 180 95 T 320 95"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
          {[40, 180, 320].map((cx) => (
            <circle key={cx} cx={cx} cy="95" r="5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="1.5" />
          ))}
          <text x="180" y="166" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="700">
            λ = v/f · Sóng dừng l = k·λ/2 · Khe Young i = λD/a
          </text>
        </svg>
      );
    }

    // Vật lí 11 - Chương 3 & 4: Điện trường & Dòng điện
    if (chapterId === 'vl11_ch3_dientruong' || chapterId === 'vl11_ch4_dongdien') {
      return (
        <svg viewBox="0 0 360 210" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bg11_3" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#134E4A" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <rect width="360" height="210" fill="url(#bg11_3)" />
          {/* Two point charges +Q and -Q field lines */}
          <circle cx="115" cy="92" r="18" fill="#EF4444" stroke="#FEE2E2" strokeWidth="2" />
          <text x="115" y="98" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="800">+</text>
          <circle cx="245" cy="92" r="18" fill="#3B82F6" stroke="#DBEAFE" strokeWidth="2" />
          <text x="245" y="97" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">−</text>
          <path d="M 133 92 L 227 92" stroke="#FDE68A" strokeWidth="2.2" />
          <path d="M 127 78 Q 180 35 233 78" fill="none" stroke="#FDE68A" strokeWidth="2" />
          <path d="M 127 106 Q 180 148 233 106" fill="none" stroke="#FDE68A" strokeWidth="2" />
          <text x="180" y="168" textAnchor="middle" fill="#FEF3C7" fontSize="11" fontWeight="700">
            E = k|Q|/(εr²) · Q = CU · I = E/(R + r)
          </text>
        </svg>
      );
    }

    // Vật lí 12 - Chuyên đề mở rộng (Lượng tử & Chẩn đoán y học)
    return (
      <svg viewBox="0 0 360 210" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="bg12_5" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#042F2E" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>
        <rect width="360" height="210" fill="url(#bg12_5)" />
        {/* Bohr orbits */}
        <circle cx="135" cy="95" r="24" fill="none" stroke="#5EEAD4" strokeWidth="1.5" />
        <circle cx="135" cy="95" r="44" fill="none" stroke="#99F6E4" strokeWidth="1.5" strokeDasharray="4 3" />
        <circle cx="135" cy="95" r="64" fill="none" stroke="#CCFBF1" strokeWidth="1.2" strokeOpacity="0.6" />
        <circle cx="135" cy="95" r="7" fill="#FBBF24" />
        {/* Incoming / outgoing photon */}
        <path
          d="M 215 70 Q 225 60 235 70 T 255 70 T 275 70 T 295 70"
          fill="none"
          stroke="#FDE047"
          strokeWidth="2.5"
        />
        <text x="258" y="54" textAnchor="middle" fill="#FEF08A" fontSize="11" fontWeight="700">
          ε = hf = hc/λ
        </text>
        <text x="180" y="176" textAnchor="middle" fill="#CCFBF1" fontSize="11" fontWeight="700">
          Quang điện · Mẫu Bohr · Tia X · Siêu âm &amp; MRI
        </text>
      </svg>
    );
  };

  return (
    <div
      className={`relative w-full h-full rounded-xl overflow-hidden bg-slate-900 ${
        compact ? '' : 'flex-1 min-h-[190px] border border-slate-200/80'
      }`}
    >
      <div
        className={`w-full h-full ${
          compact ? '' : 'min-h-[190px] max-h-[240px] xl:max-h-full'
        }`}
      >
        {renderSvg()}
      </div>
      {!compact && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent p-3.5 text-white">
          <div className="text-xs font-bold leading-snug">{captionTitle}</div>
          <div className="text-[11px] text-slate-200 leading-snug line-clamp-2 mt-0.5">
            {captionSubtitle}
          </div>
        </div>
      )}
    </div>
  );
}
