export type AiProviderKind =
  | 'gemini'
  | 'openai'
  | 'azure_openai'
  | 'groq'
  | 'openrouter'
  | 'anthropic';

export interface AiWorkerLane {
  id: string;
  provider: AiProviderKind;
  providerLabel: string;
  laneLabel: string;
  model: string;
  apiKey: string;
  supportsVision: boolean;
  endpoint?: string;
  fallbackModel?: string;
}

export function supportsVisionModel(provider: AiProviderKind, model: string): boolean {
  const m = String(model ?? '').trim().toLowerCase();
  if (!m) return false;
  if (provider === 'gemini') return true;
  if (provider === 'anthropic') {
    return !m.includes('claude-2') && !m.includes('claude-instant');
  }
  if (provider === 'openai' || provider === 'azure_openai') {
    return (
      m.includes('gpt-4o') ||
      m.includes('gpt-4.1') ||
      m.includes('gpt-5') ||
      m.includes('vision') ||
      /^o[134](-|$)/.test(m)
    );
  }
  if (provider === 'groq') {
    return (
      m.includes('llama-4-scout') ||
      m.includes('llama-4-maverick') ||
      m.includes('vision')
    );
  }
  if (provider === 'openrouter') {
    return (
      m.includes('gemini') ||
      m.includes('gpt-4o') ||
      m.includes('gpt-4.1') ||
      m.includes('gpt-5') ||
      m.includes('claude-3') ||
      m.includes('claude-4') ||
      m.includes('claude-sonnet-4') ||
      m.includes('claude-opus-4') ||
      m.includes('claude-haiku-4') ||
      m.includes('llama-4') ||
      m.includes('vision') ||
      m.includes('-vl') ||
      m.includes('pixtral') ||
      m.includes('gemma-3') ||
      m.includes('qwen2.5-vl') ||
      m.includes('qwen-vl') ||
      m.includes('internvl')
    );
  }
  return false;
}

export interface AiPoolProviderSummary {
  provider: AiProviderKind;
  label: string;
  laneCount: number;
  models: string[];
}

export interface AiPoolStatusSummary {
  totalLanes: number;
  healthyLanes: number;
  recommendedConcurrency: number;
  providers: AiPoolProviderSummary[];
}

export type MultimodalPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export const ESSAY_GRADING_MODEL = 'gemini-3.5-flash-lite';
export const PRIMARY_TEXT_MODEL = 'gemini-3.5-flash-lite';
export const BACKUP_TEXT_MODEL = 'gemini-3.1-flash-lite';
export const COMPAT_FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const LANE_QUOTA_COOLDOWN_MS = 35_000;
const LANE_TRANSIENT_COOLDOWN_MS = 12_000;

const laneCooldowns = new Map<string, number>();
let globalRoundRobinCursor = 0;

function splitKeyList(raw: string | undefined): string[] {
  return String(raw ?? '')
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter(Boolean);
}

function uniqueKeys(
  primary: string | undefined,
  extras: string | undefined,
  compatPrimary?: string,
  compatExtras?: string
): string[] {
  return Array.from(
    new Set([
      ...splitKeyList(primary),
      ...splitKeyList(extras),
      ...splitKeyList(compatPrimary),
      ...splitKeyList(compatExtras),
    ])
  );
}

export function normalizeGeminiModel(model: string): string {
  const m = String(model ?? '').trim().toLowerCase();
  if (!m || m.includes('2.5') || m.includes('1.5') || m.includes('4-hydrogen') || m.includes('2.0') || m.includes('old')) {
    return 'gemini-3.5-flash-lite';
  }
  return model;
}

export function buildThinkingConfigForModel(model: string): Record<string, unknown> {
  const norm = normalizeGeminiModel(model);
  if (norm.startsWith('gemini-3') || norm.startsWith('gemini-4') || norm.startsWith('gemini-3.5')) {
    return { thinkingConfig: { thinkingLevel: 'LOW' } };
  }
  return {};
}

function inferProviderFromKey(
  apiKey: string,
  fallback: AiProviderKind
): AiProviderKind {
  if (apiKey.startsWith('sk-or-')) return 'openrouter';
  if (apiKey.startsWith('AIza')) return 'gemini';
  if (apiKey.startsWith('gsk_')) return 'groq';
  if (apiKey.startsWith('sk-ant-')) return 'anthropic';
  if (apiKey.startsWith('sk-')) return 'openai';
  return fallback;
}

function isBlockedPrivateHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  if (
    host === '::1' ||
    host === '::' ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true;
  }
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, aStr, bStr] = ipv4Match;
    const a = Number(aStr);
    const b = Number(bStr);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

export function resolveAzureChatCompletionsUrl(
  endpointRaw: string,
  deployment: string,
  apiVersion: string
): { url: string; effectiveDeployment: string; isFullTargetUri: boolean } | null {
  const trimmed = String(endpointRaw ?? '').trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    return null;
  }
  if (isBlockedPrivateHostname(parsed.hostname)) {
    return null;
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, '');
  const deploymentMatch = normalizedPath.match(
    /\/openai\/deployments\/([^/]+)\/chat\/completions$/i
  );

  if (deploymentMatch) {
    if (!parsed.searchParams.has('api-version')) {
      parsed.searchParams.set('api-version', apiVersion);
    }
    return {
      url: parsed.toString(),
      effectiveDeployment: decodeURIComponent(deploymentMatch[1]),
      isFullTargetUri: true,
    };
  }

  if (/\/chat\/completions$/i.test(normalizedPath)) {
    if (!parsed.searchParams.has('api-version')) {
      parsed.searchParams.set('api-version', apiVersion);
    }
    return {
      url: parsed.toString(),
      effectiveDeployment: deployment,
      isFullTargetUri: true,
    };
  }

  const safeDeployment = deployment.trim() || 'gpt-4o-mini';
  const target = new URL(
    `/openai/deployments/${encodeURIComponent(safeDeployment)}/chat/completions`,
    parsed.origin
  );
  target.searchParams.set('api-version', apiVersion);
  return {
    url: target.toString(),
    effectiveDeployment: safeDeployment,
    isFullTargetUri: false,
  };
}

