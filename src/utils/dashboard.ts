// ─── 대시보드 HTML ───

export function dashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>건설산업 데일리 브리핑</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0f172a; color: #e2e8f0; min-height: 100vh;
    }
    .container { max-width: 800px; margin: 0 auto; padding: 40px 20px; }
    .header { text-align: center; margin-bottom: 48px; }
    .header h1 { font-size: 32px; font-weight: 700; margin-bottom: 8px; color: #f8fafc; }
    .header p { color: #94a3b8; font-size: 16px; }
    .badge { 
      display: inline-block; background: #1e3a5f; color: #38bdf8; 
      padding: 4px 12px; border-radius: 20px; font-size: 13px; margin-top: 12px;
    }
    .card {
      background: #1e293b; border: 1px solid #334155; border-radius: 16px;
      padding: 32px; margin-bottom: 24px;
    }
    .card h2 { font-size: 18px; font-weight: 600; margin-bottom: 16px; color: #f1f5f9; }
    .card p { color: #94a3b8; font-size: 14px; line-height: 1.7; margin-bottom: 16px; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 14px 28px; border-radius: 12px; border: none;
      font-size: 15px; font-weight: 600; cursor: pointer; transition: all 0.2s;
      width: 100%;  justify-content: center;
    }
    .btn-primary { background: #3b82f6; color: white; }
    .btn-primary:hover { background: #2563eb; }
    .btn-secondary { background: #334155; color: #e2e8f0; margin-top: 12px; }
    .btn-secondary:hover { background: #475569; }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .status {
      margin-top: 20px; padding: 16px; border-radius: 12px;
      font-size: 14px; line-height: 1.6; display: none;
    }
    .status.success { display: block; background: #064e3b; border: 1px solid #065f46; color: #6ee7b7; }
    .status.error { display: block; background: #450a0a; border: 1px solid #7f1d1d; color: #fca5a5; }
    .status.loading { display: block; background: #1e3a5f; border: 1px solid #1e40af; color: #93c5fd; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 20px; }
    .info-item {
      background: #0f172a; border-radius: 12px; padding: 16px;
      text-align: center;
    }
    .info-item .label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; }
    .info-item .value { font-size: 20px; font-weight: 700; color: #f8fafc; margin-top: 4px; }
    .sources { margin-top: 12px; }
    .source-tag {
      display: inline-block; background: #0f172a; border: 1px solid #334155;
      padding: 6px 14px; border-radius: 8px; font-size: 13px; color: #cbd5e1;
      margin: 4px;
    }
    .footer { text-align: center; color: #475569; font-size: 13px; margin-top: 40px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏗️ 건설산업 데일리 브리핑</h1>
      <p>매일 아침 8시, AI가 건설산업 뉴스를 수집하고 요약하여 이메일로 전송합니다</p>
      <span class="badge">⏰ 매일 오전 8:00 KST 자동 발송</span>
    </div>

    <div class="card">
      <h2>📰 뉴스 소스</h2>
      <p>4개 매체에서 건설산업 관련 뉴스를 자동 수집합니다</p>
      <div class="sources">
        <span class="source-tag">🔍 네이버 뉴스 (API)</span>
        <span class="source-tag">📰 한국건설신문 (RSS)</span>
        <span class="source-tag">📰 대한전문건설신문 (RSS)</span>
        <span class="source-tag">📰 매일건설신문 (RSS)</span>
      </div>
      <div class="info-grid">
        <div class="info-item">
          <div class="label">검색 키워드</div>
          <div class="value">5개</div>
        </div>
        <div class="info-item">
          <div class="label">최대 수집 기사</div>
          <div class="value">20건</div>
        </div>
        <div class="info-item">
          <div class="label">AI 요약 모델</div>
          <div class="value">Gemini</div>
        </div>
        <div class="info-item">
          <div class="label">이메일 형태</div>
          <div class="value">합본형</div>
        </div>
      </div>
    </div>

    <div class="card">
      <h2>🚀 수동 실행</h2>
      <p>버튼을 눌러 지금 바로 브리핑을 생성하고 이메일로 전송할 수 있습니다</p>

      <button class="btn btn-primary" id="btnTrigger" onclick="triggerBriefing()">
        📧 지금 브리핑 발송하기
      </button>
      <button class="btn btn-secondary" id="btnPreview" onclick="previewBriefing()">
        👁️ 이메일 미리보기
      </button>
      <button class="btn btn-secondary" id="btnNews" onclick="fetchNews()">
        📋 수집 기사 확인하기
      </button>

      <div id="statusBox" class="status"></div>
    </div>

    <div class="footer">
      <p>Powered by Cloudflare Workers + Hono + Gemini AI</p>
      <p style="margin-top:4px;">메쎄이상 건축기획팀</p>
    </div>
  </div>

  <script>
    var statusBox = document.getElementById('statusBox');

    function setStatus(type, msg) {
      statusBox.className = 'status ' + type;
      statusBox.innerHTML = msg;
    }

    function triggerBriefing() {
      var btn = document.getElementById('btnTrigger');
      btn.disabled = true;
      btn.textContent = '⏳ 처리 중... (30초~1분 소요)';
      setStatus('loading', '🔄 뉴스를 수집하고 AI 요약을 생성하고 있습니다...');

      fetch('/api/trigger', { method: 'POST' })
        .then(function(res) { return res.json(); })
        .then(function(data) {
          if (data.success) {
            setStatus('success',
              '✅ 브리핑 발송 완료!<br>' +
              '📊 수집 기사: ' + data.stats.totalArticles + '건<br>' +
              '📧 수신자: ' + data.stats.recipient + '<br>' +
              '✉️ 이메일 발송: ' + (data.stats.emailSent ? '성공' : '실패 (API 키 확인 필요)')
            );
          } else {
            setStatus('error', '❌ ' + data.message);
          }
          btn.disabled = false;
          btn.textContent = '📧 지금 브리핑 발송하기';
        })
        .catch(function(err) {
          setStatus('error', '❌ 요청 실패: ' + err.message);
          btn.disabled = false;
          btn.textContent = '📧 지금 브리핑 발송하기';
        });
    }

    function previewBriefing() {
      var btn = document.getElementById('btnPreview');
      btn.disabled = true;
      btn.textContent = '⏳ 미리보기 생성 중...';
      setStatus('loading', '🔄 뉴스를 수집하고 이메일 미리보기를 생성하고 있습니다...');

      fetch('/api/preview', { method: 'POST' })
        .then(function(res) {
          if (res.headers.get('content-type')?.includes('text/html')) {
            return res.text().then(function(html) {
              var w = window.open('', '_blank');
              w.document.write(html);
              w.document.close();
              setStatus('success', '✅ 미리보기가 새 창에서 열렸습니다.');
            });
          }
          return res.json().then(function(data) {
            setStatus('error', '❌ ' + data.message);
          });
        })
        .catch(function(err) {
          setStatus('error', '❌ 요청 실패: ' + err.message);
        })
        .finally(function() {
          btn.disabled = false;
          btn.textContent = '👁️ 이메일 미리보기';
        });
    }

    function fetchNews() {
      var btn = document.getElementById('btnNews');
      btn.disabled = true;
      btn.textContent = '⏳ 뉴스 수집 중...';
      setStatus('loading', '🔄 4개 매체에서 뉴스를 수집하고 있습니다...');

      fetch('/api/news')
        .then(function(res) { return res.json(); })
        .then(function(data) {
          if (data.success) {
            var html = '✅ 총 ' + data.count + '건 수집 완료!<br><br>';
            data.articles.forEach(function(a, i) {
              html += '<b>' + (i+1) + '.</b> [' + a.source + '] ';
              html += '<a href="' + a.link + '" target="_blank" style="color:#93c5fd;">' + a.title + '</a><br>';
            });
            setStatus('success', html);
          } else {
            setStatus('error', '❌ ' + data.message);
          }
          btn.disabled = false;
          btn.textContent = '📋 수집 기사 확인하기';
        })
        .catch(function(err) {
          setStatus('error', '❌ 요청 실패: ' + err.message);
          btn.disabled = false;
          btn.textContent = '📋 수집 기사 확인하기';
        });
    }
  </script>
</body>
</html>`
}
