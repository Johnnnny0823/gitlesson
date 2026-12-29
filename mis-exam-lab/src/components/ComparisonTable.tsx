import { useState } from 'react'
import type { Comparison } from '../lib/types'
import { Rich } from './ui'

export function ComparisonTable({ t, cols, cover = false, plain }: { t: Comparison; cols?: number[]; cover?: boolean; plain?: boolean }) {
  const show = cols ?? t.cols.map((_, i) => i)
  const [open, setOpen] = useState<string[]>([])
  return <div className="tablewrap" tabIndex={0} role="region" aria-label={t.title}><table><caption className="sr">{t.title}</caption>
    <thead><tr><th scope="col">維度</th>{show.map((i) => <th scope="col" key={i}>{t.cols[i]}</th>)}</tr></thead>
    <tbody>{t.rows.map((r) => <tr key={r.k}><th scope="row">{r.k}</th>{show.map((i) => { const k = `${r.k}-${i}`; return <td key={i}>{cover && !open.includes(k) ? <button type="button" className="hidecell" aria-label={`揭開 ${t.cols[i]} 的${r.k}`} onClick={() => setOpen([...open, k])}>先想，再點開</button> : plain ? r.cells[i] : <Rich>{r.cells[i]}</Rich>}</td> })}</tr>)}</tbody>
  </table></div>
}
