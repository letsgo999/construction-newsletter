import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { collectAllNews } from './services/news-collector'
import { summarizeWithGemini } from './services/gemini-summarizer'
import { sendBriefingEmail } from './services/email-sender'
import { buildBriefingHtml } from './utils/email-template'
import { dashboardHtml } from './utils/dashboard'

type Bindings = {
  GEMINI_API_KEY: string
  NAVER_CLIENT_ID: string
  NAVER_CLIENT_SECRET: string
  RESEND_API_KEY: string
  RECIPIENT_EMAIL: string
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/api/*', cors())

// ─── Dashboard ───
app.get('/', (c) => {
  return c.html(dashboardHtml())
})

// ─── Manual Trigger: 전체 브리핑 실행 ───
app.post('/api/trigger', async (c) => {
  try {
    const env = c.env

    // 1. 뉴스 수집
    const articles = await collectAllNews({
      naverClientId: env.NAVER_CLIENT_ID,
      naverClientSecret: env.NAVER_CLIENT_SECRET,
    })

    if (articles.length === 0) {
      return c.json({ success: false, message: '수집된 뉴스가 없습니다.' })
    }

    // 2. AI 요약
    const briefing = await summarizeWithGemini(articles, env.GEMINI_API_KEY)

    // 3. 이메일 발송
    const today = new Date().toLocaleDateString('ko-KR', { 
      timeZone: 'Asia/Seoul',
      year: 'numeric', month: '2-digit', day: '2-digit' 
    })
    const emailHtml = buildBriefingHtml(briefing, articles, today)
    
    const recipientEmail = env.RECIPIENT_EMAIL || 'mykoo.es@esgroup.net'
    const emailResult = await sendBriefingEmail(
      emailHtml,
      today,
      recipientEmail,
      env.RESEND_API_KEY
    )

    return c.json({
      success: true,
      message: '브리핑 발송 완료!',
      stats: {
        totalArticles: articles.length,
        briefingLength: briefing.length,
        emailSent: emailResult.success,
        recipient: recipientEmail,
      }
    })
  } catch (error: any) {
    console.error('Trigger error:', error)
    return c.json({ 
      success: false, 
      message: error.message || '브리핑 처리 중 오류 발생',
      error: String(error)
    }, 500)
  }
})

// ─── Preview: 이메일 미리보기 (발송 없이) ───
app.post('/api/preview', async (c) => {
  try {
    const env = c.env

    const articles = await collectAllNews({
      naverClientId: env.NAVER_CLIENT_ID,
      naverClientSecret: env.NAVER_CLIENT_SECRET,
    })

    if (articles.length === 0) {
      return c.json({ success: false, message: '수집된 뉴스가 없습니다.' })
    }

    const briefing = await summarizeWithGemini(articles, env.GEMINI_API_KEY)

    const today = new Date().toLocaleDateString('ko-KR', {
      timeZone: 'Asia/Seoul',
      year: 'numeric', month: '2-digit', day: '2-digit'
    })
    const emailHtml = buildBriefingHtml(briefing, articles, today)

    return c.html(emailHtml)
  } catch (error: any) {
    console.error('Preview error:', error)
    return c.json({ success: false, message: error.message }, 500)
  }
})

// ─── News only: 수집된 기사만 확인 ───
app.get('/api/news', async (c) => {
  try {
    const env = c.env
    const articles = await collectAllNews({
      naverClientId: env.NAVER_CLIENT_ID,
      naverClientSecret: env.NAVER_CLIENT_SECRET,
    })
    return c.json({ success: true, count: articles.length, articles })
  } catch (error: any) {
    return c.json({ success: false, message: error.message }, 500)
  }
})

// ─── Health check ───
app.get('/api/health', (c) => {
  return c.json({ 
    status: 'ok', 
    service: 'Construction News Briefing',
    timestamp: new Date().toISOString()
  })
})

// ─── Scheduled (Cron Trigger) ───
export default {
  fetch: app.fetch,
  async scheduled(event: ScheduledEvent, env: Bindings, ctx: ExecutionContext) {
    ctx.waitUntil((async () => {
      try {
        console.log('Cron triggered at:', new Date().toISOString())

        const articles = await collectAllNews({
          naverClientId: env.NAVER_CLIENT_ID,
          naverClientSecret: env.NAVER_CLIENT_SECRET,
        })

        if (articles.length === 0) {
          console.log('No articles found, skipping email.')
          return
        }

        const briefing = await summarizeWithGemini(articles, env.GEMINI_API_KEY)

        const today = new Date().toLocaleDateString('ko-KR', {
          timeZone: 'Asia/Seoul',
          year: 'numeric', month: '2-digit', day: '2-digit'
        })
        const emailHtml = buildBriefingHtml(briefing, articles, today)

        const recipientEmail = env.RECIPIENT_EMAIL || 'mykoo.es@esgroup.net'
        await sendBriefingEmail(emailHtml, today, recipientEmail, env.RESEND_API_KEY)

        console.log('Scheduled briefing sent successfully!')
      } catch (error) {
        console.error('Scheduled trigger error:', error)
      }
    })())
  }
}
