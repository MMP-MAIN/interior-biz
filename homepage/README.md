# 클로드 인테리어 — 고객용 홈페이지

업무관리 앱(interior-biz)과 별도로 운영하는 **고객용 공개 홈페이지**입니다.
빌드 과정 없는 순수 정적 사이트(HTML/CSS/JS)라 어디든 바로 배포할 수 있습니다.

## 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 페이지 본체 (브랜드 히어로 / CLAUDE STANDARD / 시공사례 / 고객 걱정 / 4중 안심 약속 / 프로세스 / 2단계 상담 폼 / 모바일 하단 고정 바) |
| `styles.css` | 모던 다크 디자인 |
| `main.js` | 폼·메뉴 동작 + Firebase 접수. **전화번호(`PHONE`)가 이 파일 상단에 있음** |
| `firebase-config.js` | Firebase 연결 정보 (**배포 전 실제 값 입력 필요**) |

> 구성은 국내 트래픽 상위 3사(오늘의집·한샘리하우스·아파트멘터리)의 전환 설계를 벤치마킹:
> 걱정 호명 히어로, "상담" 워딩 CTA + 응답 시간 약속, 가벼운 진입로(비용 계산기), 안심 약속 패키지,
> 사례 카드 평수·비용·기간 표기, A/S 해결 스토리 후기, 필드 최소화 2단계 폼, 모바일 고정 [전화|상담] 바.

## 배포 전 체크리스트

1. **Firebase 연결** — `firebase-config.js`에 업무관리 앱과 같은 프로젝트의 값 입력
   (Firebase 콘솔 → 프로젝트 설정 → 일반 → 내 앱 → SDK 설정).
   미입력 시 문의 폼은 전화 안내 문구로 대체 동작합니다.
2. **보안 규칙 배포** — 저장소 루트에서 `firebase deploy --only database`
   (루트 `database.rules.json`에 `inquiries` 규칙이 추가됨: 비로그인 고객은 **새 문의 작성만** 가능, 열람·수정·삭제는 승인 멤버만 가능)
3. **회사 정보 교체**:
   - 전화번호: `index.html`의 `010-0000-0000` (문의 섹션 + 하단 고정 바) + `main.js` 상단 `PHONE` 상수
   - 푸터의 대표자명 · 사업자등록번호 · 주소 · 면허
   - 히어로 숫자(누적 시공 등) — 반드시 **실제 수치**로. 기준 시점 표기는 유지
4. **시공 사진 교체** — 현재 언스플래시 placeholder. `img src`만 실사진 URL로 교체 (alt 키워드는 유지·수정).
   - **히어로 배경 영상**: Pexels 무료 라이선스 영상(7578554) 사용 중 — `main.js`의 `heroVideo` 블록에서 URL 교체. 자체 시공 영상(15~30초 워크스루, 무음 루프)으로 바꾸면 효과 최대. 모바일·모션민감·로드실패 시 자동으로 사진 폴백.
5. **SEO 마무리** (검색 상위노출):
   - 도메인 확정 후 `index.html`(canonical·og:url·JSON-LD url), `robots.txt`, `sitemap.xml`의 `https://www.claude-interior.kr` 일괄 교체
   - [네이버 서치어드바이저](https://searchadvisor.naver.com) · [구글 서치콘솔](https://search.google.com/search-console) 등록 → 발급 코드를 `index.html` 주석 처리된 verification 메타에 입력 → sitemap 제출
   - JSON-LD의 전화번호·주소·창업연도를 실제 값으로
   - 참고: 숨긴 텍스트·키워드 스터핑은 네이버/구글 패널티 대상이라 쓰지 않음. 대신 JSON-LD 구조화 데이터 + OG + 키워드 alt + sitemap으로 구성

## 배포 방법 (Vercel 기준)

```bash
cd homepage
npx vercel --prod
```

또는 Vercel 대시보드에서 새 프로젝트 → 이 `homepage/` 폴더 지정 (빌드 설정 불필요, Framework: Other).

## 문의 접수 흐름

홈페이지 폼 제출 → Firebase RTDB `inquiries/` 저장 → 업무관리 앱 **사이드바 > 운영 > 고객 문의**에서 실시간 확인 · 처리완료 · 삭제.
