import { Check, GitMerge, Loader2, Search, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Classroom, StudentRecord } from '../types';
import { doStudentNamesMatch, normalizeStudentNameTokens } from '../utils/googleStudentMatch';

export interface MergeSourceCandidate {
  studentId?: string;
  fullName: string;
  studentCode?: string;
  email?: string;
  submissionCount?: number;
  submissionIds?: string[];
}

export interface MergeTargetCandidate {
  student: StudentRecord;
  submissionCount?: number;
}

interface MergeStudentModalProps {
  classroom: Classroom;
  source: MergeSourceCandidate;
  targets: MergeTargetCandidate[];
  merging: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (target: StudentRecord) => void | Promise<void>;
}

function tokenOverlapCount(a: string, b: string): number {
  const ta = normalizeStudentNameTokens(a);
  const tb = normalizeStudentNameTokens(b);
  if (ta.length === 0 || tb.length === 0) return 0;
  const setB = new Set(tb);
  let shared = 0;
  for (const tok of ta) {
    if (setB.has(tok)) shared++;
  }
  return shared;
}

export function MergeStudentModal({
  classroom,
  source,
  targets,
  merging,
  error,
  onClose,
  onConfirm,
}: MergeStudentModalProps) {
  const [search, setSearch] = useState('');

  const availableTargets = useMemo(() => {
    const cleanSourceId = source.studentId || '';
    const cleanSourceName = source.fullName.trim().toLowerCase();
    return targets.filter((t) => {
      if (cleanSourceId && t.student.id === cleanSourceId) return false;
      if (
        !cleanSourceId &&
        cleanSourceName &&
        t.student.fullName.trim().toLowerCase() === cleanSourceName &&
        (t.student.studentCode || '') === (source.studentCode || '')
      ) {
        return false;
      }
      return true;
    });
  }, [source, targets]);

  const rankedTargets = useMemo(() => {
    const scored = availableTargets.map((item) => {
      const exactTokenMatch = doStudentNamesMatch(source.fullName, item.student.fullName);
      const sharedTokens = tokenOverlapCount(source.fullName, item.student.fullName);
      const hasGCode = /^G/i.test((item.student.studentCode || '').trim());
      return {
        ...item,
        exactTokenMatch,
        sharedTokens,
        hasGCode,
      };
    });

    const q = search.trim().toLowerCase();
    const filtered = q
      ? scored.filter(
          (item) =>
            item.student.fullName.toLowerCase().includes(q) ||
            (item.student.studentCode || '').toLowerCase().includes(q) ||
            (item.student.email || '').toLowerCase().includes(q)
        )
      : scored;

    return filtered.sort((a, b) => {
      if (a.exactTokenMatch !== b.exactTokenMatch) return a.exactTokenMatch ? -1 : 1;
      if (a.sharedTokens !== b.sharedTokens) return b.sharedTokens - a.sharedTokens;
      if (a.hasGCode !== b.hasGCode) return a.hasGCode ? -1 : 1;
      return a.student.fullName.localeCompare(b.student.fullName, 'vi');
    });
  }, [availableTargets, search, source.fullName]);

  const suggestedTarget = useMemo(() => {
    return (
      rankedTargets.find((r) => r.exactTokenMatch) ||
      rankedTargets.find((r) => r.sharedTokens >= 2) ||
      null
    );
  }, [rankedTargets]);

  const [selectedTargetId, setSelectedTargetId] = useState<string>(
    () => suggestedTarget?.student.id || ''
  );

  const selectedTarget = useMemo(
    () => availableTargets.find((t) => t.student.id === selectedTargetId)?.student || null,
    [availableTargets, selectedTargetId]
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-[#082B23]/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => !merging && onClose()}
    >
      <div
        className="bg-white rounded-2xl border border-[#DAE5E0] max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EEF3F0]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F4C3F]">
              <GitMerge className="w-3.5 h-3.5 text-[#C89B2B]" />
              <span>Gộp vào học sinh có sẵn · Lớp {classroom.name}</span>
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#0D221D]">
              Chuyển dữ liệu từ &ldquo;{source.fullName}&rdquo;
            </h3>
            <p className="text-xs text-[#597169]">
              {source.studentCode ? `Mã hiện tại: ${source.studentCode} · ` : 'Chưa có mã HS · '}
              {typeof source.submissionCount === 'number'
                ? `${source.submissionCount} bài nộp`
                : 'Toàn bộ bài nộp & XP'}{' '}
              sẽ được gộp vào học sinh đích rồi xoá dòng dư thừa này.
            </p>
          </div>
          <button
            type="button"
            disabled={merging}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#597169] hover:bg-[#EFF7F3] cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#698078] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm học sinh đích theo tên, mã G... hoặc email..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-sm text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
          />
        </div>

        <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
          {rankedTargets.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#597169]">
              Không tìm thấy học sinh đích phù hợp trong lớp {classroom.name}.
            </div>
          ) : (
            rankedTargets.map((item) => {
              const isSelected = selectedTargetId === item.student.id;
              return (
                <button
                  key={item.student.id}
                  type="button"
                  onClick={() => setSelectedTargetId(item.student.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EFF7F3] border-[#0F4C3F] ring-1 ring-[#0F4C3F]/25'
                      : 'bg-white border-[#E2EAE6] hover:bg-[#F8FAF9] hover:border-[#B6CBC2]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-[#0D221D] truncate">
                        {item.student.fullName}
                      </span>
                      {item.exactTokenMatch && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FDF8EB] border border-[#EAD8A6] text-[10px] font-bold text-[#8A630D]">
                          <Sparkles className="w-2.5 h-2.5" />
                          Khớp tên đảo thứ tự
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#597169] flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                      <span className="font-mono font-semibold text-[#0F4C3F]">
                        {item.student.studentCode || 'Chưa có mã HS'}
                      </span>
                      {typeof item.submissionCount === 'number' && (
                        <span className="tabular-nums">· {item.submissionCount} bài nộp</span>
                      )}
                      {item.student.email && (
                        <span className="truncate max-w-[190px]">· {item.student.email}</span>
                      )}
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[#0F4C3F] shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {selectedTarget && (
          <div className="p-3 rounded-xl bg-[#FDF8EB] border border-[#EAD8A6] text-xs text-[#664809] leading-relaxed">
            Xác nhận gộp <strong>{source.fullName}</strong>
            {source.studentCode ? ` (${source.studentCode})` : ''} vào hồ sơ chính{' '}
            <strong>{selectedTarget.fullName}</strong>
            {selectedTarget.studentCode ? ` (${selectedTarget.studentCode})` : ''}. Dòng dư sẽ bị
            xoá sau khi chuyển xong toàn bộ bài nộp, điểm và XP.
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EEF3F0]">
          <button
            type="button"
            disabled={merging}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#CEDCD6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#3A524A] cursor-pointer disabled:opacity-60"
          >
            Huỷ
          </button>
          <button
            type="button"
            disabled={merging || !selectedTarget}
            onClick={() => selectedTarget && void onConfirm(selectedTarget)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs font-semibold cursor-pointer disabled:opacity-55"
          >
            {merging ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <GitMerge className="w-3.5 h-3.5 text-[#E5C665]" />
            )}
            <span>{merging ? 'Đang gộp dữ liệu...' : 'Xác nhận gộp'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
