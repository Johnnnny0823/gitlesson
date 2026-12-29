import { useState } from 'react'
import { isCorrect } from '../lib/grading'
import { optionOrder } from '../lib/shuffle'
import { recordAttempt, setState } from '../lib/store'
import type { Question } from '../lib/types'
import { QuestionCard } from './QuestionCard'

/** 教材段落後的小題，直接在原頁作答 */
export function InlineCheck({ q }: { q: Question }) {
  const [order] = useState(() => optionOrder(q))
  const [sel, setSel] = useState<string[]>([])
  const [done, setDone] = useState(false)
  return <div className="panel"><QuestionCard q={q} order={order} sel={sel} onSel={setSel} done={done} onSubmit={(c) => { setState((s) => recordAttempt(s, q, sel, isCorrect(q, sel), c, 'practice')); setDone(true) }} /></div>
}
