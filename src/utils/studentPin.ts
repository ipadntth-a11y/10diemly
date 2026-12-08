import type { Exam, StudentAnswer, Submission } from '../types';

export function normalizeFourDigitPin(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 4);
}

export function isValidFourDigitPin(raw: string): boolean {
  return /^\d{4}$/.test(raw.trim());
}

/**
 * Pure-JS SHA-256 fallback for environments without SubtleCrypto (e.g. non-secure origins or Node CJS tests).
 */
function sha256HexFallback(asciiInput: string): string {
  const bytes = new TextEncoder().encode(asciiInput);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((val) => val.toString(16).padStart(8, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    try {
      const data = new TextEncoder().encode(input);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return sha256HexFallback(input);
    }
  }
  return sha256HexFallback(input);
}

function generateRandomSaltHex(byteLength = 8): string {
  const arr = new Uint8Array(byteLength);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashStudentPin(pin: string, scopeKey = ''): Promise<string> {
  const clean = normalizeFourDigitPin(pin);
  if (!isValidFourDigitPin(clean)) {
    throw new Error('Mã PIN phải gồm đúng 4 chữ số (ví dụ: 1234).');
  }
  const salt = generateRandomSaltHex(8);
  const digest = await sha256Hex(`10diemly_pin_v1:${salt}:${scopeKey.trim().toUpperCase()}:${clean}`);
  return `v1_${salt}_${digest}`;
}

export async function verifyStudentPin(
  pin: string,
  storedPinHash: string | undefined | null,
  scopeKey = ''
): Promise<boolean> {
  const clean = normalizeFourDigitPin(pin);
  if (!isValidFourDigitPin(clean) || !storedPinHash) return false;
  const trimmedHash = storedPinHash.trim();
  if (trimmedHash.startsWith('v1_')) {
    const parts = trimmedHash.split('_');
    if (parts.length !== 3) return false;
    const [, salt, expectedDigest] = parts;
    const candidateScoped = await sha256Hex(
      `10diemly_pin_v1:${salt}:${scopeKey.trim().toUpperCase()}:${clean}`
    );
    if (candidateScoped === expectedDigest) return true;
    const candidateUnscoped = await sha256Hex(`10diemly_pin_v1:${salt}::${clean}`);
    return candidateUnscoped === expectedDigest;
  }
  return trimmedHash === clean;
}

export interface SubmissionScoreBreakdown {
  objectiveEarned: number;
  objectiveMax: number;
  objectiveCount: number;
  mcqEarned: number;
  mcqMax: number;
  tfEarned: number;
  tfMax: number;
  shortEarned: number;
  shortMax: number;
  essayEarned: number;
  essayMax: number;
  essayCount: number;
  hasEssay: boolean;
  essayPending: boolean;
  totalScore: number;
  maxScore: number;
  score10: number;
}

export function computeSubmissionScoreBreakdown(
  submission: Submission,
  exam?: Exam | null
): SubmissionScoreBreakdown {
  let mcqEarned = 0;
  let mcqMax = 0;
  let tfEarned = 0;
  let tfMax = 0;
  let shortEarned = 0;
  let shortMax = 0;
  let essayEarned = 0;
  let essayMax = 0;
  let objectiveCount = 0;
  let essayCount = 0;

  const answers: StudentAnswer[] = Array.isArray(submission.answers) ? submission.answers : [];
  const questionById = new Map((exam?.questions || []).map((q) => [q.id, q]));

  answers.forEach((ans) => {
    const q = questionById.get(ans.questionId);
    const type = ans.type || q?.type || 'mcq';
    const earned = Number(ans.score || 0);
    const max = Number(ans.maxScore || q?.maxScore || 0);

    if (type === 'essay') {
      essayCount += 1;
      essayEarned += earned;
      essayMax += max;
    } else {
      objectiveCount += 1;
      if (type === 'mcq') {
        mcqEarned += earned;
        mcqMax += max;
      } else if (type === 'true_false') {
        tfEarned += earned;
        tfMax += max;
      } else {
        shortEarned += earned;
        shortMax += max;
      }
    }
  });

  const round2 = (v: number) => Number(v.toFixed(2));
  const objectiveEarned = round2(mcqEarned + tfEarned + shortEarned);
  const objectiveMax = round2(mcqMax + tfMax + shortMax);
  const maxScore = submission.maxScore > 0 ? submission.maxScore : round2(objectiveMax + essayMax) || 10;
  const totalScore = Number(submission.totalScore || 0);
  const score10 = maxScore > 0 ? round2((totalScore / maxScore) * 10) : 0;

  return {
    objectiveEarned,
    objectiveMax,
    objectiveCount,
    mcqEarned: round2(mcqEarned),
    mcqMax: round2(mcqMax),
    tfEarned: round2(tfEarned),
    tfMax: round2(tfMax),
    shortEarned: round2(shortEarned),
    shortMax: round2(shortMax),
    essayEarned: round2(essayEarned),
    essayMax: round2(essayMax),
    essayCount,
    hasEssay: essayCount > 0 || essayMax > 0,
    essayPending: submission.status === 'pending_essay',
    totalScore: round2(totalScore),
    maxScore: round2(maxScore),
    score10,
  };
}
