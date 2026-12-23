import { inputs, compute } from './engine.mjs'
export function parsePrices(text) {
  const [header, ...lines] = text
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
  if (
    !/^date\s*,\s*(price|close|sp500)$/i.test(header) ||
    lines.length < 24 ||
    lines.length > 2400
  )
    throw Error(
      'Expected Date,Price followed by 24–2,400 monthly observations.',
    )
  let prev
  return lines.map((line, i) => {
    const [date, str, ...extra] = line.split(',').map((s) => s.trim()),
      v = Number(str)
    const d = new Date(date + 'T00:00:00Z')
    if (
      extra.length ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(+d) ||
      d.toISOString().slice(0, 10) !== date ||
      d.getUTCFullYear() < 1800 ||
      d.getUTCFullYear() > 2100 ||
      !(v > 0 && v <= 1e10)
    )
      throw Error('Invalid date or price on row ' + (i + 2))
    const month = d.getUTCFullYear() * 12 + d.getUTCMonth()
    if (i && month !== prev + 1)
      throw Error(
        'Expected consecutive months in ascending order at row ' + (i + 2),
      )
    prev = month
    return [date, v]
  })
}
export function run(state, data) {
  if (!Array.isArray(state.values) || state.values.length !== inputs.length)
    throw Error('Invalid inputs.')
  inputs.forEach(([name, min, max, step], i) => {
    const x = state.values[i]
    if (
      !Number.isFinite(x) ||
      x < min ||
      x > max ||
      Math.abs(x / step - Math.round(x / step)) > 1e-6
    )
      throw Error(
        name + ' must be ' + min + ' to ' + max + ' in steps of ' + step + '.',
      )
  })
  const result = compute(state, data)
  if (result.rows.some((row) => row.slice(1).some((v) => !Number.isFinite(v))))
    throw Error('Extreme price changes exceed numeric limits.')
  return result
}
export function parseProject(raw, id, sample) {
  if (raw.length > 500000) throw Error('Project too large.')
  const payload = JSON.parse(raw)
  if (payload?.format !== 1 || payload.app !== id)
    throw Error('Choose a project file from this application.')
  if (
    payload.custom &&
    (typeof payload.custom !== 'string' ||
      payload.custom.length > 255 ||
      typeof payload.csv !== 'string' ||
      id === 'lattice-lab')
  )
    throw Error('Invalid data source.')
  const data = payload.custom ? parsePrices(payload.csv) : sample
  const state = { values: payload.state?.values }
  if (id === 'lattice-lab') state.legs = payload.state?.legs
  run(state, data)
  return { state, data, custom: payload.custom || '' }
}
