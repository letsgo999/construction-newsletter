// ─── Gemini API 요약 서비스 ───
import type { NewsArticle } from './news-collector'

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'

export async function summarizeWithGemini(
  articles: NewsArticle[],
  apiKey: string
): Promise<string> {
  if (!apiKey) {
    return generateFallbackBriefing(articles)
  }

  // 기사 목록을 텍스트로 정리
  const articleTexts = articles
    .map((a, i) => `[${i + 1}] (${a.source}) ${a.title}\n${a.description}`)
    .join('\n\n')

  const prompt = `당신은 건설산업 전문 뉴스 브리핑 에디터입니다.

아래는 오늘 수집된 건설산업 관련 뉴스 기사 목록입니다. 이 기사들을 바탕으로 다음 형식의 한국어 브리핑을 작성해주세요.

## 작성 규칙:
1. 전체 기사를 종합하여 "오늘의 건설산업 핵심 동향"을 3~5개 포인트로 정리해주세요
2. 각 포인트는 2~3문장으로 작성해주세요
3. 건설업계 실무자가 빠르게 훑어볼 수 있도록 핵심만 간결하게 작성해주세요
4. 마지막에 "오늘의 시사점" 1~2문장을 추가해주세요
5. HTML 태그 없이 순수 텍스트로 작성해주세요
6. 각 포인트 앞에 적절한 이모지를 붙여주세요

## 오늘의 기사 목록:
${articleTexts}

## 브리핑을 작성해주세요:`

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
          topP: 0.9,
        },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`Gemini API error (${response.status}):`, errorText)
      return generateFallbackBriefing(articles)
    }

    const data = (await response.json()) as any

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!text) {
      console.error('Gemini returned empty response')
      return generateFallbackBriefing(articles)
    }

    return text.trim()
  } catch (error) {
    console.error('Gemini API call failed:', error)
    return generateFallbackBriefing(articles)
  }
}

// ─── Gemini 실패 시 간단 요약 생성 ───
function generateFallbackBriefing(articles: NewsArticle[]): string {
  const sources = new Map<string, number>()
  articles.forEach((a) => {
    sources.set(a.source, (sources.get(a.source) || 0) + 1)
  })

  const sourceInfo = Array.from(sources.entries())
    .map(([name, count]) => `${name} ${count}건`)
    .join(', ')

  let briefing = `📊 오늘의 건설산업 뉴스 브리핑\n\n`
  briefing += `오늘 총 ${articles.length}건의 건설산업 관련 뉴스가 수집되었습니다.\n`
  briefing += `(출처: ${sourceInfo})\n\n`
  briefing += `📌 주요 헤드라인:\n`

  articles.slice(0, 5).forEach((a, i) => {
    briefing += `${i + 1}. [${a.source}] ${a.title}\n`
  })

  briefing += `\n💡 오늘의 시사점: AI 요약 서비스에 일시적 문제가 발생하여 기사 목록만 제공합니다. 상세 내용은 아래 개별 기사 링크를 참고해주세요.`

  return briefing
}
