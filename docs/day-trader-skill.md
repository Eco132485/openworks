# RELION Day Trader skill

The reusable, dependency-free NPM skill lives in `skills/relion-day-trader/`.

## Install and test

From the repository root:

```sh
cd skills/relion-day-trader
npm test
```

The package is ESM, requires Node.js 20 or newer, and uses only Node's built-in test runner. It adds no runtime dependencies and performs no network calls.

## Agent contract

Read `skills/relion-day-trader/SKILL.md` as the operating instructions. The skill runs a sequential five-stage review: data verification, market analysis, technical analysis, trade planning, and an independent risk-manager veto. The current implementation exposes deterministic candle indicators and a risk gate; it does not fetch market data, persist a journal, or create separate background agents.

## Paper-only safeguards

The risk engine defaults to 1% maximum risk per trade, 3% daily loss, 15% peak drawdown and 30% total exposure. It returns BLOCK when required values are missing, risk limits fail, a target is missing, or reward/risk is below 1:1. A passing result permits paper simulation only. No broker, exchange, wallet or live-order integration is included.
