export const inputs = [
  ['Fast average · months', 1, 60, 1],
  ['Slow average · months', 2, 120, 1],
  ['One-way cost · bp', 0, 500, 1],
  ['Initial balance · $', 100, 10000000, 100],
  ['Cash yield · % per year', 0, 20, 0.1],
  ['First year', 1800, 2100, 1],
  ['Last year', 1800, 2100, 1],
]
export const initial = { values: [1, 10, 10, 10000, 0, 2000, 2025] }
export const presets = {
  'Price vs 10M': initial,
  'Dual average': { values: [6, 18, 15, 10000, 2, 2000, 2025] },
  'High friction': { values: [1, 6, 80, 10000, 0, 2000, 2025] },
}
export function compute({ values }, data) {
  const [fast, slow, cost, capital, cash, from, to] = values
  if (fast >= slow)
    throw Error('Fast average must be shorter than slow average.')
  const start = data.findIndex((r) => +r[0].slice(0, 4) === from),
    stop = data.findLastIndex((r) => +r[0].slice(0, 4) === to)
  if (start <= slow || stop < start)
    throw Error(
      'Select available years with at least ' +
        (slow + 1) +
        ' earlier observations for the signal.',
    )
  const details = [],
    rows = [[data[start - 1][0], capital, capital]]
  let wealth = capital,
    hold = capital,
    peak = capital,
    dd = 0,
    pos = 0,
    fees = 0
  const avg = (i, n) =>
    data.slice(i - 1 - n, i - 1).reduce((a, r) => a + r[1], 0) / n
  for (let i = start; i <= stop; i++) {
    const a = avg(i, fast),
      b = avg(i, slow),
      target = Number(a > b)
    if (target !== pos) {
      const fee = (wealth * cost) / 10000
      fees += fee
      wealth -= fee
      details.push([
        data[i - 2][0],
        data[i - 1][0],
        target ? 'Buy' : 'Sell',
        data[i - 1][1],
        a,
        b,
        fee,
        wealth,
      ])
      pos = target
    }
    const factor = data[i][1] / data[i - 1][1]
    wealth *= pos ? factor : (1 + cash / 100) ** (1 / 12)
    hold *= factor
    peak = Math.max(peak, wealth)
    dd = Math.min(dd, wealth / peak - 1)
    rows.push([data[i][0], wealth, hold])
  }
  const pct = (x) => (100 * x).toFixed(2) + '%',
    cagr = (v) => pct((v / capital) ** (12 / (rows.length - 1)) - 1)
  return {
    stats: [
      ['Final balance', '$' + Math.round(wealth).toLocaleString('en-US')],
      ['Strategy CAGR', cagr(wealth)],
      ['Passive CAGR', cagr(hold)],
      ['Max drawdown', pct(dd)],
    ],
    labels: ['Month', 'Strategy', 'Buy and hold'],
    rows,
    caption: 'Account value · USD',
    note:
      details.length +
      ' position changes · $' +
      fees.toFixed(2) +
      ' in simulated costs · ' +
      (pos ? 'Invested' : 'In cash') +
      ' at the end. Signals use data through the month before execution.',
    heads: [
      'Signal date',
      'Fill date',
      'Action',
      'Price',
      'Fast mean',
      'Slow mean',
      'Cost',
      'After cost',
    ],
    details,
  }
}
