import type {
  PracticeQuestion,
  RemedialPracticeData,
} from '../components/RemedialPracticePanel';
import type {
  BankQuestionFormat,
  CognitiveLevel,
  EssayCriterionResult,
  ExamQuestion,
  ReferenceDifficulty,
  ReferenceQuestionItem,
} from '../types';
import { sanitizeConciseRemark } from '../utils/formatters';
import type { ReferenceContextPayload } from './referenceBankService';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_GEMINI_MODELS = ['gemini-2.5-flash-lite', 'gemini-3-flash-preview'];
const GEMINI_503_RETRY_DELAY_MS = 3_000;
const GEMINI_503_MAX_RETRIES = 2;
const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';
const GROQ_CHAT_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_FETCH_TIMEOUT_MS = 60_000;
const RPM_COOLDOWN_MS = 65_000;
const DAILY_QUOTA_COOLDOWN_MS = 15 * 60_000;
const AUTH_ERROR_COOLDOWN_MS = 30 * 60_000;

const SchemaType = {
  OBJECT: 'OBJECT',
  STRING: 'STRING',
  NUMBER: 'NUMBER',
  INTEGER: 'INTEGER',
  BOOLEAN: 'BOOLEAN',
  ARRAY: 'ARRAY',
} as const;

type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export interface AiLaneAttribution {
  provider: string;
  model: string;
  laneLabel: string;
}

class AllGeminiKeysExhaustedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AllGeminiKeysExhaustedError';
  }
}

const TEACHER_GEMINI_KEY_STORAGE = 'diem10_teacher_gemini_api_key';
const TEACHER_GROQ_KEY_STORAGE = 'diem10_teacher_groq_api_key';

let geminiRoundRobinCursor = 0;
const geminiKeyCooldowns = new Map<
  string,
  { untilMs: number; setAtMs: number; isDailyQuota: boolean; lastError: string }
>();

let groqRoundRobinCursor = 0;
const groqKeyCooldowns = new Map<string, { untilMs: number; lastError: string }>();

function readBrowserStorage(key: string): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return '';
    return window.localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function writeBrowserStorage(key: string, value: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (value.trim()) {
      window.localStorage.setItem(key, value.trim());
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota/restricted errors
  }
}

function stripAllSurroundingQuotes(value: string): string {
  let s = value.trim();
  while (
    s.length >= 2 &&
    ((s.startsWith('"') && s.endsWith('"')) ||
      (s.startsWith("'") && s.endsWith("'")) ||
      (s.startsWith('`') && s.endsWith('`')))
  ) {
    s = s.slice(1, -1).trim();
  }
  return s.replace(/^["'`]+|["'`]+$/g, '').trim();
}

export function isPlaceholderApiKey(rawKey: string): boolean {
  const cleaned = stripAllSurroundingQuotes(rawKey);
  if (!cleaned) return true;
  if (cleaned.length < 20) return true;
  if (/^<.*>$/.test(cleaned) || /^\[.*\]$/.test(cleaned) || /^\{.*\}$/.test(cleaned)) {
    return true;
  }
  const upper = cleaned.toUpperCase();
  if (
    upper === 'NULL' ||
    upper === 'UNDEFINED' ||
    upper === 'NONE' ||
    upper === 'EMPTY' ||
    upper.includes('MY_GEMINI_API_KEY') ||
    upper.includes('MY_API_KEY') ||
    upper.includes('YOUR_API_KEY') ||
    upper.includes('YOUR_GEMINI_API_KEY') ||
    upper.includes('YOUR_GROQ_API_KEY') ||
    upper.includes('PLACEHOLDER') ||
    upper.includes('INSERT_') ||
    upper.includes('REPLACE_') ||
    upper.includes('CHANGE_ME') ||
    upper.includes('GEMINI_API_KEY') ||
    upper.includes('GROQ_API_KEY') ||
    upper.includes('EXAMPLE_KEY') ||
    upper.includes('TEST_KEY') ||
    upper.includes('DUMMY')
  ) {
    return true;
  }
  return false;
}

export function parseApiKeyList(raw: string | undefined): string[] {
  if (!raw) return [];
  const wholeCleaned = stripAllSurroundingQuotes(String(raw));
  if (!wholeCleaned) return [];

  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of wholeCleaned.split(/[\r\n,;]+/)) {
    for (const subPart of part.split(/\s+/)) {
      const cleaned = stripAllSurroundingQuotes(subPart);
      if (!cleaned || isPlaceholderApiKey(cleaned)) continue;
      if (!seen.has(cleaned)) {
        seen.add(cleaned);
        result.push(cleaned);
      }
    }
  }
  return result;
}

export function maskApiKey(key: string): string {
  const cleaned = stripAllSurroundingQuotes(key);
  if (!cleaned) return '';
  if (cleaned.length <= 12) return `${cleaned.slice(0, 4)}...`;
  return `${cleaned.slice(0, 8)}...${cleaned.slice(-4)}`;
}

export function clearAiKeyCooldowns(): void {
  geminiKeyCooldowns.clear();
  groqKeyCooldowns.clear();
  geminiRoundRobinCursor = 0;
  groqRoundRobinCursor = 0;
}

export function getSavedTeacherAiKeys(): { geminiKey: string; groqKey: string } {
  return {
    geminiKey: stripAllSurroundingQuotes(readBrowserStorage(TEACHER_GEMINI_KEY_STORAGE)),
    groqKey: stripAllSurroundingQuotes(readBrowserStorage(TEACHER_GROQ_KEY_STORAGE)),
  };
}

export function setSavedTeacherAiKeys(keys: {
  geminiKey?: string;
  groqKey?: string;
}): { geminiKey: string; groqKey: string } {
  if (typeof keys.geminiKey === 'string') {
    const cleanedList = parseApiKeyList(keys.geminiKey);
    writeBrowserStorage(TEACHER_GEMINI_KEY_STORAGE, cleanedList.join(', '));
  }
  if (typeof keys.groqKey === 'string') {
    const cleanedList = parseApiKeyList(keys.groqKey);
    writeBrowserStorage(TEACHER_GROQ_KEY_STORAGE, cleanedList.join(', '));
  }
  clearAiKeyCooldowns();
  return getSavedTeacherAiKeys();
}

function getEnvGeminiKeys(): string[] {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const primaryKeys = parseApiKeyList(env.VITE_GEMINI_API_KEY);
  const extraKeys = parseApiKeyList(env.VITE_GEMINI_API_KEYS);
  const seen = new Set<string>();
  const envKeys: string[] = [];
  for (const k of [...primaryKeys, ...extraKeys]) {
    if (!seen.has(k)) {
      seen.add(k);
      envKeys.push(k);
    }
  }
  return envKeys;
}

function getEnvGroqKeys(): string[] {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  return parseApiKeyList(env.VITE_GROQ_API_KEY);
}

function getGeminiConfig(): { apiKeys: string[]; model: string } {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const teacherKeys = parseApiKeyList(readBrowserStorage(TEACHER_GEMINI_KEY_STORAGE));
  const envKeys = getEnvGeminiKeys();
  const seen = new Set<string>();
  const apiKeys: string[] = [];
  // Prioritize teacher-supplied keys from Cài đặt khóa AI first, then fallback/rotate with clean env keys
  for (const k of [...teacherKeys, ...envKeys]) {
    if (!seen.has(k)) {
      seen.add(k);
      apiKeys.push(k);
    }
  }

  const configuredModel = stripAllSurroundingQuotes(String(env.VITE_GEMINI_MODEL ?? ''));
  const model = configuredModel || DEFAULT_GEMINI_MODEL;

  return { apiKeys, model };
}

function getGroqConfig(): { apiKeys: string[]; model: string } {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const teacherKeys = parseApiKeyList(readBrowserStorage(TEACHER_GROQ_KEY_STORAGE));
  const envKeys = getEnvGroqKeys();
  const seen = new Set<string>();
  const apiKeys: string[] = [];
  for (const k of [...teacherKeys, ...envKeys]) {
    if (!seen.has(k)) {
      seen.add(k);
      apiKeys.push(k);
    }
  }
  const configuredModel = stripAllSurroundingQuotes(String(env.VITE_GROQ_MODEL ?? ''));
  const model = configuredModel || DEFAULT_GROQ_MODEL;
  return { apiKeys, model };
}

export interface AiKeyDiagnostics {
  teacherGeminiCount: number;
  envGeminiCount: number;
  totalGeminiCount: number;
  teacherGroqCount: number;
  envGroqCount: number;
  totalGroqCount: number;
  model: string;
  groqModel: string;
  teacherGeminiPreviews: string[];
  envGeminiPreviews: string[];
  hasInvalidEnvPlaceholder: boolean;
}

export function getAiKeyDiagnostics(): AiKeyDiagnostics {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const rawEnvGemini = String(env.VITE_GEMINI_API_KEY ?? '').trim();
  const teacherGemini = parseApiKeyList(readBrowserStorage(TEACHER_GEMINI_KEY_STORAGE));
  const envGemini = getEnvGeminiKeys();
  const teacherGroq = parseApiKeyList(readBrowserStorage(TEACHER_GROQ_KEY_STORAGE));
  const envGroq = getEnvGroqKeys();
  const { apiKeys: totalGemini, model } = getGeminiConfig();
  const { apiKeys: totalGroq, model: groqModel } = getGroqConfig();

  return {
    teacherGeminiCount: teacherGemini.length,
    envGeminiCount: envGemini.length,
    totalGeminiCount: totalGemini.length,
    teacherGroqCount: teacherGroq.length,
    envGroqCount: envGroq.length,
    totalGroqCount: totalGroq.length,
    model,
    groqModel,
    teacherGeminiPreviews: teacherGemini.map(maskApiKey),
    envGeminiPreviews: envGemini.map(maskApiKey),
    hasInvalidEnvPlaceholder: Boolean(rawEnvGemini) && envGemini.length === 0,
  };
}

export async function testGeminiApiKeyConnection(
  rawKeyInput?: string
): Promise<{ ok: boolean; model: string; message: string; keyCount: number }> {
  const { model } = getGeminiConfig();
  const keysToTest =
    typeof rawKeyInput === 'string' && rawKeyInput.trim().length > 0
      ? parseApiKeyList(rawKeyInput)
      : getGeminiConfig().apiKeys;

  if (keysToTest.length === 0) {
    return {
      ok: false,
      model,
      keyCount: 0,
      message:
        'Chưa tìm thấy khóa Gemini API hợp lệ (khóa thường bắt đầu bằng AIzaSy... dài ~39 ký tự).',
    };
  }

  let validCount = 0;
  const errors: string[] = [];

  for (const key of keysToTest) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15_000);
    try {
      const resp = await fetch(buildGeminiEndpoint(model, key), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'OK' }] }],
          generationConfig: { maxOutputTokens: 4 },
        }),
        signal: controller.signal,
      });
      const data = (await resp.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      if (resp.ok) {
        validCount += 1;
        geminiKeyCooldowns.delete(`AUTH::${key}`);
        geminiKeyCooldowns.delete(`${model}::${key}`);
      } else {
        const msg = data?.error?.message || `HTTP ${resp.status}`;
        errors.push(`${maskApiKey(key)}: (${resp.status}) ${msg}`);
      }
    } catch (err) {
      errors.push(
        `${maskApiKey(key)}: ${err instanceof Error ? err.message : 'Lỗi kết nối mạng'}`
      );
    } finally {
      window.clearTimeout(timer);
    }
  }

  if (validCount > 0) {
    return {
      ok: true,
      model,
      keyCount: validCount,
      message:
        errors.length === 0
          ? `Kết nối thành công ${validCount}/${keysToTest.length} khóa với model ${model}.`
          : `Có ${validCount}/${keysToTest.length} khóa hoạt động tốt (khóa lỗi: ${errors.join('; ')}).`,
    };
  }

  return {
    ok: false,
    model,
    keyCount: 0,
    message: `Kiểm tra thất bại: ${errors.join(' | ')}`,
  };
}

