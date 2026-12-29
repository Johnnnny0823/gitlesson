import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Bar, Head, Segmented, Stars } from '../components/ui'
import { chapters, concepts, conceptMap, labs, MODE_NAME, MODE_PROGRAM, PRI_NAME, yearsSeen } from '../lib/content'
import { LEVEL_NAME, masteryOf, MASTERY_TEXT } from '../lib/mastery'
import { conceptSet } from '../lib/pick'
import { getState, useStore } from '../lib/store'
import { useStart } from '../components/start'
import { ClassifyLab } from '../labs/ClassifyLab'
import { CUSTOM } from '../labs/custom'
import type { Concept } from '../lib/types'

export const useLevel = () => { const at = useStore((s) => s.attempts), read = useStore((s) => s.read); return (c: Concept) => { const m = masteryOf(c.id, at, !!read[c.id]); return { ...m, cls: m.level === 'none' ? (m.read ? 'read' : '') : m.level, text: m.level === 'none' ? (m.read ? '已讀・未評估' : '未學') : `${LEVEL_NAME[m.level]} ${Math.round(m.score! * 100)}%` } } }

export function Learn() {
  const read = useStore((s) => s.read), start = useStart()
  return <div className="wrap stack-lg"><Head title="單元學習">每個概念先看一句話與圖，再決定要不要展開細節。讀完一段就做一題確認。</Head>
    <ul className="list">{chapters.map((c) => { const cs = concepts.filter((x) => x.ch === c.n), n = cs.filter((x) => read[x.id]).length; return <li key={c.n} style={{ padding: '16px 0' }}><div className="row between"><div className="grow"><h2><Link to={`/learn/${c.n}`} style={{ textDecoration: 'none' }}>{c.n}　{c.t}</Link></h2><p className="muted small">{c.d}</p></div><div className="row"><Link className="btn sm pri" to={`/learn/${c.n}`}>進入本章</Link><button type="button" className="btn sm" onClick={() => start(conceptSet(cs.map((x) => x.id), getState(), 10), `第 ${c.n} 章練習`)}>練 10 題</button></div></div><div className="row" style={{ marginTop: 8 }}><div className="grow"><Bar v={n / cs.length} /></div><span className="small muted num">已讀 {n}/{cs.length}</span></div></li> })}</ul></div>
}
export function Chapter() {
  const n = Number(useParams().n), ch = chapters.find((c) => c.n === n), level = useLevel(), start = useStart()
  if (!ch) return <div className="wrap stack"><Head title="沒有這一章" /><Link to="/learn">回章節列表</Link></div>
  const cs = concepts.filter((c) => c.ch === n), units = [...new Set(cs.map((c) => c.unit))]
  return <div className="wrap stack-lg"><Head title={`第 ${n} 章　${ch.t}`}>{ch.d}</Head>
    <div className="row"><Link className="btn pri" to={`/concept/${cs[0].id}`}>從第一個概念開始</Link><button type="button" className="btn" onClick={() => start(conceptSet(cs.map((c) => c.id), getState(), 15), `第 ${n} 章練習`)}>練 15 題</button><Link className="btn" to={`/sheets/${n}`}>本章一頁整理</Link></div>
    {units.map((u) => <section key={u}><h2 style={{ marginBottom: 6 }}>{u}</h2><ul className="list">{cs.filter((c) => c.unit === u).map((c) => { const l = level(c); return <li key={c.id}><Link className="line" to={`/concept/${c.id}`}><span className="grow"><b>{c.zh}</b> <span className="muted small en">{c.en}</span><br /><span className="small">{c.one}</span></span><span className="small muted" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{PRI_NAME[c.pri]}<br />{l.text}</span></Link></li> })}</ul></section>)}
    <section className="stack"><h2>動手試試</h2>{CUSTOM.filter((x) => x.ch === n).map((x, i) => <x.C key={i} />)}{labs.filter((l) => l.ch === n).map((l) => <ClassifyLab key={l.id} lab={l} />)}</section>
    <div className="pn">{n > 1 ? <Link className="btn" to={`/learn/${n - 1}`}>← 上一章</Link> : <span />}{n < 8 ? <Link className="btn" to={`/learn/${n + 1}`}>下一章 →</Link> : <span />}</div></div>
}
export function MapPage() {
  const [f, setF] = useState<'all' | 'practice' | 'none' | 'S'>('all'), level = useLevel(), mode = useStore((s) => s.mode), [sel, setSel] = useState<string | null>(null)
  const pick = sel ? conceptMap.get(sel) : null, next = sel ? concepts.filter((c) => c.pre.includes(sel)) : []
  return <div className="wrap wide stack-lg"><Head title="知識地圖">八章、{concepts.length} 個概念。點一個概念，看它需要先懂什麼、會通往哪裡。</Head>
    <div className="row between"><Segmented label="篩選" value={f} onChange={setF} options={[['all', '全部'], ['S', '只看必讀'], ['practice', '待練'], ['none', '還沒學']]} /><details><summary className="small">掌握度怎麼算？</summary><p className="small muted" style={{ maxWidth: 520 }}>{MASTERY_TEXT}</p></details></div>
    {pick && <section className="panel stack" aria-live="polite"><div className="row between"><h2>{pick.zh}</h2><Link className="btn sm pri" to={`/concept/${pick.id}`}>打開知識卡</Link></div><p>{pick.one}</p><dl className="kv"><dt>先懂</dt><dd>{pick.pre.length ? pick.pre.map((p, i) => <span key={p}>{i > 0 && '、'}<button type="button" className="link" onClick={() => setSel(p)}>{conceptMap.get(p)!.zh}</button></span>) : '不需要前置，可以直接讀。'}</dd><dt>接著學</dt><dd>{next.length ? next.map((c, i) => <span key={c.id}>{i > 0 && '、'}<button type="button" className="link" onClick={() => setSel(c.id)}>{c.zh}</button></span>) : '這是本條線的終點。'}</dd></dl></section>}
    {chapters.map((ch) => { const cs = concepts.filter((c) => c.ch === ch.n).filter((c) => { const l = level(c); return f === 'all' || (f === 'S' ? c.pri === 'S' : f === 'practice' ? l.level === 'practice' : l.level === 'none' && !l.read) }); return <section key={ch.n}><h2 style={{ marginBottom: 10 }}>{ch.n}　{ch.t}</h2>{cs.length ? <div className="cmap">{cs.map((c) => { const l = level(c); return <button type="button" key={c.id} className={`node ${l.cls}`} aria-pressed={sel === c.id} onClick={() => { setSel(c.id); window.scrollTo({ top: 0 }) }}><b>{c.zh}</b><small>{PRI_NAME[c.pri]}・<Stars n={yearsSeen(c.id, MODE_PROGRAM[mode])} exam={MODE_NAME[mode]} /></small><small>{l.text}</small></button> })}</div> : <p className="muted small">這一章沒有符合篩選的概念。</p>}</section> })}</div>
}
