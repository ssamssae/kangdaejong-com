// Public introductions live on the company site. Transactions retain the
// existing service origin, payment callbacks and browser-saved order records.
export const paidServices = [
  {
    slug:'cheotireum', name:'첫이름', kicker:'아기 이름 짓기',
    description:'아기 이름의 소리와 뜻을 살펴 가족이 함께 고르는 작명 리포트예요.',
    details:['이름 후보와 한자 뜻풀이를 한 부의 작명서로 확인해요.','사주·오행·획수 비교와 이름의 발음·영문 표기를 함께 살펴봐요.','결과를 PDF로 저장해 가족과 함께 볼 수 있어요.'],
    action:'무료로 오행 미리보기', start:'https://cheotireum.kangdaejong.com/?src=kdj-service#/form',
    sample:'https://cheotireum.kangdaejong.com/sample-report?src=kdj-service-sample', sampleLabel:'작명서 샘플 보기',
    notice:'부족한 오행을 무료로 먼저 살펴보고, 작명서(1,000원)의 제공 내용을 확인한 뒤 결제할 수 있어요.',
    saved:'이미 받은 작명서는 기존 결과 링크에서 확인해 주세요.',
    policies:[['이용약관','terms.html'],['개인정보처리방침','privacy.html'],['환불정책','refund.html']],
  },
  {
    // T-261129-035: 2026-11-29 신규 이용·결제 종료. 주소 /sangho/ 는 종료 안내로 남기고 결제로 가는 단추는 두지 않는다.
    slug:'sangho', name:'한장상호', kicker:'가게 이름 짓기',
    description:'가게를 처음 여는 사람을 위한 상호 제안 서비스였어요. 지금은 신규 이용과 결제를 받지 않아요.',
    retired:{
      date:'2026-11-29', title:'서비스 종료',
      notice:'2026년 11월 29일에 신규 이용과 결제를 종료했어요. 기존 주문 결과는 받으신 결과 링크에서 계속 볼 수 있어요.',
      link:'https://kangdaejong.com/work/products/#retired-products', linkLabel:'제공 종료 안내 보기',
    },
    saved:'이미 결제하신 주문은 받으신 결과 링크와 결과 메일에서 확인해 주세요.',
    policies:[],
  },
  {
    slug:'tojeong', name:'2027 신년 토정비결', kicker:'올해 운세',
    description:'전통 토정비결에서 영감을 받은 AI 연간 운세예요. 한 해의 총운과 열두 달의 흐름을 읽어보세요.',
    details:['한 해의 총운과 분야별 흐름을 읽어요.','열두 달의 이야기를 차례로 살펴봐요.','먼저 공개 예시에서 풀이의 구성을 확인할 수 있어요.'],
    action:'입력 화면 열기', start:'https://tojeong.kangdaejong.com/#start',
    sample:'https://tojeong.kangdaejong.com/example', sampleLabel:'풀이 예시 보기',
    notice:'토스 앱 미니앱 「2027 신년 토정비결」에서 1년 풀이를 990원에 판매 중이에요.',
    noticeLink:{href:'https://tossminiapp.com/s/3E7LbGzi', label:'토스 앱에서 열기'},
    tossApp:{
      title:'토스 앱에서는 지금 볼 수 있어요',
      description:'토스 앱 안의 미니앱 「2027 신년 토정비결」에서 내 띠를 누르면 2027년 한 줄 운세를 무료로 봐요. 생일을 넣는 1년 풀이는 990원이에요.',
      action:'토스 앱에서 열기',
      href:'intoss://cheonwon-tojeong',
      qr:'/qr/cheonwon-tojeong.svg',
      qrAlt:'토스 앱에서 2027 신년 토정비결을 여는 QR',
      qrNote:'휴대폰 카메라로 찍으면 토스 앱에서 열려요',
      disclaimer:'풀이 글은 생성형 AI가 써요. 전통 토정비결에서 영감을 받은 재미·참고용 글이고, 실제 괘 계산이나 사주 분석은 아니에요.',
    },
    saved:'기존 풀이를 보려면 주문할 때 사용한 브라우저에서 내 풀이를 열어 주세요.',
    history:'https://tojeong.kangdaejong.com/readings', historyLabel:'내 풀이 열기',
    policies:[['이용약관','terms'],['개인정보처리방침','privacy'],['취소·환불 안내','refund']],
  },
];
