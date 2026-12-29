// 讀 content/ 的 YAML 與純文字題庫 → 驗證 → 輸出 src/data/content.json、COVERAGE.md、sources/source-manifest.json
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const at = (...p) => path.join(ROOT, ...p)
const errors = []
const err = (m) => errors.push(m)
const yaml = (p) => YAML.parse(fs.readFileSync(at(p), 'utf8'))
const files = (dir, ext) => (fs.existsSync(at(dir)) ? fs.readdirSync(at(dir)).filter((f) => f.endsWith(ext)).sort() : [])
const parts = (s, sep = '｜') => String(s).split(sep).map((x) => x.trim())
const str = (v) => (v == null ? '' : String(v).trim())

const src = yaml('content/sources.yaml')
const plan = yaml('content/study-plan.yaml')

/* ---------- 比較表 ---------- */
const comparisons = Object.entries(yaml('content/comparisons.yaml')).map(([id, t]) => {
  const rows = t.r.map((r) => { const [k, ...cells] = parts(r); return { k, cells } })
  for (const r of rows) if (r.cells.length !== t.c.length || r.cells.some((x) => !x)) err(`比較表 ${id}「${r.k}」欄數不符`)
  return { id, title: t.t, cols: t.c.map(str), rows }
})
const cmpIds = new Set(comparisons.map((c) => c.id))

/* ---------- 概念 ---------- */
const concepts = []
for (const f of files('content/concepts', '.yaml')) {
  const ch = Number(f.match(/ch(\d)/)[1])
  for (const c of yaml(`content/concepts/${f}`)) {
    const need = ['id', 'zh', 'en', 'topic', 'pri', 'unit', 'one', 'why', 'def', 'flow', 'io', 'life', 'biz', 'med', 'cmp', 'good', 'bad', 'unfit', 's30', 's180', 'traps', 'essay', 'must', 'more', 'terms']
    for (const k of need) if (c[k] == null || c[k] === '' || (Array.isArray(c[k]) && !c[k].length)) err(`概念 ${c.id} 缺 ${k}`)
    if (!src.topics[c.topic]) err(`概念 ${c.id} 主題不存在：${c.topic}`)
    if (!cmpIds.has(c.cmp)) err(`概念 ${c.id} 的比較表不存在：${c.cmp}`)
    const pair = (s, k) => { const p = parts(s); if (p.length !== 2 || p.some((x) => !x)) err(`概念 ${c.id} ${k} 格式：${s}`); return p }
    if (c.flow.length < 3 || c.flow.length > 5) err(`概念 ${c.id} 流程需 3–5 步`)
    if (c.io.length !== 3) err(`概念 ${c.id} io 需三欄`)
    concepts.push({
      id: c.id, ch, zh: str(c.zh), en: str(c.en), abbr: str(c.abbr), alias: (c.alias ?? []).map(str), pre: c.pre ?? [],
      topic: c.topic, pri: c.pri, unit: str(c.unit), 
      one: str(c.one), why: str(c.why), def: str(c.def),
      flow: c.flow.map((s) => { const [h, d] = pair(s, 'flow'); return { h, d } }), io: c.io.map(str),
      life: str(c.life), biz: str(c.biz), med: str(c.med), cmp: c.cmp,
      good: c.good.map(str), bad: c.bad.map(str), unfit: str(c.unfit), s30: str(c.s30), s180: c.s180.map(str),
      traps: c.traps.map((s) => { const [w, r] = pair(s, 'traps'); return { w, r } }),
      essay: { q: str(c.essay.q), bone: c.essay.bone.map(str), kw: c.essay.kw.map(str), short: str(c.essay.short), full: str(c.essay.full) },
      must: c.must.map(str), more: c.more.map(str),
      terms: c.terms.map((s) => { const [zh, en, abbr, def] = parts(s, '|'); if (!zh || !def) err(`概念 ${c.id} 名詞格式：${s}`); return { zh, en, abbr, def } }),
    })
  }
}
const cmap = new Map()
for (const c of concepts) { if (cmap.has(c.id)) err(`概念 id 重複：${c.id}`); cmap.set(c.id, c) }
for (const c of concepts) for (const p of c.pre) if (!cmap.has(p) || p === c.id) err(`概念 ${c.id} 前置不存在：${p}`)

