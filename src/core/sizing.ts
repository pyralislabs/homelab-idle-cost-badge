const WIDTH_TABLE: Record<string, number> = {
  " ": 4,
  "!": 5,
  '"': 5,
  "#": 7,
  $: 7,
  "%": 9,
  "&": 8,
  "'": 4,
  "(": 5,
  ")": 5,
  "*": 6,
  "+": 8,
  ",": 4,
  "-": 5,
  ".": 4,
  "/": 5,
  "0": 7,
  "1": 7,
  "2": 7,
  "3": 7,
  "4": 7,
  "5": 7,
  "6": 7,
  "7": 7,
  "8": 7,
  "9": 7,
  ":": 4,
  ";": 4,
  "<": 7,
  "=": 8,
  ">": 7,
  "?": 7,
  "@": 10,
  A: 8,
  B: 8,
  C: 8,
  D: 9,
  E: 7,
  F: 7,
  G: 9,
  H: 9,
  I: 5,
  J: 5,
  K: 8,
  L: 7,
  M: 10,
  N: 9,
  O: 9,
  P: 8,
  Q: 9,
  R: 8,
  S: 7,
  T: 7,
  U: 9,
  V: 8,
  W: 11,
  X: 8,
  Y: 8,
  Z: 7,
  "[": 5,
  "\\": 5,
  "]": 5,
  "^": 7,
  _: 6,
  "`": 5,
  a: 7,
  b: 7,
  c: 6,
  d: 7,
  e: 7,
  f: 4,
  g: 7,
  h: 7,
  i: 4,
  j: 4,
  k: 6,
  l: 4,
  m: 11,
  n: 7,
  o: 7,
  p: 7,
  q: 7,
  r: 5,
  s: 6,
  t: 4,
  u: 7,
  v: 6,
  w: 9,
  x: 6,
  y: 6,
  z: 6,
  "{": 5,
  "|": 5,
  "}": 5,
  "~": 8,
};

const NON_ASCII_FALLBACK = 11;
const HORIZONTAL_PADDING = 10;
const MIN_SEGMENT = 20;
const MAX_SEGMENT_UNCLAMPED = 300;
const SEGMENT_CLAMP_MAX = 300;

export interface SizeResult {
  leftWidth: number;
  rightWidth: number;
  totalWidth: number;
}

function segmentWidth(text: string): number {
  let total = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (cp < 0x80) {
      total += WIDTH_TABLE[ch] ?? NON_ASCII_FALLBACK;
    } else {
      total += NON_ASCII_FALLBACK;
    }
  }
  return total + HORIZONTAL_PADDING;
}

export function computeSizes(label: string, message: string): SizeResult {
  const rawLeft = segmentWidth(label);
  const rawRight = segmentWidth(message);

  if (rawLeft > MAX_SEGMENT_UNCLAMPED || rawRight > MAX_SEGMENT_UNCLAMPED) {
    throw new Error("Segment width exceeds maximum allowed.");
  }

  const leftWidth = Math.max(Math.ceil(rawLeft), MIN_SEGMENT);
  const rightWidth = Math.max(Math.ceil(rawRight), MIN_SEGMENT);

  const clampedLeft = Math.min(leftWidth, SEGMENT_CLAMP_MAX);
  const clampedRight = Math.min(rightWidth, SEGMENT_CLAMP_MAX);
  return {
    leftWidth: clampedLeft,
    rightWidth: clampedRight,
    totalWidth: clampedLeft + clampedRight,
  };
}
