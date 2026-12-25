import { initial, inputs, presets } from './engine.mjs'
import { run, parsePrices, parseProject } from './core.mjs'
import { motion } from './motion.mjs'
const $ = (s) => document.querySelector(s)
const id = document.body.dataset.id,
  mode = Number(document.body.dataset.mode)
motion($('#wave'), mode)
const key = 'quant-v1-' + id
let prices = [],
  sample = [],
  custom = '',
  result,
  state = structuredClone(initial),
  pin = null,
  store = [],
  valid = false
const msg = (text) => ($('#msg').textContent = text)
function cell(node, tag, value) {
  const e = document.createElement(tag)
  e.textContent = value
  node.append(e)
  return e
}
function renderTable(table, headers, rows) {
  table.replaceChildren()
  const head = table.createTHead().insertRow()
  for (const h of headers) cell(head, 'th', h)
  const body = table.createTBody()
  for (const r of rows) {
    const tr = body.insertRow()
    for (const x of r)
      cell(tr, 'td', typeof x === 'number' ? Number(x.toFixed(5)) : x)
  }
}
function download(name, text, type = 'text/csv') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = id + '-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
function exportCsv(name, labels, rows) {
  download(
    name + '.csv',
    [labels, ...rows].map((r) => r.join(',')).join('\n') + '\n',
  )
}
const chart = $('#graph'),
  g = chart.getContext('2d')
