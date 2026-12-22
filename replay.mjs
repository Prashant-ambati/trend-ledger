const panel = document.querySelector('#replay')
const rows = (await (await fetch('native/results.csv')).text())
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number))
const size = panel.querySelector('select')
const table = panel.querySelector('tbody')
function render() {
  const subset = rows.filter((row) => row[0] === Number(size.value))
  const max = Math.max(...subset.map((row) => row[7]))
  table.replaceChildren()
  for (const [
    ,
    delay,
    full,
    partial,
    mean,
    median,
    p95,
    p99,
    tail,
    levels,
  ] of subset) {
    const tr = table.insertRow()
    for (const value of [
      delay + ' ms',
      mean.toFixed(3),
      median.toFixed(3),
      p95.toFixed(3),
      p99.toFixed(3),
      tail.toFixed(3),
      levels.toFixed(1),
      full,
      partial,
    ]) {
      tr.insertCell().textContent = value
    }
  }
  panel.querySelector('.bars').innerHTML = subset
    .map(
      (row) =>
        '<div><span>' +
        row[1] +
        ' ms</span><div class="track"><i style="width:' +
        (100 * row[7]) / max +
        '%"></i><b style="width:' +
        (100 * row[4]) / max +
        '%"></b></div><span>' +
        row[7].toFixed(2) +
        ' bp</span></div>',
    )
    .join('')
}
size.onchange = render
render()
