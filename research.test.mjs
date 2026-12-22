import test from 'node:test'
import assert from 'node:assert/strict'
import { study, defaults } from './study.mjs'
import { simulate } from './model.mjs'
import { data } from './sample.mjs'
test('Altering December execution price and all later prices cannot affect January selection', () => {
  const original = study(defaults, data)
  const changed = study(
    defaults,
    data.map(([d, p], i) => [d, d < '2010-12' ? p : p * (i % 2 ? 2 : 0.5)]),
  )
  assert.deepEqual(original.slice(0, 10), changed.slice(0, 10))
  assert.deepEqual(original[11].slice(0, 3), changed[11].slice(0, 3))
})
test('Constant upward trend charges entry once across 26 folds', () => {
  const rows = study(
    defaults,
    data.map(([d], i) => [d, 1.001 ** i]),
  )
  assert.equal(
    rows.reduce((a, r) => a + r[6], 0),
    1,
  )
  assert.ok(Math.abs(rows.at(-1)[7] - 0.999 * 1.001 ** 312) < 1e-9)
})
test('Annual fixed returns reconcile to independently compounded terminal value', () => {
  const start = data.findIndex((p) => p[0].startsWith('2000'))
  const rows = study(defaults, data)
  assert.ok(
    Math.abs(
      rows.reduce((a, r) => a * (1 + r[4] / 100), 1) -
        simulate(data, 10, 10, start).rows.at(-1)[1],
    ) < 1e-10,
  )
})
