import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router'
import { ConceptDrawer } from './components/ConceptDrawer'
import { DrawerContext } from './components/drawer-context'
import { useSync } from './lib/cloud'
import { dueConcepts, lookUp, storageError, useStore } from './lib/store'
import { Compare } from './pages/Compare'
import { ConceptPage } from './pages/ConceptPage'
import { Essay, EssayList } from './pages/Essay'
import { ExamHome, ExamResult, ExamRun } from './pages/Exam'
import { Glossary } from './pages/Glossary'
import { Home } from './pages/Home'
import { Chapter, Learn, MapPage } from './pages/Learn'
import { More, Settings, Sources } from './pages/More'
import { Papers } from './pages/Papers'
import { Diagnostic, PracticeHome, PracticeRun } from './pages/Practice'
import { Review } from './pages/Review'
import { Sheet, Sheets, SpeedReview } from './pages/Sheets'

const NAV: [string, string][][] = [
  [['/', '今天讀什麼'], ['/learn', '單元學習'], ['/map', '知識地圖']],
  [['/papers', '考古題'], ['/practice', '練習模式'], ['/essay', '申論工作室'], ['/exam', '模擬考']],
  [['/review', '錯題與複習'], ['/compare', '比較專區'], ['/glossary', '名詞字典'], ['/sheets', '考前總整理']],
  [['/settings', '計畫與備份'], ['/sources', '來源與覆蓋率']],
]
const ICON: Record<string, string> = { '/': 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', '/learn': 'M4 5h7a1 1 0 0 1 1 1v14a2 2 0 0 0-2-2H4zM20 5h-7a1 1 0 0 0-1 1v14a2 2 0 0 1 2-2h6z', '/papers': 'M6 3h9l4 4v14H6zM9 10h7M9 14h7M9 18h4', '/review': 'M5 12a7 7 0 1 0 2-5M7 3v4h4', '/more': 'M4 7h16M4 12h16M4 17h16' }

export function App() {
  const { pathname } = useLocation()
  const [current, setCurrent] = useState<string | null>(null)
  const exam = useStore((s) => s.exam), theme = useStore((s) => s.theme), sync = useSync(), blank = useStore((s) => !s.attempts.length && !Object.keys(s.read).length)
  const due = useStore((s) => dueConcepts(s).length)
  const running = !!exam && !exam.finishedAt
  const main = useRef<HTMLElement>(null), first = useRef(true)
  const open = useCallback((k: string) => { if (running) return; lookUp(k.split('~')[0]); setCurrent(k) }, [running])
  const close = useCallback(() => setCurrent(null), [])
  const api = useMemo(() => ({ open, close, current: running ? null : current, locked: running }), [open, close, current, running])
  useEffect(() => { document.documentElement.dataset.appTheme = theme }, [theme])
  useEffect(() => { setCurrent(null); if (first.current) { first.current = false; return } window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }) }, [pathname])
  if (running && pathname !== '/exam/run') return <Navigate to="/exam/run" replace />
  const tabs: [string, string][] = [['/', '今天'], ['/learn', '學習'], ['/papers', '考古題'], ['/review', '複習'], ['/more', '更多']]
  return <DrawerContext value={api}>
    <button type="button" className="skip" onClick={() => main.current?.focus()}>跳到主要內容</button>
    <div className={`shell ${api.current ? 'drawer-open' : ''} ${running ? 'exam-on' : ''}`} style={running ? { display: 'block' } : undefined}>
      {!running && <nav className="side" aria-label="主要導覽"><Link className="brand" to="/"><b>MIS Exam Lab</b><span>資管研究所速成</span></Link>
        {NAV.map((g, i) => <div key={i}>{i > 0 && <div className="sep" />}{g.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} className="item">{t}{to === '/review' && due > 0 && <span className="tag bad" aria-label={`${due} 項到期`}>{due}</span>}</NavLink>)}</div>)}</nav>}
      {!running && <header className="top"><Link className="brand" to="/"><b>MIS Exam Lab</b><span>資管研究所速成</span></Link><Link className="btn sm" to="/glossary">查名詞</Link></header>}
      <main className="main" ref={main} tabIndex={-1}>
        {sync === 'loading' && blank && <p className="note" role="status">正在載入雲端進度…</p>}
        {(sync === 'error' || sync === 'full') && <p className="note warn" role="alert">{sync === 'error' ? '目前連不上雲端存檔。你可以繼續讀，進度先存在這台裝置，連線後會自動補上。' : '雲端存檔沒有成功。請到「更多 → 計畫與備份」下載完整備份。'}</p>}
        {storageError && sync !== 'ok' && sync !== 'saving' && <p className="note warn" role="alert">這個瀏覽器目前無法儲存進度。關閉頁面前，請先到「計畫與備份」匯出。</p>}
        <Routes>
          <Route path="/" element={<Home />} /><Route path="/map" element={<MapPage />} /><Route path="/learn" element={<Learn />} /><Route path="/learn/:n" element={<Chapter />} /><Route path="/concept/:id" element={<ConceptPage />} />
          <Route path="/papers" element={<Papers />} /><Route path="/practice" element={<PracticeHome />} /><Route path="/practice/run" element={<PracticeRun />} /><Route path="/diagnostic" element={<Diagnostic />} />
          <Route path="/compare" element={<Compare />} /><Route path="/glossary" element={<Glossary />} /><Route path="/essay" element={<EssayList />} /><Route path="/essay/:id" element={<Essay />} />
          <Route path="/exam" element={<ExamHome />} /><Route path="/exam/run" element={<ExamRun />} /><Route path="/exam/result/:key" element={<ExamResult />} />
          <Route path="/review" element={<Review />} /><Route path="/sheets" element={<Sheets />} /><Route path="/sheets/:n" element={<Sheet />} /><Route path="/speed/:min" element={<SpeedReview />} />
          <Route path="/settings" element={<Settings />} /><Route path="/sources" element={<Sources />} /><Route path="/more" element={<More nav={NAV} />} />
          <Route path="*" element={<div className="wrap stack"><h1>找不到這一頁</h1><p>連結可能已經改變。</p><Link className="btn pri" to="/">回到今天的進度</Link></div>} />
        </Routes>
      </main>
      <ConceptDrawer />
      {!running && <nav className="bottom" aria-label="手機導覽">{tabs.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={ICON[to]} /></svg>{t}{to === '/review' && due > 0 ? ` ${due}` : ''}</NavLink>)}</nav>}
    </div>
  </DrawerContext>
}
