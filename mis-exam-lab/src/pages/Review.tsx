import { useState } from 'react'
import { Link } from 'react-router'
import { CONF, REASONS } from '../components/QuestionCard'
import { useStart } from '../components/start'
import { Head, SaveText, Segmented } from '../components/ui'
import { concepts, conceptMap, questionLabel, questionMap } from '../lib/content'
import { dayKey, diffDays } from '../lib/date'
import { LEVEL_NAME, masteryOf, MASTERY_TEXT } from '../lib/mastery'
import { errorBook, pickForConcept, reviewSet } from '../lib/pick'
import { INTERVALS } from '../lib/srs'
import { dueConcepts, getState, useStore } from '../lib/store'

type Tab = 'due' | 'open' | 'often' | 'recent' | 'shaky' | 'mark' | 'mastery'
export function Review() {
  const s = useStore((x) => x), start = useStart(), [tab, setTab] = useState<Tab>('due'), [why, setWhy] = useState('')
  const today = dayKey(), due = dueConcepts(s), book = errorBook(s.attempts), wrong = book.filter((e) => e.wrong > 0)
  const lists: Record<Exclude<Tab, 'due' | 'mastery'>, string[]> = {
    open: wrong.filter((e) => !e.last.ok).map((e) => e.q), often: [...wrong].sort((a, b) => b.wrong - a.wrong || b.lastWrong - a.lastWrong).map((e) => e.q), recent: [...wrong].sort((a, b) => b.lastWrong - a.lastWrong).map((e) => e.q),
    shaky: book.filter((e) => e.last.ok && e.last.conf !== 'sure').map((e) => e.q), mark: [...new Set([...s.flags, ...s.bookmarks])],
  }
  const E = new Map(book.map((e) => [e.q, e])), ids = tab === 'due' || tab === 'mastery' ? [] : lists[tab].filter((id) => questionMap.has(id) && (!why || E.get(id)?.reason === why))
  const variants = () => { const u = new Set<string>(ids); return [...new Set(ids.map((id) => questionMap.get(id)!.concepts[0]))].map((c) => { const q = pickForConcept(c, getState().attempts, u); if (q) u.add(q.id); return q?.id }).filter(Boolean) as string[] }
  const md = () => `# 錯題與複習清單（${today}）\n\n${wrong.map((e) => { const q = questionMap.get(e.q)!; return `## ${questionLabel(q)}\n\n- 觀念：${q.concepts.map((c) => conceptMap.get(c)!.zh).join('、')}\n- 題目：${q.stem ?? q.summary}\n- 正解：${q.options.filter((o) => q.answerIds.includes(o.id)).map((o) => o.text ?? o.why).join('；')}（${q.answerSource}）\n- 考點：${q.key}\n- 錯 ${e.wrong} 次／共 ${e.tries} 次；最近一次${e.last.ok ? '答對' : '答錯'}${e.reason ? `；錯因：${e.reason}` : ''}\n` }).join('\n') || '目前沒有錯題。'}\n\n## 複習排程\n\n${Object.entries(s.srs).map(([c, v]) => `- ${conceptMap.get(c)?.zh}：${v.due}`).join('\n') || '沒有排程。'}\n`
  const json = () => JSON.stringify({ exportedAt: new Date().toISOString(), errors: wrong.map((e) => ({ questionId: e.q, wrong: e.wrong, tries: e.tries, lastCorrect: e.last.ok, reason: e.reason ?? null })), schedule: s.srs }, null, 2)
  const scored = concepts.map((c) => ({ c, m: masteryOf(c.id, s.attempts, !!s.read[c.id]) })).filter((x) => x.m.score != null).sort((a, b) => a.m.score! - b.m.score!), essays = Object.entries(s.drafts).filter(([id, d]) => d.submitted && questionMap.has(id))
  return <div className="wrap stack-lg"><Head title="錯題與複習">到期時會換同觀念的另一題，確認你是懂觀念，不是記得答案。</Head>
    <Segmented<Tab> label="清單" value={tab} onChange={setTab} options={[['due', `今日到期 ${due.length}`], ['open', `未修正 ${lists.open.length}`], ['often', '最常錯'], ['recent', '最近錯'], ['shaky', `猜對／不確定 ${lists.shaky.length}`], ['mark', '標記與收藏'], ['mastery', '掌握度']]} />
    {tab === 'due' && <section className="stack">{due.length ? <><button type="button" className="btn pri" onClick={() => start(reviewSet(due, getState()), '今日到期複習', 'review')}>開始複習 {due.length} 個觀念</button><ul className="list">{due.map((c) => <li key={c}><Link className="line" to={`/concept/${c}`}><span>{conceptMap.get(c)?.zh}</span><span className="small muted">{diffDays(s.srs[c].due, today) > 0 ? `逾期 ${diffDays(s.srs[c].due, today)} 天` : '今天到期'}・目前間隔 {INTERVALS[s.srs[c].stage]} 天</span></Link></li>)}</ul></> : <div className="empty"><p>{s.attempts.length ? '今天沒有到期的複習，做得好。' : '還沒有作答紀錄。做幾題之後，答錯與不確定的觀念會自動出現在這裡。'}</p><Link to="/practice">去練幾題</Link></div>}
      {Object.keys(s.srs).length > due.length && <div><h2>接下來</h2><ul className="list">{Object.entries(s.srs).filter(([, v]) => v.due > today).sort((a, b) => a[1].due.localeCompare(b[1].due)).map(([c, v]) => <li key={c}><Link className="line" to={`/concept/${c}`}><span>{conceptMap.get(c)?.zh}</span><span className="small muted num">{v.due}</span></Link></li>)}</ul></div>}
      <details><summary className="small">複習怎麼排？</summary><p className="small muted">答錯：當天再練 → 隔天 → 3 天 → 7 天 → 14 天。猜對或不確定：隔天再考。連續兩次在不同題目上「懂且答對」才會延長間隔。所有日期都會排在考試之前，過期的會保留。</p></details></section>}
    {tab === 'mastery' && <section className="stack"><p className="muted small">{MASTERY_TEXT}</p>{scored.length ? <ul className="list">{scored.map(({ c, m }) => <li key={c.id}><Link className="line" to={`/concept/${c.id}`}><span>{c.zh}</span><span className="small">{LEVEL_NAME[m.level]}　<b className="num">{Math.round(m.score! * 100)}%</b>（{m.distinct} 題）</span></Link></li>)}</ul> : <p className="empty">全部都是「未評估」。作答後才會計算。</p>}<h2>申論自評（另計）</h2>{essays.length ? <ul className="list">{essays.map(([id, d]) => { const q = questionMap.get(id)!; return <li key={id}><Link className="line" to={`/essay/${id}`}><span>{q.summary || q.stem}</span><b className="num">{d.checked.reduce((a, i) => a + (q.rubric![i]?.pts ?? 0), 0)}/{q.points}</b></Link></li> })}</ul> : <p className="empty">還沒有自評過的申論。</p>}</section>}
    {tab !== 'due' && tab !== 'mastery' && <section className="stack">{tab !== 'mark' && <div className="chips" role="group" aria-label="依錯因篩選">{REASONS.map((r) => <button type="button" className="chip" key={r} aria-pressed={why === r} onClick={() => setWhy(why === r ? '' : r)}>{r}</button>)}</div>}
      {ids.length ? <><div className="row"><button type="button" className="btn pri" onClick={() => start(ids, '錯題重做')}>重做這 {ids.length} 題</button><button type="button" className="btn" onClick={() => start(variants(), '同觀念變化題')}>改練同觀念變化題</button></div><ul className="list">{ids.map((id) => { const q = questionMap.get(id)!, e = E.get(id), open = !q.options.length; const body = <><span className="grow">{q.summary || q.stem}<br /><span className="small muted">{questionLabel(q)}・{conceptMap.get(q.concepts[0])!.zh}</span></span><span className="small muted" style={{ textAlign: 'right' }}>{e ? <>錯 {e.wrong}/{e.tries}<br />{e.last.ok ? `最近答對（${CONF[e.last.conf]}）` : e.reason ?? '待修正'}</> : '未作答'}</span></>; return <li key={id}>{open ? <Link className="line" to={`/essay/${id}`}>{body}</Link> : <button type="button" className="line" onClick={() => start(ids, '錯題重做', 'practice', ids.filter((x) => questionMap.get(x)!.options.length).indexOf(id))}>{body}</button>}</li> })}</ul></> : <p className="empty">{why ? `沒有標為「${why}」的題目。` : '這個清單目前是空的。'}</p>}</section>}
    <section className="csec stack"><h2>匯出</h2><div className="row"><SaveText name={`mis-review-${today}.md`} text={md} label=" Markdown" /><SaveText name={`mis-review-${today}.json`} text={json} label=" JSON" /></div></section></div>
}
