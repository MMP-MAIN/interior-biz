import { CONTRACT_ARTICLES } from '../constants/contract'
import { CM_ARTICLES } from '../constants/cmContract'

const meta = '<meta charset="UTF-8">'
const fontFamily = "'Malgun Gothic','Apple SD Gothic Neo','Pretendard',sans-serif"

export function printEstimateDoc(doc, settings, client) {
  const ct = doc.conTotal || 0
  const vatAmt = Math.round(ct * 0.1)
  const w = window.open('', '', 'width=900,height=700')

  // 총 항목 수 계산 → 행수가 많으면 폰트 자동 축소
  let rowCount = 0
  ;(doc.sections || []).forEach(sec => {
    rowCount += 1
    sec.items.forEach(it => {
      const conUnit = (Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0)
      const conAmt = Number(it.qty || 0) * conUnit
      if (it.name || conAmt > 0) rowCount += 1
    })
  })

  // 동적 스케일: 항목 많을수록 더 압축
  let tblFont = 9, tblPad = 3, rowH = 1.2
  if (rowCount > 25) { tblFont = 8; tblPad = 2; rowH = 1.15 }
  if (rowCount > 35) { tblFont = 7.5; tblPad = 1.5; rowH = 1.1 }
  if (rowCount > 45) { tblFont = 7; tblPad = 1; rowH = 1.05 }

  let secHtml = ''
  ;(doc.sections || []).forEach(sec => {
    secHtml += `<tr><td colspan="6" style="background:#f0f0f0;font-weight:700;border-top:1.5px solid #999;padding:${tblPad}px 5px;">${sec.workType}</td></tr>`
    sec.items.forEach(it => {
      const conUnit = (Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0)
      const conAmt = Number(it.qty || 0) * conUnit
      if (it.name || conAmt > 0) {
        secHtml += `<tr><td>${it.name || ''}</td><td>${it.spec || ''}</td><td style="text-align:center;">${it.unit || ''}</td><td style="text-align:right;">${Number(it.qty || 0).toLocaleString()}</td><td style="text-align:right;">${conUnit.toLocaleString()}</td><td style="text-align:right;">${conAmt.toLocaleString()}</td></tr>`
      }
    })
  })

  w.document.write(`<!DOCTYPE html><html><head>${meta}<title>견적서</title>
  <style>
  *{box-sizing:border-box;}
  html,body{margin:0;padding:0;}
  body{font-family:${fontFamily};padding:10mm 10mm;color:#111;font-size:10pt;line-height:1.3;}
  h1{text-align:center;font-size:18pt;font-weight:800;letter-spacing:3px;border-bottom:2px solid #111;padding-bottom:6px;margin:0 0 8px;}
  .info{display:grid;grid-template-columns:1fr 1fr 1fr;gap:2px 16px;margin-bottom:8px;font-size:9pt;}.info .label{color:#555;font-weight:600;}
  .top-row{display:grid;grid-template-columns:1.2fr 2fr;gap:8px;margin-bottom:8px;align-items:stretch;}
  .total-box{border:1.5px solid #111;border-radius:4px;padding:6px 10px;display:flex;flex-direction:column;justify-content:center;font-size:9pt;}.total-box .amount{font-size:14pt;font-weight:800;margin-top:2px;}
  .pay-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;font-size:8.5pt;}.pay-card{border:1px solid #ccc;border-radius:3px;padding:4px 3px;text-align:center;}.plabel{font-size:7.5pt;color:#555;font-weight:600;}.pvalue{font-size:10pt;font-weight:700;margin-top:1px;}
  table{width:100%;border-collapse:collapse;font-size:${tblFont}pt;margin-bottom:6px;line-height:${rowH};}
  th{background:#f5f5f5;border:1px solid #ccc;padding:${tblPad + 1}px 4px;font-weight:700;text-align:center;font-size:${tblFont}pt;}
  td{border:1px solid #ddd;padding:${tblPad}px 5px;}
  .footer{margin-top:10px;padding-top:6px;border-top:1.5px solid #111;display:flex;justify-content:space-between;font-size:9pt;}.company{font-size:12pt;font-weight:700;}
  @page{margin:10mm;size:A4;}
  @media print {
    body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
    tr,td,th{page-break-inside:avoid;}
  }
  </style></head><body>
  <h1>견 적 서</h1>
  <div class="info">
    <div><span class="label">공사명:</span> ${doc.workName || '-'}</div>
    <div><span class="label">현장:</span> ${doc.workLocation || '-'}</div>
    <div><span class="label">고객:</span> ${client.name || '-'} ${client.phone || ''}</div>
    <div><span class="label">작성일:</span> ${doc.date || '-'}</div>
    <div><span class="label">면적:</span> ${doc.area || '-'}</div>
    <div><span class="label">기간:</span> ${doc.startDate || doc.period?.startDate || '-'} ~ ${doc.endDate || doc.period?.endDate || '-'}</div>
  </div>
  <div class="top-row">
    <div class="total-box"><div>공급가액 (VAT 별도)</div><div class="amount">${ct.toLocaleString()}원</div></div>
    <div class="pay-grid">
      <div class="pay-card"><div class="plabel">계약금 (${doc.pay1 || 0}%)</div><div class="pvalue">${Math.round(ct * (doc.pay1 || 0) / 100).toLocaleString()}</div></div>
      <div class="pay-card"><div class="plabel">착수금 (${doc.pay2 || 0}%)</div><div class="pvalue">${Math.round(ct * (doc.pay2 || 0) / 100).toLocaleString()}</div></div>
      <div class="pay-card"><div class="plabel">중도금 (${doc.pay3 || 0}%)</div><div class="pvalue">${Math.round(ct * (doc.pay3 || 0) / 100).toLocaleString()}</div></div>
      <div class="pay-card"><div class="plabel">잔금 (${doc.pay4 || 0}%)</div><div class="pvalue">${Math.round(ct * (doc.pay4 || 0) / 100).toLocaleString()}</div></div>
    </div>
  </div>
  <table><thead><tr><th style="width:28%;">품명</th><th style="width:22%;">규격</th><th style="width:6%;">단위</th><th style="width:10%;">수량</th><th style="width:14%;">단가</th><th style="width:20%;">금액</th></tr></thead>
  <tbody>${secHtml}</tbody>
  <tfoot>
    <tr><td colspan="5" style="text-align:right;font-weight:700;border-top:1.5px solid #111;">공급가액</td><td style="text-align:right;font-weight:700;border-top:1.5px solid #111;">${ct.toLocaleString()}</td></tr>
    <tr><td colspan="5" style="text-align:right;">부가세 (10%)</td><td style="text-align:right;">${vatAmt.toLocaleString()}</td></tr>
    <tr><td colspan="5" style="text-align:right;font-weight:800;background:#f5f5f5;">합계 (VAT포함)</td><td style="text-align:right;font-weight:800;background:#f5f5f5;">${(ct + vatAmt).toLocaleString()}</td></tr>
  </tfoot></table>
  <div class="footer"><div style="font-size:8.5pt;color:#555;">위와 같이 견적합니다.</div><div style="text-align:right;"><div class="company">${settings.company || ''}</div><div style="font-size:8pt;color:#555;">${settings.phone || ''} ${settings.email ? '| ' + settings.email : ''}</div></div></div>
  </body></html>`)
  w.document.close()
  setTimeout(() => w.print(), 300)
}

