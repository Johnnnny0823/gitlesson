import { concepts } from './content'
import type { Concept } from './types'

const norm = (s: string) => s.toLowerCase().replace(/[\s\-_/／（）()'’.]/g, '')
export interface Entry { key: string; zh: string; en: string; abbr: string; def: string; concept: Concept; isCard: boolean; hay: string[] }
export const entries: Entry[] = concepts.flatMap((c) => [
  { key: c.id, zh: c.zh, en: c.en, abbr: c.abbr, def: c.one, concept: c, isCard: true, hay: [c.zh, c.en, c.abbr, ...c.alias].filter(Boolean).map(norm) },
  ...c.terms.map((t, i) => ({ key: `${c.id}~${i}`, zh: t.zh, en: t.en, abbr: t.abbr, def: t.def, concept: c, isCard: false, hay: [t.zh, t.en, t.abbr].filter(Boolean).map(norm) })),
])
export function searchTerms(q: string, limit = 40): Entry[] {
  const n = norm(q)
  if (!n) return []
  const rank = (e: Entry) => {
    let best = 9
    for (const h of e.hay) best = Math.min(best, h === n ? 0 : h.startsWith(n) ? 1 : h.includes(n) ? 2 : 9)
    if (best === 9 && n.length >= 2 && norm(e.def).includes(n)) best = 4
    return best === 9 ? 9 : best + (e.isCard ? 0 : 0.5)
  }
  return entries.map((e) => ({ e, r: rank(e) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r || a.e.zh.length - b.e.zh.length).slice(0, limit).map((x) => x.e)
}

/* 內文名詞連結：長詞優先；英文需完整單字 */
const names = new Map<string, Entry>()
for (const e of [...entries].sort((a, b) => Number(b.isCard) - Number(a.isCard))) {
  const list = [e.zh, ...e.zh.split(/[／/、（）()]|與|vs/), e.en, e.abbr, ...(e.isCard ? e.concept.alias : [])]
  for (const raw of list) { const s = raw?.trim(); if (!s) continue; const zh = /[\u4e00-\u9fff]/.test(s); if (zh ? s.length < 3 : s.length < 2 || /^[a-z]{1,3}$/.test(s)) continue; const k = s.toLowerCase(); if (!names.has(k)) names.set(k, e) }
}
const STOP = new Set(['it', 'is', 'as', 'or', 'data', 'one', '管理學', '企業系統'])
for (const s of STOP) names.delete(s)
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const pattern = new RegExp([...names.keys()].sort((a, b) => b.length - a.length).map((k) => (/[\u4e00-\u9fff]/.test(k) ? esc(k) : `(?<![A-Za-z0-9])${esc(k)}s?(?![A-Za-z0-9])`)).join('|'), 'gi')
const find = (s: string) => names.get(s.toLowerCase()) ?? names.get(s.toLowerCase().replace(/s$/, ''))
export type Piece = string | { text: string; entry: Entry }
/** 將文字切成純文字與名詞；每個概念只連第一次 */
export function linkify(text: string, skip?: string): Piece[] {
  const out: Piece[] = [], seen = new Set<string>(skip ? [skip] : [])
  let last = 0
  for (const m of text.matchAll(pattern)) {
    const e = find(m[0])
    if (!e || seen.has(e.concept.id)) continue
    seen.add(e.concept.id)
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push({ text: m[0], entry: e }); last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
export function termsIn(texts: (string | null)[]): { text: string; entry: Entry }[] {
  const m = new Map<string, { text: string; entry: Entry }>()
  for (const t of texts) if (t) for (const p of linkify(t)) if (typeof p !== 'string' && !m.has(p.entry.key)) m.set(p.entry.key, p)
  return [...m.values()]
}
