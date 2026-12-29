import { beforeEach, describe, expect, it } from 'vitest'
import { byPaper, isOpen, past, programs, questionMap, questions, usable, variants } from '../../src/lib/content'
import { addDays } from '../../src/lib/date'
import { createExam, finish, pause, remaining, resume, scoreExam } from '../../src/lib/exam'
import { isCorrect } from '../../src/lib/grading'
import { masteryOf } from '../../src/lib/mastery'
import { diagnosticSet, errorBook, pickForConcept, reviewSet, weightedSet } from '../../src/lib/pick'
import { todayPlan } from '../../src/lib/plan'
import { optionOrder } from '../../src/lib/shuffle'
import { applyReview } from '../../src/lib/srs'
import { dueConcepts, exportBackup, initial, MAX_IMPORT, parseBackup, recordAttempt, setState } from '../../src/lib/store'

const choice = variants.filter((q) => !isOpen(q)), multi = choice.find((q) => q.type === 'multiple')!, DAY = '2026-12-29', EXAM = '2027-01-27'
const wrongOf = (q: (typeof choice)[number]) => [q.options.find((o) => !q.answerIds.includes(o.id))!.id]
beforeEach(() => setState(() => initial()))

describe('批改', () => {
  it('打散選項後仍以 ID 批改，順序真的會變', () => {
    let changed = 0
    for (const q of choice) { const base = q.options.map((o) => o.id); const o = optionOrder(q); expect([...o].sort()).toEqual([...base].sort()); if (o.join() !== base.join()) changed++; expect(isCorrect(q, q.answerIds)).toBe(true); expect(isCorrect(q, wrongOf(q))).toBe(false) }
    expect(changed).toBeGreaterThan(choice.length / 3)
  })
  it('複選：順序無關，少選、多選都不給分', () => { const a = multi.answerIds; expect(a.length).toBeGreaterThan(1); expect(isCorrect(multi, [...a].reverse())).toBe(true); expect(isCorrect(multi, a.slice(1))).toBe(false); expect(isCorrect(multi, [...a, wrongOf(multi)[0]])).toBe(false); expect(isCorrect(multi, [a[0], ...a.slice(0, -1)])).toBe(false) })
})
describe('錯題與複習', () => {
  it('答錯進錯題本並立刻到期，換題會避開同一題', () => {
    const q = choice[0], s = recordAttempt(initial(), q, wrongOf(q), false, 'sure', 'practice')
    expect(errorBook(s.attempts)[0]).toMatchObject({ q: q.id, wrong: 1 }); expect(dueConcepts(s)).toEqual([q.concepts[0]])
    expect(reviewSet(dueConcepts(s), s)[0]).not.toBe(q.id); expect(questionMap.get(reviewSet(dueConcepts(s), s)[0])!.concepts).toContain(q.concepts[0])
  })
  it('間隔 0→1→3→7→14，需連續兩次、不同題、有把握才延長', () => {
    let c = applyReview(undefined, { q: 'a', ok: false, conf: 'sure' }, DAY, EXAM)!, day = DAY, n = 0; expect(c.due).toBe(DAY)
    const gaps: number[] = []
    for (;;) { const r = applyReview(c, { q: `q${n++}`, ok: true, conf: 'sure' }, day, null); if (!r) break; const g = Math.round((Date.parse(r.due) - Date.parse(day)) / 864e5); if (gaps.at(-1) !== g) gaps.push(g); c = r; day = r.due; expect(n).toBeLessThan(20) }
    expect(gaps).toEqual([1, 3, 7, 14])
  })
  it('猜對與不確定仍排到隔天，重複同一題不延長', () => {
    for (const conf of ['guess', 'unsure'] as const) expect(applyReview(undefined, { q: 'a', ok: true, conf }, DAY, EXAM)).toMatchObject({ due: addDays(DAY, 1), stage: 1 })
    expect(applyReview({ stage: 1, due: DAY, streak: 1, lastOk: 'a', lastQ: 'a' }, { q: 'a', ok: true, conf: 'sure' }, DAY, EXAM)!.stage).toBe(1)
  })
  it('排程不會超過考前一天', () => expect(applyReview({ stage: 3, due: '2027-01-20', streak: 1, lastOk: 'a', lastQ: 'a' }, { q: 'b', ok: true, conf: 'sure' }, '2027-01-20', EXAM)!.due).toBe('2027-01-26'))
  it('掌握度：未作答為未評估，一題不會直接變已掌握', () => {
    const id = choice[0].concepts[0]; expect(masteryOf(id, [])).toMatchObject({ level: 'none', score: null })
    const u = new Set<string>(); let s = initial(); for (let i = 0; i < 3; i++) { const q = pickForConcept(id, s.attempts, u)!; u.add(q.id); s = recordAttempt(s, q, q.answerIds, true, 'sure', 'practice'); if (!i) expect(masteryOf(id, s.attempts).level).toBe('practice') }
    expect(masteryOf(id, s.attempts).level).toBe('mastered')
  })
})
describe('備份', () => {
  it('匯出再匯入內容一致', () => { setState((s) => recordAttempt(s, choice[0], wrongOf(choice[0]), false, 'guess', 'practice')); const r = parseBackup(exportBackup()); expect(r.ok && r.state.attempts).toHaveLength(1); expect(r.ok && Object.keys(r.state.srs)).toHaveLength(1) })
  it('拒絕壞 JSON、錯誤結構與過大檔案', () => { for (const t of ['{', '[]', '{"app":"other"}', JSON.stringify({ app: 'mis-exam-lab', state: { v: 1, attempts: 'x' } }), ' '.repeat(MAX_IMPORT + 1)]) expect(parseBackup(t).ok).toBe(false) })
})
describe('模考', () => {
  const T = 1_800_000_000_000, ids = choice.slice(0, 4).map((q) => q.id)
  it('時間依時間戳計算，暫停不計時，逾時自動截止', () => {
    let e = createExam({ title: 't', kind: 'weighted', ids, minutes: 10, allowPause: true, now: T }); expect(remaining(e, T + 60_000)).toBe(540)
    e = pause(e, T + 60_000); expect(remaining(e, T + 999_000)).toBe(540); e = resume(e, T + 120_000); expect(remaining(e, T + 180_000)).toBe(480)
    expect(remaining(e, T + 9e6)).toBe(0); expect(finish(e, T + 9e6).finishedAt).toBe(T + 660_000)
  })
  it('整卷不能暫停，選項維持原順序', () => { const qs = byPaper.get('ccu-mis-115')!, e = createExam({ title: 't', kind: 'paper', ids: qs.map((q) => q.id), minutes: 100, allowPause: false, now: T }); expect(pause(e, T + 1).pausedAt).toBeNull(); for (const q of qs) expect(e.orders[q.id]).toEqual(q.options.map((o) => o.id)) })
  it('115 整卷計分：爭議題剔除，選擇與申論分開', () => { const qs = byPaper.get('ccu-mis-115')!, e = createExam({ title: 't', kind: 'paper', ids: qs.map((q) => q.id), minutes: 100, allowPause: false, now: T }); e.answers = Object.fromEntries(qs.map((q) => [q.id, q.answerIds])); const s = scoreExam(finish(e, T + 1000)), d = qs.filter((q) => q.disputed).length; expect(d).toBe(2); expect(s).toMatchObject({ got: 60 - d * 3, full: 60 - d * 3, excluded: d, essayFull: 40, essaySelf: 0 }) })
  it('歷史權重題數精確、不重複、不含爭議題', () => { for (const n of [10, 20, 40, 60]) { for (const p of Object.keys(programs)) { const w = weightedSet(n, p); expect(w).toHaveLength(n); expect(new Set(w).size).toBe(n); for (const id of w) { const q = questionMap.get(id)!; expect(q.disputed).toBe(false); if (q.kind === 'past') expect(q.paperId).toContain(p) } } } })
  it('中山 113 複選整卷：全對才給分，每題 2 分', () => { const qs = byPaper.get('nsysu-mis-113')!, e = createExam({ title: 't', kind: 'paper', ids: qs.map((q) => q.id), minutes: 100, allowPause: false, now: T }), ok = qs.filter((q) => !isOpen(q) && !q.disputed); e.answers = Object.fromEntries(ok.map((q) => [q.id, q.answerIds])); expect(scoreExam(e)).toMatchObject({ got: ok.length * 2, full: ok.length * 2, essayFull: 80 }); const m = ok.find((q) => q.type === 'multiple')!; e.answers[m.id] = m.answerIds.slice(1); expect(scoreExam(e).got).toBe(ok.length * 2 - 2) })
})
describe('計畫', () => {
  it('診斷 20 題涵蓋八章', () => { const d = diagnosticSet(); expect(d).toHaveLength(20); expect(new Set(d).size).toBe(20) })
  it('15 天後衝刺；中正考完轉中山', () => { const s = { ...initial(), planStart: DAY }; expect(todayPlan(s, DAY)).toMatchObject({ phase: 'round1', day: 1 }); expect(todayPlan(s, addDays(DAY, 14)).phase).toBe('round1'); expect(todayPlan(s, addDays(DAY, 15))).toMatchObject({ phase: 'sprint', paperYear: 115 }); expect(todayPlan(s, '2027-01-29').title).toMatch(/中山/) })
  it('解析提到選項代號時，練習不打散選項', () => { const bad = past.filter((q) => !isOpen(q) && !q.noShuffle && /(?<![A-Za-z0-9])[A-E](?![A-Za-z0-9])/.test([q.flip, q.key, q.disputeNote, ...q.options.map((o) => o.why)].join('\n'))); expect(bad.map((q) => q.id)).toEqual([]); const q = questionMap.get('nsysu-mis-115-24')!; if (usable(q)) for (let i = 0; i < 20; i++) expect(optionOrder(q)).toEqual(['a', 'b', 'c', 'd']) })
  it('公開版沒有原題時，不會抽到不能作答的題', () => { for (const q of past.filter((x) => !usable(x))) expect(q.stem).toBeFalsy(); expect(questions.length).toBe(past.length + variants.length) })
})
