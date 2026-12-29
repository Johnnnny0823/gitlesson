import { describe, expect, it } from 'vitest'
import { byPaper, compareMap, comparisons, conceptMap, concepts, conceptQuestions, isOpen, papers, past, plan, programs, questionMap, topicStats, variants } from '../../src/lib/content'
import { entries, searchTerms } from '../../src/lib/search'

describe('卷別、題量與配分', () => {
  // [選擇配分, 選擇題數, 非選小題數]，逐頁看原卷得到
  const want: Record<string, Record<number, [number, number, number]>> = {
    'ccu-mis': { 111: [54, 18, 6], 112: [0, 0, 12], 113: [0, 0, 8], 114: [60, 20, 4], 115: [60, 20, 4] },
    'ccu-med': { 111: [57, 19, 5], 112: [0, 0, 12], 113: [60, 20, 4], 114: [60, 20, 5], 115: [60, 20, 4] },
    'nsysu-mis': { 111: [0, 0, 16], 112: [0, 0, 12], 113: [20, 10, 8], 114: [20, 10, 8], 115: [100, 50, 0] },
  }
  for (const [program, years] of Object.entries(want)) for (const [y, [pts, n, open]] of Object.entries(years)) it(`${program} ${y}`, () => {
    const qs = byPaper.get(`${program}-${y}`)!, mc = qs.filter((q) => !isOpen(q))
    expect(qs.reduce((a, q) => a + q.points!, 0)).toBe(100)
    expect([mc.reduce((a, q) => a + q.points!, 0), mc.length, qs.length - mc.length]).toEqual([pts, n, open])
    expect(papers.find((p) => p.id === `${program}-${y}`)).toMatchObject({ status: 'verified', program, url: expect.stringMatching(/^https:/) })
  })
  it('題號不重複，每個考科主題合計 500 分', () => {
    expect(programs['ccu-med'].subject).toBe('管理學')
    expect(new Set(past.map((q) => `${q.paperId}/${q.no}`)).size).toBe(past.length)
    for (const p of Object.keys(programs)) expect(topicStats[p].reduce((a, t) => a + t.points, 0), p).toBe(500)
  })
  it('三個考科的題目與統計不混用', () => { for (const [p, st] of Object.entries(topicStats)) for (const t of st) for (const q of t.items) expect(q.paperId!.startsWith(`${p}-`)).toBe(true) })
  it('中正原題有翻譯；同題號不同考科的原文不互相覆蓋', () => {
    const orig = past.filter((q) => q.stem); for (const q of orig) if (q.lang === 'en') expect(q.zh, q.id).toBeTruthy()
    if (orig.length) expect(new Set(['ccu-mis-115-1', 'ccu-med-115-1', 'nsysu-mis-115-1'].map((id) => questionMap.get(id)!.stem)).size).toBe(3)
  })
  it('自編題不冒充考古題', () => { for (const q of variants) { expect(q.kind).toBe('variant'); expect(q.paperId ?? null).toBeNull(); expect(q.answerSource).not.toMatch(/官方答案/) } })
})
describe('答案與解析', () => {
  it('答案 ID 都存在，每個選項都有解析', () => { for (const q of [...past, ...variants].filter((x) => !isOpen(x))) { expect(q.answerIds.length, q.id).toBeGreaterThan(0); for (const a of q.answerIds) expect(q.options.some((o) => o.id === a), q.id).toBe(true); for (const o of q.options) expect(o.why?.length, q.id).toBeGreaterThan(3); if (q.type !== 'multiple') expect(q.answerIds, q.id).toHaveLength(1) } })
  it('申論得分點加總等於配分，範文與骨架齊全', () => { for (const q of [...past, ...variants].filter(isOpen)) { expect(q.rubric!.reduce((a, r) => a + r.pts, 0), q.id).toBeCloseTo(q.points!); expect(q.bone!.length, q.id).toBeGreaterThan(1); expect(q.full!.length, q.id).toBeGreaterThan(q.short!.length) } })
})
describe('概念連結', () => {
  it('題目、比較表、先備概念與計畫都指向存在的內容', () => {
    for (const q of questionMap.values()) for (const c of q.concepts) expect(conceptMap.has(c), q.id).toBe(true)
    for (const c of concepts) { expect(compareMap.has(c.cmp), c.id).toBe(true); for (const p of c.pre) expect(conceptMap.has(p), c.id).toBe(true); expect(conceptQuestions(c.id).filter((q) => q.kind === 'variant').length, c.id).toBeGreaterThanOrEqual(2) }
    expect(plan.days).toHaveLength(15)
    for (const d of plan.days) for (const c of [...d.main, ...d.mgmt]) expect(conceptMap.has(c)).toBe(true)
  })
  it('比較表每列欄數一致', () => { for (const t of comparisons) for (const r of t.rows) expect(r.cells, t.id).toHaveLength(t.cols.length) })
  it('名詞鍵不重複', () => expect(new Set(entries.map((e) => e.key)).size).toBe(entries.length))
  for (const [q, id] of [['RBAC', /權|存取|RBAC/], ['長鞭', /長鞭/], ['TPS', /TPS|交易/], ['sunk cost', /沉沒/]] as const) it(`搜尋「${q}」第一筆正確`, () => { const e = searchTerms(q)[0]; expect(`${e.zh}${e.def}${e.abbr}`).toMatch(id) })
})