function hasGroqConfigured(): boolean {
  return getGroqConfig().apiKeys.length > 0;
}

function isDailyQuotaMessage(msg: string): boolean {
  return /per\s*day|daily|rpd|requests_per_day|quota\s*exceeded|exceeded\s*your\s*current\s*quota/i.test(
    msg
  );
}

function buildGeminiEndpoint(model: string, apiKey: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseAiJson<T = Record<string, unknown>>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '{}').trim();
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!stripped) return {} as T;
  try {
    return JSON.parse(stripped) as T;
  } catch {
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Phản hồi từ AI không đúng định dạng JSON hợp lệ.');
  }
}

async function resolveImageSourceToInlineData(
  source: string
): Promise<{ mimeType: string; data: string } | null> {
  const raw = String(source || '').trim();
  if (!raw) return null;

  const dataUrlMatch = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUrlMatch) {
    return { mimeType: dataUrlMatch[1], data: dataUrlMatch[2] };
  }

  if (/^https?:\/\//i.test(raw)) {
    try {
      const resp = await fetch(raw);
      if (!resp.ok) return null;
      const blob = await resp.blob();
      const mimeType = blob.type || 'image/jpeg';
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh.'));
        reader.readAsDataURL(blob);
      });
      const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        return { mimeType: match[1] || mimeType, data: match[2] };
      }
      return null;
    } catch {
      return null;
    }
  }

  return { mimeType: 'image/jpeg', data: raw };
}

function getGeminiAuthCooldownKey(apiKey: string): string {
  return `AUTH::${apiKey}`;
}

function getGeminiModelCooldownKey(modelName: string, apiKey: string): string {
  return `${modelName}::${apiKey}`;
}

async function callGeminiDirect(params: {
  parts: GeminiPart[];
  generationConfig?: Record<string, unknown>;
  timeoutMs?: number;
  preferredSlot?: number;
}): Promise<{ text: string; model: string }> {
  const { apiKeys, model: primaryModel } = getGeminiConfig();
  if (apiKeys.length === 0) {
    throw new AllGeminiKeysExhaustedError(
      'Chưa có khóa Gemini API hợp lệ. Vui lòng bấm "Cài đặt khóa AI" ở Cổng giáo viên để dán mã khóa AIzaSy... hoặc kiểm tra VITE_GEMINI_API_KEY.'
    );
  }

  const startIdx =
    typeof params.preferredSlot === 'number' && Number.isFinite(params.preferredSlot)
      ? Math.abs(Math.floor(params.preferredSlot)) % apiKeys.length
      : geminiRoundRobinCursor % apiKeys.length;
  geminiRoundRobinCursor = (startIdx + 1) % apiKeys.length;

  const rotatedKeys = [
    ...apiKeys.slice(startIdx),
    ...apiKeys.slice(0, startIdx),
  ];

  const modelChain = Array.from(new Set([primaryModel, ...FALLBACK_GEMINI_MODELS]));

  let sawRateLimitAcrossAll = false;
  let sawAuthErrorAcrossAll = false;
  let sawServerOverloadAcrossAll = false;
  let lastError: Error | null = null;

  for (let modelIdx = 0; modelIdx < modelChain.length; modelIdx++) {
    const activeModel = modelChain[modelIdx];
    const now = Date.now();

    // Filter out globally auth-failed keys first, then check per-model rate-limit cooldown
    const validAuthKeys = rotatedKeys.filter((k) => {
      const authCd = geminiKeyCooldowns.get(getGeminiAuthCooldownKey(k));
      return !authCd || now >= authCd.untilMs;
    });

    if (validAuthKeys.length === 0) {
      sawAuthErrorAcrossAll = true;
      continue;
    }

    const readyKeys = validAuthKeys.filter((k) => {
      const cd = geminiKeyCooldowns.get(getGeminiModelCooldownKey(activeModel, k));
      return !cd || now >= cd.untilMs;
    });

    let candidateKeys = readyKeys;
    if (candidateKeys.length === 0) {
      const entries = validAuthKeys
        .map((k) => ({
          key: k,
          cd: geminiKeyCooldowns.get(getGeminiModelCooldownKey(activeModel, k))!,
        }))
        .filter((e) => Boolean(e.cd));
      const hasProbeableRpmKey = entries.some(
        (e) => !e.cd.isDailyQuota && now - e.cd.setAtMs >= 25_000
      );
      if (!hasProbeableRpmKey) {
        sawRateLimitAcrossAll = true;
        continue;
      }
      entries.sort((a, b) => a.cd.untilMs - b.cd.untilMs);
      candidateKeys = [entries[0].key];
    }

    // Track 503 overload retries per model: primary gets 2 retries (3s each), fallback gets 1 retry (1.5s)
    const max503Retries = modelIdx === 0 ? GEMINI_503_MAX_RETRIES : 1;
    let retries503Used = 0;
    let keyIdx = 0;

    while (keyIdx < candidateKeys.length) {
      const apiKey = candidateKeys[keyIdx];
      const url = buildGeminiEndpoint(activeModel, apiKey);
      const controller = new AbortController();
      const timer = window.setTimeout(
        () => controller.abort(),
        params.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS
      );

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: params.parts }],
            generationConfig: params.generationConfig ?? {
              responseMimeType: 'application/json',
            },
          }),
          signal: controller.signal,
        });

        const data = (await response.json().catch(() => ({}))) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
            finishReason?: string;
          }>;
          error?: { message?: string; status?: string; code?: number };
        };

        if (!response.ok) {
          const errMsg = data?.error?.message || `HTTP ${response.status}`;

          if (response.status === 429) {
            sawRateLimitAcrossAll = true;
            const isDaily = isDailyQuotaMessage(errMsg);
            geminiKeyCooldowns.set(getGeminiModelCooldownKey(activeModel, apiKey), {
              untilMs: Date.now() + (isDaily ? DAILY_QUOTA_COOLDOWN_MS : RPM_COOLDOWN_MS),
              setAtMs: Date.now(),
              isDailyQuota: isDaily,
              lastError: errMsg,
            });
            lastError = new Error(
              `Gemini API (${activeModel}) đang giới hạn tần suất (429): ${errMsg}`
            );
            keyIdx += 1;
            continue;
          }

          if (
            response.status === 401 ||
            response.status === 403 ||
            (response.status === 400 && /api\s*key\s*not\s*valid/i.test(errMsg))
          ) {
            sawAuthErrorAcrossAll = true;
            geminiKeyCooldowns.set(getGeminiAuthCooldownKey(apiKey), {
              untilMs: Date.now() + AUTH_ERROR_COOLDOWN_MS,
              setAtMs: Date.now(),
              isDailyQuota: true,
              lastError: errMsg,
            });
            lastError = new Error(
              `Khóa Gemini API không hợp lệ hoặc chưa cấp quyền (${response.status}): ${errMsg}. Hãy bấm "Cài đặt khóa AI" để dán mã khóa AIzaSy... mới.`
            );
            keyIdx += 1;
            continue;
          }

          if (response.status === 503 || response.status >= 500) {
            sawServerOverloadAcrossAll = true;
            lastError = new Error(
              `Máy chủ Gemini (${activeModel}) đang quá tải (${response.status}): ${errMsg}`
            );
            if (retries503Used < max503Retries) {
              retries503Used += 1;
              await sleep(modelIdx === 0 ? GEMINI_503_RETRY_DELAY_MS : 1_200);
              if (candidateKeys.length > 1) {
                keyIdx = (keyIdx + 1) % candidateKeys.length;
              }
              continue;
            }
            // Exhausted 503 retries on this model -> break key loop and switch immediately to fallback model
            break;
          }

          if (response.status === 404) {
            lastError = new Error(
              `Không tìm thấy model Gemini "${activeModel}" (404): ${errMsg}`
            );
            // Try fallback model instead of failing hard if a preview/lite alias is unavailable
            break;
          }

          throw new Error(`Lỗi Gemini API (${response.status}): ${errMsg}`);
        }

        geminiKeyCooldowns.delete(getGeminiAuthCooldownKey(apiKey));
        geminiKeyCooldowns.delete(getGeminiModelCooldownKey(activeModel, apiKey));

        const text = (data?.candidates?.[0]?.content?.parts || [])
          .map((p) => (typeof p?.text === 'string' ? p.text : ''))
          .join('');

        if (!text.trim()) {
          throw new Error(`Gemini API (${activeModel}) trả về phản hồi trống.`);
        }

        return { text, model: activeModel };
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          lastError = new Error(
            `Kết nối Gemini API (${activeModel}) vượt quá thời gian chờ. Đang chuyển model dự phòng...`
          );
          sawServerOverloadAcrossAll = true;
          break;
        }
        if (err instanceof AllGeminiKeysExhaustedError) {
          throw err;
        }
        const normalizedErr = err instanceof Error ? err : new Error(String(err));
        if (normalizedErr !== lastError) {
          throw normalizedErr;
        }
      } finally {
        window.clearTimeout(timer);
      }
    }
  }

  if (sawRateLimitAcrossAll && !sawAuthErrorAcrossAll) {
    throw new AllGeminiKeysExhaustedError(
      `Tất cả ${apiKeys.length} khóa Gemini API (cả model chính và dự phòng) đều đã chạm giới hạn tần suất / hết lượt trong ngày (429).`
    );
  }

  if (sawAuthErrorAcrossAll && !sawRateLimitAcrossAll && !sawServerOverloadAcrossAll) {
    throw new AllGeminiKeysExhaustedError(
      lastError?.message ||
        'Khóa Gemini API không hợp lệ (401/403). Vui lòng bấm "Cài đặt khóa AI" để dán mã khóa AIzaSy... hợp lệ.'
    );
  }

  throw (
    lastError ||
    new Error(
      sawServerOverloadAcrossAll
        ? 'Máy chủ Gemini (kể cả model dự phòng) đang quá tải (503). Vui lòng thử lại sau ít phút.'
        : 'Không thể kết nối Gemini API bằng các khóa hiện có.'
    )
  );
}

