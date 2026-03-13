// ─── 프리미엄 이메일 템플릿 v3 ───
// 세련된 뉴스레터 디자인 · 모바일 완벽 대응 · 카테고리별 컬러 시스템 · 통계 인포그래픽
import type { NewsArticle } from '../services/news-collector'

export function buildBriefingHtml(
  briefing: string,
  articles: NewsArticle[],
  dateStr: string
): string {
  const now = new Date()
  const fullDate = now.toLocaleDateString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
  })

  // 소스별 통계 계산
  const sourceStats = new Map<string, number>()
  articles.forEach(a => sourceStats.set(a.source, (sourceStats.get(a.source) || 0) + 1))

  // 통계 카드 HTML
  const statCards = Array.from(sourceStats.entries())
    .map(([name, count]) => {
      const sc = getSourceStyle(name)
      return `<td style="padding:4px;" width="${Math.floor(100 / (sourceStats.size + 1))}%">
        <div style="background:${sc.cardBg};border-radius:12px;padding:14px 8px;text-align:center;border:1px solid ${sc.cardBorder};">
          <div style="font-size:11px;margin-bottom:6px;">${sc.icon}</div>
          <div style="font-size:24px;font-weight:800;color:${sc.accent};line-height:1;">${count}</div>
          <div style="font-size:10px;color:${sc.textMuted};margin-top:4px;font-weight:600;">${esc(name)}</div>
        </div>
      </td>`
    })
    .join('')

  // 브리핑 → 구조화된 HTML 변환
  const briefingHtml = convertBriefingToStyledHtml(briefing)

  // 기사 목록 HTML
  const articlesHtml = articles
    .map((a, i) => {
      const sc = getSourceStyle(a.source)
      const num = String(i + 1).padStart(2, '0')
      const desc = a.description ? esc(a.description.slice(0, 120)) : ''
      return `
      <tr><td style="padding:0 0 10px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #f0f0f5;">
          <tr>
            <!-- 번호 컬럼 -->
            <td style="width:52px;background:linear-gradient(135deg,${sc.gradFrom},${sc.gradTo});text-align:center;vertical-align:middle;padding:16px 0;">
              <div style="color:#ffffff;font-size:11px;font-weight:700;opacity:0.8;line-height:1;">${esc(sc.shortName)}</div>
              <div style="color:#ffffff;font-size:20px;font-weight:800;line-height:1.2;">${num}</div>
            </td>
            <!-- 기사 내용 -->
            <td style="padding:14px 18px 14px 16px;">
              <a href="${esc(a.link)}" target="_blank" style="color:#1a1a2e;text-decoration:none;font-size:15px;font-weight:700;line-height:1.55;display:block;">${esc(a.title)}</a>
              ${desc ? `<p style="color:#8b8fa3;font-size:12px;margin:6px 0 0;line-height:1.6;letter-spacing:-0.2px;">${desc}</p>` : ''}
            </td>
            <!-- 화살표 -->
            <td style="width:36px;text-align:center;vertical-align:middle;">
              <a href="${esc(a.link)}" target="_blank" style="color:#c4c8d8;font-size:18px;text-decoration:none;">→</a>
            </td>
          </tr>
        </table>
      </td></tr>`
    })
    .join('')

  return `<!DOCTYPE html>
<html lang="ko" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${esc(dateStr)} 건설산업 데일리 브리핑</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <style>table{border-collapse:collapse;}td{padding:0;font-family:Arial,sans-serif;}</style>
  <![endif]-->
  <style type="text/css">
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; }
      .stack-column { display: block !important; width: 100% !important; }
      .mobile-padding { padding-left: 20px !important; padding-right: 20px !important; }
      .mobile-hide { display: none !important; }
    }
    a { color: inherit; }
    a:hover { opacity: 0.85; }
  </style>
</head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Apple SD Gothic Neo','Malgun Gothic','-apple-system','Segoe UI',Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">

<!-- 프리헤더 (메일 목록에서 미리보기 텍스트) -->
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">
  ${esc(fullDate)} — 건설산업 주요 뉴스 ${articles.length}건 AI 종합 브리핑
</div>

<!-- 전체 래퍼 -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;">
<tr><td align="center" style="padding:20px 10px;">

<!-- 메인 컨테이너 -->
<table role="presentation" class="email-container" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

  <!-- ━━━ 탑 바 ━━━ -->
  <tr><td style="padding:0 0 2px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:16px 16px 0 0;overflow:hidden;">
      <tr><td style="padding:6px 24px;text-align:center;">
        <span style="color:rgba(255,255,255,0.75);font-size:11px;font-weight:600;letter-spacing:1.5px;">DAILY CONSTRUCTION INDUSTRY BRIEFING</span>
      </td></tr>
    </table>
  </td></tr>

  <!-- ━━━ 헤더 (다크) ━━━ -->
  <tr><td>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#13132b;">
      <tr><td class="mobile-padding" style="padding:36px 32px 16px;text-align:center;">
        <div style="font-size:42px;line-height:1;">🏗️</div>
        <h1 style="color:#ffffff;font-size:24px;font-weight:800;margin:14px 0 0;letter-spacing:-0.5px;">건설산업 데일리 브리핑</h1>
        <p style="color:#a5b4fc;font-size:14px;margin:8px 0 0;font-weight:500;">메쎄이상 건축기획팀</p>
      </td></tr>
      <tr><td class="mobile-padding" style="padding:10px 32px 28px;text-align:center;">
        <table role="presentation" cellpadding="0" cellspacing="0" align="center">
          <tr>
            <td style="background:rgba(99,102,241,0.2);border:1px solid rgba(99,102,241,0.3);border-radius:24px;padding:8px 20px;">
              <span style="color:#c4b5fd;font-size:14px;font-weight:700;">📅 ${esc(fullDate)}</span>
            </td>
          </tr>
        </table>
      </td></tr>
    </table>
  </td></tr>

  <!-- ━━━ 수집 통계 인포그래픽 ━━━ -->
  <tr><td>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1a1a3e;">
      <tr><td class="mobile-padding" style="padding:20px 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:4px;" width="${Math.floor(100 / (sourceStats.size + 1))}%">
              <div style="background:rgba(99,102,241,0.15);border-radius:12px;padding:14px 8px;text-align:center;border:1px solid rgba(99,102,241,0.2);">
                <div style="font-size:11px;margin-bottom:6px;">📊</div>
                <div style="font-size:24px;font-weight:800;color:#a78bfa;line-height:1;">${articles.length}</div>
                <div style="font-size:10px;color:#7c83a8;margin-top:4px;font-weight:600;">전체 수집</div>
              </div>
            </td>
            ${statCards}
          </tr>
        </table>
      </td></tr>
    </table>
  </td></tr>

  <!-- ━━━ AI 종합 브리핑 섹션 ━━━ -->
  <tr><td>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
      <tr><td class="mobile-padding" style="padding:32px 32px 8px;">
        <!-- 섹션 헤더 -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="width:4px;background:linear-gradient(180deg,#6366f1,#8b5cf6);border-radius:2px;"></td>
            <td style="padding-left:14px;">
              <span style="font-size:11px;font-weight:800;color:#6366f1;text-transform:uppercase;letter-spacing:2px;">AI BRIEFING</span>
              <h2 style="color:#1a1a2e;font-size:20px;font-weight:800;margin:4px 0 0;letter-spacing:-0.3px;">오늘의 건설산업 종합 브리핑</h2>
            </td>
          </tr>
        </table>
      </td></tr>
      <tr><td class="mobile-padding" style="padding:20px 32px 32px;">
        <!-- 브리핑 본문 -->
        ${briefingHtml}
      </td></tr>
    </table>
  </td></tr>

  <!-- ━━━ 구분선 ━━━ -->
  <tr><td style="background:#f7f8fc;padding:0 32px;">
    <div style="border-top:2px dashed #e2e5ef;"></div>
  </td></tr>

  <!-- ━━━ 개별 기사 리스트 ━━━ -->
  <tr><td>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f8fc;">
      <tr><td class="mobile-padding" style="padding:28px 32px 8px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="width:4px;background:linear-gradient(180deg,#f59e0b,#f97316);border-radius:2px;"></td>
            <td style="padding-left:14px;">
              <span style="font-size:11px;font-weight:800;color:#f59e0b;text-transform:uppercase;letter-spacing:2px;">NEWS LIST</span>
              <h2 style="color:#1a1a2e;font-size:20px;font-weight:800;margin:4px 0 0;letter-spacing:-0.3px;">개별 기사 <span style="color:#9ca3af;font-weight:600;">(${articles.length}건)</span></h2>
            </td>
          </tr>
        </table>
      </td></tr>
      <tr><td class="mobile-padding" style="padding:16px 32px 32px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${articlesHtml}
        </table>
      </td></tr>
    </table>
  </td></tr>

  <!-- ━━━ 소스 범례 ━━━ -->
  <tr><td style="background:#f7f8fc;padding:0 32px 24px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f8;border-radius:10px;padding:14px 18px;">
      <tr><td style="padding:14px 18px;">
        <p style="margin:0 0 8px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:1px;">뉴스 소스 안내</p>
        <p style="margin:0;font-size:12px;color:#8b8fa3;line-height:1.8;">
          ${Array.from(sourceStats.entries()).map(([name]) => {
            const sc = getSourceStyle(name)
            return `<span style="display:inline-block;background:linear-gradient(135deg,${sc.gradFrom},${sc.gradTo});color:#fff;padding:2px 10px;border-radius:6px;font-size:10px;font-weight:700;margin:2px 3px;">${sc.icon} ${esc(name)}</span>`
          }).join(' ')}
        </p>
      </td></tr>
    </table>
  </td></tr>

  <!-- ━━━ 푸터 ━━━ -->
  <tr><td>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#13132b;border-radius:0 0 16px 16px;overflow:hidden;">
      <tr><td class="mobile-padding" style="padding:28px 32px;text-align:center;">
        <div style="margin-bottom:16px;">
          <span style="color:#6366f1;font-size:24px;">🏗️</span>
        </div>
        <p style="color:#6b7280;font-size:12px;line-height:2;margin:0;">
          이 브리핑은 <span style="color:#a5b4fc;font-weight:600;">Google Gemini AI</span>에 의해 자동 생성되었습니다<br>
          <span style="color:#4b5563;">한국건설신문 · 대한전문건설신문 · 매일건설신문 · 네이버뉴스</span>
        </p>
        <div style="margin:16px 0;border-top:1px solid #2d2d4e;"></div>
        <p style="color:#4b5563;font-size:11px;margin:0;line-height:1.8;">
          매일 오전 8:00 KST 자동 발송 · Powered by Cloudflare Workers<br>
          메쎄이상 건축기획팀 · 문의: mykoo.es@esgroup.net
        </p>
      </td></tr>
    </table>
  </td></tr>

</table>
<!-- /메인 컨테이너 -->

</td></tr>
</table>
</body>
</html>`
}

