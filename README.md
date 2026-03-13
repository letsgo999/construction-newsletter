# 🏗️ 건설산업 데일리 브리핑

매일 아침 8시, 건설산업 뉴스를 자동으로 수집·AI 요약하여 이메일로 전송하는 서비스입니다.

## 프로젝트 개요
- **이름**: Construction News Daily Briefing
- **목표**: 건설산업 뉴스 자동 수집 → AI 요약 → 이메일 전송
- **대상**: 메쎄이상 건축기획팀 (구민영)
- **수신자**: mykoo.es@esgroup.net (현재 테스트: letsgo999@gmail.com)

## 주요 기능
| 기능 | 상태 | 설명 |
|------|------|------|
| 뉴스 수집 (RSS) | ✅ | 한국건설신문, 대한전문건설신문, 매일건설신문 |
| 뉴스 검색 (API) | ⏳ | 네이버 뉴스 검색 API (키 발급 필요) |
| AI 요약 | ✅ | Google Gemini API (다중 모델 폴백) |
| 이메일 발송 | ✅ | Resend API (프리미엄 HTML 템플릿) |
| 자동 스케줄 | ✅ | Cloudflare Cron Trigger (매일 오전 8시 KST) |
| 대시보드 | ✅ | 수동 발송, 미리보기, 기사 확인 |

## 기술 스택
- **Backend**: Hono (Cloudflare Workers)
- **Deployment**: Cloudflare Pages
- **AI**: Google Gemini API (2.0-flash → flash-lite → 1.5-flash-latest 폴백)
- **Email**: Resend API
- **News**: 네이버 뉴스 검색 API + RSS 피드 3개

## 뉴스 소스
| 소스 | 방식 | URL |
|------|------|-----|
| 한국건설신문 | RSS | conslove.co.kr/rss/allArticle.xml |
| 대한전문건설신문 | RSS | koscaj.com/rss/allArticle.xml |
| 매일건설신문 | RSS | mcnews.co.kr/rss |
| 네이버 뉴스 | API | openapi.naver.com (5개 키워드) |

### 검색 키워드
1. 건설산업 동향
2. 건설경기 전망
3. 스마트건설 기술
4. 건설정책 제도
5. 건축자재 시장

## API 엔드포인트
| Method | Path | 설명 |
|--------|------|------|
| GET | `/` | 관리 대시보드 |
| POST | `/api/trigger` | 수동 브리핑 발송 |
| POST | `/api/preview` | 이메일 미리보기 |
| GET | `/api/news` | 수집 기사 확인 |
| GET | `/api/health` | 헬스 체크 |

## 환경 변수
```
GEMINI_API_KEY=       # Google Gemini API 키
NAVER_CLIENT_ID=      # 네이버 개발자 Client ID
NAVER_CLIENT_SECRET=  # 네이버 개발자 Client Secret
RESEND_API_KEY=       # Resend 이메일 API 키
RECIPIENT_EMAIL=      # 수신자 이메일 주소
```

## 로컬 개발
```bash
npm install
npm run build
npx wrangler pages dev dist --ip 0.0.0.0 --port 3000
```

## 배포
```bash
npm run build
npx wrangler pages deploy dist --project-name construction-news-briefing
```

## Cron 스케줄
- **UTC 23:00 = KST 08:00** (매일 오전 8시 한국시간)
- wrangler.jsonc: `"crons": ["0 23 * * *"]`

## 미구현 / 향후 개선
- [ ] 네이버 뉴스 검색 API 키 발급 및 연동
- [ ] Resend 도메인 인증 (esgroup.net) → mykoo.es@esgroup.net 직접 수신
- [ ] Cloudflare 프로덕션 배포 (API 키 필요)
- [ ] 이메일 수신자 다수 지원
- [ ] 웹 대시보드에서 키워드 설정 기능

## 프로젝트 구조
```
webapp/
├── src/
│   ├── index.tsx                    # 메인 앱 (라우팅, Cron)
│   ├── services/
│   │   ├── news-collector.ts        # 뉴스 수집 (RSS + 네이버 API)
│   │   ├── gemini-summarizer.ts     # AI 요약 (Gemini, 다중 모델 폴백)
│   │   └── email-sender.ts          # 이메일 발송 (Resend)
│   └── utils/
│       ├── email-template.ts        # 프리미엄 HTML 이메일 템플릿
│       └── dashboard.ts             # 관리 대시보드 HTML
├── .dev.vars                        # 로컬 환경 변수 (커밋 X)
├── ecosystem.config.cjs             # PM2 설정
├── wrangler.jsonc                   # Cloudflare 설정 + Cron
├── vite.config.ts                   # Vite 빌드 설정
└── package.json
```

## 비용 (월간 추정)
- Gemini API: 무료 (일 1회 사용)
- Resend: 무료 (월 3,000건 중 ~30건 사용)
- Cloudflare Pages: 무료
- **총 비용: 0원/월**

---
**Last Updated**: 2026-03-13