export function buildAiWorkerLanes(options?: {
  preferFastEssayModel?: boolean;
}): AiWorkerLane[] {
  const preferFast = options?.preferFastEssayModel !== false;
  const geminiModel = preferFast ? ESSAY_GRADING_MODEL : PRIMARY_TEXT_MODEL;
  const geminiFallback = BACKUP_TEXT_MODEL;

  const rawByDeclared: Array<[AiProviderKind, string[]]> = [
    [
      'gemini',
      uniqueKeys(
        process.env.GEMINI_API_KEY,
        process.env.GEMINI_API_KEYS,
        process.env.VITE_GEMINI_API_KEY,
        process.env.VITE_GEMINI_API_KEYS
      ),
    ],
    ['openai', uniqueKeys(process.env.OPENAI_API_KEY, process.env.OPENAI_API_KEYS)],
    [
      'azure_openai',
      uniqueKeys(process.env.AZURE_OPENAI_API_KEY, process.env.AZURE_OPENAI_API_KEYS),
    ],
    ['groq', uniqueKeys(process.env.GROQ_API_KEY, process.env.GROQ_API_KEYS)],
    [
      'openrouter',
      uniqueKeys(process.env.OPENROUTER_API_KEY, process.env.OPENROUTER_API_KEYS),
    ],
    [
      'anthropic',
      uniqueKeys(process.env.ANTHROPIC_API_KEY, process.env.ANTHROPIC_API_KEYS),
    ],
  ];

  const seenKeys = new Set<string>();
  const geminiKeys: string[] = [];
  const openaiKeys: string[] = [];
  const azureKeys: string[] = [];
  const groqKeys: string[] = [];
  const openrouterKeys: string[] = [];
  const anthropicKeys: string[] = [];

  for (const [declared, keys] of rawByDeclared) {
    for (const k of keys) {
      if (seenKeys.has(k)) continue;
      seenKeys.add(k);
      const resolved = inferProviderFromKey(k, declared);
      if (resolved === 'gemini') geminiKeys.push(k);
      else if (resolved === 'openai') openaiKeys.push(k);
      else if (resolved === 'azure_openai') azureKeys.push(k);
      else if (resolved === 'groq') groqKeys.push(k);
      else if (resolved === 'openrouter') openrouterKeys.push(k);
      else anthropicKeys.push(k);
    }
  }

  const openaiModel =
    String(process.env.OPENAI_MODEL ?? '').trim() || 'gpt-4o-mini';
  const azureEndpoints = uniqueKeys(
    process.env.AZURE_OPENAI_ENDPOINT,
    process.env.AZURE_OPENAI_ENDPOINTS
  );
  const azureDeployments = splitKeyList(
    process.env.AZURE_OPENAI_DEPLOYMENTS ||
      process.env.AZURE_OPENAI_DEPLOYMENT ||
      'gpt-4o-mini'
  );
  const azureApiVersion =
    String(process.env.AZURE_OPENAI_API_VERSION ?? '').trim() || '2024-10-21';
  const groqModel =
    String(process.env.GROQ_MODEL ?? '').trim() ||
    'meta-llama/llama-4-scout-17b-16e-instruct';
  const openrouterModels = splitKeyList(
    process.env.OPENROUTER_MODELS ||
      process.env.OPENROUTER_MODEL ||
      'openai/gpt-4o-mini,google/gemini-3.5-flash-lite'
  );
  const anthropicModel =
    String(process.env.ANTHROPIC_MODEL ?? '').trim() || 'claude-3-5-haiku-latest';

  const geminiLanes: AiWorkerLane[] = geminiKeys.map((apiKey, i) => ({
    id: `gemini_${i + 1}`,
    provider: 'gemini',
    providerLabel: `Gemini (${geminiModel})`,
    laneLabel: `Gemini #${i + 1}`,
    model: geminiModel,
    fallbackModel: geminiFallback,
    supportsVision: supportsVisionModel('gemini', geminiModel),
    apiKey,
  }));

  const openaiLanes: AiWorkerLane[] = openaiKeys.map((apiKey, i) => ({
    id: `openai_${i + 1}`,
    provider: 'openai',
    providerLabel: `OpenAI (${openaiModel})`,
    laneLabel: `OpenAI #${i + 1}`,
    model: openaiModel,
    supportsVision: supportsVisionModel('openai', openaiModel),
    apiKey,
  }));

  const azureLanes: AiWorkerLane[] = [];
  if (azureKeys.length > 0 && azureEndpoints.length > 0) {
    let azureCounter = 0;
    const addAzureLane = (apiKey: string, endpointRaw: string, dep: string) => {
      const resolved = resolveAzureChatCompletionsUrl(endpointRaw, dep, azureApiVersion);
      if (!resolved) {
        console.warn('Skipped invalid or non-HTTPS Azure OpenAI endpoint configuration.');
        return;
      }
      azureCounter += 1;
      azureLanes.push({
        id: `azure_openai_${azureCounter}`,
        provider: 'azure_openai',
        providerLabel: `Azure OpenAI (${resolved.effectiveDeployment})`,
        laneLabel: `Azure #${azureCounter}`,
        model: resolved.effectiveDeployment,
        supportsVision: supportsVisionModel('azure_openai', resolved.effectiveDeployment),
        endpoint: resolved.url,
        apiKey,
      });
    };

    const effectivePairs: Array<{ apiKey: string; endpointRaw: string }> = [];
    if (azureKeys.length === 1 && azureEndpoints.length > 1) {
      for (const ep of azureEndpoints) {
        effectivePairs.push({ apiKey: azureKeys[0], endpointRaw: ep });
      }
    } else {
      azureKeys.forEach((apiKey, idx) => {
        const ep = azureEndpoints[idx % azureEndpoints.length];
        effectivePairs.push({ apiKey, endpointRaw: ep });
      });
    }

    for (const pair of effectivePairs) {
      const probe = resolveAzureChatCompletionsUrl(
        pair.endpointRaw,
        azureDeployments[0] || 'gpt-4o-mini',
        azureApiVersion
      );
      if (!probe) {
        console.warn('Skipped invalid or non-HTTPS Azure OpenAI endpoint configuration.');
        continue;
      }
      if (probe.isFullTargetUri) {
        addAzureLane(pair.apiKey, pair.endpointRaw, probe.effectiveDeployment);
      } else {
        for (const dep of azureDeployments) {
          addAzureLane(pair.apiKey, pair.endpointRaw, dep);
        }
      }
    }
  } else if (azureKeys.length > 0 && azureEndpoints.length === 0) {
    console.warn('AZURE_OPENAI_API_KEY is set without AZURE_OPENAI_ENDPOINT; Azure lanes skipped.');
  }

  const groqLanes: AiWorkerLane[] = groqKeys.map((apiKey, i) => ({
    id: `groq_${i + 1}`,
    provider: 'groq',
    providerLabel: `Groq (${groqModel})`,
    laneLabel: `Groq #${i + 1}`,
    model: groqModel,
    supportsVision: supportsVisionModel('groq', groqModel),
    apiKey,
  }));

  const openrouterLanes: AiWorkerLane[] = [];
  openrouterKeys.forEach((apiKey, keyIdx) => {
    openrouterModels.forEach((orModel, mIdx) => {
      openrouterLanes.push({
        id: `openrouter_${keyIdx + 1}_${mIdx + 1}`,
        provider: 'openrouter',
        providerLabel: `OpenRouter (${orModel})`,
        laneLabel: `OpenRouter #${keyIdx + 1}.${mIdx + 1}`,
        model: orModel,
        supportsVision: supportsVisionModel('openrouter', orModel),
        apiKey,
      });
    });
  });

  const anthropicLanes: AiWorkerLane[] = anthropicKeys.map((apiKey, i) => ({
    id: `anthropic_${i + 1}`,
    provider: 'anthropic',
    providerLabel: `Claude (${anthropicModel})`,
    laneLabel: `Claude #${i + 1}`,
    model: anthropicModel,
    supportsVision: supportsVisionModel('anthropic', anthropicModel),
    apiKey,
  }));

  const buckets = [
    geminiLanes,
    openaiLanes,
    azureLanes,
    groqLanes,
    openrouterLanes,
    anthropicLanes,
  ];
  const interleaved: AiWorkerLane[] = [];
  const maxLen = Math.max(0, ...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i++) {
    for (const bucket of buckets) {
      if (i < bucket.length) {
        interleaved.push(bucket[i]);
      }
    }
  }
  return interleaved;
}

