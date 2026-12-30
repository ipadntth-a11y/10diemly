import type {
  WorkbookQuestion,
  WorkbookQuestionExplanation,
  WorkbookQuestionType,
} from '../types';

export interface WorkbookExplanationInput {
  id: string;
  type: WorkbookQuestionType;
  stem: string;
  options?: string[];
  correctAnswer: string | boolean[];
  imageHint?: string;
  topic?: string;
  lesson?: string;
  unit?: string;
}

interface PhysicsRuleTemplate {
  pattern: RegExp;
  formulaOrRule: string;
  shortReason: (answerLabel: string, unit?: string) => string;
  commonTrap: string;
}

const PHYSICS_RULE_TEMPLATES: PhysicsRuleTemplate[] = [
  {
    pattern: /moment\s*lực|mô\s*men\s*lực|ngẫu\s*lực|cánh\s*tay\s*đòn|đòn\s*bẩy|bập\s*bênh/i,
    formulaOrRule: 'M = F · d (ΣM_thuận = ΣM_ngược)',
    shortReason: (ans) =>
      `Áp dụng quy tắc moment lực M = F · d quanh trục quay, so sánh độ lớn hai vế suy ra đáp án ${ans}.`,
    commonTrap: 'Dễ lấy nhầm khoảng cách xiên thay vì cánh tay đòn d vuông góc với giá của lực.',
  },
  {
    pattern: /cân\s*bằng\s*(?:của\s*)?vật\s*rắn|lực\s*tổng\s*hợp|quy\s*tắc\s*hình\s*bình\s*hành/i,
    formulaOrRule: 'ΣF = 0, ΣM = 0',
    shortReason: (ans) =>
      `Vật đứng yên cân bằng khi hợp lực và tổng moment lực cùng bằng 0, chiếu lên trục suy ra ${ans}.`,
    commonTrap: 'Hay quên xét dấu của lực hoặc nhầm góc α giữa hai vectơ lực khi tính hợp lực.',
  },
  {
    pattern: /ma\s*sát|hệ\s*số\s*ma\s*sát/i,
    formulaOrRule: 'F_ms = μ · N',
    shortReason: (ans) =>
      `Tính áp lực N vuông góc mặt tiếp xúc rồi áp dụng F_ms = μ · N, đối chiếu điều kiện đề cho ${ans}.`,
    commonTrap: 'Thường nhầm N = P trên mặt phẳng nghiêng thay vì N = P · cosα.',
  },
  {
    pattern: /định\s*luật\s*(?:ii|2)\s*newton|gia\s*tốc|hợp\s*lực\s*tác\s*dụng/i,
    formulaOrRule: 'F_hl = m · a',
    shortReason: (ans) =>
      `Phân tích các lực theo chiều chuyển động rồi áp dụng F_hl = m · a, rút ra kết quả ${ans}.`,
    commonTrap: 'Bỏ sót lực cản/ma sát hoặc chưa đổi khối lượng về kg trước khi tính.',
  },
  {
    pattern: /động\s*lượng|va\s*chạm|bảo\s*toàn\s*động\s*lượng|xung\s*lượng/i,
    formulaOrRule: 'p = m · v · Δp = F · Δt',
    shortReason: (ans) =>
      `Dùng định luật bảo toàn động lượng cho hệ kín (hoặc độ biến thiên Δp = F · Δt), chọn đúng chiều dương được ${ans}.`,
    commonTrap: 'Dễ cộng đại số mà quên dấu âm khi vật chuyển động ngược chiều dương đã chọn.',
  },
  {
    pattern: /công\s*suất|hiệu\s*suất|công\s*cơ\s*học/i,
    formulaOrRule: 'A = F · s · cosα · P = A / t',
    shortReason: (ans) =>
      `Thay đúng góc α giữa lực và độ dịch chuyển vào công thức A = F·s·cosα (hoặc P = A/t) để nhận được ${ans}.`,
    commonTrap: 'Hay quên nhân cosα hoặc nhầm đơn vị kW, phút sang W, giây.',
  },
  {
    pattern: /động\s*năng|thế\s*năng|cơ\s*năng|bảo\s*toàn\s*cơ\s*năng/i,
    formulaOrRule: 'W = W_đ + W_t = ½mv² + mgh',
    shortReason: (ans) =>
      `Áp dụng bảo toàn cơ năng (bỏ qua ma sát) hoặc định lí động năng giữa hai mốc vị trí, suy ra ${ans}.`,
    commonTrap: 'Dễ nhầm mốc thế năng hoặc quên bình phương vận tốc v trong ½mv².',
  },
  {
    pattern: /rơi\s*tự\s*do|ném\s*ngang|ném\s*xiên|chuyển\s*động\s*thẳng\s*biến\s*đổi|đồ\s*thị\s*v/i,
    formulaOrRule: 'v = v_0 + a·t · s = v_0·t + ½a·t²',
    shortReason: (ans) =>
      `Dùng các phương trình động học (hoặc diện tích/độ dốc đồ thị v–t) xác định đại lượng cần tìm là ${ans}.`,
    commonTrap: 'Hay nhầm dấu gia tốc khi vật chuyển động chậm dần đều hoặc lấy sai hệ trục.',
  },
  {
    pattern: /chuyển\s*động\s*tròn|lực\s*hướng\s*tâm|tốc\s*độ\s*góc|chu\s*kì\s*quay/i,
    formulaOrRule: 'v = ω · r · a_ht = v² / r = ω² · r',
    shortReason: (ans) =>
      `Liên hệ giữa v, ω, f, T và gia tốc hướng tâm a_ht = v²/r cho kết quả khớp với ${ans}.`,
    commonTrap: 'Thường quên đổi bán kính r từ cm sang m hoặc nhầm chu kì T với tần số f.',
  },
  {
    pattern: /áp\s*suất\s*chất\s*lỏng|đẩy\s*acsimet|archimedes|khí\s*lí\s*tưởng|bình\s*khí|nhiệt\s*độ\s*kelvin|đẳng\s*(?:tích|áp|nhiệt)/i,
    formulaOrRule: 'p · V / T = const · F_A = ρ · g · V',
    shortReason: (ans) =>
      `Áp dụng đúng phương trình trạng thái (nhớ T theo Kelvin) hoặc công thức áp suất/Archimedes suy ra ${ans}.`,
    commonTrap: 'Rất hay quên đổi nhiệt độ từ °C sang K (T = t + 273) hoặc đổi lít sang m³.',
  },
  {
    pattern: /nhiệt\s*lượng|nhiệt\s*dung\s*riêng|nóng\s*chảy|hóa\s*hơi|nội\s*năng|nguyên\s*lí\s*(?:i|1)\s*nhiệt/i,
    formulaOrRule: 'Q = m · c · ΔT · ΔU = Q + A',
    shortReason: (ans) =>
      `Dùng công thức nhiệt lượng hoặc quy ước dấu ΔU = Q + A của nguyên lí I NĐLH, xác định được ${ans}.`,
    commonTrap: 'Dễ sai dấu của A và Q (hệ nhận: +, hệ truyền/thực hiện: –).',
  },
  {
    pattern: /dao\s*động|con\s*lắc|biên\s*độ|pha\s*ban\s*đầu|tần\s*số\s*góc/i,
    formulaOrRule: 'x = A·cos(ωt + φ) · v_max = ωA',
    shortReason: (ans) =>
      `Sử dụng phương trình dao động điều hòa và hệ thức độc lập A² = x² + v²/ω² suy ra ${ans}.`,
    commonTrap: 'Hay nhầm ω với f (ω = 2πf) hoặc quên dấu pha ban đầu φ theo chiều chuyển động.',
  },
  {
    pattern: /sóng\s*(?:cơ|âm|ánh\s*sáng|điện\s*từ)|bước\s*sóng|giao\s*thoa|sóng\s*dừng/i,
    formulaOrRule: 'λ = v · T = v / f',
    shortReason: (ans) =>
      `Áp dụng quan hệ λ = v/f và điều kiện giao thoa/sóng dừng theo đúng giả thiết, thu được ${ans}.`,
    commonTrap: 'Dễ nhầm khoảng cách giữa hai nút/bụng liên tiếp là λ thay vì λ/2.',
  },
  {
    pattern: /từ\s*trường|lực\s*từ|lorentz|cảm\s*ứng\s*từ|từ\s*thông|faraday|lenz|suất\s*điện\s*động\s*cảm\s*ứng|dòng\s*điện\s*xoay\s*chiều/i,
    formulaOrRule: 'F = B·I·l·sinα · Φ = B·S·cosα · e_c = −ΔΦ/Δt',
    shortReason: (ans) =>
      `Áp dụng đúng công thức lực từ/từ thông/cảm ứng điện từ và quy tắc bàn tay để xác định ${ans}.`,
    commonTrap: 'Hay nhầm góc α là góc giữa B và mặt phẳng khung dây thay vì góc với pháp tuyến.',
  },
  {
    pattern: /điện\s*trường|coulomb|tụ\s*điện|định\s*luật\s*ohm|hiệu\s*điện\s*thế|điện\s*trở/i,
    formulaOrRule: 'F = k|q₁q₂|/r² · I = U/R · q = C·U',
    shortReason: (ans) =>
      `Dùng đúng định luật Coulomb/Ohm và quy tắc ghép mạch điện để tính được ${ans}.`,
    commonTrap: 'Dễ quên bình phương khoảng cách r² hoặc chưa đổi cm/μC sang đơn vị chuẩn SI.',
  },
  {
    pattern: /hạt\s*nhân|phóng\s*xạ|độ\s*hụt\s*khối|năng\s*lượng\s*liên\s*kết|đồng\s*vị/i,
    formulaOrRule: 'ΔE = Δm·c² · N = N_0·2^(−t/T)',
    shortReason: (ans) =>
      `Áp dụng bảo toàn số khối A, điện tích Z và quy luật phóng xạ N = N_0·2^(−t/T), suy ra ${ans}.`,
    commonTrap: 'Thường nhầm số hạt còn lại N với số hạt đã bị phân rã ΔN = N_0 − N.',
  },
];

