import {
  ArrowLeft,
  BarChart3,
  BookMarked,
  BookOpen,
  Camera,
  ClipboardCheck,
  Download,
  FlaskConical,
  GraduationCap,
  Layers,
  LayoutGrid,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { TeacherNavTab } from '../types';

interface SidebarProps {
  activeTab: TeacherNavTab;
  onSelectTab: (tab: TeacherNavTab) => void;
  userEmail: string;
  onBackHome: () => void;
  onSignOut: () => void;
  exportingBackup?: boolean;
  onExportBackup?: () => void;
  onImportBackup?: () => void;
}

const NAV_ITEMS: { id: TeacherNavTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutGrid },
  { id: 'classes', label: 'Lớp học', icon: GraduationCap },
  { id: 'insights', label: 'Thống kê & Điểm cột', icon: BarChart3 },
  { id: 'homework_check', label: 'Kiểm tra bài tập', icon: ClipboardCheck },
  { id: 'oral_ai_check', label: 'Khảo bài AI', icon: Camera },
  { id: 'exams', label: 'Đề & bài chấm', icon: BookOpen },
  { id: 'reference_bank', label: 'Kho chuẩn AI', icon: BookMarked },
  { id: 'theory_review', label: 'Ôn luyện lí thuyết', icon: Layers },
  { id: 'lab_sim', label: 'Thí nghiệm & Mô phỏng', icon: FlaskConical },
  { id: 'messages', label: 'Tin nhắn phụ huynh', icon: MessageSquare },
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
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex flex-col justify-between h-full py-5 px-4 text-[#1E1B4B]">
      <div className="min-h-0 flex-1 flex flex-col">
        <div className="flex flex-col gap-1.5 px-1 mb-5 pb-4 border-b border-[#FCD34D]/40 shrink-0">
          <div className="bg-white rounded-2xl p-2 inline-flex items-center justify-center shadow-xs w-fit border border-[#FDE68A]">
            <img
              src="/assets/aistudio/image_fe8d2b1f.png"
              alt="10diemly"
              className="h-8 w-auto object-contain"
            />
          </div>
          <div className="text-[11px] font-extrabold tracking-[0.1em] text-[#B45309] px-1 uppercase">
            Cổng Giáo viên
          </div>
        </div>

        <nav className="space-y-1 overflow-y-auto pr-0.5 flex-1" aria-label="Điều hướng giáo viên">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#FDE68A] to-[#FBBF24] text-[#451A03] shadow-[0_4px_12px_rgba(251,191,36,0.35)] ring-1 ring-[#D97706]/40'
                    : 'text-[#475569] hover:bg-[#FEF3C7]/60 hover:text-[#1E1B4B]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#92400E]' : 'text-[#D97706]'}`}
                  strokeWidth={2.2}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-3.5 mt-2 border-t border-[#FCD34D]/40 space-y-2.5 px-1 shrink-0">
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
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F59E0B]/40 text-[11px] font-bold text-[#78350F] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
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
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#EFF7F3] hover:bg-[#DCEEE5] border border-[#0F4C3F]/25 text-[11px] font-bold text-[#0F4C3F] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>Khôi phục</span>
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-2.5 px-1">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-200 to-yellow-400 border border-amber-300 flex items-center justify-center text-xs font-extrabold text-[#78350F] shrink-0">
            {userEmail ? userEmail.slice(0, 2).toUpperCase() : 'GV'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-[#1E1B4B] truncate" title={userEmail}>
              {userEmail.split('@')[0]}
            </div>
            <div className="text-[10px] text-slate-500 truncate">{userEmail}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onBackHome();
          }}
          className="w-full flex items-center gap-2 py-1 text-xs font-semibold text-slate-600 hover:text-[#B45309] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0 text-[#D97706]" strokeWidth={2} />
          <span>Cổng đăng nhập</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onSignOut();
          }}
          className="w-full flex items-center gap-2 py-1 text-xs font-semibold text-slate-600 hover:text-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0 text-slate-400" strokeWidth={2} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile compact header */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#FFFDF7] border-b border-[#FDE68A] sticky top-0 z-30 text-[#1E1B4B] shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="bg-white rounded-xl px-2 py-1 inline-flex items-center border border-amber-200">
            <img
              src="/assets/aistudio/image_fe8d2b1f.png"
              alt="10diemly"
              className="h-7 w-auto object-contain"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="p-2 rounded-xl text-[#78350F] hover:bg-[#FEF3C7] cursor-pointer"
          aria-label="Mở menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="w-64 bg-[#FFFDF7] border-r border-[#FDE68A] h-full shadow-2xl">
            {navContent}
          </div>
          <button
            type="button"
            aria-label="Đóng menu"
            className="flex-1 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#FFFDF7] border-r border-[#FDE68A] min-h-screen sticky top-0 h-screen shadow-[4px_0_24px_rgba(251,191,36,0.08)]">
        {navContent}
      </aside>
    </>
  );
}
