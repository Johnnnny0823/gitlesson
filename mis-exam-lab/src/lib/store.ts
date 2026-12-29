import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import { questionMap } from './content'
import { addDays, dayKey } from './date'
import { applyReview, type SrsItem } from './srs'
import type { Confidence, Mode, Question } from './types'

const KEY = 'mis-exam-lab'
const conf = z.enum(['sure', 'unsure', 'guess'])
const id = z.string().max(80)
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const attempt = z.object({ q: id, at: z.number(), ok: z.boolean(), conf, sel: z.array(id).max(8), ctx: z.enum(['practice', 'exam', 'diag', 'review']), reason: z.string().max(20).optional() })
const srs = z.object({ stage: z.number().int().min(0).max(4), due: date, streak: z.number().int().min(0).max(1), lastOk: id.nullable(), lastQ: id })
const answer = z.object({ sel: z.array(id).max(8), conf: conf.optional(), done: z.boolean() })
const draft = z.object({ text: z.string().max(20000), checked: z.array(z.number().int()).max(20), secs: z.number(), hint: z.number().int().min(0).max(4), at: z.number(), submitted: z.boolean() })
const session = z.object({ title: z.string().max(200), ids: z.array(id).max(400), i: z.number().int().min(0), answers: z.record(id, answer), orders: z.record(id, z.array(id).max(8)), ctx: z.enum(['practice', 'diag', 'review']) })
const exam = z.object({
  key: z.string().max(60), title: z.string().max(200), kind: z.enum(['paper', 'weighted', 'weak']), ids: z.array(id).max(200), i: z.number().int().min(0),
  answers: z.record(id, z.array(id).max(8)), texts: z.record(id, z.string().max(20000)), self: z.record(id, z.array(z.number().int()).max(20)), orders: z.record(id, z.array(id).max(8)), flags: z.array(id).max(200),
  startedAt: z.number(), duration: z.number().positive(), pausedAt: z.number().nullable(), pausedMs: z.number(), allowPause: z.boolean(), finishedAt: z.number().nullable(),
})
export const stateSchema = z.object({
  v: z.literal(1), mode: z.enum(['med', 'ccu', 'nsysu']), exams: z.object({ med: date, ccu: date.nullable(), nsysu: date }), planStart: date,
  attempts: z.array(attempt).max(20000), srs: z.record(id, srs), bookmarks: z.array(id).max(1000), flags: z.array(id).max(1000), favs: z.array(id).max(1000), recent: z.array(id).max(12),
  drafts: z.record(id, draft), read: z.record(id, z.number()), done: z.record(date, z.array(z.string().max(60)).max(60)),
  session: session.nullable(), exam: exam.nullable(), examLog: z.array(exam).max(60), last: z.object({ path: z.string().max(200), label: z.string().max(200) }).nullable(),
  learnMode: z.enum(['quick', 'full', 's30']), theme: z.enum(['light', 'dark']),
})
export type State = z.infer<typeof stateSchema>
export type Attempt = State['attempts'][number]
export type ExamState = NonNullable<State['exam']>
export type PracticeSession = NonNullable<State['session']>

export const initial = (): State => ({
  v: 1, mode: 'med', exams: { med: '2027-01-27', ccu: null, nsysu: '2027-02-03' }, planStart: dayKey(), attempts: [], srs: {}, bookmarks: [], flags: [], favs: [], recent: [],
  drafts: {}, read: {}, done: {}, session: null, exam: null, examLog: [], last: null, learnMode: 'quick', theme: 'light',
})

export let storageError = false
function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initial()
    const r = stateSchema.safeParse(JSON.parse(raw))
    if (r.success) return r.data
    localStorage.setItem(`${KEY}-broken`, raw) // 保留無法讀取的舊紀錄，不直接覆蓋
  } catch { storageError = true }
  return initial()
}
let state = load()
/** 同步用的附註，與進度分開存：at=本機最後變更、e=重設世代 */
let meta: { at: number; e: number } = (() => { try { const m = JSON.parse(localStorage.getItem(`${KEY}-meta`) ?? 'null'); if (typeof m?.at === 'number' && typeof m?.e === 'number') return m; return { at: localStorage.getItem(KEY) ? 1 : 0, e: 0 } } catch { return { at: 0, e: 0 } } })()
const changed = new Set<() => void>()
export const onChange = (f: () => void) => { changed.add(f) }
export const getSide = () => ({ state, at: meta.at, e: meta.e })
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); localStorage.setItem(`${KEY}-meta`, JSON.stringify(meta)); storageError = false } catch { storageError = true } }
/** 套用雲端合併結果 */
export function applySynced(s: { state: State; at: number; e: number }) { state = s.state; meta = { at: s.at, e: s.e }; persist(); emit() }
/** 整份取代（清除或還原備份）：其他裝置會跟著取代，不會把舊紀錄合併回來 */
export function replaceAll(fn: (s: State) => State) { meta = { ...meta, e: Date.now() }; setState(fn) }
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
export const getState = () => state
export function setState(fn: (s: State) => State) {
  state = fn(state)
  meta = { ...meta, at: Date.now() }
  persist()
  emit(); changed.forEach((f) => f())
}
export const update = (p: Partial<State>) => setState((s) => ({ ...s, ...p }))
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); meta = { ...meta, at: Date.now() }; emit() } })
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => sel(state))
}