// ─── 브리핑 텍스트 → 구조화된 HTML (카테고리별 컬러 카드) ───
function convertBriefingToStyledHtml(briefing: string): string {
  // 카테고리별 스타일 매핑
  const catStyles: Record<string, { bg: string; border: string; accent: string; iconBg: string }> = {
    '📊': { bg: '#f0f4ff', border: '#6366f1', accent: '#4338ca', iconBg: '#e0e7ff' },
    '🏛️': { bg: '#eef2ff', border: '#6366f1', accent: '#4338ca', iconBg: '#e0e7ff' },
    '📈': { bg: '#ecfdf5', border: '#10b981', accent: '#065f46', iconBg: '#d1fae5' },
    '🔧': { bg: '#fff7ed', border: '#f97316', accent: '#9a3412', iconBg: '#ffedd5' },
    '🌏': { bg: '#eff6ff', border: '#3b82f6', accent: '#1e40af', iconBg: '#dbeafe' },
    '🦺': { bg: '#fef2f2', border: '#ef4444', accent: '#991b1b', iconBg: '#fee2e2' },
    '💡': { bg: '#fffbeb', border: '#f59e0b', accent: '#92400e', iconBg: '#fef3c7' },
  }

  const lines = briefing.split('\n').filter(line => line.trim())
  let html = ''
  let inSection = false

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    // 카테고리 헤더 감지 (이모지로 시작하는 제목줄)
    let foundCategory = false
    for (const [emoji, styles] of Object.entries(catStyles)) {
      if (trimmed.startsWith(emoji)) {
        // 한줄 총평 (📊)
        if (emoji === '📊') {
          html += `<div style="margin:0 0 20px;padding:18px 20px;background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:14px;">
            <p style="margin:0;font-size:16px;line-height:1.7;color:#ffffff;font-weight:700;">${esc(trimmed)}</p>
          </div>`
          foundCategory = true
          break
        }

        // 시사점 (💡) — 특별 강조 스타일
        if (emoji === '💡') {
          html += `<div style="margin:20px 0 8px;padding:18px 20px;background:linear-gradient(135deg,${styles.bg},#fef9c3);border:2px solid ${styles.border};border-radius:14px;">
            <p style="margin:0;font-size:15px;line-height:1.75;color:${styles.accent};font-weight:700;">${esc(trimmed)}</p>
          </div>`
          foundCategory = true
          inSection = true
          break
        }

        // 카테고리 헤더
        html += `<div style="margin:18px 0 0;padding:14px 18px;background:${styles.bg};border-left:4px solid ${styles.border};border-radius:0 12px 12px 0;">
          <p style="margin:0;font-size:14px;font-weight:800;color:${styles.accent};letter-spacing:-0.2px;">${esc(trimmed)}</p>
        </div>`
        foundCategory = true
        inSection = true
        break
      }
    }

    if (foundCategory) continue

    // 하위 포인트 (- 로 시작)
    if (trimmed.startsWith('-') || trimmed.startsWith('•')) {
      const content = trimmed.replace(/^[-•]\s*/, '')
      html += `<div style="margin:4px 0;padding:10px 18px 10px 22px;">
        <p style="margin:0;font-size:14px;line-height:1.75;color:#374151;padding-left:16px;border-left:2px solid #e5e7eb;">
          ${esc(content)}
        </p>
      </div>`
      continue
    }

    // 시사점 내부 텍스트
    if (inSection && (trimmed.includes('시사점') || trimmed.includes('인사이트') || trimmed.includes('전시회') || trimmed.includes('기획'))) {
      html += `<div style="padding:4px 20px;">
        <p style="margin:0;font-size:14px;line-height:1.75;color:#92400e;font-weight:600;">${esc(trimmed)}</p>
      </div>`
      continue
    }

    // 일반 텍스트
    html += `<p style="margin:6px 0;padding:0 2px;font-size:14px;line-height:1.75;color:#4b5563;">${esc(trimmed)}</p>`
  }

  return html
}

