/* 멤버십 신규 가입 (계좌이체) — 2026-12-23 한결 · MacminiM4. 연장 신청서(renew/apply)를 바탕으로 만듦.
   대표 12/23 새벽 「우리 멤버십 신청도 같이 안내해야해」
   ▣ 값: 1년 24만 원(부가세 별도, 현금영수증이면 26만 4천 원) · 12/31(목)까지 신청 · 회원 기간 2027-12-31까지(결재 한결03-09 · 12-08 · 12-09)
   ▣ 금액·마감은 서버 FORMS.member2612 와 같게.
   ▣ 미리보기: ?preview=1 · ?preview=done · ?preview=closed */
var 신규 = { bank: '카카오뱅크', accountNo: '3333-17-0228060', holder: '이진규', fee: 240000, total: 264000, kakaoChannel: 'https://pf.kakao.com/_xmHxgNT' };
function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
function payRow(k, v, sp) {
  return '<span style="display:flex;gap:12px;text-align:left"><span style="flex:none;width:3em;white-space:nowrap;font-weight:400;color:var(--sub)' +
    (sp ? ';letter-spacing:1em' : '') + '">' + k + '</span><b style="font-size:inherit;font-weight:700">' + v + '</b></span>';
}
function payAmount(a) { return (a && a.receipt) ? 신규.total : 신규.fee; }
function payRows(a) {
  return payRow('은행', 신규.bank, true) + payRow('계좌', 신규.accountNo, true) + payRow('예금주', 신규.holder) +
    payRow('금액', won(payAmount(a)) + ((a && a.receipt) ? ' (현금영수증 포함)' : ''), true);
}
window.FORM = {
  formId: 'member2612',
  endpoint: 'https://script.google.com/macros/s/AKfycbxjd7-hFlao-hi2A-kB4Rg1OC1NbCBneBieqWA9lCkKUWk3c1Gv7D3hNlpKf6VloYnF/exec',
  previewId: 'MN2612-SAMPLE00',
  consentVersion: '2026-12-26.2',
  keepDraft: true,
  privacyUrl: 'https://apply.btns.kr/privacy/',
  deadline: '2026-12-31T23:59:00+09:00',
  accent: '#383839',
  eyebrow: '부트니스 멤버십',
  title: '2027 멤버십 신규 가입',
  heroLines: [
    '💳 회비 : <b>1년 24만 원</b> (부가세 별도)',
    '🗓️ 회원 기간 : <b>2027년 12월 31일까지</b>',
    '⏰ 신청 기간 : <b>12월 31일(목)까지</b>'
  ],
  /* 12/26 대표 「멤버십 신청서에 혜택내용이 전혀 반영되지 않았고」 — 카페 모집 글(결재 한결30-01) 혜택·금액과 같게 */
  banner: '<b>2027 멤버십 혜택 (360만 원 상당)</b>' + [
    ['📚', '매달 열리는 정기특강', '60만 원', '온라인 무료, 오프라인은 강의실 비용 1만 원만 (비회원은 한 번에 5만 원) · 2주 동안 다시보기'],
    ['🎙️', '매주 화요일 밤 10시 주간 브리핑', '100만 원', '1시간 넘게 부동산 시장과 정책, 사업 이야기 · 카페에서 다시보기'],
    ['🎬', '가입 전에 쌓인 주간 브리핑과 무료특강 다시보기', '60만 원', '가입하시면 한꺼번에 열립니다'],
    ['💬', '회원 전용 단톡방', '40만 원', '공부하다, 투자하다 막히는 것을 1년 내내 물어보실 수 있습니다'],
    ['🗣️', '1:1 상담', '100만 원', '한 달에 다섯 분 선착순 · 한 분당 약 3시간 · 추가 비용 없음'],
    ['🏷️', '모든 정규강의 10% 할인', '', '얼리버드 할인을 받으셔도 10% 더 할인'],
    ['🌱', '정규강의 론칭 전 시범강의 참여 기회', '', '저렴한 값에 먼저 들으실 수 있습니다'],
    ['🔒', '다른 곳에선 듣지 못하는 부트니스에서만 들을 수 있는 멤버십 전용 강의', '', '']
  ].map(function (r) {
    return '<span style="display:flex;gap:8px;margin-top:10px"><span style="flex:none">' + r[0] + '</span><span style="flex:1;min-width:0"><span style="display:flex;justify-content:space-between;gap:12px"><b>' + r[1] + '</b>' +
      (r[2] ? '<b style="flex:none">' + r[2] + '</b>' : '') + '</span>' + (r[3] ? '<span style="display:block;font-size:.92em">' + r[3] + '</span>' : '') + '</span></span>';
  }).join(''),
  pages: [{ title: '', fields: [
    { key: 'nick', type: 'text', label: '네이버 카페 닉네임을 적어 주세요.', hint: '카페에 아직 가입하지 않으셨다면 쓰실 닉네임을 적어 주세요.', required: true, maxlength: 40, err: '닉네임을 적어 주세요' },
    { key: 'name', type: 'text', label: '성함을 적어 주세요.', required: true, maxlength: 30, autocomplete: 'name', err: '성함을 적어 주세요' },
    { key: 'phone', type: 'tel', label: '휴대폰 번호를 적어 주세요.', hint: '숫자만 적어 주세요 (예: 01012345678)', required: true, autocomplete: 'tel' },
    { key: 'phone2', type: 'tel', label: '휴대폰 번호를 한 번 더 적어 주세요.', required: true, mustEqual: 'phone', noSubmit: true, err: '위에 적은 번호와 똑같이 적어 주세요' },
    { key: 'email', type: 'email', label: '이메일을 적어 주세요.', hint: '부트니스 강의실에 로그인할 때 쓰는 이메일입니다.', required: true, maxlength: 120, autocomplete: 'email', err: '이메일 주소를 다시 확인해 주세요' },
    { type: 'info', html: function (a) { return payRows(a); } },
    { key: 'receipt', type: 'ack', checkLabel: '예, 발급해 주세요', checkValue: '예', divider: true,
      label: '소득공제 혹은 지출증빙을 위해 현금영수증 발급을 원하실 경우 회비의 10%(부가세)를 추가 입금해 주세요.' },
    { key: 'receiptNo', type: 'text', label: '현금영수증 발급을 원하는 휴대폰 번호 또는 사업자 번호를 적어 주세요.', maxlength: 20,
      showIf: function (a) { return !!a.receipt; }, requiredIf: function (a) { return !!a.receipt; }, err: '현금영수증 받을 번호를 적어 주세요' },
    { key: 'depositAck', type: 'ack', checkLabel: '예, 확인했습니다', checkValue: '예', required: true, err: '확인하고 「예, 확인했습니다」를 눌러 주세요',
      label: '입금까지 마쳐야 가입 신청이 끝납니다. 확인하셨나요?' },
    { key: 'depositor', type: 'text', label: '입금자명이 앞서 적은 성함과 다르면 입금자명을 적어 주세요.', maxlength: 30 },
    { key: 'privacy', type: 'consent', question: '개인정보 수집·이용에 동의하십니까?', label: '동의합니다.', required: true, divider: true,
      err: '개인정보 수집·이용에 동의하셔야 신청하실 수 있습니다',
      notice: [['1. 목적 :', '멤버십 가입 접수, 회비 입금 확인, 회원 안내와 강의실 이용, 현금영수증 발급(원하시는 분만)'],
               ['2. 필수 항목 :', '닉네임, 성함, 휴대폰 번호, 이메일'],
               ['3. 선택 항목 :', '입금자명, 현금영수증 발급 번호 (적지 않으셔도 가입하실 수 있습니다)'],
               ['4. 보관 기간 :', '회원 기간이 끝난 뒤 1년간 보관한 뒤 파기합니다. 입금과 현금영수증 기록은 세법에 따라 5년간 보관합니다.'],
               ['5. 처리자 :', '부트니스 대표 및 스태프'],
               ['6. 동의 거부 :', '동의를 거부하실 수 있으며, 필수 항목에 동의하지 않으시면 가입 신청이 되지 않습니다.']] },
    /* 12/26 대표 「지난 멤버십 연장? 신규? 신청서 참고해서 성과? 를 익명으로 강의 자료로 쓸 수 있다는 내용 추가해줘」
       — 25년 상·하반기 정기회원 구글폼 문구 글자 그대로(12/26 대표 「기존대로 해달라니까」, 고쳐 쓰지 말 것). 시트엔 「동의문구원문」에 남는다 */
    { key: 'caseUse', type: 'consent', question: '[상담 및 질의 내용의 자료화]에 동의하시나요?', label: '네, 동의합니다.', required: true,
      err: '상담 및 질의 내용의 자료화에 동의하셔야 신청하실 수 있습니다',
      notice: '1. 1:1 상담 및 단톡방 혹은 주간브리핑에서 오갔던 상담 및 질의 내용들은 보다 질높은 강의자료 제작 및 효과적인 조언을 목적으로 한 사례로 제공될 수 있습니다.<br><br>' +
        '2. 개인정보 보호법에 따라 제 3자가 사례 제공 당사자를 특정할 수 없게 무기명으로 이용됩니다.<br>(ex : 수강생 중에 한 명이 전주에 A 아파트를 5천만원 투자금으로 투자했는데 1억 수익이 났다.)<br><br>' +
        '3. 수집된 자료 및 사례들은 부트니스에서 주최하는 강의 또는 부트니스와 함께하는 강사님들의 책자, 인터뷰 등에서 이용될 수 있습니다.<br><br>' +
        '※ 동의하지 않을 시 본 프로그램 참여가 불가합니다.' }
  ] }],
  computed: function (a) { return { amount: won(payAmount(a)), payMethod: '계좌' }; },
  submitLabel: '가입 신청하기',
  sendingLabel: '보내는 중…',
  done: function (a) {
    return { title: '가입 신청이 접수되었습니다',
      html: '<span class="paybox">' + payRows(a) + '</span>입금이 확인되면 멤버십 이용 안내를 카카오톡이나 문자로 보내 드립니다.<br>궁금한 점은 카카오채널로 문의해 주세요.',
      button: { label: '부트니스 카카오채널', href: 신규.kakaoChannel } };
  },
  closed: { title: '멤버십 신규 가입 신청이 마감되었습니다',
    html: '궁금한 점은 <a href="https://pf.kakao.com/_xmHxgNT" target="_blank" rel="noopener">부트니스 카카오채널</a>로 문의해 주세요.' }
};
