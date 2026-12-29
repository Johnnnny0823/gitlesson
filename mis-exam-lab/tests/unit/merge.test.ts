import { describe, expect, it } from 'vitest'
import { past, usable, isOpen, variants } from '../../src/lib/content'
import { join, merge, same, split, type Side } from '../../src/lib/merge'
import { initial, recordAttempt, type State } from '../../src/lib/store'

const [q1, q2] = variants.filter((q) => usable(q) && !isOpen(q)).filter((q, i, a) => a.findIndex((x) => x.concepts[0] === q.concepts[0]) === i)
const T = Date.parse('2027-01-02T10:00:00'), side = (state: State, at: number, e = 0): Side => ({ state, at, e })
const draft = (text: string, at: number) => ({ text, checked: [], secs: 0, hint: 0, at, submitted: false })

describe('雲端進度合併', () => {
  it('拆分後可完整還原，單份不超過 256 KiB', () => {
    let s = initial(); for (let i = 0; i < 3000; i++) s = { ...s, attempts: [...s.attempts, { q: q1.id, at: T + i, ok: true, conf: 'sure', sel: ['a'], ctx: 'practice', reason: '粗心或猜測' }] }
    s = { ...s, drafts: { [past[0].id]: draft('字'.repeat(20000), T) } }
    const p = split(side(s, 5)); expect(Math.max(...Object.values(p).map((x) => new TextEncoder().encode(x.json).length))).toBeLessThan(250 * 1024)
    expect(Object.keys(p).at(-1)).toBe('main'); expect(same(join(p)!.state, s)).toBe(true); expect(join(p)!.at).toBe(5)
  })
  it('缺 main 或內容壞掉時不回傳資料', () => { expect(join({})).toBeNull(); expect(join({ main: { e: 0, at: 1, json: '{bad' } })).toBeNull(); expect(join({ main: { e: 0, at: 1, json: '{}' } })).toBeNull() })
  it('兩台裝置各自作答：取聯集，複習排程不遺失，且兩邊結果一致', () => {
    const b = initial(), A = side(recordAttempt(b, q1, ['a'], false, 'unsure', 'practice', T), T), B = side(recordAttempt(b, q2, ['a'], false, 'unsure', 'practice', T + 9), T + 9)
    const m = merge(A, B, side(b, 1)), n = merge(B, A, side(b, 1))
    expect(m.state.attempts.map((x) => x.q)).toEqual([q1.id, q2.id]); expect(Object.keys(m.state.srs).sort()).toEqual([q1.concepts[0], q2.concepts[0]].sort())
    expect(n.state.attempts).toEqual(m.state.attempts); expect(n.state.srs).toEqual(m.state.srs); expect(same(merge(m, m, m).state, m.state)).toBe(true)
  })
  it('新裝置剛打開就操作：保留剛改的欄位，其餘用雲端', () => {
    const b = initial(), cloud = side({ ...b, planStart: '2026-12-20', theme: 'dark', mode: 'nsysu' }, T), local = side({ ...b, mode: 'ccu', last: { path: '/x', label: 'x' } }, T + 99)
    const m = merge(local, cloud, side(b, 0)).state
    expect(m).toMatchObject({ planStart: '2026-12-20', theme: 'dark', mode: 'ccu', last: { path: '/x' } })
  })
  it('申論取較新草稿；清除進度不會被舊資料復原', () => {
    const b = initial(), old = side({ ...b, drafts: { x: draft('舊', 1) } }, T + 50), neu = side({ ...b, drafts: { x: draft('新', 2) } }, T)
    expect(merge(old, neu, side(b, 0)).state.drafts.x.text).toBe('新'); expect(merge(neu, old, side(b, 0)).state.drafts.x.text).toBe('新')
    const wiped = side(b, T, 7); expect(merge(old, wiped, old).state.drafts).toEqual({}); expect(merge(wiped, old, wiped).state.drafts).toEqual({})
  })
})
