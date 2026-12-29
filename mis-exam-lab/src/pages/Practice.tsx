import { useState } from 'react'
import { Link } from 'react-router'
import { QuestionCard } from '../components/QuestionCard'
import { useStart } from '../components/start'
import { Head } from '../components/ui'
import { chapters, conceptMap, isOpen, programOf, PROGRAM_NAME, questionLabel, questionMap, questions, topics } from '../lib/content'
import { isCorrect } from '../lib/grading'
import { conceptSet, diagnosticSet, reviewSet } from '../lib/pick'
import { shuffle } from '../lib/shuffle'
import { dueConcepts, getState, recordAttempt, setState, toggleIn, update, useStore, type PracticeSession } from '../lib/store'
import type { Confidence } from '../lib/types'
import { Sel } from './Papers'

export function PracticeHome() {
  const s = useStore((x) => x), start = useStart(), due = dueConcepts(s)
  const [f, setF] = useState({ src: '', ch: '', topic: '', lv: '', type: '', n: '10' }), set = (k: string) => (v: string) => setF({ ...f, [k]: v })
  const pool = questions.filter((q) => q.available && !isOpen(q) && (!f.src || q.kind === f.src || programOf(q) === f.src) && (!f.ch || conceptMap.get(q.concepts[0])!.ch === Number(f.ch)) && (!f.topic || q.topic === f.topic) && (!f.lv || q.level === Number(f.lv)) && (!f.type || q.type === f.type))
  const open = s.session && s.session.ids.some((id) => !s.session!.answers[id]?.done)
  return <div className="wrap stack-lg"><Head title="練習模式">一題一個畫面。先答，再看解析；猜對的題目也會留在複習裡。</Head>
    {open && <section className="note"><div className="row between"><span><b>有一組還沒做完：</b>{s.session!.title}（{Object.values(s.session!.answers).filter((a) => a.done).length}/{s.session!.ids.length}）</span><Link className="btn sm pri" to="/practice/run">繼續</Link></div></section>}
    <section className="row"><button type="button" className="btn" disabled={!due.length} onClick={() => start(reviewSet(due, getState()), '今日到期複習', 'review')}>到期複習（{due.length}）</button><Link className="btn" to="/diagnostic">20 題診斷</Link><Link className="btn" to="/papers">照原卷順序練</Link></section>
    <section className="stack"><h2>自己組一份</h2><div className="row"><Sel l="來源" v={f.src} f={set('src')} o={[...Object.entries(PROGRAM_NAME).map(([k, t]): [string, string] => [k, `${t} 真題`]), ['past', '全部真題'], ['variant', '自編變化題']]} /><Sel l="章節" v={f.ch} f={set('ch')} o={chapters.map((c) => [String(c.n), `${c.n} ${c.t}`])} /><Sel l="主題" v={f.topic} f={set('topic')} o={Object.entries(topics)} /><Sel l="題型" v={f.type} f={set('type')} o={[['single', '單選'], ['case', '情境判斷'], ['multiple', '複選'], ['truefalse', '是非']]} /><Sel l="難度" v={f.lv} f={set('lv')} o={[['1', '1 認識'], ['2', '2 比較'], ['3', '3 應用'], ['4', '4 綜合']]} /><label className="field">題數<select value={f.n} onChange={(e) => set('n')(e.target.value)}>{['5', '10', '20', '40'].map((n) => <option key={n}>{n}</option>)}</select></label></div>
      <div className="row"><button type="button" className="btn pri" disabled={!pool.length} onClick={() => start(shuffle(pool.map((q) => q.id)).slice(0, Number(f.n)), '自選練習')}>開始練 {Math.min(pool.length, Number(f.n))} 題</button><span className="muted small" role="status">符合條件 {pool.length} 題</span></div>{!pool.length && <p className="empty">沒有符合的題目，請放寬條件。</p>}</section></div>
}
export function Diagnostic() {
  const start = useStart()
  return <div className="wrap stack"><Head title="20 題診斷">八章各抽 2–4 題，約 15 分鐘。結果只用來安排順序，不是學力排名。</Head><p>每題作答後，一起選「我懂、不確定、用猜的」。猜對不算會，這樣之後的複習才準。</p><div className="row"><button type="button" className="btn pri" onClick={() => start(diagnosticSet(), '20 題診斷', 'diag')}>開始診斷</button><Link className="btn" to="/">先略過，直接讀</Link></div></div>
}
const patch = (fn: (s: PracticeSession) => PracticeSession) => setState((st) => (st.session ? { ...st, session: fn(st.session) } : st))

