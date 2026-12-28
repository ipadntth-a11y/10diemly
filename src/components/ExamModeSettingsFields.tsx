import { BookOpen, CheckCircle2, Lock, Settings2 } from 'lucide-react';
import type { ExamOpenMode } from '../utils/examMode';

interface ExamModeSettingsFieldsProps {
  openMode: ExamOpenMode;
  onChangeOpenMode: (mode: ExamOpenMode) => void;
  maxAttempts: string;
  onChangeMaxAttempts: (val: string) => void;
  deadlineAt: string;
  onChangeDeadlineAt: (val: string) => void;
  compact?: boolean;
}

const MODE_OPTIONS: {
  id: ExamOpenMode;
  label: string;
  desc: string;
  activeClass: string;
  icon: typeof CheckCircle2;
}[] = [
  {
    id: 'exam_and_practice',
    label: 'Kiểm tra & Luyện tập',
    desc: 'HS được làm bài tính điểm và ôn luyện tự do.',
    activeClass: 'border-[#0F4C3F] bg-[#EFF7F3] text-[#0F4C3F]',
    icon: CheckCircle2,
  },
  {
    id: 'practice_only',
    label: 'Chỉ mở Luyện tập',
    desc: 'Khóa tính điểm KT, HS chỉ mở để luyện tập.',
    activeClass: 'border-[#C89B2B] bg-[#FDF8EB] text-[#8A630D]',
    icon: BookOpen,
  },
  {
    id: 'draft',
    label: 'Đóng / Bản nháp',
    desc: 'Tạm đóng chế độ Kiểm tra chính thức.',
    activeClass: 'border-[#B91C1C]/50 bg-[#FEF2F2] text-[#B91C1C]',
    icon: Lock,
  },
];

const ATTEMPT_PRESETS: { label: string; value: string }[] = [
  { label: '1 lượt', value: '1' },
  { label: '2 lượt', value: '2' },
  { label: '3 lượt', value: '3' },
  { label: 'Không giới hạn', value: '' },
];

export function ExamModeSettingsFields({
  openMode,
  onChangeOpenMode,
  maxAttempts,
  onChangeMaxAttempts,
  deadlineAt,
  onChangeDeadlineAt,
  compact = false,
}: ExamModeSettingsFieldsProps) {
  return (
    <div
      className={`rounded-xl border border-[#DAE5E0] bg-[#F8FAF9] space-y-3 ${
        compact ? 'p-3' : 'p-3.5'
      }`}
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0D221D]">
        <Settings2 className="w-3.5 h-3.5 text-[#0F4C3F] shrink-0" />
        <span>Chế độ mở đề &amp; Số lượt tối đa</span>
      </div>

      {/* 3-way open mode selector */}
      <div className={`grid gap-2 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'}`}>
        {MODE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = openMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeOpenMode(opt.id)}
              className={`text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                active
                  ? `${opt.activeClass} ring-1 ring-current/20`
                  : 'border-[#CEDCD6] bg-white text-[#3A524A] hover:bg-[#EFF7F3]/50'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold">
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{opt.label}</span>
              </div>
              <p className="text-[10.5px] leading-snug mt-0.5 opacity-85">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Max attempts + deadline */}
      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold text-[#3A524A]">
            Số lượt làm Kiểm tra tối đa
          </label>
          <div className="flex flex-wrap items-center gap-1">
            {ATTEMPT_PRESETS.map((preset) => {
              const selected = maxAttempts.trim() === preset.value;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChangeMaxAttempts(preset.value)}
                  className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#0F4C3F] bg-[#0F4C3F] text-white'
                      : 'border-[#CEDCD6] bg-white text-[#3A524A] hover:border-[#0F4C3F]/50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <input
            type="number"
            min={1}
            max={99}
            step={1}
            value={maxAttempts}
            onChange={(e) => onChangeMaxAttempts(e.target.value)}
            placeholder="Để trống = không giới hạn (1–99)"
            className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs text-[#0D221D] tabular-nums focus:outline-none focus:border-[#0F4C3F]"
          />
          <p className="text-[10px] text-[#597169] leading-snug">
            Chỉ giới hạn lượt ở chế độ Kiểm tra tính điểm; Luyện tập luôn không giới hạn.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold text-[#3A524A]">
            Hạn nộp Kiểm tra chính thức (giờ VN)
          </label>
          <input
            type="datetime-local"
            value={deadlineAt}
            onChange={(e) => onChangeDeadlineAt(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
          />
          {deadlineAt ? (
            <button
              type="button"
              onClick={() => onChangeDeadlineAt('')}
              className="text-[10.5px] font-medium text-[#B45309] hover:underline cursor-pointer"
            >
              Xóa hạn nộp (mở không giới hạn thời gian)
            </button>
          ) : (
            <p className="text-[10px] text-[#597169] leading-snug">
              Để trống nếu không đặt hạn nộp bài.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
