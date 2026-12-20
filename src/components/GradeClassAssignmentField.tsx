import { AlertTriangle, Check, Layers } from 'lucide-react';
import type { Classroom } from '../types';
import {
  formatGradeLabel,
  GRADE_LEVEL_OPTIONS,
  inferClassGrade,
  type GradeKey,
} from '../utils/examAssignment';

interface GradeClassAssignmentFieldProps {
  gradeKey: GradeKey | '';
  onChangeGrade: (next: GradeKey | '') => void;
  classes: Classroom[];
  selectedClassIds: string[];
  onChangeClassIds: (next: string[]) => void;
  titlePrefix?: string;
  compact?: boolean;
}

export function GradeClassAssignmentField({
  gradeKey,
  onChangeGrade,
  classes,
  selectedClassIds,
  onChangeClassIds,
  titlePrefix = 'Phân loại & giao đề',
  compact = false,
}: GradeClassAssignmentFieldProps) {
  const classesByGrade = {
    '10': classes.filter((c) => inferClassGrade(c) === '10'),
    '11': classes.filter((c) => inferClassGrade(c) === '11'),
    '12': classes.filter((c) => inferClassGrade(c) === '12'),
    other: classes.filter((c) => inferClassGrade(c) === null),
  };

  const selectedSet = new Set(selectedClassIds);
  const mismatchedClasses = gradeKey
    ? classes.filter((c) => {
        if (!selectedSet.has(c.id)) return false;
        const cg = inferClassGrade(c);
        return cg !== null && cg !== gradeKey;
      })
    : [];

  const handleAssignWholeGrade = (targetGrade: GradeKey) => {
    const gradeClassIds = classesByGrade[targetGrade].map((c) => c.id);
    onChangeGrade(targetGrade);
    if (gradeClassIds.length === 0) return;
    const allAlreadySelected = gradeClassIds.every((id) => selectedSet.has(id));
    if (allAlreadySelected && selectedClassIds.length === gradeClassIds.length) {
      onChangeClassIds([]);
    } else {
      onChangeClassIds(gradeClassIds);
    }
  };

  const toggleClassId = (cls: Classroom) => {
    const exists = selectedSet.has(cls.id);
    const next = exists
      ? selectedClassIds.filter((id) => id !== cls.id)
      : [...selectedClassIds, cls.id];
    onChangeClassIds(next);

    // If teacher has not chosen a grade yet and picks a class, infer grade automatically
    if (!exists && !gradeKey) {
      const inferred = inferClassGrade(cls);
      if (inferred) onChangeGrade(inferred);
    }
  };

  const orderedClasses = gradeKey
    ? [
        ...classesByGrade[gradeKey],
        ...classes.filter((c) => inferClassGrade(c) !== gradeKey),
      ]
    : classes;

  return (
    <div
      className={`${
        compact ? 'p-3 space-y-2.5 bg-white' : 'p-3.5 space-y-3 bg-[#F8FAF9]'
      } rounded-xl border border-[#DAE5E0]`}
    >
      {/* Row 1: Grade level classification */}
      <div
        className={
          compact
            ? 'space-y-2'
            : 'flex flex-wrap items-center justify-between gap-2'
        }
      >
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D221D]">
          <Layers className="w-3.5 h-3.5 text-[#0F4C3F] shrink-0" />
          <span>{titlePrefix} theo Khối lớp:</span>
        </div>

        <div
          className={
            compact
              ? 'grid grid-cols-3 gap-1.5'
              : 'flex flex-wrap items-center gap-1.5'
          }
        >
          {GRADE_LEVEL_OPTIONS.map((opt) => {
            const active = gradeKey === opt.key;
            const clsCount = classesByGrade[opt.key].length;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onChangeGrade(active ? '' : opt.key)}
                className={`${
                  compact ? 'px-1.5 py-1.5 text-[11px] text-center leading-tight' : 'px-3 py-1.5 text-xs'
                } rounded-lg font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F4C3F] text-white border-[#0F4C3F]'
                    : 'bg-white text-[#3A524A] border-[#CEDCD6] hover:border-[#0F4C3F]'
                }`}
              >
                {compact ? (
                  <>
                    <div className="whitespace-nowrap">{opt.label}</div>
                    {clsCount > 0 && (
                      <div className={`text-[10px] font-medium ${active ? 'text-white/80' : 'text-[#597169]'}`}>
                        {clsCount} lớp
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {opt.label}
                    {clsCount > 0 ? ` (${clsCount} lớp)` : ''}
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Assign by grade or specific classes */}
      <div className="pt-2.5 border-t border-[#E6EEEA] space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`${
              compact ? 'w-full text-[11px] mb-0.5' : 'text-[11px] mr-1'
            } font-semibold text-[#4A615A]`}
          >
            Giao cho lớp (chỉ lớp được chọn mới thấy đề):
          </span>
          <button
            type="button"
            onClick={() => onChangeClassIds([])}
            className={`${
              compact ? 'w-full text-center px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs'
            } rounded-lg font-semibold border transition-colors cursor-pointer ${
              selectedClassIds.length === 0
                ? 'bg-[#FDF8EB] text-[#8A630D] border-[#C89B2B]'
                : 'bg-white text-[#4A615A] border-[#CEDCD6] hover:border-[#0F4C3F]'
            }`}
          >
            Chưa giao lớp (Lưu kho)
          </button>

          {GRADE_LEVEL_OPTIONS.map((opt) => {
            const group = classesByGrade[opt.key];
            if (group.length === 0) return null;
            const isExactWholeGrade =
              group.length > 0 &&
              selectedClassIds.length === group.length &&
              group.every((c) => selectedSet.has(c.id));
            return (
              <button
                key={`whole_${opt.key}`}
                type="button"
                onClick={() => handleAssignWholeGrade(opt.key)}
                className={`${
                  compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs'
                } rounded-lg font-semibold border transition-colors cursor-pointer ${
                  isExactWholeGrade
                    ? 'bg-[#0F4C3F] text-white border-[#0F4C3F]'
                    : 'bg-white text-[#0F4C3F] border-[#B5CEC3] hover:bg-[#EFF7F3]'
                }`}
              >
                Chọn cả {opt.label} ({group.length})
              </button>
            );
          })}
        </div>

        {orderedClasses.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {orderedClasses.map((cls) => {
              const checked = selectedSet.has(cls.id);
              const clsGrade = inferClassGrade(cls);
              const isDifferentGrade =
                Boolean(gradeKey) && clsGrade !== null && clsGrade !== gradeKey;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => toggleClassId(cls)}
                  className={`inline-flex items-center gap-1 ${
                    compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs gap-1.5'
                  } rounded-lg font-medium border transition-colors cursor-pointer ${
                    checked
                      ? isDifferentGrade
                        ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5] font-semibold'
                        : 'bg-[#FDF8EB] text-[#8A630D] border-[#C89B2B] font-semibold'
                      : isDifferentGrade
                        ? 'bg-white/60 text-[#698078] border-[#E2EBE7] hover:border-[#CEDCD6]'
                        : 'bg-white text-[#0D221D] border-[#CEDCD6] hover:border-[#0F4C3F]'
                  }`}
                >
                  {checked && <Check className="w-3 h-3 shrink-0" />}
                  <span>Lớp {cls.name}</span>
                  <span className="text-[10px] font-mono opacity-75">
                    ({clsGrade ? `K${clsGrade}` : cls.joinCode})
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="text-[11px] text-[#597169]">
            Chưa có lớp nào trong mục Lớp &amp; học sinh để chọn giao đề.
          </div>
        )}

        {selectedClassIds.length === 0 && (
          <p className="text-[11px] text-[#8A630D] leading-snug">
            Đang ở trạng thái <strong>Chưa giao lớp</strong>: đề chỉ lưu trong ngân hàng đề của giáo viên, học sinh sẽ chưa nhìn thấy ở phòng thi cho đến khi được giao cho lớp.
          </p>
        )}

        {mismatchedClasses.length > 0 && gradeKey && (
          <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[11px] text-[#B91C1C] flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Cảnh báo nhầm khối: Đề đang phân loại là{' '}
              <strong>{formatGradeLabel(gradeKey)}</strong> nhưng bạn đang chọn giao cho{' '}
              <strong>
                {mismatchedClasses.map((c) => `Lớp ${c.name}`).join(', ')}
              </strong>
              . Vui lòng kiểm tra lại để tránh học sinh làm lộn đề.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
