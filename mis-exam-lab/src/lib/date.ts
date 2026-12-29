/** 以使用者當地日期運算的 yyyy-mm-dd */
export const dayKey = (t: number | Date = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const noon = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime() }
export const addDays = (k: string, n: number) => dayKey(noon(k) + n * 86400000)
export const diffDays = (from: string, to: string) => Math.round((noon(to) - noon(from)) / 86400000)
export const clock = (sec: number) => { const s = Math.max(0, Math.floor(sec)); const h = Math.floor(s / 3600); const p = (n: number) => String(n).padStart(2, '0'); return `${h ? `${h}:` : ''}${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}` }
