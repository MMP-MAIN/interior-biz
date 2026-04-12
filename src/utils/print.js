import { CONTRACT_ARTICLES } from '../constants/contract'

const meta = '<meta charset="UTF-8">'
const fontFamily = "'Malgun Gothic','Apple SD Gothic Neo','Pretendard',sans-serif"

export function printEstimateDoc(doc, settings, client) {
  const ct = doc.conTotal || 0
  const vatAmt = Math.round(ct * 0.1)
  const w = window.open('', '', 'width=900,height=700')

  let secHtml = ''
  ;(doc.sections || []).forEach(sec => {
    secHtml += `<tr><td colspan="7" style="background:#f0f0f0;font-weight:700;border-top:2px solid #999;">${sec.workType} (${sec.area})</td></tr>`
    sec.items.forEach(it => {
      const conUnit = (Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0)
      const conAmt = Number(it.qty || 0) * conUnit
      if (it.name || conAmt > 0) {
        secHtml += `<tr><td>${it.name || ''}</td><td>${it.spec || ''}</td><td style="text-align:center;">${it.unit || ''}</td><td style="text-align:right;">${Number(it.qty || 0).toLocaleString()}</td><td style="text-align:right;">${conUnit.toLocaleString()}</td><td style="text-align:right;">${conAmt.toLocaleString()}</td><td></td></tr>`
      }
    })
  })

  w.document.write(`<!DOCTYPE html><html><head>${meta}<title>견적서</title>
  <style>body{font-family:${fontFamily};padding:15mm 12mm;color:#111;font-size:11pt;line-height:1.5;max-width:210mm;margin:0 auto;}
  h1{text-align:center;font-size:22pt;font-weight:800;letter-spacing:2px;border-bottom:3px solid #111;padding-bottom:12px;margin-bottom:16px;}
  .info{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;margin-bottom:16px;font-size:10pt;}.info .label{color:#555;font-weight:600;}
  .total-box{border:2px solid #111;border-radius:6px;padding:12px 20px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;font-size:12pt;}.total-box .amount{font-size:18pt;font-weight:800;}
  table{width:100%;border-collapse:collapse;font-size:9.5pt;margin-bottom:12px;}th{background:#f5f5f5;border:1px solid #ccc;padding:6px 8px;font-weight:700;text-align:center;}td{border:1px solid #ddd;padding:5px 8px;}
  .pay-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px;font-size:9.5pt;}.pay-card{border:1px solid #ccc;border-radius:4px;padding:8px;text-align:center;}.plabel{font-size:9pt;color:#555;font-weight:600;}.pvalue{font-size:13pt;font-weight:700;margin-top:2px;}
  .footer{margin-top:24px;padding-top:12px;border-top:2px solid #111;display:flex;justify-content:space-between;font-size:10pt;}.company{font-size:14pt;font-weight:700;}
  @page{margin:15mm 12mm;size:A4;}</style></head><body>
  <h1>견 적 서</h1>
  <div class="info">
    <div><span class="label">공사명: </span>${doc.workName || '-'}</div>
    <div><span class="label">작성일: </span>${doc.date || '-'}</div>
    <div><span class="label">현장: </span>${doc.workLocation || '-'}</div>
    <div><span class="label">면적: </span>${doc.area || '-'}</div>
    <div><span class="label">공사기간: </span>${doc.startDate || doc.period?.startDate || '-'} ~ ${doc.endDate || doc.period?.endDate || '-'}</div>
    <div><span class="label">고객: </span>${client.name || '-'} ${client.phone || ''}</div>
  </div>
  <div class="total-box"><div>공급가액 (VAT 별도)</div><div class="amount">${ct.toLocaleString()}원</div></div>
  <div class="pay-grid">
    <div class="pay-card"><div class="plabel">계약금 (${doc.pay1 || 0}%)</div><div class="pvalue">${Math.round(ct * (doc.pay1 || 0) / 100).toLocaleString()}원</div></div>
    <div class="pay-card"><div class="plabel">착수금 (${doc.pay2 || 0}%)</div><div class="pvalue">${Math.round(ct * (doc.pay2 || 0) / 100).toLocaleString()}원</div></div>
    <div class="pay-card"><div class="plabel">중도금 (${doc.pay3 || 0}%)</div><div class="pvalue">${Math.round(ct * (doc.pay3 || 0) / 100).toLocaleString()}원</div></div>
    <div class="pay-card"><div class="plabel">잔금 (${doc.pay4 || 0}%)</div><div class="pvalue">${Math.round(ct * (doc.pay4 || 0) / 100).toLocaleString()}원</div></div>
  </div>
  <table><thead><tr><th>품명</th><th>규격</th><th>단위</th><th>수량</th><th>단가</th><th>금액</th><th>비고</th></tr></thead>
  <tbody>${secHtml}</tbody>
  <tfoot>
    <tr><td colspan="5" style="text-align:right;font-weight:700;border-top:2px solid #111;">공급가액</td><td style="text-align:right;font-weight:700;border-top:2px solid #111;">${ct.toLocaleString()}</td><td style="border-top:2px solid #111;"></td></tr>
    <tr><td colspan="5" style="text-align:right;">부가세 (10%)</td><td style="text-align:right;">${vatAmt.toLocaleString()}</td><td></td></tr>
    <tr><td colspan="5" style="text-align:right;font-weight:800;font-size:11pt;">총 합계 (VAT포함)</td><td style="text-align:right;font-weight:800;font-size:11pt;">${(ct + vatAmt).toLocaleString()}</td><td></td></tr>
  </tfoot></table>
  <div class="footer"><div style="font-size:9pt;color:#555;">위와 같이 견적합니다.</div><div style="text-align:right;"><div class="company">${settings.company || ''}</div><div style="font-size:9pt;color:#555;">${settings.phone || ''} | ${settings.email || ''}</div></div></div>
  </body></html>`)
  w.document.close()
  setTimeout(() => w.print(), 300)
}