async function callGroqDirectJson<T>(
  prompt: string,
  timeoutMs?: number
): Promise<{ parsed: T; attribution: AiLaneAttribution }> {
  const { apiKeys, model } = getGroqConfig();
  if (apiKeys.length === 0) {
    throw new Error(
      'Chưa cấu hình VITE_GROQ_API_KEY để dùng chế độ dự phòng Groq.'
    );
  }

  const now = Date.now();
  const startIdx = groqRoundRobinCursor % apiKeys.length;
  groqRoundRobinCursor = (startIdx + 1) % apiKeys.length;
  const rotated = [...apiKeys.slice(startIdx), ...apiKeys.slice(0, startIdx)];
  const ready = rotated.filter((k) => {
    const cd = groqKeyCooldowns.get(k);
    return !cd || now >= cd.untilMs;
  });
  const candidates = ready.length > 0 ? ready : rotated;

  let lastError: Error | null = null;

  for (const groqKey of candidates) {
    const sendGroqRequest = async (useJsonFormat: boolean): Promise<string> => {
      const controller = new AbortController();
      const timer = window.setTimeout(
        () => controller.abort(),
        timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS
      );
      try {
        const body: Record<string, unknown> = {
          model,
          messages: [
            {
              role: 'system',
              content:
                'Bạn là giáo viên THPT chấm bài và phân tích bài làm chính xác. Luôn trả về ĐÚNG 1 JSON object hợp lệ theo đúng cấu trúc được yêu cầu, không giải thích thêm ngoài JSON.',
            },
            { role: 'user', content: prompt },
          ],
          temperature: 0.15,
        };
        if (useJsonFormat) {
          body.response_format = { type: 'json_object' };
        }

        const resp = await fetch(GROQ_CHAT_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        const data = (await resp.json().catch(() => ({}))) as {
          choices?: Array<{ message?: { content?: string } }>;
          error?: { message?: string; type?: string; code?: string };
        };

        if (!resp.ok) {
          const msg = data?.error?.message || `HTTP ${resp.status}`;
          if (
            resp.status === 400 &&
            useJsonFormat &&
            /response_format|json/i.test(msg)
          ) {
            return await sendGroqRequest(false);
          }
          const err = new Error(`Groq (${resp.status}): ${msg}`) as Error & {
            status?: number;
          };
          err.status = resp.status;
          throw err;
        }

        const content = String(data?.choices?.[0]?.message?.content || '');
        if (!content.trim()) {
          throw new Error('Groq API trả về phản hồi trống.');
        }
        return content;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw new Error('Kết nối Groq API vượt quá thời gian chờ.');
        }
        throw err instanceof Error ? err : new Error(String(err));
      } finally {
        window.clearTimeout(timer);
      }
    };

    try {
      const rawText = await sendGroqRequest(true);
      groqKeyCooldowns.delete(groqKey);
      return {
        parsed: parseAiJson<T>(rawText),
        attribution: {
          provider: 'Groq',
          model,
          laneLabel: `Groq (${model})`,
        },
      };
    } catch (err) {
      const status = (err as { status?: number })?.status;
      const normalized = err instanceof Error ? err : new Error(String(err));
      if (status === 429) {
        groqKeyCooldowns.set(groqKey, {
          untilMs: Date.now() + RPM_COOLDOWN_MS,
          lastError: normalized.message,
        });
        lastError = normalized;
        continue;
      }
      if (status === 401 || status === 403) {
        groqKeyCooldowns.set(groqKey, {
          untilMs: Date.now() + AUTH_ERROR_COOLDOWN_MS,
          lastError: normalized.message,
        });
        lastError = normalized;
        continue;
      }
      throw normalized;
    }
  }

  throw lastError || new Error('Không thể kết nối Groq API.');
}

async function callGeminiDirectJson<T>(
  prompt: string,
  extraParts: GeminiPart[] = [],
  responseSchema?: Record<string, unknown>,
  timeoutMs?: number,
  preferredSlot?: number
): Promise<{ parsed: T; model: string; attribution: AiLaneAttribution }> {
  try {
    const { text, model } = await callGeminiDirect({
      parts: [...extraParts, { text: prompt }],
      generationConfig: {
        responseMimeType: 'application/json',
        ...(responseSchema ? { responseSchema } : {}),
      },
      timeoutMs,
      preferredSlot,
    });
    return {
      parsed: parseAiJson<T>(text),
      model,
      attribution: {
        provider: 'Google Gemini',
        model,
        laneLabel: `Gemini (${model})`,
      },
    };
  } catch (err) {
    if (err instanceof AllGeminiKeysExhaustedError) {
      if (extraParts.length === 0 && hasGroqConfigured()) {
        const groqResult = await callGroqDirectJson<T>(prompt, timeoutMs);
        return {
          parsed: groqResult.parsed,
          model: groqResult.attribution.model,
          attribution: groqResult.attribution,
        };
      }
      if (extraParts.length > 0) {
        throw new Error(
          `${err.message} Bài làm có chứa ảnh/PDF nên không thể chuyển sang Groq dạng chữ; vui lòng thêm khóa Gemini mới hoặc chờ hết giới hạn.`
        );
      }
    }
    throw err;
  }
}

// 1. Analyze student performance across every question & response time
export interface AnalyzeStudentInput {
  studentName: string;
  examTitle: string;
  totalScore: number;
  maxScore: number;
  durationSeconds: number;
  violationCount: number;
  preferredSlot?: number;
  effortSummary?: {
    level: string;
    riskScore: number;
    reasons: string[];
  };
  questionSummaries: Array<{
    questionNumber: number;
    type: string;
    promptSnippet: string;
    timeSpentSeconds: number;
    classAvgSeconds: number;
    classCorrectPct: number;
    score: number;
    maxScore: number;
    isCorrect: boolean;
    suspectedFastGuess: boolean;
  }>;
}

export interface AnalyzeStudentOutput {
  analysis: string;
  suggestedComment: string;
  analyzedBy?: AiLaneAttribution;
}

export async function analyzeStudentWithAi(
  input: AnalyzeStudentInput
): Promise<AnalyzeStudentOutput> {
  if (!input.studentName || !input.examTitle || !Array.isArray(input.questionSummaries)) {
    throw new Error('Thiếu dữ liệu bài làm để phân tích.');
  }

  const minutes = Math.floor((input.durationSeconds || 0) / 60);
  const seconds = (input.durationSeconds || 0) % 60;
  const effortNote = input.effortSummary
    ? `Đánh giá mức độ tập trung: ${input.effortSummary.level} (${input.effortSummary.reasons.join('; ')}).`
    : '';

  const prompt = `Bạn là giáo viên THPT đang phân tích kết quả làm bài của học sinh "${input.studentName}" cho đề "${input.examTitle}".
Thông tin tổng quan:
- Điểm số: ${input.totalScore}/${input.maxScore}
- Thời gian làm bài: ${minutes} phút ${seconds} giây
- Số lần vi phạm rời màn hình: ${input.violationCount}
${effortNote}

Chi tiết từng câu hỏi:
${JSON.stringify(input.questionSummaries.slice(0, 60))}

Yêu cầu trả về ĐÚNG 1 JSON object gồm:
- "analysis": Phân tích ngắn gọn, rõ ràng bằng tiếng Việt (3-4 gạch đầu dòng về điểm mạnh, phần kiến thức cần củng cố và tốc độ làm bài).
- "suggestedComment": Lời phê ngắn gọn 1-2 câu (tối đa 180 ký tự, văn phong sư phạm tích cực, không dùng ký hiệu markdown hay LaTeX).`;

  const { parsed, attribution } = await callGeminiDirectJson<{
    analysis?: string;
    suggestedComment?: string;
  }>(
    prompt,
    [],
    {
      type: SchemaType.OBJECT,
      properties: {
        analysis: { type: SchemaType.STRING },
        suggestedComment: { type: SchemaType.STRING },
      },
      required: ['analysis', 'suggestedComment'],
    },
    undefined,
    input.preferredSlot
  );

  return {
    analysis: String(parsed.analysis || '').trim(),
    suggestedComment: sanitizeConciseRemark(parsed.suggestedComment || '', 195),
    analyzedBy: attribution,
  };
}

// 2. Grade essay / short-answer responses (ALL items of 1 student bundled into 1 single AI call; text-only automatically falls back to Groq on 429)
export interface GradeEssayItemInput {
  questionId: string;
  questionIndex?: number;
  isSharedMultiQuestionImage?: boolean;
  prompt: string;
  barem?: string;
  correctAnswer?: string;
  explanation?: string;
  studentAnswer?: string;
  imageBase64?: string;
  imageMimeType?: string;
  imageDataUrl?: string;
  imageUrls?: string[];
  maxScore: number;
}

export interface GradeEssayInput {
  studentName: string;
  examTitle?: string;
  customBarem?: string;
  preferredSlot?: number;
  items: GradeEssayItemInput[];
}

export interface GradeEssayItemResult {
  questionId: string;
  proposedScore: number;
  recognizedText: string;
  feedback: string;
  shortSummary?: string;
  breakdown: EssayCriterionResult[];
}

export interface GradeEssayOutput {
  results: GradeEssayItemResult[];
  overallNote: string;
  gradedBy?: AiLaneAttribution;
  failedQuestionIds?: string[];
}

async function collectEssayItemImages(
  item: GradeEssayItemInput
): Promise<Array<{ mimeType: string; data: string }>> {
  const images: Array<{ mimeType: string; data: string }> = [];
  const seenData = new Set<string>();

  const pushUnique = (img: { mimeType: string; data: string } | null) => {
    if (!img || !img.data) return;
    const key = img.data.slice(0, 120);
    if (seenData.has(key)) return;
    seenData.add(key);
    images.push(img);
  };

  if (item.imageBase64) {
    pushUnique({
      mimeType: item.imageMimeType || 'image/jpeg',
      data: item.imageBase64,
    });
  }

  if (Array.isArray(item.imageUrls)) {
    for (const url of item.imageUrls) {
      if (images.length >= 2) break;
      pushUnique(await resolveImageSourceToInlineData(url));
    }
  }

  if (item.imageDataUrl && images.length === 0) {
    pushUnique(await resolveImageSourceToInlineData(item.imageDataUrl));
  }

  return images.slice(0, 2);
}

function buildBlankEssayResult(questionId: string, maxScore: number): GradeEssayItemResult {
  const maxS = Math.max(0.1, Number(maxScore || 1));
  const q1 = Number((maxS * 0.25).toFixed(2));
  const q2 = Number((maxS * 0.25).toFixed(2));
  const q3 = Number((maxS * 0.25).toFixed(2));
  const q4 = Number((maxS - q1 - q2 - q3).toFixed(2));
  return {
    questionId,
    proposedScore: 0,
    recognizedText: '(Học sinh bỏ trống bài làm)',
    feedback: 'Học sinh chưa nhập bài làm hoặc chưa nộp ảnh cho câu này.',
    shortSummary: 'Chưa làm bài tự luận.',
    breakdown: [
      { criterion: 'Công thức / Phương pháp giải', score: 0, maxScore: q1, met: false },
      { criterion: 'Thay số & Biến đổi', score: 0, maxScore: q2, met: false },
      { criterion: 'Đáp số chính xác', score: 0, maxScore: q3, met: false },
      { criterion: 'Đơn vị & Kết luận', score: 0, maxScore: q4, met: false },
    ],
  };
}

