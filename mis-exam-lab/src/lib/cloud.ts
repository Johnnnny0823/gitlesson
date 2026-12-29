import { useSyncExternalStore } from 'react'
import { join, merge, same, split, type Part, type Parts, type Side } from './merge'
import { applySynced, getSide, onChange } from './store'

/** 私人網頁版的雲端存檔；離線檔與本機開發沒有 window.claude，維持只存本機 */
interface Snap { docs: { id: string; data(): unknown }[]; metadata: { fromCache: boolean; hasPendingWrites: boolean } }
interface Doc { set(d: object): Promise<void>; delete(): Promise<void> }
interface Col { doc(id: string): Doc; limit(n: number): { onSnapshot(next: (s: Snap) => void, err: (e: { code: string }) => void): () => void } }
interface Claude { use(n: 'db'): Promise<{ collection(p: string): Col } | null>; use(n: 'user'): Promise<{ id(): Promise<string | null> } | null>; use(n: 'downloads'): Promise<{ save(x: { filename: string; data: string }): Promise<unknown> } | null> }
export const claude = () => (window as unknown as { claude?: Claude }).claude

export type Sync = 'off' | 'loading' | 'ok' | 'saving' | 'error' | 'full'
let status: Sync = 'off', savedAt = 0
const subs = new Set<() => void>()
const say = (s: Sync) => { if (s === 'ok') savedAt = Date.now(); if (s !== status || s === 'ok') { status = s; subs.forEach((f) => f()) } }
export const useSync = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => status)
export const lastSynced = () => savedAt

const WAIT = 5000
export async function startCloud() {
  const c = claude()
  if (!c?.use) return
  let base = getSide()
  say('loading')
  const slow = setTimeout(() => { if (status === 'loading') say('error') }, 12000)
  let col: Col
  try {
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = await user?.id()
    if (!db || !id) { clearTimeout(slow); say('off'); return }
    col = db.collection(`data/users/${id}`)
  } catch { clearTimeout(slow); say('error'); return }

  let known: Parts | null = null, timer = 0, busy = false, again = false, held: Snap | null = null
  const schedule = (ms = WAIT) => { if (known && !timer) timer = window.setTimeout(() => { timer = 0; void push() }, ms) }
  async function push() {
    if (!known) return
    if (busy) { again = true; return }
    busy = true
    const now: Side = getSide(), want = split(now)
    try {
      const ids = Object.keys(want).filter((k) => known![k]?.json !== want[k].json || known![k].e !== want[k].e)
      if (ids.length) say('saving')
      for (const k of ids) { await col.doc(k).set(want[k]); known[k] = want[k] } // main 在最後
      for (const k of Object.keys(known)) if (!want[k]) { await col.doc(k).delete(); delete known[k] }
      base = now
      say('ok')
    } catch (e) {
      const code = (e as { code?: string }).code
      if (code === 'quota_exceeded' || code === 'invalid_argument') say('full'); else { say('error'); schedule(20000) }
    }
    busy = false
    if (held) { const s = held; held = null; receive(s) }
    if (again) { again = false; schedule(500) }
  }
  function receive(s: Snap) {
    if (s.metadata.fromCache || s.metadata.hasPendingWrites) return // 未經伺服器確認的內容不能當作現況
    if (busy) { held = s; return }
    clearTimeout(slow)
    const parts: Parts = Object.fromEntries(s.docs.map((d) => [d.id, d.data() as Part])), remote = join(parts)
    if (parts.main && !remote) { say('full'); return } // 雲端資料讀不懂：不覆蓋
    known = parts
    const local = getSide()
    if (remote) { const m = merge(local, remote, base); if (!same(m.state, local.state) || m.e !== local.e) applySynced(m); base = getSide() }
    say('ok'); schedule(500)
  }
  col.limit(1000).onSnapshot(receive, () => { clearTimeout(slow); known = null; say('error') })
  onChange(() => schedule())
  const flush = () => { if (document.visibilityState === 'hidden' && timer) { clearTimeout(timer); timer = 0; void push() } }
  document.addEventListener('visibilitychange', flush)
}
