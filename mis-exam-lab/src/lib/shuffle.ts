import type { Question } from './types'

export function shuffle<T>(list: readonly T[], rnd: () => number = Math.random): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
/** 回傳選項 ID 的顯示順序；答案永遠以 ID 比對 */
export const optionOrder = (q: Question, keep = false, rnd?: () => number) => {
  const ids = q.options.map((o) => o.id)
  return keep || q.noShuffle ? ids : shuffle(ids, rnd)
}
