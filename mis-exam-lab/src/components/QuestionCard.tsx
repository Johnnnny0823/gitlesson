import { useState } from 'react'
import { Link } from 'react-router'
import { conceptMap, conceptQuestions, isOpen, papers, questionLabel, questionMap, TYPE_NAME } from '../lib/content'
import { isCorrect } from '../lib/grading'
import { termsIn } from '../lib/search'
import { setReason, toggleIn, useStore } from '../lib/store'
import type { Confidence, Question } from '../lib/types'
import { useDrawer } from './drawer-context'
import { Rich, Stem } from './ui'

export const CONF: Record<Confidence, string> = { sure: '我懂', unsure: '不確定', guess: '用猜的' }
export const REASONS = ['不懂術語', '容易混淆', '讀錯題意', '不會應用', '粗心或猜測']

export function SourceBadge({ q, full }: { q: Question; full?: boolean }) {
  const p = q.paperId ? papers.find((x) => x.id === q.paperId) : null
  return <span className="row" style={{ gap: 6 }}>
    <span className={`tag ${q.kind === 'past' ? 'past' : 'own'}`}>{q.kind === 'past' ? questionLabel(q) : '自編變化題'}</span>
    <span className="tag">{TYPE_NAME[q.type]}</span>{q.points && <span className="tag">{q.points} 分</span>}<span className="tag" title={q.levelWhy}>難度 {q.level}</span>
    {q.disputed && <span className="tag bad">答案有爭議</span>}
    {full && p && <span className="small muted">PDF 第 {q.pdfPage} 頁（卷面第 {q.page} 頁）・<a href={p.url} target="_blank" rel="noreferrer">官方試題入口</a></span>}
  </span>
}
/** 共用題幹；hints=false 時（模考）不顯示名詞提示與翻譯 */
export function StemBlock({ q, hints = true, showZh, setShowZh }: { q: Question; hints?: boolean; showZh?: boolean; setShowZh?: (v: boolean) => void }) {
  const { open } = useDrawer()
  if (!q.stem) return <div className="note warn"><b>這份公開版沒有附上原題文字</b><p>題意摘要：{q.summary}。請用 PDF 第 {q.pdfPage} 頁對照原卷，或匯入私有題文檔後重新建置。</p></div>
  const terms = hints ? termsIn([q.stem, q.zh, ...q.options.flatMap((o) => [o.text, o.zh])]).slice(0, 10) : []
  return <div className="stack">
    <div className={`q-stem ${q.lang === 'en' ? 'en' : ''}`} lang={q.lang === 'en' ? 'en' : 'zh-Hant'}><Stem text={q.stem} /></div>
    {hints && q.zh && <div><button type="button" className="link" aria-expanded={!!showZh} onClick={() => setShowZh?.(!showZh)}>{showZh ? '收起翻譯' : '看繁中翻譯'}</button>{showZh && <p className="zh"><Stem text={q.zh} /></p>}</div>}
    {terms.length > 0 && <details><summary className="small">題目裡有看不懂的詞？（{terms.length}）</summary><div className="chips">{terms.map((t) => <button type="button" className="chip" key={t.entry.key} onClick={() => open(t.entry.key)}>{t.text}</button>)}</div></details>}
  </div>
}
export function Options({ q, order, sel, onSel, done, showZh }: { q: Question; order: string[]; sel: string[]; onSel?: (s: string[]) => void; done?: boolean; showZh?: boolean }) {
  const multi = q.type === 'multiple'
  return <fieldset className="opts"><legend className="sr">{multi ? '選項（複選）' : '選項'}</legend>{order.map((id, i) => {
    const o = q.options.find((x) => x.id === id)!, on = sel.includes(id), right = q.answerIds.includes(id)
    return <label key={id} className={`opt ${on ? 'sel' : ''} ${done ? 'done' : ''} ${done && right ? 'right' : ''} ${done && on && !right ? 'wrong' : ''}`}>
      <input type={multi ? 'checkbox' : 'radio'} name={`o-${q.id}`} checked={on} disabled={done} onChange={() => onSel?.(multi ? (on ? sel.filter((x) => x !== id) : [...sel, id]) : [id])} />
      <span className="l">{String.fromCharCode(65 + i)}</span>
      <span className="grow"><span className={q.lang === 'en' ? 'en' : ''}>{o.text ?? '（原題選項未附）'}</span>{(showZh || done) && o.zh && <span className="muted small"> {o.zh}</span>}
        {done && <span className="why" style={{ display: 'block' }}><span className="verdict">{right ? '✓ 正確答案' : on ? '✕ 你選的' : '不選'}</span>　{o.why}</span>}</span>
    </label>
  })}</fieldset>
}
export function Explain({ q, sel, onStart }: { q: Question; sel: string[]; onStart?: (ids: string[], title: string) => void }) {
  const ok = isCorrect(q, sel)
  const reason = useStore((s) => s.attempts.findLast((a) => a.q === q.id)?.reason)
  const c = conceptMap.get(q.concepts[0])!
  const more = conceptQuestions(c.id).filter((x) => x.id !== q.id && x.available && !isOpen(x)).sort((a, b) => Number(b.parent === q.id) - Number(a.parent === q.id) || Number(b.kind === 'variant') - Number(a.kind === 'variant')).slice(0, 4)
  const parent = q.parent ? questionMap.get(q.parent) : null
  return <div className="stack">
    <div className={`result ${ok ? 'ok' : 'bad'}`} role="status">{ok ? '✓ 答對了' : sel.length ? '✕ 還沒對，看一下差在哪' : '本題未作答'}</div>
    {!ok && sel.length > 0 && <div><p className="small strong">這次主要卡在哪？（影響複習建議）</p><div className="chips">{REASONS.map((r) => <button type="button" key={r} className="chip" aria-pressed={reason === r} onClick={() => setReason(q.id, r)}>{r}</button>)}</div>{reason && <p className="small" role="status" style={{ marginTop: 8 }}>{ADVICE[reason]}</p>}</div>}
    <dl className="kv">
      <dt>一句考點</dt><dd className="strong"><Rich>{q.key}</Rich></dd>
      <dt>條件改變</dt><dd><Rich>{q.flip}</Rich></dd>
      <dt>常見失誤</dt><dd>{q.trap ? <Rich>{q.trap}</Rich> : <>{c.traps[0].w}：{c.traps[0].r}</>}</dd>
      <dt>答案來源</dt><dd>{q.answerSource}。{q.kind === 'past' ? '卷內未附官方答案；由 AI 解題並核對，未經人工複核。' : '由 AI 編寫並核對，不是歷年試題。'}{q.disputed && <span className="note warn" style={{ display: 'block', marginTop: 6 }}>{q.disputeNote}</span>}</dd>
      <dt>補課</dt><dd>{q.concepts.map((id, i) => <span key={id}>{i > 0 && '、'}<Link to={`/concept/${id}`}>{conceptMap.get(id)!.zh}</Link></span>)}</dd>
      {parent && <><dt>改編自</dt><dd>{questionLabel(parent)}的考點</dd></>}
    </dl>
    {onStart && more.length > 0 && <button type="button" className="btn" onClick={() => onStart(more.map((x) => x.id), `${c.zh}：同觀念變化題`)}>再練 {more.length} 題同觀念、不同情境</button>}
  </div>
}
const ADVICE: Record<string, string> = {
  不懂術語: '先看下方「補課」的 30 秒版，再做一題變化題。', 容易混淆: '到知識卡看比較表，用「遮住答案」自測一次。', 讀錯題意: '下次先圈出 NOT、EXCEPT、MOST，再看選項。',
  不會應用: '看知識卡的三個案例，說出「誰、遇到什麼、用什麼解決」。', 粗心或猜測: '這題會留在複習清單，隔天換一題再確認。',
}
export function QuestionCard({ q, order, sel, onSel, done, onSubmit, onStart, full }: { q: Question; order: string[]; sel: string[]; onSel: (s: string[]) => void; done: boolean; onSubmit: (c: Confidence) => void; onStart?: (ids: string[], title: string) => void; full?: boolean }) {
  const [showZh, setShowZh] = useState(false)
  const marked = useStore((s) => s.bookmarks.includes(q.id))
  return <article className="stack" aria-label={q.kind === 'past' ? questionLabel(q) : '自編變化題'}>
    <div className="row between"><SourceBadge q={q} full={full} /><button type="button" className="btn sm" aria-pressed={marked} onClick={() => toggleIn('bookmarks', q.id)}>{marked ? '★ 已收藏' : '☆ 收藏'}</button></div>
    <StemBlock q={q} showZh={showZh || done} setShowZh={setShowZh} />
    <Options q={q} order={order} sel={sel} onSel={onSel} done={done} showZh={showZh} />
    {!done ? <div><p className="small muted">{sel.length ? '提交時一起記下把握程度：' : '選好答案後再提交。提交前不會顯示解答。'}</p><div className="submit">{(['sure', 'unsure', 'guess'] as const).map((c) => <button type="button" key={c} disabled={!sel.length} className={`btn ${c === 'sure' ? 'pri' : ''}`} onClick={() => onSubmit(c)}>提交：{CONF[c]}</button>)}</div></div>
      : <Explain q={q} sel={sel} onStart={onStart} />}
  </article>
}
