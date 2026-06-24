import { describe, it, expect } from "vitest";
import { formatMessage } from "../../src/core/format.js";

describe("formatMessage", () => {
  it("formats a cost message", () => {
    const msg = formatMessage({ annualCost: 35.04, currency: "USD" });
    expect(msg).toBe("USD 35.04/yr");
  });

  it("rounds half-up", () => {
    const msg = formatMessage({ annualCost: 0.00876, currency: "USD" });
    expect(msg).toBe("USD 0.01/yr");
  });

  it("handles zero", () => {
    const msg = formatMessage({ annualCost: 0, currency: "USD" });
    expect(msg).toBe("USD 0.00/yr");
  });
});
