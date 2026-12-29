import { useState } from 'react'
import type { Pair } from '../lib/types'

export function FlowSteps({ flow }: { flow: Pair[] }) {
  const [i, set] = useState(0)
  return <div><div className="steps" role="group" aria-label="運作步驟，點選看說明">{flow.map((s, n) => <button type="button" key={s.h} aria-pressed={n === i} onClick={() => set(n)}><small>{n + 1}</small>{s.h}</button>)}</div>
    <p className="step-text" aria-live="polite"><b>{flow[i].h}：</b>{flow[i].d}</p></div>
}
