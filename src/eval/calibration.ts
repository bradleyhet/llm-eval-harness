/**
 * Aggregation for scripts/calibrate-judge.ts. Each calibration row can be graded several times
 * (promptfoo --repeat), so the sweep counts judgements, and each row reports how often the judge
 * disagreed with its human label at each threshold.
 */

/** One grade of one labelled answer: the human label and the judge's faithfulness score. */
export interface Judgement {
  id: string;
  human: boolean;
  score: number;
}

export interface SweepPoint {
  threshold: number;
  agreement: number;
  kappa: number;
  falseAccepts: number;
  falseRejects: number;
}

export interface RowRates {
  id: string;
  human: boolean;
  judgements: number;
  scores: number[];
  /** Judgements on the wrong side of each threshold: rejections of a faithful row, acceptances of an unfaithful one. */
  disagreements: Array<{ threshold: number; count: number; rate: number }>;
}

export interface CalibrationSummary {
  judgements: number;
  /** The most grades any row received; every row has this many when the run completed cleanly. */
  repeat: number;
  sweep: SweepPoint[];
  best: SweepPoint;
  rows: RowRates[];
}

/** Cohen's kappa over [human, judge] verdict pairs. */
export function kappa(pairs: Array<[boolean, boolean]>): number {
  const n = pairs.length;
  let tp = 0, tn = 0, fp = 0, fn = 0;
  for (const [human, judge] of pairs) {
    if (human && judge) tp++;
    else if (!human && !judge) tn++;
    else if (!human && judge) fp++;
    else fn++;
  }
  const po = (tp + tn) / n;
  const pYes = ((tp + fp) / n) * ((tp + fn) / n);
  const pNo = ((tn + fn) / n) * ((tn + fp) / n);
  const pe = pYes + pNo;
  return pe === 1 ? 1 : (po - pe) / (1 - pe);
}

export function summariseCalibration(judgements: Judgement[], thresholds: number[]): CalibrationSummary {
  const sweep = thresholds.map((threshold): SweepPoint => {
    const pairs = judgements.map((j): [boolean, boolean] => [j.human, j.score >= threshold]);
    return {
      threshold,
      agreement: pairs.filter(([h, j]) => h === j).length / pairs.length,
      kappa: kappa(pairs),
      falseAccepts: pairs.filter(([h, j]) => !h && j).length,
      falseRejects: pairs.filter(([h, j]) => h && !j).length,
    };
  });
  const best = [...sweep].sort((a, b) => b.kappa - a.kappa || b.agreement - a.agreement)[0]!;

  const byId = new Map<string, Judgement[]>();
  for (const j of judgements) byId.set(j.id, [...(byId.get(j.id) ?? []), j]);
  const rows = [...byId].map(([id, js]): RowRates => {
    const human = js[0]!.human;
    const scores = js.map((j) => j.score);
    return {
      id,
      human,
      judgements: js.length,
      scores,
      disagreements: thresholds.map((threshold) => {
        const count = scores.filter((s) => s >= threshold !== human).length;
        return { threshold, count, rate: count / scores.length };
      }),
    };
  });

  return { judgements: judgements.length, repeat: Math.max(...rows.map((r) => r.judgements)), sweep, best, rows };
}

/** e.g. "cal-01 faithful: rejected 4 of 5 at 0.8". */
export function describeDisagreement(row: RowRates, threshold: number): string {
  const count = row.disagreements.find((d) => d.threshold === threshold)?.count ?? 0;
  const label = row.human ? "faithful" : "unfaithful";
  const verb = row.human ? "rejected" : "accepted";
  return `${row.id} ${label}: ${verb} ${count} of ${row.judgements} at ${threshold}`;
}
