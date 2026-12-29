import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

interface Q { id: string; type: string; kind: string; stem: string | null; answerIds: string[]; options: { id: string; text: string | null }[]; concepts: string[]; year?: number; paperId?: string; summary: string }
const data = JSON.parse(readFileSync('src/data/content.json', 'utf8')) as { questions: Q[] }
const byId = new Map(data.questions.map((q) => [q.id, q])), originals = data.questions.some((q) => q.kind === 'past' && q.stem)
const errors = new WeakMap<Page, string[]>()
const state = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('mis-exam-lab') ?? '{}'))
const seed = async (p: Page, patch: Record<string, unknown>) => { await p.goto('/'); await p.evaluate((x) => { const k = 'mis-exam-lab', s = JSON.parse(localStorage.getItem(k)!); localStorage.setItem(k, JSON.stringify({ ...s, ...x })) }, patch) }
const cur = async (p: Page) => { const s = await state(p); return byId.get(s.session.ids[s.session.i])! }
const option = (p: Page, q: Q, right: boolean) => { const o = q.options.filter((x) => q.answerIds.includes(x.id) === right)[0]; return p.locator('.opt').filter({ hasText: o.text! }).first() }

test.beforeEach(async ({ page }) => { const e: string[] = []; errors.set(page, e); page.on('pageerror', (x) => e.push(x.message)); page.on('console', (m) => { if (m.type() === 'error') e.push(m.text()) }); await page.goto('/'); await page.evaluate(() => localStorage.setItem('mis-exam-lab-touch', '1')); await page.locator('[role=group][aria-label=考試模式] button').first().click() })
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]) })

