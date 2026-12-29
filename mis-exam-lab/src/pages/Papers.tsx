import { Link, useSearchParams } from 'react-router'
import { SourceBadge } from '../components/QuestionCard'
import { useStart } from '../components/start'
import { Head, Segmented } from '../components/ui'
import { byPaper, chapters, conceptMap, hasOriginals, isOpen, paperLabel, papers, past, programs, questionLabel, topics } from '../lib/content'
import { errorBook } from '../lib/pick'
import { shuffle } from '../lib/shuffle'
import { useStore } from '../lib/store'

export function Papers() {
  const [sp, setSp] = useSearchParams(), start = useStart(), attempts = useStore((s) => s.attempts), marks = useStore((s) => s.bookmarks), drafts = useStore((s) => s.drafts)
  const g = (k: string) => sp.get(k) ?? '', set = (k: string, v: string) => setSp((p) => { if (v) p.set(k, v); else p.delete(k); return p }, { replace: true })
  const program = g('program') || 'ccu-mis', prog = programs[program], own = papers.filter((p) => p.program === program), book = new Map(errorBook(attempts).map((e) => [e.q, e]))
  const list = past.filter((q) => own.some((p) => p.id === q.paperId) && (!g('year') || q.year === Number(g('year'))) && (!g('type') || (g('type') === 'essay' ? isOpen(q) : !isOpen(q))) && (!g('topic') || q.topic === g('topic')) && (!g('ch') || q.concepts.some((c) => conceptMap.get(c)!.ch === Number(g('ch')))) && (!g('pts') || (g('pts') === '3' ? q.points === 3 : g('pts') === 'mid' ? q.points! > 3 && q.points! < 10 : q.points! >= 10))
    && (!g('st') || (g('st') === 'mark' ? marks.includes(q.id) : g('st') === 'new' ? !book.has(q.id) && !drafts[q.id] : g('st') === 'wrong' ? book.has(q.id) && !book.get(q.id)!.last.ok : book.get(q.id)?.last.ok || drafts[q.id]?.submitted)))
  const choice = list.filter((q) => !isOpen(q)), missing = own.filter((p) => p.status === 'missing')
  const state = (id: string) => { const b = book.get(id); return b ? (b.last.ok ? '✓ 答對' : '✕ 待修正') : drafts[id]?.submitted ? '✓ 已自評' : drafts[id]?.text ? '有草稿' : '未作答' }
  return <div className="wrap wide stack-lg"><Head title="考古題">依原卷順序瀏覽，或篩選後連續練習。所有答案都是非官方參考解答。</Head>
    <Segmented label="考科" value={program} onChange={(v) => setSp(v === 'ccu-mis' ? {} : { program: v }, { replace: true })} options={[['ccu-mis', '中正資管 MIS'], ['ccu-med', '中正醫資 管理學'], ['nsysu-mis', '中山資管 MIS']]} />
    {missing.length > 0 ? <section className="stack"><div className="note warn"><b>{prog.school} {prog.program}「{prog.subject}」尚未取得原卷：{own.length - missing.length}／{own.length}</b><p>本站不會用其他系所的題目代替，也不杜撰題目。可從官方入口下載後，依 README 的步驟加入。</p></div><ul className="list">{missing.map((p) => <li key={p.id}><a className="line" href={p.url} target="_blank" rel="noreferrer"><span>{paperLabel(p.id)}　{prog.subject}</span><span className="small">前往官方入口 ↗</span></a></li>)}</ul></section> : <>
      {!hasOriginals && <div className="note warn"><b>這是公開版，沒有附原題文字</b><p>仍可看題意摘要、頁碼、解析與申論範文；選擇題作答需要私有題文檔。</p></div>}
      <section aria-label="整份卷" className="chips">{own.map((p) => { const qs = byPaper.get(p.id)!; return <button type="button" key={p.id} className="chip" aria-pressed={g('year') === String(p.year)} onClick={() => set('year', g('year') === String(p.year) ? '' : String(p.year))}>{p.year} 年（{qs.length} 小題{p.mc ? `，選擇 ${p.mc} 分` : '，全申論'}）</button> })}</section>
      <div className="row"><Sel l="題型" v={g('type')} f={(v) => set('type', v)} o={[['choice', '選擇'], ['essay', '非選']]} /><Sel l="主題" v={g('topic')} f={(v) => set('topic', v)} o={Object.entries(topics).filter(([k]) => k !== 'mgmt')} /><Sel l="章節" v={g('ch')} f={(v) => set('ch', v)} o={chapters.map((c) => [String(c.n), `第 ${c.n} 章`])} /><Sel l="配分" v={g('pts')} f={(v) => set('pts', v)} o={[['3', '3 分'], ['mid', '5–9 分'], ['big', '10 分以上']]} /><Sel l="練習狀態" v={g('st')} f={(v) => set('st', v)} o={[['new', '未作答'], ['wrong', '待修正'], ['ok', '已答對／已自評'], ['mark', '已收藏']]} /></div>
      <div className="row between"><span role="status">{list.length} 小題，共 {list.reduce((a, q) => a + q.points!, 0)} 分</span><div className="row"><button type="button" className="btn pri" disabled={!choice.some((q) => q.available)} onClick={() => start(choice.map((q) => q.id), g('year') ? `中正資管 MIS ${g('year')} 選擇題` : '歷年真題練習')}>依序練 {choice.length} 題選擇</button><button type="button" className="btn" disabled={!choice.some((q) => q.available)} onClick={() => start(shuffle(choice.map((q) => q.id)), '歷年真題混合')}>打散練習</button></div></div>
      {list.length ? <ul className="list">{list.map((q) => { const body = <><span className="grow"><span className="small muted num">{q.year}・{q.no}</span>　{q.summary}<br /><span className="small muted">{q.concepts.map((c) => conceptMap.get(c)!.zh).join('、')}・PDF 第 {q.pdfPage} 頁</span></span><span style={{ textAlign: 'right' }}><SourceBadge q={q} /><span className="small muted">{state(q.id)}</span></span></>; return <li key={q.id}>{isOpen(q) || !q.available ? <Link className="line" to={isOpen(q) ? `/essay/${q.id}` : `/concept/${q.concepts[0]}`}>{body}</Link> : <button type="button" className="line" onClick={() => start(choice.map((x) => x.id), g('year') ? `中正資管 MIS ${g('year')} 選擇題` : `從${questionLabel(q)}開始`, 'practice', choice.indexOf(q))}>{body}</button>}</li> })}</ul> : <p className="empty">沒有符合的題目。放寬一個篩選條件試試。</p>}</>}
  </div>
}
export const Sel = ({ l, v, f, o }: { l: string; v: string; f: (v: string) => void; o: [string, string][] }) => <label className="field">{l}<select value={v} onChange={(e) => f(e.target.value)}><option value="">全部</option>{o.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