export function getAiPoolStatusSummary(): AiPoolStatusSummary {
  const lanes = buildAiWorkerLanes({ preferFastEssayModel: true });
  const now = Date.now();
  const healthyLanes = lanes.filter(
    (lane) => (laneCooldowns.get(lane.id) ?? 0) <= now
  ).length;

  const grouped = new Map<AiProviderKind, AiPoolProviderSummary>();
  const labelByKind: Record<AiProviderKind, string> = {
    gemini: 'Google Gemini',
    openai: 'OpenAI',
    azure_openai: 'Azure OpenAI',
    groq: 'Groq Vision',
    openrouter: 'OpenRouter',
    anthropic: 'Anthropic Claude',
  };

  for (const lane of lanes) {
    const existing = grouped.get(lane.provider);
    if (existing) {
      existing.laneCount += 1;
      if (!existing.models.includes(lane.model)) {
        existing.models.push(lane.model);
      }
    } else {
      grouped.set(lane.provider, {
        provider: lane.provider,
        label: labelByKind[lane.provider],
        laneCount: 1,
        models: [lane.model],
      });
    }
  }

  const totalLanes = lanes.length;
  const recommendedConcurrency = totalLanes <= 1 ? 1 : 2;

  return {
    totalLanes,
    healthyLanes,
    recommendedConcurrency,
    providers: Array.from(grouped.values()),
  };
}

export function isQuotaOrRateLimitError(error: unknown): boolean {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    message.includes('429') ||
    message.includes('resource_exhausted') ||
    message.includes('rate limit') ||
    message.includes('rate_limit') ||
    message.includes('too many requests') ||
    message.includes('quota')
  );
}

export function isModelNotFoundError(error: unknown): boolean {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    message.includes('(404)') ||
    message.includes('not_found') ||
    message.includes('no longer available') ||
    message.includes('is not found')
  );
}

export function isTransientProviderError(error: unknown): boolean {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    isQuotaOrRateLimitError(error) ||
    message.includes('503') ||
    message.includes('502') ||
    message.includes('500') ||
    message.includes('unavailable') ||
    message.includes('overloaded') ||
    message.includes('high demand') ||
    message.includes('deadline_exceeded') ||
    message.includes('econnreset') ||
    message.includes('etimedout') ||
    message.includes('fetch failed') ||
    message.includes('socket') ||
    message.includes('abort') ||
    message.includes('timeout') ||
    message.includes('timed out')
  );
}

