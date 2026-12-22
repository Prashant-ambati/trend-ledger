export function simulate(prices, window, cost, start) {
  if (start <= window) throw Error('Insufficient warmup')
  let equity = 1,
    benchmark = 1,
    peak = 1,
    dd = 0,
    position = 0,
    trades = 0
  const rows = [[prices[start - 1][0], 1, 1, 0]]
  for (let i = start; i < prices.length; i++) {
    // Execute at i-1 using data available through i-2.
    const mean =
      prices.slice(i - 1 - window, i - 1).reduce((s, p) => s + p[1], 0) / window
    const target = Number(prices[i - 2][1] > mean)
    const change = Math.abs(target - position)
    trades += change
    const relative = prices[i][1] / prices[i - 1][1]
    equity *= (1 - (change * cost) / 10000) * (target ? relative : 1)
    benchmark *= relative
    peak = Math.max(peak, equity)
    dd = Math.min(dd, equity / peak - 1)
    position = target
    rows.push([prices[i][0], equity, benchmark, target])
  }
  const cagr = (x) =>
    ((x ** (12 / (rows.length - 1)) - 1) * 100).toFixed(2) + '%'
  return {
    rows,
    stats: [cagr(equity), cagr(benchmark), (100 * dd).toFixed(1) + '%', trades],
  }
}
export function run([window, cost, year], data) {
  return simulate(
    data,
    window,
    cost,
    data.findIndex((p) => +p[0].slice(0, 4) === year),
  )
}
