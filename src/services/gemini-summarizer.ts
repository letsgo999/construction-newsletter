// ─── Gemini AI 요약 서비스 (v3: 정교화 프롬프트 + 강화 재시도 + 카테고리 분류) ───
import type { NewsArticle } from './news-collector'

// 모델 폴백 체인: flash → flash-lite → 1.5-flash
const GEMINI_MODELS = [
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash-latest',
  'gemini-2.0-flash-thinking-exp',
]

function getGeminiUrl(model: string, apiKey: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
}

export async function summarizeWithGemini(
  articles: NewsArticle[],
  apiKey: string
): Promise<string> {
  if (!apiKey) {
    console.error('Gemini API key is missing')
    return generateFallbackBriefing(articles)
  }

  // 기사 텍스트 구성 — 소스와 제목을 명확히 구분
  const articleTexts = articles
    .map((a, i) => {
      const desc = a.description ? `\n   요약: ${a.description.slice(0, 200)}` : ''
      return `[${i + 1}] 출처: ${a.source} | 제목: ${a.title}${desc}`
    })
    .join('\n')

  const now = new Date()
  const koDate = now.toLocaleDateString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
  })

  // 소스별 기사 수 집계
  const sourceStats = new Map<string, number>()
  articles.forEach(a => sourceStats.set(a.source, (sourceStats.get(a.source) || 0) + 1))
  const sourceInfo = Array.from(sourceStats.entries())
    .map(([name, count]) => `${name} ${count}건`)
    .join(', ')

  const prompt = `당신은 메쎄이상(MESSE E&S) 건축기획팀의 전문 건설산업 뉴스 브리핑 에디터입니다.
건설업계 실무자인 구민영 팀원이 매일 아침 출근 후 5분 안에 업계 핵심 동향을 파악할 수 있도록 브리핑을 작성합니다.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
■ 날짜: ${koDate}
■ 수집 기사: 총 ${articles.length}건 (${sourceInfo})
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

■ 브리핑 작성 구조 (반드시 아래 형식을 따르세요):

📊 오늘의 한줄 총평
(건설산업 전체 분위기를 한 문장으로 요약. 핵심 수치나 키워드 포함)

🏛️ 정책/제도
- (해당 카테고리 기사가 있으면 핵심 1~2개를 소제목 + 설명 2~3문장으로 작성)
- (없으면 이 카테고리 생략)

📈 시장/경기
- (해당 카테고리 기사 핵심 포인트)

🔧 기술/혁신
- (해당 카테고리 기사 핵심 포인트)

🌏 해외/글로벌
- (해당 카테고리 기사 핵심 포인트)

🦺 안전/환경
- (해당 카테고리 기사 핵심 포인트)

💡 오늘의 시사점
(건축기획팀 관점에서 전시회 프로그램 기획에 활용 가능한 인사이트 2~3문장)

■ 작성 규칙:
1. 한국어, 개조식(존댓말 X), 간결하게
2. 카테고리 이모지를 반드시 줄 맨 앞에 붙이기
3. 각 포인트에 가능한 한 구체적 수치(금액, 면적, 일정 등)를 포함
4. 기사에 없는 내용은 절대 추가하지 말 것
5. HTML 태그 없이 순수 텍스트만
6. 해당 기사가 없는 카테고리는 통째로 생략
7. 총 분량: 500~800자

■ 분석할 기사 목록:
${articleTexts}

위 기사를 분석하여 브리핑을 작성하세요:`

  // 모델별 순서대로 시도 (모델당 최대 2회 재시도)
  for (const model of GEMINI_MODELS) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        console.log(`[Gemini] model=${model}, attempt=${attempt}`)

        const response = await fetch(getGeminiUrl(model, apiKey), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.6,
              maxOutputTokens: 2048,
              topP: 0.85,
              topK: 40,
            },
            safetySettings: [
              { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
            ],
          }),
        })

        // 429 Rate Limit → 점진적 대기 후 재시도
        if (response.status === 429) {
          const waitMs = attempt * 4000
          console.warn(`[Gemini] Rate limited (model=${model}), waiting ${waitMs}ms...`)
          await sleep(waitMs)
          continue
        }

        // 500 서버 에러 → 잠시 대기 후 재시도
        if (response.status >= 500) {
          console.warn(`[Gemini] Server error ${response.status} (model=${model}), retrying...`)
          await sleep(2000)
          continue
        }

        // 다른 에러 → 이 모델 포기, 다음 모델
        if (!response.ok) {
          const errText = await response.text()
          console.error(`[Gemini] Error ${response.status} (model=${model}):`, errText.slice(0, 500))
          break
        }

        const data = (await response.json()) as any
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text

        if (text && text.trim().length > 80) {
          console.log(`[Gemini] Success: model=${model}, chars=${text.length}`)
          return cleanBriefingText(text.trim())
        }

        // 차단되었거나 빈 응답
        const finishReason = data?.candidates?.[0]?.finishReason
        console.warn(`[Gemini] Insufficient output (model=${model}, finishReason=${finishReason})`)
        break
      } catch (error: any) {
        console.error(`[Gemini] Exception (model=${model}, attempt=${attempt}):`, error.message)
        if (attempt < 3) await sleep(2000)
      }
    }
  }

  console.error('[Gemini] All models failed, using enhanced fallback')
  return generateFallbackBriefing(articles)
}

