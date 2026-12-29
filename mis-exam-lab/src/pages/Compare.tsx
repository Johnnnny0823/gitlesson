import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { ComparisonTable } from '../components/ComparisonTable'
import { Head } from '../components/ui'
import { chapters, compareMap, comparisons, concepts } from '../lib/content'

const chOf = new Map(comparisons.map((t) => [t.id, concepts.find((c) => c.cmp === t.id)?.ch ?? 0]))
export function Compare() {
  const [sp, setSp] = useSearchParams(), t = compareMap.get(sp.get('t') ?? '') ?? comparisons[0]
  const [q, setQ] = useState('')
  const hit = comparisons.filter((x) => (x.title + x.cols.join()).toLowerCase().includes(q.trim().toLowerCase()))
  return <div className="wrap wide stack-lg"><Head title="比較專區">{comparisons.length} 組最容易混淆的概念。先遮住答案自己說一次，再揭開。</Head>
    <Table key={t.id} id={t.id} />
    <section className="stack"><h2>換一組比較</h2><label className="field" style={{ maxWidth: 380 }}>搜尋<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="例如 RAG、ERP、授權" /></label>
      {hit.length === 0 && <p className="empty">沒有這組比較。換個關鍵字，或到名詞字典搜尋。</p>}
      {chapters.map((c) => { const l = hit.filter((x) => chOf.get(x.id) === c.n); return l.length ? <div key={c.n}><h3 style={{ marginBottom: 8 }}>{c.n}　{c.t}</h3><div className="chips">{l.map((x) => <button type="button" className="chip" key={x.id} aria-pressed={x.id === t.id} onClick={() => { setSp({ t: x.id }); window.scrollTo(0, 0) }}>{x.title}</button>)}</div></div> : null })}</section></div>
}
function Table({ id }: { id: string }) {
  const t = compareMap.get(id)!, [cols, setCols] = useState(t.cols.map((_, i) => i)), [cover, setCover] = useState(false), [round, setRound] = useState(0)
  return <section className="stack"><h2>{t.title}</h2>
    <div className="row between"><fieldset className="row" style={{ border: 0, padding: 0, margin: 0 }}><legend className="small muted">要比較哪些（至少兩個）</legend>{t.cols.map((c, i) => <label className="row" key={c} style={{ minHeight: 40 }}><input type="checkbox" checked={cols.includes(i)} disabled={cols.includes(i) && cols.length <= 2} onChange={() => setCols(cols.includes(i) ? cols.filter((x) => x !== i) : [...cols, i].sort((a, b) => a - b))} />{c}</label>)}</fieldset>
      <div className="row"><button type="button" className="btn" aria-pressed={cover} onClick={() => { setCover(!cover); setRound(round + 1) }}>{cover ? '顯示全部' : '遮住答案自測'}</button>{cover && <button type="button" className="btn" onClick={() => setRound(round + 1)}>重新遮住</button>}</div></div>
    <ComparisonTable key={round} t={t} cols={cols} cover={cover} /></section>
}
