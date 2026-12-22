# Trend Ledger

Can a slow trend filter cushion equity losses after costs?

[Open interactive demo](https://prashant-ambati.github.io/trend-ledger/)

Hold the index above its moving average, otherwise hold cash. Signals lag execution by one month. Cash earns zero. Costs apply on entry and exit. Try starting in 2008 and then 2009.

## Method and limits

S&P 500 monthly average prices · Jan 1950 – Dec 2025 · excludes dividends and inflation. Monthly averages are proxies, not executable quotes.

For the return ending at month t compare price t−2 to its trailing arithmetic mean including t−2. Switch at t−1. Multiply wealth by one minus one-way cost on switches. No forced final liquidation. Position in CSV is exposure over the interval ending on that row. CAGR uses 12 periods per year. Drawdown uses the running high. Parameter searches on one sample can overfit.

[Source CSV](https://github.com/datasets/s-and-p-500/blob/main/data/data.csv) · [PDDL](https://opendatacommons.org/licenses/pddl/). Keep Date and SP500 for 1950–2025 inclusive. The early history includes a predecessor series.

## Reproduce

Run `node --test` with Node 20+ and `python3 -m http.server 8000`. Open http://localhost:8000. No dependencies or API keys. Export the plotted data with CSV.

Default inputs: Lookback · months = 10, One-way cost · bp = 10, First year = 2000. Educational model only.