/* ---------- 題目共用 ---------- */
const questions = []
const optIds = 'abcdefgh'
const rubricOf = (list, id) => list.map((r) => {
  const [p, t, syn = ''] = parts(r); const pts = Number(p)
  if (!(pts > 0) || !t) err(`${id} rubric 格式：${r}`)
  return { pts, text: t, syn: syn.split('/').map((x) => x.trim()).filter(Boolean) }
})

/* ---------- 真題 ---------- */
// 私有原題依考科分檔（<program>-originals.yaml）；題號只在同一考科內唯一
const priv = {}
for (const f of files('content/private', '.yaml')) {
  const program = f.replace(/-originals\.yaml$/, '')
  if (!src.programs[program]) err(`content/private/${f} 檔名應為 <考科>-originals.yaml`)
  priv[program] = yaml(`content/private/${f}`)
}
/** 解析提到選項代號（把 D 改成…）或選項互相指涉（以上皆非、甲乙丙）時，必須維持原順序 */
const fixedOrder = (q, orig) => /(?<![A-Za-z0-9])[A-E](?![A-Za-z0-9])/.test([q.flip, q.k, q.dn, ...q.oe].map(str).join('\n')) || (orig?.o ?? []).some((o) => /^(以上|上述|[甲乙丙丁]{2,})/.test(str(o)))
const papers = src.papers.map((p) => ({ ...p, url: p.url ?? src.programs[p.program].url }))
for (const f of files('content/papers', '.yaml')) {
  const program = f.replace(/-(choice|essay)\.yaml$/, '')
  for (const q of yaml(`content/papers/${f}`)) {
    const [year, no] = q.ref.split('-')
    const paper = papers.find((p) => p.id === `${program}-${year}`)
    const id = `${program}-${q.ref}`
    if (!paper) { err(`${id} 找不到卷別`); continue }
    const orig = priv[program]?.[q.ref], lang = src.programs[program].lang
    const choice = Array.isArray(q.oe)
    const m = no.match(/^(E?)(\d+)([a-z]?)$/)
    const startPage = Number(String(q.pg).split('–')[0])
    const base = {
      id, kind: 'past', paperId: paper.id, year: Number(year), no: m[1] ? `申論 ${m[2]}${m[3] ? `(${m[3]})` : ''}` : `${m[2]}${m[3] ? `(${m[3]})` : ''}`,
      page: String(q.pg), pdfPage: startPage + paper.offset, points: q.pts ?? 3, topic: q.t, concepts: q.c, lang,
      available: !!orig, summary: str(q.s), stem: orig ? str(orig.q) : null, zh: orig?.z ? str(orig.z) : null,
      disputed: !!q.d, disputeNote: str(q.dn), status: 'ai-verified', answerSource: '參考解答（非官方）',
    }
    if (choice) {
      if (orig && orig.o.length !== q.oe.length) err(`${id} 選項數與原題不符`)
      const ans = [...q.a.toLowerCase()]
      if (ans.some((a) => !optIds.slice(0, q.oe.length).includes(a))) err(`${id} 答案不在選項內`)
      questions.push({ ...base, type: ans.length > 1 ? 'multiple' : 'single', answerIds: ans, noShuffle: !!q.ns || fixedOrder(q, orig),
        level: q.d ? 4 : 2, levelWhy: q.d ? '有第二個合理選項，需判斷題源定義' : lang === 'en' ? '需辨識英文關鍵字並排除相近概念' : '需逐項判斷敘述並排除相近概念',
        options: q.oe.map((why, i) => ({ id: optIds[i], text: orig ? str(orig.o[i]) : null, zh: orig && String(why).includes('──') ? str(String(why).split('──')[0]) : null, why: str(why) })),
        flip: str(q.flip), trap: '', key: str(q.k) })
    } else {
      const rubric = rubricOf(q.rubric, id)
      const sum = rubric.reduce((a, r) => a + r.pts, 0)
      if (Math.abs(sum - q.pts) > 1e-9) err(`${id} rubric 合計 ${sum} ≠ ${q.pts}`)
      questions.push({ ...base, type: 'essay', answerIds: [], options: [], level: 5, levelWhy: '需自行組織論點並舉例',
        flip: '', trap: '', key: '', bone: q.bone.map(str), rubric, short: str(q.short), full: str(q.full) })
    }
  }
}