export async function gradeEssayWithAi(
  input: GradeEssayInput
): Promise<GradeEssayOutput> {
  if (!input.studentName || !Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('Không có câu tự luận / ảnh bài làm để chấm.');
  }

  const resultsByQId = new Map<string, GradeEssayItemResult>();
  const nonBlankEntries: Array<{
    item: GradeEssayItemInput;
    maxS: number;
    studentText: string;
    imageLabels: string[];
  }> = [];

  // Deduplicate images across questions (saves tokens when 2 questions share 1 photo)
  const imageKeyToLabel = new Map<string, string>();
  const extraParts: GeminiPart[] = [];
  let imageCounter = 0;

  for (const item of input.items) {
    const qId = String(item.questionId);
    const maxS = Math.max(0.1, Number(item.maxScore || 1));
    const itemImages = await collectEssayItemImages(item);
    const studentText = String(item.studentAnswer || '').trim();
    const hasText = studentText.length > 0;

    if (itemImages.length === 0 && !hasText) {
      resultsByQId.set(qId, buildBlankEssayResult(qId, maxS));
      continue;
    }

    const imageLabels: string[] = [];
    for (const img of itemImages) {
      const dedupKey = `${img.mimeType}:${img.data.length}:${img.data.slice(0, 140)}:${img.data.slice(-40)}`;
      let label = imageKeyToLabel.get(dedupKey);
      if (!label) {
        imageCounter += 1;
        label = `Ảnh #${imageCounter}`;
        imageKeyToLabel.set(dedupKey, label);
        extraParts.push({ text: `[${label}]` });
        extraParts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.data,
          },
        });
      }
      imageLabels.push(label);
    }

    nonBlankEntries.push({
      item,
      maxS,
      studentText,
      imageLabels,
    });
  }

  if (nonBlankEntries.length === 0) {
    const ordered = input.items
      .map((it) => resultsByQId.get(String(it.questionId)))
      .filter((r): r is GradeEssayItemResult => Boolean(r));
    const { model } = getGeminiConfig();
    return {
      results: ordered,
      overallNote: 'Học sinh chưa làm các câu tự luận.',
      gradedBy: {
        provider: 'Google Gemini',
        model,
        laneLabel: `Gemini (${model})`,
      },
    };
  }

  const questionBlocks = nonBlankEntries
    .map((entry, idx) => {
      const { item, maxS, studentText, imageLabels } = entry;
      const baremText = [
        item.barem,
        input.customBarem,
        item.correctAnswer,
        item.explanation,
      ]
        .filter((v) => typeof v === 'string' && v.trim().length > 0)
        .join('\n');

      const qTitle = item.questionIndex
        ? `Câu ${item.questionIndex}`
        : `Câu hỏi #${idx + 1}`;
      const imageDesc =
        imageLabels.length > 0
          ? `${imageLabels.join(', ')}${
              item.isSharedMultiQuestionImage
                ? ` (Ảnh chụp chung nhiều câu — CHỈ đọc và chấm phần bài làm thuộc ${qTitle}; nếu ảnh không có bài làm cho câu này thì cho 0 điểm)`
                : imageLabels.length > 1
                  ? ` (Học sinh nộp ${imageLabels.length} ảnh nối tiếp cho câu này, đọc đủ cả ${imageLabels.length} ảnh)`
                  : ''
            }`
          : 'Không có ảnh — chỉ chấm bài làm văn bản/công thức bên dưới';

      return `--- MỤC ${idx + 1} ---
- questionId (BẮT BUỘC giữ nguyên chính xác): "${String(item.questionId)}"
- Tên câu: ${qTitle}
- Thang điểm tối đa: ${maxS}
- Đề bài: ${item.prompt}
- Đáp án / Barem chuẩn của giáo viên:
${baremText || '(Chấm theo chuẩn 4 bước: Công thức/phương pháp, thay số/biến đổi, đáp số, đơn vị & kết luận)'}
- Bài làm gõ chữ của học sinh: ${studentText || '(Không nhập chữ — đọc từ ảnh đính kèm)'}
- Ảnh bài làm đính kèm: ${imageDesc}`;
    })
    .join('\n\n');

  const unifiedPrompt = `Bạn là giáo viên THPT đang chấm toàn bộ phần tự luận / trả lời ngắn của học sinh "${input.studentName}" trong đề "${
    input.examTitle || ''
  }" chỉ trong 1 lượt duy nhất.
Tổng số câu cần chấm: ${nonBlankEntries.length} câu.
${input.customBarem?.trim() ? `Lưu ý barem chung của giáo viên: ${input.customBarem.trim()}\n` : ''}
Danh sách tất cả các câu cần chấm:

${questionBlocks}

YÊU CẦU TRẢ VỀ ĐÚNG 1 JSON OBJECT HỢP LỆ theo cấu trúc:
{
  "overallNote": "Nhận xét tổng quan ngắn gọn 1 câu dành cho học sinh (<= 160 ký tự, không markdown/LaTeX)",
  "results": [
    {
      "questionId": "<giữ nguyên chính xác questionId của từng câu>",
      "recognizedText": "<đọc/tóm tắt đầy đủ bài làm của học sinh ở câu đó (cả chữ gõ và chữ viết tay trong ảnh nếu có)>",
      "proposedScore": <số điểm đề xuất từ 0 đến maxScore của câu đó>,
      "feedback": "<nhận xét chi tiết chỉ rõ ý đúng, chỗ sai hoặc thiếu theo barem>",
      "shortSummary": "<nhận xét ngắn gọn 1 câu <= 140 ký tự, không markdown/LaTeX>",
      "breakdown": [
        { "criterion": "<tên tiêu chí>", "score": <điểm đạt>, "maxScore": <điểm tối đa tiêu chí>, "met": <true|false> }
      ]
    }
  ]
}
Lưu ý quan trọng: Mảng "results" phải chứa ĐỦ ${nonBlankEntries.length} phần tử tương ứng đúng từng "questionId" đã liệt kê ở trên; tổng điểm các tiêu chí trong "breakdown" của mỗi câu không vượt quá thang điểm tối đa của câu đó.`;

  const { parsed, attribution } = await callGeminiDirectJson<{
    overallNote?: string;
    results?: Array<{
      questionId?: string;
      recognizedText?: string;
      proposedScore?: number;
      feedback?: string;
      shortSummary?: string;
      breakdown?: EssayCriterionResult[];
    }>;
  }>(
    unifiedPrompt,
    extraParts,
    {
      type: SchemaType.OBJECT,
      properties: {
        overallNote: { type: SchemaType.STRING },
        results: {
          type: SchemaType.ARRAY,
          items: {
            type: SchemaType.OBJECT,
            properties: {
              questionId: { type: SchemaType.STRING },
              recognizedText: { type: SchemaType.STRING },
              proposedScore: { type: SchemaType.NUMBER },
              feedback: { type: SchemaType.STRING },
              shortSummary: { type: SchemaType.STRING },
              breakdown: {
                type: SchemaType.ARRAY,
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    criterion: { type: SchemaType.STRING },
                    score: { type: SchemaType.NUMBER },
                    maxScore: { type: SchemaType.NUMBER },
                    met: { type: SchemaType.BOOLEAN },
                  },
                  required: ['criterion', 'score', 'maxScore', 'met'],
                },
              },
            },
            required: [
              'questionId',
              'recognizedText',
              'proposedScore',
              'feedback',
              'shortSummary',
              'breakdown',
            ],
          },
        },
      },
      required: ['overallNote', 'results'],
    },
    Math.max(DEFAULT_FETCH_TIMEOUT_MS, 90_000),
    input.preferredSlot
  );

  const rawResults = Array.isArray(parsed.results) ? parsed.results : [];
  const rawById = new Map<string, (typeof rawResults)[number]>();
  for (const r of rawResults) {
    if (r?.questionId !== undefined && r?.questionId !== null) {
      rawById.set(String(r.questionId).trim(), r);
    }
  }

  const failedQuestionIds: string[] = [];

  nonBlankEntries.forEach((entry, idx) => {
    const qId = String(entry.item.questionId);
    const matched =
      rawById.get(qId.trim()) ??
      (rawResults.length === nonBlankEntries.length ? rawResults[idx] : undefined);

    if (!matched) {
      failedQuestionIds.push(qId);
      return;
    }

    const rawBreakdown = Array.isArray(matched.breakdown) ? matched.breakdown : [];
    const sumBreakdown = rawBreakdown.reduce(
      (sum, b) => sum + Number(b?.score || 0),
      0
    );
    const effectiveScore =
      rawBreakdown.length > 0 && Number.isFinite(sumBreakdown) && sumBreakdown >= 0
        ? sumBreakdown
        : Number(matched.proposedScore || 0);
    const clampedScore = Math.min(Math.max(effectiveScore, 0), entry.maxS);

    resultsByQId.set(qId, {
      questionId: qId,
      proposedScore: Number(clampedScore.toFixed(2)),
      recognizedText: String(matched.recognizedText || ''),
      feedback: String(matched.feedback || ''),
      shortSummary: sanitizeConciseRemark(
        matched.shortSummary || matched.feedback || '',
        155
      ),
      breakdown: rawBreakdown,
    });
  });

  const orderedResults = input.items
    .map((it) => resultsByQId.get(String(it.questionId)))
    .filter((r): r is GradeEssayItemResult => Boolean(r));

  if (orderedResults.length === 0) {
    throw new Error('AI không trả về kết quả chấm hợp lệ cho câu hỏi nào.');
  }

  const overallNote = parsed.overallNote?.trim()
    ? sanitizeConciseRemark(parsed.overallNote, 195)
    : orderedResults.length === 1
      ? sanitizeConciseRemark(
          orderedResults[0].shortSummary || orderedResults[0].feedback,
          195
        )
      : sanitizeConciseRemark(
          orderedResults
            .map((r) => r.shortSummary || r.feedback)
            .filter(Boolean)
            .slice(0, 2)
            .join(' '),
          195
        );

  return {
    results: orderedResults,
    overallNote,
    gradedBy: attribution,
    ...(failedQuestionIds.length > 0 ? { failedQuestionIds } : {}),
  };
}

// 3. Standalone Photo Essay Grader
export interface GradePhotoInput {
  imageBase64: string;
  imageMimeType?: string;
  promptText?: string;
  rubricText?: string;
  maxScore?: number;
  preferredSlot?: number;
}

export interface GradePhotoOutput {
  recognizedText: string;
  score: number;
  breakdown: EssayCriterionResult[];
  strengths: string;
  mistakes: string;
  teacherComment: string;
  gradedBy?: AiLaneAttribution;
}

export async function gradePhotoWithAi(
  input: GradePhotoInput
): Promise<GradePhotoOutput> {
  if (!input.imageBase64) {
    throw new Error('Vui lòng chọn ảnh chụp bài làm để AI chấm.');
  }

  const maxS = Math.min(Math.max(Number(input.maxScore || 10), 0.25), 100);
  const { parsed, model } = await callGeminiDirectJson<{
    recognizedText?: string;
    score?: number;
    breakdown?: EssayCriterionResult[];
    strengths?: string;
    mistakes?: string;
    teacherComment?: string;
  }>(
    `Đọc ảnh bài làm tự luận viết tay và chấm theo barem trên thang điểm ${maxS}.
Đề bài: ${input.promptText || '(Tự nhận diện trong ảnh)'}
Barem / Đáp án giáo viên: ${
      input.rubricText || '(Công thức, thay số/đổi đơn vị, đáp số, đơn vị kết quả)'
    }
Trả về ĐÚNG 1 JSON object gồm: recognizedText, score, breakdown ([{criterion, score, maxScore, met}]), strengths, mistakes, teacherComment.`,
    [
      {
        inlineData: {
          mimeType: input.imageMimeType || 'image/jpeg',
          data: input.imageBase64,
        },
      },
    ],
    {
      type: SchemaType.OBJECT,
      properties: {
        recognizedText: { type: SchemaType.STRING },
        score: { type: SchemaType.NUMBER },
        breakdown: {
          type: SchemaType.ARRAY,
          items: {
            type: SchemaType.OBJECT,
            properties: {
              criterion: { type: SchemaType.STRING },
              score: { type: SchemaType.NUMBER },
              maxScore: { type: SchemaType.NUMBER },
              met: { type: SchemaType.BOOLEAN },
            },
            required: ['criterion', 'score', 'maxScore', 'met'],
          },
        },
        strengths: { type: SchemaType.STRING },
        mistakes: { type: SchemaType.STRING },
        teacherComment: { type: SchemaType.STRING },
      },
      required: [
        'recognizedText',
        'score',
        'breakdown',
        'strengths',
        'mistakes',
        'teacherComment',
      ],
    }
  );

  const rawBreakdown = Array.isArray(parsed.breakdown) ? parsed.breakdown : [];
  const sum = rawBreakdown.reduce((s, b) => s + Number(b?.score || 0), 0);
  const effectiveScore =
    rawBreakdown.length > 0 && Number.isFinite(sum) && sum >= 0
      ? sum
      : Number(parsed.score || 0);

  return {
    recognizedText: String(parsed.recognizedText || ''),
    score: Number(Math.min(Math.max(effectiveScore, 0), maxS).toFixed(2)),
    breakdown: rawBreakdown,
    strengths: String(parsed.strengths || ''),
    mistakes: String(parsed.mistakes || ''),
    teacherComment: sanitizeConciseRemark(parsed.teacherComment || '', 195),
    gradedBy: {
      provider: 'Google Gemini',
      model,
      laneLabel: `Gemini (${model})`,
    },
  };
}

