import { useState, useMemo } from 'react'
import { useToast } from '../contexts/ToastContext'
import { APT_PRICING, SCOPE_PRICING, TRADE_PRICING, COMMERCIAL_PRICING, CONSULT_TIPS } from '../constants/pricing'
import { MARKET_DATA } from '../constants/market'
import { QUICK_ITEMS } from '../constants/quickItems'
import { CATALOG, CATALOG_CATEGORIES } from '../constants/catalog'

const MATERIAL_CATS = [
  { key: 'all',   label: '전체' },
  { key: '목재',  label: '목재·보드', match: /(합판|석고|MDF|집성|각재|목재|보드|보온)/ },
  { key: '타일',  label: '타일·석재', match: /(타일|대리석|화강|석재|마감석)/ },
  { key: '바닥',  label: '바닥재',    match: /(마루|강마루|원목|장판|데코|바닥)/ },
  { key: '도배',  label: '도배·도장', match: /(도배|벽지|실크|합지|페인트|도료|퍼티|프라이머|친환경도)/ },
  { key: '금속',  label: '금속·철물', match: /(스테인|스텐|철판|앵글|각파|경첩|피스|나사|철물|프레임)/ },
  { key: '설비',  label: '설비·배관', match: /(PVC|배관|수전|엘보|티|소켓|밸브|맨홀|하수|보일러|난방)/ },
  { key: '전기',  label: '전기·조명', match: /(전선|케이블|콘센트|스위치|분전|배선|조명|LED|등기구|다운라이트)/ },
  { key: '창호',  label: '창호·유리', match: /(창|샷시|샤시|유리|복층|강화|도어|문)/ },
  { key: '주방',  label: '주방·욕실', match: /(싱크|상판|하부장|상부장|세면|변기|욕조|샤워|후드)/ },
  { key: '단열',  label: '단열·방수', match: /(단열|방수|우레탄|스티로폼|XPS|EPS|글라스울|방습)/ },
]

