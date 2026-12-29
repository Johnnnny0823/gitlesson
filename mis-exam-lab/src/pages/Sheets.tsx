import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ComparisonTable } from '../components/ComparisonTable'
import { Head, inFrame } from '../components/ui'
import { chapters, compareMap, concepts, conceptMap, MODE_PROGRAM, yearsSeen } from '../lib/content'
import { masteryOf } from '../lib/mastery'
import { dueConcepts, getState, useStore } from '../lib/store'

export function Sheets() {
  return <div className="wrap stack-lg"><Head title="考前總整理">先挑你有的時間。順序是：到期與答錯的觀念、出現年度多的觀念、其他必讀。</Head>
    <div className="row">{[5, 15, 30].map((m) => <Link className="btn pri" key={m} to={`/speed/${m}`}>我有 {m} 分鐘</Link>)}</div>
    <section><h2 style={{ marginBottom: 8 }}>每章一頁（可列印 A4）</h2><ul className="list">{chapters.map((c) => <li key={c.n}><Link className="line" to={`/sheets/${c.n}`}><span>{c.n}　{c.t}</span><span className="small muted">定義・比較表{c.f.length ? '・公式' : ''}・例子</span></Link></li>)}</ul></section></div>
}
export function Sheet() {
  const n = Number(useParams().n), program = MODE_PROGRAM[useStore((s) => s.mode)], ch = chapters.find((c) => c.n === n)
  if (!ch) return <div className="wrap stack"><Head title="沒有這一章" /><Link to="/sheets">回總整理</Link></div>
  const cs = concepts.filter((c) => c.ch === n), core = [...cs.filter((c) => c.pri === 'S'), ...cs.filter((c) => c.pri === 'A')].slice(0, 13), ex = [...core].sort((a, b) => yearsSeen(b.id, program) - yearsSeen(a.id, program)).slice(0, 2)
  return <div className="stack"><div className="row noprint wrap"><Link className="btn" to="/sheets">← 所有章節</Link>{inFrame ? <span className="small muted">要列印請開啟下載的離線版網頁。</span> : <button type="button" className="btn pri" onClick={() => window.print()}>列印這一頁</button>}</div>
    <article className="sheet"><h1>{n}　{ch.t}</h1><h2>必背定義</h2><div className="cols">{core.map((c) => <p key={c.id}><b>{c.zh}{c.abbr && c.abbr !== c.zh ? `（${c.abbr}）` : ''}</b>：{c.s30}</p>)}</div>
      {ch.cmp.map((id) => { const t = compareMap.get(id)!; return <section key={id}><h2>{t.title}</h2><ComparisonTable plain t={{ ...t, rows: t.rows.filter((r) => ['目的', '限制', '適用'].includes(r.k)) }} /></section> })}
      {ch.f.length > 0 && <><h2>公式</h2><p>{ch.f.join('　｜　')}</p></>}<h2>兩個例子</h2>{ex.map((c) => <p key={c.id}><b>{c.zh}</b>：{c.biz}</p>)}</article></div>
}
export function SpeedReview() {
  const raw = Number(useParams().min), min = [5, 15, 30].includes(raw) ? raw : 5, [i, setI] = useState(0), [show, setShow] = useState(false), n = min * 2, attempts = useStore((s) => s.attempts.length)
  const list = useMemo(() => { const s = getState(), due = dueConcepts(s), rank = (id: string) => { const m = masteryOf(id, s.attempts), c = conceptMap.get(id)!; return (due.includes(id) ? 100 : 0) + (m.level === 'practice' ? 50 : m.level === 'mastered' ? -20 : 0) + yearsSeen(id, MODE_PROGRAM[s.mode]) * 5 + (c.pri === 'S' ? 3 : 0) }; return concepts.map((c) => c.id).sort((a, b) => rank(b) - rank(a)).slice(0, n) }, [n])
  const c = conceptMap.get(list[i])
  return <div className="wrap stack-lg"><Head title={`${min} 分鐘快速回想`}>每個觀念 30 秒：看到名詞先自己說，再對答案。{attempts ? '你答錯過的排在前面。' : ''}</Head>
    {c ? <section className="panel stack" style={{ minHeight: 300 }}><p className="small muted num">{i + 1}／{list.length}</p><h2 style={{ fontSize: '1.7rem' }}>{c.zh}</h2><p className="muted en">{c.en}</p>{show ? <div className="stack" aria-live="polite"><p className="lead">{c.s30}</p><div className="trap"><s>{c.traps[0].w}</s><p>{c.traps[0].r}</p></div><p className="small"><Link to={`/concept/${c.id}`}>想不起來，看知識卡</Link></p></div> : <p>它是什麼？和誰容易搞混？</p>}
      <div className="row">{!show && <button type="button" className="btn pri" onClick={() => setShow(true)}>對答案</button>}<button type="button" className={`btn ${show ? 'pri' : ''}`} onClick={() => { setI(i + 1); setShow(false) }}>下一個</button></div></section>
      : <section className="empty stack"><p>看完 {list.length} 個觀念了。趁印象還在，做幾題確認。</p><div className="row"><Link className="btn pri" to="/practice">去練習</Link><button type="button" className="btn" onClick={() => setI(0)}>再看一次</button></div></section>}</div>
}
