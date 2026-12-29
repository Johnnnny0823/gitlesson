import { useState } from 'react'
import { Link } from 'react-router'
import { SourceBadge } from '../components/QuestionCard'
import { useStart } from '../components/start'
import { Segmented } from '../components/ui'
import { conceptMap, isOpen, MODE_NAME, MODE_PROGRAM, pastOf, PROGRAM_NAME, questionLabel, topicStats, yearsSeen, concepts } from '../lib/content'
import { dayKey, diffDays } from '../lib/date'
import { conceptSet, reviewSet } from '../lib/pick'
import { todayPlan } from '../lib/plan'
import { dueConcepts, examDate, getState, setMode, toggleDone, useStore } from '../lib/store'

export function Home() {
  const s = useStore((x) => x), start = useStart(), today = dayKey(), t = todayPlan(s, today)
  const due = dueConcepts(s), paper = t.phase === 'after' ? 'nsysu-mis' : MODE_PROGRAM[s.mode], left = diffDays(today, examDate(s)), done = s.done[today] ?? []
  const main = t.main.filter((c) => conceptMap.has(c)), unread = main.find((c) => !s.read[c]) ?? main[0], readN = main.filter((c) => s.read[c]).length
  const must = main.flatMap((c) => conceptMap.get(c)!.must.slice(0, 1).map((m) => ({ c, m }))).slice(0, 5)
  const practice = () => start(conceptSet(main, getState(), 10), `今日應用題：${t.title}`)
  const review = () => start(reviewSet(due, getState()), '今日到期複習', 'review')
  const tasks = [
    { k: 'main', min: 55, t: `教材：${t.title}`, d: main.map((c) => conceptMap.get(c)!.zh).join('、'), a: <Link className="btn sm" to={`/concept/${unread}`}>{readN ? `繼續（已讀 ${readN}/${main.length}）` : '開始讀'}</Link> },
    { k: 'apply', min: 30, t: t.paperYear ? `應用：${PROGRAM_NAME[paper]} ${t.paperYear} 年考古題` : '應用：今日概念 10 題', d: t.paperYear ? '先做選擇，再挑一題申論寫骨架。' : '答錯會自動排進複習。', a: t.paperYear ? <Link className="btn sm" to={`/papers?program=${paper}&year=${t.paperYear}`}>打開考卷</Link> : <button type="button" className="btn sm" onClick={practice}>開始練</button> },
    { k: 'recall', min: 15, t: '主動回憶', d: due.length ? `${due.length} 個到期概念，換一題再考。` : '沒有到期題目，改看今日概念的 30 秒版。', a: due.length ? <button type="button" className="btn sm" onClick={review}>開始複習</button> : <Link className="btn sm" to="/speed/15">30 秒回想</Link> },
    { k: 'mgmt', min: 20, t: '傳統管理學', d: t.mgmt.map((c) => conceptMap.get(c)?.zh).filter(Boolean).join('、') || '本階段以中山 MIS 重點為主，可改讀弱點。', a: <Link className="btn sm" to={t.mgmt.length ? `/concept/${t.mgmt.find((c) => !s.read[c]) ?? t.mgmt[0]}` : '/review'}>開始讀</Link> },
  ]
  return <div className="wrap wide stack-lg">
    <Segmented label="考試模式" value={s.mode} options={Object.entries(MODE_NAME) as ['med' | 'ccu' | 'nsysu', string][]} onChange={setMode} />
    <header className="hero"><div><p className="muted">{t.phase === 'round1' ? `第一輪・第 ${t.day} 天／共 15 天` : t.phase === 'before' ? `計畫 ${-t.day} 天後開始` : `第 ${t.day} 天`}</p><h1>今天讀：{t.title}</h1><p className="muted" style={{ marginTop: 6 }}>{MODE_NOTE[s.mode]}</p></div>
      <div className="count">{left > 0 ? <><b className="num">{left}</b> 天<div className="small muted">距離 {examDate(s).replaceAll('-', '/')}{s.mode === 'ccu' ? '（沿用醫資所日期，可在設定修改）' : ''}</div></> : <div>{left === 0 ? '今天考試，先看考前總整理。' : '這場考試已結束。'}</div>}</div></header>
    <section aria-label="接下來三件事"><div className="next">
      <Link to={`/concept/${unread}`}><b>{conceptMap.get(unread)!.zh}</b><span>{readN ? '繼續今日教材' : '開始今日教材'} →</span></Link>
      <button type="button" onClick={practice}><b>練今日 10 題</b><span>{t.title}</span></button>
      {due.length ? <button type="button" onClick={review}><b>{due.length} 項到期複習</b><span>換一題確認是不是真的懂</span></button> : s.session && s.session.ids.some((id) => !s.session!.answers[id]?.done) ? <Link to="/practice/run"><b>接續上次練習</b><span>{s.session.title}</span></Link> : s.attempts.length ? <Link to="/exam"><b>來一場小模考</b><span>依{MODE_NAME[s.mode]}配分抽題</span></Link> : <Link to="/diagnostic"><b>20 題診斷</b><span>可略過，隨時都能做</span></Link>}
    </div>{s.last && <p className="small" style={{ marginTop: 10 }}>上次看到：<Link to={s.last.path}>{s.last.label}</Link></p>}</section>
    <section><div className="sec-title"><h2>今日 120 分鐘</h2><span className="muted small">已完成 {tasks.filter((x) => done.includes(x.k)).reduce((a, x) => a + x.min, 0)} 分鐘</span></div>
      {tasks.map((x) => <div className={`today ${done.includes(x.k) ? 'done' : ''}`} key={x.k}><div className="min num">{x.min}<small> 分</small></div><input type="checkbox" aria-label={`完成：${x.t}`} checked={done.includes(x.k)} onChange={() => toggleDone(x.k)} /><div className="row between"><div className="grow" style={{ minWidth: 200 }}><b>{x.t}</b><div className="small muted">{x.d}</div></div>{x.a}</div></div>)}</section>
    <section><h2 style={{ marginBottom: 10 }}>今天一定要背起來</h2><ul>{must.map((x) => <li key={x.c}><Link to={`/concept/${x.c}`}>{conceptMap.get(x.c)!.zh}</Link>：{x.m}</li>)}</ul></section>
    <Frequency key={s.mode} mode={s.mode} />
  </div>
}
const MODE_NOTE = {
  med: '近兩年明顯偏 MIS，但 111、113 年以傳統管理為主。建議閱讀時間：MIS 約 80%、傳統管理約 20%（不是考試配分）。',
  ccu: '以中正資管所甲組 111–115 年 MIS 原卷為核心練習。', nsysu: '中山 MIS 的考題分布不同，以中山自己的 111–115 年原卷統計與練習。',
}
const YEARS = [111, 112, 113, 114, 115]
export function Frequency({ mode }: { mode: keyof typeof MODE_NAME }) {
  const [open, setOpen] = useState<string | null>(null), start = useStart(), program = MODE_PROGRAM[mode], stats = topicStats[program], items = pastOf(program)
  const max = stats[0].points, st = stats.find((x) => x.topic === open), mgmt = YEARS.map((y) => items.filter((q) => q.year === y && q.topic === 'mgmt').reduce((a, q) => a + q.points!, 0))
  return <section><div className="sec-title"><h2>歷年考什麼</h2><span className="tag ok">{MODE_NAME[mode]} 原卷 {new Set(items.map((q) => q.year)).size}／5</span></div>
    <p className="muted">由 {items.length} 個小題逐題加總，共 {items.reduce((a, q) => a + q.points!, 0)} 分。代表過去，不是明年的出題機率。點主題看題號。</p>
    {mode === 'med' && <div className="note" style={{ margin: '10px 0' }}><b>傳統管理學每年差很多</b><p>各年占分：{YEARS.map((y, i) => `${y} 年 ${mgmt[i]} 分`).join('、')}。近兩年偏 MIS，但出題老師可能更換，傳統管理的基本理論仍要準備。</p></div>}
    {stats.map((r) => <div key={r.topic}><button type="button" className="freq" aria-expanded={open === r.topic} onClick={() => setOpen(open === r.topic ? null : r.topic)}><span>{r.name}<span className="years" aria-label={`出現於 ${r.years.join('、')} 年`}>{YEARS.map((y) => <i key={y} className={r.years.includes(y) ? 'on' : ''} aria-hidden="true">{y}</i>)}</span></span><span className="track"><i style={{ width: `${(r.points / max) * 100}%` }} /></span><span className="v num">{r.points} 分<br /><span className="small muted">{(r.points / 5).toFixed(1)}%</span></span></button>
      {open === r.topic && st && <div className="panel stack" style={{ margin: '10px 0' }}><ul className="list">{st.items.map((q) => <li key={q.id}>{isOpen(q) ? <Link className="line" to={`/essay/${q.id}`}><span>{q.summary}</span><SourceBadge q={q} /></Link> : <button type="button" className="line" onClick={() => start([q.id], questionLabel(q))}><span>{q.summary}</span><SourceBadge q={q} /></button>}</li>)}</ul>{st.items.some((q) => !isOpen(q)) && <button type="button" className="btn pri" onClick={() => start(st.items.map((q) => q.id), `${MODE_NAME[mode]}真題：${st.name}`)}>連續練這個主題的選擇題</button>}</div>}</div>)}
    <p className="small muted" style={{ marginTop: 10 }}>出現年度最多的概念：{concepts.filter((c) => yearsSeen(c.id, program) >= 3).map((c, i) => <span key={c.id}>{i > 0 && '、'}<Link to={`/concept/${c.id}`}>{c.zh}</Link></span>)}</p></section>
}
