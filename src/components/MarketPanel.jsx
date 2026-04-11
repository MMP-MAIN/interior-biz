import { useState } from 'react'
import { MARKET_DATA } from '../constants/market'

const fmt = (n) => Number(n || 0).toLocaleString('ko-KR')

export default function MarketPanel({ onApply }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('labor')
  const [search, setSearch] = useState('')

  const filterRows = (rows) => {
    if (!search) return rows
    const q = search.toLowerCase()
    return rows.filter(r => (r.name + (r.note || '')).toLowerCase().includes(q))
  }

  if (!open) {
    return (
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header" style={{ cursor: 'pointer' }} onClick={() => setOpen(true)}>
          <h3>&#128200; 2026 시세 참조</h3>
          <span style={{ fontSize: 12, color: 'var(--gray-400)' }}>클릭하여 펼치기 &#9660;</span>
        </div>
      </div>
    )
  }

  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <div className="card-header" style={{ cursor: 'pointer' }} onClick={() => setOpen(false)}>
        <h3>&#128200; 2026 시세 참조</h3>
        <span style={{ fontSize: 12, color: 'var(--gray-400)' }}>접기 &#9650;</span>
      </div>
      <div className="card-body">
        <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { key: 'labor', label: '인건비' },
            { key: 'material', label: '자재비' },
            { key: 'construction', label: '시공단가' },
            { key: 'etc', label: '기타비용' }
          ].map(t => (
            <button key={t.key} className={`tab-btn${tab === t.key ? ' active' : ''}`} style={{ padding: '6px 14px', fontSize: 13 }} onClick={() => setTab(t.key)}>{t.label}</button>
          ))}
          <input
            type="text" placeholder="검색..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ marginLeft: 'auto', padding: '6px 10px', border: '1px solid var(--gray-300)', borderRadius: 6, fontSize: 13, width: 180 }}
          />
        </div>

        {tab === 'labor' && (
          <table style={{ fontSize: 13 }}>
            <thead><tr><th>직종</th><th style={{ textAlign: 'right' }}>공표노임</th><th style={{ textAlign: 'right' }}>실거래가</th><th>비고</th><th></th></tr></thead>
            <tbody>
              {filterRows(MARKET_DATA.labor).map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td style={{ textAlign: 'right', color: '#888' }}>{fmt(r.official)}원</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(r.real)}원</td>
                  <td style={{ fontSize: 11, color: '#888' }}>{r.note}</td>
                  <td><button className="btn btn-outline btn-sm" style={{ fontSize: 10, padding: '2px 8px' }} onClick={() => onApply(r.name, 'labor', r.real)}>적용</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'material' && (
          <table style={{ fontSize: 13 }}>
            <thead><tr><th>자재명</th><th style={{ textAlign: 'right' }}>단가</th><th>단위</th><th>비고</th><th></th></tr></thead>
            <tbody>
              {filterRows(MARKET_DATA.material).map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(r.price)}원</td>
                  <td style={{ fontSize: 11 }}>{r.unit}</td>
                  <td style={{ fontSize: 11, color: '#888' }}>{r.note}</td>
                  <td><button className="btn btn-outline btn-sm" style={{ fontSize: 10, padding: '2px 8px' }} onClick={() => onApply(r.name, 'material', r.price)}>적용</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'construction' && (
          <table style={{ fontSize: 13 }}>
            <thead><tr><th>공종</th><th style={{ textAlign: 'right' }}>하한</th><th style={{ textAlign: 'right' }}>상한</th><th>단위</th><th>비고</th><th></th></tr></thead>
            <tbody>
              {filterRows(MARKET_DATA.construction).map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td style={{ textAlign: 'right', color: '#555' }}>{fmt(r.low)}원</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(r.high)}원</td>
                  <td style={{ fontSize: 11 }}>{r.unit}</td>
                  <td style={{ fontSize: 11, color: '#888' }}>{r.note}</td>
                  <td><button className="btn btn-outline btn-sm" style={{ fontSize: 10, padding: '2px 8px' }} onClick={() => onApply(r.name, 'construction', r.low)}>적용</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'etc' && (
          <table style={{ fontSize: 13 }}>
            <thead><tr><th>항목</th><th style={{ textAlign: 'right' }}>하한</th><th style={{ textAlign: 'right' }}>상한</th><th>단위</th><th>비고</th><th></th></tr></thead>
            <tbody>
              {filterRows(MARKET_DATA.etc).map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td style={{ textAlign: 'right', color: '#555' }}>{r.low ? fmt(r.low) + '원' : '-'}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{r.high ? fmt(r.high) + '원' : '-'}</td>
                  <td style={{ fontSize: 11 }}>{r.unit}</td>
                  <td style={{ fontSize: 11, color: '#888' }}>{r.note}</td>
                  <td><button className="btn btn-outline btn-sm" style={{ fontSize: 10, padding: '2px 8px' }} onClick={() => onApply(r.name, 'etc', r.low)}>적용</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 8 }}>
          * 2026년 상반기 기준 | 대한건설협회 공표노임 + 실거래가 참고
        </div>
      </div>
    </div>
  )
}
