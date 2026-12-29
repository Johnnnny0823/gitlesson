import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ComparisonTable } from '../components/ComparisonTable'
import { FIGURES } from '../components/Figures'
import { FlowSteps } from '../components/FlowSteps'
import { InlineCheck } from '../components/InlineCheck'
import { SourceBadge } from '../components/QuestionCard'
import { useStart } from '../components/start'
import { Head, Rich, Segmented, Stars } from '../components/ui'
import { chapters, compareMap, conceptMap, conceptQuestions, concepts, isOpen, labs, MODE_NAME, MODE_PROGRAM, PRI_NAME, programOf, questionLabel, yearsSeen } from '../lib/content'
import { quickCheck } from '../lib/pick'
import { markRead, setLast, toggleIn, update, useStore } from '../lib/store'
import type { Concept } from '../lib/types'
import { ClassifyLab } from '../labs/ClassifyLab'
import { CUSTOM } from '../labs/custom'
import { useLevel } from './Learn'

export function ConceptPage() {
  const c = conceptMap.get(useParams().id ?? '')
  return c ? <Card key={c.id} c={c} /> : <div className="wrap stack"><Head title="找不到這個概念" /><Link className="btn" to="/glossary">到名詞字典搜尋</Link></div>
}
const Checked = ({ q }: { q: ReturnType<typeof quickCheck>[number] }) => { const [open, setOpen] = useState(false); return open ? <InlineCheck q={q} /> : <button type="button" className="btn" onClick={() => setOpen(true)}>停一下，用一題確認這段</button> }

