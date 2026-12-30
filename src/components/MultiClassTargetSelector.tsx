import { Check, ChevronDown, Users, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Classroom } from '../types';
import { GRADE_LEVEL_OPTIONS, inferClassGrade, type GradeKey } from '../utils/examAssignment';

interface MultiClassTargetSelectorProps {
  classes: Classroom[];
  selectedClassIds: string[];
  onChangeClassIds: (next: string[]) => void;
  label?: string;
  compact?: boolean;
  variant?: 'default' | 'tet';
}

export function MultiClassTargetSelector({
  classes,
  selectedClassIds,
  onChangeClassIds,
  label = 'Giao cho lớp (chọn nhiều lớp hoặc cả khối)',
  compact = false,
  variant = 'default',
}: MultiClassTargetSelectorProps) {
  const [expanded, setExpanded] = useState(!compact);

  const selectedSet = useMemo(() => new Set(selectedClassIds), [selectedClassIds]);

  const classesByGrade = useMemo(() => {
    return {
      '10': classes.filter((c) => inferClassGrade(c) === '10'),
      '11': classes.filter((c) => inferClassGrade(c) === '11'),
      '12': classes.filter((c) => inferClassGrade(c) === '12'),
      other: classes.filter((c) => inferClassGrade(c) === null),
    };
  }, [classes]);

  const selectedClasses = useMemo(
    () => classes.filter((c) => selectedSet.has(c.id)),
    [classes, selectedSet]
  );

  const toggleClass = (classId: string) => {
    if (selectedSet.has(classId)) {
      onChangeClassIds(selectedClassIds.filter((id) => id !== classId));
    } else {
      onChangeClassIds([...selectedClassIds, classId]);
    }
  };

  const toggleWholeGrade = (gradeKey: GradeKey) => {
    const groupIds = classesByGrade[gradeKey].map((c) => c.id);
    if (groupIds.length === 0) return;
    const allSelected = groupIds.every((id) => selectedSet.has(id));
    if (allSelected) {
      const removeSet = new Set(groupIds);
      onChangeClassIds(selectedClassIds.filter((id) => !removeSet.has(id)));
    } else {
      onChangeClassIds(Array.from(new Set([...selectedClassIds, ...groupIds])));
    }
  };

  const isTet = variant === 'tet';
  const borderClass = isTet ? 'border-[#D6C7AC]' : 'border-slate-200';
  const labelColor = isTet ? 'text-[#5B4B3A]' : 'text-slate-700';
  const accentBg = isTet ? 'bg-[#9A1B16] text-white border-[#9A1B16]' : 'bg-indigo-700 text-white border-indigo-700';
  const accentSoft = isTet
    ? 'bg-[#FFF5E8] text-[#7B110D] border-[#E2BA64]'
    : 'bg-indigo-50 text-indigo-800 border-indigo-200';

  return (
    <div className="space-y-1.5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <label className={`flex items-center gap-1 text-[11px] font-bold ${labelColor}`}>
          <Users className={`w-3.5 h-3.5 shrink-0 ${isTet ? 'text-[#9A1B16]' : 'text-indigo-700'}`} />
          <span>{label}</span>
        </label>
        {selectedClassIds.length > 0 && (
          <button
            type="button"
            onClick={() => onChangeClassIds([])}
            className="text-[10px] font-bold text-slate-500 hover:text-rose-700 cursor-pointer whitespace-nowrap"
          >
            Bỏ chọn ({selectedClassIds.length})
          </button>
        )}
      </div>

      {compact ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className={`w-full px-2.5 py-2 rounded-xl border ${borderClass} bg-white text-xs font-bold text-[#162B4D] flex items-center justify-between gap-2 cursor-pointer`}
        >
          <span className="truncate text-left">
            {selectedClasses.length === 0
              ? 'Tất cả học sinh có link'
              : selectedClasses.map((c) => c.name).join(', ')}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 text-slate-500 transition-transform ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </button>
      ) : null}

      {(!compact || expanded) && (
        <div
          className={`rounded-xl border ${borderClass} bg-white p-2.5 space-y-2`}
        >
          {/* Quick buttons: link-only + Chọn cả khối */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeClassIds([])}
              className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border transition-colors cursor-pointer ${
                selectedClassIds.length === 0
                  ? accentSoft
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Tất cả HS có link
            </button>

            {GRADE_LEVEL_OPTIONS.map((opt) => {
              const group = classesByGrade[opt.key];
              if (group.length === 0) return null;
              const allInGradeSelected = group.every((c) => selectedSet.has(c.id));
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => toggleWholeGrade(opt.key)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border transition-colors cursor-pointer ${
                    allInGradeSelected
                      ? accentBg
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {allInGradeSelected ? `✓ Cả ${opt.label}` : `Chọn cả ${opt.label} (${group.length})`}
                </button>
              );
            })}
          </div>

          {classes.length === 0 ? (
            <div className="text-[11px] text-slate-500 py-1">
              Chưa có lớp học nào. Tạo lớp ở mục Lớp &amp; học sinh để giao theo lớp.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {(
                [
                  ...GRADE_LEVEL_OPTIONS.map((g) => ({
                    key: g.key,
                    label: g.label,
                    items: classesByGrade[g.key],
                  })),
                  { key: 'other', label: 'Lớp khác', items: classesByGrade.other },
                ] as const
              )
                .filter((group) => group.items.length > 0)
                .map((group) => (
                  <div key={group.key} className="space-y-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                      {group.label}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {group.items.map((cls) => {
                        const checked = selectedSet.has(cls.id);
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => toggleClass(cls.id)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                              checked
                                ? accentSoft
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <span
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                                checked
                                  ? isTet
                                    ? 'bg-[#9A1B16] border-[#9A1B16] text-white'
                                    : 'bg-indigo-700 border-indigo-700 text-white'
                                  : 'bg-white border-slate-300'
                              }`}
                            >
                              {checked && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span>{cls.name}</span>
                            <span className="text-[10px] font-mono opacity-65">
                              {cls.joinCode}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )}

          {selectedClasses.length > 0 && (
            <div className="pt-1.5 border-t border-slate-100 flex flex-wrap items-center gap-1">
              {selectedClasses.map((cls) => (
                <span
                  key={`chip-${cls.id}`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${accentSoft}`}
                >
                  <span>{cls.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleClass(cls.id)}
                    className="hover:text-rose-700 cursor-pointer"
                    aria-label={`Bỏ lớp ${cls.name}`}
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
