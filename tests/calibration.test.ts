import { describe, expect, it } from "vitest";
import { describeDisagreement, kappa, summariseCalibration, type Judgement } from "../src/eval/calibration.js";

const judgements = (id: string, human: boolean, scores: number[]): Judgement[] =>
  scores.map((score) => ({ id, human, score }));

describe("kappa", () => {
  it("is 1 for perfect agreement and 0 for chance-level agreement", () => {
    expect(kappa([[true, true], [false, false]])).toBe(1);
    expect(kappa([[true, true], [true, false], [false, true], [false, false]])).toBe(0);
  });
});

describe("summariseCalibration", () => {
  // cal-01 is faithful and rejected at 0.8 in 2 of 5 repeats; cal-02 is unfaithful and accepted at 0.8 in 1 of 5.
  const all = [
    ...judgements("cal-01", true, [1, 0.67, 1, 0.5, 1]),
    ...judgements("cal-02", false, [0.5, 0.8, 0.5, 0.5, 0.5]),
    ...judgements("cal-03", true, [1, 1, 1, 1, 1]),
    ...judgements("cal-04", false, [0.25, 0.25, 0.25, 0.25, 0.25]),
  ];
  const summary = summariseCalibration(all, [0.5, 0.8]);

  it("counts judgements, not rows, in the sweep", () => {
    expect(summary.judgements).toBe(20);
    expect(summary.rows).toHaveLength(4);
    expect(summary.repeat).toBe(5);
    const at08 = summary.sweep.find((s) => s.threshold === 0.8)!;
    expect(at08.falseRejects).toBe(2);
    expect(at08.falseAccepts).toBe(1);
    expect(at08.agreement).toBeCloseTo(17 / 20);
    // 2x2 over 20 judgements: tp 8, fn 2, fp 1, tn 9.
    const po = 17 / 20;
    const pe = (9 / 20) * (10 / 20) + (11 / 20) * (10 / 20);
    expect(at08.kappa).toBeCloseTo((po - pe) / (1 - pe));
  });

  it("gives each row its disagreement count at every threshold", () => {
    const cal01 = summary.rows.find((r) => r.id === "cal-01")!;
    expect(cal01.judgements).toBe(5);
    expect(cal01.scores).toEqual([1, 0.67, 1, 0.5, 1]);
    expect(cal01.disagreements).toEqual([
      { threshold: 0.5, count: 0, rate: 0 },
      { threshold: 0.8, count: 2, rate: 0.4 },
    ]);
    const cal02 = summary.rows.find((r) => r.id === "cal-02")!;
    expect(cal02.disagreements).toEqual([
      { threshold: 0.5, count: 5, rate: 1 },
      { threshold: 0.8, count: 1, rate: 0.2 },
    ]);
    const cal03 = summary.rows.find((r) => r.id === "cal-03")!;
    expect(cal03.disagreements.every((d) => d.count === 0)).toBe(true);
  });

  it("picks the best threshold by kappa, then agreement", () => {
    expect(summary.best.threshold).toBe(0.8);
  });

  it("handles rows graded a different number of times", () => {
    const uneven = summariseCalibration(
      [...judgements("cal-01", true, [1, 0.5, 1]), ...judgements("cal-02", false, [0.5])],
      [0.8],
    );
    expect(uneven.judgements).toBe(4);
    expect(uneven.repeat).toBe(3);
    expect(uneven.rows.map((r) => r.judgements)).toEqual([3, 1]);
  });

  it("treats a single grade per row as the old single sweep", () => {
    const single = summariseCalibration(
      [...judgements("cal-01", true, [1]), ...judgements("cal-02", false, [0.5])],
      [0.8],
    );
    expect(single.repeat).toBe(1);
    expect(single.sweep[0]).toEqual({ threshold: 0.8, agreement: 1, kappa: 1, falseAccepts: 0, falseRejects: 0 });
  });
});

describe("describeDisagreement", () => {
  it("says rejected for a faithful row and accepted for an unfaithful one", () => {
    const summary = summariseCalibration(
      [...judgements("cal-01", true, [0.5, 0.5, 0.5, 0.5, 1]), ...judgements("cal-02", false, [1, 0.5])],
      [0.8],
    );
    expect(describeDisagreement(summary.rows[0]!, 0.8)).toBe("cal-01 faithful: rejected 4 of 5 at 0.8");
    expect(describeDisagreement(summary.rows[1]!, 0.8)).toBe("cal-02 unfaithful: accepted 1 of 2 at 0.8");
  });
});
