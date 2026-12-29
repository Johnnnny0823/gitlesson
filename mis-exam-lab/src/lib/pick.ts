import { byPaper, concepts, conceptQuestions, isOpen, programOf, questions, topicStats, usable, variants } from './content'
import { masteryOf } from './mastery'
import { shuffle } from './shuffle'
import type { Attempt, State } from './store'
import type { Question } from './types'

const choice = (q: Question) => usable(q) && !isOpen(q)

/** 複習到期概念時挑題：優先沒做過的，其次最久沒做的，避開上一題 */
export function pickForConcept(cid: string, attempts: readonly Attempt[], avoid: ReadonlySet<string> = new Set(), prefer: 'variant' | 'any' = 'variant'): Question | null {
  const last = new Map(attempts.map((a) => [a.q, a.at]))
  const pool = conceptQuestions(cid).filter(choice)
  const rank = (q: Question) => (avoid.has(q.id) ? 1e15 : 0) + (last.get(q.id) ?? 0) + (prefer === 'variant' && q.kind !== 'variant' ? 0.5 : 0) + (q.concepts[0] === cid ? 0 : 0.25)
  return [...pool].sort((a, b) => rank(a) - rank(b))[0] ?? null
}
export function reviewSet(cids: string[], s: State): string[] {
  const used = new Set<string>()
  for (const c of cids) { const q = pickForConcept(c, s.attempts, new Set([...used, s.srs[c]?.lastQ].filter(Boolean) as string[])); if (q) used.add(q.id) }
  return [...used]
}
export function conceptSet(cids: string[], s: State, n: number): string[] {
  const used = new Set<string>()
  for (let round = 0; used.size < n && round < 6; round++) for (const c of cids) { if (used.size >= n) break; const q = pickForConcept(c, s.attempts, used, 'any'); if (q) used.add(q.id) }
  return [...used]
}
/** 學習段落後的檢驗小題：固定三題，題目不重複 */
export const quickCheck = (cid: string, n = 4) => conceptQuestions(cid).filter(choice).sort((a, b) => Number(b.concepts[0] === cid) - Number(a.concepts[0] === cid) || a.level - b.level).slice(0, n)

/** 診斷 20 題：每章至少 2 題，其餘依歷史配分多的章補足 */
export function diagnosticSet(rnd?: () => number): string[] {
  const ch = new Map(concepts.map((c) => [c.id, c.ch]))
  const quota: Record<number, number> = { 1: 4, 2: 3, 3: 2, 4: 3, 5: 2, 6: 2, 7: 2, 8: 2 }
  return Object.entries(quota).flatMap(([n, k]) => {
    const pool = shuffle(variants.filter((q) => choice(q) && q.type !== 'multiple' && q.level <= 3 && ch.get(q.concepts[0]) === Number(n)), rnd)
    const seen = new Set<string>()
    return pool.filter((q) => !seen.has(q.concepts[0]) && seen.add(q.concepts[0])).slice(0, k).map((q) => q.id)
  })
}

/** 歷史權重模考：依該考科自己的主題配分按最大餘數法分配題數；只抽該考科真題與自編題，爭議題不入選 */
export function weightedSet(n: number, program: string, rnd?: () => number): string[] {
  const stats = topicStats[program], total = stats.reduce((a, t) => a + t.points, 0)
  const q = stats.map((t) => ({ t: t.topic, x: (t.points / total) * n }))
  const take = new Map(q.map((a) => [a.t, Math.floor(a.x)]))
  let left = n - [...take.values()].reduce((a, b) => a + b, 0)
  for (const a of [...q].sort((a, b) => (b.x % 1) - (a.x % 1))) { if (!left--) break; take.set(a.t, take.get(a.t)! + 1) }
  const pool = shuffle(questions.filter((x) => take.has(x.topic) && choice(x) && !x.disputed && (x.kind === 'variant' || programOf(x) === program)), rnd)
  const picked = [...take].flatMap(([t, k]) => pool.filter((x) => x.topic === t).slice(0, k))
  // 某主題題數不足時（公開版沒有真題），由同考科其他主題補滿
  const rest = pool.filter((x) => !picked.includes(x)).slice(0, n - picked.length)
  return shuffle([...picked, ...rest].map((x) => x.id), rnd)
}
export function weakSet(n: number, s: State, rnd?: () => number): string[] {
  const weak = concepts.map((c) => ({ c: c.id, m: masteryOf(c.id, s.attempts) })).filter((x) => x.m.level === 'practice').sort((a, b) => a.m.score! - b.m.score!).map((x) => x.c)
  const ids = conceptSet([...new Set([...Object.keys(s.srs), ...weak])], s, n).filter((id) => !questions.find((q) => q.id === id)!.disputed)
  return shuffle(ids, rnd)
}
export const paperReady = (id: string) => (byPaper.get(id) ?? []).length > 0 && byPaper.get(id)!.every(usable)
/** 各題歷次結果 */
export function errorBook(attempts: readonly Attempt[]) {
  const m = new Map<string, { q: string; wrong: number; tries: number; last: Attempt; lastWrong: number; reason?: string }>()
  for (const a of attempts) {
    const e = m.get(a.q) ?? { q: a.q, wrong: 0, tries: 0, last: a, lastWrong: 0 }
    e.tries++; e.last = a; if (!a.ok) { e.wrong++; e.lastWrong = a.at } if (a.reason) e.reason = a.reason
    m.set(a.q, e)
  }
  return [...m.values()]
}
