import { useState, type ReactNode } from 'react'

const Range = ({ label, v, set, min, max, step = 1, unit = '' }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step?: number; unit?: string }) =>
  <label className="field"><span>{label}：<b className="num">{v}{unit}</b></span><input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} /></label>
const Lab = ({ title, desc, children }: { title: string; desc: string; children: ReactNode }) => <section className="lab stack" aria-label={title}><div><h3>{title}</h3><p className="muted">{desc}</p></div>{children}</section>

/* ---- 長鞭效應 ---- */
export const bullwhipOrders = (change: number, buffer: number, shared: boolean) => { const d = 100 + change; const f = change >= 0 ? 1 + buffer / 100 : 1 - buffer / 100; return [0, 1, 2, 3].map((k) => Math.round((shared ? d : d * f ** k) * 10) / 10) }
export function BullwhipLab() {
  const [change, setC] = useState(10), [buf, setB] = useState(15), [shared, setS] = useState(false)
  const o = bullwhipOrders(change, buf, shared), amp = change ? (o[3] - 100) / change : 0
  return <Lab title="長鞭效應：小波動怎麼變大？" desc="假設平常每週賣 100 件。顧客需求改變後，每一層依收到的訂單再多抓（或多減）一點。這是簡化模型，不是預測。">
    <div className="two"><Range label="顧客需求變動" v={change} set={setC} min={-20} max={30} unit="%" /><Range label="每層額外調整" v={buf} set={setB} min={0} max={40} unit="%" /></div>
    <label className="row"><input type="checkbox" checked={shared} onChange={(e) => setS(e.target.checked)} />共享 POS 銷售資料，各層直接依實際需求補貨</label>
    <div>{['顧客', '零售商', '批發商', '工廠'].map((n, i) => <div className="chart-row" key={n}><span>{n}</span><div className="bar"><i className={i === 3 && !shared && amp > 1.5 ? 'alt' : ''} style={{ width: `${Math.min(100, o[i] / 3.6)}%` }} /></div><b className="num">{o[i]} 件</b></div>)}</div>
    <p className="note" role="status">{shared ? '共享實際需求後，各層看到同一個數字，不再層層加碼。' : change === 0 ? '需求沒有變動；移動滑桿看看。' : `工廠看到的變動約是顧客變動的 ${amp.toFixed(1)} 倍。原因是各層只看訂單，不看真正的銷售。`}</p></Lab>
}

/* ---- 雲端責任矩陣 ---- */
const LAYERS = ['應用程式', '資料與權限', '執行環境', '作業系統', '虛擬化', '伺服器與機房']
const OWN: Record<string, number> = { 自建: 6, IaaS: 4, PaaS: 2, SaaS: 1 }
export const cloudOwner = (model: string, layer: number) => (model === 'SaaS' ? (layer === 1 ? '你' : '供應商') : layer < OWN[model] ? '你' : '供應商')
export function CloudMatrix() {
  const [m, setM] = useState('IaaS'), [pick, setPick] = useState<Record<number, string>>({})
  const ok = LAYERS.filter((_, i) => pick[i] === cloudOwner(m, i)).length
  return <Lab title="這一層壞了，該找誰？" desc="選一種模式，再替每一層指派負責人。實際界線仍以服務合約為準。">
    <div className="chips">{Object.keys(OWN).map((k) => <button type="button" className="chip" key={k} aria-pressed={k === m} onClick={() => { setM(k); setPick({}) }}>{k}</button>)}</div>
    <div className="tablewrap"><table><thead><tr><th>層</th><th>誰負責</th><th>結果</th></tr></thead><tbody>{LAYERS.map((l, i) => <tr key={l}><th scope="row">{l}</th><td><div className="chips">{['你', '供應商'].map((w) => <button type="button" className="chip" key={w} aria-label={`${l}由${w}負責`} aria-pressed={pick[i] === w} onClick={() => setPick({ ...pick, [i]: w })}>{w}</button>)}</div></td><td>{pick[i] ? (pick[i] === cloudOwner(m, i) ? '✓ 正確' : `✕ 應為${cloudOwner(m, i)}`) : '—'}</td></tr>)}</tbody></table></div>
    <p className="note" role="status">答對 {ok}／{LAYERS.length}。{ok === LAYERS.length ? `記住：${m} 裡，「資料與權限」一直是你的責任。` : '越往 SaaS 移動，你管得越少，但資料永遠要自己顧。'}</p></Lab>
}