/* ---------- 變化題（純文字格式） ---------- */
for (const f of files('content/variants', '.txt')) {
  let q = null
  const flush = () => { if (q) questions.push(q) }
  for (const [n, line] of fs.readFileSync(at('content/variants', f), 'utf8').split('\n').entries()) {
    if (!line.trim()) continue
    const where = `${f}:${n + 1}`
    if (line.startsWith('# v')) {
      flush()
      const [id, lv, type, vt, cs, parent] = parts(line.slice(2), '|')
      q = { id, kind: 'variant', type, level: Number(lv), levelWhy: vt, variantType: vt, concepts: cs.split(',').map((x) => x.trim()),
        parent: parent ? `ccu-mis-${parent}` : null, lang: 'zh', available: true, summary: '', stem: '', zh: null, options: [], answerIds: [],
        disputed: false, disputeNote: '', flip: '', trap: '', key: '', status: 'ai-verified', answerSource: '自編題解答（AI 核對）', noShuffle: type === 'truefalse' }
      q.topic = cmap.get(q.concepts[0])?.topic
      continue
    }
    if (line.startsWith('#')) continue
    if (!q) { err(`${where} 題目外的內容`); continue }
    const tag = line[0], body = line.slice(2).trim()
    if (tag === '+' || tag === '-') {
      const [text, zh, why] = parts(body, '|')
      if (!text || !why) err(`${where} 選項或解釋空白`)
      const oid = optIds[q.options.length]
      q.options.push({ id: oid, text, zh: zh || null, why })
      if (tag === '+') q.answerIds.push(oid)
    } else if (tag === 'Q') { q.stem = body; if (!/[\u4e00-\u9fff]/.test(body)) q.lang = 'en' }
    else if (tag === 'Z') q.zh = body
    else if (tag === 'F') q.flip = body
    else if (tag === 'T') q.trap = body
    else if (tag === 'K') q.key = body
    else if (tag === 'P') q.points = Number(body)
    else if (tag === 'B') q.bone = parts(body, '；')
    else if (tag === 'R') (q.rubric ??= []).push(...rubricOf([body], q.id))
    else if (tag === 'S') q.short = body
    else if (tag === 'L') q.full = body
    else err(`${where} 不認得的標記 ${tag}`)
  }
  flush()
}

