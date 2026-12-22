import { simulate } from './model.mjs'

// A fold beginning at i trades at i-1. Fit through i-2 to match the
// information set used by the first trade. Carry exposure across folds.
export function study([baseline, cost, year], data) {
  const start = data.findIndex(
    ([date]) => Number(date.slice(0, 4)) === Math.max(year, 1964),
  )
  if (start < 158) throw Error('Need 120 training returns plus warm-up')
  const fixed = simulate(data, baseline, cost, start).rows
  const rows = []
  let wealth = 1,
    position = 0
  for (let i = start; i < data.length; i += 12) {
    const training = data.slice(i - 159, i - 1)
    const scores = [3, 6, 9, 12, 18, 24, 36].map((w) => [
      w,
      simulate(training, w, cost, 38).rows.at(-1)[1],
    ])
    const [winner, score] = scores.sort((a, b) => b[1] - a[1])[0]
    const end = Math.min(i + 12, data.length)
    const trades = simulate(data.slice(0, end), winner, cost, i).rows.slice(1)
    const initial = wealth
    let changes = 0
    for (let t = i; t < end; t++) {
      const target = trades[t - i][3],
        change = Math.abs(target - position)
      wealth *=
        (1 - (change * cost) / 10000) *
        (target ? data[t][1] / data[t - 1][1] : 1)
      changes += change
      position = target
    }
    const pct = (x) => 100 * (x - 1)
    rows.push([
      data[i][0].slice(0, 4),
      winner,
      pct(score ** 0.1),
      pct(wealth / initial),
      pct(fixed[end - start][1] / fixed[i - start][1]),
      pct(data[end - 1][1] / data[i - 1][1]),
      changes,
      wealth,
    ])
  }
  return rows
}
export const title = 'Does annual refitting beat a fixed rule?'
export const headers = [
  'Year',
  'Months',
  'Train CAGR %',
  'Test %',
  'Fixed %',
  'Passive %',
  'Trades',
  'Test wealth',
]
export const detail =
  'Starting in 1964 or your selected year, whichever comes later, select the best of seven windows on ten prior years. Freeze it for one year. Fixed uses your slider. Both strategies carry positions across December. Test wealth starts at $1. This is a historical replay.'
export const defaults = [10, 10, 2000]
export function summary(rows) {
  const cagr = (j) =>
    (
      100 *
      (Math.exp(
        rows.reduce((a, r) => a + Math.log1p(r[j] / 100), 0) / rows.length,
      ) -
        1)
    ).toFixed(2) + '%'
  return (
    rows.length +
    ' years · Annualized returns · Adaptive ' +
    cagr(3) +
    ' / Fixed ' +
    cagr(4) +
    ' / Passive ' +
    cagr(5)
  )
}

// Resample paired observations in circular two-period blocks. Preserve
// contemporaneous covariance. These are descriptive intervals only.
function interval(differences, scale) {
  if (differences.length < 10)
    return 'Too few periods for a resampling interval.'
  let state = 9237
  const n = differences.length
  const means = Array.from({ length: 4000 }, () => {
    let sum = 0
    for (let i = 0; i < n; i += 2) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      const j = Math.floor((state * n) / 4294967296)
      sum += differences[j]
      if (i + 1 < n) sum += differences[(j + 1) % n]
    }
    return sum / n
  }).sort((a, b) => a - b)
  return (
    '95% paired block interval [' +
    means[99].toFixed(scale) +
    ', ' +
    means[3899].toFixed(scale) +
    ']'
  )
}
export const uncertainty = (rows) =>
  'Mean annual adaptive minus fixed return, percentage points · ' +
  interval(
    rows.map((r) => r[3] - r[4]),
    2,
  )
