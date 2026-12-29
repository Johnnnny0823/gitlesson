import { describe, expect, it } from 'vitest'
import { byPaper, compareMap, comparisons, conceptMap, concepts, conceptQuestions, isOpen, papers, past, plan, programs, questionMap, topicStats, variants } from '../../src/lib/content'
import { entries, searchTerms } from '../../src/lib/search'

describe('卷別、題量與配分', () => {
  // 111 選54/非46；112、113 全申論；114、115 選60/非40（逐頁看原卷得到）
  const want: Record<number, [number, number]> = { 111: [54, 18], 112: [0, 0], 113: [0, 0], 114: [60, 20], 115: [60, 20] }
  for (const y of [111, 112, 113, 114, 115]) it(`中正資管 MIS ${y}`, () => {
    const qs = byPaper.get(`ccu-mis-${y}`)!, mc = qs.filter((q) => !isOpen(q))
    expect(qs.reduce((a, q) => a + q.points!, 0)).toBe(100)
    expect(mc.reduce((a, q) => a + q.points!, 0)).toBe(want[y][0])
    expect(mc.length).toBe(want[y][1])
    expect(papers.find((p) => p.id === `ccu-mis-${y}`)).toMatchObject({ status: 'verified', program: 'ccu-mis' })
    expect(programs['ccu-mis']).toMatchObject({ subject: expect.stringMatching(/MIS|資訊/) }); expect(programs['ccu-med'].subject).toBe('管理學')
  })
  it('題號不重複，主題合計 500 分', () => {
    expect(new Set(past.map((q) => `${q.paperId}/${q.no}`)).size).toBe(past.length)
    expect(topicStats.reduce((a, t) => a + t.points, 0)).toBe(500)
  })
  it('缺卷誠實標示，且沒有任何題目掛在缺卷上', () => {
    const miss = papers.filter((p) => p.status === 'missing')
    expect(miss.map((p) => p.program).sort()).toEqual([...Array(5).fill('ccu-med'), ...Array(5).fill('nsysu-mis')])
    for (const p of miss) { expect(byPaper.get(p.id) ?? []).toHaveLength(0); expect(p.url).toMatch(/^https?:/) }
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
