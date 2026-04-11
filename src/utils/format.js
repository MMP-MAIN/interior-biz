export const fmt = (n) => Number(n || 0).toLocaleString('ko-KR')

export const today = () => new Date().toISOString().split('T')[0]

export const uid = () => Date.now().toString(36) + Math.random().toString(36).substr(2, 5)

export const badgeClass = (status) => {
  const map = {
    '준비': 'badge-gray',
    '설계': 'badge-blue',
    '시공': 'badge-orange',
    '마감': 'badge-green',
    '완료': 'badge-green',
    '보류': 'badge-red'
  }
  return map[status] || 'badge-gray'
}