function formatCompactAnswer(type: WorkbookQuestionType, correctAnswer: string | boolean[], unit?: string): string {
  if (type === 'DS') {
    const arr = Array.isArray(correctAnswer) ? correctAnswer : [];
    if (arr.length === 0) return 'theo đúng dữ kiện đề';
    return arr
      .slice(0, 4)
      .map((v, i) => `${['a', 'b', 'c', 'd'][i]}) ${v ? 'Đ' : 'S'}`)
      .join(', ');
  }
  const raw = typeof correctAnswer === 'string' ? correctAnswer.trim() : '';
  if (!raw || raw.toUpperCase() === 'PENDING') {
    return 'theo kết quả đã chấm';
  }
  return unit && !raw.includes(unit) ? `${raw} ${unit}` : raw;
}

function clampSentence(text: string, maxLen = 180): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

export function generateWorkbookExplanation(
  input: WorkbookExplanationInput
): WorkbookQuestionExplanation {
  const answerLabel = formatCompactAnswer(input.type, input.correctAnswer, input.unit);
  const haystack = [
    input.stem || '',
    input.topic || '',
    input.lesson || '',
    input.imageHint || '',
    ...(input.options || []),
  ].join(' ');

  const matched = PHYSICS_RULE_TEMPLATES.find((tpl) => tpl.pattern.test(haystack));
  if (matched) {
    return {
      formulaOrRule: matched.formulaOrRule,
      shortExplanation: clampSentence(matched.shortReason(answerLabel, input.unit), 180),
      commonTrap: matched.commonTrap,
    };
  }

  const imageCue = input.imageHint ? ` kết hợp dữ kiện trên hình minh họa` : '';
  if (input.type === 'TN') {
    return {
      formulaOrRule: 'Phân tích đại lượng & đổi đơn vị SI',
      shortExplanation: clampSentence(
        `Từ giả thiết đề bài${imageCue}, xác định đúng đại lượng cần tìm và kiểm tra đơn vị SI thì phương án ${answerLabel} phù hợp nhất.`,
        180
      ),
      commonTrap: 'Các phương án nhiễu thường sai hệ số 2, dấu âm/dương hoặc chưa đổi đơn vị chuẩn.',
    };
  }

  if (input.type === 'DS') {
    return {
      formulaOrRule: 'Kiểm chứng độc lập từng mệnh đề a, b, c, d',
      shortExplanation: clampSentence(
        `Xét riêng điều kiện áp dụng và số liệu từng ý${imageCue} để xác định tổ hợp đúng là ${answerLabel}.`,
        180
      ),
      commonTrap: 'Dễ chọn theo cảm tính cả câu hoặc bỏ sót điều kiện giới hạn trong từng mệnh đề.',
    };
  }

  return {
    formulaOrRule: 'Lập phương trình → thay số SI → làm tròn',
    shortExplanation: clampSentence(
      `Thay đầy đủ số liệu chuẩn SI vào biểu thức liên hệ${imageCue} và làm tròn đúng yêu cầu đề sẽ thu được ${answerLabel}.`,
      180
    ),
    commonTrap: 'Hay mất điểm do quên đổi đơn vị (cm, g, phút, °C) hoặc làm tròn sai chữ số.',
  };
}