export async function callGeminiRest(params: {
  apiKey: string;
  model: string;
  parts: MultimodalPart[];
  geminiConfig?: Record<string, unknown>;
  timeoutMs?: number;
  laneLabel?: string;
}): Promise<string> {
  const actualModel = normalizeGeminiModel(params.model);
  const label = params.laneLabel || `Gemini (${actualModel})`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 28_000);

  const sendRest = async (includeThinking: boolean) => {
    const rawConfig: Record<string, unknown> = {
      ...(includeThinking ? buildThinkingConfigForModel(actualModel) : {}),
      ...(params.geminiConfig ?? {}),
    };
    delete rawConfig.abortSignal;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      actualModel
    )}:generateContent?key=${encodeURIComponent(params.apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'aistudio-build',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: params.parts,
          },
        ],
        ...(Object.keys(rawConfig).length > 0 ? { generationConfig: rawConfig } : {}),
      }),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        finishReason?: string;
      }>;
      promptFeedback?: { blockReason?: string };
      error?: { message?: string; status?: string; code?: number };
    };

    return { res, data };
  };

  try {
    let { res, data } = await sendRest(true);

    if (
      !res.ok &&
      res.status === 400 &&
      String(data?.error?.message ?? '')
        .toLowerCase()
        .match(/thinking|thinkingbudget|thinkinglevel/)
    ) {
      ({ res, data } = await sendRest(false));
    }

    if (!res.ok) {
      const statusToken = data?.error?.status ? `${data.error.status} ` : '';
      const errMsg = data?.error?.message || `HTTP ${res.status}`;
      throw new Error(`${label} (${res.status}): ${statusToken}${errMsg}`);
    }

    const parts = data?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
      ? parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('')
      : '';

    if (!text) {
      const reason =
        data?.promptFeedback?.blockReason ||
        data?.candidates?.[0]?.finishReason ||
        'EMPTY_RESPONSE';
      throw new Error(`${label}: Phản hồi trống từ Gemini (${reason}).`);
    }

    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAiCompatibleLane(params: {
  endpoint: string;
  lane: AiWorkerLane;
  parts: MultimodalPart[];
  timeoutMs: number;
  authMode?: 'bearer' | 'azure_api_key';
  extraHeaders?: Record<string, string>;
}): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs);

  const contentBlocks = params.parts.map((p) => {
    if ('text' in p) {
      return { type: 'text', text: p.text };
    }
    return {
      type: 'image_url',
      image_url: {
        url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`,
      },
    };
  });

  const authHeaders: Record<string, string> =
    params.authMode === 'azure_api_key'
      ? { 'api-key': params.lane.apiKey }
      : { Authorization: `Bearer ${params.lane.apiKey}` };

  const sendRequest = async (useJsonFormat: boolean) => {
    const bodyPayload: Record<string, unknown> = {
      model: params.lane.model,
      temperature: 0.1,
      messages: [
        {
          role: 'system',
          content:
            'Bạn là chuyên gia giáo dục tại Việt Nam. Luôn trả lời ĐÚNG 1 JSON object hợp lệ khớp chính xác các trường được yêu cầu trong prompt, không thêm markdown bọc ngoài.',
        },
        {
          role: 'user',
          content: contentBlocks,
        },
      ],
    };
    if (useJsonFormat) {
      bodyPayload.response_format = { type: 'json_object' };
    }

    const res = await fetch(params.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
        ...(params.extraHeaders ?? {}),
      },
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
    };
    return { res, data };
  };

  try {
    let { res, data } = await sendRequest(true);
    if (
      !res.ok &&
      res.status === 400 &&
      String(data?.error?.message ?? '')
        .toLowerCase()
        .match(/response_format|json_object|structured/)
    ) {
      ({ res, data } = await sendRequest(false));
    }

    if (!res.ok) {
      const errMsg = data?.error?.message || `HTTP ${res.status}`;
      throw new Error(`${params.lane.laneLabel} (${res.status}): ${errMsg}`);
    }

    const text = data.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error(`${params.lane.laneLabel}: Phản hồi trống từ AI.`);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function callAnthropicLane(params: {
  lane: AiWorkerLane;
  parts: MultimodalPart[];
  timeoutMs: number;
}): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs);

  const contentBlocks = params.parts.map((p) => {
    if ('text' in p) {
      return { type: 'text', text: p.text };
    }
    return {
      type: 'image',
      source: {
        type: 'base64',
        media_type: p.inlineData.mimeType || 'image/jpeg',
        data: p.inlineData.data,
      },
    };
  });

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': params.lane.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: params.lane.model,
        max_tokens: 2048,
        temperature: 0.1,
        system:
          'Bạn là chuyên gia giáo dục tại Việt Nam. Chỉ trả về ĐÚNG 1 JSON object hợp lệ theo yêu cầu trong prompt.',
        messages: [
          {
            role: 'user',
            content: contentBlocks,
          },
        ],
      }),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      content?: Array<{ type?: string; text?: string }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      const errMsg = data?.error?.message || `HTTP ${res.status}`;
      throw new Error(`${params.lane.laneLabel} (${res.status}): ${errMsg}`);
    }

    const text = (data.content || [])
      .filter((c) => c.type === 'text' && typeof c.text === 'string')
      .map((c) => c.text)
      .join('\n');
    if (!text) {
      throw new Error(`${params.lane.laneLabel}: Phản hồi trống từ AI.`);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export function selectOrderedLanes(
  lanes: AiWorkerLane[],
  preferredSlot?: number,
  options?: { prioritizeGemini?: boolean }
): AiWorkerLane[] {
  if (lanes.length === 0) return [];
  const now = Date.now();
  const healthy = lanes.filter((l) => (laneCooldowns.get(l.id) ?? 0) <= now);
  const cooling = lanes.filter((l) => (laneCooldowns.get(l.id) ?? 0) > now);

  const rotateList = (list: AiWorkerLane[], slot: number) => {
    if (list.length <= 1) return list;
    const start = ((slot % list.length) + list.length) % list.length;
    return [...list.slice(start), ...list.slice(0, start)];
  };

  const slot =
    typeof preferredSlot === 'number' && Number.isFinite(preferredSlot) && preferredSlot >= 0
      ? Math.floor(preferredSlot)
      : globalRoundRobinCursor++;

  if (options?.prioritizeGemini) {
    const healthyGemini = rotateList(
      healthy.filter((l) => l.provider === 'gemini'),
      slot
    );
    const healthyOther = rotateList(
      healthy.filter((l) => l.provider !== 'gemini'),
      slot
    );
    const coolingGemini = rotateList(
      cooling.filter((l) => l.provider === 'gemini'),
      slot
    );
    const coolingOther = rotateList(
      cooling.filter((l) => l.provider !== 'gemini'),
      slot
    );
    return [...healthyGemini, ...healthyOther, ...coolingGemini, ...coolingOther];
  }

  return [...rotateList(healthy, slot), ...rotateList(cooling, slot)];
}

export async function runMultimodalJsonAcrossPool(params: {
  parts: MultimodalPart[];
  geminiConfig?: Record<string, unknown>;
  timeoutMs?: number;
  preferFastEssayModel?: boolean;
  preferredSlot?: number;
}): Promise<{
  text: string;
  provider: AiProviderKind;
  providerLabel: string;
  model: string;
  laneLabel: string;
}> {
  const allLanes = buildAiWorkerLanes({
    preferFastEssayModel: params.preferFastEssayModel,
  });

  if (allLanes.length === 0) {
    throw new Error(
      'Chưa có khóa AI nào được cấu hình trên máy chủ (GEMINI_API_KEY). Vui lòng thiết lập GEMINI_API_KEY hoặc khóa AI dự phòng trong Settings > Secrets hoặc Environment Variables trên Vercel.'
    );
  }

  const hasMedia = params.parts.some((p) => 'inlineData' in p);
  const candidateLanes = hasMedia
    ? allLanes.filter((lane) => lane.supportsVision)
    : allLanes;

  if (hasMedia && candidateLanes.length === 0) {
    throw new Error(
      'Các model AI đang cấu hình (ví dụ Groq/OpenRouter chỉ đọc chữ) không hỗ trợ đọc ảnh bài làm. Vui lòng cấu hình GEMINI_API_KEY (gemini-3.5-flash-lite) hoặc chọn model hỗ trợ vision.'
    );
  }

  const orderedLanes = selectOrderedLanes(candidateLanes, params.preferredSlot, {
    prioritizeGemini: hasMedia,
  });
  const maxAttempts = Math.min(Math.max(orderedLanes.length, 2), 6);
  const baseTimeout = params.timeoutMs ?? 28_000;

  let lastError: unknown;

  for (let i = 0; i < maxAttempts; i++) {
    const lane = orderedLanes[i % orderedLanes.length];
    let activeModel = lane.model;

    try {
      let text = '';
      if (lane.provider === 'gemini') {
        const geminiModels = Array.from(
          new Set(
            [
              lane.model,
              lane.fallbackModel,
              ESSAY_GRADING_MODEL,
              BACKUP_TEXT_MODEL,
              COMPAT_FALLBACK_GEMINI_MODEL,
            ].filter((m): m is string => Boolean(m && m.trim()))
          )
        );
        let geminiErr: unknown;
        let geminiDone = false;
        for (let mIdx = 0; mIdx < geminiModels.length; mIdx++) {
          const candidateModel = geminiModels[mIdx];
          activeModel = candidateModel;
          try {
            text = await callGeminiRest({
              apiKey: lane.apiKey,
              model: candidateModel,
              parts: params.parts,
              geminiConfig: params.geminiConfig,
              timeoutMs: baseTimeout,
              laneLabel: lane.laneLabel,
            });
            geminiDone = true;
            break;
          } catch (mErr) {
            geminiErr = mErr;
            const hasMoreModels = mIdx < geminiModels.length - 1;
            if (
              hasMoreModels &&
              (isModelNotFoundError(mErr) ||
                (orderedLanes.length === 1 && isTransientProviderError(mErr)))
            ) {
              console.warn(
                `Gemini model ${candidateModel} unavailable on ${lane.laneLabel}, trying fallback model:`,
                mErr instanceof Error ? mErr.message : String(mErr)
              );
              continue;
            }
            throw mErr;
          }
        }
        if (!geminiDone && geminiErr) {
          throw geminiErr;
        }
      } else if (lane.provider === 'openai') {
        text = await callOpenAiCompatibleLane({
          endpoint: 'https://api.openai.com/v1/chat/completions',
          lane,
          parts: params.parts,
          timeoutMs: baseTimeout,
        });
      } else if (lane.provider === 'azure_openai') {
        if (!lane.endpoint) {
          throw new Error(`${lane.laneLabel}: Thiếu URL endpoint hợp lệ của Azure OpenAI.`);
        }
        text = await callOpenAiCompatibleLane({
          endpoint: lane.endpoint,
          lane,
          parts: params.parts,
          timeoutMs: baseTimeout,
          authMode: 'azure_api_key',
        });
      } else if (lane.provider === 'groq') {
        text = await callOpenAiCompatibleLane({
          endpoint: 'https://api.groq.com/openai/v1/chat/completions',
          lane,
          parts: params.parts,
          timeoutMs: baseTimeout,
        });
      } else if (lane.provider === 'openrouter') {
        const referer =
          String(process.env.APP_URL ?? '').trim() || 'https://diem10-ly.vercel.app';
        text = await callOpenAiCompatibleLane({
          endpoint: 'https://openrouter.ai/api/v1/chat/completions',
          lane,
          parts: params.parts,
          timeoutMs: baseTimeout,
          extraHeaders: {
            'HTTP-Referer': referer,
            'X-Title': 'Diem10 Exam Grader',
          },
        });
      } else {
        text = await callAnthropicLane({
          lane,
          parts: params.parts,
          timeoutMs: baseTimeout,
        });
      }

      return {
        text,
        provider: lane.provider,
        providerLabel:
          lane.provider === 'gemini' ? `Gemini (${activeModel})` : lane.providerLabel,
        model: activeModel,
        laneLabel: lane.laneLabel,
      };
    } catch (err) {
      lastError = err;
      const msgLower = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const isVisionUnsupportedErr =
        hasMedia &&
        (msgLower.includes('image') ||
          msgLower.includes('vision') ||
          msgLower.includes('multimodal') ||
          msgLower.includes('must be a string'));

      if (
        isQuotaOrRateLimitError(err) ||
        isVisionUnsupportedErr ||
        msgLower.includes('(401)') ||
        msgLower.includes('(402)') ||
        msgLower.includes('(403)')
      ) {
        laneCooldowns.set(lane.id, Date.now() + LANE_QUOTA_COOLDOWN_MS);
      } else if (isTransientProviderError(err)) {
        laneCooldowns.set(lane.id, Date.now() + LANE_TRANSIENT_COOLDOWN_MS);
      }

      const hasMoreDistinctLanes = orderedLanes.length > i + 1;
      if (
        !isTransientProviderError(err) &&
        !isVisionUnsupportedErr &&
        !isModelNotFoundError(err) &&
        !hasMoreDistinctLanes &&
        !lane.fallbackModel
      ) {
        throw err;
      }
      console.warn(
        `AI lane ${lane.laneLabel} (${activeModel}) failed, failing over to next lane:`,
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  throw lastError;
}