export function PracticeRun() {
  const ss = useStore((s) => s.session), flags = useStore((s) => s.flags), start = useStart(), [end, setEnd] = useState(false)
  if (!ss) return <div className="wrap stack"><Head title="練習" /><p className="empty">目前沒有進行中的練習。</p><Link className="btn pri" to="/practice">選一組題目</Link></div>
  const q = questionMap.get(ss.ids[ss.i])
  if (!q) return <div className="wrap stack"><Head title="練習" /><p className="empty">題庫已更新，這組練習無法繼續。</p><button type="button" className="btn pri" onClick={() => update({ session: null })}>重新選題</button></div>
  const a = ss.answers[q.id] ?? { sel: [], done: false }, go = (i: number) => { setEnd(false); patch((x) => ({ ...x, i })); window.scrollTo(0, 0) }
  const doneN = ss.ids.filter((id) => ss.answers[id]?.done).length, right = (id: string) => isCorrect(questionMap.get(id)!, ss.answers[id]?.sel ?? [])
  const submit = (c: Confidence) => setState((st) => { const x = st.session!; const cur = x.answers[q.id]; if (!cur || cur.done || !cur.sel.length) return st; const n = recordAttempt(st, q, cur.sel, isCorrect(q, cur.sel), c, x.ctx); return { ...n, session: { ...x, answers: { ...x.answers, [q.id]: { ...cur, conf: c, done: true } } } } })
  if (end) return <Summary ss={ss} back={() => setEnd(false)} go={go} />
  const flagged = flags.includes(q.id), nextOpen = ss.ids.findIndex((id, i) => i > ss.i && !ss.answers[id]?.done)
  return <div className="wrap stack"><div className="row between"><div><h1 style={{ fontSize: '1.15rem' }}>{ss.title}</h1><p className="small muted num">第 {ss.i + 1} 題／共 {ss.ids.length} 題・已完成 {doneN}・未答 {ss.ids.length - doneN}</p></div><div className="row"><button type="button" className="btn sm" aria-pressed={flagged} onClick={() => toggleIn('flags', q.id)}>{flagged ? '⚑ 已標記' : '⚐ 標記回顧'}</button><button type="button" className="btn sm" onClick={() => setEnd(true)}>結束並看結果</button></div></div>
    <details><summary className="small">題號列表</summary><div className="dots" style={{ padding: '6px 0 12px' }}>{ss.ids.map((id, i) => { const d = ss.answers[id]?.done; return <button type="button" key={id} aria-label={`第 ${i + 1} 題${d ? (right(id) ? '，答對' : '，答錯') : '，未答'}${flags.includes(id) ? '，已標記' : ''}`} className={`${i === ss.i ? 'cur' : ''} ${d ? (right(id) ? 'r' : 'w') : ''} ${flags.includes(id) ? 'f' : ''}`} onClick={() => go(i)}>{i + 1}{d ? (right(id) ? '✓' : '✕') : ''}</button> })}</div></details>
    <QuestionCard key={q.id} q={q} full order={ss.orders[q.id] ?? q.options.map((o) => o.id)} sel={a.sel} done={a.done} onSel={(sel) => patch((x) => ({ ...x, answers: { ...x.answers, [q.id]: { sel, done: false } } }))} onSubmit={submit} onStart={start} />
    <div className="qnav"><button type="button" className="btn" disabled={ss.i === 0} onClick={() => go(ss.i - 1)}>← 上一題</button>{ss.i < ss.ids.length - 1 ? <button type="button" className={`btn ${a.done ? 'pri' : ''}`} onClick={() => go(a.done && nextOpen > 0 ? nextOpen : ss.i + 1)}>{a.done ? '下一題 →' : '先跳過 →'}</button> : <button type="button" className="btn pri" onClick={() => setEnd(true)}>看結果</button>}</div></div>
}
function Summary({ ss, back, go }: { ss: PracticeSession; back: () => void; go: (i: number) => void }) {
  const start = useStart(), done = ss.ids.filter((id) => ss.answers[id]?.done), ok = done.filter((id) => isCorrect(questionMap.get(id)!, ss.answers[id].sel)), miss = done.filter((id) => !ok.includes(id)), sure = ok.filter((id) => ss.answers[id].conf === 'sure')
  const weak = [...new Set([...miss, ...ok.filter((id) => !sure.includes(id))].map((id) => questionMap.get(id)!.concepts[0]))]
  const byCh = chapters.map((c) => { const x = done.filter((id) => conceptMap.get(questionMap.get(id)!.concepts[0])!.ch === c.n); return { c, n: x.length, r: x.filter((id) => ok.includes(id)).length } }).filter((x) => x.n)
  return <div className="wrap stack-lg"><Head title={ss.ctx === 'diag' ? '診斷結果' : '這組練習的結果'}>{ss.title}</Head>
    <p className="lead">完成 {done.length} 題，答對 {ok.length} 題，其中 {sure.length} 題是真的有把握。</p>
    {ss.ids.length > done.length && <p>還有 {ss.ids.length - done.length} 題沒作答。<button type="button" className="link" onClick={() => go(ss.ids.findIndex((id) => !ss.answers[id]?.done))}>回去補完</button></p>}
    {ss.ctx === 'diag' && byCh.length > 0 && <section><h2>建議先讀</h2><p className="small muted">每章只有少數題目，這是排序建議，不代表程度。</p>{[...byCh].sort((a, b) => a.r / a.n - b.r / b.n).map((x) => <div className="chart-row" key={x.c.n}><Link to={`/learn/${x.c.n}`}>第 {x.c.n} 章</Link><div className="bar"><i style={{ width: `${(x.r / x.n) * 100}%` }} /></div><span className="num">{x.r}/{x.n} 題</span></div>)}</section>}
    {weak.length > 0 && <section className="stack"><h2>接下來補這些</h2><div className="chips">{weak.map((c) => <Link className="chip" key={c} to={`/concept/${c}`}>{conceptMap.get(c)!.zh}</Link>)}</div><button type="button" className="btn pri" onClick={() => start(conceptSet(weak, getState(), Math.min(12, weak.length * 2)), '弱點變化題')}>用不同情境再練一次</button></section>}
    {miss.length > 0 && <section><h2 style={{ marginBottom: 8 }}>答錯的題目</h2><ul className="list">{miss.map((id) => <li key={id}><button type="button" className="line" onClick={() => go(ss.ids.indexOf(id))}><span>{questionMap.get(id)!.key}</span><span className="small muted">{questionMap.get(id)!.kind === 'past' ? questionLabel(questionMap.get(id)!) : '自編變化題'}</span></button></li>)}</ul></section>}
    <div className="row"><Link className="btn" to="/">回今天的進度</Link><button type="button" className="btn" onClick={back}>回到題目</button></div></div>
}
