// ─── 뉴스 수집 서비스 ───
// 네이버 뉴스 API + 3개 전문 건설신문 RSS

export interface NewsArticle {
  title: string
  description: string
  link: string
  source: string
  pubDate: string
}

interface CollectorConfig {
  naverClientId: string
  naverClientSecret: string
}

// ─── 검색 키워드 ───
const SEARCH_KEYWORDS = [
  '건설산업 동향',
  '건설경기 전망',
  '스마트건설 기술',
  '건설정책 제도',
  '건축자재 시장',
]

// ─── RSS 피드 소스 ───
const RSS_SOURCES = [
  {
    name: '한국건설신문',
    url: 'https://www.conslove.co.kr/rss/allArticle.xml',
    fallbackUrl: 'http://www.conslove.co.kr/rss/allArticle.xml',
  },
  {
    name: '대한전문건설신문',
    url: 'https://www.koscaj.com/rss/allArticle.xml',
  },
  {
    name: '매일건설신문',
    url: 'https://www.mcnews.co.kr/rss',
  },
]

// ─── 타임아웃 포함 fetch ───
async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs: number = 15000): Promise<Response> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })
    return response
  } finally {
    clearTimeout(timeoutId)
  }
}

// ─── 메인: 모든 소스에서 뉴스 수집 ───
export async function collectAllNews(config: CollectorConfig): Promise<NewsArticle[]> {
  const results: NewsArticle[] = []

  // 모든 소스를 병렬로 수집 (속도 개선)
  const promises: Promise<NewsArticle[]>[] = []

  // 1. 네이버 뉴스 검색 (API 키가 있는 경우)
  if (config.naverClientId && config.naverClientSecret) {
    promises.push(
      fetchNaverNews(config).catch(err => {
        console.error('Naver news collection failed:', err)
        return [] as NewsArticle[]
      })
    )
  }

  // 2. RSS 피드에서 수집
  for (const source of RSS_SOURCES) {
    promises.push(
      fetchRssArticles(source.url, source.name).catch(async (err) => {
        console.error(`RSS fetch failed for ${source.name} (primary):`, err)
        // fallback URL이 있으면 시도
        if ('fallbackUrl' in source && (source as any).fallbackUrl) {
          try {
            return await fetchRssArticles((source as any).fallbackUrl, source.name)
          } catch (err2) {
            console.error(`RSS fetch failed for ${source.name} (fallback):`, err2)
          }
        }
        return [] as NewsArticle[]
      })
    )
  }

  const allResults = await Promise.all(promises)
  for (const batch of allResults) {
    results.push(...batch)
  }

  // 중복 제거 (제목 기준)
  const seen = new Set<string>()
  const unique = results.filter((article) => {
    const key = article.title.trim().toLowerCase().replace(/\s+/g, ' ')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  // 최대 20건으로 제한
  return unique.slice(0, 20)
}

// ─── 네이버 뉴스 검색 API ───
async function fetchNaverNews(config: CollectorConfig): Promise<NewsArticle[]> {
  const articles: NewsArticle[] = []

  for (const keyword of SEARCH_KEYWORDS) {
    try {
      const url = `https://openapi.naver.com/v1/search/news.json?query=${encodeURIComponent(keyword)}&display=3&sort=date`

      const response = await fetchWithTimeout(url, {
        headers: {
          'X-Naver-Client-Id': config.naverClientId,
          'X-Naver-Client-Secret': config.naverClientSecret,
        },
      }, 10000)

      if (!response.ok) {
        console.error(`Naver API error for "${keyword}": ${response.status}`)
        continue
      }

      const data = (await response.json()) as any

      if (data.items) {
        for (const item of data.items) {
          articles.push({
            title: stripHtml(item.title),
            description: stripHtml(item.description),
            link: item.originallink || item.link,
            source: '네이버뉴스',
            pubDate: item.pubDate || '',
          })
        }
      }
    } catch (error) {
      console.error(`Naver search failed for "${keyword}":`, error)
    }
  }

  return articles
}

// ─── RSS 파싱 ───
async function fetchRssArticles(rssUrl: string, sourceName: string): Promise<NewsArticle[]> {
  const articles: NewsArticle[] = []

  try {
    const response = await fetchWithTimeout(rssUrl, {
      headers: {
        'User-Agent': 'ConstructionNewsBriefing/1.0',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*',
      },
    }, 15000)

    if (!response.ok) {
      console.error(`RSS fetch failed (${response.status}): ${rssUrl}`)
      return articles
    }

    const text = await response.text()

    // 간단한 RSS XML 파싱
    const items = extractRssItems(text)

    // 최신 기사 최대 5건
    let count = 0
    for (const item of items) {
      if (count >= 5) break

      articles.push({
        title: stripHtml(item.title),
        description: stripHtml(item.description).slice(0, 200),
        link: item.link,
        source: sourceName,
        pubDate: item.pubDate,
      })
      count++
    }
  } catch (error: any) {
    // AbortError는 타임아웃
    if (error.name === 'AbortError') {
      console.error(`RSS timeout for ${sourceName}: ${rssUrl}`)
    } else {
      console.error(`RSS parse error for ${sourceName}:`, error)
    }
  }

  return articles
}

// ─── RSS XML에서 item 추출 (정규식 기반 경량 파서) ───
function extractRssItems(xml: string): Array<{title: string, link: string, description: string, pubDate: string}> {
  const items: Array<{title: string, link: string, description: string, pubDate: string}> = []
  
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi
  let match

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1]

    const title = extractTag(block, 'title')
    const link = extractTag(block, 'link')
    const description = extractTag(block, 'description')
    const pubDate = extractTag(block, 'pubDate')

    if (title && link) {
      items.push({ title, link, description, pubDate })
    }
  }

  return items
}

// ─── XML 태그 내용 추출 ───
function extractTag(xml: string, tagName: string): string {
  // CDATA 포함 처리
  const cdataRegex = new RegExp(`<${tagName}>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tagName}>`, 'i')
  const cdataMatch = xml.match(cdataRegex)
  if (cdataMatch) return cdataMatch[1].trim()

  // 일반 태그
  const regex = new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`, 'i')
  const match = xml.match(regex)
  return match ? match[1].trim() : ''
}

// ─── HTML 태그 제거 ───
function stripHtml(str: string): string {
  if (!str) return ''
  return str
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim()
}