export function printDetailedDoc(doc, settings, client) {
  const ct = doc.conTotal || 0
  const vatAmt = Math.round(ct * 0.1)
  const w = window.open('', '', 'width=1000,height=700')

  let grandMat = 0, grandLab = 0, grandExp = 0
  let secHtml = ''
  ;(doc.sections || []).forEach(sec => {
    let sMat = 0, sLab = 0, sExp = 0
    let rows = ''
    sec.items.forEach((it, idx) => {
      const qty = Number(it.qty || 0)
      const mU = Number(it.conMat) || 0
      const lU = Number(it.conLab) || 0
      const eU = Number(it.conExp) || 0
      const unit = mU + lU + eU
      if (!it.name && unit === 0) return
      const mA = qty * mU, lA = qty * lU, eA = qty * eU
      const total = mA + lA + eA
      sMat += mA; sLab += lA; sExp += eA
      rows += `<tr>
        <td style="text-align:center;color:#888;">${idx + 1}</td>
        <td><b>${it.name || ''}</b></td>
        <td style="color:#555;">${it.spec || ''}</td>
        <td style="text-align:center;">${it.unit || ''}</td>
        <td style="text-align:right;">${qty.toLocaleString()}</td>
        <td style="text-align:right;">${mU.toLocaleString()}</td>
        <td style="text-align:right;">${mA.toLocaleString()}</td>
        <td style="text-align:right;">${lU.toLocaleString()}</td>
        <td style="text-align:right;">${lA.toLocaleString()}</td>
        <td style="text-align:right;">${eU.toLocaleString()}</td>
        <td style="text-align:right;">${eA.toLocaleString()}</td>
        <td style="text-align:right;font-weight:700;">${total.toLocaleString()}</td>
      </tr>`
    })
    const sTotal = sMat + sLab + sExp
    grandMat += sMat; grandLab += sLab; grandExp += sExp
    if (rows) {
      secHtml += `<tr><td colspan="12" style="background:#111;color:#fff;padding:6px 10px;font-weight:700;border-top:2px solid #111;">${sec.workType}</td></tr>
      ${rows}
      <tr style="background:#f5f5f5;">
        <td colspan="6" style="text-align:right;font-weight:700;padding:6px 8px;">소계</td>
        <td style="text-align:right;font-weight:700;">${sMat.toLocaleString()}</td>
        <td></td>
        <td style="text-align:right;font-weight:700;">${sLab.toLocaleString()}</td>
        <td></td>
        <td style="text-align:right;font-weight:700;">${sExp.toLocaleString()}</td>
        <td style="text-align:right;font-weight:800;">${sTotal.toLocaleString()}</td>
      </tr>`
    }
  })
  const grandTotal = grandMat + grandLab + grandExp

  // 행수 기반 동적 스케일 (1페이지 유지)
  let rowCount = 0
  ;(doc.sections || []).forEach(sec => { rowCount += 1; sec.items.forEach(it => { const u = (Number(it.conMat)||0)+(Number(it.conLab)||0)+(Number(it.conExp)||0); if (it.name || u > 0) rowCount += 1 }) })
  let tblFont = 8, tblPad = 3, hFont = 17, titleFont = 14
  if (rowCount > 22) { tblFont = 7.5; tblPad = 2.5; hFont = 15; titleFont = 13 }
  if (rowCount > 30) { tblFont = 7;   tblPad = 2;   hFont = 14; titleFont = 12 }
  if (rowCount > 40) { tblFont = 6.5; tblPad = 1.5; hFont = 13; titleFont = 11 }
  if (rowCount > 50) { tblFont = 6;   tblPad = 1;   hFont = 12; titleFont = 10 }

  w.document.write(`<!DOCTYPE html><html><head>${meta}<title>상세 견적서</title>
  <style>
  *{box-sizing:border-box;}html,body{margin:0;padding:0;}body{font-family:${fontFamily};padding:8mm;color:#111;font-size:${tblFont + 1}pt;}
  h1{text-align:center;font-size:${hFont}pt;font-weight:800;letter-spacing:3px;border-bottom:2px solid #111;padding-bottom:5px;margin:0 0 6px;}
  .info{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1px 14px;margin-bottom:5px;font-size:${tblFont}pt;}.info .label{color:#555;font-weight:600;}
  .total-box{display:flex;justify-content:space-between;align-items:center;border:1.2px solid #111;border-radius:3px;padding:5px 12px;margin-bottom:6px;font-size:${tblFont}pt;}.total-box .amt{font-size:${titleFont}pt;font-weight:800;}
  table{width:100%;border-collapse:collapse;font-size:${tblFont}pt;line-height:1.15;}
  th{background:#333;color:#fff;padding:${tblPad}px 3px;font-weight:700;text-align:center;border:1px solid #333;font-size:${tblFont}pt;}
  td{border:1px solid #ddd;padding:${tblPad - 1}px 4px;}
  thead th.grp{background:#555;}
  .foot{background:#f0f0f0;}
  .footer{margin-top:6px;padding-top:4px;border-top:1px solid #111;display:flex;justify-content:space-between;font-size:${tblFont}pt;}
  .company{font-size:${titleFont - 2}pt;font-weight:700;}
  @page{margin:6mm;size:A4 landscape;}
  @media print { body{-webkit-print-color-adjust:exact;print-color-adjust:exact;} tr,td,th{page-break-inside:avoid;} }
  </style></head><body>
  <h1>상 세 견 적 서</h1>
  <div class="info">
    <div><span class="label">공사명:</span> ${doc.workName || '-'}</div>
    <div><span class="label">현장:</span> ${doc.workLocation || '-'}</div>
    <div><span class="label">고객:</span> ${client.name || '-'} ${client.phone || ''}</div>
    <div><span class="label">작성일:</span> ${doc.date || '-'}</div>
    <div><span class="label">면적:</span> ${doc.area || '-'}</div>
    <div><span class="label">공사기간:</span> ${doc.startDate || doc.period?.startDate || '-'} ~ ${doc.endDate || doc.period?.endDate || '-'}</div>
  </div>
  <div class="total-box">
    <div>공급가액 (VAT 별도)</div>
    <div class="amt">${ct.toLocaleString()}원</div>
    <div style="font-size:9pt;color:#555;">재료 ${grandMat.toLocaleString()} · 노무 ${grandLab.toLocaleString()} · 경비 ${grandExp.toLocaleString()}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th rowspan="2" style="width:28px;">No</th>
        <th rowspan="2">품명</th>
        <th rowspan="2">규격</th>
        <th rowspan="2" style="width:38px;">단위</th>
        <th rowspan="2" style="width:50px;">수량</th>
        <th colspan="2" class="grp">재료비</th>
        <th colspan="2" class="grp">노무비</th>
        <th colspan="2" class="grp">경비</th>
        <th rowspan="2" style="width:80px;">합계</th>
      </tr>
      <tr>
        <th style="width:65px;">단가</th><th style="width:75px;">금액</th>
        <th style="width:65px;">단가</th><th style="width:75px;">금액</th>
        <th style="width:55px;">단가</th><th style="width:65px;">금액</th>
      </tr>
    </thead>
    <tbody>${secHtml || '<tr><td colspan="12" style="text-align:center;padding:20px;color:#888;">항목이 없습니다.</td></tr>'}</tbody>
    <tfoot>
      <tr class="foot" style="border-top:2px solid #111;">
        <td colspan="6" style="text-align:right;font-weight:800;padding:8px;">총 합계</td>
        <td style="text-align:right;font-weight:800;">${grandMat.toLocaleString()}</td>
        <td></td>
        <td style="text-align:right;font-weight:800;">${grandLab.toLocaleString()}</td>
        <td></td>
        <td style="text-align:right;font-weight:800;">${grandExp.toLocaleString()}</td>
        <td style="text-align:right;font-weight:800;font-size:10pt;">${grandTotal.toLocaleString()}</td>
      </tr>
      <tr>
        <td colspan="11" style="text-align:right;padding:4px 8px;">부가세 (10%)</td>
        <td style="text-align:right;">${vatAmt.toLocaleString()}</td>
      </tr>
      <tr style="background:#f5f5f5;">
        <td colspan="11" style="text-align:right;font-weight:800;padding:6px 8px;font-size:10pt;">총 합계 (VAT 포함)</td>
        <td style="text-align:right;font-weight:800;font-size:10pt;">${(grandTotal + vatAmt).toLocaleString()}</td>
      </tr>
    </tfoot>
  </table>
  <div class="footer">
    <div style="font-size:8.5pt;color:#555;">위와 같이 상세 견적합니다.</div>
    <div style="text-align:right;"><div class="company">${settings.company || ''}</div><div style="font-size:8pt;color:#555;">${settings.phone || ''} ${settings.email ? '| ' + settings.email : ''}</div></div>
  </div>
  </body></html>`)
  w.document.close()
  setTimeout(() => w.print(), 300)
}

