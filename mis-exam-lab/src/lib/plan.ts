import { plan } from './content'
import { diffDays } from './date'
import type { State } from './store'

export interface Today { phase: 'round1' | 'sprint' | 'before' | 'after'; day: number; title: string; ch: number | null; main: string[]; mgmt: string[]; paperYear: number | null }
/** 第 1–15 天首輪；之後依 115→111 輪流考古題衝刺；中正考完切到中山重點 */
export function todayPlan(s: Pick<State, 'planStart' | 'exams'>, today: string): Today {
  const n = diffDays(s.planStart, today)
  if (n < 0) return { phase: 'before', day: n, title: plan.days[0].t, ch: 1, main: plan.days[0].main, mgmt: plan.days[0].mgmt, paperYear: null }
  if (n < plan.days.length) { const d = plan.days[n]; return { phase: 'round1', day: n + 1, title: d.t, ch: d.ch, main: d.main, mgmt: d.mgmt, paperYear: null } }
  const k = n - plan.days.length
  // 中正考後到中山考前：中山配分以架構／新興、電商、AI 為主
  if (today > s.exams.med && today <= s.exams.nsysu) { const d = plan.days[[2, 3, 4, 5, 6, 7][k % 6]]; return { phase: 'after', day: n + 1, title: `中山重點：${d.t}`, ch: d.ch, main: d.main, mgmt: [], paperYear: plan.sprint[k % plan.sprint.length] } }
  const m = plan.days[k % plan.days.length]
  return { phase: 'sprint', day: n + 1, title: '混合考古題衝刺', ch: null, main: m.main, mgmt: plan.days[13 + (k % 2)].main, paperYear: plan.sprint[k % plan.sprint.length] }
}
