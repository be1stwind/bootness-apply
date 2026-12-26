/* 부트니스 신청 폼 엔진 — 2026-09-12 뚝딱이 · MacminiM4
 *
 * 폼 하나 = apply/<폴더>/config.js 하나(window.FORM). 이 파일과 engine.css 는 모든 폼이 같이 쓴다.
 * 문항을 바꾸려면 config.js 만 고친다. 여기를 고치면 모든 신청 페이지가 같이 바뀐다.
 *
 * 되는 것
 *  - 여러 쪽(pages) · 쪽마다 확인하고 넘어감
 *  - 조건부 문항(showIf) · 조건부 필수(requiredIf) · 답에 따라 바뀌는 안내(info 의 html 을 함수로)
 *  - 멈춤 조건(stopIf) — 예: 멤버십 + 온라인이면 신청 없이 안내 화면. 고르는 순간 바로 본다
 *  - 유입경로: 링크 ?src=코드 (Tally 시절 ?utm_source= 도 받는다). 문항이 있으면 미리 고르고, 없으면 숨겨서 보낸다
 *  - 휴대폰: 숫자만 남기기 · 두 번 적기(mustEqual) 또는 한 번 적고 크게 보여 주기(confirmLine)
 *  - 마감: 페이지가 마감 화면을 띄우고, 서버(신청폼_백엔드.gs)도 따로 막는다
 *  - 미리보기(시트에 아무것도 안 적힌다): ?preview=done|stop|closed 는 그 끝 화면을 바로 띄운다. &member=예 처럼 답을 붙이면 그 답으로.
 *    ?preview=1 은 처음부터 끝까지 써 볼 수 있고, 제출해도 서버로 보내지 않는다
 *  - 신청번호: 서버가 만들어 돌려준다(j.id). 끝 화면 설정이 함수면 두 번째 인자 res.id 로 받는다
 *  - 쓰던 답 남기기(keepDraft): 새로고침해도 답이 남는다. 이 기기·이 탭의 sessionStorage 에만, 제출·마감 때 지운다
 *  - 끝 화면 버튼: 링크 · restart(답을 비우고 1쪽) · back(답은 두고 1쪽, clear 에 적은 칸만 비움)
 *  - 마지막 버튼 글자(submitLabel)·보내는 중 글자(sendingLabel)는 함수면 답에 따라 바뀐다.
 *    payRedirect(a, res) 가 주소를 돌려주면 접수 뒤 끝 화면 없이 같은 탭에서 그 주소로 간다(카드 결제 — 9/12 밤).
 *    넘어가기 직전에 따로 적어 두어, 뒤로 오거나 다시 들어오면 끝 화면을 본다. 미리보기는 넘어가지 않고 주소만 보여 준다
 *  - 문항 divider: true 면 그 문항 위에 구분선
 *  - 답이 doGet 핑이거나 결제 창으로 갈 신청인데 신청번호가 없으면 같은 신청을 한 번 더 보낸다. 그래도 없으면 오류(9/13)
 *
 * 오래된 안드로이드 카톡 웹뷰를 위해 ?. 와 ?? 는 쓰지 않는다.
 */
