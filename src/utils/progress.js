// 프로젝트 진행률 자동 계산
// 우선순위:
//  1) 공정 스케줄(constructionSchedules)의 단계별 진행률 가중평균 (duration 가중)
//  2) 공정 스케줄이 있지만 모든 진행률이 0 → 날짜 기반 (오늘 vs 시작/종료)
//  3) 공정 스케줄 없음 → 프로젝트 startDate/endDate 기반
//  4) 모두 없음 → 0
//  5) project.status가 '완료' 면 100, '준비'면 최소 5
//
// 반환: 0~100 사이 정수

export const calcProjectProgress = (project, allConstructionSchedules) => {
  if (!project) return 0
  // 완료 상태는 100% 고정
  if (project.status === '완료') return 100

  const schedules = (allConstructionSchedules || []).filter(s => s.projectId === project.id)
  const phases = schedules.flatMap(s => s.phases || [])

  // 1) 공정별 진행률 가중평균
  if (phases.length > 0) {
    const hasManual = phases.some(p => Number(p.progress) > 0)
    if (hasManual) {
      const totalDur = phases.reduce((sum, p) => sum + Math.max(1, Number(p.duration) || 1), 0)
      const weighted = phases.reduce((sum, p) => sum + ((Number(p.progress) || 0) * Math.max(1, Number(p.duration) || 1)), 0)
      return Math.max(0, Math.min(100, Math.round(weighted / totalDur)))
    }
    // 2) 공정 일자 기반 자동
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    let elapsedDays = 0
    let totalDays = 0
    phases.forEach(p => {
      if (!p.startDate || !p.endDate) return
      const s = new Date(p.startDate)
      const e = new Date(p.endDate)
      const dur = Math.max(1, Math.round((e - s) / 86400000) + 1)
      totalDays += dur
      if (today >= e) elapsedDays += dur
      else if (today >= s) {
        const passed = Math.round((today - s) / 86400000) + 1
        elapsedDays += Math.min(dur, passed)
      }
    })
    if (totalDays > 0) return Math.max(0, Math.min(100, Math.round(elapsedDays / totalDays * 100)))
  }

  // 3) 프로젝트 자체 날짜 기반
  if (project.startDate && project.endDate) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const s = new Date(project.startDate)
    const e = new Date(project.endDate)
    if (e <= s) return project.status === '준비' ? 5 : 0
    if (today < s) return project.status === '준비' ? 5 : 0
    if (today >= e) return 100
    const pct = Math.round(((today - s) / (e - s)) * 100)
    return Math.max(5, Math.min(99, pct))
  }

  // 4/5) Fallback
  if (project.status === '준비') return 5
  return Number(project.progress) || 0
}
