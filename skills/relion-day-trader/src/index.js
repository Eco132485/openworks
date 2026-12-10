export { analyzeTimeframe, ema, rsi, macd, atr } from "./indicators.js";
export { evaluatePaperTrade, DEFAULT_LIMITS } from "./risk.js";

import { analyzeTimeframe } from "./indicators.js";
import { evaluatePaperTrade } from "./risk.js";

/**
 * Run a deterministic technical snapshot across supplied closed-candle series.
 * This function never fetches data or submits orders.
 */
export function analyzeMarket({ symbol, timeframes, account, proposal, riskLimits }) {
  if (typeof symbol !== "string" || !symbol.trim()) throw new Error("symbol is required");
  if (!timeframes || typeof timeframes !== "object" || Array.isArray(timeframes)) {
    throw new Error("timeframes must be an object keyed by timeframe");
  }
  const analysis = {};
  for (const [timeframe, candles] of Object.entries(timeframes)) {
    analysis[timeframe] = analyzeTimeframe(candles);
  }
  const risk = proposal ? evaluatePaperTrade(account, proposal, riskLimits) : null;
  return Object.freeze({
    mode: "paper_only",
    symbol: symbol.trim().toUpperCase(),
    analysis,
    risk,
    tradePermission: risk?.verdict === "APPROVE_FOR_PAPER_SIMULATION" ? "paper_simulation_only" : "none",
  });
}
