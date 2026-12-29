export type Mode = 'med' | 'ccu' | 'nsysu'
export type Topic = 'strategy' | 'ai' | 'security' | 'infra' | 'ec' | 'sd' | 'es' | 'emerging' | 'mgmt'
export interface Pair { h: string; d: string }
export interface Concept {
  id: string; ch: number; zh: string; en: string; abbr: string; alias: string[]; pre: string[]; topic: Topic; pri: 'S' | 'A' | 'B'; unit: string
  medHist: string[]; one: string; why: string; def: string; flow: Pair[]; io: string[]; life: string; biz: string; med: string; cmp: string
  good: string[]; bad: string[]; unfit: string; s30: string; s180: string[]; traps: { w: string; r: string }[]
  essay: { q: string; bone: string[]; kw: string[]; short: string; full: string }
  must: string[]; more: string[]; terms: { zh: string; en: string; abbr: string; def: string }[]
}
export interface Comparison { id: string; title: string; cols: string[]; rows: { k: string; cells: string[] }[] }
export interface Option { id: string; text: string | null; zh: string | null; why: string }
export interface Rubric { pts: number; text: string; syn: string[] }
export type QType = 'single' | 'multiple' | 'truefalse' | 'case' | 'short' | 'essay'
export interface Question {
  id: string; kind: 'past' | 'variant'; type: QType; level: number; levelWhy: string; topic: Topic; concepts: string[]; lang: 'en' | 'zh'
  available: boolean; summary: string; stem: string | null; zh: string | null; options: Option[]; answerIds: string[]; noShuffle?: boolean
  disputed: boolean; disputeNote: string; flip: string; trap: string; key: string; status: string; answerSource: string
  paperId?: string; year?: number; no?: string; page?: string; pdfPage?: number; points?: number
  variantType?: string; parent?: string | null; bone?: string[]; rubric?: Rubric[]; short?: string; full?: string
}
export interface Paper { id: string; program: string; year: number; status: 'verified' | 'missing'; url: string; file?: string; pdfPages?: number; misPages?: string; items?: number; total?: number; mc?: number }
export interface Program { school: string; program: string; subject: string; url: string; note: string }
export interface Lab { id: string; ch: number; concepts: string[]; title: string; desc: string; groups: string[]; items: { text: string; g: number; why: string }[] }
export interface Chapter { n: number; t: string; d: string; cmp: string[]; f: string[] }
export interface PlanDay { t: string; ch: number; main: string[]; mgmt: string[] }
export interface Content {
  concepts: Concept[]; comparisons: Comparison[]; questions: Question[]; papers: Paper[]; programs: Record<string, Program>
  topics: Record<Topic, string>; nsysuRef: { t: string; p: number }[]; references: { t: string; v: string; u: string }[]
  plan: { chapters: Chapter[]; days: PlanDay[]; sprint: number[] }; labs: Lab[]
}
export type Confidence = 'sure' | 'unsure' | 'guess'