/* ---------- 題目驗證 ---------- */
const qids = new Set(), stems = new Map()
for (const q of questions) {
  if (qids.has(q.id)) err(`題目 id 重複：${q.id}`); qids.add(q.id)
  for (const c of q.concepts) if (!cmap.has(c)) err(`${q.id} 概念不存在：${c}`)
  if (!src.topics[q.topic]) err(`${q.id} 主題不存在`)
  if (q.available && !q.stem) err(`${q.id} 題幹空白`)
  if (q.available && q.lang === 'en' && !q.zh) err(`${q.id} 英文題缺翻譯`)
  if (q.stem && q.kind === 'variant') { if (stems.has(q.stem)) err(`${q.id} 題幹與 ${stems.get(q.stem)} 重複`); stems.set(q.stem, q.id) }
  const open = q.type === 'essay' || q.type === 'short'
  if (open) {
    if (!q.rubric?.length || !q.short || !q.full || !q.bone?.length) err(`${q.id} 申論資料不完整`)
    else if (Math.abs(q.rubric.reduce((a, r) => a + r.pts, 0) - q.points) > 1e-9) err(`${q.id} rubric 合計不等於配分`)
  } else {
    if (!['single', 'multiple', 'truefalse', 'case'].includes(q.type)) err(`${q.id} 題型錯誤 ${q.type}`)
    if (!q.answerIds.length) err(`${q.id} 沒有答案`)
    if (q.type !== 'multiple' && q.answerIds.length !== 1) err(`${q.id} 單選卻有 ${q.answerIds.length} 個答案`)
    if (q.type === 'multiple' && q.answerIds.length < 2) err(`${q.id} 複選少於 2 個答案`)
    if (q.options.length < (q.type === 'truefalse' ? 2 : 4)) err(`${q.id} 選項不足`)
    if (q.available && new Set(q.options.map((o) => o.text)).size !== q.options.length) err(`${q.id} 選項重複`)
    if (!q.key || !q.flip) err(`${q.id} 缺考點或條件改變說明`)
  }
}
for (const q of questions) if (q.parent && !qids.has(q.parent)) err(`${q.id} 原題不存在：${q.parent}`)
for (const p of papers.filter((x) => x.status === 'verified')) {
  const qs = questions.filter((q) => q.paperId === p.id)
  const sum = qs.reduce((a, q) => a + q.points, 0)
  if (qs.length !== p.items) err(`${p.id} 題數 ${qs.length} ≠ ${p.items}`)
  if (sum !== p.total) err(`${p.id} 配分 ${sum} ≠ ${p.total}`)
  const mc = qs.filter((q) => q.type !== 'essay').reduce((a, q) => a + q.points, 0)
  if (mc !== p.mc) err(`${p.id} 選擇題配分 ${mc} ≠ ${p.mc}`)
}
const stats = Object.fromEntries(Object.keys(src.programs).map((program) => {
  const stat = {}
  for (const q of questions.filter((q) => q.paperId?.startsWith(`${program}-`))) { const s = (stat[q.topic] ??= { p: 0, y: new Set(), n: 0 }); s.p += q.points; s.y.add(q.year); s.n++ }
  return [program, stat]
}))
for (const [t, p] of Object.entries(src.baseline)) if (stats['ccu-mis'][t]?.p !== p) err(`主題 ${t} 加總 ${stats['ccu-mis'][t]?.p} 與基線 ${p} 不符`)
const variants = questions.filter((q) => q.kind === 'variant')
if (variants.length < 200) err(`變化題只有 ${variants.length} 題`)
for (const c of concepts) {
  const v = variants.filter((q) => q.concepts.includes(c.id)).length
  const h = questions.filter((q) => q.kind === 'past' && q.concepts.includes(c.id)).length
  const need = h ? (c.pri === 'S' ? 5 : 3) : 3
  if (v < need) err(`概念 ${c.id} 變化題 ${v} < ${need}`)
}

/* ---------- 計畫與互動 ---------- */
const planned = new Set()
for (const d of plan.days) for (const c of [...d.main, ...d.mgmt]) { if (!cmap.has(c)) err(`計畫概念不存在：${c}`); planned.add(c) }
for (const c of concepts) if (!planned.has(c.id)) err(`概念未排入計畫：${c.id}`)
const labs = yaml('content/labs.yaml').map((l) => ({ id: l.id, ch: l.ch, concepts: l.c, title: l.t, desc: l.d, groups: l.g,
  items: l.i.map((s) => { const [text, g, why] = parts(s); if (!(Number(g) >= 1 && Number(g) <= l.g.length) || !why) err(`互動 ${l.id}：${s}`); return { text, g: Number(g) - 1, why } }) }))
for (const l of labs) for (const c of l.concepts) if (!cmap.has(c)) err(`互動 ${l.id} 概念不存在：${c}`)

if (errors.length) { console.error(`內容驗證失敗（${errors.length}）：\n- ${errors.join('\n- ')}`); process.exit(1) }

/* ---------- 輸出 ---------- */
const strict = process.argv.includes('--public')
const outQ = strict ? questions.map((q) => (q.kind === 'past' ? { ...q, available: false, stem: null, zh: null, options: q.options.map((o) => ({ ...o, text: null, zh: null })) } : q)) : questions
fs.mkdirSync(at('src/data'), { recursive: true })
fs.writeFileSync(at('src/data/content.json'), JSON.stringify({ concepts, comparisons, questions: outQ, papers, programs: src.programs, topics: src.topics, references: src.references, plan, labs }))

const manifest = papers.map((p) => {
  const g = src.programs[p.program], qs = questions.filter((q) => q.paperId === p.id)
  return { paperId: p.id, school: g.school, program: g.program, subject: g.subject, year: p.year, officialUrl: p.url, fileName: p.file ?? null, pdfPages: p.pdfPages ?? null, subjectPages: p.misPages ?? null,
    sha256Prefix: p.sha ?? null, originalItems: p.items ?? null, extractedItems: qs.length, officialAnswers: p.status === 'verified' ? '卷內未附' : null, verification: p.status === 'verified' ? 'AI 逐頁讀圖核對；未經人工複核' : '缺原卷' }
})
fs.mkdirSync(at('sources'), { recursive: true })
fs.writeFileSync(at('sources/source-manifest.json'), JSON.stringify(manifest, null, 2) + '\n')