export default function Pricing() {
  const { showToast } = useToast()
  const showCopyToast = (msg) => showToast(msg, 'success')
  const [tab, setTab] = useState('apt')
  const [pyeong, setPyeong] = useState(32)
  const [comPyeong, setComPyeong] = useState(20)
  const [comBizIdx, setComBizIdx] = useState(0)
  const [matCat, setMatCat] = useState('all')
  const [catCat, setCatCat] = useState('all')   // 자재 카탈로그 카테고리
  const [laborType, setLaborType] = useState('real') // 'official' or 'real'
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
        <button className={`tab-btn${tab === 'catalog' ? ' active' : ''}`} onClick={() => setTab('catalog')}>📦 자재 카탈로그</button>
        <button className={`tab-btn${tab === 'quick' ? ' active' : ''}`} onClick={() => setTab('quick')}>품목 시세 DB</button>
        <button className={`tab-btn${tab === 'material' ? ' active' : ''}`} onClick={() => setTab('material')}>재료 시세</button>
        <button className={`tab-btn${tab === 'labor' ? ' active' : ''}`} onClick={() => setTab('labor')}>인건비 시세</button>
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

      {/* 자재 카탈로그 — 브랜드/모델/공급가/소비자가 */}
      {tab === 'catalog' && (() => {
        const filtered = CATALOG.filter(item => {
          if (catCat !== 'all' && item.cat !== catCat) return false
          if (search) {
            const q = search.toLowerCase()
            return (item.brand + ' ' + item.product + ' ' + item.spec + ' ' + (item.note || '')).toLowerCase().includes(q)
          }
          return true
        })
        return (
          <>
            <div style={{ marginBottom: 12, padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8, fontSize: 12, color: '#444' }}>
              💡 인테리어 업계에서 자주 사용하는 <strong>{CATALOG.length}+ 자재</strong>의 브랜드·모델·공급가·소비자가입니다. 견적 작성 시 "복사" 버튼으로 품명·규격을 즉시 복사하세요. 가격은 2025-2026 시장가 추정 (지역·거래량 따라 ±20%).
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {CATALOG_CATEGORIES.map(c => (
                <button key={c.key} onClick={() => setCatCat(c.key)}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #d4d4d4', background: catCat === c.key ? '#111' : '#fff', color: catCat === c.key ? '#fff' : '#333', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  {c.label}
                </button>
              ))}
            </div>
            <div style={{ marginBottom: 12 }}>
              <input type="text" placeholder="브랜드·제품명·규격 검색 (예: LX, 강마루, 600x600)..." value={search} onChange={e => setSearch(e.target.value)}
                style={{ width: 360, padding: '8px 12px', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14 }} />
            </div>
            <div className="card">
              <div className="card-header">
                <h3>자재 카탈로그 · {filtered.length}건 / 전체 {CATALOG.length}</h3>
                <span style={{ fontSize: 11, color: '#888' }}>한국 인테리어 업계 표준 자재</span>
              </div>
              <div className="card-body" style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 70 }}>분류</th>
                      <th style={{ width: 110 }}>브랜드</th>
                      <th>제품명</th>
                      <th>규격</th>
                      <th style={{ width: 50, textAlign: 'center' }}>단위</th>
                      <th style={{ width: 90, textAlign: 'right' }}>공급가</th>
                      <th style={{ width: 90, textAlign: 'right' }}>소비자가</th>
                      <th style={{ width: 70, textAlign: 'right' }}>마진율</th>
                      <th style={{ width: 80 }}>비고</th>
                      <th style={{ width: 70 }}>복사</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={10} style={{ textAlign: 'center', padding: 30, color: '#888' }}>검색 결과 없음</td></tr>
                    ) : filtered.map((item, i) => {
                      const margin = item.consumer > 0 && item.supply > 0 ? Math.round((item.consumer - item.supply) / item.supply * 100) : 0
                      const copyText = `${item.brand} ${item.product} ${item.spec}`
                      return (
                        <tr key={i}>
                          <td style={{ fontSize: 11, color: '#666' }}>{item.cat}</td>
                          <td style={{ fontWeight: 600, fontSize: 12 }}>{item.brand}</td>
                          <td><strong>{item.product}</strong></td>
                          <td style={{ fontSize: 11, color: '#555' }}>{item.spec}</td>
                          <td style={{ fontSize: 12, textAlign: 'center' }}>{item.unit}</td>
                          <td style={{ textAlign: 'right', fontSize: 12, color: '#555' }}>{fmt(item.supply)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(item.consumer)}</td>
                          <td style={{ textAlign: 'right', fontSize: 11, color: margin >= 50 ? '#111' : '#666' }}>+{margin}%</td>
                          <td style={{ fontSize: 10, color: '#666' }}>{item.note}</td>
                          <td>
                            <button onClick={() => {
                              if (navigator.clipboard) {
                                navigator.clipboard.writeText(copyText)
                                showCopyToast(`복사됨: ${item.brand} ${item.product}`)
                              }
                            }} style={{ padding: '3px 8px', fontSize: 11, border: '1px solid #d4d4d4', borderRadius: 4, background: '#fff', cursor: 'pointer' }}>📋 복사</button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div style={{ marginTop: 12, padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8, fontSize: 11, color: '#666', lineHeight: 1.7 }}>
              📋 <strong>복사 사용법</strong>: "복사" 버튼을 누르면 "브랜드 + 제품명 + 규격"이 클립보드에 복사됩니다. 견적 작성 페이지의 <strong>규격</strong> 필드에 붙여넣으면 됩니다.<br />
              💰 <strong>가격 참고</strong>: 공급가(B2B 도매가) vs 소비자가(시공·부자재·마진 포함). 마진율은 평균치이며, 실제 거래는 협상에 따라 다릅니다.
            </div>
          </>
        )
      })()}

      {/* 품목 시세 DB - 대화형 입력에 쓰이는 내장 품목 */}
      {tab === 'quick' && (() => {
        const workTypes = [...new Set(QUICK_ITEMS.map(i => i.workType))]
        const filtered = QUICK_ITEMS.filter(i => !search || i.name.includes(search) || (i.aliases || []).some(a => a.includes(search)) || i.workType.includes(search))
        return (
          <>
            <div style={{ marginBottom: 12, padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e5e5', borderRadius: 8, fontSize: 12, color: '#444' }}>
              💡 <strong>문서작성 &gt; 대화형 자동 입력</strong>에서 이 품목들을 그대로 적으면 시세가 자동 매칭됩니다.
              별칭(aliases)도 인식하므로 "천정"/"천장" 같은 표현도 동일하게 처리됩니다.
            </div>
            <div style={{ marginBottom: 12 }}>
              <input type="text" placeholder="품목/공종 검색 (예: 우물천장, 목공, 타일)..." value={search} onChange={e => setSearch(e.target.value)}
                style={{ width: 320, padding: '8px 12px', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14 }} />
            </div>
            <div className="card">
              <div className="card-header">
                <h3>내장 품목 DB · {filtered.length}건 / 전체 {QUICK_ITEMS.length}건</h3>
                <span style={{ fontSize: 11, color: '#888' }}>{workTypes.length}개 공종 커버</span>
              </div>
              <div className="card-body" style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>공종</th>
                      <th>품명</th>
                      <th>규격</th>
                      <th>단위</th>
                      <th style={{ textAlign: 'right' }}>실행단가</th>
                      <th>별칭</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: '#888' }}>검색 결과 없음</td></tr>
                    ) : filtered.map((item, i) => (
                      <tr key={i}>
                        <td style={{ fontSize: 12 }}>{item.workType}</td>
                        <td><strong>{item.name}</strong></td>
                        <td style={{ fontSize: 12, color: '#555' }}>{item.spec || '-'}</td>
                        <td style={{ fontSize: 12, textAlign: 'center' }}>{item.unit}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(item.price)}원</td>
                        <td style={{ fontSize: 11, color: '#888' }}>{(item.aliases || []).join(', ') || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      })()}

      {/* 재료 시세 */}
      {tab === 'material' && (() => {
        const materials = MARKET_DATA.material || []
        const filtered = materials.filter(m => {
          if (search && !m.name.toLowerCase().includes(search.toLowerCase()) && !(m.note || '').toLowerCase().includes(search.toLowerCase())) return false
          if (matCat === 'all') return true
          const cat = MATERIAL_CATS.find(c => c.key === matCat)
          return cat?.match ? cat.match.test(m.name) || cat.match.test(m.note || '') : true
        })
        return (
          <>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {MATERIAL_CATS.map(c => (
                <button key={c.key} onClick={() => setMatCat(c.key)}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #d4d4d4', background: matCat === c.key ? '#111' : '#fff', color: matCat === c.key ? '#fff' : '#333', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  {c.label}
                </button>
              ))}
            </div>
            <div style={{ marginBottom: 12 }}>
              <input type="text" placeholder="재료명 검색 (예: 합판, 타일, 전선)..." value={search} onChange={e => setSearch(e.target.value)}
                style={{ width: 320, padding: '8px 12px', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14 }} />
            </div>
            <div className="card">
              <div className="card-header">
                <h3>재료 시세 · {filtered.length}건</h3>
                <span style={{ fontSize: 11, color: '#888' }}>2026년 상반기 시장 실거래가</span>
              </div>
              <div className="card-body" style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>재료명</th>
                      <th style={{ textAlign: 'right' }}>단가</th>
                      <th>단위</th>
                      <th>비고</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={4} style={{ textAlign: 'center', padding: 30, color: '#888' }}>검색 결과가 없습니다.</td></tr>
                    ) : filtered.map((m, i) => (
                      <tr key={i}>
                        <td><strong>{m.name}</strong></td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(m.price)}원</td>
                        <td style={{ fontSize: 12 }}>{m.unit || '-'}</td>
                        <td style={{ fontSize: 12, color: '#555' }}>{m.note || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      })()}

      {/* 인건비 시세 */}
      {tab === 'labor' && (() => {
        const labor = MARKET_DATA.labor || []
        const filtered = labor.filter(l => !search || l.name.toLowerCase().includes(search.toLowerCase()) || (l.note || '').toLowerCase().includes(search.toLowerCase()))
        return (
          <>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 4, background: '#fff', border: '1px solid #d4d4d4', borderRadius: 8, padding: 2 }}>
                <button type="button" onClick={() => setLaborType('real')}
                  style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: laborType === 'real' ? '#111' : 'transparent', color: laborType === 'real' ? '#fff' : '#555', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>시장 실거래가</button>
                <button type="button" onClick={() => setLaborType('official')}
                  style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: laborType === 'official' ? '#111' : 'transparent', color: laborType === 'official' ? '#fff' : '#555', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>건설협회 공표가</button>
              </div>
              <input type="text" placeholder="직종 검색 (예: 목수, 타일)..." value={search} onChange={e => setSearch(e.target.value)}
                style={{ width: 240, padding: '8px 12px', border: '1px solid #d4d4d4', borderRadius: 8, fontSize: 14 }} />
            </div>
            <div className="card">
              <div className="card-header">
                <h3>인건비 시세 · {filtered.length}개 직종 · 1일 기준</h3>
                <span style={{ fontSize: 11, color: '#888' }}>대한건설협회 2026.1.1 공표 + 시장조사</span>
              </div>
              <div className="card-body" style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>직종</th>
                      <th style={{ textAlign: 'right' }}>공표가</th>
                      <th style={{ textAlign: 'right' }}>실거래가</th>
                      <th style={{ textAlign: 'right' }}>차이</th>
                      <th>비고</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((l, i) => {
                      const diff = l.real - l.official
                      const pct = l.official > 0 ? Math.round(diff / l.official * 100) : 0
                      return (
                        <tr key={i} style={laborType === 'real' ? {} : {}}>
                          <td><strong>{l.name}</strong></td>
                          <td style={{ textAlign: 'right', fontWeight: laborType === 'official' ? 800 : 500, color: laborType === 'official' ? '#111' : '#888' }}>{fmt(l.official)}원</td>
                          <td style={{ textAlign: 'right', fontWeight: laborType === 'real' ? 800 : 500, color: laborType === 'real' ? '#111' : '#888' }}>{fmt(l.real)}원</td>
                          <td style={{ textAlign: 'right', fontSize: 12, color: '#555' }}>+{fmt(diff)} (+{pct}%)</td>
                          <td style={{ fontSize: 12, color: '#555' }}>{l.note || ''}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                <div style={{ marginTop: 10, fontSize: 11, color: '#666', lineHeight: 1.7 }}>
                  💡 공표가는 건설공사 표준품셈 기준. 실거래가는 시장 조사치로 지역·숙련도·공사기간에 따라 ±20% 변동.
                  당일 현장지원·야간 작업은 150~200%, 일요일·공휴일은 150% 가산이 일반적.
                </div>
              </div>
            </div>
          </>
        )
      })()}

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
