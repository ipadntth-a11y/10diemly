import {
  ArrowRight,
  Atom,
  BookOpen,
  BookOpenCheck,
  CheckSquare,
  Flame,
  FlaskConical,
  GraduationCap,
  KeyRound,
  LogOut,
  Mail,
  Play,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import { useAppTheme } from '../contexts/AppThemeContext';
import { PHYSICS_SHOWCASE_IMAGES } from '../data/physicsShowcaseAssets';
import type { PhysicsGradeId } from '../data/physicsTheoryCurriculum';

interface LandingViewProps {
  user: User | null;
  userRole: 'teacher' | 'student' | null;
  authLoading: boolean;
  onTeacherSignIn: (emailHint?: string) => Promise<void>;
  onStudentSignIn: (examCode?: string) => Promise<void>;
  onEnterTeacherDashboard: () => void;
  onEnterStudentMode: (
    examCode?: string,
    studentCode?: string,
    classCode?: string,
    initialPage?: 'home' | 'exam' | 'workbook' | 'theory' | 'lab' | 'progress',
    initialTheoryGrade?: PhysicsGradeId
  ) => void;
  onEnterGuestMode?: () => void;
  onSignOut: () => Promise<void>;
  authError: string | null;
}

const GRADE_TABS = [
  { id: '10', label: 'Lớp 10', note: 'Động học · Động lực học · Năng lượng' },
  { id: '11', label: 'Lớp 11', note: 'Dao động · Sóng · Điện trường · Dòng điện' },
  { id: '12', label: 'Lớp 12', note: 'Vật lí nhiệt · Khí lí tưởng · Từ trường · Hạt nhân' },
  { id: 'all', label: 'Ôn thi THPT', note: 'Tổng hợp kiến thức & Đề chuẩn cấu trúc 2025' },
] as const;

export function LandingView({
  user,
  userRole,
  authLoading,
  onTeacherSignIn,
  onStudentSignIn,
  onEnterTeacherDashboard,
  onEnterStudentMode,
  onEnterGuestMode,
  onSignOut,
  authError,
}: LandingViewProps) {
  const { effectiveTheme, themeMeta, examCountdown } = useAppTheme();
  const [teacherEmailInput, setTeacherEmailInput] = useState('');
  const [classCodeInput, setClassCodeInput] = useState('');
  const [examCodeInput, setExamCodeInput] = useState('');
  const [studentCodeInput, setStudentCodeInput] = useState('');
  const [guestCodeError, setGuestCodeError] = useState<string | null>(null);
  const [activeGrade, setActiveGrade] = useState<(typeof GRADE_TABS)[number]['id']>('12');
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  const markImgFailed = (key: string) => {
    setFailedImgs((prev) => ({ ...prev, [key]: true }));
  };

  const scrollToLogin = () => {
    const el = document.getElementById('login-portal');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onTeacherSignIn(teacherEmailInput.trim() || undefined);
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuestCodeError(null);
    if (user && userRole === 'student') {
      onEnterStudentMode(
        examCodeInput.trim() || undefined,
        studentCodeInput.trim() || undefined,
        classCodeInput.trim() || undefined
      );
      return;
    }
    await onStudentSignIn(examCodeInput.trim() || undefined);
  };

  const handleGuestExamEntry = () => {
    if (user && userRole === 'teacher') {
      onEnterStudentMode(
        examCodeInput.trim() || undefined,
        undefined,
        classCodeInput.trim() || undefined,
        'home'
      );
      return;
    }
    const cleanClassCode = classCodeInput.trim().toUpperCase();
    const cleanStuCode = studentCodeInput.trim().toUpperCase();
    if (!cleanClassCode && !cleanStuCode) {
      setGuestCodeError(
        'Vui lòng nhập Mã lớp (ví dụ: LY12A1) để vào lớp chọn tên, hoặc nhập Mã học sinh (ví dụ: HS1201).'
      );
      return;
    }
    setGuestCodeError(null);
    onEnterStudentMode(
      examCodeInput.trim() || undefined,
      cleanStuCode || undefined,
      cleanClassCode || undefined,
      'exam'
    );
  };

  const resolvedSelectedGrade: PhysicsGradeId =
    activeGrade === '10' || activeGrade === '11' || activeGrade === '12'
      ? activeGrade
      : '12';

  const discoveryTopics: Array<{
    id: string;
    title: string;
    subtitle: string;
    imgKey: keyof typeof PHYSICS_SHOWCASE_IMAGES;
    cardGradient: string;
    targetPage: 'theory' | 'lab';
    targetGrade: PhysicsGradeId;
  }> =
    activeGrade === '10'
      ? [
          {
            id: 'vl10_donghoc',
            title: 'Động học & Chuyển động ném',
            subtitle: 'Độ dịch chuyển, đồ thị v-t, rơi tự do & ném xiên',
            imgKey: 'vl10Kinematics',
            cardGradient: 'from-[#EEF2FF] via-[#E8EEFF] to-[#E0E7FF]',
            targetPage: 'theory',
            targetGrade: '10',
          },
          {
            id: 'vl10_newton',
            title: 'Động lực học Newton',
            subtitle: '3 định luật Newton, ma sát, Archimedes & cân bằng',
            imgKey: 'vl10Dynamics',
            cardGradient: 'from-[#E0F2FE] via-[#E8EEFF] to-[#EDE9FE]',
            targetPage: 'theory',
            targetGrade: '10',
          },
          {
            id: 'vl10_nangluong',
            title: 'Công, Cơ năng & Động lượng',
            subtitle: 'Bảo toàn cơ năng, xung lượng & va chạm mềm/đàn hồi',
            imgKey: 'vl10EnergyMomentum',
            cardGradient: 'from-[#F3E8FF] via-[#EAE8FF] to-[#E0F2FE]',
            targetPage: 'theory',
            targetGrade: '10',
          },
          {
            id: 'vl10_trondeu',
            title: 'Tròn đều, Hooke & Chất lưu',
            subtitle: 'Lực hướng tâm, độ cứng lò xo & áp suất Pascal',
            imgKey: 'vl10CircularFluid',
            cardGradient: 'from-[#E0F7FA] via-[#E8F1FF] to-[#F3E8FF]',
            targetPage: 'theory',
            targetGrade: '10',
          },
        ]
      : activeGrade === '11'
        ? [
            {
              id: 'vl11_daodong',
              title: 'Dao động điều hòa',
              subtitle: 'Đường tròn lượng giác, năng lượng, con lắc & cộng hưởng',
              imgKey: 'vl11Oscillation',
              cardGradient: 'from-[#EEF2FF] via-[#E8EEFF] to-[#E0E7FF]',
              targetPage: 'theory',
              targetGrade: '11',
            },
            {
              id: 'vl11_song',
              title: 'Sóng cơ, Giao thoa & Sóng dừng',
              subtitle: 'Thang sóng điện từ, khe Young & sóng dừng trên dây',
              imgKey: 'vl11Wave',
              cardGradient: 'from-[#E0F2FE] via-[#E8EEFF] to-[#EDE9FE]',
              targetPage: 'theory',
              targetGrade: '11',
            },
            {
              id: 'vl11_dientruong',
              title: 'Điện trường & Tụ điện',
              subtitle: 'Định luật Coulomb, công lực điện, ghép tụ & năng lượng',
              imgKey: 'vl11Electrostatics',
              cardGradient: 'from-[#F3E8FF] via-[#EAE8FF] to-[#E0F2FE]',
              targetPage: 'theory',
              targetGrade: '11',
            },
            {
              id: 'vl11_dongdien',
              title: 'Dòng điện & Mạch toàn phần',
              subtitle: 'Định luật Ohm, ghép nguồn, Joule-Lenz & siêu dẫn',
              imgKey: 'vl11Circuit',
              cardGradient: 'from-[#E0F7FA] via-[#E8F1FF] to-[#F3E8FF]',
              targetPage: 'theory',
              targetGrade: '11',
            },
          ]
        : [
            {
              id: 'thermal',
              title: 'Vật lí nhiệt',
              subtitle: 'Nhiệt dung riêng, nóng chảy & hoá hơi',
              imgKey: 'thermal',
              cardGradient: 'from-[#EEF2FF] via-[#E8EEFF] to-[#E0E7FF]',
              targetPage: 'theory',
              targetGrade: '12',
            },
            {
              id: 'ideal_gas',
              title: 'Khí lí tưởng',
              subtitle: 'Boyle, Charles & chuyển động Brown',
              imgKey: 'idealGas',
              cardGradient: 'from-[#E0F2FE] via-[#E8EEFF] to-[#EDE9FE]',
              targetPage: 'lab',
              targetGrade: '12',
            },
            {
              id: 'magnetism',
              title: 'Từ trường',
              subtitle: 'Từ phổ, đường sức & từ thông 3D',
              imgKey: 'magnetism',
              cardGradient: 'from-[#F3E8FF] via-[#EAE8FF] to-[#E0F2FE]',
              targetPage: 'lab',
              targetGrade: '12',
            },
            {
              id: 'nuclear',
              title: 'Hạt nhân & Lượng tử',
              subtitle: 'Năng lượng liên kết, phóng xạ & chẩn đoán y học',
              imgKey: 'nuclear',
              cardGradient: 'from-[#E0F7FA] via-[#E8F1FF] to-[#F3E8FF]',
              targetPage: 'theory',
              targetGrade: '12',
            },
          ];

  const activeGradeInfo =
    GRADE_TABS.find((t) => t.id === activeGrade) || GRADE_TABS[2];

  return (
    <div className="min-h-screen theme-landing-bg text-[#1E1B4B] flex flex-col">
      {/* Top 3-Zone Header Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[var(--app-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Logo */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="10diemly — Trang chủ"
            className="flex items-center whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src={
                effectiveTheme === 'tet'
                  ? '/assets/aistudio/tet_student/logo_tet_compact.png'
                  : '/assets/aistudio/image_fe8d2b1f.png'
              }
              alt="10diemly"
              className="h-10 sm:h-11 w-auto object-contain rounded-xl"
            />
          </button>

          {/* Zone 2: Clean Single-line Nav Links */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#312E81]"
          >
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-4 py-1.5 rounded-full bg-[#EDE9FE] text-[#5B21B6] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Trang chủ
            </button>
            <button
              type="button"
              onClick={() =>
                onEnterStudentMode(
                  examCodeInput.trim() || undefined,
                  studentCodeInput.trim() || undefined,
                  classCodeInput.trim() || undefined,
                  'theory',
                  resolvedSelectedGrade
                )
              }
              className="inline-flex items-center gap-1.5 hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#6D28D9]" />
              <span>Bài học</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onEnterStudentMode(
                  examCodeInput.trim() || undefined,
                  studentCodeInput.trim() || undefined,
                  classCodeInput.trim() || undefined,
                  'lab'
                )
              }
              className="inline-flex items-center gap-1.5 hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FlaskConical className="w-4 h-4 text-[#6D28D9]" />
              <span>Thí nghiệm ảo</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onEnterStudentMode(
                  examCodeInput.trim() || undefined,
                  studentCodeInput.trim() || undefined,
                  classCodeInput.trim() || undefined,
                  'home'
                )
              }
              className="inline-flex items-center gap-1.5 hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckSquare className="w-4 h-4 text-[#6D28D9]" />
              <span>Luyện tập</span>
            </button>
          </nav>

          {/* Zone 3: Primary Action Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (user && userRole === 'teacher') {
                  onEnterTeacherDashboard();
                } else {
                  scrollToLogin();
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-sm font-bold shadow-[0_6px_16px_-4px_rgba(255,85,0,0.45)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>
                {user && userRole === 'teacher' ? 'Vào trang Giáo viên' : 'Đăng nhập'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Vibrant Hero Banner Showcase */}
      <section className="relative overflow-hidden theme-landing-hero border-b border-[var(--app-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Hero Copy & CTAs */}
          <div className="lg:col-span-6 space-y-5 z-10">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#FEF3C7] text-[#9A3412] text-xs font-extrabold tracking-[0.06em] uppercase shadow-2xs">
                {effectiveTheme !== 'default' ? `${themeMeta.giftBoxEmoji} ` : ''}
                KHÁM PHÁ • THỰC HÀNH • CHINH PHỤC
              </div>
              {effectiveTheme === 'exam' && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-700 text-white text-xs font-extrabold shadow-2xs tabular-nums">
                  <Flame className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    {examCountdown.label}: {examCountdown.statusText}
                  </span>
                </div>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-balance">
              <span className="block text-[#1E1B4B]">Khám phá Vật lí,</span>
              <span className="block text-[#FF5500] mt-1">bật sáng tương lai!</span>
            </h1>

            <p className="text-sm sm:text-base text-[#312E81]/85 max-w-lg leading-relaxed font-medium">
              Học dễ hiểu, thí nghiệm thú vị, luyện đề chuẩn cấu trúc và chấm bài thông minh mỗi ngày cùng <strong className="text-[#4C1D95]">10diemly</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onEnterStudentMode(
                    examCodeInput.trim() || undefined,
                    studentCodeInput.trim() || undefined,
                    classCodeInput.trim() || undefined,
                    'home'
                  )
                }
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-sm font-bold shadow-[0_10px_24px_-6px_rgba(255,85,0,0.5)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Bắt đầu học ngay</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onEnterStudentMode(
                    examCodeInput.trim() || undefined,
                    studentCodeInput.trim() || undefined,
                    classCodeInput.trim() || undefined,
                    'lab'
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/95 border-2 border-[#C4B5FD] hover:border-[#7C3AED] text-[#4C1D95] text-sm font-bold shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 text-[#7C3AED]" />
                <span>Khám phá thí nghiệm</span>
              </button>

              {onEnterGuestMode && (
                <button
                  type="button"
                  onClick={onEnterGuestMode}
                  className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-full bg-teal-50/95 border-2 border-teal-200 hover:border-teal-400 text-teal-800 text-sm font-bold shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>Khách luyện tập tự do</span>
                </button>
              )}
            </div>
          </div>

          {/* Hero Artwork */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden shadow-[0_20px_50px_-15px_rgba(79,70,229,0.3)] border-4 border-white/80 bg-gradient-to-br from-sky-100 to-indigo-100">
              {!failedImgs.hero ? (
                <img
                  src={PHYSICS_SHOWCASE_IMAGES.hero}
                  alt="Học sinh khám phá mô hình Vật lí tương tác cùng 10diemly"
                  referrerPolicy="no-referrer"
                  onError={() => markImgFailed('hero')}
                  className="w-full h-auto object-cover block"
                />
              ) : (
                <div className="aspect-video flex flex-col items-center justify-center p-8 text-center text-[#4C1D95]">
                  <Atom className="w-16 h-16 mb-3 text-[#7C3AED]" />
                  <div className="font-bold text-lg">Phòng khám phá Vật lí 10diemly</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10">
        {/* Grade / Program Selector Pills */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {GRADE_TABS.map((g) => {
              const active = g.id === activeGrade;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveGrade(g.id)}
                  className={`px-6 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-[0_6px_18px_-4px_rgba(109,40,217,0.5)]'
                      : 'bg-white text-[#312E81] border border-indigo-100 hover:border-indigo-300 shadow-2xs'
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-[#4C1D95]/85 text-center">
            <span>
              {activeGradeInfo.label}: {activeGradeInfo.note}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() =>
                onEnterStudentMode(
                  examCodeInput.trim() || undefined,
                  studentCodeInput.trim() || undefined,
                  classCodeInput.trim() || undefined,
                  'theory',
                  resolvedSelectedGrade
                )
              }
              className="inline-flex items-center gap-1 font-extrabold text-[#6D28D9] hover:underline cursor-pointer"
            >
              <span>Mở toàn bộ bài học {activeGradeInfo.label}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Section: Hôm nay bạn muốn khám phá gì? */}
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center text-[#1E1B4B] flex items-center justify-center gap-2.5 text-balance">
            <Sparkles className="w-6 h-6 text-[#FF7A00] shrink-0" />
            <span>Hôm nay bạn muốn khám phá gì?</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {discoveryTopics.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() =>
                  onEnterStudentMode(
                    examCodeInput.trim() || undefined,
                    studentCodeInput.trim() || undefined,
                    classCodeInput.trim() || undefined,
                    topic.targetPage,
                    topic.targetGrade
                  )
                }
                className={`group text-left rounded-3xl p-4 bg-gradient-to-b ${topic.cardGradient} border-2 border-white shadow-[0_12px_28px_-12px_rgba(79,70,229,0.22)] hover:-translate-y-1 transition-transform duration-200 flex flex-col justify-between cursor-pointer`}
              >
                <div className="space-y-1.5 mb-3">
                  <div className="text-lg font-extrabold text-[#1E1B4B] group-hover:text-[#5B21B6] transition-colors">
                    {topic.title}
                  </div>
                  <div className="w-9 h-1 rounded-full bg-[#FF7A00]" />
                  <p className="text-xs text-[#312E81]/80 font-medium pt-0.5">
                    {topic.subtitle}
                  </p>
                </div>

                <div className="rounded-2xl overflow-hidden bg-white/60 aspect-[4/3] flex">
                  {!failedImgs[topic.imgKey] ? (
                    <img
                      src={PHYSICS_SHOWCASE_IMAGES[topic.imgKey]}
                      alt={topic.title}
                      referrerPolicy="no-referrer"
                      onError={() => markImgFailed(topic.imgKey)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#5B21B6]">
                      <Atom className="w-10 h-10" />
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>

          {/* 2 Vivid Spotlight Feature Banners */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Virtual Lab Banner */}
            <div className="lg:col-span-7 rounded-3xl overflow-hidden bg-gradient-to-r from-[#7C3AED] via-[#6D28D9] to-[#4338CA] text-white shadow-[0_16px_36px_-12px_rgba(109,40,217,0.45)] border-2 border-white/80 grid grid-cols-1 sm:grid-cols-12 items-center">
              <div className="sm:col-span-6 p-6 sm:p-7 space-y-3">
                <h3 className="text-xl sm:text-2xl font-extrabold leading-tight">
                  Phòng thí nghiệm ảo
                </h3>
                <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
                  Thực hiện thí nghiệm Vật lí ngay trên máy tính, an toàn, trực quan và sinh động.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onEnterStudentMode(
                        examCodeInput.trim() || undefined,
                        studentCodeInput.trim() || undefined,
                        classCodeInput.trim() || undefined,
                        'lab'
                      )
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#1E1B4B] text-sm font-extrabold shadow-md cursor-pointer whitespace-nowrap"
                  >
                    <FlaskConical className="w-4 h-4" />
                    <span>Thử ngay</span>
                  </button>
                </div>
              </div>

              <div className="sm:col-span-6 h-full min-h-[190px] relative">
                {!failedImgs.virtualLabCradle ? (
                  <img
                    src={PHYSICS_SHOWCASE_IMAGES.virtualLabCradle}
                    alt="Con lắc Newton và bình thí nghiệm ảo"
                    referrerPolicy="no-referrer"
                    onError={() => markImgFailed('virtualLabCradle')}
                    className="w-full h-full object-cover block"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-indigo-800/60 p-6">
                    <FlaskConical className="w-14 h-14 text-amber-300" />
                  </div>
                )}
              </div>
            </div>

            {/* Daily Challenge & Rank Banner */}
            <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#FFF9DB] via-[#FEF3C7] to-[#FDE68A] border-2 border-white shadow-[0_16px_36px_-12px_rgba(245,158,11,0.3)] p-6 sm:p-7 flex items-center justify-between gap-4">
              {/* 3D Golden Trophy */}
              <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-2xl overflow-hidden border-2 border-white/90 bg-[#FEF3C7] shadow-[0_10px_22px_-8px_rgba(217,119,6,0.45)] flex items-center justify-center">
                {!failedImgs.trophy3d ? (
                  <img
                    src={PHYSICS_SHOWCASE_IMAGES.trophy3d}
                    alt="Cúp vàng 3D thử thách mỗi ngày"
                    referrerPolicy="no-referrer"
                    onError={() => markImgFailed('trophy3d')}
                    className="w-full h-full object-cover scale-110 block"
                  />
                ) : (
                  <Star className="w-12 h-12 text-[#F59E0B] fill-[#FBBF24]" />
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B] leading-tight">
                  Thử thách mỗi ngày
                </h3>
                <p className="text-xs sm:text-sm text-[#4338CA]/85 leading-relaxed">
                  Luyện tập ngắn, củng cố kiến thức và tích lũy danh hiệu XP mỗi ngày!
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onEnterStudentMode(
                        examCodeInput.trim() || undefined,
                        studentCodeInput.trim() || undefined,
                        classCodeInput.trim() || undefined,
                        'home'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-sm font-extrabold shadow-md cursor-pointer whitespace-nowrap"
                  >
                    <Star className="w-4 h-4 fill-white" />
                    <span>Chinh phục</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Portal Sign-In & Role Entry Section */}
        <section id="login-portal" className="scroll-mt-20 space-y-6 pt-2">
          <div className="text-center space-y-1.5 max-w-xl mx-auto">
            <div className="text-xs font-extrabold tracking-[0.1em] text-[#6D28D9] uppercase">
              Cổng đăng nhập Giáo viên &amp; Học sinh
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B]">
              Chọn vai trò để vào lớp học
            </h2>
            <p className="text-sm text-[#4338CA]/80">
              Giáo viên quản lý lớp học &amp; chấm bài AI, hoặc Học sinh nhập mã lớp để làm bài kiểm tra.
            </p>
          </div>

          {authError && (
            <div className="max-w-2xl mx-auto p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C] text-center">
              {authError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* TEACHER LOGIN CARD */}
            <section className="bg-white border border-indigo-100 rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-6 shadow-[0_12px_30px_-14px_rgba(79,70,229,0.18)]">
              <div className="space-y-4">
                <div className="flex items-center gap-3 pb-4 border-b border-indigo-50">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#4338CA] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <BookOpenCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-[#1E1B4B]">
                      Giáo viên
                    </h3>
                    <p className="text-xs text-slate-500">
                      Quản lý lớp học, đề thi, thống kê điểm &amp; chấm bài AI
                    </p>
                  </div>
                </div>

                {user && userRole === 'teacher' ? (
                  <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#4C1D95]">
                      <UserCheck className="w-3.5 h-3.5 text-[#6D28D9]" />
                      <span>Đang đăng nhập tài khoản Giáo viên</span>
                    </div>
                    <div className="text-sm font-semibold text-[#1E1B4B] truncate">
                      {user.email || user.displayName}
                    </div>
                  </div>
                ) : (
                  <form id="teacher-login-form" onSubmit={handleTeacherSubmit} className="space-y-3">
                    <div>
                      <label
                        htmlFor="teacher-email-input"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Email Google Giáo viên (tuỳ chọn gợi ý)
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="teacher-email-input"
                          type="email"
                          value={teacherEmailInput}
                          onChange={(e) => setTeacherEmailInput(e.target.value)}
                          placeholder="giaovien@gmail.com"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#6D28D9]"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                      Khi đăng nhập bằng email giáo viên, hệ thống tự động nạp sẵn dữ liệu lớp học, kho chuẩn kiến thức và đề kiểm tra của bạn trên 10diemly.
                    </div>
                  </form>
                )}
              </div>

              <div className="space-y-2.5 pt-2">
                {user && userRole === 'teacher' ? (
                  <>
                    <button
                      type="button"
                      onClick={onEnterTeacherDashboard}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white text-sm font-bold hover:brightness-105 transition-all cursor-pointer shadow-sm"
                    >
                      <span>Vào lớp học &amp; bảng điều khiển</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => onTeacherSignIn(teacherEmailInput.trim() || undefined)}
                        className="text-xs font-semibold text-[#5B21B6] hover:underline cursor-pointer"
                      >
                        Đổi email giáo viên khác
                      </button>
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="submit"
                    form="teacher-login-form"
                    disabled={authLoading}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white text-sm font-bold hover:brightness-105 transition-all disabled:opacity-60 cursor-pointer shadow-sm"
                  >
                    <span>
                      {authLoading ? 'Đang đăng nhập...' : 'Đăng nhập bằng mail Giáo viên'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </section>

            {/* STUDENT LOGIN CARD */}
            <section className="bg-white border border-orange-100 rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-6 shadow-[0_12px_30px_-14px_rgba(255,95,0,0.16)]">
              <div className="space-y-4">
                <div className="flex items-center gap-3 pb-4 border-b border-orange-50">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF8A00] to-[#FF5500] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-[#1E1B4B]">
                      Học sinh
                    </h3>
                    <p className="text-xs text-slate-500">
                      Vào lớp làm bài kiểm tra, ôn lí thuyết &amp; tích lũy XP
                    </p>
                  </div>
                </div>

                {user && userRole === 'student' && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Đang đăng nhập tài khoản Học sinh</span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {user.email || user.displayName}
                    </div>
                  </div>
                )}

                <form id="student-login-form" onSubmit={handleStudentSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="class-code-entry"
                      className="block text-xs font-semibold text-slate-800 mb-1.5"
                    >
                      Mã lớp học (để vào lớp &amp; chọn tên bạn)
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="class-code-entry"
                        type="text"
                        value={classCodeInput}
                        onChange={(e) => {
                          setClassCodeInput(e.target.value);
                          if (guestCodeError) setGuestCodeError(null);
                        }}
                        placeholder="Ví dụ: 12A1_XXXX hoặc LY12A1"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-[#FF6B00]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="exam-code-entry"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Mã đề kiểm tra (tuỳ chọn)
                      </label>
                      <input
                        id="exam-code-entry"
                        type="text"
                        value={examCodeInput}
                        onChange={(e) => setExamCodeInput(e.target.value)}
                        placeholder="Ví dụ: VL12HK1"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-[#FF6B00]"
                      />
                    </div>

                    {(!user || userRole !== 'teacher') && (
                      <div>
                        <label
                          htmlFor="student-code-entry"
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          Hoặc Mã học sinh
                        </label>
                        <div className="relative">
                          <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            id="student-code-entry"
                            type="text"
                            value={studentCodeInput}
                            onChange={(e) => {
                              setStudentCodeInput(e.target.value);
                              if (guestCodeError) setGuestCodeError(null);
                            }}
                            placeholder="VD: HS1201"
                            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-[#FF6B00]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {guestCodeError && (
                    <p className="text-xs text-[#B91C1C] font-medium">{guestCodeError}</p>
                  )}

                  <p className="text-xs text-slate-600 leading-relaxed">
                    Nhập <strong>Mã lớp</strong> do thầy cô cung cấp để vào danh sách lớp, chọn đúng tên của mình và làm bài (không cần mật khẩu), hoặc đăng nhập bằng Google.
                  </p>
                </form>
              </div>

              <div className="space-y-2.5 pt-2">
                {user && userRole === 'student' ? (
                  <>
                    <button
                      type="submit"
                      form="student-login-form"
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-sm font-bold hover:brightness-105 transition-all cursor-pointer shadow-sm"
                    >
                      <span>Vào lớp &amp; không gian học tập</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => onStudentSignIn(examCodeInput.trim() || undefined)}
                        className="text-xs font-semibold text-[#5B21B6] hover:underline cursor-pointer"
                      >
                        Đổi tài khoản học sinh
                      </button>
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleGuestExamEntry}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-sm font-bold hover:brightness-105 transition-all cursor-pointer shadow-sm"
                    >
                      <span>
                        {user && userRole === 'teacher'
                          ? 'Xem thử không gian Học sinh'
                          : 'Vào lớp & chọn tên để làm bài'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="submit"
                      form="student-login-form"
                      disabled={authLoading}
                      className="w-full py-2.5 px-4 rounded-xl border border-indigo-200 bg-indigo-50/70 text-[#4338CA] text-xs font-bold hover:bg-indigo-100/70 transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {authLoading ? 'Đang đăng nhập...' : 'Đăng nhập Học sinh bằng Google'}
                    </button>
                  </>
                )}
              </div>
            </section>
          </div>
        </section>
      </main>
    </div>
  );
}