const isOpen = (q) => q.type === 'short' || q.type === 'essay'
const row = (...c) => `| ${c.join(' | ')} |`
const past = questions.filter((q) => q.kind === 'past')
const cov = ['# 內容覆蓋率', '', '> 由 `npm run content` 依實際內容自動產生，請勿手改。', '', '## 考古題原卷', '',
  row('卷別', '科目', '原題數', '已收', '配分', '狀態'), row('---', '---', '---', '---', '---', '---'),
  ...papers.map((p) => { const g = src.programs[p.program], qs = past.filter((q) => q.paperId === p.id); return row(`${g.school.replace('國立', '')} ${g.program} ${p.year}`, g.subject, p.items ?? '未知', qs.length, qs.reduce((a, q) => a + q.points, 0) || '—', p.status === 'verified' ? '已逐頁核對' : `**缺原卷** [官方入口](${p.url})`) }),
  '', `合計收錄 ${past.length} 個計分小題（選擇 ${past.filter((q) => !isOpen(q)).length}、非選 ${past.filter(isOpen).length}），${past.filter((q) => q.disputed).length} 題列為有爭議。所有答案均為非官方參考解答。`,
  '', '各年 PDF 中的計算機概論、資料結構、醫務管理與其他科目頁面不在本站範圍，未收錄。', '',
  ...Object.entries(stats).flatMap(([program, stat]) => { const g = src.programs[program], total = Object.values(stat).reduce((a, x) => a + x.p, 0); return [`## 主題配分（${g.school.replace('國立', '')} ${g.program}・${g.subject}）`, '',
    row('主題', '分數', '占比', '出現年度', '小題數'), row('---', '---', '---', '---', '---'),
    ...Object.entries(stat).sort((a, b) => b[1].p - a[1].p).map(([t, s]) => row(src.topics[t], s.p, `${((s.p / total) * 100).toFixed(1)}%`, `${s.y.size}/5`, s.n)), ''] }),
  '中正資管 MIS 的逐題加總與規格提供的基線一致。三個考科分開統計，每題只歸一個主要主題；換一種歸法，占比會改變。', '', '## 各章教材與自編題', '',
  row('章', '知識卡', '附屬名詞', '自編選擇／是非／複選', '自編情境', '自編短答／申論', '自編合計'), row('---', '---', '---', '---', '---', '---', '---'),
  ...plan.chapters.map((c) => { const cs = concepts.filter((x) => x.ch === c.n), v = variants.filter((q) => cmap.get(q.concepts[0]).ch === c.n); return row(`${c.n} ${c.t}`, cs.length, cs.reduce((a, x) => a + x.terms.length, 0), v.filter((q) => !isOpen(q) && q.type !== 'case').length, v.filter((q) => q.type === 'case').length, v.filter(isOpen).length, v.length) }),
  row('**合計**', concepts.length, concepts.reduce((a, x) => a + x.terms.length, 0), variants.filter((q) => !isOpen(q) && q.type !== 'case').length, variants.filter((q) => q.type === 'case').length, variants.filter(isOpen).length, variants.length),
  '', `比較表 ${comparisons.length} 組；分類互動 ${labs.length} 組，另有專用互動圖解。附屬名詞是短定義，會連到所屬的完整知識卡，並不是獨立的完整卡。`, '',
  '## 每張知識卡的題目數', '', row('概念', '章', '真題', '自編題'), row('---', '---', '---', '---'),
  ...concepts.map((c) => row(`${c.zh}（${c.en}）`, c.ch, past.filter((q) => q.concepts.includes(c.id)).length, variants.filter((q) => q.concepts.includes(c.id)).length)), '']
fs.writeFileSync(at('COVERAGE.md'), cov.join('\n'))
console.log(`內容驗證通過：概念 ${concepts.length}、比較表 ${comparisons.length}、真題 ${past.length}（可作答原文 ${outQ.filter((q) => q.kind === 'past' && q.available).length}）、自編題 ${variants.length}`)
