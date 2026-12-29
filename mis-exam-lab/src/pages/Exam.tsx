import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { Explain, Options, SourceBadge, StemBlock } from '../components/QuestionCard'
import { useStart } from '../components/start'
import { Dialog, Head, Segmented } from '../components/ui'
import { byPaper, isOpen, MODE_PROGRAM, papers, PROGRAM_NAME, PROGRAM_OPTIONS, questionLabel, questionMap, topics } from '../lib/content'
import { clock } from '../lib/date'
import { createExam, finish, pause, remaining, resume, scoreExam } from '../lib/exam'
import { isCorrect } from '../lib/grading'
import { paperReady, weakSet, weightedSet } from '../lib/pick'
import { getState, recordAttempt, setState, update, useStore, type ExamState } from '../lib/store'

export function ExamHome() {
  const log = useStore((s) => s.examLog), nav = useNavigate(), [n, setN] = useState(20), [min, setMin] = useState(25), [pm, setPm] = useState(100), [err, setErr] = useState(''), mode = useStore((s) => s.mode), [program, setProgram] = useState<string>(MODE_PROGRAM[mode]), name = PROGRAM_NAME[program]
  const go = (e: ExamState) => { if (!e.ids.length) { setErr('還沒有弱點資料。先做幾題練習或診斷，再回來。'); return } update({ exam: e }); nav('/exam/run') }
  const own = papers.filter((p) => p.program === program)
  return <div className="wrap stack-lg"><Head title="模擬考">交卷前不顯示答案、翻譯、名詞卡與解析。時間由開始時刻計算，重新整理也不會中斷。</Head>{err && <p className="note warn" role="alert">{err}</p>}
    <Segmented label="考科" value={program} onChange={setProgram} options={PROGRAM_OPTIONS} />
    <section className="stack"><h2>歷年整卷</h2><p className="muted">照原卷題型與配分。原卷沒有可確認的考試時間，所以時間由你設定；不能暫停。爭議題會出現但不計分。</p><Num l="作答時間（分鐘）" v={pm} f={setPm} max={240} />
      <ul className="list">{own.map((p) => { const ok = paperReady(p.id), qs = byPaper.get(p.id)!; return <li key={p.id}><div className="line"><span>{name} {p.year}<br /><span className="small muted">選擇 {p.mc} 分・非選 {100 - p.mc!} 分・{qs.length} 小題</span></span><button type="button" className="btn sm" disabled={!ok} onClick={() => go(createExam({ title: `${name} ${p.year} 整卷`, kind: 'paper', ids: qs.map((q) => q.id), minutes: pm, allowPause: false }))}>{ok ? '開始作答' : '缺原題文字'}</button></div></li> })}</ul></section>
    <section className="stack"><h2>自訂練習考</h2><p className="muted">選擇題，每題 1 分，可以暫停。這是自訂編排，不是原卷結構。</p><div className="row"><Num l="題數" v={n} f={setN} max={60} /><Num l="時間（分鐘）" v={min} f={setMin} max={240} /></div>
      <div className="row"><button type="button" className="btn pri" onClick={() => go(createExam({ title: `${name} 權重模考 ${n} 題`, kind: 'weighted', ids: weightedSet(n, program), minutes: min, allowPause: true }))}>依歷史權重抽題</button><button type="button" className="btn" onClick={() => go(createExam({ title: `弱點模考`, kind: 'weak', ids: weakSet(n, getState()), minutes: min, allowPause: true }))}>只考我的弱點</button></div><p className="small muted">歷史權重依{name} 111–115 的主題配分分配題數，只抽這個考科的真題與自編題，不含爭議題。</p></section>
    <section><h2 style={{ marginBottom: 8 }}>過去的模考</h2>{log.length ? <ul className="list">{[...log].reverse().map((e) => { const s = scoreExam(e); return <li key={e.key}><Link className="line" to={`/exam/result/${e.key}`}><span>{e.title}<br /><span className="small muted">{new Date(e.finishedAt!).toLocaleString('zh-TW')}</span></span><b className="num">選擇 {s.got}/{s.full}</b></Link></li> })}</ul> : <p className="empty">還沒有紀錄。第一次建議先做 20 題權重模考。</p>}</section></div>
}
const Num = ({ l, v, f, max }: { l: string; v: number; f: (n: number) => void; max: number }) => <label className="field">{l}<input type="number" min={5} max={max} value={v} onChange={(e) => f(Number(e.target.value))} onBlur={() => f(Math.min(max, Math.max(5, Math.round(v) || 5)))} style={{ width: 120 }} /></label>

