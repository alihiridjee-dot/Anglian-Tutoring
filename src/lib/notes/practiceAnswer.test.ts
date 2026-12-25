import { describe, expect, test } from "bun:test";
import { answerReadings, flipSign, roundAnswer } from "./practiceAnswer";

describe("answerReadings", () => {
  test.each([
    ["-180", [-180]],
    ["−180", [-180]],
    ["–180", [-180]],
    [" 4.5 ", [4.5]],
    ["4,2", [4.2]],
    ["-0,5", [-0.5]],
    ["0,500", [0.5]],
    ["1,234,567", [1234567]],
    ["1,234.5", [1234.5]],
    ["4 200", [4200]],
    ["+3", [3]],
    ["2.5e3", [2500]],
  ])("%p reads as %p", (text, values) => {
    expect(answerReadings(text)).toEqual(values);
  });

  // A phone that types a decimal comma writes 1.250 as "1,250".
  test.each([
    ["1,250", [1.25, 1250]],
    ["4,200", [4.2, 4200]],
    ["-12,500", [-12.5, -12500]],
  ])("%p could be either, so both readings count", (text, values) => {
    expect(answerReadings(text)).toEqual(values);
  });

  test.each(["", "  ", "abc", "-", "4.2.1", "1,2,3.4.5"])("%p is not a number", (text) => {
    expect(answerReadings(text)).toEqual([]);
  });
});

describe("an answer typed with more than its number", () => {
  test.each([
    ["45000 N", "N", [45000]],
    ["45 000N", "N", [45000]],
    ["12.5%", "%", [12.5]],
    ["-9.8 m s^-2", "m s⁻²", [-9.8]],
    ["8 kg/m3", "kg/m³", [8]],
    ["30 \u00b5m", "μm", [30]],
    ["400x", "×", [400]],
    ["4.5 × 10⁴", "N", [45000]],
    ["4.5x10^4 N", "N", [45000]],
    ["4.5 * 10^-4", undefined, [0.00045]],
    ["3.0 × 10²³", "× 10²³ molecules", [3]],
    ["3.0 × 10^23 molecules", "× 10²³ molecules", [3]],
  ])("%p in %p reads as %p", (text, unit, values) => {
    expect(answerReadings(text, unit)).toEqual(values);
  });

  // Another unit may mean another size, so it is never read as the box's own.
  test.each([
    ["45 kN", "N"],
    ["45 N", "kN"],
    ["5 m", "mm"],
    ["45 N", undefined],
  ])("%p is not read where the box says %p", (text, unit) => {
    expect(answerReadings(text, unit)).toEqual([]);
  });
});

describe("a power of ten typed where the box prints one", () => {
  test.each([
    ["3.0 × 10^2", "× 10²³ molecules", [300]],
    ["1.6 x 10^-1", "× 10⁻¹⁹ C", [0.16]],
    ["1.6 x 10^-19", "× 10⁻¹⁹ C", [1.6]],
    ["1.6 x 10^19", "× 10⁻¹⁹ C", [1.6e19]],
  ])("%p in %p reads as %p", (text, unit, values) => {
    expect(answerReadings(text, unit)).toEqual(values);
  });
});

describe("flipSign", () => {
  test("adds a minus, and takes it off again", () => {
    expect(flipSign("180")).toBe("-180");
    expect(flipSign("-180")).toBe("180");
    expect(flipSign("−180")).toBe("180");
    expect(flipSign("")).toBe("-");
  });
});

describe("roundAnswer", () => {
  // Each of these is an exact half that toFixed prints rounded down.
  test.each([
    [7 / 40, 2, 0.18],
    [0.555, 2, 0.56],
    [1.005, 2, 1.01],
    [1.45, 1, 1.5],
    [-0.175, 2, -0.18],
    [2.5, 0, 3],
  ])("%p to %p places is %p", (n, decimals, rounded) => {
    expect(roundAnswer(n, decimals)).toBe(rounded);
  });

  test.each([
    [0.1 + 0.2, 1, 0.3],
    [0.174, 2, 0.17],
    [1234.5678, 2, 1234.57],
    [3e8, 0, 300000000],
    [6.02e23, 2, 6.02e23],
    [1.6e-19, 2, 0],
    [-0.001, 2, 0],
    [12, 1, 12],
  ])("%p to %p places is %p", (n, decimals, rounded) => {
    expect(roundAnswer(n, decimals)).toBe(rounded);
  });
});
