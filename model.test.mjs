import { simulate } from './model.mjs'
import assert from 'node:assert/strict'
const data = [10, 12, 8, 4, 10].map((v, i) => [i, v])
const { rows, stats } = simulate(data, 2, 100, 3)
assert.deepEqual(
  rows.map((r) => r[3]),
  [0, 1, 0],
)
assert.equal(rows[1][1], 0.99 * 0.5)
assert.equal(rows[2][1], 0.99 * 0.5 * 0.99)
assert.equal(rows[2][2], 1.25)
assert.equal(stats[3], 2)
