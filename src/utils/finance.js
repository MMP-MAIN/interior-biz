// ─────────────────────────────────────────────────────────────
// 재무 계산 공통 헬퍼
// Finance.jsx / Dashboard.jsx / Expenses.jsx / ProjectDetail.jsx 에서 공통 사용.
// 수치 불일치 방지를 위해 반드시 이 파일의 함수를 사용할 것.
// VAT 처리는 호출측에서 withVat 로 래핑.
// ─────────────────────────────────────────────────────────────

// 단일 품목 실행가: 수량 × (실행자재 + 실행노무 + 실행경비)
export const itemExecAmount = (it) => {
  return Number(it.qty || 0) * (
    (Number(it.exMat) || 0) +
    (Number(it.exLab) || 0) +
    (Number(it.exExp) || 0)
  )
}

// 문서 실행가 합계: doc.exTotal 우선, 없으면 섹션/품목 합산으로 재계산
export const docExecutionTotal = (doc) => {
  const stored = Number(doc.exTotal || 0)
  if (stored) return stored
  return (doc.sections || []).reduce(
    (s, sec) => s + (sec.items || []).reduce((ss, it) => ss + itemExecAmount(it), 0), 0
  )
}

// docExpenses에서 특정 문서의 type 데이터를 뽑아옴
export const findDocExpense = (docExpenses, docId, type) => {
  const item = (docExpenses || []).find(e => e.docId === docId && e.type === type)
  return (item && item.data) || {}
}

// 입금확인 금액 합계 (payStatus의 confirmed 항목만)
export const confirmedIncome = (doc, payStatus) => {
  const ct = Number(doc.conTotal || 0)
  let paidIn = 0
  ;['pay1', 'pay2', 'pay3', 'pay4'].forEach(k => {
    const ps = payStatus[k] || {}
    const pct = doc[k] || 0
    const amt = ps.amount !== undefined ? Number(ps.amount) : Math.round(ct * pct / 100)
    if (ps.confirmed) paidIn += amt
  })
  return paidIn
}

// 결제확인 금액 합계 (itemStatus의 confirmed 항목만)
export const confirmedExpense = (doc, itemStatus) => {
  let paidOut = 0
  ;(doc.sections || []).forEach((sec, si) => {
    (sec.items || []).forEach((it, ii) => {
      const key = `${si}_${ii}`
      if ((itemStatus[key] || {}).confirmed) paidOut += itemExecAmount(it)
    })
  })
  return paidOut
}

// 문서 단위 수익성 요약
export const docProfitability = (doc, docExpenses) => {
  const ct = Number(doc.conTotal || 0)
  const ex = docExecutionTotal(doc)
  const payStatus = findDocExpense(docExpenses, doc.id, 'payStatus')
  const itemStatus = findDocExpense(docExpenses, doc.id, 'itemStatus')
  const paidIn = confirmedIncome(doc, payStatus)
  const paidOut = confirmedExpense(doc, itemStatus)
  return {
    contract: ct,
    execution: ex,
    paidIn,
    paidOut,
    planMargin: ct - ex,
    planMarginPct: ct > 0 ? Math.round((ct - ex) / ct * 100) : 0,
    receivable: Math.max(0, ct - paidIn),
    payable: Math.max(0, ex - paidOut),
  }
}

// 프로젝트 단위 수익성 요약 (해당 프로젝트의 모든 문서 합산 + Finance 등록 수입·지출 반영)
export const projectProfitability = (projectId, documents, docExpenses, finances) => {
  const docs = (documents || []).filter(d => d.projectId === projectId)
  let contract = 0, execution = 0, paidIn = 0, paidOut = 0
  docs.forEach(d => {
    const s = docProfitability(d, docExpenses)
    contract += s.contract
    execution += s.execution
    paidIn += s.paidIn
    paidOut += s.paidOut
  })
  const finLinked = (finances || []).filter(f => f.projectId === projectId)
  const finIn = finLinked.filter(f => f.type === 'income').reduce((s, f) => s + Number(f.amount || 0), 0)
  const finOut = finLinked.filter(f => f.type === 'expense').reduce((s, f) => s + Number(f.amount || 0), 0)
  return {
    docs,
    contract,
    execution,
    paidIn,
    paidOut,
    finIn,
    finOut,
    planMargin: contract - execution,                        // 예상이익 = 계약가 − 실행가
    planMarginPct: contract > 0 ? Math.round((contract - execution) / contract * 100) : 0,
    realMargin: contract - execution - finOut,               // 실이익(예상): 계약가 − 실행가 − 지출
    cashMargin: (paidIn + finIn) - (paidOut + finOut),       // 현금흐름 실이익
    receivable: Math.max(0, contract - paidIn),
    payable: Math.max(0, execution - paidOut),
    expenseLinked: finOut,                                   // 프로젝트에 연결된 Finance 지출 합계
  }
}

// VAT 래퍼
export const withVat = (amount, showVat) => showVat
  ? Number(amount || 0) + Math.round(Number(amount || 0) * 0.1)
  : Number(amount || 0)

// 예산 사용률 (Finance 지출 누적 / 실행가)
export const budgetUsagePct = (execution, spent) => {
  const e = Number(execution || 0)
  if (e <= 0) return 0
  return Math.round((Number(spent || 0) / e) * 100)
}

// 사용률 → 경고 등급
// none(0~89) / warn(90~99) / over(100+)
export const budgetAlertLevel = (pct) => {
  if (pct >= 100) return 'over'
  if (pct >= 90) return 'warn'
  return 'none'
}
