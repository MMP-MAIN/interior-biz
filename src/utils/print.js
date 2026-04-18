import { CONTRACT_ARTICLES } from '../constants/contract'
import { WARRANTY_BY_TRADE, WARRANTY_NOTICE } from '../constants/warranty'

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

  w.document.write(`<!DOCTYPE html><html><head>${meta}<title>상세 견적서</title>
  <style>
  *{box-sizing:border-box;}body{font-family:${fontFamily};padding:10mm;color:#111;font-size:9.5pt;margin:0;}
  h1{text-align:center;font-size:20pt;font-weight:800;letter-spacing:4px;border-bottom:2.5px solid #111;padding-bottom:8px;margin:0 0 10px;}
  .info{display:grid;grid-template-columns:1fr 1fr 1fr;gap:2px 16px;margin-bottom:8px;font-size:9pt;}.info .label{color:#555;font-weight:600;}
  .total-box{display:flex;justify-content:space-between;align-items:center;border:1.5px solid #111;border-radius:4px;padding:8px 14px;margin-bottom:10px;font-size:10pt;}.total-box .amt{font-size:15pt;font-weight:800;}
  table{width:100%;border-collapse:collapse;font-size:8.5pt;}
  th{background:#333;color:#fff;padding:6px 4px;font-weight:700;text-align:center;border:1px solid #333;font-size:8pt;}
  td{border:1px solid #ddd;padding:4px 6px;line-height:1.3;}
  thead th.grp{background:#555;font-size:8.5pt;}
  .foot{background:#f0f0f0;}
  .footer{margin-top:12px;padding-top:8px;border-top:1.5px solid #111;display:flex;justify-content:space-between;font-size:9pt;}
  .company{font-size:12pt;font-weight:700;}
  @page{margin:8mm;size:A4 landscape;}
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

  w.document.write(`<!DOCTYPE html><html><head>${meta}<title>계약서</title>
  <style>body{font-family:${fontFamily};padding:40px;color:#111;line-height:2;max-width:800px;margin:0 auto;}
  h1{text-align:center;font-size:28px;letter-spacing:8px;margin-bottom:32px;padding-bottom:16px;border-bottom:3px double #111;}
  .info{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;margin-bottom:24px;font-size:14px;}.info .label{color:#555;font-weight:600;}
  .article{margin-bottom:16px;}.article-title{font-weight:700;margin-bottom:4px;font-size:15px;}
  .clause{padding-left:20px;margin-bottom:4px;font-size:14px;}
  @page{margin:20mm;size:A4;}</style></head><body>
  <h1>공 사 계 약 서</h1>
  <div class="info">
    <div><span class="label">공사명:</span> ${doc.workName || '-'}</div>
    <div><span class="label">계약일:</span> ${doc.date || '-'}</div>
    <div><span class="label">현장:</span> ${doc.workLocation || '-'}</div>
    <div><span class="label">면적:</span> ${doc.area || '-'}</div>
    <div><span class="label">공사기간:</span> ${doc.startDate || doc.period?.startDate || '-'} ~ ${doc.endDate || doc.period?.endDate || '-'}</div>
    <div><span class="label">계약금액:</span> <strong>${ct.toLocaleString()}원</strong> (VAT 별도)</div>
  </div>
  <div style="font-weight:700;font-size:15px;margin:24px 0 12px;">대금 납부 조건</div>
  <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
    <tr>${payLabels.map((l, i) => `<th style="border:1px solid #ccc;padding:10px;background:#f5f5f5;font-size:13px;">${l} (${payPcts[i]}%)</th>`).join('')}</tr>
    <tr>${payPcts.map(p => `<td style="border:1px solid #ccc;padding:10px;text-align:center;font-size:16px;font-weight:700;">${Math.round(ct * p / 100).toLocaleString()}원</td>`).join('')}</tr>
    <tr>${payDates.map(dt => `<td style="border:1px solid #ccc;padding:6px;text-align:center;font-size:11px;color:#888;">${dt || '-'}</td>`).join('')}</tr>
  </table>
  ${CONTRACT_ARTICLES.map((art, i) => `<div class="article"><div class="article-title">제${i + 1}조 (${art.title})</div>${art.clauses.map(c => `<div class="clause">${c}</div>`).join('')}</div>`).join('')}

  <div style="margin:16px 0;padding:14px 16px;border:1px solid #111;border-radius:8px;page-break-inside:avoid;">
    <div style="font-weight:700;font-size:15px;margin-bottom:8px;">[별표] 공정별 하자보수 책임기간</div>
    <table style="width:100%;border-collapse:collapse;font-size:12px;">
      <thead><tr style="background:#f5f5f5;">
        <th style="border:1px solid #ccc;padding:5px 8px;text-align:left;">공정</th>
        <th style="border:1px solid #ccc;padding:5px 8px;width:60px;">기간</th>
        <th style="border:1px solid #ccc;padding:5px 8px;text-align:left;">주요 하자 범위</th>
      </tr></thead>
      <tbody>
        ${WARRANTY_BY_TRADE.map(w => `<tr>
          <td style="border:1px solid #ddd;padding:4px 8px;font-weight:600;">${w.trade}</td>
          <td style="border:1px solid #ddd;padding:4px 8px;text-align:center;font-weight:700;">${w.period}</td>
          <td style="border:1px solid #ddd;padding:4px 8px;color:#555;">${w.note}</td>
        </tr>`).join('')}
      </tbody>
    </table>
    <ul style="margin:10px 0 0 18px;padding:0;font-size:12px;color:#444;line-height:1.7;">
      ${WARRANTY_NOTICE.map(n => `<li>${n}</li>`).join('')}
    </ul>
  </div>
  ${doc.warranty ? `<div style="margin:12px 0;padding:10px 14px;background:#f9f9f9;border-radius:8px;font-size:13px;line-height:1.6;"><strong>추가 하자보수 약정:</strong> ${doc.warranty} | 하자보증금: ${doc.warrantyPct || 0}%</div>` : ''}
  ${doc.special ? `<div style="margin:12px 0;padding:12px 16px;background:#fffbeb;border-radius:8px;font-size:14px;line-height:1.6;"><strong>특약사항:</strong><br>${(doc.special || '').replace(/\n/g, '<br>')}</div>` : ''}
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:40px;">
    <div style="text-align:center;padding:20px;border:1px solid #ccc;border-radius:8px;"><div style="font-size:12px;color:#888;margin-bottom:16px;">도급인 (갑)</div><div style="border-top:1px solid #999;padding-top:8px;">${client.name || '_______________'} (인)</div></div>
    <div style="text-align:center;padding:20px;border:1px solid #ccc;border-radius:8px;"><div style="font-size:12px;color:#888;margin-bottom:16px;">수급인 (을)</div><div style="border-top:1px solid #999;padding-top:8px;">${settings.company || '_______________'} (인)</div></div>
  </div>
  <div style="margin-top:32px;text-align:center;font-size:12px;color:#888;border-top:1px solid #ddd;padding-top:16px;">${settings.company || ''} | ${settings.phone || ''}</div>
  </body></html>`)
  w.document.close()
  setTimeout(() => w.print(), 300)
}