/* ---- RAG ---- */
const DOCS = [{ id: '差旅規範 v3（2026）', role: '全體', t: '國內出差住宿上限為每晚 3,000 元，需附收據。' }, { id: '差旅規範 v1（2021，已作廢）', role: '作廢', t: '國內出差住宿上限為每晚 2,000 元。' }, { id: '薪資級距表', role: '人資', t: '各職級薪資範圍。' }]
const ASK = [{ q: '國內出差住宿可以報多少？', hit: 0 }, { q: '主管的薪資級距是多少？', hit: 2 }, { q: '公司明年會不會搬家？', hit: -1 }]
export function RagDemo() {
  const [i, setI] = useState(0), [hr, setHr] = useState(false), [old, setOld] = useState(false)
  const a = ASK[i], blocked = a.hit === 2 && !hr, none = a.hit < 0
  return <Lab title="RAG 怎麼回答，又什麼時候該拒答？" desc="固定腳本的示範，不會呼叫任何 AI 服務。公司與文件皆為假設。">
    <div className="chips">{ASK.map((x, n) => <button type="button" className="chip" key={x.q} aria-pressed={n === i} onClick={() => setI(n)}>{x.q}</button>)}</div>
    <label className="row"><input type="checkbox" checked={hr} onChange={(e) => setHr(e.target.checked)} />提問者有「人資」權限</label><label className="row"><input type="checkbox" checked={old} onChange={(e) => setOld(e.target.checked)} />模擬管理疏失：忘了移除作廢文件</label>
    <ol><li><b>檢索：</b>{none ? '沒有找到相關文件。' : blocked ? '相關文件存在，但提問者沒有權限，檢索階段就排除。' : a.hit === 0 && old ? `找到「${DOCS[1].id}」` : `找到「${DOCS[a.hit].id}」`}</li><li><b>生成：</b>{none || blocked ? '沒有可用依據，不應自行猜測。' : '只依找到的段落回答。'}</li><li><b>回答：</b>{none || blocked ? '「目前沒有可用的依據，請洽承辦人員。」' : a.hit === 0 && old ? '「上限為每晚 2,000 元。」來源：差旅規範 v1' : `「${DOCS[a.hit].t}」來源：${DOCS[a.hit].id}`}</li></ol>
    <p className={`note ${a.hit === 0 && old ? 'warn' : ''}`} role="status">{a.hit === 0 && old ? '有附來源，答案仍然是錯的。RAG 的品質取決於文件版本管理。' : none ? '會拒答是優點：沒有依據時，流暢的答案更危險。' : blocked ? '權限要在檢索前生效，不能等模型看過再遮。' : '答案能追溯到文件，使用者可以自行核對。'}</p></Lab>
}

/* ---- 訂單流 ---- */
const FLOW = [['業務接單', 'CRM', '輸入醫院 A 訂購 50 台血壓計'], ['檢查信用與價格', 'ERP', '財務資料確認付款條件'], ['查庫存', 'ERP', '現貨 20 台，缺 30 台'], ['向供應商要零件', 'SCM', '依交期安排補料與生產'], ['出貨與開票', 'ERP', '同時扣庫存並產生應收帳款'], ['售後服務', 'CRM', '記錄保固與維修']]
export function OrderFlow() {
  const [n, setN] = useState(0), [bad, setBad] = useState(false)
  return <Lab title="一張訂單走過 ERP、CRM、SCM" desc="假設案例：醫材公司接到醫院訂單。一步一步看哪個系統在做事。">
    <label className="row"><input type="checkbox" checked={bad} onChange={(e) => setBad(e.target.checked)} />接單時把數量誤打成 500</label>
    <ol className="list">{FLOW.map(([t, s, d], i) => <li key={t} style={{ opacity: i <= n ? 1 : .4, padding: '10px 4px' }}><b>{i + 1}. {t}</b> <span className="tag">{s}</span><div>{i <= n ? d.replace('50 台', bad ? '500 台' : '50 台').replace('缺 30 台', bad ? '缺 480 台' : '缺 30 台') : '尚未執行'}</div></li>)}</ol>
    <div className="row"><button type="button" className="btn pri" disabled={n >= 5} onClick={() => setN(n + 1)}>下一步</button><button type="button" className="btn" onClick={() => setN(0)}>從頭開始</button></div>
    <p className={`note ${bad ? 'warn' : ''}`} role="status">{bad ? '整合的反面：一個錯誤立刻傳到採購、生產與財務，所以輸入控制和主檔品質更重要。' : '訂單只輸入一次，後面各部門共用同一筆資料，這就是 ERP 的核心價值。'}</p></Lab>
}

