// ───────── 여기만 고치면 이름·모습·대사를 바꿀 수 있습니다 ─────────
export const HEROES = {
  hyeonju: {
    name: '현주', title: '현주 선생님', skill: '번개 처리', skillDesc: '돌진을 더 자주 쓸 수 있어요',
    look: { hair: 'bob', hairColor: 0x5a3423, top: 0xf2b134, inner: 0xffffff, bottom: 0x33476b },
    dashCooldown: 0.75, magnet: 1,
  },
  jihyeon: {
    name: '지현', title: '지현 선생님', skill: '꼼꼼 흡입', skillDesc: '멀리 있는 서류까지 빨아들여요',
    look: { hair: 'ponytail', hairColor: 0x231f2b, top: 0x5cb8e6, inner: 0xffffff, bottom: 0x4a4458 },
    dashCooldown: 1.15, magnet: 1.55,
  },
};

export const BOSSES = {
  vice: {
    name: '부처장', hour: 13,
    look: { hair: 'slick', hairColor: 0x1d1a20, top: 0x2b3f73, inner: 0xffffff, bottom: 0x22315a, tie: 0xe2a52b, brows: true },
    intro: '이거 처음부터 다시 써 오세요!',
    lines: ['수정 요청입니다!', '줄 간격이 다르네요?', '폰트 통일하세요!', '최종_진짜최종.hwp 어딨죠?'],
    beaten: '…수정할 게 없군요. 결재!',
  },
  chief: {
    name: '처장', hour: 16,
    look: { hair: 'side', hairColor: 0xb9bcc4, top: 0x4b3a3f, inner: 0xffffff, bottom: 0x3a2c31, tie: 0xc8352b, glasses: true },
    intro: '퇴근 전에 잠깐 회의합시다!',
    lines: ['잠깐이면 됩니다!', '내일 아침까지 부탁해요~', '저녁은 내가 살게요!', '회의 하나만 더!'],
    beaten: '허허, 오늘은 다들 일찍 가요. 결재!',
  },
};

export const LEVELS = {
  easy:   { label: '여유로운 금요일', time: 240, hp: 7, viceHp: 2, chiefHp: 3, spawn: 5.5, enemySpeed: 0.85 },
  normal: { label: '평범한 화요일',   time: 210, hp: 5, viceHp: 3, chiefHp: 4, spawn: 4.0, enemySpeed: 1 },
  hard:   { label: '학기 초 월요일',  time: 195, hp: 4, viceHp: 4, chiefHp: 5, spawn: 2.8, enemySpeed: 1.15 },
};

// 크기 단계가 오르는 데 필요한 누적 점수 (1→2, 2→3, …)
export const GROW = [30, 120, 340, 850, 1800, 3200, 5000];

export const COMBO_LINES = ['민원 처리 완료!', '비자 서류 통과!', '번역 공증 끝!', '출장비 정산 끝!', 'MOU 체결!', '수요조사 회신 완료!'];
