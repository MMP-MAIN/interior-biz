import { useState, useMemo } from 'react'
import { APT_PRICING, SCOPE_PRICING, TRADE_PRICING, COMMERCIAL_PRICING, CONSULT_TIPS } from '../constants/pricing'

export default function Pricing() {
  const [tab, setTab] = useState('apt')
  const [pyeong, setPyeong] = useState(32)
  const [comPyeong, setComPyeong] = useState(20)
  const [comBizIdx, setComBizIdx] = useState(0)
  const [search, setSearch] = useState('')

  const aptMatch = useMemo(() => {
    const p = Number(pyeong) || 0
    if (p <= 15) return APT_PRICING[0]
    if (p <= 20) return APT_PRICING[1]
    if (p <= 25) return APT_PRICING[2]
    if (p <= 32) return APT_PRICING[3]
    if (p <= 40) return APT_PRICING[4]
    if (p <= 50) return APT_PRICING[5]
    return APT_PRICING[6]
  }, [pyeong])

  const calc = (perPy, p) => ({
    min: Math.round(perPy.min * p),
    mid: Math.round(perPy.mid * p),
    max: Math.round(perPy.max * p),
  })

  const fmt = (n) => (n || 0).toLocaleString('ko-KR')
  const manToWon = (man) => man * 10000

  const filterFn = (text) => !search || text.toLowerCase().includes(search.toLowerCase())

  return (
    <div>
      <div className="page-header">
        <h2>평당 시세 참고</h2>
        <span style={{ fontSize: 12, color: '#888' }}>2025-2026 업계통계 · 상담 참고용</span>
      </div>

      <div className="tabs">
        <button className={`tab-btn${tab === 'apt' ? ' active' : ''}`} onClick={() => setTab('apt')}>아파트 평수별</button>
        <button className={`tab-btn${tab === 'scope' ? ' active' : ''}`} onClick={() => setTab('scope')}>공사 범위별</button>
        <button className={`tab-btn${tab === 'trade' ? ' active' : ''}`} onClick={() => setTab('trade')}>공종별</button>
        <button className={`tab-btn${tab === 'commercial' ? ' active' : ''}`} onClick={() => setTab('commercial')}>상가·업종별</button>
        <button className={`tab-btn${tab === 'tips' ? ' active' : ''}`} onClick={() => setTab('tips')}>상담 체크포인트</button>
      </div>

      {/* 아파트 평수별 */}
      {tab === 'apt' && (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-body">
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
                <label style={{ fontWeight: 700, fontSize: 14 }}>평수 입력:</label>
                <input type="number" value={pyeong} onChange={e => setPyeong(e.target.value)} style={{ width: 80, padding: '8px 10px', border: '1.5px solid #111', borderRadius: 8, fontSize: 15, fontWeight: 600 }} />
                <span style={{ fontSize: 13 }}>평</span>
                <span style={{ fontSize: 12, color: '#666' }}>→ 해당 구간 <strong>{aptMatch.size}</strong></span>
              </div>

              {pyeong > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, padding: 14, background: '#fafafa', border: '1.5px solid #111', borderRadius: 10 }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: '#666', fontWeight: 600 }}>최저선</div>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>{fmt(manToWon(aptMatch.min * pyeong))}원</div>
                    <div style={{ fontSize: 11, color: '#888' }}>평당 {aptMatch.min}만원</div>
                  </div>
                  <div style={{ textAlign: 'center', borderLeft: '1px solid #ddd', borderRight: '1px solid #ddd' }}>
                    <div style={{ fontSize: 11, color: '#111', fontWeight: 700 }}>표준</div>
                    <div style={{ fontSize: 22, fontWeight: 800 }}>{fmt(manToWon(aptMatch.mid * pyeong))}원</div>
                    <div style={{ fontSize: 11, color: '#333' }}>평당 {aptMatch.mid}만원</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: '#666', fontWeight: 600 }}>상한선</div>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>{fmt(manToWon(aptMatch.max * pyeong))}원</div>
                    <div style={{ fontSize: 11, color: '#888' }}>평당 {aptMatch.max}만원</div>
                  </div>
                </div>
              )}
              <div style={{ fontSize: 12, color: '#666', marginTop: 10, lineHeight: 1.6 }}>💡 {aptMatch.note}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3>평수 구간별 풀리모델링 시세</h3></div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>구간</th>
                    <th style={{ textAlign: 'right' }}>최저<br />(만원/평)</th>
                    <th style={{ textAlign: 'right' }}>표준<br />(만원/평)</th>
                    <th style={{ textAlign: 'right' }}>상한<br />(만원/평)</th>
                    <th>특징</th>
                  </tr>
                </thead>
                <tbody>
                  {APT_PRICING.map((r, i) => (
                    <tr key={i} style={r.size === aptMatch.size ? { background: '#fafafa', fontWeight: 600 } : {}}>
                      <td><strong>{r.size}</strong></td>
                      <td style={{ textAlign: 'right' }}>{r.min}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{r.mid}</td>
                      <td style={{ textAlign: 'right' }}>{r.max}</td>
                      <td style={{ fontSize: 12, color: '#555' }}>{r.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* 공사 범위별 */}
      {tab === 'scope' && (
        <div className="card">
          <div className="card-header"><h3>공사 범위별 평당 시세</h3></div>
          <div className="card-body" style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>공사 범위</th>
                  <th style={{ textAlign: 'right' }}>최저(만원/평)</th>
                  <th style={{ textAlign: 'right' }}>표준(만원/평)</th>
                  <th style={{ textAlign: 'right' }}>상한(만원/평)</th>
                  <th>설명</th>
                </tr>
              </thead>
              <tbody>
                {SCOPE_PRICING.map((r, i) => (
                  <tr key={i}>
                    <td><strong>{r.scope}</strong></td>
                    <td style={{ textAlign: 'right' }}>{r.min}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{r.mid}</td>
                    <td style={{ textAlign: 'right' }}>{r.max}</td>
                    <td style={{ fontSize: 12, color: '#555' }}>{r.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pyeong > 0 && (
              <div style={{ marginTop: 12, padding: 12, background: '#fafafa', borderRadius: 8, fontSize: 12 }}>
                💡 <strong>{pyeong}평</strong> 기준 환산 총액 (우측 탭에서 평수 조정):
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 6, marginTop: 6 }}>
                  {SCOPE_PRICING.map((r, i) => (
                    <div key={i} style={{ padding: '4px 8px', background: '#fff', border: '1px solid #e5e5e5', borderRadius: 4 }}>
                      <div style={{ fontSize: 11, color: '#666' }}>{r.scope}</div>
                      <div style={{ fontWeight: 700 }}>{fmt(manToWon(r.mid * pyeong))}원</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 공종별 */}
      {tab === 'trade' && (
        <>
          <div style={{ marginBottom: 12 }}>
            <input type="text" placeholder="공종 검색..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: 240, padding: '8px 12px', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14 }} />
          </div>
          <div className="card">
            <div className="card-header"><h3>공종별 평당 시세 (단위: 만원)</h3></div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>공종</th>
                    <th style={{ textAlign: 'right' }}>최저</th>
                    <th style={{ textAlign: 'right' }}>표준</th>
                    <th style={{ textAlign: 'right' }}>상한</th>
                    {pyeong > 0 && <th style={{ textAlign: 'right' }}>{pyeong}평 표준 환산</th>}
                    <th>체크포인트</th>
                  </tr>
                </thead>
                <tbody>
                  {TRADE_PRICING.filter(r => filterFn(r.trade + r.tip)).map((r, i) => {
                    const envelopePy = r.perPy === false ? null : r
                    return (
                      <tr key={i}>
                        <td><strong>{r.trade}</strong>{r.perPy === false && <span style={{ fontSize: 10, color: '#888', marginLeft: 4 }}>(총액)</span>}</td>
                        <td style={{ textAlign: 'right' }}>{r.min}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{r.mid}</td>
                        <td style={{ textAlign: 'right' }}>{r.max}</td>
                        {pyeong > 0 && <td style={{ textAlign: 'right', color: '#333' }}>{envelopePy ? fmt(manToWon(r.mid * pyeong)) + '원' : fmt(manToWon(r.mid)) + '원'}</td>}
                        <td style={{ fontSize: 12, color: '#555' }}>{r.tip}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* 상가·업종별 */}
      {tab === 'commercial' && (
        <>
          {/* 자동 계산기 */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><h3>업종·평수 자동 계산</h3></div>
            <div className="card-body">
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
                <label style={{ fontWeight: 700, fontSize: 14 }}>업종:</label>
                <select value={comBizIdx} onChange={e => setComBizIdx(Number(e.target.value))}
                  style={{ padding: '8px 10px', border: '1.5px solid #111', borderRadius: 8, fontSize: 14, fontWeight: 600, minWidth: 200 }}>
                  {COMMERCIAL_PRICING.map((b, i) => <option key={i} value={i}>{b.biz}</option>)}
                </select>
                <label style={{ fontWeight: 700, fontSize: 14 }}>평수:</label>
                <input type="number" value={comPyeong} onChange={e => setComPyeong(e.target.value)}
                  style={{ width: 80, padding: '8px 10px', border: '1.5px solid #111', borderRadius: 8, fontSize: 15, fontWeight: 600 }} />
                <span style={{ fontSize: 13 }}>평</span>
              </div>

              {comPyeong > 0 && (() => {
                const biz = COMMERCIAL_PRICING[comBizIdx]
                const p = Number(comPyeong) || 0
                return (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, padding: 14, background: '#fafafa', border: '1.5px solid #111', borderRadius: 10 }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 11, color: '#666', fontWeight: 600 }}>최저선</div>
                        <div style={{ fontSize: 18, fontWeight: 700 }}>{fmt(manToWon(biz.min * p))}원</div>
                        <div style={{ fontSize: 11, color: '#888' }}>평당 {biz.min}만원</div>
                      </div>
                      <div style={{ textAlign: 'center', borderLeft: '1px solid #ddd', borderRight: '1px solid #ddd' }}>
                        <div style={{ fontSize: 11, color: '#111', fontWeight: 700 }}>표준</div>
                        <div style={{ fontSize: 22, fontWeight: 800 }}>{fmt(manToWon(biz.mid * p))}원</div>
                        <div style={{ fontSize: 11, color: '#333' }}>평당 {biz.mid}만원</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 11, color: '#666', fontWeight: 600 }}>상한선</div>
                        <div style={{ fontSize: 18, fontWeight: 700 }}>{fmt(manToWon(biz.max * p))}원</div>
                        <div style={{ fontSize: 11, color: '#888' }}>평당 {biz.max}만원</div>
                      </div>
                    </div>
                    <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8, fontSize: 12 }}>
                      <div style={{ padding: '6px 10px', background: '#fff', border: '1px solid #e5e5e5', borderRadius: 6 }}>
                        <div style={{ color: '#666', fontSize: 11 }}>기준</div>
                        <div style={{ fontWeight: 600 }}>{biz.anchor}</div>
                      </div>
                      <div style={{ padding: '6px 10px', background: '#fff', border: '1px solid #e5e5e5', borderRadius: 6 }}>
                        <div style={{ color: '#666', fontSize: 11 }}>체크포인트</div>
                        <div style={{ fontWeight: 600 }}>{biz.tip}</div>
                      </div>
                      <div style={{ padding: '6px 10px', background: '#fff', border: '1px solid #e5e5e5', borderRadius: 6 }}>
                        <div style={{ color: '#666', fontSize: 11 }}>VAT 포함 표준</div>
                        <div style={{ fontWeight: 700 }}>{fmt(manToWon(biz.mid * p) * 1.1)}원</div>
                      </div>
                    </div>
                  </>
                )
              })()}
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <input type="text" placeholder="업종 검색 (예: 카페, 병원)..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: 280, padding: '8px 12px', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14 }} />
          </div>
          <div className="card">
            <div className="card-header"><h3>상가·업종별 평당 시세 (단위: 만원)</h3></div>
            <div className="card-body" style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>업종</th>
                    <th style={{ textAlign: 'right' }}>최저</th>
                    <th style={{ textAlign: 'right' }}>표준</th>
                    <th style={{ textAlign: 'right' }}>상한</th>
                    <th>기준</th>
                    <th>체크포인트</th>
                  </tr>
                </thead>
                <tbody>
                  {COMMERCIAL_PRICING.filter(r => filterFn(r.biz + r.tip + r.anchor)).map((r, i) => (
                    <tr key={i} onClick={() => setComBizIdx(COMMERCIAL_PRICING.findIndex(x => x.biz === r.biz))} style={{ cursor: 'pointer', background: COMMERCIAL_PRICING[comBizIdx]?.biz === r.biz ? '#fafafa' : '' }}>
                      <td><strong>{r.biz}</strong></td>
                      <td style={{ textAlign: 'right' }}>{r.min}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{r.mid}</td>
                      <td style={{ textAlign: 'right' }}>{r.max}</td>
                      <td style={{ fontSize: 12, color: '#444' }}>{r.anchor}</td>
                      <td style={{ fontSize: 12, color: '#555' }}>{r.tip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* 상담 체크포인트 */}
      {tab === 'tips' && (
        <div className="card">
          <div className="card-header"><h3>상담 시 꼭 챙겨야 할 6가지</h3></div>
          <div className="card-body">
            {CONSULT_TIPS.map((t, i) => (
              <div key={i} style={{ padding: 14, marginBottom: 10, border: '1px solid #e5e5e5', borderRadius: 8, background: '#fafafa' }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
                  <span style={{ background: '#111', color: '#fff', padding: '2px 8px', borderRadius: 4, fontSize: 11, marginRight: 8 }}>{i + 1}</span>
                  {t.title}
                </div>
                <div style={{ fontSize: 13, color: '#444', lineHeight: 1.6 }}>{t.body}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: 16, padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8, fontSize: 11, color: '#666', lineHeight: 1.7 }}>
        ※ 모든 금액은 <strong>공급가액(VAT 별도)</strong> 기준이며, 지역·자재·층수·현장 조건에 따라 ±20% 변동 가능합니다.
        고객 상담 시 "평당 OO~OO만원 구간"으로 범위를 제시하세요. 확정 견적은 현장 실측 후 작성합니다.
      </div>
    </div>
  )
}
