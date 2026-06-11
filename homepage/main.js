// ===== 클로드 인테리어 홈페이지 스크립트 =====
import { firebaseConfig } from './firebase-config.js'

const PHONE = '010-0000-0000' // 실제 번호로 교체

// ---- 상단바 스크롤 효과 ----
const topbar = document.getElementById('topbar')
window.addEventListener('scroll', () => {
  topbar.classList.toggle('scrolled', window.scrollY > 10)
}, { passive: true })

// ---- 모바일 메뉴 ----
const menuToggle = document.getElementById('menuToggle')
const gnb = document.getElementById('gnb')
menuToggle.addEventListener('click', () => gnb.classList.toggle('open'))
gnb.querySelectorAll('a').forEach(a => a.addEventListener('click', () => gnb.classList.remove('open')))

// ---- 시공사례 필터 ----
const filterTabs = document.getElementById('filterTabs')
const works = document.querySelectorAll('#portfolioGrid .work')
filterTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('button')
  if (!btn) return
  filterTabs.querySelectorAll('button').forEach(b => b.classList.remove('active'))
  btn.classList.add('active')
  const f = btn.dataset.filter
  works.forEach(w => w.classList.toggle('hidden', f !== 'all' && w.dataset.cat !== f))
})

// ---- 스크롤 리빌 모션 ----
const revealTargets = document.querySelectorAll(
  '.section-eyebrow, .section-title, .section-desc, .standard-grid article, ' +
  '.stats-grid > div, .work, .band-inner, .contact-info, .contact-form'
)
revealTargets.forEach(el => el.classList.add('rv'))
let pending = [...revealTargets]
const reveal = () => {
  if (!pending.length) return
  const limit = window.innerHeight * 0.94
  pending = pending.filter(el => {
    if (el.getBoundingClientRect().top < limit) { el.classList.add('in'); return false }
    return true
  })
}
// ---- 플로팅 문의 버튼 (히어로 지나면 표시) ----
const quickFab = document.getElementById('quickFab')

// scroll 이벤트 + 보조 타이머 이중화 (이벤트가 누락되는 환경 대비)
const tick = () => {
  reveal()
  quickFab.classList.toggle('show', window.scrollY > window.innerHeight * 0.7)
}
window.addEventListener('scroll', tick, { passive: true })
window.addEventListener('resize', tick, { passive: true })
window.addEventListener('load', tick)
setInterval(tick, 500)
tick()

// ===== 의뢰 폼 =====
const form = document.getElementById('inquiryForm')
const submitBtn = document.getElementById('submitBtn')
const formStatus = document.getElementById('formStatus')

const configReady = firebaseConfig.apiKey && !firebaseConfig.apiKey.includes('YOUR_')

const setStatus = (msg, ok) => {
  formStatus.textContent = msg
  formStatus.className = `form-status ${ok ? 'ok' : 'err'}`
}

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  const name = form.name.value.trim()
  const phone = form.phone.value.trim()

  if (!name || !phone) {
    setStatus('이름과 연락처를 입력해주세요.', false)
    return
  }

  if (!configReady) {
    setStatus(`현재 온라인 접수 준비 중입니다. 전화(${PHONE})로 문의해주세요.`, false)
    return
  }

  submitBtn.disabled = true
  submitBtn.textContent = '접수 중…'
  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/12.12.0/firebase-app.js')
    const { getDatabase, ref, push } = await import('https://www.gstatic.com/firebasejs/12.12.0/firebase-database.js')
    const app = initializeApp(firebaseConfig)
    const db = getDatabase(app)
    await push(ref(db, 'inquiries'), {
      name,
      phone,
      message: form.message.value.trim(),
      status: 'new',
      source: 'homepage',
      createdAt: new Date().toISOString()
    })
    form.reset()
    setStatus('의뢰서가 접수되었습니다. 검토 후 진행 가능 여부와 함께 연락드리겠습니다.', true)
  } catch (err) {
    console.error(err)
    setStatus(`접수 중 오류가 발생했습니다. 전화(${PHONE})로 문의해주세요.`, false)
  } finally {
    submitBtn.disabled = false
    submitBtn.textContent = '의뢰서 보내기'
  }
})