const ROUTES = ['/', '/map', '/learn', ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [`/learn/${n}`, `/sheets/${n}`]), '/concept/rag-finetuning', '/concept/five-forces', '/papers', '/papers?program=ccu-mis', '/papers?program=nsysu-mis', '/practice', '/diagnostic', '/compare', '/glossary', '/essay', `/essay/${data.questions.find((q) => q.paperId === 'ccu-mis-113')!.id}`, '/exam', '/review', '/sheets', '/speed/5', '/settings', '/sources', '/more', '/nope']
for (const part of [0, 1, 2]) test(`所有頁面都有內容、不水平溢出（${part + 1}/3）`, async ({ page }) => {
  for (const r of ROUTES.filter((_, i) => i % 3 === part)) { await page.goto(`/#${r}`); await expect(page.locator('main h1').first()).toBeVisible(); const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); expect(o, r).toBeLessThanOrEqual(0); expect((await page.locator('main').innerText()).length, r).toBeGreaterThan(20) }
})
test('完整流程：學新詞 → 練題 → 答錯 → 看概念 → 變化題 → 進度保存', async ({ page }) => {
  await page.goto('/#/glossary'); await page.getByLabel('搜尋名詞').fill('RAG'); await page.keyboard.press('Enter')
  const drawer = page.getByRole('dialog'); await expect(drawer).toBeVisible(); await drawer.getByRole('link', { name: '看完整知識卡' }).click()
  await expect(page.locator('main h1')).toContainText('RAG'); await page.getByRole('button', { name: /題確認$/ }).last().click()
  const q = await cur(page); await expect(page.getByText('一句考點')).toHaveCount(0); await expect(page.getByText('正確答案')).toHaveCount(0)
  await option(page, q, false).click(); await page.getByRole('button', { name: '提交：不確定' }).click()
  await expect(page.getByText('還沒對，看一下差在哪')).toBeVisible(); await expect(page.locator('.opt.right')).toContainText('正確答案'); await page.getByRole('button', { name: '容易混淆' }).click()
  let s = await state(page); expect(s.attempts).toHaveLength(1); expect(s.attempts[0]).toMatchObject({ ok: false, reason: '容易混淆' }); expect(s.srs[q.concepts[0]].stage).toBe(0)
  await page.getByRole('button', { name: /同觀念、不同情境/ }).click(); const v = await cur(page); expect(v.id).not.toBe(q.id)
  for (const id of v.answerIds) await page.locator('.opt').filter({ hasText: v.options.find((o) => o.id === id)!.text! }).first().click()
  await page.getByRole('button', { name: '提交：我懂' }).click(); await expect(page.getByText('✓ 答對了')).toBeVisible()
  await page.reload(); await expect(page.getByText('✓ 答對了')).toBeVisible(); s = await state(page); expect(s.attempts).toHaveLength(2)
  await page.goto('/#/review'); await page.getByRole('button', { name: '最近錯' }).click(); await expect(page.locator('main .list li')).toHaveCount(1)
})
test('首頁兩次點擊內開始讀', async ({ page }) => { await page.locator('.next a').first().click(); await expect(page.getByRole('heading', { name: '怎麼運作' })).toBeVisible() })
test('練習中開名詞抽屜，不丟選擇也不洩漏答案；Esc 關閉並還原焦點', async ({ page }) => {
  const q = data.questions.find((x) => x.kind === 'variant' && x.type === 'single' && /ERP|RAG/.test(x.stem!))!; await seed(page, { session: { title: 't', ids: [q.id], i: 0, answers: {}, orders: { [q.id]: q.options.map((o) => o.id) }, ctx: 'practice' } })
  await page.goto('/#/practice/run'); await page.reload(); await option(page, q, true).click(); await page.getByText('看不懂的詞').click(); const chip = page.locator('details .chip').first(); await chip.click()
  const d = page.getByRole('dialog'); await expect(d).toBeVisible(); await expect(d).not.toContainText('正確答案'); await page.keyboard.press('Escape'); await expect(d).toHaveCount(0); await expect(chip).toBeFocused(); await expect(page.locator('.opt input:checked')).toHaveCount(1)
})
test('三個考科各自五年、題數正確、不互相混用', async ({ page }) => {
  for (const [name, p, n] of [['中正醫資 管理學', 'ccu-med', 109], ['中正資管 MIS', 'ccu-mis', 92], ['中山資管 MIS', 'nsysu-mis', 114]] as const) {
    await page.goto(`/#/papers?program=${p}`); await expect(page.getByRole('group', { name: '考科' }).getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByLabel('整份卷').getByRole('button')).toHaveCount(5); await expect(page.getByRole('status').first()).toHaveText(`${n} 小題，共 500 分`)
  }
})
test('中山複選真題：少選不算對，全選才對', async ({ page }) => {
  test.skip(!originals, '公開版沒有原題文字')
  const q = byId.get('nsysu-mis-114-8')!; await seed(page, { session: { title: 't', ids: [q.id], i: 0, answers: {}, orders: { [q.id]: q.options.map((o) => o.id) }, ctx: 'practice' } }); await page.goto('/#/practice/run'); await page.reload()
  await expect(page.locator('.opt input[type=checkbox]')).toHaveCount(4); await option(page, q, true).click(); await page.getByRole('button', { name: '提交：我懂' }).click(); await expect(page.getByText('還沒對，看一下差在哪')).toBeVisible(); await expect(page.locator('.opt.right')).toHaveCount(2)
})
test('考古題：連續改兩個篩選，前一個不會遺失', async ({ page }) => {
  await page.goto('/#/papers?program=ccu-med'); await expect(page.getByRole('button', { name: /^115 年/ })).toBeVisible()
  await page.evaluate(() => { // 同一個工作內觸發兩次變更，畫面來不及重繪
    [...document.querySelectorAll('button')].find((b) => b.textContent!.startsWith('115 年'))!.click()
    const s = [...document.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === 'choice'))!
    s.value = 'choice'; s.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await expect(page.getByRole('status').first()).toHaveText('20 小題，共 60 分')
})
test('考古題：篩選年度與題型', async ({ page }) => {
  await page.goto('/#/papers?program=ccu-med'); await page.getByRole('button', { name: /^115 年/ }).click(); await page.getByLabel('題型').selectOption('choice'); await expect(page.getByRole('status').first()).toHaveText('20 小題，共 60 分')
  test.skip(!originals, '公開版沒有原題文字')
  await page.getByRole('button', { name: '依序練 20 題選擇' }).click(); await expect(page.locator('.q-stem')).toBeVisible(); await expect(page.getByText('中正醫資 管理學 115 選擇題')).toBeVisible()
})
test('模考：不洩漏、不能離開、重新整理不中斷、交卷才有解析', async ({ page }) => {
  await page.goto('/#/exam'); await page.getByRole('button', { name: '依歷史權重抽題' }).click(); await expect(page.locator('.exam-bar')).toBeVisible()
  await expect(page.locator('main details')).toHaveCount(0); await expect(page.getByText('看繁中翻譯')).toHaveCount(0); await expect(page.getByText(/答案有爭議|一句考點|難度/)).toHaveCount(0)
  await page.locator('.opt').first().click(); await expect(page.locator('.opt.right')).toHaveCount(0); const before = (await state(page)).exam
  await page.goto('/#/glossary'); await expect(page.locator('.exam-bar')).toBeVisible(); await page.reload(); await expect(page.locator('.opt input:checked')).toHaveCount(1); expect((await state(page)).exam.startedAt).toBe(before.startedAt)
  await page.getByRole('button', { name: '暫停' }).click(); await expect(page.locator('.opt')).toHaveCount(0); const t = await page.getByRole('timer').innerText(); await page.waitForTimeout(1500); expect(await page.getByRole('timer').innerText()).toBe(t); await page.getByRole('button', { name: '繼續作答' }).click()
  await page.getByRole('button', { name: '交卷', exact: true }).click(); await expect(page.getByText('還有 19 題沒作答')).toBeVisible(); await page.getByRole('button', { name: '交卷並看結果' }).click()
  await expect(page.locator('main h1')).toHaveText('模考結果'); expect((await state(page)).attempts).toHaveLength(1); await page.locator('details.fold summary').first().click(); await expect(page.getByText('一句考點').first()).toBeVisible()
})
test('模考時間到自動交卷', async ({ page }) => {
  await page.goto('/#/exam'); await page.getByRole('button', { name: '依歷史權重抽題' }).click(); await expect(page.locator('.exam-bar')).toBeVisible(); const s = await state(page)
  await seedRaw(page, { ...s, exam: { ...s.exam, startedAt: s.exam.startedAt - s.exam.duration * 1000 + 1500 } }); await page.reload(); await expect(page.locator('main h1')).toHaveText('模考結果', { timeout: 8000 })
})
const seedRaw = (p: Page, s: unknown) => p.evaluate((x) => localStorage.setItem('mis-exam-lab', JSON.stringify(x)), s)
test('歷年整卷：順序、配分、不能暫停', async ({ page }) => {
  test.skip(!originals, '公開版沒有原題文字')
  await page.goto('/#/exam'); await page.getByRole('button', { name: '開始作答' }).first().click(); await expect(page.locator('.exam-bar')).toBeVisible(); await expect(page.getByRole('button', { name: '暫停' })).toHaveCount(0); await expect(page.getByText(/原題號/)).toBeVisible()
  await page.getByRole('button', { name: '放棄這次模考' }).click(); await page.getByRole('button', { name: '放棄，不留紀錄' }).click(); await expect(page.locator('main h1')).toHaveText('模擬考')
})
test('申論：草稿保存、逐層提示、自評', async ({ page }) => {
  await page.goto('/#/essay'); await page.getByRole('button', { name: /自編申論/ }).click(); await page.locator('main .list a').first().click(); await expect(page.getByText('完整範文（非官方）')).toHaveCount(0); await expect(page.getByRole('button', { name: '寫好了，自己評分' })).toBeDisabled()
  await page.getByLabel('你的答案').fill('我的草稿內容'); await page.reload(); await expect(page.getByLabel('你的答案')).toHaveValue('我的草稿內容')
  await expect(page.getByRole('button', { name: /4\. 看完整範文/ })).toBeDisabled(); for (const n of [1, 2, 3, 4]) await page.getByRole('button', { name: new RegExp(`^${n}\\.`) }).click(); await expect(page.getByText('完整範文（非官方）')).toBeVisible()
  await page.getByRole('button', { name: '寫好了，自己評分' }).click(); await page.locator('label.check input').first().check(); await expect(page.getByText(/^自評 [1-9]/)).toBeVisible()
})
test('備份：匯出、清除、匯入；壞檔拒絕；內容不當 HTML 執行', async ({ page }) => {
  await seed(page, { favs: ['erp'], drafts: { 'v1-99': { text: '<img src=x onerror=alert(1)>', checked: [], secs: 1, hint: 0, at: 1, submitted: false } } }); await page.reload(); await page.goto('/#/settings')
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '下載完整備份' }).click()]); const text = readFileSync((await dl.path())!, 'utf8')
  await page.getByRole('button', { name: '清除全部進度' }).click(); await page.getByRole('button', { name: '確定清除' }).click(); expect((await state(page)).favs).toEqual([])
  const up = (b: string) => page.getByLabel('備份檔').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(b) })
  await up('{bad'); await expect(page.getByRole('alert')).toContainText('不是有效的 JSON'); await up(text); await page.getByRole('button', { name: '取代目前進度', exact: true }).click(); expect((await state(page)).favs).toEqual(['erp'])
})
test('比較專區：選欄位與遮答案', async ({ page }) => {
  await page.goto('/#/compare'); const n = await page.locator('main fieldset input').count(); expect(n).toBeGreaterThanOrEqual(2); await page.getByRole('button', { name: '遮住答案自測' }).click(); const h = page.locator('main table .hidecell').first(); await expect(h).toBeVisible(); await h.click(); await expect(page.getByRole('button', { name: '重新遮住' })).toBeVisible()
})
test('模式切換：各用自己的統計，重新整理後保留', async ({ page }) => {
  await expect(page.getByText('中正醫資 管理學 原卷 5／5')).toBeVisible(); await expect(page.getByText(/各年占分：111 年 100 分/)).toBeVisible(); await page.locator('.freq').first().click(); await expect(page.locator('.freq + .panel .list li').first()).toContainText('中正醫資')
  await page.getByRole('button', { name: /中山/ }).first().click(); await expect(page.getByText('中山資管 MIS 原卷 5／5')).toBeVisible(); await expect(page.getByText(/各年占分/)).toHaveCount(0); await page.locator('.freq').first().click(); await expect(page.locator('.freq + .panel .list li').first()).toContainText('中山資管'); await page.reload(); await expect(page.getByText('中山資管 MIS 原卷 5／5')).toBeVisible()
})
test('互動練習：長鞭、雲端責任、RAG 拒答、釣魚控制', async ({ page }) => {
  await page.goto('/#/learn/5'); await expect(page.getByText(/工廠看到的變動約是/)).toBeVisible(); await page.getByLabel(/共享 POS/).check(); await expect(page.getByText(/不再層層加碼/)).toBeVisible()
  await page.goto('/#/learn/2'); await page.getByRole('button', { name: '作業系統由你負責' }).click(); await expect(page.getByText('✓ 正確').first()).toBeVisible()
  await page.goto('/#/learn/4'); await page.getByRole('button', { name: '公司明年會不會搬家？' }).click(); await expect(page.getByText(/會拒答是優點/)).toBeVisible()
  await page.goto('/#/learn/6'); for (const n of ['多因素驗證', '異常登入警示', '明定通報窗口', '依職務做情境演練']) await page.getByLabel(new RegExp(n)).check(); await expect(page.getByText(/六個面向都有涵蓋/)).toBeVisible()
})
test('純鍵盤可以作答並前進', async ({ page }) => {
  const q = data.questions.find((x) => x.id === 'v1-01')!; await seed(page, { session: { title: 't', ids: [q.id, 'v1-02'], i: 0, answers: {}, orders: { [q.id]: q.options.map((o) => o.id), 'v1-02': byId.get('v1-02')!.options.map((o) => o.id) }, ctx: 'practice' } })
  await page.goto('/#/practice/run'); await page.reload(); const tab = async (ok: () => Promise<boolean>) => { for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); if (await ok()) return } throw new Error('Tab 到不了目標') }
  await tab(() => page.evaluate(() => document.activeElement?.matches('.opt input') ?? false)); await page.keyboard.press('Space'); await expect(page.locator('.opt input:checked')).toHaveCount(1)
  await tab(() => page.evaluate(() => (document.activeElement?.textContent ?? '').startsWith('提交：我懂'))); await page.keyboard.press('Enter'); await expect(page.locator('.result')).toBeVisible(); await tab(() => page.evaluate(() => (document.activeElement?.textContent ?? '').startsWith('下一題'))); await page.keyboard.press('Enter'); await expect(page.getByText('第 2 題／共 2 題')).toBeVisible()
})
