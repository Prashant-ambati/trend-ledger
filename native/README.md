# How much does chasing momentum cost?

At 250 ms delay, mean cost rises from 0.350 to 3.386 basis points as order face increases from $10,000 to $1 million. Each scenario contains 1,328 complete simulated fills.

Buy after a positive five-second midpoint change and sell after a negative change. Skip ties. This separate intraday experiment measures execution friction. The monthly equity strategy above uses a different asset and time scale.

## Reproduce

Run inside this directory with a C++20 compiler, Make, curl and Python 3. The downloader reads the public [Tardis Deribit L2 archive](https://datasets.tardis.dev/v1/deribit/incremental_book_L2/2024/01/01/BTC-PERPETUAL.csv.gz) through the first hour and verifies the uncompressed prefix by SHA-256. The raw file stays local.

```sh
make test
make report
diff -u results.csv reproduced.csv
make bench
```

## Clock and fill assumptions

Read January 1, 2024, 00:00–01:00 UTC in local receipt order. Skip deltas before the initial snapshot. Reset both maps at the beginning of each snapshot run. Replace absolute quantities and erase zero levels. Prices use integer half-dollar ticks. Updates cost O(log L) for L levels on one side, and a sweep visits only the levels needed to fill the order. A snapshot reset clears the prior book in linear time.

Sample whole seconds from 00:01:00 through 00:59:58 inclusive. Apply every row received through the decision time, then advance the replay by 0, 50 and 250 ms relative to that decision. Delays are hypothetical. Every sweep starts from the historical state at that time. Orders are independent probes and leave later historical depth unchanged.

Inverse-contract fill price equals filled USD divided by total BTC across consumed levels. Signed cost in bp equals 10,000 times side times (fill price / decision midpoint − 1), with buy positive and sell negative. Favorable price moves can give negative cost. Percentiles use nearest rank. Partial fills are counted separately and excluded from the cost distribution. Levels is the mean count consumed per complete fill.

The single hour contains overlapping observations. No statistical independence, profitability or generalization is assumed. L2 lacks queue identities. No passive fills, fees, hidden liquidity, venue response, network model or persistent market impact are simulated.

## Performance and correctness

Apple M2, Apple Clang 17, C++20, -O3, one thread. One warm-up plus seven measured passes on the same parsed vector. The median was **38.904 ms** for 1,159,266 input rows (29.80 million rows/s). Timing includes snapshot resets and ignored pre-snapshot rows. It excludes CSV parsing, book destruction at the end of a pass, signal computation, simulated orders and I/O. This is throughput, not exchange latency. See [all summary timings](bench.csv).

[Checks](checks.cpp) cover replacements, deletion, partial depth, repeated probes, snapshot replacement, clock reversal, the experiment rule and 25,000 seeded comparisons with a dense array scanner. [Aggregates](results.csv) are shared by the browser and CLI. Last digits can vary by compiler.
