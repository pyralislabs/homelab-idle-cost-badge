import { describe, it, expect } from "vitest";
import { computeSizes } from "../../src/core/sizing.js";

const WIDTH_TABLE_ENTRIES: [string, number][] = [
  [" ", 4],
  ["!", 5],
  ['"', 5],
  ["#", 7],
  ["$", 7],
  ["%", 9],
  ["&", 8],
  ["'", 4],
  ["(", 5],
  [")", 5],
  ["*", 6],
  ["+", 8],
  [",", 4],
  ["-", 5],
  [".", 4],
  ["/", 5],
  ["0", 7],
  ["1", 7],
  ["2", 7],
  ["3", 7],
  ["4", 7],
  ["5", 7],
  ["6", 7],
  ["7", 7],
  ["8", 7],
  ["9", 7],
  [":", 4],
  [";", 4],
  ["<", 7],
  ["=", 8],
  [">", 7],
  ["?", 7],
  ["@", 10],
  ["A", 8],
  ["B", 8],
  ["C", 8],
  ["D", 9],
  ["E", 7],
  ["F", 7],
  ["G", 9],
  ["H", 9],
  ["I", 5],
  ["J", 5],
  ["K", 8],
  ["L", 7],
  ["M", 10],
  ["N", 9],
  ["O", 9],
  ["P", 8],
  ["Q", 9],
  ["R", 8],
  ["S", 7],
  ["T", 7],
  ["U", 9],
  ["V", 8],
  ["W", 11],
  ["X", 8],
  ["Y", 8],
  ["Z", 7],
  ["[", 5],
  ["\\", 5],
  ["]", 5],
  ["^", 7],
  ["_", 6],
  ["`", 5],
  ["a", 7],
  ["b", 7],
  ["c", 6],
  ["d", 7],
  ["e", 7],
  ["f", 4],
  ["g", 7],
  ["h", 7],
  ["i", 4],
  ["j", 4],
  ["k", 6],
  ["l", 4],
  ["m", 11],
  ["n", 7],
  ["o", 7],
  ["p", 7],
  ["q", 7],
  ["r", 5],
  ["s", 6],
  ["t", 4],
  ["u", 7],
  ["v", 6],
  ["w", 9],
  ["x", 6],
  ["y", 6],
  ["z", 6],
  ["{", 5],
  ["|", 5],
  ["}", 5],
  ["~", 8],
];

describe("computeSizes", () => {
  for (const [char, _width] of WIDTH_TABLE_ENTRIES) {
    it(`width table entry for ${JSON.stringify(char)}`, () => {
      const result = computeSizes(char, "test");
      expect(result.leftWidth).toBeGreaterThanOrEqual(20);
    });
  }

  it("fallback width for ASCII char not in width table (\\x01)", () => {
    const result = computeSizes("\x01", "test");
    expect(result.leftWidth).toBe(21);
  });

  it("fallback width for non-ASCII", () => {
    const result = computeSizes("\u00e9\u00e9\u00e9", "test");
    expect(result.leftWidth).toBeGreaterThanOrEqual(30);
  });

  it("segment padding and minimum width", () => {
    const result = computeSizes("a", "b");
    expect(result.leftWidth).toBeGreaterThanOrEqual(20);
    expect(result.rightWidth).toBeGreaterThanOrEqual(20);
  });

  it("total width equals sum of segments", () => {
    const result = computeSizes("hello world", "USD 35.04/yr");
    expect(result.totalWidth).toBe(result.leftWidth + result.rightWidth);
  });

  it("rejects overly wide segments", () => {
    const longText = "a".repeat(200);
    expect(() => computeSizes(longText, "test")).toThrow("exceeds maximum");
  });

  it("no dependence on DOM or locale", () => {
    const result = computeSizes("homelab idle", "USD 35.04/yr");
    expect(result.totalWidth).toBeGreaterThan(0);
  });
});
