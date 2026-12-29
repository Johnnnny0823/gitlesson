import { questionMap } from './content'
import { stateSchema, type Attempt, type State } from './store'

/** 雲端每份文件：e=重設世代（清除或還原備份後遞增），at=最後變更時間，json=內容 */
export interface Part { e: number; at: number; json: string }
export type Parts = Record<string, Part>
export interface Side { state: State; at: number; e: number }

const CHUNK = 500
const sorted = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)))
const byTime = (a: Attempt, b: Attempt) => a.at - b.at || (a.q < b.q ? -1 : a.q > b.q ? 1 : 0)

/** 拆成多份文件（單份上限 256 KiB）；main 最後寫入 */
export function split({ state, at, e }: Side): Parts {
  const { attempts, drafts, examLog, ...rest } = state, out: Parts = {}
  const put = (id: string, v: unknown, t: number) => { out[id] = { e, at: t, json: JSON.stringify(v) } }
  for (let i = 0; i < attempts.length; i += CHUNK) put(`att-${i / CHUNK}`, attempts.slice(i, i + CHUNK), 0)
  for (const [id, d] of Object.entries(drafts)) put(`draft-${id}`, { id, d }, 0)
  for (const x of examLog) put(`exam-${x.key.replace(/[^\w-]/g, '_')}`, x, 0)
  put('main', { ...rest, srs: sorted(rest.srs), read: sorted(rest.read), done: sorted(rest.done) }, at)
  return out
}
/** 還原；沒有 main 或格式不符回傳 null，呼叫端不得據此覆蓋資料 */
export function join(parts: Parts): Side | null {
  const m = parts.main
  if (!m) return null
  try {
    const of = (p: string) => Object.entries(parts).filter(([k, v]) => k.startsWith(p) && v.e === m.e).map(([, v]) => JSON.parse(v.json))
    const r = stateSchema.safeParse({ ...JSON.parse(m.json), attempts: of('att-').flat().sort(byTime), drafts: Object.fromEntries(of('draft-').map((x) => [x.id, x.d])), examLog: of('exam-').sort((a, b) => a.startedAt - b.startedAt) })
    return r.success ? { state: r.data, at: m.at, e: m.e } : null
  } catch { return null }
}

/**
 * 合併兩台裝置的進度。作答、草稿、已讀與模考紀錄取聯集；設定類欄位取較新的一邊，
 * 但本機在 base 之後改過的欄位保留本機（避免剛打開就操作時被舊資料蓋掉）。
 */
export function merge(local: Side, remote: Side, base: Side): Side {
  if (remote.e !== local.e) return remote.e > local.e ? remote : local
  const l = local.state, r = remote.state, remoteNew = remote.at >= base.at, newer = remoteNew ? r : l, older = remoteNew ? l : r
  const out = { ...l } as State
  for (const k of ['mode', 'exams', 'planStart', 'bookmarks', 'flags', 'favs', 'recent', 'session', 'exam', 'last', 'learnMode', 'theme'] as const)
    if (l[k] === base.state[k]) (out as Record<string, unknown>)[k] = newer[k]

  const at = new Map<string, Attempt>()
  for (const a of [...older.attempts, ...newer.attempts]) { const k = `${a.at}|${a.q}`, p = at.get(k); at.set(k, p?.reason && !a.reason ? p : a) }
  out.attempts = [...at.values()].sort(byTime).slice(-20000)

  const last = (s: State) => { const m = new Map<string, number>(); for (const a of s.attempts) { const c = questionMap.get(a.q)?.concepts[0]; if (c) m.set(c, Math.max(m.get(c) ?? 0, a.at)) } return m }
  const ln = last(newer), lo = last(older), srs: State['srs'] = {}
  for (const c of new Set([...Object.keys(l.srs), ...Object.keys(r.srs)])) { const v = ((lo.get(c) ?? 0) > (ln.get(c) ?? 0) ? older : newer).srs[c]; if (v) srs[c] = v }
  out.srs = sorted(srs)

  out.drafts = { ...older.drafts }
  for (const [k, d] of Object.entries(newer.drafts)) if (!out.drafts[k] || d.at >= out.drafts[k].at) out.drafts[k] = d
  out.read = { ...older.read }
  for (const [k, t] of Object.entries(newer.read)) out.read[k] = Math.max(out.read[k] ?? 0, t)
  out.done = { ...older.done, ...newer.done }
  for (const [d, v] of Object.entries(l.done)) if (v !== base.state.done[d]) out.done[d] = v
  const logs = new Map([...older.examLog, ...newer.examLog].map((x) => [x.key, x]))
  for (const x of l.examLog) if (base.state.examLog.every((b) => b !== x)) logs.set(x.key, x)
  out.examLog = [...logs.values()].sort((a, b) => a.startedAt - b.startedAt).slice(-60)
  // 已交卷的模考不能因另一台裝置的舊資料又變成進行中
  if (out.exam && logs.has(out.exam.key)) out.exam = null
  return { state: out, at: Math.max(local.at, remote.at), e: local.e }
}
export const same = (a: State, b: State) => { const x = split({ state: a, at: 0, e: 0 }), y = split({ state: b, at: 0, e: 0 }), k = Object.keys(x); return k.length === Object.keys(y).length && k.every((i) => x[i].json === y[i]?.json) }