/* ---- 釣魚控制組合 ---- */
const CTRL = [['郵件過濾', '技術', '預防'], ['多因素驗證', '技術', '預防'], ['異常登入警示', '技術', '偵測'], ['匯款須以已知電話複核', '政策', '預防'], ['明定通報窗口與時限', '政策', '矯正'], ['依職務做情境演練', '訓練', '預防'], ['鼓勵通報、不處罰誤點', '訓練', '偵測'], ['離線備份並測試還原', '技術', '矯正']]
export function PhishingLab() {
  const [on, set] = useState<string[]>([])
  const kinds = new Set(on.map((n) => CTRL.find((c) => c[0] === n)![1])), times = new Set(on.map((n) => CTRL.find((c) => c[0] === n)![2]))
  const lack = [...['技術', '政策', '訓練'].filter((k) => !kinds.has(k)), ...['預防', '偵測', '矯正'].filter((k) => !times.has(k))]
  return <Lab title="醫院收到釣魚信：只有四項預算，怎麼配？" desc="假設案例。選四項控制，兼顧技術、政策、訓練，以及預防、偵測、矯正。">
    <div className="stack" style={{ gap: 6 }}>{CTRL.map(([n, k, t]) => <label className="check" key={n}><input type="checkbox" checked={on.includes(n)} disabled={!on.includes(n) && on.length >= 4} onChange={() => set(on.includes(n) ? on.filter((x) => x !== n) : [...on, n])} /><span className="grow">{n}</span><span className="tag">{k}</span><span className="tag">{t}</span></label>)}</div>
    <p className={`note ${on.length === 4 && lack.length ? 'warn' : ''}`} role="status">已選 {on.length}／4。{on.length < 4 ? '還可以再選。' : lack.length ? `還缺：${lack.join('、')}。哪一項可以換？` : '六個面向都有涵蓋。這就是縱深防禦：一層失守，還有下一層。'}</p></Lab>
}

/* ---- 長尾 ---- */
export function LongTailLab() {
  const [items, setI] = useState(5000), [each, setE] = useState(3), [cost, setC] = useState(4)
  const head = 10000, tail = items * each, share = (tail / (tail + head)) * 100, profit = tail * 30 - items * cost * 10
  return <Lab title="長尾：冷門品加起來有多少？" desc="假設熱門品 10 項、各賣 1,000 件；每件利基品毛利 30 元；上架與保存成本可調。">
    <div className="two"><Range label="利基商品數" v={items} set={setI} min={100} max={10000} step={100} unit=" 項" /><Range label="每項賣出" v={each} set={setE} min={0} max={10} unit=" 件" /><Range label="每項處理成本" v={cost} set={setC} min={0} max={20} unit="0 元" /></div>
    <div className="chart-row"><span>熱門品</span><div className="bar"><i style={{ width: `${100 - share}%` }} /></div><b className="num">{head.toLocaleString()} 件</b></div><div className="chart-row"><span>長尾合計</span><div className="bar"><i style={{ width: `${share}%` }} /></div><b className="num">{tail.toLocaleString()} 件</b></div>
    <p className={`note ${profit < 0 ? 'warn' : ''}`} role="status">長尾占總銷量 {share.toFixed(0)}%，利基品估計{profit >= 0 ? `獲利 ${profit.toLocaleString()}` : `虧損 ${(-profit).toLocaleString()}`} 元。{profit < 0 ? '處理成本太高，長尾就不成立。' : '前提是庫存、展示與搜尋成本都低。'}</p></Lab>
}
export const CUSTOM: { ch: number; concepts: string[]; C: () => ReactNode }[] = [
  { ch: 2, concepts: ['cloud-service-models'], C: CloudMatrix }, { ch: 3, concepts: ['long-tail'], C: LongTailLab }, { ch: 4, concepts: ['rag-finetuning', 'genai-risk'], C: RagDemo },
  { ch: 5, concepts: ['bullwhip'], C: BullwhipLab }, { ch: 5, concepts: ['erp', 'crm', 'scm'], C: OrderFlow }, { ch: 6, concepts: ['seta-policy', 'threats'], C: PhishingLab },
]
