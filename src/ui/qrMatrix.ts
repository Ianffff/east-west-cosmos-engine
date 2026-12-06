/**
 * Zero-dependency ISO/IEC 18004 QR Code Matrix Generator (Byte Mode, ECC Level M, Versions 1–6).
 * Pure deterministic TypeScript implementation suitable for crisp HTML5 Canvas rendering.
 */

interface QrVersionSpec {
  version: number;
  size: number;
  totalDataCodewords: number;
  ecPerBlock: number;
  numBlocks: number;
  alignCenters: readonly number[];
}

// ISO/IEC 18004 Table 9 — ECC Level M (15% recovery), Versions 1–6 (up to 106 UTF-8 bytes)
const QR_VERSIONS_M: readonly QrVersionSpec[] = [
  { version: 1, size: 21, totalDataCodewords: 16, ecPerBlock: 10, numBlocks: 1, alignCenters: [] },
  { version: 2, size: 25, totalDataCodewords: 28, ecPerBlock: 16, numBlocks: 1, alignCenters: [6, 18] },
  { version: 3, size: 29, totalDataCodewords: 44, ecPerBlock: 26, numBlocks: 1, alignCenters: [6, 22] },
  { version: 4, size: 33, totalDataCodewords: 64, ecPerBlock: 18, numBlocks: 2, alignCenters: [6, 26] },
  { version: 5, size: 37, totalDataCodewords: 86, ecPerBlock: 24, numBlocks: 2, alignCenters: [6, 30] },
  { version: 6, size: 41, totalDataCodewords: 108, ecPerBlock: 16, numBlocks: 4, alignCenters: [6, 34] },
];

// GF(256) lookup tables for primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255]!;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a]! + GF_LOG[b]!]!;
}

function buildRsGenerator(degree: number): Uint8Array {
  let poly: number[] = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const root = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j += 1) {
      next[j] = next[j]! ^ poly[j]!;
      next[j + 1] = next[j + 1]! ^ gfMul(poly[j]!, root);
    }
    poly = next;
  }
  return Uint8Array.from(poly);
}

function computeRsEcc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = buildRsGenerator(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i += 1) {
    const factor = data[i]! ^ rem[0]!;
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j += 1) {
        rem[j] = rem[j]! ^ gfMul(gen[j + 1]!, factor);
      }
    }
  }
  return rem;
}

function encodeUtf8(text: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return Uint8Array.from(bytes);
}

function buildFinalCodewords(payload: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >>> i) & 1);
    }
  };

  // Byte mode indicator (0100) + 8-bit char count (Versions 1..9) + payload bytes
  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (let i = 0; i < payload.length; i += 1) {
    pushBits(payload[i]!, 8);
  }

  const maxBits = spec.totalDataCodewords * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < termLen; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(spec.totalDataCodewords);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let k = 0; k < 8; k += 1) b = (b << 1) | (bits[i + k] ?? 0);
    dataBytes[byteIdx++] = b;
  }
  const padCycle = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < spec.totalDataCodewords) {
    dataBytes[byteIdx++] = padCycle[padIdx % 2]!;
    padIdx += 1;
  }

  // Split into RS blocks (all equal length for Versions 1..6 ECC-M) & interleave
  const blockDataLen = Math.floor(spec.totalDataCodewords / spec.numBlocks);
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.numBlocks; b += 1) {
    const slice = dataBytes.subarray(b * blockDataLen, (b + 1) * blockDataLen);
    dataBlocks.push(slice);
    ecBlocks.push(computeRsEcc(slice, spec.ecPerBlock));
  }

  const out: number[] = [];
  for (let i = 0; i < blockDataLen; i += 1) {
    for (let b = 0; b < spec.numBlocks; b += 1) {
      out.push(dataBlocks[b]![i]!);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (let b = 0; b < spec.numBlocks; b += 1) {
      out.push(ecBlocks[b]![i]!);
    }
  }
  return Uint8Array.from(out);
}

function buildFormatBits(maskPattern: number): number {
  // ECC Level M = 00 (2 bits) + 3-bit maskPattern
  const data = (0b00 << 3) | (maskPattern & 0b111);
  let rem = data << 10;
  const gen = 0b10100110111; // 0x537
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >>> i) & 1) {
      rem ^= gen << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0b101010000010010; // XOR 0x5412
}

