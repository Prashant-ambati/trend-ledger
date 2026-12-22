import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const raw = readFileSync(new URL('./prices.csv', import.meta.url))
assert.equal(
  createHash('sha256').update(raw).digest('hex'),
  '58db1f0168545d6d355b26615ac4b9c8bb0f8702e2287b63be54004aa101e720',
)
export const data = raw
  .toString()
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line, i) => {
    const [date, p] = line.split(',')
    assert.equal(
      date,
      new Date(Date.UTC(1950, i, 1)).toISOString().slice(0, 10),
    )
    assert.ok(+p > 0 && Number.isFinite(+p))
    return [date, +p]
  })
assert.equal(data.length, 912)
