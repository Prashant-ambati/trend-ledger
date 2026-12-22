import { study, summary, uncertainty } from './study.mjs'
self.onmessage = ({ data: [args, prices] }) => {
  const rows = study(args, prices)
  self.postMessage([rows, summary(rows), uncertainty(rows)])
}
