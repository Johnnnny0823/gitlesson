import { expect, test, type Browser } from '@playwright/test'

/** 以共用的假雲端模擬同一人的兩台裝置（正式環境由 claude.ai 提供） */
const device = async (browser: Browser, store: Map<string, unknown>, down = { v: false }) => {
  const c = await browser.newContext(), p = await c.newPage()
  await p.exposeFunction('__get', () => (down.v ? null : [...store].map(([id, d]) => ({ id, d }))))
  await p.exposeFunction('__put', (id: string, d: unknown) => { if (down.v) return false; if (d) store.set(id, d); else store.delete(id); return true })
  await p.addInitScript(() => {
    const w = window as unknown as { __get(): Promise<{ id: string; d: unknown }[] | null>; __put(i: string, d: unknown): Promise<boolean>; claude: unknown }
    const put = async (i: string, d: unknown) => { if (!(await w.__put(i, d))) throw Object.assign(new Error('x'), { code: 'unavailable' }) }
    const col = { doc: (i: string) => ({ set: (d: unknown) => put(i, d), delete: () => put(i, null) }), limit: () => ({ onSnapshot: (next: (s: unknown) => void) => { let seen = ''; const t = setInterval(async () => { const r = await w.__get(), k = JSON.stringify(r); if (r && k !== seen) { seen = k; next({ docs: r.map((x) => ({ id: x.id, data: () => Object.freeze(x.d) })), metadata: { fromCache: false, hasPendingWrites: false } }) } }, 150); return () => clearInterval(t) } }) }
    w.claude = { use: async (n: string) => (n === 'db' ? { collection: () => col } : n === 'user' ? { id: async () => 'u1' } : null) }
  })
  await p.goto('/'); return p
}
const local = (p: import('@playwright/test').Page) => p.evaluate(() => JSON.parse(localStorage.getItem('mis-exam-lab') ?? '{"attempts":[]}'))

test('雲端存檔：換裝置接著讀、清除會同步、離線先存本機再補上', async ({ browser }) => {
  const store = new Map<string, unknown>(), down = { v: false }, a = await device(browser, store)
  await a.goto('/#/practice'); await a.getByLabel('來源').selectOption('variant'); await a.getByRole('button', { name: /^開始練/ }).click(); await a.locator('.opt').first().click(); await a.getByRole('button', { name: '提交：不確定' }).click()
  await expect.poll(() => store.has('att-0') && store.has('main'), { timeout: 15000 }).toBe(true)
  const b = await device(browser, store, down); await expect.poll(async () => (await local(b)).attempts.length).toBe(1); await b.goto('/#/practice/run'); await expect(b.locator('.result')).toBeVisible()
  down.v = true; await b.goto('/#/concept/five-forces'); await b.getByRole('button', { name: '標記已讀' }).click(); await expect(b.getByText('目前連不上雲端存檔')).toBeVisible({ timeout: 15000 }); down.v = false
  await b.reload(); await expect.poll(async () => (await local(a)).read['five-forces'] > 0, { timeout: 15000 }).toBe(true)
  await a.goto('/#/settings'); await expect(a.getByText(/雲端存檔：已同步/)).toBeVisible(); await a.getByRole('button', { name: '清除全部進度' }).click(); await a.getByRole('button', { name: '確定清除' }).click()
  await expect.poll(async () => (await local(b)).attempts.length, { timeout: 15000 }).toBe(0); expect([...store.keys()]).toEqual(['main'])
})
