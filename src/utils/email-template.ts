// ─── 합본형 이메일 템플릿 ───
import type { NewsArticle } from '../services/news-collector'

export function buildBriefingHtml(
  briefing: string,
  articles: NewsArticle[],
  dateStr: string
): string {
  // 브리핑 텍스트를 HTML 단락으로 변환
  const briefingHtml = briefing
    .split('\n')
    .filter(line => line.trim())
    .map(line => {
      // 이모지로 시작하는 라인은 포인트 항목
      if (/^[🏗️📊🔨💰📌🏢🔍💡⚠️🚧📈📉🏠🛠️✅❗]/.test(line.trim())) {
        return '<p style="margin:12px 0;padding:12px 16px;background:#f0f9ff;border-left:4px solid #3b82f6;border-radius:0 8px 8px 0;font-size:15px;line-height:1.7;color:#1e293b;">' + escapeHtml(line) + '</p>'
      }
      return '<p style="margin:8px 0;font-size:15px;line-height:1.7;color:#334155;">' + escapeHtml(line) + '</p>'
    })
    .join('')

  // 기사 리스트 HTML
  const articlesHtml = articles
    .map((a, i) => {
      const sourceColor = getSourceColor(a.source)
      return `
        <tr>
          <td style="padding:14px 16px;border-bottom:1px solid #e2e8f0;">
            <div style="display:flex;align-items:flex-start;gap:12px;">
              <span style="background:${sourceColor.bg};color:${sourceColor.text};padding:3px 10px;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;margin-top:2px;">${a.source}</span>
              <div>
                <a href="${escapeHtml(a.link)}" target="_blank" style="color:#1e40af;text-decoration:none;font-size:14px;font-weight:600;line-height:1.5;">${escapeHtml(a.title)}</a>
                ${a.description ? '<p style="color:#64748b;font-size:13px;margin-top:4px;line-height:1.5;">' + escapeHtml(a.description.slice(0, 120)) + '...</p>' : ''}
              </div>
            </div>
          </td>
        </tr>`
    })
    .join('')

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 0;">
    <tr>
      <td align="center">
        <table width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;">

          <!-- 헤더 -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e3a5f 0%,#3b82f6 100%);padding:32px 32px 28px;border-radius:16px 16px 0 0;text-align:center;">
              <h1 style="color:white;font-size:24px;font-weight:700;margin:0;">🏗️ 건설산업 데일리 브리핑</h1>
              <p style="color:#bfdbfe;font-size:14px;margin:8px 0 0;">
                ${escapeHtml(dateStr)} | AI 자동 생성 뉴스 브리핑
              </p>
            </td>
          </tr>

          <!-- 종합 브리핑 -->
          <tr>
            <td style="background:white;padding:28px 32px;">
              <h2 style="color:#1e293b;font-size:18px;font-weight:700;margin:0 0 16px;padding-bottom:12px;border-bottom:2px solid #3b82f6;">
                📊 오늘의 건설산업 종합 브리핑
              </h2>
              ${briefingHtml}
            </td>
          </tr>

          <!-- 구분선 -->
          <tr>
            <td style="background:white;padding:0 32px;">
              <hr style="border:none;height:1px;background:#e2e8f0;">
            </td>
          </tr>

          <!-- 개별 기사 리스트 -->
          <tr>
            <td style="background:white;padding:28px 32px;">
              <h2 style="color:#1e293b;font-size:18px;font-weight:700;margin:0 0 16px;padding-bottom:12px;border-bottom:2px solid #f59e0b;">
                📰 개별 기사 리스트 (${articles.length}건)
              </h2>
              <table width="100%" cellpadding="0" cellspacing="0">
                ${articlesHtml}
              </table>
            </td>
          </tr>

          <!-- 푸터 -->
          <tr>
            <td style="background:#f8fafc;padding:24px 32px;border-radius:0 0 16px 16px;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="color:#94a3b8;font-size:12px;line-height:1.6;margin:0;">
                이 브리핑은 AI에 의해 자동 생성되었습니다.<br>
                뉴스 소스: 네이버뉴스, 한국건설신문, 대한전문건설신문, 매일건설신문<br>
                AI 요약: Google Gemini | 메쎄이상 건축기획팀
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function getSourceColor(source: string): { bg: string; text: string } {
  const colors: Record<string, { bg: string; text: string }> = {
    '네이버뉴스': { bg: '#dcfce7', text: '#166534' },
    '한국건설신문': { bg: '#dbeafe', text: '#1e40af' },
    '대한전문건설신문': { bg: '#fef3c7', text: '#92400e' },
    '매일건설신문': { bg: '#fce7f3', text: '#9d174d' },
  }
  return colors[source] || { bg: '#f1f5f9', text: '#475569' }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
