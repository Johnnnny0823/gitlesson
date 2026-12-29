import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { SourceBadge, StemBlock } from '../components/QuestionCard'
import { Head, SaveText, Segmented } from '../components/ui'
import { conceptMap, isOpen, MODE_PROGRAM, pastOf, PROGRAM_OPTIONS, questionLabel, questionMap, questions } from '../lib/content'
import { clock } from '../lib/date'
import { hitRubric } from '../lib/grading'
import { getState, setLast, setState, useStore, type State } from '../lib/store'
import type { Question } from '../lib/types'

type Draft = State['drafts'][string]
const BLANK: Draft = { text: '', checked: [], secs: 0, hint: 0, at: 0, submitted: false }
const patch = (id: string, p: Partial<Draft>) => setState((s) => ({ ...s, drafts: { ...s.drafts, [id]: { ...(s.drafts[id] ?? BLANK), ...p, at: Date.now() } } }))
const score = (q: Question, d: Draft) => d.checked.reduce((a, i) => a + (q.rubric![i]?.pts ?? 0), 0)

export function EssayList() {
  const drafts = useStore((s) => s.drafts), mode = useStore((s) => s.mode), [f, setF] = useState<'past' | 'variant'>('past'), [program, setProgram] = useState<string>(MODE_PROGRAM[mode]), list = (f === 'past' ? pastOf(program) : questions.filter((q) => q.kind === f)).filter(isOpen)
  return <div className="wrap stack-lg"><Head title="申論工作室">先自己寫，再一層一層打開提示，最後對照得分點。評分由你自己勾選，不是官方成績。</Head>
    <details><summary>不同配分怎麼寫？</summary><div className="stack"><dl className="kv"><dt>3–5 分</dt><dd>定義＋關鍵詞＋一個例子。約 4–5 行。</dd><dt>8–10 分</dt><dd>先直接回答，再用 3–4 個面向說明，最後給結論或例子。</dd><dt>15–25 分</dt><dd>拆題意 → 架構 → 逐點論述 → 具體例子 → 風險與改善 → 結語。</dd><dt>通用思路</dt><dd>定義 → 原理 → 企業價值 → 例子 → 風險與治理。題目只問其中一段時，不要硬套。</dd><dt>例子要具體</dt><dd>原本什麼問題、採取什麼措施、怎麼改善、用什麼指標驗證、有什麼限制。</dd></dl></div></details>
    <Segmented label="來源" value={f} onChange={setF} options={[['past', `歷年非選（${questions.filter((q) => isOpen(q) && q.kind === 'past').length}）`], ['variant', `自編申論（${questions.filter((q) => isOpen(q) && q.kind === 'variant').length}）`]]} />
    {f === 'past' && <Segmented label="考科" value={program} onChange={setProgram} options={PROGRAM_OPTIONS} />}
    <ul className="list">{list.map((q) => { const d = drafts[q.id]; return <li key={q.id}><Link className="line" to={`/essay/${q.id}`}><span className="grow">{q.summary || q.stem}<br /><span className="small muted">{q.concepts.map((c) => conceptMap.get(c)!.zh).join('、')}</span></span><span style={{ textAlign: 'right' }}><SourceBadge q={q} /><span className="small muted">{d?.submitted ? `自評 ${score(q, d)}/${q.points}` : d?.text ? '有草稿' : '還沒寫'}</span></span></Link></li> })}</ul></div>
}
export function Essay() { const q = questionMap.get(useParams().id ?? ''); return q && isOpen(q) ? <Studio key={q.id} q={q} /> : <div className="wrap stack"><Head title="找不到這題" /><Link className="btn" to="/essay">回申論列表</Link></div> }

