// ─── Resend 이메일 발송 서비스 ───

const RESEND_API_URL = 'https://api.resend.com/emails'

export interface EmailResult {
  success: boolean
  id?: string
  error?: string
}

export async function sendBriefingEmail(
  htmlContent: string,
  dateStr: string,
  recipientEmail: string,
  resendApiKey: string
): Promise<EmailResult> {
  if (!resendApiKey) {
    console.log('Resend API key not set. Email skipped.')
    return { success: false, error: 'RESEND_API_KEY not configured' }
  }

  try {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Construction News <onboarding@resend.dev>',
        to: [recipientEmail],
        subject: `🏗️ [${dateStr}] 건설산업 데일리 브리핑`,
        html: htmlContent,
      }),
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error(`Resend API error (${response.status}):`, errorData)
      return { success: false, error: `Resend error: ${response.status}` }
    }

    const data = (await response.json()) as any
    console.log('Email sent successfully:', data.id)
    return { success: true, id: data.id }
  } catch (error: any) {
    console.error('Email send failed:', error)
    return { success: false, error: error.message }
  }
}