// 4. Generate exam questions from topic/sample text
export interface GenerateExamInput {
  subject: string;
  topic: string;
  mcqCount?: number;
  tfCount?: number;
  shortCount?: number;
  essayCount?: number;
  referenceContext?: ReferenceContextPayload;
}

export interface GenerateExamOutput {
  title?: string;
  questions: Array<Partial<ExamQuestion>>;
}

export async function generateExamWithAi(
  input: GenerateExamInput
): Promise<GenerateExamOutput> {
  if (!input.subject?.trim() || !input.topic?.trim()) {
    throw new Error('Vui lòng nhập môn học và chủ đề đề thi.');
  }

  const totalMcq = Math.min(Math.max(Number(input.mcqCount ?? 4), 1), 12);
  const totalTf = Math.min(Math.max(Number(input.tfCount ?? 1), 0), 4);
  const totalShort = Math.min(Math.max(Number(input.shortCount ?? 1), 0), 4);
  const totalEssay = Math.min(Math.max(Number(input.essayCount ?? 1), 0), 4);

  const hasRef = Boolean(
    input.referenceContext &&
      ((input.referenceContext.knowledgeSnippets?.length ?? 0) > 0 ||
        (input.referenceContext.referenceItems?.length ?? 0) > 0)
  );

  const refBlock = hasRef
    ? `\n\nNGUỒN DỮ LIỆU CHUẨN DO GIÁO VIÊN CUNG CẤP (ƯU TIÊN THAM CHIẾU):
${
  (input.referenceContext?.knowledgeSnippets?.length ?? 0) > 0
    ? `Kiến thức trọng tâm:\n${input.referenceContext!.knowledgeSnippets!.join('\n\n')}\n`
    : ''
}${
        (input.referenceContext?.referenceItems?.length ?? 0) > 0
          ? `Câu hỏi mẫu chuẩn:\n${JSON.stringify(
              input.referenceContext!.referenceItems,
              null,
              2
            )}`
          : ''
      }`
    : '';

  const prompt = `Bạn là chuyên gia ra đề kiểm tra theo Chương trình GDPT 2018 của Việt Nam.
Hãy soạn bộ câu hỏi môn "${input.subject}" về chủ đề: "${input.topic}".
Số lượng yêu cầu:
- ${totalMcq} câu Trắc nghiệm 4 lựa chọn (type: "mcq", maxScore: 0.25, có 4 options A/B/C/D, correctOption là 0..3).
- ${totalTf} câu Đúng/Sai gồm 4 ý a, b, c, d (type: "true_false", maxScore: 1.0, có statements gồm 4 phần tử { text, isTrue }).
- ${totalShort} câu Trả lời ngắn điền số tối đa 4 ký tự (type: "short_answer", maxScore: 0.5, có correctAnswer).
- ${totalEssay} câu Tự luận (type: "essay", maxScore: 1.0, có explanation là hướng dẫn giải từng bước).
Tất cả công thức Toán/Lí/Hoá viết bằng LaTeX đặt trong $...$ hoặc $$...$$ (escape \\ đúng chuẩn JSON).${refBlock}
Trả về JSON { title, questions }.`;

  const { parsed } = await callGeminiDirectJson<{
    title?: string;
    questions?: Array<Partial<ExamQuestion>>;
  }>(prompt);

  return {
    title: parsed.title,
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
  };
}

// 5. AI-assisted Word (.docx) exam parser & QA cross-checker
export interface ParseWordExamInput {
  annotatedText: string;
  subjectHint?: string;
  gradeHint?: string;
  strictFidelity?: boolean;
}

export interface ParseWordExamOutput {
  title?: string;
  subject?: string;
  grade?: string;
  declaredTotalScore?: number | null;
  auditFindings?: {
    duplicateWarnings?: string[];
    missingDataWarnings?: string[];
    formulaWarnings?: string[];
    scoreWarnings?: string[];
  };
  questions: Array<
    Partial<ExamQuestion> & {
      questionFormat?: BankQuestionFormat;
      topic?: string;
      cognitiveLevel?: CognitiveLevel;
      answerSource?: 'underline' | 'explicit' | 'table' | 'missing';
      needsReview?: boolean;
      reviewReasons?: string[];
      imageIndices?: number[];
      explanationImageIndices?: number[];
    }
  >;
}

export async function parseWordExamWithAi(
  input: ParseWordExamInput
): Promise<ParseWordExamOutput> {
  if (!input.annotatedText || typeof input.annotatedText !== 'string') {
    throw new Error('Thiếu nội dung trích xuất từ file Word.');
  }

  const strict = input.strictFidelity !== false;
  const contextLine = [
    input.subjectHint?.trim() ? `Môn học gợi ý: "${input.subjectHint.trim()}"` : '',
    input.gradeHint?.trim() ? `Khối/Lớp gợi ý: "${input.gradeHint.trim()}"` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const prompt = `Chuyển tài liệu đề kiểm tra Word dưới đây thành ngân hàng câu hỏi JSON chuẩn.
${contextLine ? `Ngữ cảnh: ${contextLine}.\n` : ''}
Quy ước đầu vào: [U]...[/U] là đoạn gạch chân (đáp án đúng nếu có), [IMG_i] là vị trí ảnh i.
Nhận diện 5 dạng: mcq (0.25đ), true_false (1.0đ, 4 ý), short_answer (0.5đ), fill_blank -> type "short_answer" & questionFormat "fill_blank", essay (1.0đ hoặc theo đề).
Phân loại topic và cognitiveLevel ("nhan_biet"|"thong_hieu"|"van_dung"|"van_dung_cao"|"chua_xac_dinh").
${
  strict
    ? 'Chỉ trích xuất lời giải có sẵn trong tài liệu gốc vào "explanation", không tự sáng tác.'
    : 'Trích xuất lời giải từ tài liệu hoặc giải thích ngắn gọn bám sát đáp án.'
}
Đưa imageIndices và explanationImageIndices là mảng số nguyên, xoá thẻ [IMG_i] và [U][/U] khỏi văn bản đầu ra.
Trả về JSON { title, subject, grade, declaredTotalScore, auditFindings: { duplicateWarnings, missingDataWarnings, formulaWarnings, scoreWarnings }, questions }.

Nội dung Word:
${input.annotatedText.slice(0, 48_000)}`;

  const { parsed } = await callGeminiDirectJson<ParseWordExamOutput>(prompt);
  return {
    title: parsed.title,
    subject: parsed.subject,
    grade: parsed.grade,
    declaredTotalScore:
      typeof parsed.declaredTotalScore === 'number' &&
      Number.isFinite(parsed.declaredTotalScore)
        ? parsed.declaredTotalScore
        : null,
    auditFindings: parsed.auditFindings,
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
  };
}

// 6. Auto-generate step-by-step explanations strictly anchored to known answer keys
export interface ExplanationQuestionInput {
  id: string;
  index: number;
  type: string;
  prompt: string;
  options?: string[];
  correctOption?: number;
  statements?: { text: string; isTrue: boolean }[];
  correctAnswer?: string;
  explanation?: string;
}

export interface GenerateExplanationsInput {
  subject?: string;
  title?: string;
  overwriteAll?: boolean;
  questions: ExplanationQuestionInput[];
}

export interface GenerateExplanationsOutput {
  explanations: { id: string; explanation: string }[];
}

export async function generateExplanationsWithAi(
  input: GenerateExplanationsInput
): Promise<GenerateExplanationsOutput> {
  if (!Array.isArray(input.questions) || input.questions.length === 0) {
    throw new Error('Không có câu hỏi nào để tạo lời giải.');
  }

  const targets = input.questions.filter(
    (q) => input.overwriteAll || !String(q.explanation || '').trim()
  );
  if (targets.length === 0) {
    return { explanations: [] };
  }

  const collected: { id: string; explanation: string }[] = [];
  const BATCH_SIZE = 15;

  for (let start = 0; start < targets.length; start += BATCH_SIZE) {
    const batch = targets.slice(start, start + BATCH_SIZE).map((q) => {
      const optionLetters = ['A', 'B', 'C', 'D'];
      let answerSummary = '';
      if (q.type === 'mcq') {
        const optIdx = typeof q.correctOption === 'number' ? q.correctOption : 0;
        answerSummary = `Đáp án đúng: ${optionLetters[optIdx] || 'A'}. ${
          q.options?.[optIdx] || ''
        }`;
      } else if (q.type === 'true_false') {
        answerSummary = `Đáp án Đúng/Sai: ${(q.statements || [])
          .map((st, i) => `${'abcd'[i]}) ${st.isTrue ? 'Đúng' : 'Sai'} — "${st.text}"`)
          .join(' | ')}`;
      } else {
        answerSummary = `Đáp án / barem: ${q.correctAnswer || '(Tự luận)'}`;
      }
      return {
        id: String(q.id),
        index: Number(q.index || 0),
        type: q.type,
        prompt: q.prompt,
        ...(q.options ? { options: q.options } : {}),
        answerSummary,
      };
    });

    const prompt = `Bạn là giáo viên THPT môn "${input.subject || 'Tổng hợp'}" (đề "${
      input.title || 'Đề kiểm tra'
    }").
Viết lời giải chi tiết bằng LaTeX $...$ bám đúng đáp án đã chốt (không đổi đáp án) cho từng câu sau, trả JSON { explanations: [{ id, explanation }] }:
${JSON.stringify(batch, null, 2)}`;

    const { parsed } = await callGeminiDirectJson<{
      explanations?: { id?: string; explanation?: string }[];
    }>(prompt);

    if (Array.isArray(parsed.explanations)) {
      for (const item of parsed.explanations) {
        if (item?.id && item?.explanation) {
          collected.push({
            id: String(item.id),
            explanation: String(item.explanation).trim(),
          });
        }
      }
    }
  }

  return { explanations: collected };
}

// 7. Generate targeted remedial practice questions for a student based on their wrong answers
export interface RemedialWrongQuestionInput {
  index: number;
  type: string;
  prompt: string;
  studentAnswer: string;
  correctAnswer: string;
  explanation: string;
}

export interface GenerateRemedialPracticeInput {
  subject?: string;
  examTitle?: string;
  wrongQuestions: RemedialWrongQuestionInput[];
  referenceContext?: ReferenceContextPayload;
}

