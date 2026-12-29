import raw from '../data/content.json'
import type { Comparison, Concept, Content, Question } from './types'

export const content = raw as unknown as Content
export const { concepts, comparisons, questions, papers, programs, topics, plan, labs, references } = content
export const chapters = plan.chapters
export const conceptMap = new Map<string, Concept>(concepts.map((c) => [c.id, c]))
export const questionMap = new Map<string, Question>(questions.map((q) => [q.id, q]))
export const compareMap = new Map<string, Comparison>(comparisons.map((c) => [c.id, c]))
export const past = questions.filter((q) => q.kind === 'past')
export const variants = questions.filter((q) => q.kind === 'variant')
export const isOpen = (q: Question) => q.type === 'short' || q.type === 'essay'
export const usable = (q: Question) => q.available
export const hasOriginals = past.some((q) => q.available)

const push = <K,>(m: Map<K, Question[]>, k: K, q: Question) => { const a = m.get(k); if (a) a.push(q); else m.set(k, [q]) }
export const byConcept = new Map<string, Question[]>()
export const byPaper = new Map<string, Question[]>()
for (const q of questions) { for (const c of q.concepts) push(byConcept, c, q); if (q.paperId) push(byPaper, q.paperId, q) }
export const conceptQuestions = (id: string) => byConcept.get(id) ?? []

export interface TopicStat { topic: string; name: string; points: number; years: number[]; items: Question[] }
/** 由逐題配分加總，不使用寫死的數字；三個考科分開統計，不互相借用 */
const statsOf = (program: string): TopicStat[] => Object.entries(topics)
  .map(([topic, name]) => { const items = pastOf(program).filter((q) => q.topic === topic); return { topic, name, items, points: items.reduce((a, q) => a + (q.points ?? 0), 0), years: [...new Set(items.map((q) => q.year!))].sort() } })
  .filter((s) => s.items.length).sort((a, b) => b.points - a.points)
export const programOf = (q: Question) => q.paperId?.replace(/-\d+$/, '') ?? null
export const pastOf = (program: string) => past.filter((q) => programOf(q) === program)
export const topicStats: Record<string, TopicStat[]> = Object.fromEntries(Object.keys(programs).map((p) => [p, statsOf(p)]))
/** 某考科五年中，出現過這個概念的年度數 */
export const yearsSeen = (id: string, program: string) => new Set(conceptQuestions(id).filter((q) => programOf(q) === program).map((q) => q.year)).size
export const paperLabel = (id: string) => { const p = papers.find((x) => x.id === id)!; const g = programs[p.program]; return `${g.school.replace('國立', '').replace('大學', '')}${g.program.startsWith('醫療') ? '醫資' : '資管'} ${p.year}` }
export const questionLabel = (q: Question) => q.kind === 'past' ? `${paperLabel(q.paperId!)} ${/^\d/.test(q.no!) ? `第 ${q.no} 題` : q.no}` : `自編變化題 ${q.id}`
export const TYPE_NAME: Record<string, string> = { single: '單選', multiple: '複選', truefalse: '是非', case: '情境判斷', short: '短答', essay: '申論' }
export const MODE_NAME = { med: '中正醫資 管理學', ccu: '中正資管 MIS', nsysu: '中山資管 MIS' } as const
export const MODE_PROGRAM = { med: 'ccu-med', ccu: 'ccu-mis', nsysu: 'nsysu-mis' } as const
export const PROGRAM_NAME: Record<string, string> = { 'ccu-med': MODE_NAME.med, 'ccu-mis': MODE_NAME.ccu, 'nsysu-mis': MODE_NAME.nsysu }
export const PROGRAM_OPTIONS = Object.entries(PROGRAM_NAME) as [string, string][]
export const PRI_NAME = { S: '必讀', A: '重要', B: '有餘力' } as const
