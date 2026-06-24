import { describe, it, expect } from "vitest";
import { calculateIdleCost } from "../../src/core/calculate.js";
import { InputValidationError } from "../../src/core/errors.js";

describe("calculateIdleCost", () => {
  it("canonical 25 W, 0.16 USD/kWh, 8760 h", () => {
    const result = calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(result.annualEnergyKwh).toBe(219);
    expect(result.annualCost).toBe(35.04);
    expect(result.message).toBe("USD 35.04/yr");
    expect(result.currency).toBe("USD");
    expect(result.hoursPerYear).toBe(8760);
  });

  it("zero watts", () => {
    const result = calculateIdleCost({ idleWatts: 0, ratePerKwh: 0.16 });
    expect(result.annualEnergyKwh).toBe(0);
    expect(result.annualCost).toBe(0);
    expect(result.message).toBe("USD 0.00/yr");
  });

  it("zero rate", () => {
    const result = calculateIdleCost({ idleWatts: 100, ratePerKwh: 0 });
    expect(result.annualCost).toBe(0);
    expect(result.message).toBe("USD 0.00/yr");
  });

  it("maximum allowed values", () => {
    const result = calculateIdleCost({ idleWatts: 100000, ratePerKwh: 1000 });
    expect(result.annualEnergyKwh).toBe(876000);
    expect(result.annualCost).toBe(876000000);
  });

  it("custom hoursPerYear", () => {
    const result = calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16, hoursPerYear: 8784 });
    expect(result.annualEnergyKwh).toBe((25 * 8784) / 1000);
    expect(result.hoursPerYear).toBe(8784);
  });

  it("fractional watts and rate", () => {
    const result = calculateIdleCost({ idleWatts: 12.5, ratePerKwh: 0.1234 });
    const expectedAnnualCost = ((12.5 * 8760) / 1000) * 0.1234;
    expect(result.annualCost).toBeCloseTo(expectedAnnualCost, 10);
  });

  it("round-half-up boundaries", () => {
    const r1 = calculateIdleCost({ idleWatts: 1, ratePerKwh: 0.001 });
    expect(r1.message).toBe("USD 0.01/yr");
  });

  it("rejects NaN idleWatts", () => {
    expect(() => calculateIdleCost({ idleWatts: NaN, ratePerKwh: 0.16 })).toThrow(
      InputValidationError,
    );
  });

  it("rejects Infinity ratePerKwh", () => {
    expect(() => calculateIdleCost({ idleWatts: 25, ratePerKwh: Infinity })).toThrow(
      InputValidationError,
    );
  });

  it("rejects negative idleWatts", () => {
    expect(() => calculateIdleCost({ idleWatts: -1, ratePerKwh: 0.16 })).toThrow(
      InputValidationError,
    );
  });

  it("rejects over-max idleWatts", () => {
    expect(() => calculateIdleCost({ idleWatts: 100001, ratePerKwh: 0.16 })).toThrow(
      InputValidationError,
    );
  });

  it("rejects over-max ratePerKwh", () => {
    expect(() => calculateIdleCost({ idleWatts: 25, ratePerKwh: 1001 })).toThrow(
      InputValidationError,
    );
  });

  it("rejects invalid currency", () => {
    expect(() => calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16, currency: "USDM" })).toThrow(
      InputValidationError,
    );
  });

  it("rejects currency with numbers", () => {
    expect(() => calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16, currency: "US1" })).toThrow(
      InputValidationError,
    );
  });

  it("rejects hoursPerYear = 0", () => {
    expect(() => calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16, hoursPerYear: 0 })).toThrow(
      InputValidationError,
    );
  });

  it("rejects hoursPerYear > 8784", () => {
    expect(() =>
      calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16, hoursPerYear: 8785 }),
    ).toThrow(InputValidationError);
  });

  it("rejects NaN hoursPerYear", () => {
    expect(() => calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16, hoursPerYear: NaN })).toThrow(
      InputValidationError,
    );
  });

  it("proof of unrounded values in result", () => {
    const result = calculateIdleCost({ idleWatts: 1, ratePerKwh: 0.001 });
    expect(result.annualCost).toBe(0.00876);
    expect(result.message).toBe("USD 0.01/yr");
  });

  it("rejects negative hoursPerYear (covers both validate and duplicate-guard)", () => {
    expect(() => calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16, hoursPerYear: -1 })).toThrow(
      InputValidationError,
    );
  });

  it("rejects non-string currency", () => {
    expect(() =>
      calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16, currency: 123 as any }),
    ).toThrow(InputValidationError);
  });

  it("uses custom currency default when undefined", () => {
    const result = calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(result.currency).toBe("USD");
  });

  it("normalizes lowercase currency to uppercase", () => {
    const result = calculateIdleCost({ idleWatts: 25, ratePerKwh: 0.16, currency: "eur" });
    expect(result.currency).toBe("EUR");
  });
});