function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function scoreMaskPenalty(mat: boolean[][]): number {
  const n = mat.length;
  let penalty = 0;
  // Rule 1: 5+ adjacent same-color modules in row/col
  for (let r = 0; r < n; r += 1) {
    let runR = 1;
    let runC = 1;
    for (let c = 1; c < n; c += 1) {
      if (mat[r]![c] === mat[r]![c - 1]) {
        runR += 1;
      } else {
        if (runR >= 5) penalty += 3 + (runR - 5);
        runR = 1;
      }
      if (mat[c]![r] === mat[c - 1]![r]) {
        runC += 1;
      } else {
        if (runC >= 5) penalty += 3 + (runC - 5);
        runC = 1;
      }
    }
    if (runR >= 5) penalty += 3 + (runR - 5);
    if (runC >= 5) penalty += 3 + (runC - 5);
  }
  // Rule 2: 2x2 same-color blocks
  for (let r = 0; r < n - 1; r += 1) {
    for (let c = 0; c < n - 1; c += 1) {
      const v = mat[r]![c];
      if (v === mat[r]![c + 1] && v === mat[r + 1]![c] && v === mat[r + 1]![c + 1]) {
        penalty += 3;
      }
    }
  }
  // Rule 4: dark ratio balance
  let dark = 0;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (mat[r]![c]) dark += 1;
    }
  }
  const pct = (dark * 100) / (n * n);
  penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return penalty;
}

function drawFormatBits(mat: boolean[][], mask: number): void {
  const n = mat.length;
  const bits = buildFormatBits(mask);
  const bitAt = (i: number) => Boolean((bits >>> i) & 1);

  // Copy 1: around top-left finder
  const tlCoords: Array<[number, number]> = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  for (let i = 0; i < 15; i += 1) {
    const [r, c] = tlCoords[i]!;
    mat[r]![c] = bitAt(14 - i);
  }

  // Copy 2: bottom-left vertical & top-right horizontal
  for (let i = 0; i < 7; i += 1) {
    mat[n - 1 - i]![8] = bitAt(14 - i);
  }
  for (let i = 0; i < 8; i += 1) {
    mat[8]![n - 8 + i] = bitAt(7 - i);
  }
}

/**
 * Generates an ISO/IEC 18004 QR Code boolean matrix (`true` = dark module, `false` = light module).
 */
export function generateQrMatrix(text: string): boolean[][] {
  const safeText = (text.trim() || 'https://qkxq.famli.cn/').slice(0, 100);
  const bytes = encodeUtf8(safeText);
  // Byte mode needs 4 + 8 = 12 header bits + bytes.length * 8 -> 2 header bytes
  const spec =
    QR_VERSIONS_M.find((v) => bytes.length + 2 <= v.totalDataCodewords) ??
    QR_VERSIONS_M[QR_VERSIONS_M.length - 1]!;
  const clampedPayload = bytes.subarray(0, Math.min(bytes.length, spec.totalDataCodewords - 2));
  const codewords = buildFinalCodewords(clampedPayload, spec);

  const n = spec.size;
  const base: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const isFunc: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    base[r]![c] = dark;
    isFunc[r]![c] = true;
  };

  // 1. Three 7x7 Finder patterns + 1-module separators
  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inCore));
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // 2. Timing patterns
  for (let i = 8; i < n - 8; i += 1) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // 3. Alignment pattern (Version >= 2)
  for (const cr of spec.alignCenters) {
    for (const cc of spec.alignCenters) {
      if ((cr === 6 && cc === 6) || (cr === 6 && cc === n - 7) || (cr === n - 7 && cc === 6)) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(cr + dr, cc + dc, dist === 0 || dist === 2);
        }
      }
    }
  }

  // 4. Reserve format information cells + fixed dark module
  for (let i = 0; i < 9; i += 1) {
    if (!isFunc[8]![i]) setFunc(8, i, false);
    if (!isFunc[i]![8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i += 1) {
    setFunc(8, n - 1 - i, false);
    if (i < 7) setFunc(n - 1 - i, 8, false);
  }
  setFunc(4 * spec.version + 9, 8, true);

  // 5. Place data + ECC bits in standard 2-column zigzag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;
  for (let rightCol = n - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5;
    for (let step = 0; step < n; step += 1) {
      const r = upward ? n - 1 - step : step;
      for (let offset = 0; offset < 2; offset += 1) {
        const c = rightCol - offset;
        if (isFunc[r]![c]) continue;
        let dark = false;
        if (bitIdx < totalBits) {
          const cw = codewords[bitIdx >>> 3]!;
          dark = Boolean((cw >>> (7 - (bitIdx & 7))) & 1);
          bitIdx += 1;
        }
        base[r]![c] = dark;
      }
    }
    upward = !upward;
  }

  // 6. Pick optimal mask pattern 0..7
  let bestMask = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestMat = base;

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = base.map((row, r) =>
      row.map((val, c) => (isFunc[r]![c] ? val : maskCondition(mask, r, c) ? !val : val)),
    );
    drawFormatBits(candidate, mask);
    const sc = scoreMaskPenalty(candidate);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = mask;
      bestMat = candidate;
    }
  }
  void bestMask;
  return bestMat;
}
