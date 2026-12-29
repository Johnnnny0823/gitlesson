import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { conceptMap, conceptQuestions, MODE_NAME, MODE_PROGRAM, questionLabel, yearsSeen } from '../lib/content'
import { toggleIn, useStore } from '../lib/store'
import { useDrawer } from './drawer-context'
import { FlowSteps } from './FlowSteps'
import { Rich, Stars } from './ui'

/** 桌面右側／手機底部的名詞抽屜。只列題號，不顯示任何題目的答案。 */
export function ConceptDrawer() {
  const { current, close } = useDrawer()
  const favs = useStore((s) => s.favs), examMode = useStore((s) => s.mode)
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!current) return
    const back = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); if (back?.isConnected) back.focus() }
  }, [current, close])
  if (!current) return null
  const [cid, ti] = current.split('~')
  const c = conceptMap.get(cid)
  if (!c) return null
  const term = ti ? c.terms[Number(ti)] : null
  const past = conceptQuestions(cid).filter((q) => q.kind === 'past')
  return <>
    <button type="button" className="scrim" aria-label="關閉名詞卡" onClick={close} tabIndex={-1} />
    <aside className="drawer" ref={ref} tabIndex={-1} role="dialog" aria-label={`名詞卡：${term?.zh ?? c.zh}`}>
      <header><div><h2>{term?.zh ?? c.zh}</h2><div className="muted small en">{term ? [term.en, term.abbr].filter(Boolean).join('・') : [c.en, c.abbr].filter(Boolean).join('・')}</div></div><button type="button" className="btn sm" onClick={close}>關閉</button></header>
      <div className="body stack">
        {term && <><p className="lead">{term.def}</p><p className="muted small">這個詞屬於「{c.zh}」，下面是它的完整概念。</p></>}
        <p className={term ? 'strong' : 'lead'}>{c.one}</p>
        <div><h3>正式定義</h3><p>{c.def}</p></div>
        <FlowSteps flow={c.flow} />
        <div className="note"><b>30 秒版</b><p>{c.s30}</p></div>
        <div><h3>容易錯在哪</h3>{c.traps.slice(0, 2).map((t) => <div className="trap" key={t.w}><s>{t.w}</s><p><Rich skip={c.id}>{t.r}</Rich></p></div>)}</div>
        <div><h3>歷年出題</h3><p className="small"><Stars n={yearsSeen(c.id, MODE_PROGRAM[examMode])} exam={MODE_NAME[examMode]} /></p>{past.length > 0 && <p className="small muted">{past.map(questionLabel).join('、')}</p>}</div>
        <div className="row"><Link className="btn pri" to={`/concept/${c.id}`} onClick={close}>看完整知識卡</Link><button type="button" className="btn" aria-pressed={favs.includes(c.id)} onClick={() => toggleIn('favs', c.id)}>{favs.includes(c.id) ? '已收藏' : '收藏'}</button></div>
      </div>
    </aside>
  </>
}
