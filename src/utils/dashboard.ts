// ─── 대시보드 HTML v3 ───
// 세련된 다크 테마 + 실시간 상태 표시 + 로그 뷰어

export function dashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>건설산업 데일리 브리핑 — 관리 대시보드</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', 'Segoe UI', sans-serif;
      background: linear-gradient(135deg, #0c0c1d 0%, #1a1a3e 50%, #0c0c1d 100%);
      color: #e2e8f0; min-height: 100vh;
    }
    .container { max-width: 680px; margin: 0 auto; padding: 32px 16px; }
    
    /* 헤더 */
    .header { text-align: center; margin-bottom: 36px; }
    .header-icon { font-size: 48px; margin-bottom: 12px; }
    .header h1 { font-size: 26px; font-weight: 800; color: #f8fafc; letter-spacing: -0.5px; }
    .header p { color: #8b8fa3; font-size: 14px; margin-top: 6px; line-height: 1.6; }
    .badge { 
      display: inline-flex; align-items: center; gap: 6px;
      background: linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2));
      border: 1px solid rgba(99,102,241,0.3);
      color: #a5b4fc; padding: 6px 16px; border-radius: 20px; 
      font-size: 13px; font-weight: 600; margin-top: 14px;
    }
    .badge .dot { width: 8px; height: 8px; background: #22c55e; border-radius: 50%; animation: pulse 2s infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }

    /* 카드 */
    .card {
      background: rgba(30, 41, 59, 0.6); backdrop-filter: blur(12px);
      border: 1px solid rgba(51, 65, 85, 0.5); border-radius: 20px;
      padding: 28px; margin-bottom: 20px;
      transition: transform 0.15s, box-shadow 0.15s;
    }
    .card:hover { transform: translateY(-1px); box-shadow: 0 8px 32px rgba(0,0,0,0.3); }
    .card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
    .card-header h2 { font-size: 17px; font-weight: 700; color: #f1f5f9; }
    .card-desc { color: #8b8fa3; font-size: 13px; line-height: 1.7; margin-bottom: 18px; }

    /* 소스 태그 */
    .sources { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
    .source-tag {
      display: inline-flex; align-items: center; gap: 5px;
      background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(51, 65, 85, 0.5);
      padding: 8px 14px; border-radius: 10px; font-size: 12px; color: #cbd5e1; font-weight: 500;
    }
    
    /* 스탯 그리드 */
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .stat {
      background: rgba(15, 23, 42, 0.6); border-radius: 14px; padding: 14px 8px; text-align: center;
      border: 1px solid rgba(51, 65, 85, 0.3);
    }
    .stat .label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 700; }
    .stat .value { font-size: 18px; font-weight: 800; color: #f8fafc; margin-top: 4px; }

    /* 버튼 */
    .actions { display: flex; flex-direction: column; gap: 10px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 15px 24px; border-radius: 14px; border: none;
      font-size: 15px; font-weight: 700; cursor: pointer; transition: all 0.2s;
      width: 100%; font-family: inherit; letter-spacing: -0.2px;
    }
    .btn-primary { 
      background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; 
      box-shadow: 0 4px 14px rgba(99,102,241,0.35);
    }
    .btn-primary:hover { box-shadow: 0 6px 20px rgba(99,102,241,0.5); transform: translateY(-1px); }
    .btn-secondary { background: rgba(51, 65, 85, 0.5); color: #e2e8f0; border: 1px solid rgba(71, 85, 105, 0.5); }
    .btn-secondary:hover { background: rgba(71, 85, 105, 0.5); }
    .btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none !important; box-shadow: none !important; }

    /* 상태 박스 */
    .status {
      margin-top: 16px; padding: 18px; border-radius: 14px;
      font-size: 14px; line-height: 1.7; display: none;
    }
    .status.success { display: block; background: rgba(6, 78, 59, 0.3); border: 1px solid rgba(6, 95, 70, 0.5); color: #6ee7b7; }
    .status.error { display: block; background: rgba(69, 10, 10, 0.3); border: 1px solid rgba(127, 29, 29, 0.5); color: #fca5a5; }
    .status.loading { display: block; background: rgba(30, 58, 95, 0.3); border: 1px solid rgba(30, 64, 175, 0.5); color: #93c5fd; }
    .status a { color: #93c5fd; text-decoration: underline; }

    /* 푸터 */
    .footer { text-align: center; color: #475569; font-size: 12px; margin-top: 32px; line-height: 1.8; }
    .footer a { color: #6366f1; text-decoration: none; }

    @media (max-width: 480px) {
      .stats { grid-template-columns: repeat(2, 1fr); }
      .container { padding: 20px 12px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="header-icon">🏗️</div>
      <h1>건설산업 데일리 브리핑</h1>
      <p>매일 아침 8시, AI가 건설산업 뉴스를 수집·요약하여<br>이메일로 자동 전송합니다</p>
      <span class="badge"><span class="dot"></span> 매일 오전 8:00 KST 자동 발송 활성</span>
    </div>

    <div class="card">
      <div class="card-header">
        <span style="font-size:20px;">📰</span>
        <h2>뉴스 소스 및 현황</h2>
      </div>
      <div class="card-desc">4개 매체에서 건설산업 관련 최신 뉴스를 자동으로 수집합니다</div>
      <div class="sources">
        <span class="source-tag">🔍 네이버 뉴스</span>
        <span class="source-tag">📰 한국건설신문</span>
        <span class="source-tag">🏗️ 대한전문건설신문</span>
        <span class="source-tag">📋 매일건설신문</span>
      </div>
      <div class="stats">
        <div class="stat">
          <div class="label">키워드</div>
          <div class="value">5개</div>
        </div>
        <div class="stat">
          <div class="label">최대 수집</div>
          <div class="value">20건</div>
        </div>
        <div class="stat">
          <div class="label">AI 모델</div>
          <div class="value" style="font-size:14px;">Gemini</div>
        </div>
        <div class="stat">
          <div class="label">이메일</div>
          <div class="value" style="font-size:14px;">합본형</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span style="font-size:20px;">🚀</span>
        <h2>수동 실행</h2>
      </div>
      <div class="card-desc">버튼을 눌러 지금 바로 브리핑을 생성하고 이메일로 전송할 수 있습니다</div>

      <div class="actions">
        <button class="btn btn-primary" id="btnTrigger" onclick="triggerBriefing()">
          📧 지금 브리핑 발송하기
        </button>
        <button class="btn btn-secondary" id="btnPreview" onclick="previewBriefing()">
          👁️ 이메일 미리보기
        </button>
        <button class="btn btn-secondary" id="btnNews" onclick="fetchNews()">
          📋 수집 기사 확인하기
        </button>
      </div>

      <div id="statusBox" class="status"></div>
    </div>

    <div class="footer">
      <p>Powered by <a href="#">Cloudflare Workers</a> + <a href="#">Hono</a> + <a href="#">Gemini AI</a></p>
      <p>메쎄이상 건축기획팀 · 구민영</p>
    </div>
  </div>

  <script>
    var statusBox = document.getElementById('statusBox');

    function setStatus(type, msg) {
      statusBox.className = 'status ' + type;
      statusBox.innerHTML = msg;
    }

    function disableAllBtns() {
      document.querySelectorAll('.btn').forEach(function(b) { b.disabled = true; });
    }
    function enableAllBtns() {
      document.querySelectorAll('.btn').forEach(function(b) { b.disabled = false; });
    }

    function triggerBriefing() {
      var btn = document.getElementById('btnTrigger');
      disableAllBtns();
      btn.innerHTML = '<span style="animation:pulse 1s infinite">⏳</span> 처리 중... (30초~1분)';
      setStatus('loading', '🔄 뉴스를 수집하고 AI 요약을 생성하는 중입니다...<br><span style="font-size:12px;color:#7c8db5;">네이버 뉴스 + RSS 3개 매체 → Gemini AI 요약 → 이메일 발송</span>');

      fetch('/api/trigger', { method: 'POST' })
        .then(function(res) { return res.json(); })
        .then(function(data) {
          if (data.success) {
            setStatus('success',
              '✅ <strong>브리핑 발송 완료!</strong><br><br>' +
              '📊 수집 기사: <strong>' + data.stats.totalArticles + '건</strong><br>' +
              '📝 브리핑 길이: ' + data.stats.briefingLength + '자<br>' +
              '📧 수신자: ' + data.stats.recipient + '<br>' +
              '✉️ 이메일: ' + (data.stats.emailSent ? '<span style="color:#4ade80;">발송 성공 ✓</span>' : '<span style="color:#fca5a5;">발송 실패 (API 키 확인)</span>')
            );
          } else {
            setStatus('error', '❌ ' + data.message);
          }
        })
        .catch(function(err) {
          setStatus('error', '❌ 요청 실패: ' + err.message);
        })
        .finally(function() {
          enableAllBtns();
          btn.innerHTML = '📧 지금 브리핑 발송하기';
        });
    }

    function previewBriefing() {
      var btn = document.getElementById('btnPreview');
      disableAllBtns();
      btn.innerHTML = '<span style="animation:pulse 1s infinite">⏳</span> 미리보기 생성 중...';
      setStatus('loading', '🔄 뉴스 수집 + AI 요약 + 이메일 미리보기를 생성합니다...');

      fetch('/api/preview', { method: 'POST' })
        .then(function(res) {
          if (res.headers.get('content-type') && res.headers.get('content-type').indexOf('text/html') !== -1) {
            return res.text().then(function(html) {
              var w = window.open('', '_blank');
              if (w) {
                w.document.write(html);
                w.document.close();
                setStatus('success', '✅ 미리보기가 새 창에서 열렸습니다.<br><span style="font-size:12px;">팝업 차단 시 브라우저 설정을 확인하세요.</span>');
              } else {
                setStatus('error', '❌ 팝업이 차단되었습니다. 브라우저의 팝업 허용을 확인하세요.');
              }
            });
          }
          return res.json().then(function(data) {
            setStatus('error', '❌ ' + (data.message || '알 수 없는 에러'));
          });
        })
        .catch(function(err) {
          setStatus('error', '❌ 요청 실패: ' + err.message);
        })
        .finally(function() {
          enableAllBtns();
          btn.innerHTML = '👁️ 이메일 미리보기';
        });
    }

    function fetchNews() {
      var btn = document.getElementById('btnNews');
      disableAllBtns();
      btn.innerHTML = '<span style="animation:pulse 1s infinite">⏳</span> 뉴스 수집 중...';
      setStatus('loading', '🔄 4개 매체에서 뉴스를 수집하고 있습니다...');

      fetch('/api/news')
        .then(function(res) { return res.json(); })
        .then(function(data) {
          if (data.success) {
            var sources = {};
            data.articles.forEach(function(a) { sources[a.source] = (sources[a.source] || 0) + 1; });
            var statsStr = Object.entries(sources).map(function(e) { return e[0] + ': ' + e[1] + '건'; }).join(' · ');
            
            var html = '✅ <strong>총 ' + data.count + '건 수집 완료!</strong><br>';
            html += '<span style="font-size:12px;color:#7c8db5;">' + statsStr + '</span><br><br>';
            
            data.articles.forEach(function(a, i) {
              var colors = {
                '네이버뉴스': '#22c55e',
                '한국건설신문': '#3b82f6',
                '대한전문건설신문': '#f59e0b',
                '매일건설신문': '#ec4899'
              };
              var c = colors[a.source] || '#6b7280';
              html += '<div style="margin:4px 0;padding:4px 0;border-bottom:1px solid rgba(51,65,85,0.3);">';
              html += '<span style="color:' + c + ';font-weight:700;font-size:12px;">[' + a.source + ']</span> ';
              html += '<a href="' + a.link + '" target="_blank" style="color:#93c5fd;font-size:13px;">' + a.title + '</a>';
              html += '</div>';
            });
            setStatus('success', html);
          } else {
            setStatus('error', '❌ ' + data.message);
          }
        })
        .catch(function(err) {
          setStatus('error', '❌ 요청 실패: ' + err.message);
        })
        .finally(function() {
          enableAllBtns();
          btn.innerHTML = '📋 수집 기사 확인하기';
        });
    }
  </script>
</body>
</html>`
}
