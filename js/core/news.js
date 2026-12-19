// 更新公告：每次發佈 id +1，四種語言都要寫。看過的最大 id 存在存檔的 newsSeen。
export const NEWS = [
  {
    id: 1, date: '2026-12-19',
    title: { 'zh-Hant': '仙狐疾行 開張', 'zh-Hans': '仙狐疾行 开张', en: 'Fox Rush is here', ja: '仙狐疾走 スタート' },
    body: {
      'zh-Hant': ['角色自動往前跑，左右移動挑門：加、減、乘、除，還有武器門與人數門檻。', '四位狐仙、四種武器、六種場景，每關最後有首領。', '靈玉可以強化起始分身、火力與收益。'],
      'zh-Hans': ['角色自动往前跑，左右移动挑门：加、减、乘、除，还有武器门与人数门槛。', '四位狐仙、四种武器、六种场景，每关最后有首领。', '灵玉可以强化起始分身、火力与收益。'],
      en: ['Your pack runs by itself. Steer left and right to pick gates: add, subtract, multiply, divide, plus weapon gates and headcount gates.', 'Four fox heroes, four weapons, six landscapes, and a boss at the end of every stage.', 'Spend jade on starting foxes, firepower and income.'],
      ja: ['キャラは自動で前進。左右に動いて門を選ぼう：足し算・引き算・掛け算・割り算、さらに武器の門と人数制限の門。', '狐仙 4 人、武器 4 種、ステージ 6 種。各ステージの最後にボスが登場。', '霊玉で初期分身・火力・収入を強化できます。'],
    },
  },
];
export const latestNewsId = () => NEWS.reduce((m, n) => Math.max(m, n.id), 0);
export const unseenNews = seen => NEWS.filter(n => n.id > (seen || 0)).sort((a, b) => b.id - a.id);
