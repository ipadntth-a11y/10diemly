import {
  AlertCircle,
  Box,
  CheckCircle2,
  Compass,
  FileCode2,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Wind,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CUSTOM_LABS_UPDATED_EVENT,
  deleteCustomVirtualLab,
  extractHtmlTitle,
  loadCustomVirtualLabs,
  normalizeCustomLabKind,
  saveCustomVirtualLab,
  type CustomLabKind,
  type CustomVirtualLabRecord,
} from '../utils/customVirtualLabs';

export type BuiltInVirtualHtmlSimId =
  | 'virtual_sim_flux_3d'
  | 'virtual_sim_magnetic_field'
  | 'virtual_sim_gas_kinetics';

export interface VirtualHtmlSimItem {
  id: string;
  kind: CustomLabKind;
  shortTitle: string;
  title: string;
  tag: string;
  formula: string;
  description: string;
  src?: string;
  htmlContent?: string;
  isCustom?: boolean;
  badgeColor: string;
}

export const HTML_SIMULATIONS: VirtualHtmlSimItem[] = [
  {
    id: 'virtual_sim_flux_3d',
    kind: 'simulation',
    shortTitle: 'Mô phỏng 1 · Từ thông 3D (Φ)',
    title: 'Mô phỏng 1: Từ thông qua vòng dây kín (3D)',
    tag: 'Từ trường & Cảm ứng điện từ · 3D Three.js',
    formula: 'Φ = N · B · S · cos(α)',
    description:
      'Xoay góc nhìn 3D, điều chỉnh số vòng dây N, cảm ứng từ B, diện tích S và góc α (hoặc bật tự quay) để quan sát sự biến thiên từ thông và chiều dòng điện cảm ứng.',
    src: '/assets/aistudio/M__PH_NG_T__TH_NG_f5060952.html',
    badgeColor: 'text-sky-700 bg-sky-50 border-sky-200',
  },
];

export const HTML_VIRTUAL_LABS: VirtualHtmlSimItem[] = [
  {
    id: 'virtual_sim_gas_kinetics',
    kind: 'virtual_lab',
    shortTitle: 'PTN Ảo 1 · Chất khí & Brown (Bài 8)',
    title: 'Phòng thí nghiệm ảo 1: Chất khí & Chuyển động Brown (Bài 8)',
    tag: 'Vật lí 12 · Bài 8 · Thuyết động học phân tử',
    formula: 'Va chạm đàn hồi · p, V, T · Hạt khói Brown',
    description:
      'Điều chỉnh nhiệt độ, thể tích pít-tông và số phân tử; thả hạt khói quan sát chuyển động Brown, theo dõi áp kế tức thời và biểu đồ phân bố tốc độ.',
    src: '/assets/aistudio/PhongThiNghiemAo._B_i_8_VLI12_5f1afe82.html',
    badgeColor: 'text-teal-700 bg-teal-50 border-teal-200',
  },
  {
    id: 'virtual_sim_magnetic_field',
    kind: 'virtual_lab',
    shortTitle: 'PTN Ảo 2 · Từ trường & Đường sức từ (Bài 14)',
    title: 'Phòng thí nghiệm ảo 2: Từ phổ, Từ trường & Đường sức từ (Bài 14)',
    tag: 'Vật lí 12 · Bài 14 · Biot–Savart',
    formula: '6 nguồn từ · Rắc mạt sắt · Kim thử · HĐ11',
    description:
      'Rắc mạt sắt, gõ nhẹ để hiện rõ từ phổ của 6 nguồn từ khác nhau; đặt kim nam châm thử, vẽ đường sức từ, đo góc lệch kim (HĐ11) và giải thử thách Thám tử đường sức.',
    src: '/assets/aistudio/PhongThiNghiemAo_TuTruong_324faecf.html',
    badgeColor: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  },
];

export const VIRTUAL_HTML_SIMS: VirtualHtmlSimItem[] = [
  ...HTML_SIMULATIONS,
  ...HTML_VIRTUAL_LABS,
];