export function toWorkbookExplanationInput(
  question: WorkbookQuestion
): WorkbookExplanationInput {
  return {
    id: question.id,
    type: question.type,
    stem: question.prompt,
    ...(Array.isArray(question.options) && question.options.length > 0
      ? { options: question.options }
      : {}),
    correctAnswer: question.answerKey,
    ...(question.imageUrl || question.image ? { imageHint: question.imageUrl || question.image } : {}),
    ...(question.topic ? { topic: question.topic } : {}),
    ...(question.lesson ? { lesson: question.lesson } : {}),
    ...(question.unit ? { unit: question.unit } : {}),
  };
}

export function buildWorkbookExplanationsMap(
  inputs: WorkbookExplanationInput[]
): Record<string, WorkbookQuestionExplanation> {
  const out: Record<string, WorkbookQuestionExplanation> = {};
  inputs.forEach((item) => {
    const key = String(item.id || '').trim();
    if (!key) return;
    out[key] = generateWorkbookExplanation(item);
  });
  return out;
}

export function resolveQuestionExplanation(
  question: WorkbookQuestion
): WorkbookQuestionExplanation {
  if (
    question.explanationDetail &&
    typeof question.explanationDetail === 'object' &&
    question.explanationDetail.shortExplanation?.trim()
  ) {
    return {
      formulaOrRule:
        question.explanationDetail.formulaOrRule?.trim() || 'Kiến thức trọng tâm CT GDPT 2018',
      shortExplanation: clampSentence(question.explanationDetail.shortExplanation, 180),
      commonTrap:
        question.explanationDetail.commonTrap?.trim() ||
        'Kiểm tra lại đơn vị chuẩn SI và dấu của đại lượng trước khi chọn.',
    };
  }

  const rawText = question.explanation?.replace(/\s+/g, ' ').trim() || '';
  const isLegacyPlaceholder = /^đối chiếu bảng đáp án chuẩn\s*\(/i.test(rawText);
  if (rawText && !isLegacyPlaceholder) {
    const generated = generateWorkbookExplanation(toWorkbookExplanationInput(question));
    return {
      formulaOrRule: generated.formulaOrRule,
      shortExplanation: clampSentence(rawText, 180),
      commonTrap: generated.commonTrap,
    };
  }

  return generateWorkbookExplanation(toWorkbookExplanationInput(question));
}

export function formatExplanationSummary(exp: WorkbookQuestionExplanation): string {
  const parts = [exp.formulaOrRule, exp.shortExplanation].filter(Boolean);
  return parts.join(' — ');
}
