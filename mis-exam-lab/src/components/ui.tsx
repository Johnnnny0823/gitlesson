import { useEffect, useRef, useState, type ReactNode } from 'react'
import { claude } from '../lib/cloud'
import { linkify } from '../lib/search'
import { useDrawer } from './drawer-context'

export function Head({ title, children }: { title: string; children?: ReactNode }) {
  useEffect(() => { document.title = `${title}｜MIS Exam Lab` }, [title])
  return <header className="head"><h1>{title}</h1>{children && <p>{children}</p>}</header>
}
/** 內文自動連結名詞；全程以文字節點輸出，不使用 HTML 字串 */
export function Rich({ children, skip }: { children: string; skip?: string }) {
  const { open } = useDrawer()
  return <>{linkify(children, skip).map((p, i) => typeof p === 'string' ? p : <button key={i} type="button" className="term" onClick={() => open(p.entry.key)}>{p.text}</button>)}</>
}
const NEG = /\b(not|except|incorrect|least|false|most)\b|不正確|不是|不屬於|不包含|「不」|「除了」|「錯誤」|最不/gi
/** 題幹：*強調* 轉斜體，反向與程度字詞醒目，不改變文字 */
export function Stem({ text }: { text: string }) {
  return <>{text.split('*').map((s, i) => {
    const out: ReactNode[] = []; let last = 0
    for (const m of s.matchAll(NEG)) { if (m.index > last) out.push(s.slice(last, m.index)); out.push(<mark key={m.index} className="neg">{m[0]}</mark>); last = m.index + m[0].length }
    out.push(s.slice(last))
    return i % 2 ? <em key={i}>{out}</em> : <span key={i}>{out}</span>
  })}</>
}
export function Dialog({ title, children, ok, onOk, onClose, danger }: { title: string; children: ReactNode; ok: string; onOk: () => void; onClose: () => void; danger?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} className="dialog" onCancel={(e) => { e.preventDefault(); onClose() }} aria-label={title}>
    <div className="stack"><h2>{title}</h2><div>{children}</div>
      <div className="row"><button type="button" className={`btn ${danger ? 'warn' : 'pri'}`} onClick={onOk}>{ok}</button><button type="button" className="btn" onClick={onClose}>取消</button></div></div>
  </dialog>
}
export const Segmented = <T extends string>({ value, options, onChange, label }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label: string }) =>
  <div className="seg" role="group" aria-label={label}>{options.map(([v, t]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div>
export const Bar = ({ v }: { v: number }) => <div className="bar" aria-hidden="true"><i style={{ width: `${Math.round(Math.min(1, Math.max(0, v)) * 100)}%` }} /></div>
export const Stars = ({ n, exam }: { n: number; exam: string }) => <span title={`${exam} 111–115 年中出現的年度數`}>{n ? `${'★'.repeat(n)} ${n}/5 年` : '本考科未考過'}</span>

const framed = (() => { try { return window.self !== window.top } catch { return true } })()
export const inFrame = framed
export function useCopy(): [string, (text: string, done?: string) => void] {
  const [msg, setMsg] = useState('')
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 2600); return () => clearTimeout(t) }, [msg])
  const copy = (text: string, done = '已複製到剪貼簿') => {
    const fallback = () => { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); let say = '瀏覽器不允許複製，請改用下載'; try { if (document.execCommand('copy')) say = done } catch { /* 沿用提示 */ } a.remove(); setMsg(say) }
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => setMsg(done), fallback); else fallback()
  }
  return [msg, copy]
}
/** 私人網頁版不能直接觸發下載，改用平台提供的存檔 */
export function SaveText({ name, text, label }: { name: string; text: () => string; label: string }) {
  const [msg, copy] = useCopy()
  const save = async () => { if (framed) { try { const d = await claude()?.use('downloads'); if (!d) throw new Error('unavailable'); await d.save({ filename: name, data: text() }) } catch (e) { if ((e as { code?: string })?.code !== 'declined') copy(text(), '這裡不能下載，已改為複製到剪貼簿') } return } const u = URL.createObjectURL(new Blob([text()], { type: 'text/plain;charset=utf-8' })); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000) }
  return <span className="row"><button type="button" className="btn sm" onClick={save}>下載{label}</button><button type="button" className="btn sm" onClick={() => copy(text())}>複製{label}</button>{msg && <span className="toast" role="status">{msg}</span>}</span>
}
