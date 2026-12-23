# Trend Ledger

[Standalone showcase](https://prashant-ambati.github.io/trend-ledger/showcase/) · **[Open application](https://prashant-ambati.github.io/trend-ledger/)** · [Research and validation](https://prashant-ambati.github.io/trend-ledger/research.html) · [Native benchmark](native/)

Run a long-or-cash crossover backtest and audit the signal month, execution month, moving averages, costs and balance for every position change.

[![Workspace preview](workspace.png)](https://prashant-ambati.github.io/trend-ledger/)

## Workflow

Start with the price versus ten-month moving average preset. Compare its terminal value with the six-versus-eighteen-month preset. Select the same costs, cash yield and dates for a controlled window comparison.

For an interval ending at t, the averages end at t−2. A switch trades at t−1 and pays one-way basis points on account value. Cash earns an effective annual rate compounded monthly. The initial allocation is cash. No final liquidation. The passive series ignores fees. The chart is nominal USD. Monthly averages are proxies.

Use **Import CSV** to load a single price series (24–2,400 consecutive months). The header must be `Date,Price`, `Date,Close` or `Date,SP500`. Dates must be ISO YYYY-MM-DD, prices positive, ascending by observation date. One row per month. The bundled price index excludes dividends and inflation. [Sample CSV](prices.csv).

Run the analysis after editing inputs. **Save run** stores a copy in local browser storage. **Library** lets you restore, compare or remove saved runs. Export the chart and result table as CSV or print the report. **Export project** includes parameters and any imported prices in a JSON file. Use **Open file** on another device to reproduce the inputs. Keep files containing private data confidential. Clearing browser storage removes saved runs. There is no account sync, price feed or brokerage connection.

## Run locally

Serve the repository root with `python3 -m http.server 8000` and open http://localhost:8000. Run `node --test` with Node 20+. The app uses local modules and bundled fonts. No server-side processing or API keys. Educational analysis only.

## Research archive

The research view uses separate settings. Open it to change the original study inputs, copy a scenario link or inspect the C++ replay.

[Explore the C++ replay](https://prashant-ambati.github.io/trend-ledger/#replay) · [Native code and benchmark](native/)

**How much does chasing momentum cost?** At 250 ms delay, mean cost rises from 0.350 to 3.386 basis points as order face increases from $10,000 to $1 million. Each scenario contains 1,328 complete simulated fills. Historical Deribit depth, one hour, January 1, 2024.

Can a slow trend filter cushion equity losses after costs?

[Open research view](https://prashant-ambati.github.io/trend-ledger/research.html)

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
