import { useEffect, useRef, useState } from 'react'
import { useDrawer } from '../components/drawer-context'
import { Head } from '../components/ui'
import { chapters, conceptMap } from '../lib/content'
import { entries, searchTerms, type Entry } from '../lib/search'
import { useStore } from '../lib/store'

const Item = ({ e, open }: { e: Entry; open: (k: string) => void }) => <li><button type="button" className="line" onClick={() => open(e.key)}><span className="grow"><b>{e.zh}</b> <span className="muted small en">{[e.en, e.abbr].filter(Boolean).join('・')}</span><br /><span className="small">{e.def}</span></span><span className="tag">{e.isCard ? '知識卡' : '名詞'}</span></button></li>
const Chips = ({ t, ids, open }: { t: string; ids: string[]; open: (k: string) => void }) => ids.length ? <div><h3 style={{ marginBottom: 8 }}>{t}</h3><div className="chips">{ids.map((c) => conceptMap.get(c) && <button type="button" className="chip" key={c} onClick={() => open(c)}>{conceptMap.get(c)!.zh}</button>)}</div></div> : null

export function Glossary() {
  const [q, setQ] = useState(''), [ch, setCh] = useState(1), { open } = useDrawer(), recent = useStore((s) => s.recent), favs = useStore((s) => s.favs), ref = useRef<HTMLInputElement>(null)
  const hit = searchTerms(q)
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  return <div className="wrap stack-lg"><Head title="名詞字典">輸入中文、英文、縮寫或同義詞，按 Enter 打開第一筆。</Head>
    <form onSubmit={(e) => { e.preventDefault(); if (hit[0]) open(hit[0].key) }}><label className="field">搜尋名詞<input ref={ref} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="例如 RBAC、長鞭、sunk cost" style={{ fontSize: '1.15rem', minHeight: 52 }} autoComplete="off" /></label></form>
    {q.trim() ? hit.length ? <section><p className="small muted" role="status">找到 {hit.length}{hit.length === 40 ? ' 筆以上' : ' 筆'}</p><ul className="list">{hit.map((e) => <Item open={open} e={e} key={e.key} />)}</ul></section> : <p className="empty" role="status">找不到「{q}」。試試英文全名或縮寫，或減少幾個字。</p> : <>
      <Chips open={open} t="最近查過" ids={recent} /><Chips open={open} t="我的收藏" ids={favs} />
      <section className="stack"><h2>依章節瀏覽（共 {entries.length} 個名詞）</h2><div className="chips">{chapters.map((c) => <button type="button" className="chip" key={c.n} aria-pressed={ch === c.n} onClick={() => setCh(c.n)}>{c.n} {c.t}</button>)}</div><ul className="list">{entries.filter((e) => e.concept.ch === ch).map((e) => <Item open={open} e={e} key={e.key} />)}</ul></section></>}</div>
}
