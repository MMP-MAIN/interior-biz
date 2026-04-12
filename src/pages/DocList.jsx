import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { CONTRACT_ARTICLES } from '../constants/contract'

export default function DocList() {
  const { get, set, fmt, getSettings } = useData()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [filterYear, setFilterYear] = useState('')
  const [filterMonth, setFilterMonth] = useState('')

  const documents = get('documents')
  const clients = get('clients')
  const projects = get('projects')

  const getClient = (cid) => clients.find(c => c.id === cid) || {}
  const getProject = (pid) => projects.find(p => p.id === pid) || {}

  // Year options from documents
  const years = [...new Set(documents.map(d => (d.date || '').substring(0, 4)).filter(y => y))].sort().reverse()

  // Filter documents
  const filtered = documents.filter(d => {
    const dt = d.date || ''
    if (filterYear && !dt.startsWith(filterYear)) return false
    if (filterMonth && dt.substring(5, 7) !== filterMonth) return false
    return true
  })

  const deleteDoc = (id) => {
    if (!confirm('이 문서를 삭제하시겠습니까?')) return
    set('documents', documents.filter(d => d.id !== id))
    showToast('문서 삭제 완료')
  }

  // Print helpers
  const openPrint = (docId, type) => {
    const d = documents.find(x => x.id === docId)
    if (!d) return
    const s = getSettings() || {}
    const client = getClient(d.clientId)
    const w = window.open('', '', 'width=900,height=700')
    const conAmt = d.conTotal || 0
    const vatAmt = Math.round(conAmt * 0.1)
    const meta = `<meta charset="UTF-8">`

    if (type === 'estimate') {
      let secHtml = ''
      ;(d.sections || []).forEach(sec => {
        secHtml += `<tr style="background:#f0f0f0;"><td colspan="6" style="font-weight:700;border-top:2px solid #999;">${sec.workType} (${sec.area})</td></tr>`
        sec.items.forEach(it => {
          const conUnit = (Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0)
          secHtml += `<tr><td>${it.name}</td><td>${it.spec || ''}</td><td style="text-align:center;">${it.unit}</td><td style="text-align:right;">${it.qty}</td><td style="text-align:right;">${conUnit.toLocaleString()}</td><td style="text-align:right;">${(it.qty * conUnit).toLocaleString()}</td></tr>`
        })
      })
      w.document.write(`<!DOCTYPE html><html><head>${meta}<title>견적서</title><style>body{font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;padding:15mm 12mm;color:#111;font-size:11pt;max-width:210mm;margin:0 auto;}h1{text-align:center;font-size:22pt;font-weight:800;border-bottom:3px solid #111;padding-bottom:12px;}table{width:100%;border-collapse:collapse;font-size:9.5pt;}th{background:#f5f5f5;border:1px solid #ccc;padding:6px 8px;text-align:center;}td{border:1px solid #ddd;padding:5px 8px;}@page{margin:15mm;size:A4;}</style></head><body><h1>견 적 서</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;margin:16px 0;font-size:10pt;"><div>공사명: <strong>${d.workName || '-'}</strong></div><div>작성일: ${d.date || '-'}</div><div>현장: ${d.workLocation || '-'}</div><div>고객: ${client.name || '-'}</div></div><div style="border:2px solid #111;border-radius:6px;padding:12px 20px;margin-bottom:20px;display:flex;justify-content:space-between;font-size:12pt;"><div>공급가액 (VAT별도)</div><div style="font-size:18pt;font-weight:800;">${conAmt.toLocaleString()}원</div></div><table><thead><tr><th>품명</th><th>규격</th><th>단위</th><th>수량</th><th>단가</th><th>금액</th></tr></thead><tbody>${secHtml}</tbody><tfoot><tr><td colspan="5" style="text-align:right;font-weight:700;">공급가액</td><td style="text-align:right;font-weight:700;">${conAmt.toLocaleString()}</td></tr><tr><td colspan="5" style="text-align:right;">부가세(10%)</td><td style="text-align:right;">${vatAmt.toLocaleString()}</td></tr><tr><td colspan="5" style="text-align:right;font-weight:800;font-size:11pt;">총합계(VAT포함)</td><td style="text-align:right;font-weight:800;font-size:11pt;">${(conAmt+vatAmt).toLocaleString()}</td></tr></tfoot></table><div style="margin-top:24px;text-align:right;font-size:10pt;">${s.company || ''}</div></body></html>`)
    } else if (type === 'contract') {
      const payLabels = ['계약금','착수금','중도금','잔금']
      const payPcts = [d.pay1||0, d.pay2||0, d.pay3||0, d.pay4||0]
      const payDates = [d.pay1Date||'', d.pay2Date||'', d.pay3Date||'', d.pay4Date||'']
      const arts = CONTRACT_ARTICLES.map((a, i) => `<div style="margin-bottom:16px;"><div style="font-weight:700;font-size:15px;">제${i + 1}조 (${a.title})</div>${a.clauses.map(c => `<div style="padding-left:20px;margin:4px 0;">${c}</div>`).join('')}</div>`).join('')
      w.document.write(`<!DOCTYPE html><html><head>${meta}<title>계약서</title><style>body{font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;padding:40px;color:#111;line-height:2;max-width:800px;margin:0 auto;}h1{text-align:center;font-size:28px;letter-spacing:8px;border-bottom:3px double #111;padding-bottom:16px;margin-bottom:24px;}@page{margin:20mm;size:A4;}</style></head><body>
      <h1>공 사 계 약 서</h1>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;margin:24px 0;font-size:14px;">
        <div>공사명: <strong>${d.workName || '-'}</strong></div><div>계약일: ${d.date || '-'}</div>
        <div>현장: ${d.workLocation || '-'}</div><div>면적: ${d.area || '-'}</div>
        <div>공사기간: ${d.startDate || d.period?.startDate || '-'} ~ ${d.endDate || d.period?.endDate || '-'}</div>
        <div>계약금액: <strong>${conAmt.toLocaleString()}원</strong> (VAT별도)</div>
      </div>
      <div style="font-weight:700;font-size:15px;margin:24px 0 12px;">대금 납부 조건</div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
        <tr>${payLabels.map((l,i) => `<th style="border:1px solid #ccc;padding:10px;background:#f5f5f5;font-size:13px;">${l} (${payPcts[i]}%)</th>`).join('')}</tr>
        <tr>${payPcts.map(p => `<td style="border:1px solid #ccc;padding:10px;text-align:center;font-size:16px;font-weight:700;">${Math.round(conAmt * p / 100).toLocaleString()}원</td>`).join('')}</tr>
        <tr>${payDates.map(dt => `<td style="border:1px solid #ccc;padding:6px;text-align:center;font-size:11px;color:#888;">${dt || '-'}</td>`).join('')}</tr>
      </table>
      ${arts}
      ${d.warranty ? `<div style="margin:16px 0;padding:12px 16px;background:#f9f9f9;border-radius:8px;font-size:14px;"><strong>하자보수:</strong> ${d.warranty} | 하자보증금: ${d.warrantyPct || 0}%</div>` : ''}
      ${d.special ? `<div style="margin:12px 0;padding:12px 16px;background:#fffbeb;border-radius:8px;font-size:14px;"><strong>특약사항:</strong><br>${d.special}</div>` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:40px;">
        <div style="text-align:center;padding:20px;border:1px solid #ccc;border-radius:8px;"><div style="font-size:12px;color:#888;margin-bottom:16px;">도급인 (갑)</div><div style="border-top:1px solid #999;padding-top:8px;">${client.name || '_______________'} (인)</div></div>
        <div style="text-align:center;padding:20px;border:1px solid #ccc;border-radius:8px;"><div style="font-size:12px;color:#888;margin-bottom:16px;">수급인 (을)</div><div style="border-top:1px solid #999;padding-top:8px;">${s.company || '_______________'} (인)</div></div>
      </div>
      <div style="margin-top:32px;text-align:center;font-size:12px;color:#888;border-top:1px solid #ddd;padding-top:16px;">${s.company || ''} | ${s.phone || ''}</div>
      </body></html>`)
    } else if (type === 'detailed') {
      let secHtml = ''
      ;(d.sections || []).forEach(sec => {
        secHtml += `<tr style="background:#f0f0f0;"><td colspan="10" style="font-weight:700;">${sec.workType} (${sec.area})</td></tr>`
        sec.items.forEach(it => {
          const exU = (Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0)
          const conU = (Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0)
          secHtml += `<tr><td>${it.name}</td><td>${it.spec || ''}</td><td style="text-align:center;">${it.unit}</td><td style="text-align:right;">${it.qty}</td><td style="text-align:right;">${(Number(it.exMat) || 0).toLocaleString()}</td><td style="text-align:right;">${(Number(it.exLab) || 0).toLocaleString()}</td><td style="text-align:right;">${exU.toLocaleString()}</td><td style="text-align:right;">${(it.qty * exU).toLocaleString()}</td><td style="text-align:right;">${conU.toLocaleString()}</td><td style="text-align:right;">${(it.qty * conU).toLocaleString()}</td></tr>`
        })
      })
      w.document.write(`<!DOCTYPE html><html><head>${meta}<title>상세 견적서</title><style>body{font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;padding:12mm 10mm;color:#111;font-size:10pt;}h1{text-align:center;font-size:20pt;font-weight:800;border-bottom:3px solid #111;padding-bottom:12px;}table{width:100%;border-collapse:collapse;font-size:9pt;}th{background:#222;color:#fff;padding:6px 4px;font-size:8pt;text-align:center;}td{border:1px solid #ddd;padding:4px;}@page{margin:12mm;size:A4 landscape;}</style></head><body><h1>상 세 견 적 서</h1><div style="margin:12px 0;font-size:10pt;">공사명: <strong>${d.workName || '-'}</strong> | ${s.company || ''} | ${d.date || ''}</div><table><thead><tr><th>품명</th><th>규격</th><th>단위</th><th>수량</th><th>실행재료</th><th>실행노무</th><th>실행단가</th><th>실행금액</th><th>계약단가</th><th>계약금액</th></tr></thead><tbody>${secHtml}</tbody></table><div style="margin-top:12px;font-size:9pt;color:#888;">마진: ${((d.conTotal || 0) - (d.exTotal || 0)).toLocaleString()}원</div></body></html>`)
    }
    w.document.close()
    setTimeout(() => w.print(), 300)
  }

  return (
    <div>
      <div className="page-header">
        <h2>문서 목록</h2>
        <button className="btn btn-primary" onClick={() => navigate('/documents')}>+ 새 문서 작성</button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={filterYear} onChange={e => setFilterYear(e.target.value)} style={{ padding: '8px 12px', border: '1px solid var(--gray-300)', borderRadius: 8, fontSize: 14 }}>
          <option value="">전체 년도</option>
          {years.map(y => <option key={y} value={y}>{y}년</option>)}
        </select>
        <select value={filterMonth} onChange={e => setFilterMonth(e.target.value)} style={{ padding: '8px 12px', border: '1px solid var(--gray-300)', borderRadius: 8, fontSize: 14 }}>
          <option value="">전체 월</option>
          {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(m => <option key={m} value={m}>{Number(m)}월</option>)}
        </select>
        {(filterYear || filterMonth) && <button className="btn btn-outline btn-sm" onClick={() => { setFilterYear(''); setFilterMonth('') }}>초기화</button>}
        <span style={{ fontSize: 13, color: 'var(--gray-500)' }}>{filtered.length}건{(filterYear || filterMonth) ? ' (필터 적용)' : ''}</span>
      </div>

      <div className="card">
        <div className="card-body" style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr><th>문서번호</th><th>공사명</th><th>고객</th><th>소비자가</th><th>마진</th><th>계약금</th><th>착수금</th><th>중도금</th><th>잔금</th><th>작성일</th><th>문서출력</th><th>관리</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={12} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 40 }}>작성된 문서가 없습니다.</td></tr>
              ) : filtered.map(d => {
                const margin = (d.conTotal || 0) - (d.exTotal || 0)
                const ct = d.conTotal || 0
                return (
                  <tr key={d.id}>
                    <td><strong>{d.number}</strong></td>
                    <td>{d.workName || '-'}</td>
                    <td>{getClient(d.clientId).name || '-'}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(ct)}원</td>
                    <td style={{ textAlign: 'right' }}><span className={`margin-box ${margin >= 0 ? 'positive' : 'negative'}`}>{fmt(margin)}원</span></td>
                    <td style={{ textAlign: 'right', fontSize: 12 }}>{d.pay1 || 0}%<br/><strong>{fmt(Math.round(ct * (d.pay1 || 0) / 100))}</strong></td>
                    <td style={{ textAlign: 'right', fontSize: 12 }}>{d.pay2 || 0}%<br/><strong>{fmt(Math.round(ct * (d.pay2 || 0) / 100))}</strong></td>
                    <td style={{ textAlign: 'right', fontSize: 12 }}>{d.pay3 || 0}%<br/><strong>{fmt(Math.round(ct * (d.pay3 || 0) / 100))}</strong></td>
                    <td style={{ textAlign: 'right', fontSize: 12 }}>{d.pay4 || 0}%<br/><strong>{fmt(Math.round(ct * (d.pay4 || 0) / 100))}</strong></td>
                    <td>{d.date || '-'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => openPrint(d.id, 'estimate')}>견적서</button>
                      <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '4px 8px', marginLeft: 2 }} onClick={() => openPrint(d.id, 'detailed')}>상세</button>
                      <button className="btn btn-outline btn-sm" style={{ fontSize: 11, padding: '4px 8px', marginLeft: 2 }} onClick={() => openPrint(d.id, 'contract')}>계약서</button>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-outline btn-sm" onClick={() => navigate(`/documents/${d.id}`)}>수정</button>
                      <button className="btn btn-outline btn-sm" style={{ marginLeft: 4 }} onClick={() => navigate(`/expenses/${d.id}`)}>지출</button>
                      <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} onClick={() => deleteDoc(d.id)}>삭제</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