// ─── 브리핑 텍스트 정리 ───
function cleanBriefingText(text: string): string {
  return text
    .replace(/```/g, '')           // 코드 블록 제거
    .replace(/\*\*/g, '')          // 마크다운 볼드 제거
    .replace(/\*([^*]+)\*/g, '$1') // 이탤릭 제거
    .replace(/#{1,6}\s/g, '')      // 마크다운 헤딩 제거
    .replace(/\n{3,}/g, '\n\n')    // 과다 줄바꿈 정리
    .trim()
}

// ─── 대기 함수 ───
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// ─── Gemini 전부 실패 시 향상된 자체 요약 ───
function generateFallbackBriefing(articles: NewsArticle[]): string {
  const sources = new Map<string, number>()
  articles.forEach(a => sources.set(a.source, (sources.get(a.source) || 0) + 1))

  const sourceInfo = Array.from(sources.entries())
    .map(([name, count]) => `${name} ${count}건`)
    .join(', ')

  let b = `📊 오늘의 한줄 총평\n오늘 총 ${articles.length}건의 건설산업 관련 뉴스가 수집됨 (${sourceInfo})\n\n`

  // 키워드 기반 간단 분류
  const categories: Record<string, NewsArticle[]> = {
    '🏛️ 정책/제도': [],
    '📈 시장/경기': [],
    '🔧 기술/혁신': [],
    '🌏 해외/글로벌': [],
    '🦺 안전/환경': [],
  }

  const keywords: Record<string, string[]> = {
    '🏛️ 정책/제도': ['정책', '제도', '법', '규제', '정부', '국토부', '입법', '조례', '공고'],
    '📈 시장/경기': ['수주', '매출', '경기', '시장', '투자', '부동산', '분양', '입찰', '공모'],
    '🔧 기술/혁신': ['기술', 'BIM', 'AI', '스마트', '디지털', '혁신', '로봇', '드론', '자동화'],
    '🌏 해외/글로벌': ['해외', '글로벌', '수출', '중동', '미국', '유럽', '일본', '원전', '북유럽'],
    '🦺 안전/환경': ['안전', '환경', '사고', '재해', '탄소', '에너지', '친환경', 'ESG'],
  }

  for (const article of articles) {
    const text = `${article.title} ${article.description}`.toLowerCase()
    let assigned = false
    for (const [category, kws] of Object.entries(keywords)) {
      if (kws.some(kw => text.includes(kw))) {
        categories[category].push(article)
        assigned = true
        break
      }
    }
    if (!assigned) {
      categories['📈 시장/경기'].push(article)
    }
  }

  for (const [category, arts] of Object.entries(categories)) {
    if (arts.length === 0) continue
    b += `${category}\n`
    arts.slice(0, 2).forEach(a => {
      b += `- ${a.title} (${a.source})\n`
    })
    b += '\n'
  }

  b += `💡 오늘의 시사점\nAI 요약 서비스가 일시적으로 제한되어 카테고리별 기사 목록으로 제공. 각 기사 링크를 통해 상세 내용 확인 필요.`

  return b
}