/** 交卷：封存作答並寫入錯題紀錄（未作答不寫入） */
export function submitExam() {
  setState((s) => { if (!s.exam || s.exam.finishedAt) return s; const e = finish(s.exam); let n = s; for (const id of e.ids) { const q = questionMap.get(id)!, sel = e.answers[id] ?? []; if (!isOpen(q) && sel.length && !q.disputed) n = recordAttempt(n, q, sel, isCorrect(q, sel), 'sure', 'exam') } return { ...n, exam: null, examLog: [...n.examLog, e].slice(-60) } })
}
const patch = (fn: (e: ExamState) => ExamState) => setState((s) => (s.exam ? { ...s, exam: fn(s.exam) } : s))

export function ExamRun() {
  const e = useStore((s) => s.exam), [mine] = useState(e?.key), saved = useStore((s) => s.examLog.some((x) => x.key === mine)), [now, setNow] = useState(() => Date.now()), [ask, setAsk] = useState<'' | 'submit' | 'drop'>('')
  useEffect(() => { document.title = '模擬考進行中｜MIS Exam Lab'; const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])
  const left = e ? remaining(e, Math.max(now, e.startedAt)) : 1, key = e?.key
  useEffect(() => { if (key && left <= 0) submitExam() }, [left, key])
  if (!e) return <Navigate to={saved ? `/exam/result/${mine}` : '/exam'} replace />
  const q = questionMap.get(e.ids[e.i])!, sel = e.answers[q.id] ?? [], has = (id: string) => (e.answers[id]?.length ?? 0) > 0 || !!e.texts[id]?.trim(), n = e.ids.filter(has).length, go = (i: number) => { patch((x) => ({ ...x, i })); window.scrollTo(0, 0) }
  return <div className="wrap stack"><div className="exam-bar"><div><b>{e.title}</b><div className="small muted num">已答 {n}/{e.ids.length}</div></div><div className="row"><span className={`timer num ${left < 300 ? 'low' : ''}`} role="timer" aria-label="剩餘時間">{clock(Math.ceil(left))}</span>{e.allowPause && !e.pausedAt && <button type="button" className="btn sm" onClick={() => patch((x) => pause(x))}>暫停</button>}<button type="button" className="btn sm pri" onClick={() => setAsk('submit')}>交卷</button></div></div>
    {e.pausedAt ? <div className="empty stack" style={{ textAlign: 'center' }}><h1>已暫停</h1><p>題目先收起來，時間不會走。</p><div><button type="button" className="btn pri" onClick={() => patch((x) => resume(x))}>繼續作答</button></div></div> : <>
      <div className="row between"><span className="row"><b className="num">第 {e.i + 1} 題</b><span className="tag">{isOpen(q) ? '非選' : q.type === 'multiple' ? '複選' : '單選'}</span>{e.kind === 'paper' && <span className="tag">{q.points} 分</span>}{e.kind === 'paper' && <span className="muted small">原題號 {q.no}</span>}</span><button type="button" className="btn sm" aria-pressed={e.flags.includes(q.id)} onClick={() => patch((x) => ({ ...x, flags: x.flags.includes(q.id) ? x.flags.filter((f) => f !== q.id) : [...x.flags, q.id] }))}>{e.flags.includes(q.id) ? '⚑ 已標記' : '⚐ 標記'}</button></div>
      <StemBlock q={q} hints={false} />
      {isOpen(q) ? <label><span className="sr">你的答案</span><textarea value={e.texts[q.id] ?? ''} maxLength={20000} onChange={(ev) => patch((x) => ({ ...x, texts: { ...x.texts, [q.id]: ev.target.value } }))} /></label> : <Options key={q.id} q={q} order={e.orders[q.id]} sel={sel} onSel={(v) => patch((x) => ({ ...x, answers: { ...x.answers, [q.id]: v } }))} />}
      <div className="qnav"><button type="button" className="btn" disabled={!e.i} onClick={() => go(e.i - 1)}>← 上一題</button>{e.i < e.ids.length - 1 ? <button type="button" className="btn pri" onClick={() => go(e.i + 1)}>下一題 →</button> : <button type="button" className="btn pri" onClick={() => setAsk('submit')}>檢查並交卷</button>}</div>
      <div className="dots" role="group" aria-label="題號">{e.ids.map((id, i) => <button type="button" key={id} aria-label={`第 ${i + 1} 題${has(id) ? '，已答' : '，未答'}${e.flags.includes(id) ? '，已標記' : ''}`} className={`${i === e.i ? 'cur' : ''} ${has(id) ? 'a' : ''} ${e.flags.includes(id) ? 'f' : ''}`} onClick={() => go(i)}>{i + 1}</button>)}</div>
      <button type="button" className="link small" onClick={() => setAsk('drop')}>放棄這次模考</button></>}
    {ask === 'submit' && <Dialog title="確定交卷？" ok="交卷並看結果" onOk={submitExam} onClose={() => setAsk('')}>{e.ids.length - n ? `還有 ${e.ids.length - n} 題沒作答。` : '全部都作答了。'}{e.flags.length ? `標記待看 ${e.flags.length} 題。` : ''}</Dialog>}
    {ask === 'drop' && <Dialog danger title="放棄這次模考？" ok="放棄，不留紀錄" onOk={() => update({ exam: null })} onClose={() => setAsk('')}>這次的作答會刪除，也不會計入錯題。</Dialog>}</div>
}
export function ExamResult() {
  const key = useParams().key, e = useStore((s) => s.examLog.find((x) => x.key === key)), start = useStart()
  if (!e) return <div className="wrap stack"><Head title="找不到這次模考" /><Link className="btn" to="/exam">回模擬考</Link></div>
  const s = scoreExam(e), miss = e.ids.filter((id) => { const q = questionMap.get(id)!; return !isOpen(q) && !isCorrect(q, e.answers[id] ?? []) }), by = new Map<string, [number, number]>()
  for (const id of e.ids) { const q = questionMap.get(id)!; if (isOpen(q) || q.disputed) continue; const a = by.get(q.topic) ?? [0, 0]; a[1]++; if (!miss.includes(id)) a[0]++; by.set(q.topic, a) }
  const self = (id: string, i: number) => setState((st) => ({ ...st, examLog: st.examLog.map((x) => (x.key !== e.key ? x : { ...x, self: { ...x.self, [id]: (x.self[id] ?? []).includes(i) ? x.self[id].filter((k) => k !== i) : [...(x.self[id] ?? []), i] } })) }))
  return <div className="wrap stack-lg"><Head title="模考結果">{e.title}・用時 {clock((e.finishedAt! - e.startedAt - e.pausedMs) / 1000)}</Head>
    <div className="two"><div className="panel"><p className="muted small">選擇題</p><p className="lead num">{s.got} / {s.full} 分</p><p className="small">答對 {s.right}/{s.count} 題{s.excluded > 0 && `；${s.excluded} 題答案有爭議，不計分`}</p></div>{s.essayFull > 0 && <div className="panel"><p className="muted small">非選題自評（另計，非官方）</p><p className="lead num">{s.essaySelf} / {s.essayFull} 分</p><p className="small">在下方逐題勾選得分點</p></div>}</div>
    <section><h2 style={{ marginBottom: 8 }}>各主題</h2>{[...by].map(([t, [r, n]]) => <div className="chart-row" key={t} style={{ gridTemplateColumns: '12em minmax(0,1fr) 5em' }}><span className="small">{topics[t as keyof typeof topics]}</span><div className="bar"><i style={{ width: `${(r / n) * 100}%` }} /></div><span className="num">{r}/{n}</span></div>)}</section>
    {miss.length > 0 && <button type="button" className="btn pri" onClick={() => start(miss, '模考錯題重練')}>重練 {miss.length} 題錯題與未答題</button>}
    <section><h2 style={{ marginBottom: 8 }}>逐題檢討</h2>{e.ids.map((id, i) => { const q = questionMap.get(id)!, sel = e.answers[id] ?? [], ok = isCorrect(q, sel); return <details className="fold" key={id}><summary><span className="num">{i + 1}</span><span className="grow">{q.summary || q.stem}</span><span className="small">{isOpen(q) ? (e.texts[id] ? '已作答' : '未作答') : q.disputed ? '不計分' : ok ? '✓' : sel.length ? '✕' : '未答'}</span></summary><div className="stack"><SourceBadge q={q} full /><StemBlock q={q} showZh />{isOpen(q) ? <><div className="panel prose">{e.texts[id] || '（沒有作答）'}</div>{q.rubric!.map((r, k) => <label className="check" key={r.text}><input type="checkbox" checked={(e.self[id] ?? []).includes(k)} onChange={() => self(id, k)} /><span className="grow">{r.text}</span><b className="num">{r.pts} 分</b></label>)}<div className="note"><b>參考範文（非官方）</b><p className="prose">{q.full}</p></div></> : <><Options q={q} order={e.orders[id]} sel={sel} done /><Explain q={q} sel={sel} /></>}<p className="small muted">{q.kind === 'past' ? questionLabel(q) : '自編變化題'}</p></div></details> })}</section>
    <Link className="btn" to="/exam">回模擬考</Link></div>
}