export async function generateRemedialPracticeWithAi(
  input: GenerateRemedialPracticeInput
): Promise<RemedialPracticeData> {
  if (!Array.isArray(input.wrongQuestions) || input.wrongQuestions.length === 0) {
    throw new Error('Không có câu sai để tạo bài ôn tập.');
  }

  const cappedWrong = input.wrongQuestions.slice(0, 6);
  const targetCount = Math.min(Math.max(cappedWrong.length, 3), 6);

  const hasRefData = Boolean(
    input.referenceContext &&
      ((input.referenceContext.knowledgeSnippets?.length ?? 0) > 0 ||
        (input.referenceContext.referenceItems?.length ?? 0) > 0)
  );

  const refBlock = hasRefData
    ? `\n\nKho dữ liệu chuẩn tham chiếu:\n${
        (input.referenceContext?.knowledgeSnippets?.length ?? 0) > 0
          ? `${input.referenceContext!.knowledgeSnippets!.join('\n\n')}\n`
          : ''
      }${
        (input.referenceContext?.referenceItems?.length ?? 0) > 0
          ? JSON.stringify(input.referenceContext!.referenceItems)
          : ''
      }`
    : '';

  const prompt = `Bạn là gia sư AI hỗ trợ học sinh THPT ôn tập sau bài kiểm tra "${
    input.examTitle || ''
  }" (môn "${input.subject || 'Tổng hợp'}").
Các câu học sinh vừa làm sai:
${JSON.stringify(cappedWrong, null, 2)}${refBlock}

Soạn ${targetCount} câu hỏi ÔN TẬP TƯƠNG TỰ MỚI (thay số liệu, không chép nguyên văn câu cũ), tự chấm được ngay (mcq 4 phương án, true_false 4 ý, hoặc short_answer điền số ngắn). Mỗi câu có "explanation" bằng LaTeX $...$.
Trả về JSON { focusSummary, practiceQuestions: [{ sourceQuestionIndex, focusTopic, type, prompt, options, correctOption, statements, correctAnswer, explanation }] }.`;

  const { parsed } = await callGeminiDirectJson<{
    focusSummary?: string;
    practiceQuestions?: Record<string, unknown>[];
  }>(prompt);

  const normalized: PracticeQuestion[] = Array.isArray(parsed.practiceQuestions)
    ? parsed.practiceQuestions.map((q, idx) => {
        const rawType = String(q.type || 'mcq');
        const type: 'mcq' | 'true_false' | 'short_answer' =
          rawType === 'true_false' || rawType === 'short_answer' ? rawType : 'mcq';
        return {
          id: `prac_${idx + 1}_${Date.now().toString(36)}`,
          index: idx + 1,
          sourceQuestionIndex: Number(
            q.sourceQuestionIndex || cappedWrong[0]?.index || 1
          ),
          focusTopic: String(q.focusTopic || 'Củng cố kiến thức'),
          type,
          prompt: String(q.prompt || ''),
          ...(type === 'mcq'
            ? {
                options:
                  Array.isArray(q.options) && q.options.length >= 4
                    ? q.options.slice(0, 4).map(String)
                    : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
                correctOption:
                  typeof q.correctOption === 'number'
                    ? Math.min(Math.max(q.correctOption, 0), 3)
                    : 0,
              }
            : {}),
          ...(type === 'true_false'
            ? {
                statements:
                  Array.isArray(q.statements) && q.statements.length >= 4
                    ? q.statements
                        .slice(0, 4)
                        .map((st: { text?: string; isTrue?: boolean }) => ({
                          text: String(st?.text || ''),
                          isTrue: Boolean(st?.isTrue),
                        }))
                    : [
                        { text: 'Ý a', isTrue: true },
                        { text: 'Ý b', isTrue: false },
                        { text: 'Ý c', isTrue: true },
                        { text: 'Ý d', isTrue: false },
                      ],
              }
            : {}),
          ...(type === 'short_answer'
            ? { correctAnswer: String(q.correctAnswer || '').slice(0, 6) }
            : {}),
          explanation: String(q.explanation || ''),
        };
      })
    : [];

  return {
    focusSummary: String(
      parsed.focusSummary ||
        'Bộ câu hỏi được cá nhân hoá theo những câu bạn vừa làm sai.'
    ),
    practiceQuestions: normalized,
    ...(input.referenceContext?.matchedTitles &&
    input.referenceContext.matchedTitles.length > 0
      ? {
          referenceSources: {
            titles: input.referenceContext.matchedTitles,
            sampleCount: input.referenceContext.referenceItems?.length || 0,
          },
        }
      : {}),
  };
}

// 8. Student post-exam personal analysis & pedagogical feedback
export interface StudentReviewQuestionResultInput {
  index: number;
  type: string;
  promptSnippet: string;
  score: number;
  maxScore: number;
  isCorrect: boolean;
  timeSpentSeconds: number;
  aiBaremFeedback?: string;
}

export interface GenerateStudentReviewInput {
  studentName?: string;
  subject?: string;
  examTitle: string;
  totalScore: number;
  maxScore: number;
  durationSeconds: number;
  questionResults: StudentReviewQuestionResultInput[];
}

export interface GenerateStudentReviewOutput {
  overallComment: string;
  strengths: string;
  weaknesses: string;
  pacingNote: string;
  studyPlan: string;
}

export async function generateStudentReviewWithAi(
  input: GenerateStudentReviewInput
): Promise<GenerateStudentReviewOutput> {
  if (!input.examTitle || !Array.isArray(input.questionResults)) {
    throw new Error('Thiếu dữ liệu bài làm để nhận xét.');
  }

  const prompt = `Bạn là thầy/cô giáo tận tâm viết nhận xét động viên gửi riêng học sinh "${
    input.studentName || 'em'
  }" sau bài "${input.examTitle}" (${input.totalScore}/${input.maxScore} điểm, ${Math.floor(
    (input.durationSeconds || 0) / 60
  )} phút ${(input.durationSeconds || 0) % 60} giây).
Chi tiết các câu: ${JSON.stringify(input.questionResults.slice(0, 45))}
Giọng văn ấm áp, khích lệ, không phán xét hay so sánh với người khác.
Trả về JSON { overallComment, strengths, weaknesses, pacingNote, studyPlan }.`;

  const { parsed } = await callGeminiDirectJson<Record<string, unknown>>(prompt);
  return {
    overallComment: String(parsed.overallComment || ''),
    strengths: String(parsed.strengths || ''),
    weaknesses: String(parsed.weaknesses || ''),
    pacingNote: String(parsed.pacingNote || ''),
    studyPlan: String(parsed.studyPlan || ''),
  };
}

// 9. Holistic cross-attempt progress analysis for Student Learning Journal
export interface AnalyzeStudentProgressInput {
  studentName: string;
  className?: string;
  attempts: Array<{
    examTitle: string;
    subject: string;
    score10: number;
    totalScore: number;
    maxScore: number;
    durationSeconds: number;
    violationCount: number;
    effortLevel: string;
    dateLabel: string;
  }>;
  typeStats: Array<{
    label: string;
    pct: number;
  }>;
}

export interface AnalyzeStudentProgressOutput {
  learningStatus: string;
  overallAssessment: string;
  strengths: string;
  patternsToFix: string;
  nextGoalPlan: string;
}

export async function analyzeStudentProgressWithAi(
  input: AnalyzeStudentProgressInput
): Promise<AnalyzeStudentProgressOutput> {
  if (!Array.isArray(input.attempts) || input.attempts.length === 0) {
    throw new Error('Chưa có lịch sử làm bài để phân tích tiến độ.');
  }

  const prompt = `Phân tích quá trình tiến bộ cá nhân qua các lần làm bài của học sinh "${
    input.studentName || 'em'
  }".
Nhật ký: ${JSON.stringify(input.attempts.slice(0, 15))}
Năng lực theo dạng câu: ${JSON.stringify(input.typeStats || [])}
Giọng văn ấm áp, khích lệ, chỉ tập trung vào sự tiến bộ của chính học sinh.
Trả về JSON { learningStatus, overallAssessment, strengths, patternsToFix, nextGoalPlan }.`;

  const { parsed } = await callGeminiDirectJson<Record<string, unknown>>(prompt);
  return {
    learningStatus: String(parsed.learningStatus || ''),
    overallAssessment: String(parsed.overallAssessment || ''),
    strengths: String(parsed.strengths || ''),
    patternsToFix: String(parsed.patternsToFix || ''),
    nextGoalPlan: String(parsed.nextGoalPlan || ''),
  };
}

function normalizeAiReferenceItems(
  rawItems: unknown,
  fallbackTopic: string,
  idPrefix: string
): ReferenceQuestionItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.slice(0, 60).map((item, idx) => {
    const raw = (item && typeof item === 'object' ? item : {}) as Record<
      string,
      unknown
    >;
    const rawType = String(raw.type || 'mcq');
    const type: ReferenceQuestionItem['type'] =
      rawType === 'true_false' || rawType === 'short_answer' || rawType === 'essay'
        ? rawType
        : 'mcq';
    const rawDiff = String(raw.difficulty || 'thong_hieu');
    const difficulty: ReferenceDifficulty =
      rawDiff === 'nhan_biet' || rawDiff === 'van_dung' ? rawDiff : 'thong_hieu';
    return {
      id: `${idPrefix}_${idx + 1}_${Date.now().toString(36)}`,
      type,
      topicTag: String(raw.topicTag || fallbackTopic || 'Chuyên đề chuẩn').slice(
        0,
        120
      ),
      difficulty,
      prompt: String(raw.prompt || '').slice(0, 2500),
      ...(type === 'mcq'
        ? {
            options:
              Array.isArray(raw.options) && raw.options.length >= 4
                ? raw.options.slice(0, 4).map((o) => String(o || '').slice(0, 600))
                : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
            correctOption:
              typeof raw.correctOption === 'number'
                ? Math.min(Math.max(Math.round(raw.correctOption), 0), 3)
                : 0,
          }
        : {}),
      ...(type === 'true_false'
        ? {
            statements:
              Array.isArray(raw.statements) && raw.statements.length >= 4
                ? raw.statements.slice(0, 4).map((st: unknown, sIdx: number) => {
                    const sObj = (st && typeof st === 'object' ? st : {}) as {
                      text?: unknown;
                      isTrue?: unknown;
                    };
                    return {
                      text: String(sObj.text || `Mệnh đề ${'abcd'[sIdx]}`).slice(
                        0,
                        600
                      ),
                      isTrue: Boolean(sObj.isTrue),
                    };
                  })
                : [
                    { text: 'Mệnh đề a', isTrue: true },
                    { text: 'Mệnh đề b', isTrue: false },
                    { text: 'Mệnh đề c', isTrue: true },
                    { text: 'Mệnh đề d', isTrue: false },
                  ],
          }
        : {}),
      ...(type === 'short_answer'
        ? { correctAnswer: String(raw.correctAnswer || '').slice(0, 40) }
        : {}),
      explanation: String(raw.explanation || '').slice(0, 2500),
    };
  });
}

// 10. Parse & normalize Word (.docx) reference material
export interface ParseReferenceWordInput {
  annotatedText: string;
  subjectHint?: string;
  titleHint?: string;
}

export interface ParseReferenceWordOutput {
  title: string;
  subject: string;
  topic: string;
  grade: string;
  knowledgeSummary: string;
  items: ReferenceQuestionItem[];
}

export async function parseReferenceWordWithAi(
  input: ParseReferenceWordInput
): Promise<ParseReferenceWordOutput> {
  if (!input.annotatedText?.trim()) {
    throw new Error('Thiếu nội dung văn bản từ file Word để chuẩn hoá.');
  }

  const prompt = `Chuẩn hóa tài liệu Word môn "${input.subjectHint || 'Vật lí'}" thành kho dữ liệu chuẩn JSON:
{ title, subject, topic, grade, knowledgeSummary, items: [{ type: "mcq"|"true_false"|"short_answer"|"essay", topicTag, difficulty: "nhan_biet"|"thong_hieu"|"van_dung", prompt, options, correctOption, statements, correctAnswer, explanation }] }.
Giữ công thức bằng LaTeX $...$.
Nội dung:
${input.annotatedText.slice(0, 42_000)}`;

  const { parsed } = await callGeminiDirectJson<Partial<ParseReferenceWordOutput>>(
    prompt
  );
  const resolvedTopic = String(parsed.topic || input.titleHint || 'Chuyên đề chuẩn');

  return {
    title: String(parsed.title || input.titleHint || 'Tài liệu chuẩn AI'),
    subject: String(parsed.subject || input.subjectHint || 'Vật lí'),
    topic: resolvedTopic,
    grade: String(parsed.grade || 'THPT'),
    knowledgeSummary: String(parsed.knowledgeSummary || ''),
    items: normalizeAiReferenceItems(parsed.items, resolvedTopic, 'refw'),
  };
}

