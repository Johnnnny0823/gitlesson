import { useState } from 'react'
import type { Lab } from '../lib/types'

/** 可點選也可拖曳；鍵盤操作不需要拖曳 */
export function ClassifyLab({ lab }: { lab: Lab }) {
  const [pick, setPick] = useState<Record<number, number>>({})
  const n = lab.items.filter((it, i) => pick[i] === it.g).length
  const put = (i: number, g: number) => setPick((p) => ({ ...p, [i]: g }))
  return <section className="lab" aria-label={lab.title}><h3>{lab.title}</h3><p className="muted">{lab.desc}（點按鈕，或把敘述拖到下方的格子）</p>
    {lab.items.map((it, i) => { const p = pick[i], ok = p === it.g; return <div key={it.text} className={`lab-item ${p == null ? '' : ok ? 'r' : 'w'}`} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', `${lab.id}:${i}`)}>
      <p>{it.text}</p><div className="chips">{lab.groups.map((g, gi) => <button key={g} type="button" className="chip" aria-pressed={p === gi} onClick={() => put(i, gi)}>{g}</button>)}</div>
      {p != null && <p className="small" role="status" style={{ marginTop: 8 }}>{ok ? it.why : '線索不符合這一類。回頭看標題下的判斷方法。'}</p>}</div> })}
    <div className="drops" aria-hidden="true">{lab.groups.map((g, gi) => <div className="drop" key={g} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const [id, i] = e.dataTransfer.getData('text/plain').split(':'); if (id === lab.id) put(Number(i), gi) }}><b>{g}</b><br />{lab.items.filter((it, i) => pick[i] === gi && it.g === gi).length} 項</div>)}</div>
    <div className="row between" style={{ marginTop: 12 }}><span role="status">答對 {n}／{lab.items.length}</span><button type="button" className="btn sm" onClick={() => setPick({})}>全部重來</button></div></section>
}
