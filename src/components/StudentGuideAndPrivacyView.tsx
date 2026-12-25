import {
  AlertTriangle,
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  EyeOff,
  FileCheck2,
  HelpCircle,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import type { StudentJournalEntry } from '../types';
import {
  inspectOnDeviceStudentData,
  maskStudentCode,
  maskStudentDisplayName,
  saveStudentPrivacySettings,
  wipeStudentLocalData,
  type StudentPrivacySettings,
} from '../utils/studentPrivacy';

interface StudentGuideAndPrivacyViewProps {
  studentName: string;
  className: string;
  studentCode?: string;
  journalEntries: StudentJournalEntry[];
  privacySettings: StudentPrivacySettings;
  onUpdatePrivacySettings: (next: StudentPrivacySettings) => void;
  onAfterLocalWipe: () => void;
  onGoToExamRoom: () => void;
  onGoToProgress: () => void;
}

export function StudentGuideAndPrivacyView({
  studentName,
  className,
  studentCode,
  journalEntries,
  privacySettings,
  onUpdatePrivacySettings,
  onAfterLocalWipe,
  onGoToExamRoom,
  onGoToProgress,
}: StudentGuideAndPrivacyViewProps) {
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wipeNotice, setWipeNotice] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState(() => inspectOnDeviceStudentData());
  const {
    settings: themeSettings,
    effectiveTheme,
    localParticlesMuted,
    setLocalParticlesMuted,
  } = useAppTheme();
  const blossomEffectEnabled = !localParticlesMuted;

  const shownName = privacySettings.maskIdentityOnScreen
    ? maskStudentDisplayName(studentName, true)
    : studentName.trim() || 'Học sinh';
  const shownCode = studentCode
    ? privacySettings.maskIdentityOnScreen
      ? maskStudentCode(studentCode, true)
      : studentCode
    : '';

  const toggleSetting = (key: keyof StudentPrivacySettings) => {
    const next: StudentPrivacySettings = {
      ...privacySettings,
      [key]: !privacySettings[key],
    };
    saveStudentPrivacySettings(next);
    onUpdatePrivacySettings(next);
  };

  const handleDownloadPersonalData = () => {
    const exportObj = {
      exportedAt: new Date().toISOString(),
      studentProfile: {
        studentName: studentName.trim() || '',
        className: className.trim() || '',
        studentCode: studentCode || '',
      },
      privacySettings,
      attemptCount: journalEntries.length,
      journalEntries,
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `du_lieu_hoc_tap_${(studentCode || 'hoc_sinh').replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleWipeAllLocal = () => {
    const removedCount = wipeStudentLocalData();
    setConfirmWipe(false);
    setStorageInfo(inspectOnDeviceStudentData());
    setWipeNotice(
      `Đã xoá sạch ${removedCount} mục dữ liệu học tập, hồ sơ và lịch sử lưu tạm trên trình duyệt này.`
    );
    onAfterLocalWipe();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Banner */}
      <section className="bg-white border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#6D28D9] flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-[#FF7A00]" />
              <span>Trung tâm Trợ giúp &amp; Bảo vệ dữ liệu cá nhân</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B]">
              Hướng dẫn sử dụng &amp; Quyền riêng tư
            </h1>
            <p className="text-sm text-[#475569] max-w-2xl">
              Nắm rõ từng bước vào phòng thi, cách tính điểm chuẩn xác theo từng dạng câu hỏi và chủ động quản lý dữ liệu cá nhân của bạn trên thiết bị.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoToExamRoom}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-bold hover:opacity-95 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-200" />
              <span>Vào phòng thi</span>
            </button>
            <button
              type="button"
              onClick={onGoToProgress}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#4338CA] hover:bg-indigo-100 whitespace-nowrap cursor-pointer"
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Xem lịch sử làm bài ({journalEntries.length})</span>
            </button>
          </div>
        </div>
      </section>

      {/* Section 1: Quick Student Walkthrough */}
      <section className="bg-white border border-indigo-100 rounded-3xl p-6 space-y-5 shadow-2xs">
        <div>
          <h2 className="text-lg font-extrabold text-[#1E1B4B]">
            1. Hướng dẫn từng bước làm bài &amp; ôn tập hiệu quả
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Áp dụng cho cả bài kiểm tra chính thức của thầy cô và các lượt tự luyện tập trên thiết bị.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="p-4 rounded-2xl bg-[#F5F7FF] border border-indigo-100 space-y-1.5">
            <div className="font-extrabold text-[#4338CA] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Bước 1 — Vào lớp &amp; Chọn đề thi</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Vào mục <strong>Phòng thi</strong>, nhập mã lớp do thầy cô cung cấp và bấm chọn đúng tên của bạn (hoặc dùng mã học sinh riêng). Nếu đề có cài đặt đảo câu hỏi và đảo đáp án, hệ thống vẫn đối chiếu điểm chuẩn xác hoàn toàn.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F5F7FF] border border-indigo-100 space-y-1.5">
            <div className="font-extrabold text-[#4338CA] flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-[#7C3AED] shrink-0" />
              <span>Bước 2 — Quy tắc chấm từng dạng câu hỏi</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              <strong>Trắc nghiệm:</strong> 100% điểm khi chọn đúng. <strong>Đúng/Sai:</strong> đúng 1 ý được 10%, 2 ý 25%, 3 ý 50%, cả 4 ý 100%. <strong>Trả lời ngắn &amp; Điền khuyết:</strong> tự động nhận cả dấu chấm và dấu phẩy thập phân. <strong>Tự luận:</strong> AI đánh giá cả lập luận, trình bày, diễn đạt và đơn vị.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FEF3C7]/60 border border-amber-200 space-y-1.5">
            <div className="font-extrabold text-[#9A3412] flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>Bước 3 — Chụp ảnh bài làm Tự luận</span>
            </div>
            <p className="text-slate-700 leading-relaxed">
              Khi đề có 2 câu tự luận liên tiếp, bạn chỉ cần chụp <strong>1 ảnh chung rõ nét</strong> (đánh dấu rõ Câu ... trên giấy). Lúc bấm mở máy ảnh hoặc chọn ảnh trên điện thoại, hệ thống tạm miễn trừ cảnh báo rời màn hình để bạn thao tác thoải mái.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-1.5">
            <div className="font-extrabold text-emerald-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Bước 4 — Xem lại câu sai &amp; Luyện lại ngay</span>
            </div>
            <p className="text-slate-700 leading-relaxed">
              Sau khi nộp bài, hãy xem phân tích theo chuyên đề và mức độ nhận thức, dùng nút <strong>Luyện lại câu sai</strong> hoặc <strong>Làm câu tương tự AI</strong> để củng cố phần kiến thức bị hổng mà không bị áp lực so sánh.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Personal Data Protection & Device Privacy */}
      <section className="bg-white border border-indigo-100 rounded-3xl p-6 space-y-5 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#1E1B4B] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>2. Bảo vệ dữ liệu cá nhân &amp; Quyền riêng tư</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Minh bạch về nơi lưu trữ thông tin của bạn và công cụ kiểm soát trực tiếp trên trình duyệt này.
            </p>
          </div>

          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            Hồ sơ hiển thị: <strong className="text-[#1E1B4B]">{shownName}</strong>
            {shownCode ? ` · Mã ${shownCode}` : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl border border-indigo-100 bg-[#FAFBFD] space-y-2">
            <div className="font-bold text-[#1E1B4B] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#4F46E5]" />
              <span>Dữ liệu được lưu ở đâu?</span>
            </div>
            <ul className="space-y-1.5 text-slate-600 leading-relaxed">
              <li>
                • <strong>Bài thi đã nộp cho giáo viên:</strong> Chỉ lưu Họ tên, Lớp, Mã học sinh (nếu dùng) và bài làm của bạn trên cơ sở dữ liệu lớp học của giáo viên chấm điểm — học sinh khác không xem được điểm của bạn.
              </li>
              <li>
                • <strong>Nhật ký tiến bộ &amp; Chuỗi học tập:</strong> Được lưu cục bộ trên trình duyệt hiện tại ({storageInfo.totalKeys} mục, {storageInfo.journalBuckets} sổ lịch sử) để vẽ biểu đồ tiến bộ mà không cần đăng nhập phức tạp.
              </li>
              <li>
                • <strong>Ảnh chụp tự luận:</strong> Được nén gọn tự động trên máy trước khi gửi chấm, không dùng vào mục đích quảng cáo.
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl border border-indigo-100 bg-[#FAFBFD] space-y-3">
            <div className="font-bold text-[#1E1B4B] flex items-center gap-1.5">
              <EyeOff className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Tuỳ chọn bảo vệ tức thì trên thiết bị</span>
            </div>

            <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-indigo-100 cursor-pointer">
              <input
                type="checkbox"
                checked={privacySettings.maskIdentityOnScreen}
                onChange={() => toggleSetting('maskIdentityOnScreen')}
                className="mt-0.5 accent-[#4F46E5]"
              />
              <div>
                <div className="font-bold text-[#1E1B4B]">
                  Che tên &amp; mã học sinh trên màn hình
                </div>
                <div className="text-[11px] text-slate-500">
                  Hữu ích khi chụp ảnh màn hình kết quả hoặc ngồi học ở nơi công cộng (tên hiển thị dạng viết tắt che ký tự).
                </div>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-indigo-100 cursor-pointer">
              <input
                type="checkbox"
                checked={privacySettings.sharedDeviceMode}
                onChange={() => toggleSetting('sharedDeviceMode')}
                className="mt-0.5 accent-[#4F46E5]"
              />
              <div>
                <div className="font-bold text-[#1E1B4B]">
                  Chế độ máy dùng chung (phòng tin học / mượn máy)
                </div>
                <div className="text-[11px] text-slate-500">
                  Không lưu bản sao lịch sử làm bài và ghi chú cá nhân vào bộ nhớ trình duyệt này sau khi nộp bài.
                </div>
              </div>
            </label>

            <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-indigo-100">
              <div className="min-w-0">
                <div className="font-bold text-[#1E1B4B] flex items-center gap-1.5">
                  <span aria-hidden="true">🌸</span>
                  <span>Hiệu ứng hoa nở</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {themeSettings.particlesEnabled
                    ? effectiveTheme === 'tet'
                      ? 'Hoa đào & hoa mai nở bay theo con trỏ chuột và nở nhẹ ở góc viền (không rơi liên tục).'
                      : 'Tự động kích hoạt khi lớp chuyển sang chủ đề Tết (tôn trọng Giảm chuyển động của thiết bị).'
                    : 'Giáo viên đang tạm tắt hiệu ứng theo mùa cho toàn lớp.'}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={blossomEffectEnabled}
                aria-label="Hiệu ứng hoa nở"
                onClick={() => setLocalParticlesMuted(blossomEffectEnabled)}
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full border text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                  blossomEffectEnabled
                    ? 'bg-[#FDF8EE] border-[#E5B84B] text-[#9B1C1C]'
                    : 'bg-slate-100 border-slate-200 text-slate-600'
                }`}
              >
                <span>{blossomEffectEnabled ? 'Bật' : 'Tắt'}</span>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                    blossomEffectEnabled ? 'bg-[#9B1C1C]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      blossomEffectEnabled ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Actions: Export personal data + Clear on-device history */}
        <div className="pt-2 border-t border-indigo-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPersonalData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#4338CA] hover:bg-indigo-100 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải về dữ liệu cá nhân (.json)</span>
            </button>
          </div>

          {!confirmWipe ? (
            <button
              type="button"
              onClick={() => {
                setConfirmWipe(true);
                setWipeNotice(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2] whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xoá dữ liệu cá nhân lưu trên máy</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs">
              <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0" />
              <span className="font-semibold text-[#991B1B]">
                Xoá toàn bộ lịch sử &amp; bộ nhớ tạm trên trình duyệt này?
              </span>
              <button
                type="button"
                onClick={handleWipeAllLocal}
                className="px-3 py-1 rounded-lg bg-[#B91C1C] text-white font-bold hover:bg-[#991B1B] cursor-pointer"
              >
                Xác nhận xoá
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="px-2.5 py-1 rounded-lg border border-[#FECACA] bg-white text-[#991B1B] font-semibold cursor-pointer"
              >
                Huỷ
              </button>
            </div>
          )}
        </div>

        {wipeNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
            {wipeNotice}
          </div>
        )}
      </section>
    </div>
  );
}
