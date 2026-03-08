export function scoreTapAccuracy({
  pattern,
  tapOffsets,
  subdivisionMs,
  toleranceRatio = 0.45,
}) {
  const expected = pattern
    .map((cell, idx) => ({ cell, idx, ms: idx * subdivisionMs }))
    .filter((entry) => entry.cell === "x");

  if (!expected.length) {
    return {
      score: tapOffsets.length ? 80 : 100,
      matched: 0,
      missed: 0,
      extra: tapOffsets.length,
      avgDeviation: 0,
    };
  }

  const tolerance = subdivisionMs * toleranceRatio;
  const usedTapIndices = new Set();
  const deviations = [];

  expected.forEach((target) => {
    let bestTapIdx = -1;
    let bestDeviation = Infinity;

    tapOffsets.forEach((tapMs, tapIdx) => {
      if (usedTapIndices.has(tapIdx)) return;
      const deviation = Math.abs(tapMs - target.ms);
      if (deviation <= tolerance && deviation < bestDeviation) {
        bestDeviation = deviation;
        bestTapIdx = tapIdx;
      }
    });

    if (bestTapIdx >= 0) {
      usedTapIndices.add(bestTapIdx);
      deviations.push(bestDeviation);
    }
  });

  const matched = deviations.length;
  const missed = expected.length - matched;
  const extra = tapOffsets.length - matched;
  const avgDeviation = deviations.length
    ? deviations.reduce((sum, value) => sum + value, 0) / deviations.length
    : tolerance;

  const timingPenalty = Math.min(40, (avgDeviation / tolerance) * 40);
  const missedPenalty = missed * 12;
  const extraPenalty = extra * 8;
  const rawScore = 100 - timingPenalty - missedPenalty - extraPenalty;

  return {
    score: Math.max(0, Math.round(rawScore)),
    matched,
    missed,
    extra,
    avgDeviation,
  };
}
