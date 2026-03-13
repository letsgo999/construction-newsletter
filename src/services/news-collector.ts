// ─── 뉴스 수집 서비스 v3 ───
// 네이버 뉴스 API + 3개 전문 건설신문 RSS
// 강화: 타임아웃 증가, 재시도, 다중 URL 폴백, 병렬 수집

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

// ─── 건설산업 검색 키워드 (5개) ───
const SEARCH_KEYWORDS = [
  '건설산업 동향',
  '건설경기 전망',
  '스마트건설 기술',
  '건설정책 제도',
  '건축자재 시장',
]

// ─── RSS 피드 소스 (다중 URL 폴백 지원) ───
const RSS_SOURCES = [
  {
    name: '한국건설신문',
    urls: [
      'https://www.conslove.co.kr/rss/allArticle.xml',
      'http://www.conslove.co.kr/rss/allArticle.xml',
      'https://www.conslove.co.kr/rss/clickTop.xml',
    ],
  },
  {
    name: '대한전문건설신문',
    urls: [
      'https://www.koscaj.com/rss/allArticle.xml',
      'http://www.koscaj.com/rss/allArticle.xml',
    ],
  },
  {
    name: '매일건설신문',
    urls: [
      'https://www.mcnews.co.kr/rss',
      'http://www.mcnews.co.kr/rss',
    ],
  },
]

// ─── 타임아웃 포함 fetch (기본 20초, Cloudflare 배포 시 충분) ───
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 20000
): Promise<Response> {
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

// ─── 메인: 모든 소스에서 뉴스 수집 (병렬) ───
export async function collectAllNews(config: CollectorConfig): Promise<NewsArticle[]> {
  const promises: Promise<NewsArticle[]>[] = []

  // 1. 네이버 뉴스 검색 (API 키가 있는 경우만)
  if (config.naverClientId && config.naverClientSecret) {
    promises.push(
      fetchNaverNews(config).catch(err => {
        console.error('[Collector] Naver news failed:', err.message || err)
        return [] as NewsArticle[]
      })
    )
  } else {
    console.log('[Collector] Naver API keys not set, skipping')
  }

  // 2. RSS 피드 수집 (각 소스별 다중 URL 폴백)
  for (const source of RSS_SOURCES) {
    promises.push(
      fetchRssWithFallback(source.urls, source.name).catch(err => {
        console.error(`[Collector] All URLs failed for ${source.name}:`, err.message || err)
        return [] as NewsArticle[]
      })
    )
  }

  const allResults = await Promise.all(promises)
  const results: NewsArticle[] = []
  for (const batch of allResults) {
    results.push(...batch)
  }

  // 소스별 수집 현황 로깅
  const stats = new Map<string, number>()
  results.forEach(a => stats.set(a.source, (stats.get(a.source) || 0) + 1))
  console.log(`[Collector] Total: ${results.length} articles -`, 
    Array.from(stats.entries()).map(([k, v]) => `${k}: ${v}`).join(', '))

  // 중복 제거 (제목 기준 정규화)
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

// ─── RSS 다중 URL 폴백 ───
async function fetchRssWithFallback(
  urls: string[],
  sourceName: string
): Promise<NewsArticle[]> {
  let lastError: Error | null = null

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i]
    try {
      console.log(`[RSS] Trying ${sourceName} URL ${i + 1}/${urls.length}: ${url}`)
      const articles = await fetchRssArticles(url, sourceName)
      if (articles.length > 0) {
        console.log(`[RSS] ${sourceName}: ${articles.length} articles from URL ${i + 1}`)
        return articles
      }
    } catch (err: any) {
      lastError = err
      console.warn(`[RSS] ${sourceName} URL ${i + 1} failed:`, err.message || err)
      // 다음 URL 시도 전 잠깐 대기
      if (i < urls.length - 1) {
        await new Promise(r => setTimeout(r, 1000))
      }
    }
  }

  if (lastError) throw lastError
  return []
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
        console.warn(`[Naver] Error for "${keyword}": HTTP ${response.status}`)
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
    } catch (error: any) {
      console.warn(`[Naver] Exception for "${keyword}":`, error.message)
    }
  }

  console.log(`[Naver] Collected ${articles.length} articles`)
  return articles
}

// ─── RSS 파싱 (단일 URL) ───
async function fetchRssArticles(rssUrl: string, sourceName: string): Promise<NewsArticle[]> {
  const articles: NewsArticle[] = []

  const response = await fetchWithTimeout(rssUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; ConstructionNewsBriefing/2.0; +https://construction-news.pages.dev)',
      'Accept': 'application/rss+xml, application/xml, text/xml, application/atom+xml, */*',
      'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.5',
      'Cache-Control': 'no-cache',
    },
  }, 25000) // 25초 타임아웃

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${rssUrl}`)
  }

  const text = await response.text()

  if (!text || text.length < 50) {
    throw new Error(`Empty or too short response from ${rssUrl}`)
  }

  // RSS XML 파싱
  const items = extractRssItems(text)

  // 최신 기사 최대 7건 (5→7건으로 증가)
  for (const item of items.slice(0, 7)) {
    articles.push({
      title: stripHtml(item.title),
      description: stripHtml(item.description).slice(0, 250),
      link: item.link,
      source: sourceName,
      pubDate: item.pubDate,
    })
  }

  return articles
}

// ─── RSS XML에서 item 추출 (정규식 기반 경량 파서) ───
function extractRssItems(xml: string): Array<{
  title: string; link: string; description: string; pubDate: string
}> {
  const items: Array<{title: string; link: string; description: string; pubDate: string}> = []

  const itemRegex = /<item>([\s\S]*?)<\/item>/gi
  let match

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1]

    const title = extractTag(block, 'title')
    const link = extractTag(block, 'link')
    const description = extractTag(block, 'description')
    const pubDate = extractTag(block, 'pubDate') || extractTag(block, 'dc:date')

    if (title && link) {
      items.push({ title, link, description, pubDate })
    }
  }

  return items
}

// ─── XML 태그 내용 추출 (CDATA 지원) ───
function extractTag(xml: string, tagName: string): string {
  // CDATA 처리
  const cdataRegex = new RegExp(
    `<${tagName}[^>]*>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tagName}>`, 'i'
  )
  const cdataMatch = xml.match(cdataRegex)
  if (cdataMatch) return cdataMatch[1].trim()

  // 일반 태그
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, 'i')
  const match = xml.match(regex)
  return match ? match[1].trim() : ''
}

// ─── HTML 태그 및 엔티티 제거 ───
function stripHtml(str: string): string {
  if (!str) return ''
  return str
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#\d+;/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