(function () {
  'use strict';
  var F = window.FORM;
  var app = document.getElementById('app');
  if (!F || !app) { if (app) app.innerHTML = '<p class="loaderr">신청서를 불러오지 못했어요. 새로고침해 주세요.</p>'; return; }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var A = {};                                                   // 지금까지의 답
  function call(v) { return typeof v === 'function' ? v(A) : v; }
  function fmtPhone(v) { return String(v).replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'); }
  var PHONE_RE = /^01\d{8,9}$/;

  var SOURCES = F.sources || [
    { label: '부트니스 카페', code: 'cafe' }, { label: '네이버 블로그', code: 'blog' },
    { label: '인스타그램', code: 'insta' }, { label: '스레드', code: 'threads' },
    { label: '유튜브', code: 'youtube' }, { label: '카카오톡 오픈채팅방', code: 'kakaoopen' },
    { label: '부트니스에서 보낸 카카오톡·문자', code: 'db' }, { label: '인스타·페이스북 광고', code: 'meta' },
    { label: '지인 추천', code: 'ref' }, { label: '기타', code: 'direct' }
  ];

  /* 쪽·문항 정리 — 설정에서 null 로 뺀 문항(스위치가 꺼진 것)은 버린다 */
  var PAGES = (F.pages || [{ fields: F.fields || [] }]).map(function (p) {
    return { title: p.title || '', fields: (p.fields || []).filter(function (x) { return x; }) };
  });
  var FIELDS = [], byKey = {}, infoN = 0;
  PAGES.forEach(function (p, i) {
    p.fields.forEach(function (fd) {
      if (!fd.key) fd.key = 'info' + (++infoN);
      fd._page = i; FIELDS.push(fd); byKey[fd.key] = fd;
    });
  });
  var cur = 0, sending = false, leaving = false;                 // leaving: 결제 창으로 넘어가는 중
  var qs = new URLSearchParams(location.search);
  var PREVIEW = (qs.get('preview') || '').toLowerCase();            // 미리보기 — 서버로 아무것도 보내지 않는다
  var JUMP = ['done', 'stop', 'closed'].indexOf(PREVIEW) >= 0 ? PREVIEW : '';

  document.documentElement.style.setProperty('--accent', F.accent || '#383839');
  document.title = F.docTitle || (F.title + ' · 신청 · 부트니스');

  /* ── 그리기 ─────────────────────────────────────────────────────────── */
  function defaultErr(fd) {
    if (fd.type === 'tel') return '휴대폰 번호를 숫자로만 적어 주세요 (예: 01012345678)';
    if (fd.type === 'email') return '이메일 주소를 다시 확인해 주세요';
    if (fd.type === 'choice' || fd.type === 'source') return '하나를 골라 주세요';
    if (fd.type === 'multi') return '하나 이상 골라 주세요';
    if (fd.type === 'consent' || fd.type === 'ack') return '확인하고 체크해 주세요';
    if (fd.type === 'file') return '사진을 올려 주세요';
    return '적어 주세요';
  }
  function options(fd) {
    if (fd.type === 'source') return SOURCES.map(function (s) { return { label: s.label, value: s.code }; });
    return (call(fd.options) || []).map(function (o) { return typeof o === 'string' ? { label: o, value: o } : o; });
  }
  function tag(fd) { return '<span data-tag="' + fd.key + '"></span>'; }
  function lab(fd) { return '<span data-label="' + fd.key + '">' + (call(fd.label) || '') + '</span>'; }   // label 이 함수면 refresh 가 다시 쓴다
  function errP(fd, style) { return '<p class="err"' + (style ? ' style="' + style + '"' : '') + '>' + esc(fd.err || defaultErr(fd)) + '</p>'; }

  function fieldHTML(fd) {
    var k = fd.key, id = 'f_' + k;
    var hint = fd.hint ? '<span class="hint">' + fd.hint + '</span>' : '';
    var open = '<div class="q' + (fd.type === 'info' ? ' info' : '') + (fd.divider ? ' divider' : '') + '" data-k="' + k + '">';   // divider: 위에 구분선
    switch (fd.type) {
      case 'info':
        return open + '<div class="infobox' + (fd.warn ? ' warn' : '') + (fd.cls ? ' ' + fd.cls : '') + '" data-html="' + k + '"></div></div>';   // cls: 상자 모양을 하나 더
      case 'text': case 'tel': case 'email':
        return open + '<label for="' + id + '">' + lab(fd) + tag(fd) + '</label>' + hint +
          '<input type="' + fd.type + '" id="' + id + '" data-key="' + k + '"' +
          (fd.type === 'tel' ? ' inputmode="numeric" maxlength="13"' : ' maxlength="' + (fd.maxlength || 80) + '"') +
          (fd.autocomplete ? ' autocomplete="' + fd.autocomplete + '"' : '') +
          (fd.placeholder ? ' placeholder="' + esc(fd.placeholder) + '"' : '') + '>' +
          (fd.confirmLine ? '<p class="confirm" data-confirm="' + k + '"></p>' : '') + errP(fd) + '</div>';
      case 'textarea':
        return open + '<label for="' + id + '">' + lab(fd) + tag(fd) + '</label>' + hint +
          '<textarea id="' + id + '" data-key="' + k + '" rows="3" maxlength="' + (fd.maxlength || 500) + '"></textarea>' + errP(fd) + '</div>';
      case 'choice': case 'source': case 'multi':
        var t = fd.type === 'multi' ? 'checkbox' : 'radio';
        return open + '<span class="lbl" id="l_' + k + '">' + lab(fd) + tag(fd) + '</span>' + hint +
          (fd.type === 'source' ? '<p class="picked" data-picked="' + k + '"></p>' : '') +
          '<div class="chips" role="' + (t === 'radio' ? 'radiogroup' : 'group') + '" aria-labelledby="l_' + k + '">' +
          options(fd).map(function (o) {
            return '<label class="chip"><input type="' + t + '" name="' + k + '" value="' + esc(o.value) + '" data-key="' + k + '"><span>' + esc(o.label) + '</span></label>';
          }).join('') + '</div>' + errP(fd) + '</div>';
      case 'ack':
        return open + '<span class="lbl">' + lab(fd) + tag(fd) + '</span>' + hint +
          '<div class="chips"><label class="chip"><input type="checkbox" data-key="' + k + '"><span>' + esc(fd.checkLabel || '예') + '</span></label></div>' + errP(fd) + '</div>';
      case 'file':
        /* 사진 한 장. 고른 즉시 브라우저에서 줄여 두고(아래 pickFile), 보낼 때 본문에 같이 실어 보낸다.
           고른 사진은 keepDraft 에 넣지 않는다 — 새로고침하면 다시 고르셔야 한다(용량 때문) */
        return open + '<label for="' + id + '">' + lab(fd) + tag(fd) + '</label>' + hint +
          '<div class="pick" data-pick="' + k + '">' +
            '<input type="file" id="' + id + '" data-key="' + k + '" accept="' + (fd.accept || 'image/*') + '">' +
            '<label class="pickbtn" for="' + id + '">' + esc(fd.pickLabel || '사진 고르기') + '</label>' +
            '<p class="pickstate" data-state="' + k + '"></p>' +
            '<div class="shot" data-shot="' + k + '" hidden><img alt="올리신 사진 미리보기"><button type="button" class="reshot" data-reshot="' + k + '">다시 고르기</button></div>' +
          '</div>' + errP(fd) + '</div>';
      case 'consent':
        var note = !fd.notice ? '' : (Object.prototype.toString.call(fd.notice) === '[object Array]'
          ? '<dl class="agree-note">' + fd.notice.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt> <dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>'
          : '<p class="agree-note">' + fd.notice + '</p>');
        /* config 의 foldNotice 를 켠 신청서만 동의 내용을 「더보기」 안에 접어 둔다(12/26 대표) */
        if (note && F.foldNotice) note = '<details class="agree-more"><summary>더보기</summary>' + note + '</details>';
        return open + (fd.question ? '<span class="lbl">' + fd.question + tag(fd) + '</span>' : '') +
          '<label class="consent" for="' + id + '"><input type="checkbox" id="' + id + '" data-key="' + k + '"><span><b>' + lab(fd) + '</b>' +
          (fd.question ? '' : tag(fd)) + '</span></label>' + note + errP(fd, 'margin-left:32px') + '</div>';
    }
    return '';
  }

  var BANNER = call(F.banner);
  app.innerHTML =
    (PREVIEW ? '<p class="preview-strip">미리보기 화면이에요. 여기서 낸 신청은 접수되지 않아요.</p>' : '') +
    '<header class="hero"><div class="band" aria-hidden="true"></div><div class="in">' +
      (F.eyebrow ? '<p class="eyebrow">' + esc(F.eyebrow) + '</p>' : '') +
      '<h1>' + esc(F.title) + '</h1>' +
      (call(F.heroLines) || []).map(function (l) { return '<p class="meta">' + l + '</p>'; }).join('') +
    '</div></header>' +
    (BANNER ? '<div class="lead-box" id="leadBox">' + BANNER + '</div>' : '') +
    '<form id="f" class="card" novalidate>' +
      '<div id="steps"></div>' +
      FIELDS.map(fieldHTML).join('') +
      '<div class="hp" aria-hidden="true"><label>웹사이트<input type="text" id="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="formerr" id="formErr" role="alert"></p>' +
      '<div class="nav"><button type="button" class="back" id="back">이전</button><button type="submit" class="submit" id="go">다음</button></div>' +
    '</form>' +
    '<section class="end" id="done" hidden></section>' +
    '<section class="end" id="closed" hidden></section>' +
    '<section class="end" id="stop" hidden></section>' +
    '<section class="end" id="full" hidden></section>' +   // 정원이 다 찼을 때 (시각 마감과 이유가 다르다)
    '<p class="foot">부트니스 · BOOTNESS' +
      (F.privacyUrl ? ' · <a href="' + esc(F.privacyUrl) + '" target="_blank" rel="noopener">개인정보처리방침</a>' : '') +
    '</p>';   // privacyUrl 이 있으면 바닥에 한 줄 (메타 광고 요건 · 찾기 쉬운 곳에 둔다)

  var form = document.getElementById('f'), back = document.getElementById('back'), go = document.getElementById('go');

  /* ── 답 읽기 ────────────────────────────────────────────────────────── */
  function readField(fd) {
    var k = fd.key;
    if (fd.type === 'info' || fd.type === 'file') return;         // 사진은 고르는 순간 pickFile 이 직접 넣는다
    var els = app.querySelectorAll('[data-key="' + k + '"]');
    var list = Array.prototype.slice.call(els);
    if (fd.type === 'multi') A[k] = list.filter(function (e) { return e.checked; }).map(function (e) { return e.value; });
    else if (fd.type === 'choice' || fd.type === 'source') { var c = list.filter(function (e) { return e.checked; })[0]; A[k] = c ? c.value : ''; }
    else if (fd.type === 'consent') A[k] = !!(list[0] && list[0].checked);
    else if (fd.type === 'ack') A[k] = list[0] && list[0].checked ? (fd.checkValue || fd.checkLabel || '예') : '';
    else if (fd.type === 'tel') A[k] = list[0] ? list[0].value.replace(/\D/g, '') : '';
    else A[k] = list[0] ? list[0].value.trim() : '';
  }
  function visible(fd) { return !fd.showIf || !!fd.showIf(A); }
  function required(fd) { return !!(fd.required || (fd.requiredIf && fd.requiredIf(A))); }

  /* ── 사진 한 장 ────────────────────────────────────────────────────────
     요즘 휴대폰 사진은 3~5MB 라 그대로 보내면 앱스 스크립트가 받다가 지친다.
     그래서 고르는 순간 브라우저에서 긴 변을 MAX_EDGE 로 줄이고 JPEG 로 다시 굽는다.
     줄인 것만 FILES 에 들고 있다가 보낼 때 본문에 같이 싣는다 — 따로 올리는 길은 만들지 않는다.
     ⚠️ 고른 사진은 keepDraft 에 넣지 않는다. sessionStorage 는 몇 MB 에서 터진다 */
  var FILES = {}, encoding = 0;
  var MAX_EDGE = 1600, JPEG_Q = 0.85, MAX_BYTES = 3 * 1024 * 1024;

  function human(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB'; }
  function b64bytes(d) { return Math.round(String(d).length * 3 / 4); }
  function setState(k, msg, bad) {
    var p = app.querySelector('[data-state="' + k + '"]'); if (!p) return;
    p.textContent = msg || '';
    if (bad) p.classList.add('bad'); else p.classList.remove('bad');
  }
  function clearFile(k) {
    delete FILES[k]; A[k] = '';
    var sh = app.querySelector('[data-shot="' + k + '"]');
    if (sh) { sh.hidden = true; sh.querySelector('img').removeAttribute('src'); }
    var inp = app.querySelector('input[type="file"][data-key="' + k + '"]'); if (inp) inp.value = '';
    setState(k, '');
  }
  function drawJpeg(img, w, h, q) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);                 // 투명한 PNG 가 검게 나오지 않게 흰 바탕을 깔고 그린다
    g.drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/jpeg', q);
  }
  function jpgName(n) {
    return String(n || 'photo').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) + '.jpg';
  }
  function shrink(file, done) {
    var fr = new FileReader();
    fr.onerror = function () { done(null, '사진을 읽지 못했어요. 다른 사진으로 해 주세요.'); };
    fr.onload = function () {
      var img = new Image();
      img.onerror = function () { done(null, '이 사진은 브라우저가 열지 못했어요. 화면을 캡처해서 올려 주세요.'); };   // 아이폰 HEIC 등
      img.onload = function () {
        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (!w || !h) { done(null, '사진 크기를 읽지 못했어요. 다른 사진으로 해 주세요.'); return; }
        var r = Math.min(1, MAX_EDGE / Math.max(w, h)), q = JPEG_Q;
        var out = drawJpeg(img, Math.round(w * r), Math.round(h * r), q);
        for (var step = 0; step < 2 && b64bytes((out.split(',')[1] || '')) > MAX_BYTES; step++) {   // 그래도 크면 두 번까지 더 줄인다
          q -= 0.2; r *= 0.75;
          out = drawJpeg(img, Math.round(w * r), Math.round(h * r), q);
        }
        var data = out.split(',')[1] || '';
        if (!data || b64bytes(data) > MAX_BYTES) { done(null, '사진이 너무 커요. 화면을 캡처해서 올려 주세요.'); return; }
        done({ name: jpgName(file.name), type: 'image/jpeg', data: data, bytes: b64bytes(data), src: out });
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  function pickFile(fd, input) {
    var k = fd.key, f = input.files && input.files[0];
    if (!f) { clearFile(k); refresh(); return; }
    if (!/^image\//.test(f.type || '') && !/\.(jpe?g|png|gif|webp|heic|heif)$/i.test(f.name || '')) {
      clearFile(k); setState(k, '사진만 올릴 수 있어요.', true); return;
    }
    encoding++; setState(k, '사진을 줄이는 중이에요…');
    shrink(f, function (r, err) {
      encoding--;
      if (!r) { clearFile(k); setState(k, err, true); refresh(); return; }
      FILES[k] = { name: r.name, type: r.type, data: r.data };
      A[k] = r.name;                                              // 빈칸 확인은 이 이름으로 한다 — 사진 자체는 FILES 에 있다
      var sh = app.querySelector('[data-shot="' + k + '"]');
      if (sh) { sh.querySelector('img').src = r.src; sh.hidden = false; }
      setState(k, '올렸어요 · ' + human(r.bytes));
      var q = app.querySelector('.q[data-k="' + k + '"]'); if (q) q.classList.remove('bad');
      setErr(''); refresh(); saveDraft();
    });
  }

  /* ── 다시 그리기: 보이는 문항·필수 표시·답에 따라 바뀌는 안내 ────────────── */
  function refresh() {
    var lastVis = null;
    FIELDS.forEach(function (fd) {
      var q = app.querySelector('.q[data-k="' + fd.key + '"]'); if (!q) return;
      var on = fd._page === cur && visible(fd);
      if (fd.type === 'info') {
        var html = on ? call(fd.html) : '';
        app.querySelector('[data-html="' + fd.key + '"]').innerHTML = html || '';
        on = on && !!html;
      }
      q.hidden = !on;
      q.classList.remove('last-vis');
      if (on && fd.type !== 'info') lastVis = q;
      var t = app.querySelector('[data-tag="' + fd.key + '"]');
      if (t) { var r = required(fd); t.className = r ? 'req' : 'opt'; t.textContent = r ? '*' : '선택'; }
      if (typeof fd.label === 'function') { var le = app.querySelector('[data-label="' + fd.key + '"]'); if (le) le.innerHTML = call(fd.label) || ''; }
      if (fd.confirmLine) {
        var cf = app.querySelector('[data-confirm="' + fd.key + '"]'), v = A[fd.key] || '';
        cf.textContent = PHONE_RE.test(v) ? '이 번호로 안내가 갑니다: ' + fmtPhone(v) : '';
      }
    });
    if (lastVis) lastVis.classList.add('last-vis');
  }
  function stepsRender() {
    var s = document.getElementById('steps');
    if (PAGES.length < 2) { s.innerHTML = ''; return; }
    s.innerHTML = '<div class="steps"><span><b>' + (cur + 1) + '</b> / ' + PAGES.length + '</span><div class="bar"><i style="width:' +
      Math.round((cur + 1) / PAGES.length * 100) + '%"></i></div></div>' +
      (call(PAGES[cur].title) ? '<h2 class="pagetitle">' + esc(call(PAGES[cur].title)) + '</h2>' : '');   // 쪽 제목도 답에 따라 바뀔 수 있다
  }
  function setErr(m) { var e = document.getElementById('formErr'); e.textContent = m || ''; e.style.display = m ? 'block' : 'none'; }
  /* 마지막 쪽 버튼 글자 — submitLabel 이 함수면 답에 따라 바뀐다(예: 카드면 「결제하기」). 보내는 중에는 건드리지 않는다 */
  function submitText() { return call(F.submitLabel) || '신청하기'; }
  function goLabel() { if (!sending) go.textContent = cur === PAGES.length - 1 ? submitText() : '다음'; }
  function showPage() {
    refresh(); stepsRender(); setErr('');
    back.hidden = cur === 0;
    goLabel();
    window.scrollTo(0, 0);
  }

  /* ── 확인 ───────────────────────────────────────────────────────────── */
  /* 빈칸 알림 팝업 (10/18 대표 「필수체크를 하지 않아서 신청서 제출이 안되면 안내 팝업과 함께 해당 항목으로 이동시켜줘」).
     휴대폰에서는 빨간 작은 글씨를 놓쳐 「버튼이 안 눌린다」고 느낀다 → 무엇이 빠졌는지 한가운데 띄우고, 닫으면 그 칸으로 옮겨 준다 */
  function pop(msg, then) {
    var o = document.getElementById('popWrap');
    if (!o) {
      o = document.createElement('div'); o.id = 'popWrap';
      o.setAttribute('style', 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:9999;padding:24px');
      o.innerHTML = '<div role="alertdialog" aria-modal="true" style="background:#fff;color:#222;border-radius:14px;max-width:340px;width:100%;padding:22px 20px 16px;box-shadow:0 8px 30px rgba(0,0,0,.25);text-align:center">' +
        '<p style="font-weight:700;font-size:17px;margin:0 0 8px">빠진 항목이 있어요</p>' +
        '<p id="popMsg" style="font-size:15px;line-height:1.5;margin:0 0 16px;white-space:pre-line"></p>' +
        '<button type="button" id="popOk" style="width:100%;border:0;border-radius:10px;padding:12px;font-size:16px;font-weight:700;background:#222;color:#fff">확인</button></div>';
      document.body.appendChild(o);
    }
    document.getElementById('popMsg').textContent = msg;
    o.style.display = 'flex';
    var ok = document.getElementById('popOk');
    ok.onclick = function () { o.style.display = 'none'; if (then) then(); };
    ok.focus();
  }

  function validatePage() {
    var first = null, firstFd = null;
    FIELDS.forEach(function (fd) {
      if (fd._page !== cur || fd.type === 'info') return;
      var q = app.querySelector('.q[data-k="' + fd.key + '"]'); if (!q) return;
      var bad = false;
      if (visible(fd)) {
        var v = A[fd.key];
        var empty = v == null || v === '' || v === false || (Object.prototype.toString.call(v) === '[object Array]' && !v.length);
        if (required(fd) && empty) bad = true;
        else if (!empty && fd.type === 'tel' && !PHONE_RE.test(v)) bad = true;
        else if (!empty && fd.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) bad = true;
        else if (!empty && fd.pattern && !new RegExp(fd.pattern).test(v)) bad = true;
        else if (fd.mustEqual && v !== A[fd.mustEqual]) bad = true;
      }
      q.classList.toggle('bad', bad);
      if (bad && !first) { first = q; firstFd = fd; }
    });
    if (first) {
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var lab = String(typeof firstFd.label === 'function' ? '' : (firstFd.label || '')).replace(/<[^>]*>/g, '').replace(/\*$/, '').trim();
      if (lab.length > 40) lab = '';                     // 긴 안내문(입금 안내 등)은 이름 대신 오류 문구만
      pop((lab ? '「' + lab + '」\n' : '') + (firstFd.err || defaultErr(firstFd)), function () {
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var inp = first.querySelector('input:not([type=hidden]),textarea,select,label'); if (inp && inp.focus) inp.focus({ preventScroll: true });
      });
    }
    return !first;
  }

  /* ── 끝 화면 (done · closed · stop) ────────────────────────────────── */
  function endButton(b) {
    if (!b) return '';
    if (b.restart) return '<button type="button" class="endbtn" data-restart="1">' + esc(b.label) + '</button>';   // 답을 비우고 1쪽으로
    if (b.back) return '<button type="button" class="endbtn" data-back="' + esc((b.clear || []).join(',')) + '">' + esc(b.label) + '</button>';   // 답은 두고 1쪽으로
    return '<a class="endbtn" href="' + esc(b.href) + '"' + (b.sameTab ? '' : ' target="_blank" rel="noopener"') + '>' + esc(b.label) + '</a>';
  }
  function showEnd(kind) {
    form.hidden = !!kind;
    ['done', 'closed', 'stop', 'full'].forEach(function (x) { document.getElementById(x).hidden = x !== kind; });
    var lb = document.getElementById('leadBox'); if (lb) lb.hidden = !!kind;   // 맨 위 강조 상자는 신청서를 쓰는 동안만
  }
  function end(kind, res) {
    var c = F[kind] || {}; if (typeof c === 'function') c = c(A, res || {}) || {};
    var note = typeof c.note === 'function' ? c.note(A, res || {}) : c.note;   // 끝 화면 맨 아래 작은 한 줄(예: 메일을 보냈어요)
    var s = document.getElementById(kind);
    s.innerHTML = '<h2>' + esc(call(c.title) || '') + '</h2>' +
      (c.html ? '<p>' + call(c.html) + '</p>' : '') + endButton(c.button) +
      (c.tail ? '<p>' + call(c.tail) + '</p>' : '') +
      (note ? '<p class="mail-note">' + note + '</p>' : '');
    showEnd(kind);
    if (kind === 'done' || kind === 'closed' || kind === 'full') clearDraft();   // 멈춤 화면은 남겨 둔다 — 「돌아가기」로 이어 쓴다
    window.scrollTo(0, 0);
  }
  /* 「처음으로」 — 답을 모두 비우고 1쪽부터. 링크의 유입경로는 다시 채운다 */
  function restart() {
    form.reset(); clearDraft();
    Array.prototype.forEach.call(app.querySelectorAll('.q.bad'), function (q) { q.classList.remove('bad'); });
    applyLink();
    FIELDS.forEach(readField);
    cur = 0; showEnd('');
    showPage();
  }
  /* 「돌아가기」 — 쓴 답은 그대로 두고 1쪽으로. keys 에 적은 칸만 비워 다시 고르게 한다 */
  function goBack(keys) {
    keys.forEach(function (k) {
      Array.prototype.forEach.call(app.querySelectorAll('[data-key="' + k + '"]'), function (el) {
        if (el.type === 'radio' || el.type === 'checkbox') el.checked = false; else el.value = '';
      });
      if (byKey[k]) readField(byKey[k]);
    });
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();   // 비운 칸에 초점 테두리가 남지 않게
    cur = 0; showEnd(''); saveDraft();
    showPage();
  }

  /* ── 쓰던 답 남기기 (keepDraft) ─────────────────────────────────────── */
  var DRAFT_KEY = 'bw_apply_' + (F.formId || 'form');
  function saveDraft() {
    if (!F.keepDraft || PREVIEW) return;
    var keep = {};   // 고른 사진은 남기지 않는다 — 새로고침하면 다시 고르셔야 한다(용량 때문)
    for (var k in A) if (!byKey[k] || byKey[k].type !== 'file') keep[k] = A[k];
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ A: keep, cur: cur })); } catch (x) {}
  }
  function clearDraft() { try { sessionStorage.removeItem(DRAFT_KEY); } catch (x) {} }
  function loadDraft() {
    if (!F.keepDraft || PREVIEW) return false;
    var d = null;
    try { d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null'); } catch (x) { return false; }
    if (!d || !d.A) return false;
    FIELDS.forEach(function (fd) {
      var v = d.A[fd.key];
      if (v == null || fd.type === 'info' || fd.type === 'file') return;
      Array.prototype.forEach.call(app.querySelectorAll('[data-key="' + fd.key + '"]'), function (el) {
        if (el.type === 'radio') el.checked = el.value === v;
        else if (el.type === 'checkbox') el.checked = fd.type === 'multi' ? (Object.prototype.toString.call(v) === '[object Array]' && v.indexOf(el.value) >= 0) : !!v;
        else el.value = v;
      });
    });
    cur = Math.max(0, Math.min(PAGES.length - 1, d.cur | 0));
    return true;
  }
  function closedNow() { return !!F.deadline && Date.now() > new Date(F.deadline).getTime(); }

  /* ── 결제 창으로 넘어간 신청 (payRedirect) ───────────────────────────
     넘어가기 직전에 keepDraft 와 다른 칸에 따로 적어 둔다. 결제 창에서 뒤로 오거나 창을 닫고 다시 들어오면
     신청서가 아니라 끝 화면(결제 버튼·메일 한 줄)을 보여 준다. 이 탭에서만, 12시간까지 */
  var PAID_KEY = 'bw_apply_paid_' + (F.formId || 'form');
  function savePaid(res) {
    try { sessionStorage.setItem(PAID_KEY, JSON.stringify({ A: A, res: { ok: true, id: res.id, mail: res.mail }, t: Date.now() })); } catch (x) {}
  }
  function loadPaid() {
    if (PREVIEW || !F.payRedirect) return null;
    var p = null;
    try { p = JSON.parse(sessionStorage.getItem(PAID_KEY) || 'null'); } catch (x) { return null; }
    return p && p.res && p.A && Date.now() - (p.t || 0) < 12 * 3600 * 1000 ? p : null;
  }
  function showPaid(p) { for (var k in p.A) A[k] = p.A[k]; leaving = false; sending = false; end('done', p.res); }

  /* ── 보내기 ─────────────────────────────────────────────────────────── */
  function agreed(k) { var fd = byKey[k]; return !!fd && visible(fd) && A[k] === true; }   // 숨은 동의 칸(예: 회원)은 체크가 남아 있어도 안 보낸다
  /* 동의 증거 — **화면에 떠 있던 문구를 그대로** 실어 보낸다. 설정에 따로 적게 하면 화면과 어긋난다.
     문구를 고치면 config 의 consentVersion 을 올린다. 나중에 「그때 뭐라고 쓰여 있었나」를 되읽을 수 있어야 한다 */
  function consentItems() {
    var out = [];
    FIELDS.forEach(function (fd) {
      if (fd.type !== 'consent' || !visible(fd)) return;
      var n = fd.notice, notice = !n ? ''
        : (Object.prototype.toString.call(n) === '[object Array]'
            ? n.map(function (r) { return r[0] + ': ' + r[1]; }).join(' / ')
            : String(n).replace(/<[^>]*>/g, ''));                 // 안내문에 든 태그는 걷어 내고 글자만
      out.push({ key: fd.key, agreed: A[fd.key] === true, label: call(fd.label) || '', notice: notice });
    });
    return out;
  }
  function send() {
    if (PREVIEW) {                                                // 미리보기 — 보내지 않는다
      var pr = { ok: true, id: F.previewId || 'PREVIEW', preview: true }, pto = F.payRedirect ? F.payRedirect(A, pr) : '';
      end('done', pr);
      if (pto) document.getElementById('done').insertAdjacentHTML('afterbegin',   // 결제 창으로 넘어가는 대신 넘어갈 주소만 보여 준다
        '<p class="preview-go">미리보기라 결제 창으로 넘어가지 않아요. 실제로는 바로 이 주소로 넘어가요.<br><code>' + esc(pto) + '</code></p>');
      return;
    }
    if (!F.endpoint) { setErr('신청 받기를 준비하고 있어요. 조금 뒤에 다시 와 주세요.'); return; }
    var answers = {};
    FIELDS.forEach(function (fd) {
      if (fd.type === 'info' || fd.type === 'consent' || fd.type === 'file' || fd.noSubmit || !visible(fd)) return;
      answers[fd.key] = A[fd.key];                                // 사진은 answers 가 아니라 files 로 간다 — 시트엔 서버가 드라이브 주소를 적는다
    });
    if (!byKey.src) answers.src = LINK.src;                    // 문항이 없으면 링크 값만 숨겨서 보낸다
    if (!byKey.ref && LINK.ref) answers.ref = LINK.ref;
    if (F.computed) { var extra = F.computed(A); for (var x in extra) answers[x] = extra[x]; }
    var body = {
      form: F.formId, answers: answers,
      consentPrivacy: agreed('privacy'), consentMarketing: agreed('marketing'),
      website: document.getElementById('website').value
    };
    var files = {}, anyFile = false;                              // 줄여 둔 사진을 본문에 같이 싣는다
    FIELDS.forEach(function (fd) {
      if (fd.type === 'file' && visible(fd) && FILES[fd.key]) { files[fd.key] = FILES[fd.key]; anyFile = true; }
    });
    if (anyFile) body.files = files;
    body.consent = { version: F.consentVersion || '', items: consentItems() };
    sending = true; go.disabled = true; go.textContent = call(F.sendingLabel) || '보내는 중…';
    // text/plain 으로 보내야 브라우저가 사전 확인(preflight) 없이 바로 보낸다 — 다이어리 백엔드와 같은 방식
    var payload = JSON.stringify(body);
    function post() {
      return fetch(F.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload })
        .then(function (r) { return r.json(); });
    }
    /* 이 답이 우리 POST 의 답이 아닐 수 있다 — doGet 핑({ok, ping})이 돌아왔거나, 결제 창으로 갈 신청인데 신청번호가 없다.
       (9/13 한결 카드 시험: 시트에는 적혔는데 브라우저에는 doGet 핑이 돌아와 ?ref= 없는 결제 버튼이 떴다.)
       그러면 같은 신청을 한 번 더 보낸다 — 60초 안 같은 휴대폰이면 서버가 새 줄 없이 첫 신청번호를 돌려준다.
       그래도 모르면 결제 버튼을 띄우지 않고 다시 누르게 한다. 결제 링크에는 늘 ?ref= 가 붙는다 */
    var needsId = !!(F.payRedirect && F.payRedirect(A, { id: 'x' }));
    function doubtful(j) { return !!(j && j.ok && (j.ping || (needsId && !j.id))); }
    post()
      .then(function (j) { return doubtful(j) ? post() : j; })
      .then(function (j) {
        if (doubtful(j)) throw new Error('noid');
        if (j && j.ok) {
          var to = F.payRedirect ? F.payRedirect(A, j) : '';
          if (to) {                                               // 카드 — 끝 화면 없이 같은 탭에서 바로 결제 창
            savePaid(j); clearDraft(); leaving = true;
            location.assign(to);
            return;
          }
          end('done', j); return;
        }
        if (j && j.error === 'full') { end(F.full ? 'full' : 'closed', j); return; }   // 정원이 다 찼다 — 화면이 준비돼 있으면 그쪽으로(정원 수도 넘긴다)
        if (j && j.error === 'closed') { end('closed'); return; }
        throw new Error((j && j.error) || 'fail');
      })
      .catch(function () { setErr('잠깐 연결이 불안정해요. 다시 눌러 주세요.'); })
      .then(function () { if (leaving) return; sending = false; go.disabled = false; goLabel(); });   // 넘어가는 중이면 버튼은 그대로(두 번 누름 방지)
  }

  function next() {
    if (sending) return;
    if (encoding > 0) { setErr('사진을 줄이는 중이에요. 잠깐만 기다려 주세요.'); return; }
    if (!PREVIEW && closedNow()) { end('closed'); return; }
    FIELDS.forEach(function (fd) { if (fd._page === cur) readField(fd); });
    if (!validatePage()) return;
    if (F.stopIf && F.stopIf(A)) { end('stop'); return; }
    if (cur < PAGES.length - 1) { cur++; saveDraft(); showPage(); return; }
    send();
  }

  /* ── 이벤트 ─────────────────────────────────────────────────────────── */
  function onChange(e) {
    var k = e.target.getAttribute('data-key'); if (!k) return;
    var fd = byKey[k];
    if (fd.type === 'file') { if (e.type === 'change') pickFile(fd, e.target); return; }   // 사진은 고른 뒤에 한 번만
    if (fd.type === 'tel') e.target.value = e.target.value.replace(/[^\d]/g, '').slice(0, 11);
    if (fd.upper && e.target.value !== e.target.value.toUpperCase()) e.target.value = e.target.value.toUpperCase();
    readField(fd);
    var q = e.target.closest('.q'); if (q) q.classList.remove('bad');
    if (fd.type === 'source') { var pk = app.querySelector('[data-picked="' + k + '"]'); if (pk) pk.style.display = 'none'; }
    refresh(); stepsRender(); goLabel(); saveDraft();
    if (F.stopIf && F.stopIf(A)) end('stop');                    // 고르는 순간 — 나머지 칸을 쓰기 전에 멈춤 화면으로
  }
  app.addEventListener('input', onChange);
  app.addEventListener('change', onChange);
  back.addEventListener('click', function () { if (cur > 0) { cur--; saveDraft(); showPage(); } });
  window.addEventListener('pageshow', function (e) {            // 결제 창에서 「뒤로」 — 브라우저가 떠나기 전 화면을 그대로 되살린 경우
    if (e.persisted && leaving) { var p = loadPaid(); if (p) showPaid(p); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); next(); });
  app.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('[data-restart]')) { restart(); return; }
    var rs = e.target.closest('[data-reshot]');                   // 「다시 고르기」 — 비우고 바로 고르는 창을 연다
    if (rs) {
      var rk = rs.getAttribute('data-reshot');
      clearFile(rk); refresh();
      var fi = app.querySelector('input[type="file"][data-key="' + rk + '"]'); if (fi) fi.click();
      return;
    }
    var bk = e.target.closest('[data-back]');
    if (bk) goBack((bk.getAttribute('data-back') || '').split(',').filter(function (x) { return x; }));
  });

  /* ── 링크에서 유입경로 ──────────────────────────────────────────────── */
  var raw = (qs.get('src') || qs.get('utm_source') || '').trim(), LINK = { src: '', ref: '' };
  if (/^ref_/i.test(raw)) { LINK.ref = raw.slice(4); raw = 'ref'; }
  if (SOURCES.some(function (s) { return s.code === raw.toLowerCase(); })) LINK.src = raw.toLowerCase();
  function applyLink() {
    if (byKey.src && LINK.src) {
      var r = app.querySelector('input[data-key="src"][value="' + LINK.src + '"]');
      if (r) r.checked = true;
      var hit = SOURCES.filter(function (s) { return s.code === LINK.src; })[0];
      var pk = app.querySelector('[data-picked="src"]');
      if (pk && hit) { pk.textContent = '「' + hit.label + '」에서 오셨군요 — 맞지 않으면 다시 골라 주세요'; pk.style.display = 'block'; }
    }
    if (byKey.ref && LINK.ref) { var re = app.querySelector('input[data-key="ref"]'); if (re) re.value = LINK.ref; }
  }
  applyLink();
  loadDraft();                                                  // 새로고침 전에 쓰던 답 (keepDraft 일 때만)
  var PAID = loadPaid();                                        // 결제 창으로 넘어갔다가 다시 들어온 신청 (payRedirect 일 때만)

  FIELDS.forEach(readField);
  if (JUMP) {
    /* 미리보기로 끝 화면 바로 보기 — ?preview=done&member=예 처럼 붙인 답을 그 화면에 넘긴다 */
    FIELDS.forEach(function (fd) { if (qs.has(fd.key)) A[fd.key] = qs.get(fd.key); });
    end(JUMP, { ok: true, id: F.previewId || 'PREVIEW', preview: true });
  } else if (!PREVIEW && closedNow()) end('closed');
  else if (PAID) showPaid(PAID);                                // 결제 창에서 돌아온 사람 — 끝 화면(결제 버튼)
  else if (F.stopIf && F.stopIf(A)) end('stop');                // 멈춤 화면에서 새로고침한 경우
  else showPage();

  window.__FORM_DEBUG = { A: A, next: next, end: end, refresh: refresh, restart: restart, goBack: goBack, draftKey: DRAFT_KEY, go: function (p) { cur = p; showPage(); } };   // 시험용
})();