export function printContractDoc(doc, settings, client) {
  const ct = doc.conTotal || 0
  const payLabels = ['계약금', '착수금', '중도금', '잔금']
  const payPcts = [doc.pay1 || 0, doc.pay2 || 0, doc.pay3 || 0, doc.pay4 || 0]
  const payDates = [doc.pay1Date || '', doc.pay2Date || '', doc.pay3Date || '', doc.pay4Date || '']
  const w = window.open('', '', 'width=900,height=700')

  // auto 플레이스홀더를 실제 값으로 치환한 조항 생성
  const vatAmt = Math.round(ct * 0.1)
  const payLines = payLabels.map((l, i) => {
    if ((payPcts[i] || 0) === 0) return null
    const amt = Math.round(ct * (payPcts[i] || 0) / 100)
    const dt = payDates[i] ? ` (${payDates[i]})` : ''
    return `${i + 1}. ${l}: 계약금액의 ${payPcts[i]}% = ${amt.toLocaleString()}원${dt}`
  }).filter(Boolean)

  const processedArticles = CONTRACT_ARTICLES.map(art => {
    if (art.auto === 'amount') {
      return { ...art, clauses: [
        `1. 총 공사대금: 금 ${ct.toLocaleString()}원정 (₩${ct.toLocaleString()}) (VAT 별도)`,
        `2. 부가가치세(10%): ${vatAmt.toLocaleString()}원 별도`,
        `3. VAT 포함 총액: ${(ct + vatAmt).toLocaleString()}원`,
        '4. 상기 금액에는 디자인, 자재, 시공 관리, 감리 비용이 포함되어 있다.',
        '5. 견적서에 명시되지 않은 항목(별도공사)은 본 공사금액에 포함되지 않으며, 추가 시공 시 별도 정산한다.'
      ] }
    }
    if (art.auto === 'payment') {
      const bankLine = settings.bank
        ? `${payLines.length + 1}. 대금 지급은 지정 계좌(${settings.bank})로 이체하며, 이체 수수료는 갑이 부담한다.`
        : `${payLines.length + 1}. 대금 지급은 지정 계좌(___________________________)로 이체하며, 이체 수수료는 갑이 부담한다.`
      return { ...art, clauses: payLines.length > 0
        ? [...payLines, bankLine]
        : ['1. 대금 지급 조건은 갑·을 협의 후 별도 정한다.'] }
    }
    if (art.auto === 'warranty') {
      const w = doc.warranty || '준공일로부터 1년'
      return { ...art, clauses: [
        `1. 하자보수 기간: ${w}`,
        '2. 하자보수 기간 중 시공 하자 발생 시 을은 통보일로부터 7일 이내 보수에 착수한다.',
        '3. 하자 신고 시 갑은 사진·영상 등 증빙자료를 첨부하여 서면(문자·이메일 포함)으로 통보한다.',
        '4. 다음 각 호는 하자보수(A/S) 대상에서 제외한다.',
        '  가. 갑 또는 제3자의 사용상 부주의로 인한 파손·변형·고장',
        '  나. 자연 마모, 변색, 건조 수축에 의한 미세 균열',
        '  다. 색상·무늬·질감의 미세한 차이 (천연 자재 특성 포함)',
        '  라. 갑이 을의 동의 없이 자체적으로 보수·변경한 부분',
        '  마. 이사·가구 배치 등 입주 과정에서 발생한 손상',
        '  바. 결로·누수 등 건물 구조체 하자에 기인한 문제'
      ] }
    }
    if (art.auto === 'special') {
      const sp = (doc.special || '').trim()
      if (!sp) return { ...art, clauses: ['별도의 특약사항 없음.'] }
      return { ...art, clauses: sp.split(/\n+/).map((s, i) => `${i + 1}. ${s.trim()}`) }
    }
    return art
  })

  // 16조항 총 절수 기반 동적 스케일 (1페이지 유지)
  const clauseCount = processedArticles.reduce((s, a) => s + (Array.isArray(a.clauses) ? a.clauses.length : 1), 0)
  const specialLen = (doc.special || '').length
  let base = 8    // 본문 pt
  if (clauseCount + specialLen / 40 > 40) base = 7.5
  if (clauseCount + specialLen / 40 > 50) base = 7
  if (clauseCount + specialLen / 40 > 60) base = 6.5

  w.document.write(`<!DOCTYPE html><html><head>${meta}<title>계약서</title>
  <style>
  *{box-sizing:border-box;}html,body{margin:0;padding:0;}
  body{font-family:${fontFamily};padding:8mm 9mm;color:#111;line-height:1.35;font-size:${base}pt;}
  h1{text-align:center;font-size:${base + 10}pt;letter-spacing:5px;margin:0 0 6px;padding-bottom:5px;border-bottom:2px double #111;font-weight:800;}
  .info{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1px 14px;margin-bottom:6px;font-size:${base}pt;}.info .label{color:#555;font-weight:600;}
  .pay-title{font-weight:700;font-size:${base + 1}pt;margin:4px 0 3px;}
  .pay-table{width:100%;border-collapse:collapse;margin-bottom:6px;}
  .pay-table th{border:1px solid #ccc;padding:3px 4px;background:#f5f5f5;font-size:${base}pt;}
  .pay-table td{border:1px solid #ccc;padding:3px 4px;text-align:center;}
  .pay-amt{font-size:${base + 2}pt;font-weight:700;}
  .pay-date{font-size:${base - 1}pt;color:#666;}
  .articles{column-count:2;column-gap:8mm;column-rule:1px solid #eee;margin-top:4px;}
  .article{break-inside:avoid;margin-bottom:4px;}
  .article-title{font-weight:700;font-size:${base}pt;margin-bottom:1px;}
  .clause{padding-left:10px;font-size:${base}pt;line-height:1.3;margin-bottom:1px;}
  .extra{margin:4px 0;padding:4px 8px;background:#f9f9f9;border:1px solid #eee;border-radius:3px;font-size:${base}pt;line-height:1.3;}
  .sign-date{text-align:center;font-size:${base + 2}pt;font-weight:700;margin:8px 0 6px;}
  .sign{display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-top:4px;}
  .sign-box{padding:8px 10px;border:1px solid #111;border-radius:3px;}
  .sign-box .role{text-align:center;font-size:${base + 1}pt;font-weight:700;border-bottom:1px solid #111;padding-bottom:4px;margin-bottom:6px;}
  .sign-row{display:flex;align-items:flex-end;gap:6px;font-size:${base}pt;line-height:1.6;padding:2px 0;border-bottom:1px dotted #ccc;}
  .sign-row .lbl{flex:0 0 60px;color:#555;font-weight:600;}
  .sign-row .val{flex:1;min-height:14px;}
  .sign-row .seal{flex:0 0 28px;text-align:center;font-weight:700;}
  .company-footer{margin-top:4px;text-align:center;font-size:${base - 1}pt;color:#666;}
  @page{margin:6mm 7mm;size:A4;}
  @media print { body{-webkit-print-color-adjust:exact;print-color-adjust:exact;} .article,.sign-box{page-break-inside:avoid;} }
  </style></head><body>
  <h1>공 사 계 약 서</h1>
  <div class="info">
    <div><span class="label">공사명:</span> ${doc.workName || '-'}</div>
    <div><span class="label">현장:</span> ${doc.workLocation || '-'}</div>
    <div><span class="label">면적:</span> ${doc.area || '-'}</div>
    <div><span class="label">계약일:</span> ${doc.date || '-'}</div>
    <div><span class="label">공사기간:</span> ${doc.startDate || doc.period?.startDate || '-'} ~ ${doc.endDate || doc.period?.endDate || '-'}</div>
    <div><span class="label">계약금액:</span> <strong>${ct.toLocaleString()}원</strong> (VAT 별도)</div>
  </div>
  <div class="pay-title">대금 납부 조건</div>
  <table class="pay-table">
    <tr>${payLabels.map((l, i) => `<th>${l} (${payPcts[i]}%)</th>`).join('')}</tr>
    <tr>${payPcts.map(p => `<td class="pay-amt">${Math.round(ct * p / 100).toLocaleString()}원</td>`).join('')}</tr>
    <tr>${payDates.map(dt => `<td class="pay-date">${dt || '-'}</td>`).join('')}</tr>
  </table>
  <div class="articles">
    ${processedArticles.map((art, i) => `<div class="article"><div class="article-title">제${i + 1}조 (${art.title})</div>${(Array.isArray(art.clauses) ? art.clauses : [art]).map(c => `<div class="clause">${typeof c === 'string' ? c : (c.text || '')}</div>`).join('')}</div>`).join('')}
  </div>
  <div class="sign-date">${doc.date ? doc.date.replace(/-/g, '. ') + '.' : '20    년    월    일'}</div>
  <div class="sign">
    <div class="sign-box">
      <div class="role">도급인 (갑)</div>
      <div class="sign-row"><span class="lbl">주소</span><span class="val">${client.address || ''}</span></div>
      <div class="sign-row"><span class="lbl">연락처</span><span class="val">${client.phone || ''}</span></div>
      <div class="sign-row"><span class="lbl">성명</span><span class="val">${client.name || ''}</span><span class="seal">(인)</span></div>
    </div>
    <div class="sign-box">
      <div class="role">수급인 (을)</div>
      <div class="sign-row"><span class="lbl">상호</span><span class="val">${settings.company || ''}</span></div>
      <div class="sign-row"><span class="lbl">주소</span><span class="val">${settings.address || ''}</span></div>
      <div class="sign-row"><span class="lbl">사업자</span><span class="val">${settings.biznum || ''}</span></div>
      <div class="sign-row"><span class="lbl">대표</span><span class="val">${settings.ceo || ''}</span><span class="seal">(인)</span></div>
    </div>
  </div>
  <div class="company-footer">${settings.company || ''} | ${settings.phone || ''}</div>
  </body></html>`)
  w.document.close()
  setTimeout(() => w.print(), 300)
}