export function printDetailedDoc(doc, settings, client) {
  const ct = doc.conTotal || 0
  const et = doc.exTotal || 0
  const w = window.open('', '', 'width=900,height=700')

  let secHtml = ''
  ;(doc.sections || []).forEach(sec => {
    secHtml += `<tr style="background:#f0f0f0;"><td colspan="10" style="font-weight:700;padding:8px;border-top:2px solid #999;">${sec.workType} (${sec.area})</td></tr>`
    sec.items.forEach(it => {
      const qty = Number(it.qty || 0)
      const exU = (Number(it.exMat) || 0) + (Number(it.exLab) || 0) + (Number(it.exExp) || 0)
      const conU = (Number(it.conMat) || 0) + (Number(it.conLab) || 0) + (Number(it.conExp) || 0)
      if (it.name || exU > 0 || conU > 0) {
        secHtml += `<tr><td>${it.name || ''}</td><td>${it.spec || ''}</td><td style="text-align:center;">${it.unit || ''}</td><td style="text-align:right;">${qty}</td><td style="text-align:right;">${(Number(it.exMat) || 0).toLocaleString()}</td><td style="text-align:right;">${(Number(it.exLab) || 0).toLocaleString()}</td><td style="text-align:right;">${exU.toLocaleString()}</td><td style="text-align:right;">${(qty * exU).toLocaleString()}</td><td style="text-align:right;">${conU.toLocaleString()}</td><td style="text-align:right;">${(qty * conU).toLocaleString()}</td></tr>`
      }
    })
  })

  w.document.write(`<!DOCTYPE html><html><head>${meta}<title>상세 견적서</title>
  <style>body{font-family:${fontFamily};padding:12mm 10mm;color:#111;font-size:10pt;}
  h1{text-align:center;font-size:20pt;font-weight:800;border-bottom:3px solid #111;padding-bottom:12px;margin-bottom:16px;}
  table{width:100%;border-collapse:collapse;font-size:9pt;}th{background:#222;color:#fff;padding:6px 4px;font-size:8pt;text-align:center;}
  td{border:1px solid #ddd;padding:4px;font-size:9pt;}
  @page{margin:12mm;size:A4 landscape;}</style></head><body>
  <h1>상 세 견 적 서</h1>
  <div style="display:flex;justify-content:space-between;margin-bottom:12px;font-size:10pt;">
    <div>공사명: <strong>${doc.workName || '-'}</strong> | 현장: ${doc.workLocation || '-'} | 고객: ${client.name || '-'}</div>
    <div>${settings.company || ''} | ${doc.date || ''}</div>
  </div>
  <table><thead><tr><th>품명</th><th>규격</th><th>단위</th><th>수량</th><th>실행재료</th><th>실행노무</th><th>실행단가</th><th>실행금액</th><th>계약단가</th><th>계약금액</th></tr></thead>
  <tbody>${secHtml}</tbody>
  <tfoot><tr><td colspan="7" style="text-align:right;font-weight:700;border-top:2px solid #111;">합계</td>
  <td style="text-align:right;font-weight:700;border-top:2px solid #111;">${et.toLocaleString()}</td>
  <td style="border-top:2px solid #111;"></td>
  <td style="text-align:right;font-weight:700;border-top:2px solid #111;">${ct.toLocaleString()}</td></tr></tfoot></table>
  <div style="margin-top:12px;font-size:9pt;color:#888;">마진: ${(ct - et).toLocaleString()}원 (${et > 0 ? Math.round((ct - et) / et * 100) : 0}%)</div>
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
  ${doc.warranty ? `<div style="margin:16px 0;padding:12px 16px;background:#f9f9f9;border-radius:8px;font-size:14px;line-height:1.6;"><strong>하자보수:</strong> ${doc.warranty} | 하자보증금: ${doc.warrantyPct || 0}%</div>` : ''}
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
