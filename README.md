# Trend Ledger

**[Open the study](https://prashant-ambati.github.io/trend-ledger/)** · Set the sliders and replay size, then choose **Copy scenario link** to reproduce that configuration in another browser.

[Explore the C++ replay](https://prashant-ambati.github.io/trend-ledger/#replay) · [Native code and benchmark](native/)

**How much does chasing momentum cost?** At 250 ms delay, mean cost rises from 0.350 to 3.386 basis points as order face increases from $10,000 to $1 million. Each scenario contains 1,328 complete simulated fills. Historical Deribit depth, one hour, January 1, 2024.

Can a slow trend filter cushion equity losses after costs?

[Open interactive demo](https://prashant-ambati.github.io/trend-ledger/)

Hold the index above its moving average, otherwise hold cash. Signals lag execution by one month. Cash earns zero. Costs apply on entry and exit. Try starting in 2008 and then 2009.

## Does annual optimization help?

**No clear advantage in this sample.** Over 2000–2025 the adaptive strategy compounded at 5.78% per year versus 6.56% for the fixed ten-month rule and 6.22% for passive exposure. A descriptive 95% interval for the mean annual adaptive minus fixed return spans −2.92 to +1.31 percentage points. This interval concerns arithmetic differences, not the CAGR gap.

### Experiment design

1. For each January starting in 1964 or later, rank windows of 3, 6, 9, 12, 18, 24 and 36 months by terminal wealth over the prior 120 returns ending in November. Start each training simulation in cash. Break ties in favor of the shorter window.
2. Freeze the winning window for the calendar year. Use information through November for December execution and January return. Carry the live position across year boundaries. Charge 10 bp per switch by default.
3. Compare all three approaches over identical dates. The top chart is the fixed strategy and can start earlier than the validation panel. The fixed-window slider changes the comparator only.

Tests perturb future prices, reconcile annual returns and check that an uninterrupted long position incurs exactly one entry. The rules were designed with historical data available. These are rolling test folds, not a pristine prospective holdout. Revised monthly averages, zero cash yield and omitted dividends limit interpretation.

### Uncertainty

Resample paired differences in circular blocks of two consecutive evaluation periods, truncating to the original length. Use 4,000 deterministic replicates and nearest-rank 2.5% and 97.5% quantiles. Suppress intervals below ten observations. Overlapping training histories can create longer dependence than the assumed block length. The interval is exploratory and does not adjust for trying multiple parameters. The input loader checks the SHA-256 digest, chronological continuity and positivity.

### Reproduce the validation table

[Interactive validation](https://prashant-ambati.github.io/trend-ledger/#research) · [Full precision results](validation.csv) · [Research code](study.mjs) · [Tests](research.test.mjs)

```sh
node --test
node report.mjs > reproduced.csv
diff -u validation.csv reproduced.csv
```

The browser worker and Node report share the same study function. The CSV snapshot uses the default settings. Last digits may vary with the math library.

## Method and limits

S&P 500 monthly average prices · Jan 1950 – Dec 2025 · excludes dividends and inflation. Monthly averages are proxies, not executable quotes.

For the return ending at month t compare price t−2 to its trailing arithmetic mean including t−2. Switch at t−1. Multiply wealth by one minus one-way cost on switches. No forced final liquidation. Position in CSV is exposure over the interval ending on that row. CAGR uses 12 periods per year. Drawdown uses the running high. Parameter searches on one sample can overfit.

[Source CSV](https://github.com/datasets/s-and-p-500/blob/main/data/data.csv) · [PDDL](https://opendatacommons.org/licenses/pddl/). Keep Date and SP500 for 1950–2025 inclusive. The early history includes a predecessor series.

## Reproduce

Run `node --test` with Node 20+ and `python3 -m http.server 8000`. Open http://localhost:8000. No dependencies or API keys. Export the plotted data with CSV.

Default inputs: Lookback · months = 10, One-way cost · bp = 10, First year = 2000. Educational model only.