let hover = null
function draw() {
  if (!result) return
  const { rows, labels } = result,
    w = chart.clientWidth,
    h = chart.clientHeight
  if (!w) return
  chart.width = w * 2
  chart.height = h * 2
  g.scale(2, 2)
  const ax = mode === 0 ? rows.map((r) => r[0]) : rows.map((_, i) => i)
  const x = (i) => 62 + ((w - 93) * (ax[i] - ax[0])) / (ax.at(-1) - ax[0] || 1)
  const values = rows.flatMap((r) => r.slice(1))
  const low = Math.min(...values),
    high = Math.max(...values)
  const y = (v) => h - 32 - ((h - 54) * (v - low)) / (high - low || 1)
  g.font = '11px mono'
  g.fillStyle = '#3b3534'
  for (let k = 0; k <= 4; k++) {
    const v = low + ((high - low) * k) / 4
    g.strokeStyle = '#cac8be'
    g.beginPath()
    g.moveTo(62, y(v))
    g.lineTo(w - 30, y(v))
    g.stroke()
    g.fillText(
      v.toLocaleString('en-US', {
        maximumFractionDigits: 2,
        notation: 'compact',
      }),
      1,
      y(v) + 4,
      56,
    )
  }
  if (low < 0 && high > 0) {
    g.fillRect(62, y(0), w - 93, 1)
  }
  g.textAlign = 'center'
  const ticks = w > 500 ? 6 : 3
  for (let j = 0; j <= ticks; j++) {
    const target = ax[0] + ((ax.at(-1) - ax[0]) * j) / ticks
    const i =
      j === ticks ? rows.length - 1 : ax.findIndex((a) => a >= target - 1e-8)
    const label = rows[i][0]
    g.fillText(
      typeof label === 'number' ? Number(label.toFixed(1)) : label.slice(0, 7),
      x(i),
      h - 7,
      58,
    )
  }
  const colors = ['#1b1819', '#c82946', '#225db8']
  labels.slice(1).forEach((_, k) => {
    g.strokeStyle = colors[k]
    g.lineWidth = k ? 2 : 2.7
    g.beginPath()
    rows.forEach((r, i) => g.lineTo(x(i), y(r[k + 1])))
    g.stroke()
  })
  let index = rows.length - 1
  if (hover !== null) {
    index = ax.reduce(
      (best, _, i) =>
        Math.abs(x(i) - hover) < Math.abs(x(best) - hover) ? i : best,
      0,
    )
    g.fillRect(x(index), 9, 1, h - 38)
  }
  $('#readout').replaceChildren()
  labels.forEach((s, i) => {
    let val = rows[index][i]
    const el = cell(
      $('#readout'),
      'span',
      s +
        ' ' +
        (typeof val === 'number' ? Number(val.toFixed(3)) : val) +
        '   ',
    )
    el.style.color = i ? colors[i - 1] : '#171415'
    el.style.paddingRight = '10px'
  })
}
chart.onpointermove = (e) => {
  hover = e.offsetX
  draw()
}
chart.onpointerleave = () => {
  hover = null
  draw()
}
new ResizeObserver(draw).observe(chart)
function compare() {
  const panel = $('#compare')
  panel.hidden = !pin || (mode === 2 && pin.level !== state.values[6])
  if (!pin) return
  $('#pinned').textContent = pin.name
  renderTable(
    $('#comparison'),
    ['Scenario', ...result.stats.map((x) => x[0])],
    [
      ['Current', ...result.stats.map((x) => x[1])],
      ['Saved', ...pin.stats.map((x) => x[1])],
    ],
  )
}
function apply() {
  try {
    const candidate = {
      values: [...document.querySelectorAll('.fields input')].map(
        (el) => el.valueAsNumber,
      ),
    }
    if (!mode)
      candidate.legs = [...document.querySelectorAll('.position')].map(
        (row) => [
          row.querySelector('select').value,
          ...[...row.querySelectorAll('input')].map((x) => x.valueAsNumber),
        ],
      )
    const output = run(candidate, prices)
    state = candidate
    result = output
    valid = true
    $('#stats').replaceChildren()
    for (const [name, v] of result.stats) {
      const e = cell($('#stats'), 'div', '')
      e.className = 'stat'
      cell(e, 'small', name)
      cell(e, 'b', v)
    }
    $('#caption').textContent = result.caption
    $('#note').textContent = result.note
    $('#count').textContent = result.details.length + ' rows'
    renderTable($('#report'), result.heads, result.details)
    $('#empty').hidden = !!result.details.length
    $('#results').hidden = false
    $('#details').hidden = false
    msg('')
    draw()
    compare()
  } catch (e) {
    valid = false
    $('#compare').hidden = true
    $('#results').hidden = $('#details').hidden = true
    msg(e.message)
  }
  for (const s of ['#save', '#csv', '#export', '#print', '#project'])
    $(s).disabled = !valid
}
function dirty() {
  $('#compare').hidden = true
  valid = false
  msg('Showing previous results. Run the analysis to apply edits.')
  for (const s of ['#save', '#csv', '#export', '#print', '#project'])
    $(s).disabled = true
}
function addLeg([t, q, k, p]) {
  const list = $('#positions')
  if (list.children.length >= 10) {
    msg('Up to 10 contracts per strategy.')
    return
  }
  const row = cell(list, 'div', '')
  row.className = 'leg position'
  row.innerHTML =
    '<select aria-label="Option"><option>Call</option><option>Put</option></select><input aria-label="Quantity" type="number"><input aria-label="Strike" type="number" step="any"><input aria-label="Premium" type="number" step="any"><button type="button" aria-label="Remove leg">×</button>'
  row.querySelector('select').value = t
  row.querySelectorAll('input').forEach((el, i) => (el.value = [q, k, p][i]))
  row.querySelector('button').onclick = () => {
    if (list.children.length > 1) {
      row.remove()
      dirty()
    } else msg('Keep at least one leg.')
  }
}
function restore(next, data = sample, name = '') {
  state = structuredClone(next)
  prices = data
  custom = name
  document
    .querySelectorAll('.fields input')
    .forEach((el, i) => (el.value = state.values[i]))
  if (!mode) {
    $('#positions').replaceChildren()
    state.legs.forEach(addLeg)
  } else
    $('#source').textContent =
      (custom || 'S&P 500 · monthly average prices') +
      ' · ' +
      prices[0][0].slice(0, 7) +
      ' to ' +
      prices.at(-1)[0].slice(0, 7)
  apply()
}
function updateLibrary() {
  $('#saved').replaceChildren()
  if (!store.length) cell($('#saved'), 'p', 'No saved analyses on this device.')
  for (const item of store) {
    const row = cell($('#saved'), 'div', '')
    row.className = 'row'
    cell(row, 'b', item.name)
    const act = (text, fn) => {
      cell(row, 'button', text).onclick = fn
    }
    act('Open', () => {
      $('#library').close()
      restore(item.state, item.data || sample, item.custom)
      $('#preset').value = ''
    })
    act('Export JSON', () => exportProject(item.state, item.custom, item.data))
    act('Export CSV', () => {
      const saved = run(item.state, item.data || sample)
      exportCsv('report', saved.heads, saved.details)
    })
    act('Compare', () => {
      if (!valid) {
        $('#library').close()
        msg('Run the current analysis first.')
        return
      }
      if (mode === 2 && item.state.values[6] !== state.values[6]) {
        $('#library').close()
        msg('Use the same confidence level to compare percentile results.')
        return
      }
      const other = run(item.state, item.data || sample)
      pin = {
        level: item.state.values[6],
        name: item.name + (item.custom ? ' · ' + item.custom : ''),
        stats: other.stats,
      }
      $('#library').close()
      compare()
      $('#compare').scrollIntoView()
    })
    act('Delete', () => {
      if (!confirm('Delete this saved analysis from this device?')) return
      const next = store.filter((x) => x !== item)
      try {
        localStorage.setItem(key, JSON.stringify(next))
        store = next
        updateLibrary()
      } catch {
        msg('Unable to update browser storage.')
      }
    })
  }
}
try {
  store = JSON.parse(localStorage.getItem(key) || '[]')
  if (!Array.isArray(store)) store = []
} catch {
  store = []
}
$('#save').onclick = () => {
  if (!valid) return
  const name = prompt(
    'Name this analysis. Inputs and any imported prices are saved in this browser only.',
    'Run ' + (store.length + 1),
  )?.trim()
  if (!name) return
  const item = {
    name: name.slice(0, 70),
    state,
    custom,
    data: custom ? prices : null,
  }
  const next = [item, ...store]
  try {
    localStorage.setItem(key, JSON.stringify(next))
    store = next
    msg('Saved on this device. Open Library to compare runs.')
  } catch {
    msg('Storage full or disabled. Export CSV instead.')
  }
}
$('#open').onclick = () => {
  updateLibrary()
  $('#library').showModal()
}
$('#dismiss').onclick = () => $('#library').close()
$('#unpin').onclick = () => {
  pin = null
  compare()
}
$('#csv').onclick = () => exportCsv('chart', result.labels, result.rows)
$('#export').onclick = () => exportCsv('report', result.heads, result.details)
$('#print').onclick = () => window.print()
$('#form').onsubmit = (e) => {
  e.preventDefault()
  apply()
}
$('#form').oninput = () => {
  $('#preset').value = ''
  dirty()
}
inputs.forEach(([name, min, max, step]) => {
  const l = cell($('.fields'), 'label', name)
  Object.assign(cell(l, 'input', ''), {
    type: 'number',
    min,
    max,
    step,
    required: true,
  })
})
for (const name in presets) $('#preset').add(new Option(name, name))
$('#preset').onchange = (e) => {
  if (e.target.value) restore(presets[e.target.value])
}
$('#reset').onclick = () => {
  pin = null
  restore(initial)
  $('#preset').value = Object.keys(presets)[0]
}
if (!mode)
  $('#add').onclick = () => {
    dirty()
    addLeg(['Put', 1, state.values[0], 1])
  }
