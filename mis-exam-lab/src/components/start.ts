import { useNavigate } from 'react-router'
import { isOpen, questionMap } from '../lib/content'
import { optionOrder } from '../lib/shuffle'
import { update, type PracticeSession } from '../lib/store'

/** 開始一組練習（一題一畫面），選項順序存入進度，重新整理不會變 */
export function useStart() {
  const nav = useNavigate()
  return (ids: string[], title: string, ctx: PracticeSession['ctx'] = 'practice', at = 0) => {
    const list = ids.filter((id) => { const q = questionMap.get(id); return q && q.available && !isOpen(q) })
    if (!list.length) return
    update({ session: { title, ids: list, i: Math.max(0, Math.min(at, list.length - 1)), answers: {}, orders: Object.fromEntries(list.map((id) => [id, optionOrder(questionMap.get(id)!)])), ctx } })
    nav('/practice/run')
  }
}
