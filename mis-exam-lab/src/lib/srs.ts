import { addDays } from './date'
import type { Confidence } from './types'

/** 間隔：今天 → +1 → +3 → +7 → +14 天 */
export const INTERVALS = [0, 1, 3, 7, 14]
export interface SrsItem { stage: number; due: string; streak: number; lastOk: string | null; lastQ: string }

/**
 * 以「概念」為單位排程，到期時換同概念的另一題。
 * 答錯：回到今天。不確定／猜對：留在複習，隔天再考。
 * 高信心答對：第一次維持同一間隔，連續兩次且題目不同才延長。
 * 回傳 null 表示不需（或不再需）複習。
 */
export function applyReview(cur: SrsItem | undefined, r: { q: string; ok: boolean; conf: Confidence }, today: string, exam: string | null): SrsItem | null {
  const cap = (d: string) => { if (!exam) return d; const last = addDays(exam, -1); return d > last ? (last < today ? today : last) : d }
  if (!r.ok) return { stage: 0, due: today, streak: 0, lastOk: null, lastQ: r.q }
  if (r.conf !== 'sure') return { stage: 1, due: cap(addDays(today, 1)), streak: 0, lastOk: null, lastQ: r.q }
  if (!cur) return null
  if (cur.stage === 0) return { stage: 1, due: cap(addDays(today, 1)), streak: 1, lastOk: r.q, lastQ: r.q }
  // 還沒到期就練到同概念，不提前延長間隔
  if (cur.due > today) return { ...cur, lastQ: r.q }
  if (cur.streak >= 1 && cur.lastOk !== r.q) {
    if (cur.stage >= INTERVALS.length - 1) return null
    const stage = cur.stage + 1
    return { stage, due: cap(addDays(today, INTERVALS[stage])), streak: 0, lastOk: null, lastQ: r.q }
  }
  return { ...cur, due: cap(addDays(today, INTERVALS[cur.stage])), streak: 1, lastOk: r.q, lastQ: r.q }
}