else {
  $('#file').onchange = async (e) => {
    try {
      const file = e.target.files[0]
      if (!file) return
      if (file.size > 250000)
        throw Error('File too large. Use a monthly series under 250 KB.')
      const data = parsePrices(await file.text())
      const next = structuredClone(state)
      if (mode === 1) {
        next.values[1] = Math.min(next.values[1], 10)
        next.values[0] = Math.min(next.values[0], next.values[1] - 1)
        next.values[5] =
          data
            .find(
              (r, i) =>
                i > next.values[1] &&
                +r[0].slice(0, 4) !== +data[i - 1][0].slice(0, 4),
            )?.[0]
            .slice(0, 4) * 1
        next.values[6] = +data.at(-1)[0].slice(0, 4)
      }
      if (mode === 2) next.values[0] = Math.min(next.values[0], data.length - 1)
      run(next, data)
      restore(next, data, file.name)
      $('#preset').value = ''
      msg('Imported on this device. Check the updated settings before saving.')
    } catch (error) {
      msg('Import rejected. ' + error.message)
    } finally {
      e.target.value = ''
    }
  }
  try {
    sample = parsePrices(await (await fetch('prices.csv')).text())
  } catch {
    msg('Price file unavailable. Reload or choose your own CSV.')
  }
}
if (!mode || sample.length) restore(initial)
$('#project').onclick = () => {
  if (valid) exportProject(state, custom, prices)
}
function exportProject(state, custom, prices) {
  const csv = custom
    ? ['Date,Price', ...prices.map((row) => row.join(','))].join('\n')
    : null
  download(
    'project.json',
    JSON.stringify({ format: 1, app: id, state, custom, csv }),
    'application/json',
  )
}
$('#load').onclick = () => $('#json').click()
$('#json').onchange = async (e) => {
  try {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 500000) throw Error('Project exceeds 500 KB.')
    const input = parseProject(await file.text(), id, sample)
    pin = null
    restore(input.state, input.data, input.custom)
    $('#preset').value = ''
    msg('Project opened locally. Save this run to keep it in your library.')
  } catch (error) {
    msg('Project rejected. ' + error.message)
  } finally {
    e.target.value = ''
  }
}