const toggle = (a: string[], x: string) => (a.includes(x) ? a.filter((i) => i !== x) : [...a, x])
export const toggleIn = (k: 'bookmarks' | 'flags' | 'favs', x: string) => setState((s) => ({ ...s, [k]: toggle(s[k], x) }))
export const lookUp = (c: string) => setState((s) => ({ ...s, recent: [c, ...s.recent.filter((x) => x !== c)].slice(0, 12) }))
export const markRead = (c: string) => setState((s) => ({ ...s, read: { ...s.read, [c]: Date.now() } }))
export const setLast = (path: string, label: string) => { if (state.last?.path !== path) setState((s) => ({ ...s, last: { path, label } })) }
export const toggleDone = (k: string) => setState((s) => { const d = dayKey(); return { ...s, done: { ...s.done, [d]: toggle(s.done[d] ?? [], k) } } })
export const examDate = (s: State) => s.exams[s.mode] ?? s.exams.med

/** 記錄一次作答並更新該題主要概念的複習排程 */
export function recordAttempt(s: State, q: Question, sel: string[], ok: boolean, c: Confidence, ctx: Attempt['ctx'], now = Date.now()): State {
  const cid = q.concepts[0]
  const next = applyReview(s.srs[cid] as SrsItem | undefined, { q: q.id, ok, conf: c }, dayKey(now), lastExam(s, dayKey(now)))
  const rest = { ...s.srs }
  delete rest[cid]
  return { ...s, attempts: [...s.attempts, { q: q.id, at: now, ok, conf: c, sel, ctx }], srs: next ? { ...rest, [cid]: next } : rest }
}
/** 排程上限：目前模式的考試日；已考完則用中山考試日 */
export const lastExam = (s: State, today: string) => { const d = examDate(s); return d > today ? d : s.exams.nsysu > today ? s.exams.nsysu : null }
export const setReason = (qid: string, reason: string) => setState((s) => { const i = s.attempts.findLastIndex((a) => a.q === qid); if (i < 0) return s; const attempts = [...s.attempts]; attempts[i] = { ...attempts[i], reason }; return { ...s, attempts } })
export const dueConcepts = (s: State, today = dayKey()) => Object.entries(s.srs).filter(([, v]) => v.due <= today).sort((a, b) => a[1].due.localeCompare(b[1].due)).map(([k]) => k)
export const setMode = (mode: Mode) => update({ mode })
export const tomorrow = () => addDays(dayKey(), 1)

export const MAX_IMPORT = 8 * 1024 * 1024
export function parseBackup(text: string): { ok: true; state: State; dropped: number } | { ok: false; error: string } {
  if (text.length > MAX_IMPORT) return { ok: false, error: '檔案超過 8 MB，已拒絕匯入。' }
  let j: unknown
  try { j = JSON.parse(text) } catch { return { ok: false, error: '這不是有效的 JSON 檔案。' } }
  const body = j && typeof j === 'object' && 'app' in j && 'state' in j && (j as { app: unknown }).app === KEY ? (j as { state: unknown }).state : null
  if (!body) return { ok: false, error: '這不是 MIS Exam Lab 的備份檔。' }
  const r = stateSchema.safeParse(body)
  if (!r.success) return { ok: false, error: `備份內容格式不符：${r.error.issues[0].path.join('.')}` }
  const st = r.data, n = st.attempts.length
  const known = (q: string) => questionMap.has(q)
  st.attempts = st.attempts.filter((a) => known(a.q))
  if (st.session && !st.session.ids.every(known)) st.session = null
  if (st.exam && !st.exam.ids.every(known)) st.exam = null
  st.examLog = st.examLog.filter((e) => e.ids.every(known))
  return { ok: true, state: st, dropped: n - st.attempts.length }
}
export const exportBackup = () => JSON.stringify({ app: KEY, exportedAt: new Date().toISOString(), state }, null, 1)