function Studio({ q }: { q: Question }) {
  const d = useStore((s) => s.drafts[q.id]) ?? BLANK, [run, setRun] = useState(false), [zh, setZh] = useState(false)
  const title = q.kind === 'past' ? questionLabel(q) : '自編申論'
  useEffect(() => { setLast(`/essay/${q.id}`, `申論：${q.summary || title}`) }, [q, title])
  useEffect(() => { if (!run) return; const t = setInterval(() => patch(q.id, { secs: (getState().drafts[q.id]?.secs ?? 0) + 1 }), 1000); return () => clearInterval(t) }, [run, q.id])
  const hits = hitRubric(q, d.text), goal = Math.max(5, Math.round(q.points!)), HINT = ['看答題架構', '看得分詞', '看短答版', '看完整範文']
  const note = () => `# ${title}\n\n${q.stem ?? q.summary}\n\n配分：${q.points} 分　用時：${clock(d.secs)}　自評：${score(q, d)}/${q.points}（非官方）\n\n## 我的作答\n\n${d.text || '（尚未作答）'}\n\n## 得分點\n\n${q.rubric!.map((r, i) => `- [${d.checked.includes(i) ? 'x' : ' '}] ${r.text}（${r.pts} 分）`).join('\n')}\n\n## 參考範文（非官方）\n\n${q.full}\n`
  return <div className="wrap stack-lg"><div><p className="small"><Link to="/essay">申論工作室</Link></p><Head title={q.kind === 'past' ? q.summary : title} /><SourceBadge q={q} full /></div>
    <StemBlock q={q} showZh={zh} setShowZh={setZh} />
    <section className="stack"><div className="row between"><div className="row"><span className="timer num" role="timer" aria-label="已用時間">{clock(d.secs)}</span><button type="button" className="btn sm" onClick={() => setRun(!run)}>{run ? '暫停計時' : '開始計時'}</button><span className="small muted">建議約 {goal} 分鐘（以每分一分鐘估算）</span></div><span className="small muted num">{d.text.length} 字{d.at ? '・已自動儲存' : ''}</span></div>
      <label><span className="sr">你的答案</span><textarea value={d.text} maxLength={20000} onChange={(e) => patch(q.id, { text: e.target.value })} placeholder="先直接回答問題，再展開。寫不出來時，先列三個關鍵詞。" /></label></section>
    <section className="stack"><h2>逐層提示</h2><div className="row">{HINT.map((h, i) => <button type="button" className="btn sm" key={h} disabled={i > d.hint} aria-pressed={d.hint > i} onClick={() => patch(q.id, { hint: d.hint > i ? i : i + 1 })}>{i + 1}. {d.hint > i ? h.replace('看', '收起') : h}</button>)}</div>
      {d.hint > 0 && <div><h3>答題架構</h3><ol>{q.bone!.map((b) => <li key={b}>{b}</li>)}</ol></div>}{d.hint > 1 && <div><h3>得分詞</h3><p>{q.rubric!.flatMap((r) => r.syn).join('、')}</p></div>}{d.hint > 2 && <div className="note"><b>短答版</b><p>{q.short}</p></div>}{d.hint > 3 && <div><h3>完整範文（非官方）</h3><p className="prose">{q.full}</p></div>}</section>
    <section className="stack"><h2>對照得分點</h2>{!d.submitted ? <><p className="muted">寫完後再打開。打開後仍可回去修改重寫。</p><button type="button" className="btn pri" disabled={!d.text.trim()} onClick={() => { setRun(false); patch(q.id, { submitted: true }) }}>寫好了，自己評分</button></> : <><p className="muted">關鍵詞只提醒你「文中提到了」，不代表寫對。請自己判斷每一點有沒有說清楚。</p>{q.rubric!.map((r, i) => <label className="check" key={r.text}><input type="checkbox" checked={d.checked.includes(i)} onChange={() => patch(q.id, { checked: d.checked.includes(i) ? d.checked.filter((x) => x !== i) : [...d.checked, i] })} /><span className="grow">{r.text}<br /><span className="small muted">可接受說法：{r.syn.join('、')}{hits[i] ? '・文中有提到' : ''}</span></span><b className="num">{r.pts} 分</b></label>)}<p className="lead" role="status">自評 {score(q, d)} / {q.points} 分</p><div className="row"><button type="button" className="btn" onClick={() => patch(q.id, { hint: 4 })}>對照完整範文</button><button type="button" className="btn" onClick={() => patch(q.id, { submitted: false, checked: [], hint: 0 })}>收起評分，繼續改寫</button></div></>}</section>
    <section className="csec stack"><p>補課：{q.concepts.map((c, i) => <span key={c}>{i > 0 && '、'}<Link to={`/concept/${c}`}>{conceptMap.get(c)!.zh}</Link></span>)}</p>{q.disputeNote && <p className="note warn">{q.disputeNote}</p>}<p className="small muted">{q.answerSource}。官方未公布答案；評分點與範文由 AI 編寫，未經人工複核。</p><SaveText name={`${q.id}.md`} text={note} label="作答與範文" /></section></div>
}
