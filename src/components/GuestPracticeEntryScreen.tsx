import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Gamepad2,
  HardDrive,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import { saveGuestProfile, type GuestProfile } from '../utils/guestMode';

interface GuestPracticeEntryScreenProps {
  initialProfile?: GuestProfile | null;
  onEnter: (profile: GuestProfile) => void;
  onBackToPortal: () => void;
}

export function GuestPracticeEntryScreen({
  initialProfile = null,
  onEnter,
  onBackToPortal,
}: GuestPracticeEntryScreenProps) {
  const { effectiveTheme } = useAppTheme();
  const [name, setName] = useState(
    initialProfile?.name &&
      initialProfile.name !== 'Học viên tự do' &&
      initialProfile.name !== 'Khách Vật lí'
      ? initialProfile.name
      : ''
  );
  const [classOrSchool, setClassOrSchool] = useState(
    initialProfile?.classOrSchool && initialProfile.classOrSchool !== 'Tự do'
      ? initialProfile.classOrSchool
      : ''
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const profile = saveGuestProfile({
      name: name.trim() || 'Học viên tự do',
      classOrSchool: classOrSchool.trim() || 'Tự do',
    });
    onEnter(profile);
  };

  const handleQuickEnter = () => {
    const profile = saveGuestProfile({
      name: name.trim() || 'Học viên tự do',
      classOrSchool: classOrSchool.trim() || 'Tự do',
    });
    onEnter(profile);
  };

  return (
    <div className="min-h-screen theme-app-bg flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-indigo-50 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Cổng đăng nhập lớp</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-[11px] font-extrabold text-teal-800">
            <UserRound className="w-3.5 h-3.5" />
            <span>Chế độ Khách</span>
          </span>
        </div>

        <div className="bg-white border-2 border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-[0_18px_40px_-18px_rgba(79,70,229,0.22)] space-y-6">
          <div className="text-center space-y-2.5">
            <img
              src={
                effectiveTheme === 'tet'
                  ? '/assets/aistudio/tet_student/logo_tet_compact.png'
                  : '/assets/aistudio/image_fe8d2b1f.png'
              }
              alt="10diemly"
              className="h-12 w-auto mx-auto object-contain rounded-xl"
            />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-[#5B21B6] text-[11px] font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
              <span>Chế độ Luyện tập tự do (Khách)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] leading-tight">
              Vào ôn tập Vật lí ngay
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
              Không cần Mã học sinh hay mật khẩu PIN. Nhập nhanh tên gọi để cá nhân hóa tiến độ ôn tập ngay trên thiết bị này.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="guest-name-input"
                className="block text-xs font-extrabold text-[#1E1B4B]"
              >
                Họ tên (hoặc tên gọi) <span className="text-slate-400 font-semibold">(không bắt buộc)</span>
              </label>
              <input
                id="guest-name-input"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Minh Anh (để trống sẽ dùng 'Học viên tự do')"
                className="w-full px-4 py-3 rounded-xl border border-indigo-200 bg-[#F8FAFC] text-sm font-semibold text-[#1E1B4B] placeholder:text-slate-400 focus:outline-none focus:border-[#6D28D9] focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="guest-class-input"
                className="block text-xs font-extrabold text-[#1E1B4B]"
              >
                Lớp / Trường <span className="text-slate-400 font-semibold">(không bắt buộc)</span>
              </label>
              <input
                id="guest-class-input"
                type="text"
                maxLength={80}
                value={classOrSchool}
                onChange={(e) => setClassOrSchool(e.target.value)}
                placeholder="VD: 12A1 - THPT Nguyễn Du"
                className="w-full px-4 py-3 rounded-xl border border-indigo-200 bg-[#F8FAFC] text-sm font-semibold text-[#1E1B4B] placeholder:text-slate-400 focus:outline-none focus:border-[#6D28D9] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-sm sm:text-base font-extrabold shadow-[0_10px_24px_-6px_rgba(255,85,0,0.45)] cursor-pointer transition-all"
            >
              <span>Vào luyện tập ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleQuickEnter}
              className="w-full text-center text-xs font-bold text-[#4F46E5] hover:underline cursor-pointer"
            >
              Bỏ qua nhập tên và vào thẳng kho đề
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-indigo-100 text-[11px]">
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-teal-50/70 text-teal-900">
              <HardDrive className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold">Lưu trên máy</div>
                <div className="text-teal-800/80">XP, Streak &amp; câu sai chỉ lưu tại trình duyệt này.</div>
              </div>
            </div>
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-indigo-50/70 text-indigo-900">
              <Gamepad2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold">Đầy đủ Game Mode</div>
                <div className="text-indigo-800/80">Combo Tốc độ, 3 Tim, Đường đua &amp; Cổ điển.</div>
              </div>
            </div>
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50/70 text-amber-900">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold">Không ảnh hưởng lớp</div>
                <div className="text-amber-800/80">Không ghi Firestore, không vào Bảng thi đua lớp.</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <BookOpen className="w-3.5 h-3.5 text-slate-400" />
            <span>Hỗ trợ Trắc nghiệm, Đúng–Sai, Điền số và xem lời giải mẫu có sẵn.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
