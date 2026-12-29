import { isOpen, questionMap } from './content'
import { isCorrect } from './grading'
import { optionOrder } from './shuffle'
import type { ExamState } from './store'

export function createExam(o: { title: string; kind: ExamState['kind']; ids: string[]; minutes: number; allowPause: boolean; now?: number }): ExamState {
  const now = o.now ?? Date.now()
  return { key: String(now), title: o.title, kind: o.kind, ids: o.ids, i: 0, answers: {}, texts: {}, self: {}, flags: [],
    orders: Object.fromEntries(o.ids.map((id) => [id, optionOrder(questionMap.get(id)!, o.kind === 'paper')])),
    startedAt: now, duration: Math.round(o.minutes * 60), pausedAt: null, pausedMs: 0, allowPause: o.allowPause, finishedAt: null }
}
/** 由時間戳計算剩餘秒數，重新整理或關頁都不影響 */
export const remaining = (e: ExamState, now = Date.now()) => Math.max(0, e.duration - ((e.finishedAt ?? e.pausedAt ?? now) - e.startedAt - e.pausedMs) / 1000)
export const pause = (e: ExamState, now = Date.now()): ExamState => (e.allowPause && !e.pausedAt && !e.finishedAt ? { ...e, pausedAt: now } : e)
export const resume = (e: ExamState, now = Date.now()): ExamState => (e.pausedAt ? { ...e, pausedMs: e.pausedMs + now - e.pausedAt, pausedAt: null } : e)
export function finish(e: ExamState, now = Date.now()): ExamState {
  if (e.finishedAt) return e
  const r = resume(e, now)
  return { ...r, finishedAt: Math.min(now, r.startedAt + r.pausedMs + r.duration * 1000) }
}
export interface Score { got: number; full: number; right: number; count: number; excluded: number; essayFull: number; essaySelf: number }
/** 選擇分數與申論自評分開；爭議題不計分 */
export function scoreExam(e: ExamState): Score {
  const s: Score = { got: 0, full: 0, right: 0, count: 0, excluded: 0, essayFull: 0, essaySelf: 0 }
  for (const id of e.ids) {
    const q = questionMap.get(id)!
    const pts = e.kind === 'paper' ? (q.points ?? 0) : isOpen(q) ? (q.points ?? 0) : 1
    if (isOpen(q)) { s.essayFull += pts; s.essaySelf += (e.self[id] ?? []).reduce((a, i) => a + (q.rubric?.[i]?.pts ?? 0), 0); continue }
    if (q.disputed) { s.excluded++; continue }
    s.full += pts; s.count++
    if (isCorrect(q, e.answers[id] ?? [])) { s.got += pts; s.right++ }
  }
  return s
}
