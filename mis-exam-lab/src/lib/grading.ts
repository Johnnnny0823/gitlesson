import type { Question } from './types'

/** 複選需完全相符 */
export const isCorrect = (q: Question, sel: readonly string[]) => sel.length === q.answerIds.length && new Set(sel).size === sel.length && sel.every((s) => q.answerIds.includes(s))
/** 找出文字中已提到的得分關鍵詞；只是提醒，不是評分 */
export const hitRubric = (q: Question, text: string) => {
  const t = text.toLowerCase()
  return (q.rubric ?? []).map((r) => r.syn.some((s) => t.includes(s.toLowerCase())))
}
