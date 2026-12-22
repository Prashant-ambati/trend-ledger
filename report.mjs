import { data } from './sample.mjs'
import { study, summary, uncertainty, headers, defaults } from './study.mjs'
const rows = study(defaults, data)
console.error(summary(rows))
console.error(uncertainty(rows))
console.log([headers, ...rows].join('\n'))
