import { conceptQuestions, isOpen } from './content'
import type { Attempt } from './store'

export type Level = 'none' | 'practice' | 'mastered'
export interface Mastery { level: Level; score: number | null; distinct: number; read: boolean }
export const MASTERY_TEXT = '掌握度＝最近 6 題（不同題，取各題最後一次）平均得分 × 題數係數。懂且對 1、不確定但對 0.6、猜對 0.3、答錯 0；題數係數＝不同題數÷3，最高 1。達 75% 為已掌握。申論自評不計入。'
const weight = (a: Attempt) => (!a.ok ? 0 : a.conf === 'sure' ? 1 : a.conf === 'unsure' ? 0.6 : 0.3)

export function masteryOf(cid: string, attempts: readonly Attempt[], read = false): Mastery {
  const ids = new Set(conceptQuestions(cid).filter((q) => !isOpen(q)).map((q) => q.id))
  const last = new Map<string, Attempt>()
  for (const a of attempts) if (ids.has(a.q)) { last.delete(a.q); last.set(a.q, a) }
  const recent = [...last.values()].slice(-6)
  if (!recent.length) return { level: 'none', score: null, distinct: 0, read }
  const score = (recent.reduce((s, a) => s + weight(a), 0) / recent.length) * Math.min(1, last.size / 3)
  return { level: score >= 0.75 ? 'mastered' : 'practice', score, distinct: last.size, read }
}
export const LEVEL_NAME: Record<Level, string> = { none: '未評估', practice: '待練', mastered: '已掌握' }