// 11. Parse & extract structured curriculum knowledge + questions directly from a PDF chunk
export interface ParseReferencePdfInput {
  pdfBase64: string;
  startPage: number;
  endPage: number;
  subjectHint?: string;
  titleHint?: string;
  generatePracticeIfTheoryOnly?: boolean;
}

export async function parseReferencePdfChunkWithAi(
  input: ParseReferencePdfInput
): Promise<ParseReferenceWordOutput> {
  if (!input.pdfBase64) {
    throw new Error('Thiếu dữ liệu PDF để trích xuất.');
  }

  const prompt = `Trích xuất kiến thức trọng tâm và câu hỏi từ PDF trang ${input.startPage}-${
    input.endPage
  } môn "${input.subjectHint || 'Vật lí'}" thành JSON:
{ title, subject, topic, grade, knowledgeSummary, items: [{ type: "mcq"|"true_false"|"short_answer"|"essay", topicTag, difficulty: "nhan_biet"|"thong_hieu"|"van_dung", prompt, options, correctOption, statements, correctAnswer, explanation }] }.
${
  input.generatePracticeIfTheoryOnly
    ? 'Nếu trang này chỉ có lý thuyết, hãy tạo thêm 3-5 câu hỏi luyện tập chuẩn bám sát lý thuyết vừa trích xuất.'
    : ''
}
Dùng LaTeX $...$ cho công thức.`;

  const { parsed } = await callGeminiDirectJson<Partial<ParseReferenceWordOutput>>(
    prompt,
    [{ inlineData: { mimeType: 'application/pdf', data: input.pdfBase64 } }]
  );
  const resolvedTopic = String(parsed.topic || input.titleHint || 'Chuyên đề chuẩn');

  return {
    title: String(parsed.title || input.titleHint || 'Tài liệu PDF chuẩn'),
    subject: String(parsed.subject || input.subjectHint || 'Vật lí'),
    topic: resolvedTopic,
    grade: String(parsed.grade || 'THPT'),
    knowledgeSummary: String(parsed.knowledgeSummary || ''),
    items: normalizeAiReferenceItems(parsed.items, resolvedTopic, 'refp'),
  };
}

// 12. Generate 5 similar physics practice questions (with changed numbers) for Wrong-Question Notebook
export interface SimilarPracticeQuestionInput {
  id: string;
  index: number;
  type: 'mcq' | 'true_false' | 'short_answer' | 'essay';
  prompt: string;
  options?: string[];
  correctOption?: number;
  statements?: { text: string; isTrue: boolean }[];
  correctAnswer?: string;
  explanation?: string;
}

export interface GenerateSimilarPracticeInput {
  topic: string;
  examTitle: string;
  question: SimilarPracticeQuestionInput;
  previousStudentAnswer?: string;
}

export interface SimilarPracticeOutput {
  focusTopic: string;
  formulaReminder: string;
  practiceQuestions: PracticeQuestion[];
}

export async function generateSimilarPracticeWithAi(
  input: GenerateSimilarPracticeInput
): Promise<SimilarPracticeOutput> {
  if (!input.question?.prompt?.trim()) {
    throw new Error('Thiếu nội dung câu hỏi gốc để tạo 5 bài luyện tương tự.');
  }

  const resolvedTopic = String(input.topic || 'Vật lí THPT').trim();
  const prompt = `Bạn là giáo viên Vật lí THPT. Dựa trên câu hỏi gốc thuộc chuyên đề "${resolvedTopic}" sau đây, hãy tạo ĐÚNG 5 câu hỏi mới tương tự (cùng quy luật/công thức, THAY ĐỔI SỐ LIỆU), tự chấm được ngay (mcq 4 phương án, true_false 4 ý, hoặc short_answer điền số).
Mỗi câu có "explanation" giải từng bước bằng LaTeX $...$.
Câu hỏi gốc: ${JSON.stringify(input.question)}
${
  input.previousStudentAnswer
    ? `Câu trả lời sai trước đây của học sinh: ${input.previousStudentAnswer}`
    : ''
}
Trả JSON { focusTopic, formulaReminder, practiceQuestions: [{ type, focusTopic, prompt, options, correctOption, statements, correctAnswer, explanation }] }.`;

  const { parsed } = await callGeminiDirectJson<Partial<SimilarPracticeOutput>>(
    prompt
  );
  const stamp = Date.now().toString(36);
  const normalized: PracticeQuestion[] = (
    Array.isArray(parsed.practiceQuestions) ? parsed.practiceQuestions : []
  )
    .slice(0, 5)
    .map((q, idx) => {
      const rawType = String(q?.type || 'mcq');
      const type =
        rawType === 'true_false' || rawType === 'short_answer' ? rawType : 'mcq';
      return {
        id: `sim_${idx + 1}_${stamp}`,
        index: idx + 1,
        sourceQuestionIndex: Number(input.question?.index || 1),
        focusTopic: String(q?.focusTopic || parsed.focusTopic || resolvedTopic),
        type,
        prompt: String(q?.prompt || ''),
        ...(type === 'mcq'
          ? {
              options:
                Array.isArray(q?.options) && q.options.length >= 4
                  ? q.options.slice(0, 4).map(String)
                  : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
              correctOption:
                typeof q?.correctOption === 'number'
                  ? Math.min(Math.max(Math.round(q.correctOption), 0), 3)
                  : 0,
            }
          : {}),
        ...(type === 'true_false'
          ? {
              statements:
                Array.isArray(q?.statements) && q.statements.length >= 4
                  ? q.statements.slice(0, 4).map((st) => ({
                      text: String(st?.text || ''),
                      isTrue: Boolean(st?.isTrue),
                    }))
                  : [
                      { text: 'Ý a', isTrue: true },
                      { text: 'Ý b', isTrue: false },
                      { text: 'Ý c', isTrue: true },
                      { text: 'Ý d', isTrue: false },
                    ],
            }
          : {}),
        ...(type === 'short_answer'
          ? { correctAnswer: String(q?.correctAnswer || '').slice(0, 40) }
          : {}),
        explanation: String(q?.explanation || ''),
      };
    });

  return {
    focusTopic: String(parsed.focusTopic || resolvedTopic),
    formulaReminder: String(parsed.formulaReminder || ''),
    practiceQuestions: normalized,
  };
}

// 13. Smart Socratic solve hint (formula + first transformation step, NEVER reveals final answer)
export interface SolveHintInput {
  subject?: string;
  topic?: string;
  questionType: 'mcq' | 'true_false' | 'short_answer' | 'essay';
  prompt: string;
  options?: string[];
  statements?: string[];
}

export interface SolveHintOutput {
  keyFormula: string;
  firstStep: string;
  conceptReminder: string;
  watchOut: string;
  hintedBy?: AiLaneAttribution;
}

export async function generateSolveHintWithAi(
  input: SolveHintInput
): Promise<SolveHintOutput> {
  if (!input.prompt?.trim()) {
    throw new Error('Thiếu nội dung câu hỏi để gợi ý hướng giải.');
  }

  const safeOptions = Array.isArray(input.options)
    ? input.options
        .slice(0, 4)
        .map((opt, idx) => `${'ABCD'[idx]}. ${String(opt || '').slice(0, 300)}`)
    : [];
  const safeStatements = Array.isArray(input.statements)
    ? input.statements
        .slice(0, 4)
        .map((st, idx) => `${'abcd'[idx]}) ${String(st || '').slice(0, 300)}`)
    : [];

  const prompt = `Bạn là giáo viên Vật lí THPT gợi ý hướng giải cho học sinh luyện tập.
- Môn: ${input.subject || 'Vật lí'}, chuyên đề: ${input.topic || 'Tổng hợp'}, dạng: ${
    input.questionType
  }
- Đề bài: ${input.prompt.slice(0, 2200)}
${safeOptions.length > 0 ? `- Các phương án:\n${safeOptions.join('\n')}` : ''}
${safeStatements.length > 0 ? `- Các mệnh đề:\n${safeStatements.join('\n')}` : ''}
QUY TẮC TUYỆT ĐỐI: KHÔNG tiết lộ đáp án cuối cùng, KHÔNG ghi kết quả số cuối, KHÔNG chỉ ra A/B/C/D hay Đúng/Sai.
Chỉ trả JSON { keyFormula, firstStep, conceptReminder, watchOut } dùng LaTeX $...$.`;

  const { parsed, model } = await callGeminiDirectJson<{
    keyFormula?: string;
    firstStep?: string;
    conceptReminder?: string;
    watchOut?: string;
  }>(prompt, [], {
    type: SchemaType.OBJECT,
    properties: {
      keyFormula: { type: SchemaType.STRING },
      firstStep: { type: SchemaType.STRING },
      conceptReminder: { type: SchemaType.STRING },
      watchOut: { type: SchemaType.STRING },
    },
    required: ['keyFormula', 'firstStep', 'conceptReminder', 'watchOut'],
  });

  return {
    keyFormula: String(parsed.keyFormula || '').slice(0, 500),
    firstStep: String(parsed.firstStep || '').slice(0, 900),
    conceptReminder: String(parsed.conceptReminder || '').slice(0, 500),
    watchOut: String(parsed.watchOut || '').slice(0, 400),
    hintedBy: {
      provider: 'Google Gemini',
      model,
      laneLabel: `Gemini (${model})`,
    },
  };
}

// 14. Generate 3-5 data-observation worksheet questions for PhET / HTML5 / 3D physics labs
export interface GenerateLabWorksheetInput {
  grade: '10' | '11' | '12';
  chapterTitle: string;
  lessonTitle: string;
  labTitle: string;
  formula?: string;
  description?: string;
  embedUrl?: string;
  questionCount?: number;
}

export interface GeneratedLabWorksheetQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'short_answer';
  prompt: string;
  options?: string[];
  correctOption?: number;
  statements?: { text: string; isTrue: boolean }[];
  correctAnswer?: string;
  explanation: string;
}

export interface GenerateLabWorksheetOutput {
  questions: GeneratedLabWorksheetQuestion[];
  generatedBy?: AiLaneAttribution;
}

