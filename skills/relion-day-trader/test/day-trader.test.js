import test from "node:test";
import assert from "node:assert/strict";
import { analyzeTimeframe, evaluatePaperTrade } from "../src/index.js";

function risingCandles(count = 60) {
  return Array.from({ length: count }, (_, i) => ({
    time: i + 1,
    open: 100 + i,
    high: 101 + i,
    low: 99 + i,
    close: 100 + i,
  }));
}

test("technical analysis returns deterministic indicator values", () => {
  const result = analyzeTimeframe(risingCandles());
  assert.equal(result.candleCount, 60);
  assert.equal(result.trend, "bullish");
  assert.equal(result.rsi14, 100);
  assert.ok(result.atr14 > 0);
  assert.ok(Number.isFinite(result.macd.histogram));
});

test("rejects insufficient and malformed candle data", () => {
  assert.throws(() => analyzeTimeframe(risingCandles(20)), /35 closed candles/);
  const malformed = risingCandles();
  malformed[10].low = 200;
  assert.throws(() => analyzeTimeframe(malformed), /valid high\/low/);
});

const account = { equity: 10000, dayStartEquity: 10000, peakEquity: 10000, openExposure: 1000 };
const proposal = { side: "long", entry: 100, stop: 99, target: 103, units: 50, pointValue: 1 };

test("risk manager approves a compliant paper setup", () => {
  const result = evaluatePaperTrade(account, proposal);
  assert.equal(result.verdict, "APPROVE_FOR_PAPER_SIMULATION");
  assert.equal(result.metrics.riskPct, 0.5);
  assert.equal(result.metrics.rewardRisk, 3);
  assert.equal(result.paperOnly, true);
});

test("risk manager blocks excessive per-trade risk and daily loss", () => {
  const result = evaluatePaperTrade(
    { ...account, equity: 9600, dayStartEquity: 10000 },
    { ...proposal, units: 120 },
  );
  assert.equal(result.verdict, "BLOCK");
  assert.ok(result.reasons.includes("per_trade_risk"));
  assert.ok(result.reasons.includes("daily_loss"));
});

test("risk manager rejects invalid stop direction and missing target", () => {
  assert.throws(() => evaluatePaperTrade(account, { ...proposal, stop: 101 }), /loss direction/);
  const noTarget = evaluatePaperTrade(account, { ...proposal, target: undefined });
  assert.equal(noTarget.verdict, "BLOCK");
  assert.ok(noTarget.reasons.includes("missing_target"));
});