// ─── 소스별 스타일 시스템 ───
interface SourceStyle {
  icon: string
  shortName: string
  gradFrom: string
  gradTo: string
  accent: string
  cardBg: string
  cardBorder: string
  textMuted: string
}

function getSourceStyle(source: string): SourceStyle {
  const styles: Record<string, SourceStyle> = {
    '네이버뉴스': {
      icon: '🔍', shortName: '네이버',
      gradFrom: '#22c55e', gradTo: '#16a34a',
      accent: '#4ade80', cardBg: 'rgba(34,197,94,0.1)', cardBorder: 'rgba(34,197,94,0.2)',
      textMuted: '#6b9a78',
    },
    '한국건설신문': {
      icon: '📰', shortName: '한건',
      gradFrom: '#3b82f6', gradTo: '#2563eb',
      accent: '#60a5fa', cardBg: 'rgba(59,130,246,0.1)', cardBorder: 'rgba(59,130,246,0.2)',
      textMuted: '#6b82a8',
    },
    '대한전문건설신문': {
      icon: '🏗️', shortName: '전건',
      gradFrom: '#f59e0b', gradTo: '#d97706',
      accent: '#fbbf24', cardBg: 'rgba(245,158,11,0.1)', cardBorder: 'rgba(245,158,11,0.2)',
      textMuted: '#a89060',
    },
    '매일건설신문': {
      icon: '📋', shortName: '매건',
      gradFrom: '#ec4899', gradTo: '#db2777',
      accent: '#f472b6', cardBg: 'rgba(236,72,153,0.1)', cardBorder: 'rgba(236,72,153,0.2)',
      textMuted: '#a86b8f',
    },
  }
  return styles[source] || {
    icon: '📄', shortName: '기타',
    gradFrom: '#6b7280', gradTo: '#4b5563',
    accent: '#9ca3af', cardBg: 'rgba(107,114,128,0.1)', cardBorder: 'rgba(107,114,128,0.2)',
    textMuted: '#7c83a8',
  }
}

// ─── HTML 이스케이프 ───
function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
