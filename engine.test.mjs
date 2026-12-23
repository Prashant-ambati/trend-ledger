import test from 'node:test'
import assert from 'node:assert/strict'
import { run, parsePrices, parseProject } from './core.mjs'
import { initial, presets } from './engine.mjs'
import { readFileSync } from 'node:fs'
const id = new URL('.', import.meta.url).pathname.split('/').at(-2)
const sample = initial.legs
  ? []
  : parsePrices(readFileSync('prices.csv', 'utf8'))
test('Project file round-trip preserves calculations', () => {
  for (const state of Object.values(presets)) {
    const csv = sample.length
      ? ['Date,Price', ...sample.map((x) => x.join(','))].join('\n')
      : null
    const project = parseProject(
      JSON.stringify({
        app: id,
        state,
        format: 1,
        csv,
        custom: csv ? 'local.csv' : '',
      }),
      id,
      sample,
    )
    assert.deepEqual(run(project.state, project.data), run(state, sample))
  }
  assert.throws(() => parseProject('{"format":1,"app":"wrong"}', id, sample))
})
test('Reject missing months, bad calendar dates, negative prices and invalid settings', () => {
  const series = Array.from(
    { length: 36 },
    (_, i) =>
      new Date(Date.UTC(2000, i, 1)).toISOString().slice(0, 10) + ',100',
  )
  const raw = 'Date,Price\n' + series.join('\n')
  assert.equal(parsePrices(raw).length, 36)
  for (const invalid of [
    raw.replace('2000-01-01', '2000-01-32'),
    raw.replace('2000-02-01', '2000-03-01'),
    raw.replace(',100', ',-2'),
  ])
    assert.throws(() => parsePrices(invalid))
  assert.throws(() => run({ values: initial.values.map(() => null) }, sample))
})
import { run as baseline } from './model.mjs'
test('Default price crossover matches legacy strategy and costs', () => {
  const a = baseline([10, 10, 2000], sample),
    b = run(initial, sample)
  assert.equal(b.details.length, a.stats[3])
  assert.ok(Math.abs(b.rows.at(-1)[1] - 10000 * a.rows.at(-1)[1]) < 1e-7)
  for (const row of b.details) assert.ok(row[0] < row[1] && row[6] > 0)
})
test('No lookahead in signals or balances', () => {
  const a = run(initial, sample),
    b = run(
      initial,
      sample.map(([d, p]) => [d, d < '2010-01' ? p : p * 5]),
    )
  assert.deepEqual(a.rows.slice(0, 121), b.rows.slice(0, 121))
  assert.throws(() => run({ values: [10, 5, 0, 10000, 0, 2000, 2020] }, sample))
})
