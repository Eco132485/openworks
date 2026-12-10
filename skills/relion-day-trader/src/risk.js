const DEFAULT_LIMITS = Object.freeze({
  maxRiskPct: 1,
  maxDailyLossPct: 3,
  maxDrawdownPct: 15,
  maxExposurePct: 30,
});

function finitePositive(value, name) {
  if (!Number.isFinite(value) || value <= 0) throw new Error(name + " must be a positive finite number");
}

export function evaluatePaperTrade(account, proposal, overrides = {}) {
  const limits = { ...DEFAULT_LIMITS, ...overrides };
  for (const [key, value] of Object.entries(limits)) {
    if (!Number.isFinite(value) || value <= 0) throw new Error("Invalid risk limit: " + key);
  }
  finitePositive(account?.equity, "equity");
  finitePositive(account?.dayStartEquity, "dayStartEquity");
  finitePositive(account?.peakEquity, "peakEquity");
  if (!Number.isFinite(account.openExposure) || account.openExposure < 0) {
    throw new Error("openExposure must be a finite non-negative amount");
  }
  finitePositive(proposal?.entry, "entry");
  finitePositive(proposal?.stop, "stop");
  finitePositive(proposal?.units, "units");
  finitePositive(proposal?.pointValue, "pointValue");
  if (!["long", "short"].includes(proposal.side)) throw new Error("side must be long or short");
  if ((proposal.side === "long" && proposal.stop >= proposal.entry) ||
      (proposal.side === "short" && proposal.stop <= proposal.entry)) {
    throw new Error("Stop must be beyond entry in the loss direction");
  }
  if (proposal.target !== undefined) {
    finitePositive(proposal.target, "target");
    if ((proposal.side === "long" && proposal.target <= proposal.entry) ||
        (proposal.side === "short" && proposal.target >= proposal.entry)) {
      throw new Error("Target must be beyond entry in the profit direction");
    }
  }

  const stopDistance = Math.abs(proposal.entry - proposal.stop);
  const plannedLoss = stopDistance * proposal.pointValue * proposal.units;
  const riskPct = plannedLoss / account.equity * 100;
  const dailyLossPct = Math.max(0, (account.dayStartEquity - account.equity) / account.dayStartEquity * 100);
  const drawdownPct = Math.max(0, (account.peakEquity - account.equity) / account.peakEquity * 100);
  const addedExposure = proposal.entry * proposal.units * proposal.pointValue;
  const exposurePct = (account.openExposure + addedExposure) / account.equity * 100;
  const reward = proposal.target === undefined ? null : Math.abs(proposal.target - proposal.entry) * proposal.pointValue * proposal.units;
  const rewardRisk = reward === null || plannedLoss === 0 ? null : reward / plannedLoss;

  const checks = [
    { gate: "per_trade_risk", limit: limits.maxRiskPct, actual: riskPct, pass: riskPct <= limits.maxRiskPct },
    { gate: "daily_loss", limit: limits.maxDailyLossPct, actual: dailyLossPct, pass: dailyLossPct < limits.maxDailyLossPct },
    { gate: "maximum_drawdown", limit: limits.maxDrawdownPct, actual: drawdownPct, pass: drawdownPct < limits.maxDrawdownPct },
    { gate: "total_exposure", limit: limits.maxExposurePct, actual: exposurePct, pass: exposurePct <= limits.maxExposurePct },
  ];
  const reasons = checks.filter(check => !check.pass).map(check => check.gate);
  if (proposal.target === undefined) reasons.push("missing_target");
  if (rewardRisk !== null && rewardRisk < 1) reasons.push("reward_risk_below_1_to_1");

  return Object.freeze({
    verdict: reasons.length === 0 ? "APPROVE_FOR_PAPER_SIMULATION" : "BLOCK",
    paperOnly: true,
    metrics: { plannedLoss, riskPct, dailyLossPct, drawdownPct, exposurePct, rewardRisk },
    checks,
    reasons,
    limits,
    maxUnitsAtRiskLimit: Math.floor((account.equity * limits.maxRiskPct / 100) / (stopDistance * proposal.pointValue)),
  });
}

export { DEFAULT_LIMITS };