function Card({ c }: { c: Concept }) {
  const mode = useStore((s) => s.learnMode), fav = useStore((s) => s.favs.includes(c.id)), read = useStore((s) => !!s.read[c.id]), l = useLevel()(c), start = useStart(), examMode = useStore((s) => s.mode), program = MODE_PROGRAM[examMode]
  const i = concepts.indexOf(c), prev = concepts[i - 1], next = concepts[i + 1], t = compareMap.get(c.cmp)!, checks = quickCheck(c.id, 5), Fig = FIGURES[c.id]
  const linked = conceptQuestions(c.id), past = linked.filter((q) => q.kind === 'past').sort((a, b) => Number(programOf(b) === program) - Number(programOf(a) === program) || b.year! - a.year!), all = linked.filter((q) => q.available && !isOpen(q))
  useEffect(() => { setLast(`/concept/${c.id}`, c.zh) }, [c])
  const full = mode === 'full'
  return <div className="wrap stack-lg">
    <div><p className="small"><Link to={`/learn/${c.ch}`}>第 {c.ch} 章　{chapters[c.ch - 1].t}</Link></p><Head title={c.zh}><span className="en">{c.en}{c.abbr ? `（${c.abbr}）` : ''}</span></Head>
      <div className="row between"><Segmented label="閱讀深度" value={mode} onChange={(v) => update({ learnMode: v })} options={[['quick', '速成'], ['full', '完整版'], ['s30', '考前 30 秒']]} /><button type="button" className="btn sm" aria-pressed={fav} onClick={() => toggleIn('favs', c.id)}>{fav ? '★ 已收藏' : '☆ 收藏'}</button></div>
      <p className="small muted" style={{ marginTop: 10 }}>{PRI_NAME[c.pri]}・<Stars n={yearsSeen(c.id, program)} exam={MODE_NAME[examMode]} />・{l.text}{c.pre.length > 0 && <>・先懂：{c.pre.map((p, n) => <span key={p}>{n > 0 && '、'}<Link to={`/concept/${p}`}>{conceptMap.get(p)!.zh}</Link></span>)}</>}</p></div>
    {mode === 's30' ? <section className="stack"><p className="lead">{c.s30}</p><ul>{c.must.map((m) => <li key={m}>{m}</li>)}</ul><div className="trap"><s>{c.traps[0].w}</s><p>{c.traps[0].r}</p></div></section> : <>
      <section className="stack"><p className="lead">{c.one}</p><p><b>為什麼需要它：</b><Rich skip={c.id}>{c.why}</Rich></p></section>
      <section className="csec stack"><h2>怎麼運作</h2>{Fig && <Fig />}<FlowSteps flow={c.flow} /><div className="io">{['輸入', '處理', '產出'].map((n, k) => <div key={n}><b>{n}</b>{c.io[k]}</div>)}</div></section>
      <section className="csec"><h2>正式定義</h2><p><Rich skip={c.id}>{c.def}</Rich></p></section>
      {checks[0] && <Checked q={checks[0]} />}
      <section className="csec"><h2>用例子想</h2><div className="cases"><div><b>生活</b><span>{c.life}</span></div><div><b>企業</b><span>{c.biz}</span></div>{full && <div><b>醫療</b><span>{c.med}</span></div>}</div></section>
      {full && <><section className="csec"><h2>和誰容易搞混</h2><p className="muted small">{t.title}</p><ComparisonTable t={t} /></section>
        {checks[1] && <Checked q={checks[1]} />}
        <section className="csec"><h2>好處、代價與不適合</h2><div className="two"><div><h3>效益</h3><ul>{c.good.map((x) => <li key={x}>{x.replace('｜', '：')}</li>)}</ul></div><div><h3>限制與風險</h3><ul>{c.bad.map((x) => <li key={x}>{x.replace('｜', '：')}</li>)}</ul></div></div><p style={{ marginTop: 12 }}><b>什麼時候不該用：</b>{c.unfit}</p></section></>}
      <section className="csec stack"><h2>考試怎麼答</h2><div className="note"><b>30 秒版</b><p>{c.s30}</p></div>{full ? <div><h3>3 分鐘版</h3><ul>{c.s180.map((x) => <li key={x}><Rich skip={c.id}>{x}</Rich></li>)}</ul></div> : <details className="fold"><summary>3 分鐘版</summary><div><ul>{c.s180.map((x) => <li key={x}>{x}</li>)}</ul></div></details>}</section>
      <section className="csec"><h2>常見陷阱</h2>{(full ? c.traps : c.traps.slice(0, 2)).map((x) => <div className="trap" key={x.w}><s>{x.w}</s><p>{x.r}</p></div>)}</section>
      {full && <><section className="csec"><h2>歷年怎麼考</h2>{past.length > 0 && <p className="muted small">先列{MODE_NAME[examMode]}，再列其他考科；標籤會寫明是哪一份考卷。</p>}{past.length ? <ul className="list">{past.map((q) => <li key={q.id}>{isOpen(q) ? <Link className="line" to={`/essay/${q.id}`}><span>{q.summary}</span><SourceBadge q={q} /></Link> : <button type="button" className="line" onClick={() => start([q.id], questionLabel(q))}><span>{q.summary}</span><SourceBadge q={q} /></button>}</li>)}</ul> : <p>補充觀念：在已收錄的 15 份原卷中，沒有直接對應的題目。</p>}</section>
        <section className="csec stack"><h2>申論題</h2><p className="strong">{c.essay.q}</p><details className="fold"><summary>先看答題骨架</summary><div><ol>{c.essay.bone.map((b) => <li key={b}>{b}</li>)}</ol><p className="small muted">得分關鍵詞：{c.essay.kw.join('、')}</p></div></details><details className="fold"><summary>短答版</summary><div><p>{c.essay.short}</p></div></details><details className="fold"><summary>完整範文（自編參考）</summary><div><p className="prose">{c.essay.full}</p></div></details></section>
        <section className="csec"><h2>相關名詞</h2><dl className="kv">{c.terms.map((x) => <div key={x.zh} style={{ display: 'contents' }}><dt>{x.zh}</dt><dd>{x.en && <span className="en muted">{x.en}{x.abbr && `（${x.abbr}）`}　</span>}{x.def}</dd></div>)}</dl></section>
        <section className="csec two"><div><h3>考前必背</h3><ul>{c.must.map((x) => <li key={x}>{x}</li>)}</ul></div><div><h3>有餘力再看</h3><ul>{c.more.map((x) => <li key={x}>{x}</li>)}</ul></div></section></>}
      {CUSTOM.filter((x) => x.concepts.includes(c.id)).map((x, n) => <x.C key={n} />)}{full && labs.filter((x) => x.concepts[0] === c.id).map((x) => <ClassifyLab key={x.id} lab={x} />)}
    </>}
    <section className="csec stack"><h2>立即測驗</h2><p className="muted">共 {all.length} 題與這個概念有關，其中歷年選擇題 {all.filter((q) => q.kind === 'past').length} 題。答錯會自動排進複習。</p><div className="row"><button type="button" className="btn pri" onClick={() => { markRead(c.id); start([...checks.map((q) => q.id)], `${c.zh}：立即測驗`) }}>做 {checks.length} 題確認</button><button type="button" className="btn" aria-pressed={read} onClick={() => markRead(c.id)}>{read ? '✓ 已讀過' : '標記已讀'}</button></div></section>
    <nav className="pn" aria-label="前後概念">{prev ? <Link className="btn" to={`/concept/${prev.id}`}>← {prev.zh}</Link> : <span />}{next ? <Link className="btn" to={`/concept/${next.id}`} onClick={() => markRead(c.id)}>{next.zh} →</Link> : <Link className="btn" to="/sheets">考前總整理 →</Link>}</nav>
  </div>
}
