/** 只有圖能把關係講得更清楚的概念才畫圖 */
const Box = ({ x, y, w, h, t, s, hot }: { x: number; y: number; w: number; h: number; t: string; s?: string; hot?: boolean }) => <g>
  <rect className={hot ? 'hot' : 'box'} x={x} y={y} width={w} height={h} rx="4" /><text className={hot ? 'hot-t' : ''} x={x + w / 2} y={y + h / 2 + (s ? -3 : 5)} textAnchor="middle">{t}</text>{s && <text className={hot ? 'sm hot-t' : 'sm'} x={x + w / 2} y={y + h / 2 + 15} textAnchor="middle">{s}</text>}</g>
const Defs = () => <defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="var(--accent)" /></marker></defs>
const L = ({ d }: { d: string }) => <path className="ln" d={d} markerEnd="url(#ar)" />
const Svg = ({ h, label, children }: { h: number; label: string; children: React.ReactNode }) => <svg className="fig" viewBox={`0 0 600 ${h}`} role="img" aria-label={label}><Defs />{children}</svg>

export const FIGURES: Record<string, () => React.ReactNode> = {
  'five-forces': () => <Svg h={300} label="五力圖：四股外力指向中央的現有競爭">
    <Box x={215} y={122} w={170} h={56} t="現有競爭者" s="同業之間搶客人" hot /><Box x={215} y={10} w={170} h={54} t="潛在進入者" s="新對手容易加入嗎" /><Box x={215} y={236} w={170} h={54} t="替代品" s="別種方法滿足需求" /><Box x={8} y={122} w={150} h={56} t="供應商議價力" s="能不能抬價" /><Box x={442} y={122} w={150} h={56} t="購買者議價力" s="能不能砍價" />
    <L d="M300 64V120" /><L d="M300 236V180" /><L d="M158 150H213" /><L d="M442 150H387" /></Svg>,
  'value-chain': () => <Svg h={250} label="價值鏈：四項支援活動在上，五項主要活動在下，最後形成利潤">
    {['企業基礎設施', '人力資源管理', '技術發展', '採購'].map((t, i) => <g key={t}><rect className="box" x={10} y={10 + i * 29} width={500} height={29} /><text x={260} y={30 + i * 29} textAnchor="middle">{t}</text></g>)}
    {['進貨後勤', '生產作業', '出貨後勤', '行銷銷售', '服務'].map((t, i) => <g key={t}><rect className="box" x={10 + i * 100} y={130} width={100} height={80} style={{ fill: 'var(--accent-soft)' }} /><text x={60 + i * 100} y={175} textAnchor="middle">{t}</text></g>)}
    <path className="hot" d="M510 10 590 110 510 210z" /><text className="hot-t" x={542} y={115} textAnchor="middle">利潤</text><text className="sm" x={10} y={236}>上：支援活動　下：主要活動（直接接觸產品與顧客）</text></Svg>,
  'ai-ml-dl': () => <Svg h={270} label="包含關係：AI 包含機器學習，機器學習包含深度學習，生成式 AI 多以深度學習實現">
    <rect className="box" x={20} y={10} width={560} height={250} rx="10" /><text x={40} y={38}>AI 人工智慧</text><text className="sm" x={40} y={58}>含專家系統等規則式方法</text>
    <rect className="box" x={170} y={44} width={390} height={200} rx="10" style={{ fill: 'var(--soft)' }} /><text x={190} y={72}>ML 機器學習</text><text className="sm" x={190} y={92}>由資料找樣式</text>
    <rect className="box" x={300} y={84} width={240} height={145} rx="10" style={{ fill: 'var(--accent-soft)' }} /><text x={320} y={112}>DL 深度學習</text><text className="sm" x={320} y={131}>多層神經網路</text><Box x={330} y={150} w={180} h={58} t="生成式 AI／LLM" hot /></Svg>,
  'system-types': () => <Svg h={260} label="系統層級金字塔，由下而上為 TPS、MIS、DSS、ESS">
    {[['ESS', '高階：看趨勢與外部'], ['DSS', '中高階：what-if 分析'], ['MIS', '中階：固定彙總報表'], ['TPS', '基層：記錄每筆交易']].map(([t, s], i) => { const a = 40 + i * 32, b = 40 + (i + 1) * 32, y = 8 + i * 60; return <g key={t}><path className={i === 3 ? 'hot' : 'box'} d={`M${200 - a} ${y}H${200 + a}L${200 + b} ${y + 56}H${200 - b}Z`} /><text className={i === 3 ? 'hot-t' : ''} x={200} y={y + 34} textAnchor="middle">{t}</text><text className="sm" x={392} y={y + 34}>{s}</text></g> })}</Svg>,
  'network-effects': () => <Svg h={230} label="網路效應：同一邊互相影響為直接，跨到另一邊為間接">
    <Box x={20} y={80} w={160} h={64} t="使用者" s="例：乘客" /><Box x={420} y={80} w={160} h={64} t="供給者" s="例：司機" /><Box x={240} y={80} w={120} h={64} t="平台" hot />
    <path className="ln" d="M60 80C40 20 160 20 140 78" markerEnd="url(#ar)" /><text className="sm" x={100} y={24} textAnchor="middle">直接（同邊）</text><path className="ln" d="M460 80C440 20 560 20 540 78" markerEnd="url(#ar)" /><text className="sm" x={500} y={24} textAnchor="middle">直接（同邊）</text>
    <path className="ln" d="M100 144C100 214 500 214 500 148" markerEnd="url(#ar)" markerStart="url(#ar)" /><text x={300} y={184} textAnchor="middle">間接（跨邊）</text></Svg>,
  'rag-finetuning': () => <Svg h={210} label="RAG 流程：問題先檢索文件，再連同文件交給模型產生附來源的回答；微調則是改變模型本身">
    <Box x={8} y={20} w={100} h={54} t="問題" /><Box x={150} y={20} w={120} h={54} t="檢索" s="只查有權限的" /><Box x={312} y={20} w={110} h={54} t="LLM" hot /><Box x={464} y={20} w={128} h={54} t="回答＋來源" s="無依據則拒答" /><Box x={150} y={140} w={120} h={54} t="最新文件" /><Box x={312} y={140} w={110} h={54} t="微調範例" s="改變行為" />
    <L d="M108 47H148" /><L d="M270 47H310" /><L d="M422 47H462" /><L d="M210 140V76" /><path className="ln" strokeDasharray="5 4" d="M367 140V76" markerEnd="url(#ar)" /></Svg>,
  sociotechnical: () => <Svg h={240} label="Leavitt 鑽石：任務、結構、人員、技術四者互相影響">
    <path className="ln" d="M300 40 470 120 300 200 130 120zM300 40V200M130 120H470" /><Box x={240} y={8} w={120} h={46} t="結構 Structure" /><Box x={60} y={97} w={130} h={46} t="任務 Task" /><Box x={410} y={97} w={130} h={46} t="技術 Technology" /><Box x={240} y={186} w={120} h={46} t="人員 People" hot /></Svg>,
}
