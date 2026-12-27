import {
  ArrowLeft,
  BarChart3,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Camera,
  ClipboardCheck,
  Download,
  Film,
  FlaskConical,
  GraduationCap,
  Layers,
  LayoutGrid,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquareHeart,
  Palette,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import type { TeacherNavTab } from '../types';
import {
  ChristmasPineGarlandCorner,
  ChristmasSantaHatOverlay,
} from './Christmas3DIcons';

interface SidebarProps {
  activeTab: TeacherNavTab;
  onSelectTab: (tab: TeacherNavTab) => void;
  userEmail: string;
  onBackHome: () => void;
  onSignOut: () => void;
  exportingBackup?: boolean;
  onExportBackup?: () => void;
  onImportBackup?: () => void;
  unreadStudentFeedbackCount?: number;
  forceCleanDashboard?: boolean;
}

interface NavGroup {
  title: string;
  items: { id: TeacherNavTab; label: string; icon: typeof LayoutGrid }[];
}

const DASHBOARD_NAV_GROUPS: NavGroup[] = [
  {
    title: 'TRANG CHỦ & LỚP HỌC',
    items: [
      { id: 'overview', label: 'Tổng quan', icon: LayoutGrid },
      { id: 'classes', label: 'Quản lý lớp học', icon: GraduationCap },
      { id: 'insights', label: 'Thống kê & Điểm cột', icon: BarChart3 },
    ],
  },
  {
    title: 'ĐỀ THI & LUYỆN TẬP',
    items: [
      { id: 'exams', label: 'Đề & bài chấm', icon: BookOpen },
      { id: 'workbook_assign', label: 'Vở bài tập & Giao link', icon: BookOpenCheck },
      { id: 'homework_check', label: 'Kiểm tra bài tập', icon: ClipboardCheck },
      { id: 'oral_ai_check', label: 'Khảo bài AI', icon: Camera },
      { id: 'reference_bank', label: 'Kho chuẩn AI', icon: BookMarked },
      { id: 'theory_review', label: 'Ôn luyện lí thuyết', icon: Layers },
      { id: 'lab_sim', label: 'Thí nghiệm & Mô phỏng', icon: FlaskConical },
      { id: 'physics_life', label: 'Vật lí & Đời sống', icon: Film },
    ],
  },
  {
    title: 'TƯƠNG TÁC & PHẢN HỒI',
    items: [
      { id: 'student_feedback', label: 'Phản hồi & Tin nhắn', icon: MessageSquareHeart },
      { id: 'messages', label: 'Tin nhắn phụ huynh', icon: MessageSquare },
    ],
  },
];

const SEASONAL_NAV_ITEMS: { id: TeacherNavTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutGrid },
  { id: 'classes', label: 'Lớp học', icon: GraduationCap },
  { id: 'insights', label: 'Thống kê & Điểm cột', icon: BarChart3 },
  { id: 'homework_check', label: 'Kiểm tra bài tập', icon: ClipboardCheck },
  { id: 'oral_ai_check', label: 'Khảo bài AI', icon: Camera },
  { id: 'exams', label: 'Đề & bài chấm', icon: BookOpen },
  { id: 'workbook_assign', label: 'Vở bài tập & Giao link', icon: BookOpenCheck },
  { id: 'reference_bank', label: 'Kho chuẩn AI', icon: BookMarked },
  { id: 'theory_review', label: 'Ôn luyện lí thuyết', icon: Layers },
  { id: 'lab_sim', label: 'Thí nghiệm & Mô phỏng', icon: FlaskConical },
  { id: 'physics_life', label: 'Vật lí & Đời sống', icon: Film },
  { id: 'student_feedback', label: 'Phản hồi & Tin nhắn HS', icon: MessageSquareHeart },
  { id: 'messages', label: 'Tin nhắn phụ huynh', icon: MessageSquare },
  { id: 'themes', label: 'Giao diện & Lễ hội', icon: Palette },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  userEmail,
  onBackHome,
  onSignOut,
  exportingBackup = false,
  onExportBackup,
  onImportBackup,
  unreadStudentFeedbackCount = 0,
  forceCleanDashboard = false,
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { effectiveTheme } = useAppTheme();

  const isCleanDark = forceCleanDashboard;
  const isChristmas = !isCleanDark && effectiveTheme === 'christmas';
  const isTet = !isCleanDark && effectiveTheme === 'tet';

  const teacherName = userEmail.split('@')[0] || 'Giáo viên';
  const teacherInitials = (userEmail ? userEmail.slice(0, 2) : 'GV').toUpperCase();

  const handleNavClick = (tab: TeacherNavTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  const renderCleanDarkContent = () => (
    <div className="flex flex-col justify-between h-full bg-[#1E2433] text-slate-100 py-5 px-3.5 select-none">
      {/* Top logo + grouped nav */}
      <div className="min-h-0 flex-1 flex flex-col">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onBackHome();
          }}
          title="Quay về cổng đăng nhập"
          className="flex items-center gap-3 px-2 pb-4 mb-3 border-b border-white/10 text-left cursor-pointer group shrink-0"
        >
          <div className="bg-white rounded-xl px-2 py-1.5 inline-flex items-center justify-center shrink-0 shadow-sm">
            <img
              src="/assets/aistudio/image_fe8d2b1f.png"
              alt="10diemly"
              className="h-7 w-auto object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold tracking-[0.09em] text-white uppercase leading-tight group-hover:text-blue-300 transition-colors">
              Cổng Giáo viên
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              Hệ thống Quản lý Vật lí
            </div>
          </div>
        </button>

        <nav className="flex-1 overflow-y-auto pr-0.5 space-y-5" aria-label="Điều hướng giáo viên">
          {DASHBOARD_NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.12em] text-slate-400/90 uppercase">
                {group.title}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium tracking-[0.01em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#2563EB] text-white font-semibold shadow-[0_6px_16px_-6px_rgba(37,99,235,0.65)]'
                        : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400'
                      }`}
                      strokeWidth={2}
                    />
                    <span className="truncate flex-1 text-left">{item.label}</span>
                    {item.id === 'student_feedback' && unreadStudentFeedbackCount > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none shrink-0 tabular-nums">
                        {unreadStudentFeedbackCount > 99 ? '99+' : unreadStudentFeedbackCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom pinned teacher card + 4 required buttons */}
      <div className="pt-3.5 mt-3 border-t border-white/10 space-y-2.5 shrink-0">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/[0.05] border border-white/10">
          <div className="w-8 h-8 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {teacherInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate" title={userEmail}>
              {teacherName}
            </div>
            <div className="text-[11px] text-slate-400 truncate">{userEmail}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {onExportBackup && (
            <button
              type="button"
              disabled={exportingBackup}
              onClick={() => {
                setMobileOpen(false);
                onExportBackup();
              }}
              title="Sao lưu toàn bộ lớp học và đề thi ra file JSON"
              className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-medium text-slate-100 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {exportingBackup ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-blue-400" />
              ) : (
                <Download className="w-3.5 h-3.5 shrink-0 text-blue-400" />
              )}
              <span>Sao lưu JSON</span>
            </button>
          )}
          {onImportBackup && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onImportBackup();
              }}
              title="Khôi phục lớp học và đề thi từ file JSON"
              className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              <span>Khôi phục JSON</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleNavClick('themes')}
            title="Cài đặt giao diện và chủ đề lễ hội"
            className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'themes'
                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/10 text-slate-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5 shrink-0 text-slate-300" />
            <span>Cài đặt</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSignOut();
            }}
            className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/25 text-[11px] font-medium text-rose-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0 text-rose-300" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    </div>
  );

  const renderSeasonalContent = () => (
    <div
      className={`relative overflow-x-clip flex flex-col justify-between h-full ${
        isTet
          ? 'tet-student-sidebar-surface text-[#FFF4DA] pt-0 pb-5 px-0'
          : 'py-5 px-4 text-[#1E1B4B]'
      }`}
    >
      {isTet && (
        <>
          <img
            src="/assets/aistudio/tet_student/sidebar_cloud_right.png"
            alt=""
            aria-hidden="true"
            className="absolute top-[28%] right-0 w-24 h-auto opacity-65 pointer-events-none select-none z-0"
          />
          <img
            src="/assets/aistudio/tet_student/sidebar_waves_bottom.png"
            alt=""
            aria-hidden="true"
            className="absolute bottom-[148px] right-0 w-24 h-auto opacity-60 pointer-events-none select-none z-0"
          />
        </>
      )}
      {isChristmas && (
        <>
          <ChristmasPineGarlandCorner
            side="left"
            className="absolute -top-1 -left-2 w-24 h-14 z-10"
          />
          <ChristmasPineGarlandCorner
            side="right"
            className="absolute -top-1 -right-2 w-24 h-14 z-10"
          />
        </>
      )}
      <div className="relative z-10 min-h-0 flex-1 flex flex-col">
        <div
          className={`flex flex-col shrink-0 ${
            isTet
              ? 'gap-0.5 px-0 mb-3 pb-2.5 border-b border-[#E8B84E]/35 items-center text-center'
              : 'gap-1.5 px-1 mb-4 pb-3.5 border-b'
          }`}
          style={
            isTet
              ? undefined
              : { borderColor: 'var(--teacher-sidebar-border)' }
          }
        >
          {isTet ? (
            <div className="w-full">
              <img
                src="/assets/aistudio/tet_student/sidebar_top_tet.png"
                alt="10điểmly Xuân Đinh Mùi 2027"
                className="w-full h-auto object-cover block"
              />
              <div className="-mt-1 text-[11px] font-extrabold tracking-[0.09em] text-[#FFF1CC] uppercase drop-shadow-[0_1px_2px_rgba(50,0,0,0.45)]">
                Cổng Giáo viên
              </div>
              <div className="text-[10px] font-medium text-[#F7D9A1]/90 truncate px-2">
                Hệ thống Quản lý Vật lí
              </div>
            </div>
          ) : (
            <>
              <div
                className="relative bg-white rounded-2xl p-2 inline-flex items-center justify-center shadow-xs w-fit border"
                style={{ borderColor: 'var(--teacher-sidebar-border)' }}
              >
                {isChristmas && (
                  <ChristmasSantaHatOverlay className="absolute -top-2.5 -left-1.5 w-7 h-6 -rotate-12 z-10" />
                )}
                <img
                  src="/assets/aistudio/image_fe8d2b1f.png"
                  alt="10diemly"
                  className="h-8 w-auto object-contain"
                />
              </div>
              <div
                className="text-[11px] font-extrabold tracking-[0.1em] px-1 uppercase"
                style={{ color: 'var(--teacher-accent-label)' }}
              >
                Cổng Giáo viên
              </div>
            </>
          )}
        </div>

        <nav className={`space-y-1 overflow-y-auto flex-1 ${isTet ? 'px-3.5 pr-3' : 'pr-0.5'}`} aria-label="Điều hướng giáo viên">
          {SEASONAL_NAV_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const sectionHeader =
              isTet && idx === 0
                ? 'QUẢN LÝ CHUNG'
                : isTet && idx === 3
                  ? 'KIỂM TRA & LUYỆN TẬP'
                  : isTet && idx === 9
                    ? 'TƯƠNG TÁC'
                    : null;

            return (
              <div key={item.id}>
                {sectionHeader && (
                  <div
                    className={`px-3 text-[9.5px] font-extrabold tracking-[0.14em] text-[#EFC877]/90 uppercase ${
                      idx === 0 ? 'pt-0.5 pb-1' : 'pt-3 pb-1'
                    }`}
                  >
                    {sectionHeader}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative overflow-visible w-full flex items-center gap-2.5 ${
                    isTet && isActive ? 'px-5 py-2.5 min-h-[42px]' : 'px-3.5 py-2.5'
                  } rounded-2xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? isTet
                        ? 'text-[#FFFDF5] drop-shadow-[0_2px_6px_rgba(30,0,0,0.45)]'
                        : isChristmas
                          ? 'overflow-visible bg-transparent text-white min-h-[42px]'
                          : 'theme-teacher-nav-active'
                      : isTet
                        ? 'text-[#FFEED0] hover:text-white hover:bg-[#FFE396]/12'
                        : 'text-[#475569] theme-teacher-nav-idle hover:text-[#1E1B4B]'
                  }`}
                >
                  {isTet && isActive && (
                    <img
                      src="/assets/aistudio/tet/nav_tab_frame.png"
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_4px_10px_rgba(40,0,0,0.4)] z-0"
                    />
                  )}
                  {isChristmas && isActive && (
                    <img
                      src="/assets/aistudio/frames/nav_active_pill.png"
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_4px_10px_rgba(185,28,28,0.28)] z-0"
                    />
                  )}
                  <Icon
                    className="relative z-10 w-4 h-4 shrink-0"
                    style={{
                      color: isActive
                        ? 'var(--teacher-nav-active-icon)'
                        : isTet
                          ? '#F5C96B'
                          : 'var(--teacher-nav-icon)',
                    }}
                    strokeWidth={2.2}
                  />
                  <span className="relative z-10 truncate flex-1 text-left">{item.label}</span>
                  {item.id === 'student_feedback' && unreadStudentFeedbackCount > 0 && (
                    <span className="relative z-10 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none shrink-0 shadow-xs">
                      {unreadStudentFeedbackCount > 99 ? '99+' : unreadStudentFeedbackCount}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </nav>
      </div>

      <div
        className={`relative z-10 pt-3 mt-2 border-t space-y-2.5 shrink-0 ${
          isTet ? 'border-[#E8B84E]/35 px-4' : 'border-[#FCD34D]/40 px-1'
        }`}
      >
        {(onExportBackup || onImportBackup) && (
          <div className="grid grid-cols-2 gap-1.5">
            {onExportBackup && (
              <button
                type="button"
                disabled={exportingBackup}
                onClick={() => {
                  setMobileOpen(false);
                  onExportBackup();
                }}
                title="Sao lưu toàn bộ lớp học và đề thi ra file JSON"
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap ${
                  isTet
                    ? 'bg-[#7A1212]/70 hover:bg-[#8E1818]/85 border-[#E6B856]/60 text-[#FFEAB5]'
                    : 'bg-[#FEF3C7] hover:bg-[#FDE68A] border-[#F59E0B]/40 text-[#78350F]'
                }`}
              >
                {exportingBackup ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>Sao lưu</span>
              </button>
            )}
            {onImportBackup && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onImportBackup();
                }}
                title="Khôi phục lớp học và đề thi từ file JSON"
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  isTet
                    ? 'bg-[#1D5A44]/75 hover:bg-[#236B52]/90 border-[#E6B856]/50 text-[#FFF3D1]'
                    : 'bg-[#EFF7F3] hover:bg-[#DCEEE5] border-[#0F4C3F]/25 text-[#0F4C3F]'
                }`}
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>Khôi phục</span>
              </button>
            )}
          </div>
        )}

        <div
          className={`relative flex items-center gap-2.5 ${
            isTet
              ? 'overflow-hidden px-2.5 py-2 rounded-2xl bg-[#FFF6E4]/95 border border-[#E5B856]/80 shadow-md'
              : isChristmas
                ? 'overflow-visible px-2.5 py-2.5 mt-1 rounded-2xl bg-gradient-to-br from-[#FFFDF9] via-[#FFF9F0] to-[#FEF3E2] border-2 border-amber-400/80 shadow-[0_8px_20px_-10px_rgba(180,83,9,0.28)]'
                : 'px-1'
          }`}
        >
          {isTet && (
            <img
              src="/assets/aistudio/tet_student/kpi_blossom_tr.png"
              alt=""
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-14 h-auto opacity-85 pointer-events-none select-none"
            />
          )}
          {isChristmas && (
            <>
              <img
                src="/assets/aistudio/frames/card_corner_left.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute -top-2 -left-2 w-16 h-auto z-20"
              />
              <img
                src="/assets/aistudio/frames/card_corner_right.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute -top-2 -right-2 w-16 h-auto z-20"
              />
            </>
          )}
          {isChristmas ? (
            <div className="relative w-11 h-11 shrink-0 flex items-center justify-center z-10">
              <img
                src="/assets/aistudio/frames/profile_avatar_frame.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 w-full h-full object-contain z-10"
              />
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#DC2626] to-[#B91C1C] flex items-center justify-center text-[10px] font-extrabold text-[#FEF08A]">
                {teacherInitials}
              </div>
            </div>
          ) : (
            <div
              className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border ${
                isTet
                  ? 'bg-gradient-to-br from-[#FBE0A0] to-[#DCA237] border-[#B47D18] text-[#5B130E]'
                  : 'bg-gradient-to-br from-amber-200 to-yellow-400 border-amber-300 text-[#78350F]'
              }`}
            >
              {teacherInitials}
            </div>
          )}
          <div className="relative z-10 min-w-0 flex-1">
            <div
              className={`text-xs font-bold truncate ${
                isTet ? 'text-[#4D120E]' : isChristmas ? 'text-[#7F1D1D]' : 'text-[#1E1B4B]'
              }`}
              title={userEmail}
            >
              {teacherName}
            </div>
            <div
              className={`text-[10px] truncate ${
                isTet ? 'text-[#7C4622]' : isChristmas ? 'text-[#15803D]' : 'text-slate-500'
              }`}
            >
              {userEmail}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onBackHome();
          }}
          className={`w-full flex items-center gap-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isTet ? 'text-[#FFE9BE] hover:text-white' : 'text-slate-600 hover:text-[#B45309]'
          }`}
        >
          <ArrowLeft
            className={`w-4 h-4 shrink-0 ${isTet ? 'text-[#F6CE70]' : 'text-[#D97706]'}`}
            strokeWidth={2}
          />
          <span>Cổng đăng nhập</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onSignOut();
          }}
          className={`w-full flex items-center gap-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isTet ? 'text-[#FFD6C6] hover:text-white' : 'text-slate-600 hover:text-rose-700'
          }`}
        >
          <LogOut
            className={`w-4 h-4 shrink-0 ${isTet ? 'text-[#F3B199]' : 'text-slate-400'}`}
            strokeWidth={2}
          />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  const body = isCleanDark ? renderCleanDarkContent() : renderSeasonalContent();

  return (
    <>
      {/* Mobile compact header */}
      <div
        className={`lg:hidden relative overflow-hidden flex items-center justify-between px-4 py-3 border-b sticky top-0 z-30 shadow-2xs ${
          isCleanDark
            ? 'bg-[#1E2433] border-white/10 text-white'
            : isTet
              ? 'tet-student-sidebar-surface text-[#FFE6A3]'
              : 'theme-teacher-sidebar text-[#1E1B4B]'
        }`}
      >
        <div className="relative z-10 flex items-center gap-2.5">
          {isTet ? (
            <img
              src="/assets/aistudio/tet_student/logo_tet_compact.png"
              alt="10điểmly Xuân Đinh Mùi 2027"
              className="h-9 w-auto object-contain rounded-lg block"
            />
          ) : (
            <div className="relative bg-white rounded-xl px-2 py-1 inline-flex items-center border border-slate-200/80">
              {isChristmas && (
                <ChristmasSantaHatOverlay className="absolute -top-2 -left-1.5 w-6 h-5 -rotate-12 z-10" />
              )}
              <img
                src="/assets/aistudio/image_fe8d2b1f.png"
                alt="10diemly"
                className="h-7 w-auto object-contain"
              />
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className={`relative z-10 p-2 rounded-xl cursor-pointer ${
            isCleanDark
              ? 'text-slate-100 hover:bg-white/10'
              : isTet
                ? 'text-[#FFE6A3] hover:bg-white/10'
                : 'text-[#78350F] hover:bg-[#FEF3C7]'
          }`}
          aria-label="Mở menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className={`w-[268px] border-r h-full shadow-2xl ${
              isCleanDark ? 'bg-[#1E2433] border-white/10' : 'theme-teacher-sidebar'
            }`}
          >
            {body}
          </div>
          <button
            type="button"
            aria-label="Đóng menu"
            className="flex-1 bg-black/45"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block w-[264px] shrink-0 border-r min-h-screen sticky top-0 h-screen overflow-hidden ${
          isCleanDark
            ? 'bg-[#1E2433] border-slate-800 shadow-[4px_0_24px_rgba(15,23,42,0.16)]'
            : 'theme-teacher-sidebar shadow-[4px_0_24px_rgba(15,23,42,0.12)]'
        }`}
      >
        {body}
      </aside>
    </>
  );
}