export function mapCustomLabToItem(record: CustomVirtualLabRecord): VirtualHtmlSimItem {
  const kind = normalizeCustomLabKind(record);
  return {
    id: record.id,
    kind,
    shortTitle: record.shortTitle,
    title: record.title,
    tag: record.tag,
    formula: record.formula || record.fileName,
    description: record.description,
    htmlContent: record.htmlContent,
    isCustom: true,
    badgeColor: 'text-amber-800 bg-amber-50 border-amber-200',
  };
}

export function getVirtualHtmlIcon(sim: VirtualHtmlSimItem) {
  if (sim.isCustom) return <FileCode2 className="w-4 h-4 shrink-0" />;
  if (sim.id === 'virtual_sim_flux_3d') return <Box className="w-4 h-4 shrink-0" />;
  if (sim.id === 'virtual_sim_magnetic_field') return <Compass className="w-4 h-4 shrink-0" />;
  return <Wind className="w-4 h-4 shrink-0" />;
}

const MAX_HTML_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

/* -------------------------------------------------------------------------- */
/* SHARED: UPLOAD CUSTOM HTML FORM (Supports Simulation vs Virtual Lab)       */
/* -------------------------------------------------------------------------- */
export function CustomHtmlLabUploadForm({
  defaultKind,
  onSaved,
  onCancel,
}: {
  defaultKind: CustomLabKind;
  onSaved: (record: CustomVirtualLabRecord) => void;
  onCancel: () => void;
}) {
  const [draftKind, setDraftKind] = useState<CustomLabKind>(defaultKind);
  const [draftFileName, setDraftFileName] = useState('');
  const [draftHtml, setDraftHtml] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftFormula, setDraftFormula] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savingCustom, setSavingCustom] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const kindNoun = draftKind === 'virtual_lab' ? 'PTN ảo' : 'mô phỏng';

  const handlePickHtmlFile = async (file: File | undefined | null) => {
    if (!file) return;
    setUploadError(null);
    const lowerName = file.name.toLowerCase();
    if (
      !lowerName.endsWith('.html') &&
      !lowerName.endsWith('.htm') &&
      file.type !== 'text/html'
    ) {
      setUploadError('Vui lòng chọn tệp định dạng .html hoặc .htm.');
      return;
    }
    if (file.size > MAX_HTML_FILE_BYTES) {
      setUploadError('Tệp HTML vượt quá giới hạn 10 MB.');
      return;
    }
    try {
      const content = await file.text();
      if (!content.trim()) {
        setUploadError('Tệp HTML trống, không có nội dung hiển thị.');
        return;
      }
      const extractedTitle = extractHtmlTitle(content, file.name);
      setDraftFileName(file.name);
      setDraftHtml(content);
      setDraftTitle(extractedTitle);
      setDraftFormula(file.name);
      setDraftDesc(
        `${draftKind === 'virtual_lab' ? 'Phòng thí nghiệm ảo' : 'Mô phỏng'} tương tác được tải lên từ tệp "${file.name}". Lưu trực tiếp trên trình duyệt để giảng dạy và thực hành.`
      );
    } catch {
      setUploadError('Không thể đọc nội dung tệp HTML. Vui lòng thử lại.');
    }
  };

  const handleSaveCustomSim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftHtml.trim()) {
      setUploadError('Hãy chọn một tệp .html trước khi lưu.');
      return;
    }
    const cleanTitle = draftTitle.trim() || extractHtmlTitle(draftHtml, draftFileName);
    const id = `virtual_custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const defaultTag =
      draftKind === 'virtual_lab' ? 'PTN ảo tự thêm · HTML' : 'Mô phỏng tự thêm · HTML';
    const record: CustomVirtualLabRecord = {
      id,
      kind: draftKind,
      shortTitle: cleanTitle.length > 42 ? `${cleanTitle.slice(0, 39)}...` : cleanTitle,
      title: cleanTitle,
      tag: defaultTag,
      formula: draftFormula.trim() || draftFileName,
      description:
        draftDesc.trim() ||
        `${draftKind === 'virtual_lab' ? 'Phòng thí nghiệm ảo' : 'Mô phỏng'} tương tác tải lên từ tệp ${draftFileName || 'HTML'}.`,
      fileName: draftFileName || 'custom-sim.html',
      htmlContent: draftHtml,
      createdAt: Date.now(),
    };

    setSavingCustom(true);
    try {
      await saveCustomVirtualLab(record);
      onSaved(record);
      setDraftFileName('');
      setDraftHtml('');
      setDraftTitle('');
      setDraftFormula('');
      setDraftDesc('');
      setUploadError(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setSavingCustom(false);
    }
  };

  return (
    <form
      onSubmit={handleSaveCustomSim}
      className="rounded-2xl border border-[#D9BA64]/70 bg-gradient-to-br from-[#FFFDF7] to-[#EFF7F3]/50 p-4 sm:p-5 space-y-4 shadow-2xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-base sm:text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#0F4C3F]" />
            <span>Tải lên {kindNoun} từ tệp HTML (.html / .htm)</span>
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Hỗ trợ tệp HTML tương tác độc lập (Canvas, Three.js, SVG, PhET HTML...). Lưu trực tiếp trên trình duyệt hiện tại và chạy ngay trong khung.
          </p>
        </div>

        {/* Kind selector: Mô phỏng vs PTN Ảo */}
        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 gap-1 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setDraftKind('simulation')}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
              draftKind === 'simulation'
                ? 'bg-[#0F4C3F] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Xếp vào Mô phỏng
          </button>
          <button
            type="button"
            onClick={() => setDraftKind('virtual_lab')}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
              draftKind === 'virtual_lab'
                ? 'bg-[#0F4C3F] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Xếp vào PTN Ảo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5">
          <label className="block border-2 border-dashed border-[#0F4C3F]/35 hover:border-[#0F4C3F] bg-white rounded-xl p-4 text-center cursor-pointer transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept=".html,.htm,text/html"
              onChange={(e) => void handlePickHtmlFile(e.target.files?.[0])}
              className="hidden"
            />
            <FileCode2 className="w-7 h-7 text-[#0F4C3F] mx-auto mb-1.5" />
            <div className="text-xs font-semibold text-slate-900">
              {draftFileName ? `Đã chọn: ${draftFileName}` : 'Bấm để chọn tệp .html từ máy'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Tối đa 10 MB · Hỗ trợ tiếng Việt &amp; đồ họa 3D/Canvas
            </div>
          </label>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Tên {kindNoun} hiển thị
            </label>
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder={
                draftKind === 'virtual_lab'
                  ? 'VD: PTN Ảo Con lắc đơn'
                  : 'VD: Mô phỏng Con lắc lò xo 3D'
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3F]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nhãn chuyên đề / Công thức
            </label>
            <input
              type="text"
              value={draftFormula}
              onChange={(e) => setDraftFormula(e.target.value)}
              placeholder="VD: Vật lí 12 · Dao động cơ"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3F]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">
              Mô tả ngắn (tuỳ chọn)
            </label>
            <input
              type="text"
              value={draftDesc}
              onChange={(e) => setDraftDesc(e.target.value)}
              placeholder="Hướng dẫn nhanh cách thao tác..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3F]"
            />
          </div>
        </div>
      </div>

      {uploadError && (
        <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Huỷ
        </button>
        <button
          type="submit"
          disabled={!draftHtml || savingCustom}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-[#E5C665]" />
          <span>
            {savingCustom
              ? 'Đang lưu...'
              : draftKind === 'virtual_lab'
              ? 'Lưu & Mở PTN ảo ngay'
              : 'Lưu & Mở mô phỏng ngay'}
          </span>
        </button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* SHARED: INTERACTIVE HTML STAGE WITH THEATER MODE & RESET                   */
/* -------------------------------------------------------------------------- */
export function HtmlLabStageFrame({
  item,
  roleLabel,
  isCompleted,
  onMarkVirtualDone,
  resetLabel = 'Đặt lại mô phỏng',
}: {
  item: VirtualHtmlSimItem;
  roleLabel: 'teacher' | 'student';
  isCompleted: boolean;
  onMarkVirtualDone: (item: VirtualHtmlSimItem) => void;
  resetLabel?: string;
}) {
  const [reloadNonce, setReloadNonce] = useState(0);
  const [theaterMode, setTheaterMode] = useState(false);

  useEffect(() => {
    if (!theaterMode) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTheaterMode(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [theaterMode]);

  return (
    <div
      className={
        theaterMode
          ? 'fixed inset-0 z-50 bg-slate-950 p-3 sm:p-4 flex flex-col gap-3'
          : 'rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs flex flex-col'
      }
    >
      {/* Toolbar Banner */}
      <div
        className={`px-4 py-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
          theaterMode
            ? 'rounded-xl bg-slate-900 border border-slate-700 text-white'
            : 'bg-gradient-to-r from-[#EFF7F3] via-white to-[#FDF8EB] border-b border-slate-200'
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${
                theaterMode
                  ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                  : item.badgeColor
              }`}
            >
              {item.tag}
            </span>
            <h2
              className={`font-serif text-base sm:text-lg font-semibold ${
                theaterMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              {item.title}
            </h2>
          </div>
          <p
            className={`text-xs leading-relaxed ${
              theaterMode ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {item.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {roleLabel === 'student' && (
            <button
              type="button"
              onClick={() => onMarkVirtualDone(item)}
              disabled={isCompleted}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                isCompleted
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 cursor-default'
                  : 'bg-amber-500 hover:bg-amber-600 text-slate-950 cursor-pointer shadow-2xs'
              }`}
            >
              {isCompleted ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Đã hoàn thành (+15 XP)</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Đánh dấu đã thực hành (+15 XP)</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
              theaterMode
                ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{resetLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setTheaterMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              theaterMode
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-[#0F4C3F] hover:bg-[#0A362C] text-white'
            }`}
          >
            {theaterMode ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Thu gọn (Esc)</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Phóng to toàn màn hình</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Embedded Interactive HTML Frame */}
      <div
        className={
          theaterMode
            ? 'flex-1 rounded-xl overflow-hidden border border-slate-700'
            : 'w-full'
        }
      >
        {item.htmlContent ? (
          <iframe
            key={`${item.id}-${reloadNonce}`}
            srcDoc={item.htmlContent}
            title={item.title}
            className={
              theaterMode
                ? 'w-full h-full border-0 bg-[#07101f]'
                : 'w-full h-[76vh] min-h-[640px] border-0 bg-[#07101f]'
            }
            allowFullScreen
          />
        ) : (
          <iframe
            key={`${item.id}-${reloadNonce}`}
            src={item.src}
            title={item.title}
            className={
              theaterMode
                ? 'w-full h-full border-0 bg-[#07101f]'
                : 'w-full h-[76vh] min-h-[640px] border-0 bg-[#07101f]'
            }
            allowFullScreen
          />
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* DEDICATED SECTION: PHÒNG THÍ NGHIỆM ẢO (PTN ẢO)                            */
/* -------------------------------------------------------------------------- */
interface VirtualHtmlLabSectionProps {
  roleLabel: 'teacher' | 'student';
  solvedLabIds: Set<string>;
  onMarkVirtualDone: (sim: VirtualHtmlSimItem) => void;
  onSwitchedToSimulation?: (savedId: string) => void;
}

export function VirtualHtmlLabSection({
  roleLabel,
  solvedLabIds,
  onMarkVirtualDone,
  onSwitchedToSimulation,
}: VirtualHtmlLabSectionProps) {
  const [customLabs, setCustomLabs] = useState<CustomVirtualLabRecord[]>([]);
  const [activeId, setActiveId] = useState<string>('virtual_sim_gas_kinetics');
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchLabs = () => {
      loadCustomVirtualLabs()
        .then((items) => {
          if (mounted) setCustomLabs(items);
        })
        .catch(() => {
          // Safe fallback
        });
    };
    fetchLabs();
    window.addEventListener(CUSTOM_LABS_UPDATED_EVENT, fetchLabs);
    return () => {
      mounted = false;
      window.removeEventListener(CUSTOM_LABS_UPDATED_EVENT, fetchLabs);
    };
  }, []);

  const customVirtualLabs = useMemo(
    () =>
      customLabs
        .filter((c) => normalizeCustomLabKind(c) === 'virtual_lab')
        .map(mapCustomLabToItem),
    [customLabs]
  );

  const allVirtualLabs = useMemo<VirtualHtmlSimItem[]>(
    () => [...HTML_VIRTUAL_LABS, ...customVirtualLabs],
    [customVirtualLabs]
  );

  const currentLab =
    allVirtualLabs.find((item) => item.id === activeId) || allVirtualLabs[0];

  const handleDeleteCustomLab = async (id: string) => {
    await deleteCustomVirtualLab(id);
    setConfirmDeleteId(null);
    if (activeId === id) {
      setActiveId('virtual_sim_gas_kinetics');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar for Virtual Labs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          Đang có <strong className="text-slate-900">{allVirtualLabs.length}</strong> phòng thí nghiệm ảo ({HTML_VIRTUAL_LABS.length} PTN chuẩn + {customVirtualLabs.length} PTN tự thêm)
        </div>

        <button
          type="button"
          onClick={() => setShowUploadPanel((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
            showUploadPanel
              ? 'bg-slate-100 border-slate-300 text-slate-800'
              : 'bg-[#FDF8EB] border-[#D9BA64] text-[#7D580A] hover:bg-[#FAF0D4]'
          }`}
        >
          {showUploadPanel ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showUploadPanel ? 'Đóng khung thêm PTN ảo' : 'Thêm PTN ảo từ file HTML'}</span>
        </button>
      </div>

      {/* Upload Form */}
      {showUploadPanel && (
        <CustomHtmlLabUploadForm
          defaultKind="virtual_lab"
          onCancel={() => setShowUploadPanel(false)}
          onSaved={(record) => {
            setShowUploadPanel(false);
            if (normalizeCustomLabKind(record) === 'simulation' && onSwitchedToSimulation) {
              onSwitchedToSimulation(record.id);
            } else {
              setActiveId(record.id);
            }
          }}
        />
      )}

      {/* Virtual Lab Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {allVirtualLabs.map((lab) => {
          const active = lab.id === currentLab.id;
          const done = solvedLabIds.has(lab.id);
          return (
            <div
              key={lab.id}
              className={`rounded-2xl border transition-all flex flex-col justify-between ${
                active
                  ? 'bg-[#0F4C3F] border-[#0F4C3F] text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-[#0F4C3F]/50 hover:bg-slate-50/70'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveId(lab.id)}
                className="text-left p-4 flex-1 flex flex-col justify-between gap-2.5 cursor-pointer w-full"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-xs sm:text-sm leading-snug">
                    {getVirtualHtmlIcon(lab)}
                    <span>{lab.shortTitle}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {lab.isCustom && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          active
                            ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        Tự thêm
                      </span>
                    )}
                    {roleLabel === 'student' && done && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          active
                            ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>+15 XP</span>
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className={`text-[11px] font-mono truncate ${
                    active ? 'text-[#E5C665]' : 'text-slate-500'
                  }`}
                >
                  {lab.formula}
                </div>
              </button>

              {lab.isCustom && (
                <div
                  className={`px-4 py-2 border-t flex items-center justify-end gap-2 text-[11px] ${
                    active ? 'border-white/15' : 'border-slate-100'
                  }`}
                >
                  {confirmDeleteId === lab.id ? (
                    <>
                      <span className={active ? 'text-rose-200' : 'text-rose-700'}>
                        Xoá PTN ảo này?
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCustomLab(lab.id)}
                        className="px-2 py-0.5 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                      >
                        Xác nhận
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          active
                            ? 'text-slate-200 hover:bg-white/10'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Huỷ
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(lab.id)}
                      className={`inline-flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'text-slate-200 hover:text-rose-200'
                          : 'text-slate-500 hover:text-rose-700'
                      }`}
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xoá PTN ảo</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Stage Frame */}
      <HtmlLabStageFrame
        item={currentLab}
        roleLabel={roleLabel}
        isCompleted={solvedLabIds.has(currentLab.id)}
        onMarkVirtualDone={onMarkVirtualDone}
        resetLabel="Đặt lại PTN ảo"
      />
    </div>
  );
}
