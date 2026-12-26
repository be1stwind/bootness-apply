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
  consentVersion: '2026-12-26.1',
  keepDraft: true,
  privacyUrl: 'https://apply.btns.kr/privacy/',
  deadline: '2026-12-31T23:59:00+09:00',
  accent: '#383839',
  eyebrow: '부트니스 멤버십',
  title: '2027 멤버십 신규 가입',
  heroLines: [
    '💳 회비 : <b>1년 24만 원</b> (부가세 별도)',
    '🗓️ 회원 기간 : <b>2027년 12월 31일까지</b>',
    '⏰ 신청 기간 : <b>12월 31일(목)까지</b>',
    '📚 매달 정기특강 : 온라인 무료 · 오프라인 1만 원',
    '🎙️ 주간 브리핑',
    '🗣️ 1:1 상담 : 한 달 다섯 분 · 선착순 · 무료',
    '🏷️ 정규강의 멤버십가'
  ],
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
       — 25년 상·하반기 정기회원 구글폼 「상담 및 질의 내용의 자료화」 문구를 옮김. 시트엔 「동의문구원문」에 남는다 */
    { key: 'caseUse', type: 'consent', question: '상담 및 질의 내용의 자료화에 동의하십니까?', label: '동의합니다.', required: true,
      err: '상담 및 질의 내용의 자료화에 동의하셔야 신청하실 수 있습니다',
      notice: [['1. 내용 :', '1:1 상담, 단톡방, 주간 브리핑에서 오간 상담·질의 내용과 성과는 더 좋은 강의 자료를 만들고 효과적인 조언을 드리기 위한 사례로 쓰일 수 있습니다.'],
               ['2. 익명 :', '누구의 사례인지 다른 사람이 알 수 없게 익명으로 씁니다. (예: 회원 중 한 분이 전주에 A 아파트를 5천만 원으로 투자해 1억 원 수익이 났다.)'],
               ['3. 쓰는 곳 :', '부트니스가 여는 강의와 부트니스와 함께하는 강사님들의 책자, 인터뷰 등'],
               ['4. 동의 거부 :', '동의하지 않으시면 멤버십에 가입하실 수 없습니다.']] }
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