// CM for Fee 계약서 출력 (감리수수료 정액·분할제)
export function printCMDoc(doc, settings, client) {
  const fee = Number(doc.fee || 0)
  const vatAmt = Math.round(fee * 0.1)
  const stages = doc.stages || []   // [{ label, pct, date, when }]
  const w = window.open('', '', 'width=900,height=700')

  const stageLines = stages.filter(s => (s.pct || 0) > 0).map((s, i) => {
    const amt = Math.round(fee * (s.pct || 0) / 100)
    const dt = s.date ? `(${s.date})` : (s.when || '')
    return `${i + 1}. ${s.label}: 감리수수료의 ${s.pct}% = ${amt.toLocaleString()}원 ${dt}`
  })

  const bankLine = settings.bank
    ? `감리수수료는 [${settings.bank}] 계좌로 입금하며, 이체 수수료는 갑이 부담한다.`
    : '감리수수료는 지정 계좌(___________________________)로 입금하며, 이체 수수료는 갑이 부담한다.'

  const processed = CM_ARTICLES.map(art => {
    if (art.auto === 'fee') {
      return { ...art, clauses: [
        `1. 감리수수료(을의 보수) 총액: 금 ${fee.toLocaleString()}원정 (₩${fee.toLocaleString()}) (VAT 별도)`,
        `2. 부가가치세(10%): ${vatAmt.toLocaleString()}원 별도`,
        `3. VAT 포함 합계: ${(fee + vatAmt).toLocaleString()}원`,
        '4. 본 감리수수료는 을의 디자인·CM·감리·자문 업무 일체에 대한 보수이며, 공사 실비(자재·시공·외주비)와는 별개로 한다.',
        '5. 본 계약 외 갑의 추가 자문·감리 요청 시 별도 정산할 수 있으며, 사전에 갑·을 협의로 단가를 정한다.'
      ] }
    }
    if (art.auto === 'payment') {
      return { ...art, clauses: stageLines.length > 0
        ? [...stageLines, `${stageLines.length + 1}. ${bankLine}`, `${stageLines.length + 2}. 갑은 각 단계 도래일로부터 7일 이내에 해당 금액을 입금한다. 지연 시 연 15%의 지연이자를 가산한다.`]
        : [`1. 감리수수료 결제 단계는 갑·을 협의로 정한다.`, `2. ${bankLine}`] }
    }
    if (art.auto === 'special') {
      const sp = (doc.special || '').trim()
      if (!sp) return { ...art, clauses: ['별도의 특약사항 없음.'] }
      const parts = sp.split('\n').filter(Boolean)
      return { ...art, clauses: parts.map((s, i) => `${i + 1}. ${s.trim()}`) }
    }
    return art
  })

  // 동적 폰트 스케일 (1페이지 유지)
  const clauseCount = processed.reduce((s, a) => s + (a.clauses?.length || 1), 0)
  const specialLen = (doc.special || '').length
  let base = 8
  if (clauseCount + specialLen / 40 > 40) base = 7.5
  if (clauseCount + specialLen / 40 > 50) base = 7
  if (clauseCount + specialLen / 40 > 60) base = 6.5

  w.document.write(`<!DOCTYPE html><html><head>${meta}<title>CM for Fee 계약서</title>
  <style>
  *{box-sizing:border-box;}html,body{margin:0;padding:0;}
  body{font-family:${fontFamily};padding:8mm 9mm;color:#111;line-height:1.35;font-size:${base}pt;}
  .badge-row{text-align:center;margin-bottom:4px;}
  .badge-row span{display:inline-block;padding:2px 10px;background:#111;color:#fff;border-radius:10px;font-size:${base - 1}pt;letter-spacing:1.5px;font-weight:700;}
  h1{text-align:center;font-size:${base + 10}pt;letter-spacing:4px;margin:0 0 6px;padding-bottom:5px;border-bottom:2px double #111;font-weight:800;}
  .info{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1px 14px;margin-bottom:6px;font-size:${base}pt;}.info .label{color:#555;font-weight:600;}
  .summary{padding:6px 12px;border:1.2px solid #111;border-radius:4px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;}
  .summary .amt{font-size:${base + 4}pt;font-weight:800;}
  .articles{column-count:2;column-gap:8mm;column-rule:1px solid #eee;margin-top:4px;}
  .article{break-inside:avoid;margin-bottom:4px;}
  .article-title{font-weight:700;font-size:${base}pt;margin-bottom:1px;}
  .clause{padding-left:10px;font-size:${base}pt;line-height:1.3;margin-bottom:1px;}
  .sign-date{text-align:center;font-size:${base + 2}pt;font-weight:700;margin:8px 0 6px;}
  .sign{display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-top:4px;}
  .sign-box{padding:8px 10px;border:1px solid #111;border-radius:3px;}
  .sign-box .role{text-align:center;font-size:${base + 1}pt;font-weight:700;border-bottom:1px solid #111;padding-bottom:4px;margin-bottom:6px;}
  .sign-row{display:flex;align-items:flex-end;gap:6px;font-size:${base}pt;line-height:1.6;padding:2px 0;border-bottom:1px dotted #ccc;}
  .sign-row .lbl{flex:0 0 60px;color:#555;font-weight:600;}
  .sign-row .val{flex:1;min-height:14px;}
  .sign-row .seal{flex:0 0 28px;text-align:center;font-weight:700;}
  .company-footer{margin-top:4px;text-align:center;font-size:${base - 1}pt;color:#666;}
  @page{margin:6mm 7mm;size:A4;}
  @media print { body{-webkit-print-color-adjust:exact;print-color-adjust:exact;} .article,.sign-box{page-break-inside:avoid;} }
  </style></head><body>
  <div class="badge-row"><span>CM for Fee · 감리 전용</span></div>
  <h1>인테리어 감리 계약서</h1>
  <div class="info">
    <div><span class="label">공사명:</span> ${doc.workName || '-'}</div>
    <div><span class="label">현장:</span> ${doc.workLocation || '-'}</div>
    <div><span class="label">면적:</span> ${doc.area || '-'}</div>
    <div><span class="label">계약일:</span> ${doc.date || '-'}</div>
    <div><span class="label">공사기간:</span> ${doc.startDate || '-'} ~ ${doc.endDate || '-'}</div>
    <div><span class="label">하자보수:</span> 준공일로부터 <strong>2개월</strong> (감리 범위 한정)</div>
  </div>
  <div class="summary">
    <div>
      <div style="font-size:${base - 1}pt;color:#555;">감리수수료 (VAT 별도)</div>
      <div style="font-size:${base - 1}pt;color:#888;">실비(자재·시공·외주)는 갑이 시공사·자재상에 직접 결제</div>
    </div>
    <div class="amt">${fee.toLocaleString()}원</div>
  </div>
  <div class="articles">
    ${processed.map((art, i) => `<div class="article"><div class="article-title">제${i + 1}조 (${art.title})</div>${(Array.isArray(art.clauses) ? art.clauses : [art]).map(c => `<div class="clause">${typeof c === 'string' ? c : (c.text || '')}</div>`).join('')}</div>`).join('')}
  </div>
  <div class="sign-date">${doc.date ? doc.date.replace(/-/g, '. ') + '.' : '20    년    월    일'}</div>
  <div class="sign">
    <div class="sign-box">
      <div class="role">발주자 (갑)</div>
      <div class="sign-row"><span class="lbl">주소</span><span class="val">${client.address || ''}</span></div>
      <div class="sign-row"><span class="lbl">연락처</span><span class="val">${client.phone || ''}</span></div>
      <div class="sign-row"><span class="lbl">성명</span><span class="val">${client.name || ''}</span><span class="seal">(인)</span></div>
    </div>
    <div class="sign-box">
      <div class="role">CM · 감리자 (을)</div>
      <div class="sign-row"><span class="lbl">상호</span><span class="val">${settings.company || ''}</span></div>
      <div class="sign-row"><span class="lbl">주소</span><span class="val">${settings.address || ''}</span></div>
      <div class="sign-row"><span class="lbl">사업자</span><span class="val">${settings.biznum || ''}</span></div>
      <div class="sign-row"><span class="lbl">대표</span><span class="val">${settings.ceo || ''}</span><span class="seal">(인)</span></div>
    </div>
  </div>
  <div class="company-footer">${settings.company || ''} | ${settings.phone || ''}</div>
  </body></html>`)
  w.document.close()
  setTimeout(() => w.print(), 300)
}