export async function generateLabWorksheetWithAi(
  input: GenerateLabWorksheetInput
): Promise<GenerateLabWorksheetOutput> {
  if (!input.labTitle?.trim()) {
    throw new Error('Vui lòng nhập tên thí nghiệm mô phỏng trước khi nhờ AI tạo phiếu thực hành.');
  }

  const targetCount = Math.min(Math.max(Number(input.questionCount ?? 4), 3), 5);
  const prompt = `Bạn là giáo viên Vật lí THPT theo chương trình GDPT 2018.
Hãy soạn ĐÚNG ${targetCount} câu hỏi PHIẾU THỰC HÀNH QUAN SÁT SỐ LIỆU bám sát thí nghiệm mô phỏng dưới đây để học sinh vừa kéo thanh trượt / thay đổi thông số trên mô phỏng vừa trả lời và được tự chấm điểm ngay:
- Khối lớp: Vật lí ${input.grade}
- Chương: ${input.chapterTitle || 'Chương trình GDPT 2018'}
- Bài học: ${input.lessonTitle || input.labTitle}
- Tên thí nghiệm: ${input.labTitle}
- Công thức / Đại lượng trọng tâm: ${input.formula || '(Tự suy từ thí nghiệm)'}
- Mô tả thao tác: ${input.description || '(Thay đổi biến độc lập và quan sát sự thay đổi đại lượng phụ thuộc)'}
${input.embedUrl ? `- Nguồn mô phỏng: ${input.embedUrl}` : ''}

Yêu cầu phân bổ đa dạng trong ${targetCount} câu:
- Có ít nhất 2 câu Trắc nghiệm 4 lựa chọn (type: "mcq", có "options" 4 chuỗi và "correctOption" 0..3) hỏi về xu hướng biến thiên khi tăng/giảm thông số trong mô phỏng hoặc kết quả tính từ số liệu đọc được.
- Có 1 câu Đúng/Sai 4 ý (type: "true_false", có "statements": 4 phần tử { "text": string, "isTrue": boolean }) tổng kết quy luật vật lí quan sát được từ mô phỏng.
- Có 1 câu Trả lời ngắn (type: "short_answer", có "correctAnswer" là chuỗi số ngắn gọn tối đa 6 ký tự như "24", "1,5", "300") cho bài toán đo đạc/tính nhanh từ số liệu thí nghiệm.
- Mọi công thức viết bằng LaTeX đặt trong $...$.
- Mỗi câu đều có "explanation" ngắn gọn giải thích rõ quy luật quan sát và cách tính.
Trả về JSON { questions: [{ type, prompt, options, correctOption, statements, correctAnswer, explanation }] }.`;

  const { parsed, attribution } = await callGeminiDirectJson<{
    questions?: Array<{
      type?: string;
      prompt?: string;
      options?: unknown[];
      correctOption?: number;
      statements?: Array<{ text?: string; isTrue?: boolean }>;
      correctAnswer?: string;
      explanation?: string;
    }>;
  }>(prompt);

  const rawList = Array.isArray(parsed.questions) ? parsed.questions.slice(0, 5) : [];
  const stamp = Date.now().toString(36);
  const questions: GeneratedLabWorksheetQuestion[] = rawList.map((q, idx) => {
    const rawType = String(q?.type || 'mcq');
    const type: 'mcq' | 'true_false' | 'short_answer' =
      rawType === 'true_false' || rawType === 'short_answer' ? rawType : 'mcq';

    const base: GeneratedLabWorksheetQuestion = {
      id: `labq_${idx + 1}_${stamp}`,
      type,
      prompt: String(q?.prompt || `Câu thực hành ${idx + 1}`).trim(),
      explanation: String(q?.explanation || 'Quan sát giá trị đo trên mô phỏng để kiểm chứng.').trim(),
    };

    if (type === 'mcq') {
      const opts = Array.isArray(q?.options)
        ? q.options.slice(0, 4).map((o) => String(o || '').trim() || 'Phương án')
        : [];
      while (opts.length < 4) {
        opts.push(`Phương án ${'ABCD'[opts.length]}`);
      }
      base.options = opts;
      base.correctOption =
        typeof q?.correctOption === 'number'
          ? Math.min(Math.max(Math.round(q.correctOption), 0), 3)
          : 0;
    } else if (type === 'true_false') {
      const sts = Array.isArray(q?.statements)
        ? q.statements.slice(0, 4).map((st, sIdx) => ({
            text: String(st?.text || `Nhận định ${'abcd'[sIdx]}`).trim(),
            isTrue: Boolean(st?.isTrue),
          }))
        : [];
      while (sts.length < 4) {
        sts.push({ text: `Nhận định ${'abcd'[sts.length]}`, isTrue: false });
      }
      base.statements = sts;
    } else {
      base.correctAnswer = String(q?.correctAnswer || '1').trim().slice(0, 20);
    }

    return base;
  });

  if (questions.length === 0) {
    throw new Error('AI chưa trả về danh sách câu hỏi thực hành hợp lệ.');
  }

  return {
    questions,
    generatedBy: attribution,
  };
}

// 15. Batch AI auto-tagging of granular skillTag + chapter topic for exam questions
export interface AutoTagExamSkillsInput {
  examTitle: string;
  subject?: string;
  grade?: string;
  presetSkillTags?: string[];
  questions: Array<{
    id: string;
    index: number;
    type: string;
    prompt: string;
    explanation?: string;
    existingTopic?: string;
    existingSkillTag?: string;
  }>;
}

export interface AutoTaggedQuestionSkill {
  id: string;
  topic?: string;
  skillTag: string;
}

export async function autoTagExamSkillsWithAi(
  input: AutoTagExamSkillsInput
): Promise<{
  tags: AutoTaggedQuestionSkill[];
  attributedBy?: AiLaneAttribution;
}> {
  if (!Array.isArray(input.questions) || input.questions.length === 0) {
    throw new Error('Đề thi chưa có câu hỏi để gắn thẻ dạng bài.');
  }

  const presetList = (input.presetSkillTags || []).slice(0, 30).join(', ');
  const allTags: AutoTaggedQuestionSkill[] = [];
  let lastAttr: AiLaneAttribution | undefined;

  const chunkSize = 35;
  for (let start = 0; start < input.questions.length; start += chunkSize) {
    const chunk = input.questions.slice(start, start + chunkSize).map((q) => ({
      id: q.id,
      index: q.index,
      type: q.type,
      prompt: String(q.prompt || '').slice(0, 650),
      explanation: String(q.explanation || '').slice(0, 260),
      existingTopic: q.existingTopic || '',
    }));

    const prompt = `Bạn là giáo viên Vật lí THPT. Hãy gắn thẻ "skillTag" (Dạng bài / Kỹ năng cụ thể, ngắn gọn 2-7 chữ, chuẩn hóa để đối chiếu tiến bộ giữa nhiều đề khác nhau) và "topic" (Chuyên đề/Chương) cho từng câu hỏi dưới đây.
- Tên đề: ${input.examTitle || 'Đề kiểm tra'} (${input.subject || 'Vật lí'} ${input.grade || ''})
- Một số thẻ Dạng bài chuẩn gợi ý (ưu tiên dùng đúng tên chuẩn nếu khớp nội dung, hoặc đặt tên ngắn gọn tương tự): ${presetList || 'Đổi đơn vị, Đọc đồ thị, Quy tắc bàn tay trái, Định luật Boyle, Định luật Charles, Phương trình trạng thái pV = nRT, Nhiệt dung riêng & Cân bằng nhiệt, Nhiệt nóng chảy & Nhiệt hóa hơi, Định luật phóng xạ & Chu kì bán rã'}
- Quy tắc:
  1. "skillTag" PHẢI phản ánh kỹ năng cốt lõi của câu hỏi (VD: "Đổi đơn vị", "Đọc đồ thị", "Quy tắc bàn tay trái", "Định luật Boyle", "Nguyên lí I nhiệt động lực học", ...). Không dùng nhãn chung chung như "Vật lí", "Tổng hợp".
  2. Nếu câu đã có "existingTopic" rõ ràng thì giữ nguyên, nếu trống thì điền chuyên đề chính (VD: "Vật lí nhiệt", "Khí lí tưởng", "Từ trường", "Vật lí hạt nhân", "Dao động", "Sóng", ...).
Danh sách câu hỏi:
${JSON.stringify(chunk)}

Trả về JSON: { "items": [ { "id": string, "skillTag": string, "topic": string } ] }.`;

    const { parsed, attribution } = await callGeminiDirectJson<{
      items?: Array<{ id?: string; skillTag?: string; topic?: string }>;
    }>(prompt);

    if (attribution) lastAttr = attribution;
    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    for (const item of rawItems) {
      if (!item?.id || !item?.skillTag) continue;
      allTags.push({
        id: String(item.id),
        skillTag: String(item.skillTag).trim().slice(0, 100),
        ...(item.topic ? { topic: String(item.topic).trim().slice(0, 120) } : {}),
      });
    }
  }

  return {
    tags: allTags,
    attributedBy: lastAttr,
  };
}

// 16. Teacher-facing AI longitudinal progress report for an individual student
export interface TeacherLongitudinalReportInput {
  studentName: string;
  className: string;
  overallAvg10: number | null;
  classOverallAvg10: number | null;
  trendLabel: string;
  trendDetail: string;
  timeline: Array<{
    examTitle: string;
    dateLabel: string;
    score10: number;
    classAvg10: number | null;
  }>;
  regressedSkills: Array<{
    skillTag: string;
    previousExamTitle: string;
    latestExamTitle: string;
    previousScoreLabel: string;
    latestScoreLabel: string;
  }>;
  recurringMistakes: Array<{
    label: string;
    occurrenceCount: number;
    latestFeedbackSnippet: string;
  }>;
  missingExamCount: number;
}

export interface TeacherLongitudinalReportOutput {
  summary: string;
  trendDiagnosis: string;
  regressionAnalysis: string;
  remedialActions: string;
  teacherMessageToStudent: string;
  generatedBy?: AiLaneAttribution;
}

export async function generateTeacherLongitudinalFeedbackWithAi(
  input: TeacherLongitudinalReportInput
): Promise<TeacherLongitudinalReportOutput> {
  if (!input.timeline || input.timeline.length === 0) {
    throw new Error('Học sinh chưa có lịch sử bài nộp để AI tổng hợp nhận xét tiến bộ.');
  }

  const prompt = `Bạn là trợ lý sư phạm chuyên môn Vật lí cho GIÁO VIÊN. Hãy viết báo cáo phân tích sự tiến bộ theo chiều dọc qua chuỗi bài kiểm tra của học sinh dưới đây để giáo viên nắm bắt nhanh và có phương án kèm cặp cụ thể:
- Học sinh: ${input.studentName} (Lớp ${input.className})
- Điểm TB tích lũy: ${input.overallAvg10 !== null ? input.overallAvg10.toFixed(2) : 'Chưa có'}/10 (TB lớp: ${input.classOverallAvg10 !== null ? input.classOverallAvg10.toFixed(2) : 'Chưa có'})
- Phân loại xu hướng: ${input.trendLabel} — ${input.trendDetail}
- Bài chưa nộp: ${input.missingExamCount} bài
- Chuỗi điểm theo thời gian (cũ -> mới): ${JSON.stringify(input.timeline.slice(-12))}
- Cảnh báo "Hôm trước làm được – Hôm nay lại sai": ${JSON.stringify(input.regressedSkills.slice(0, 8))}
- Lỗi cố hữu lặp lại (>= 2 lần, gồm cả nhận xét tự luận trước đó): ${JSON.stringify(input.recurringMistakes.slice(0, 8))}

Yêu cầu:
- Trình bày súc tích, thực tế, nêu đích danh các bài kiểm tra, kỹ năng tái sai và lỗi cố hữu nếu có.
- Trả về JSON gồm 5 trường chuỗi:
  1. "summary": Tổng quan 2-3 câu về phong độ & vị thế học lực hiện tại.
  2. "trendDiagnosis": Phân tích nguyên nhân tăng/giảm/giậm chân qua chuỗi điểm theo thời gian.
  3. "regressionAnalysis": Chỉ rõ kỹ năng từng làm đúng nay lại sai hoặc lỗ hổng lặp lại >= 2 lần cần vá ngay (nếu không có thì khen khả năng giữ vững kiến thức cũ).
  4. "remedialActions": 2-3 đầu việc cụ thể giáo viên nên giao cho em này trong tuần tới.
  5. "teacherMessageToStudent": Lời nhắn ngắn gọn (3-4 câu), xưng thầy/cô - em, vừa động viên vừa nhắc đúng lỗi để giáo viên copy gửi học sinh hoặc phụ huynh.`;

  const { parsed, attribution } = await callGeminiDirectJson<
    Partial<TeacherLongitudinalReportOutput>
  >(prompt);

  return {
    summary: String(parsed.summary || '').trim(),
    trendDiagnosis: String(parsed.trendDiagnosis || '').trim(),
    regressionAnalysis: String(parsed.regressionAnalysis || '').trim(),
    remedialActions: String(parsed.remedialActions || '').trim(),
    teacherMessageToStudent: String(parsed.teacherMessageToStudent || '').trim(),
    generatedBy: attribution,
  };
}


