import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  extractFriendlyFirestoreError,
  saveTeacherAiKeysToProfile,
} from '../services/firestoreService';
import {
  getAiKeyDiagnostics,
  getSavedTeacherAiKeys,
  parseApiKeyList,
  setSavedTeacherAiKeys,
  testGeminiApiKeyConnection,
} from '../services/geminiService';

interface AiKeySettingsModalProps {
  teacherId: string;
  onClose: () => void;
  onSaved?: () => void;
}

export function AiKeySettingsModal({
  teacherId,
  onClose,
  onSaved,
}: AiKeySettingsModalProps) {
  const [geminiInput, setGeminiInput] = useState('');
  const [groqInput, setGroqInput] = useState('');
  const [showSecrets, setShowSecrets] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [diagnostics, setDiagnostics] = useState(() => getAiKeyDiagnostics());
  const [notice, setNotice] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  useEffect(() => {
    const saved = getSavedTeacherAiKeys();
    setGeminiInput(saved.geminiKey);
    setGroqInput(saved.groqKey);
    setDiagnostics(getAiKeyDiagnostics());
  }, []);

  const parsedGeminiKeys = parseApiKeyList(geminiInput);
  const parsedGroqKeys = parseApiKeyList(groqInput);

  const handleTestKey = async () => {
    setTesting(true);
    setNotice(null);
    try {
      const res = await testGeminiApiKeyConnection(geminiInput || undefined);
      setNotice({
        type: res.ok ? 'success' : 'error',
        text: res.message,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể kiểm tra khóa Gemini.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    const cleanedGemini = parseApiKeyList(geminiInput).join(', ');
    const cleanedGroq = parseApiKeyList(groqInput).join(', ');

    if (geminiInput.trim() && !cleanedGemini) {
      setNotice({
        type: 'error',
        text: 'Mã khóa Gemini vừa nhập chưa đúng định dạng (cần khóa thật AIzaSy..., không dùng giá trị mẫu hoặc quá ngắn).',
      });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      setSavedTeacherAiKeys({
        geminiKey: cleanedGemini,
        groqKey: cleanedGroq,
      });
      setGeminiInput(cleanedGemini);
      setGroqInput(cleanedGroq);

      await saveTeacherAiKeysToProfile(teacherId, {
        aiGeminiKey: cleanedGemini,
        aiGroqKey: cleanedGroq,
      });

      const nextDiag = getAiKeyDiagnostics();
      setDiagnostics(nextDiag);
      setNotice({
        type: 'success',
        text: cleanedGemini
          ? `Đã lưu ${parseApiKeyList(cleanedGemini).length} khóa Gemini API (ưu tiên dùng khi chấm AI) và đồng bộ lên hồ sơ giáo viên.`
          : 'Đã xóa khóa Gemini cá nhân; hệ thống sẽ dùng khóa từ biến môi trường nếu có.',
      });
      onSaved?.();
    } catch (err) {
      setNotice({
        type: 'error',
        text: `Đã lưu trên trình duyệt, nhưng đồng bộ Firestore gặp lỗi: ${extractFriendlyFirestoreError(err)}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    setNotice(null);
    try {
      setSavedTeacherAiKeys({ geminiKey: '', groqKey: '' });
      setGeminiInput('');
      setGroqInput('');
      await saveTeacherAiKeysToProfile(teacherId, {
        aiGeminiKey: '',
        aiGroqKey: '',
      });
      setDiagnostics(getAiKeyDiagnostics());
      setNotice({
        type: 'info',
        text: 'Đã xóa toàn bộ khóa AI đã dán trực tiếp.',
      });
      onSaved?.();
    } catch (err) {
      setNotice({
        type: 'error',
        text: `Không thể xóa khóa trên Firestore: ${extractFriendlyFirestoreError(err)}`,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-2xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-key-modal-title"
    >
      <div className="bg-white border border-[#DAE5E0] rounded-2xl shadow-xl max-w-xl w-full overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5EEE9] bg-[#F8FAF9] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FDF8EB] border border-[#EAD8A6] flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4 text-[#B0831A]" />
            </div>
            <div>
              <h2
                id="ai-key-modal-title"
                className="font-serif text-base sm:text-lg font-semibold text-[#0D221D]"
              >
                Cài đặt khóa AI (Gemini &amp; Groq)
              </h2>
              <p className="text-xs text-[#597169]">
                Ưu tiên dùng khóa giáo viên nhập tại đây khi thiếu hoặc lỗi 401 từ biến môi trường.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ cài đặt khóa AI"
            className="p-1.5 rounded-lg text-[#597169] hover:text-[#0D221D] hover:bg-[#EAF1EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Active source summary */}
          <div className="p-3.5 rounded-xl bg-[#F4F8F6] border border-[#D8E5DF] space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#0D221D] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0F4C3F]" />
                <span>Trạng thái nguồn khóa hiện tại (Model: {diagnostics.model})</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-md font-semibold ${
                  diagnostics.totalGeminiCount > 0
                    ? 'bg-[#E3F2EB] text-[#0F4C3F]'
                    : 'bg-[#FEE2E2] text-[#B91C1C]'
                }`}
              >
                {diagnostics.totalGeminiCount > 0
                  ? `${diagnostics.totalGeminiCount} khóa Gemini sẵn sàng`
                  : 'Chưa có khóa Gemini hợp lệ'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#4A615A]">
              <div className="bg-white rounded-lg px-2.5 py-2 border border-[#E2ECE7]">
                <div className="font-medium text-[#0D221D]">Khóa giáo viên đã lưu</div>
                <div className="mt-0.5">
                  {diagnostics.teacherGeminiCount > 0
                    ? `${diagnostics.teacherGeminiCount} khóa: ${diagnostics.teacherGeminiPreviews.join(', ')}`
                    : 'Chưa dán khóa riêng'}
                </div>
              </div>
              <div className="bg-white rounded-lg px-2.5 py-2 border border-[#E2ECE7]">
                <div className="font-medium text-[#0D221D]">Biến môi trường (.env)</div>
                <div className="mt-0.5">
                  {diagnostics.envGeminiCount > 0
                    ? `${diagnostics.envGeminiCount} khóa: ${diagnostics.envGeminiPreviews.join(', ')}`
                    : diagnostics.hasInvalidEnvPlaceholder
                      ? 'Đã tự bỏ qua giá trị mẫu / không hợp lệ'
                      : 'Chưa cấu hình'}
                </div>
              </div>
            </div>
          </div>

          {/* Gemini Key Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="teacher-gemini-key-input"
                className="text-xs font-semibold text-[#0D221D]"
              >
                Khóa Gemini API (dán mã <span className="font-mono text-[#0F4C3F]">AIzaSy...</span>)
              </label>
              <button
                type="button"
                onClick={() => setShowSecrets((s) => !s)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F4C3F] hover:underline cursor-pointer"
              >
                {showSecrets ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Ẩn bớt</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Hiện đầy đủ</span>
                  </>
                )}
              </button>
            </div>

            {showSecrets ? (
              <textarea
                id="teacher-gemini-key-input"
                rows={3}
                value={geminiInput}
                onChange={(e) => setGeminiInput(e.target.value)}
                placeholder="AIzaSy..., AIzaSy... (hỗ trợ nhiều khóa cách nhau bởi dấu phẩy để tự xoay vòng)"
                className="w-full px-3 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] focus:bg-white font-mono text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
              />
            ) : (
              <input
                id="teacher-gemini-key-input"
                type="password"
                value={geminiInput}
                onChange={(e) => setGeminiInput(e.target.value)}
                placeholder="AIzaSy... (nhiều khóa cách nhau bằng dấu phẩy)"
                autoComplete="off"
                className="w-full px-3 py-2.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] focus:bg-white font-mono text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
              />
            )}

            <p className="text-[11px] text-[#597169] leading-relaxed">
              Nhận diện hợp lệ:{' '}
              <strong className="text-[#0F4C3F]">{parsedGeminiKeys.length} khóa</strong> (tự động xóa khoảng trắng, dấu ngoặc kép thừa và tách theo dấu phẩy). Lấy khóa miễn phí tại Google AI Studio (<span className="font-mono">aistudio.google.com/apikey</span>).
            </p>
          </div>

          {/* Groq Optional Fallback Key Input */}
          <div className="space-y-1.5 pt-1 border-t border-[#EDF3F0]">
            <label
              htmlFor="teacher-groq-key-input"
              className="block text-xs font-semibold text-[#0D221D]"
            >
              Khóa Groq dự phòng (tùy chọn — <span className="font-mono text-[#0F4C3F]">gsk_...</span>)
            </label>
            <input
              id="teacher-groq-key-input"
              type={showSecrets ? 'text' : 'password'}
              value={groqInput}
              onChange={(e) => setGroqInput(e.target.value)}
              placeholder="gsk_... (dự phòng chấm bài dạng chữ khi hết lượt Gemini)"
              autoComplete="off"
              className="w-full px-3 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] focus:bg-white font-mono text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
            />
            <p className="text-[11px] text-[#597169]">
              Nhận diện: <strong>{parsedGroqKeys.length} khóa Groq</strong> ({diagnostics.groqModel}).
            </p>
          </div>

          {/* Notice */}
          {notice && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                notice.type === 'success'
                  ? 'bg-[#EFF7F3] border-[#C5DDD3] text-[#0F4C3F]'
                  : notice.type === 'error'
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                    : 'bg-[#F8FAF9] border-[#DAE5E0] text-[#3A524A]'
              }`}
            >
              {notice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : notice.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed">{notice.text}</span>
            </div>
          )}

          <div className="flex items-start gap-2 text-[11px] text-[#597169] bg-[#FDF8EB] border border-[#EAD8A6]/70 rounded-xl px-3 py-2.5">
            <ShieldCheck className="w-4 h-4 text-[#B0831A] shrink-0 mt-0.5" />
            <span>
              Khóa được lưu tại trình duyệt này (<span className="font-mono">localStorage</span>) và đồng bộ riêng tư trên hồ sơ giáo viên Firestore (học sinh không thể xem khóa của bạn).
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E5EEE9] bg-[#F8FAF9] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={testing || saving}
              onClick={() => void handleTestKey()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] disabled:opacity-60 cursor-pointer"
            >
              {testing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#B0831A]" />
              )}
              <span>{testing ? 'Đang kiểm tra...' : 'Kiểm tra khóa'}</span>
            </button>

            {(diagnostics.teacherGeminiCount > 0 || diagnostics.teacherGroqCount > 0) && (
              <button
                type="button"
                disabled={saving || testing}
                onClick={() => void handleClear()}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] disabled:opacity-60 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xoá khóa</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-[#CEDCD6] bg-white text-xs font-medium text-[#3A524A] hover:bg-[#F4F8F6] cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-xs font-semibold hover:bg-[#0A362C] disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>{saving ? 'Đang lưu...' : 'Lưu khóa AI'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
