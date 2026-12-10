function validSeries(candles) {
  if (!Array.isArray(candles) || candles.length < 35) {
    throw new Error("At least 35 closed candles are required");
  }
  let previousTime = -Infinity;
  for (const candle of candles) {
    if (!candle || !Number.isFinite(candle.close) || candle.close <= 0) {
      throw new Error("Every candle must have a positive finite close");
    }
    if (!Number.isFinite(candle.high) || !Number.isFinite(candle.low) ||
        candle.high < candle.low || candle.high < candle.close || candle.low > candle.close) {
      throw new Error("Every candle must have valid high/low values containing close");
    }
    if (candle.time !== undefined) {
      const time = typeof candle.time === "number" ? candle.time : Date.parse(candle.time);
      if (!Number.isFinite(time) || time <= previousTime) {
        throw new Error("Candle timestamps must be valid and strictly increasing");
      }
      previousTime = time;
    }
  }
}

export function ema(values, period) {
  if (!Array.isArray(values) || !Number.isInteger(period) || period < 1 || values.length < period) {
    throw new Error("EMA requires at least period values");
  }
  const alpha = 2 / (period + 1);
  let result = values.slice(0, period).reduce((sum, value) => sum + value, 0) / period;
  for (let i = period; i < values.length; i++) result = values[i] * alpha + result * (1 - alpha);
  return result;
}

export function rsi(values, period = 14) {
  if (!Array.isArray(values) || values.length <= period) throw new Error("RSI requires more than period values");
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const change = values[i] - values[i - 1];
    gains += Math.max(change, 0);
    losses += Math.max(-change, 0);
  }
  let averageGain = gains / period;
  let averageLoss = losses / period;
  for (let i = period + 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    averageGain = (averageGain * (period - 1) + Math.max(change, 0)) / period;
    averageLoss = (averageLoss * (period - 1) + Math.max(-change, 0)) / period;
  }
  if (averageLoss === 0) return averageGain === 0 ? 50 : 100;
  const relativeStrength = averageGain / averageLoss;
  return 100 - 100 / (1 + relativeStrength);
}

export function macd(values, fast = 12, slow = 26, signal = 9) {
  if (values.length < slow + signal) throw new Error("MACD requires at least slow + signal values");
  const alphaFast = 2 / (fast + 1);
  const alphaSlow = 2 / (slow + 1);
  let fastEma = values[0];
  let slowEma = values[0];
  const line = [];
  for (let i = 0; i < values.length; i++) {
    if (i > 0) {
      fastEma = values[i] * alphaFast + fastEma * (1 - alphaFast);
      slowEma = values[i] * alphaSlow + slowEma * (1 - alphaSlow);
    }
    line.push(fastEma - slowEma);
  }
  const signalLine = ema(line.slice(slow - 1), signal);
  const macdLine = line[line.length - 1];
  return { line: macdLine, signal: signalLine, histogram: macdLine - signalLine };
}

export function atr(candles, period = 14) {
  if (!Array.isArray(candles) || candles.length <= period) throw new Error("ATR requires more than period candles");
  const ranges = [];
  for (let i = 1; i < candles.length; i++) {
    const current = candles[i];
    const previousClose = candles[i - 1].close;
    ranges.push(Math.max(
      current.high - current.low,
      Math.abs(current.high - previousClose),
      Math.abs(current.low - previousClose),
    ));
  }
  return ranges.slice(-period).reduce((sum, value) => sum + value, 0) / period;
}

export function analyzeTimeframe(candles) {
  validSeries(candles);
  const closes = candles.map(candle => candle.close);
  const fastEma = ema(closes, 9);
  const slowEma = ema(closes, 21);
  const strength = rsi(closes, 14);
  const momentum = macd(closes);
  const volatility = atr(candles, 14);
  const last = closes.at(-1);
  const bullish = fastEma > slowEma && momentum.histogram > 0 && strength >= 50;
  const bearish = fastEma < slowEma && momentum.histogram < 0 && strength <= 50;
  return {
    lastClose: last,
    ema9: fastEma,
    ema21: slowEma,
    rsi14: strength,
    macd: momentum,
    atr14: volatility,
    trend: bullish ? "bullish" : bearish ? "bearish" : "mixed",
    candleCount: candles.length,
    lastCandleTime: candles.at(-1).time ?? null,
  };
}
