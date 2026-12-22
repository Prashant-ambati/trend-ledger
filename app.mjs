const labels = 'Month|Trend|Buy & hold|Position'.split('|'),
  metrics = 'Strategy CAGR|Passive CAGR|Max drawdown|Trades'.split('|'),
  log = true
const data = (await (await fetch('prices.csv')).text())
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [date, value] = line.split(',')
    return [date, +value]
  })
import { run } from './model.mjs'
const $ = (s) => document.querySelector(s),
  inputs = [...document.querySelectorAll('input')]
const canvas = $('canvas'),
  ctx = canvas.getContext('2d')
const colors = [
  getComputedStyle(document.body).getPropertyValue('--a'),
  '#e4efff',
  '#ff948b',
]
let rows
function draw() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  canvas.width = w * 2
  canvas.height = h * 2
  ctx.scale(2, 2)
  const f = log ? Math.log : (x) => x
  const values = rows.flatMap((r) => r.slice(1, log ? 3 : 4).map(f))
  const low = Math.min(...values),
    range = Math.max(...values) - low || 1
  const x = (i) => 54 + (i * (w - 78)) / (rows.length - 1)
  const y = (v) => h - 30 - ((h - 46) * (v - low)) / range
  ctx.font = '11px monospace'
  ctx.fillStyle = '#aabbcc'
  for (let j = 0; j <= 5; j++) {
    const v = low + (range * j) / 5
    ctx.strokeStyle = '#2c3846'
    ctx.beginPath()
    ctx.moveTo(52, y(v))
    ctx.lineTo(w - 20, y(v))
    ctx.stroke()
    ctx.fillText(
      Number((log ? Math.exp(v) : v).toPrecision(4)),
      1,
      y(v) + 4,
      48,
    )
  }
  ctx.textAlign = 'center'
  const ticks = w < 450 ? 3 : 6
  for (let j = 0; j <= ticks; j++) {
    const i = Math.round((j * (rows.length - 1)) / ticks)
    ctx.fillText(String(rows[i][0]).slice(0, 4), x(i), h - 6)
  }
  const series = labels.slice(1, log ? 3 : 4)
  $('#key').innerHTML = series
    .map(
      (s, i) =>
        '<span style="color:' +
        colors[i] +
        '">' +
        (i ? ' ┄ ' : ' ━ ') +
        s +
        '</span> ',
    )
    .join('')
  series.forEach((_, i) => {
    ctx.beginPath()
    ctx.strokeStyle = colors[i]
    ctx.lineWidth = i ? 1.6 : 2.5
    ctx.setLineDash(i ? [6, 4] : [])
    rows.forEach((r, k) => ctx.lineTo(x(k), y(f(r[i + 1]))))
    ctx.stroke()
  })
}
// Accept only bounded numeric settings, in the same order as the controls.
const params = new URLSearchParams(location.search)
inputs.forEach((input, i) => {
  const value = params.get('p' + i)
  if (
    value !== null &&
    /^\d+$/.test(value) &&
    +value >= +input.min &&
    +value <= +input.max
  )
    input.value = value
})
const face = document.querySelector('#replay select')
if ([...face.options].some((option) => option.value === params.get('size')))
  face.value = params.get('size')
face.dispatchEvent(new Event("change"))
function saveScenario() {
  const url = new URL(location.href)
  inputs.forEach((input, i) => url.searchParams.set('p' + i, input.value))
  url.searchParams.set('size', face.value)
  history.replaceState(null, '', url)
}
face.addEventListener('change', saveScenario)
document.querySelector('#copy').onclick = async (e) => {
  saveScenario()
  try {
    await navigator.clipboard.writeText(location.href)
    e.target.textContent = 'Copied'
    setTimeout(() => (e.target.textContent = 'Copy scenario link'), 1800)
  } catch {
    prompt('Copy this scenario URL', location.href)
  }
}
function update() {
  const args = inputs
    .map((el) => (el.previousElementSibling.value = +el.value))
    .map(Number)
  const result = run(args, data)
  research(args)
  rows = result.rows
  $('article').innerHTML = metrics
    .map(
      (m, i) =>
        '<div><small>' +
        m +
        '</small><strong>' +
        result.stats[i] +
        '</strong></div>',
    )
    .join('')
  draw()
}
inputs.forEach((el) => {
  el.oninput = update
  el.onchange = saveScenario
})
$('#reset').onclick = () => {
  inputs.forEach((el) => (el.value = el.defaultValue))
  face.value = '100000'
  face.dispatchEvent(new Event('change'))
  update()
}
$('#csv').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([[labels, ...rows].join('\n')], { type: 'text/csv' }),
  )
  a.download = 'study-' + inputs.map((el) => el.value).join('-') + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
window.onresize = draw

import { title, headers, detail } from './study.mjs'
let worker, timer, results
const panel = $('#research')
$('#question').textContent = title
$('#detail').textContent = detail
function research(args) {
  clearTimeout(timer)
  worker?.terminate()
  $('#export').disabled = true
  $('#summary').textContent = 'Computing…'
  $('#interval').textContent = ''
  $('#table').replaceChildren()
  timer = setTimeout(() => {
    worker = new Worker('./worker.mjs', { type: 'module' })
    worker.onerror = () =>
      ($('#summary').textContent =
        'Calculation failed. Try resetting the parameters.')
    worker.onmessage = ({ data: [values, headline, uncertainty] }) => {
      results = values
      $('#summary').textContent = headline
      $('#interval').textContent = uncertainty
      const render = (x) => (typeof x === 'number' ? Number(x.toFixed(5)) : x)
      $('#table').innerHTML =
        '<thead><tr>' +
        headers.map((h) => '<th>' + h + '</th>').join('') +
        '</tr></thead><tbody>' +
        values
          .map(
            (r) =>
              '<tr>' +
              r.map((x) => '<td>' + render(x) + '</td>').join('') +
              '</tr>',
          )
          .join('') +
        '</tbody>'
      $('#export').disabled = false
    }
    worker.postMessage([args, data])
  }, 120)
}
$('#export').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([[headers, ...results].join('\n')], { type: 'text/csv' }),
  )
  a.download = 'validation-' + inputs.map((el) => el.value).join('-') + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
update()
