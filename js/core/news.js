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
  {
    id: 2, date: '2026-12-20',
    title: { 'zh-Hant': '四位新狐仙與六處新場景', 'zh-Hans': '四位新狐仙与六处新场景', en: 'Four new heroes, six new lands', ja: '新たな狐仙 4 人と新ステージ 6 種' },
    body: {
      'zh-Hant': ['新狐仙：金曜（飛劍追擊，對首領 +25%）、玄嶽（岩刺打一整排，撞擊損失 −30%）、朱綾（鬼火彈射，整條路吸靈玉）、緋櫻（落英擺盪貫穿，開局一層護盾）。', '新場景：瀚海流沙、雷澤、崑崙墟、九天雲闕、幽冥黃泉、太初之庭，還有新的異獸與首領。', '每個場景都有自己的天氣：落花、飛雪、火星、流沙……'],
      'zh-Hans': ['新狐仙：金曜（飞剑追击，对首领 +25%）、玄岳（岩刺打一整排，撞击损失 −30%）、朱绫（鬼火弹射，整条路吸灵玉）、绯樱（落英摆荡贯穿，开局一层护盾）。', '新场景：瀚海流沙、雷泽、昆仑墟、九天云阙、幽冥黄泉、太初之庭，还有新的异兽与首领。', '每个场景都有自己的天气：落花、飞雪、火星、流沙……'],
      en: ['New heroes: Jinyao (homing swords, +25% vs bosses), Xuanyue (stone spikes hit a whole row, −30% bump losses), Zhuling (bouncing wisps, pulls in jade from across the road), Feiying (weaving petals that pierce, starts with a shield).', 'New lands: Shifting Sands, Thunder Marsh, Kunlun Ruins, Ninth Heaven, Netherworld and Garden of Origin, with new beasts and bosses.', 'Every land now has its own weather: petals, snow, embers, drifting sand…'],
      ja: ['新しい狐仙：金曜（追尾する飛剣、ボスへ +25%）、玄嶽（岩棘で横一列、衝突の被害 −30%）、朱綾（跳ねる鬼火、道じゅうの霊玉を吸い寄せる）、緋桜（舞う花びらが貫通、シールド 1 枚でスタート）。', '新ステージ：瀚海の流砂、雷沢、崑崙の墟、九天の雲闕、幽冥の黄泉、太初の庭。新しい異獣とボスも登場。', 'ステージごとに天気が付きました：花びら、雪、火の粉、流砂……'],
    },
  },
  {
    id: 3, date: '2026-12-20',
    title: { 'zh-Hant': '雪夜聖誕祭（12/20–12/26）', 'zh-Hans': '雪夜圣诞祭（12/20–12/26）', en: 'Snowy Yule Fest (Dec 20–26)', ja: '雪夜のクリスマス祭（12/20〜12/26）' },
    body: {
      'zh-Hant': ['12/20 到 12/26 限定：路上飄雪，路邊掛起紅燈籠、立起覆雪松樹，狐仙和分身都戴上聖誕帽。', '寶甕變成禮物盒，打開一樣送分身。', '活動期間每天在主畫面領一次聖誕紅包：靈玉 +200（免費）。', '設定的音樂、音效改成音量拉桿（0–100%）。', '大幅改善手機上的流暢度。'],
      'zh-Hans': ['12/20 到 12/26 限定：路上飘雪，路边挂起红灯笼、立起覆雪松树，狐仙和分身都戴上圣诞帽。', '宝瓮变成礼物盒，打开一样送分身。', '活动期间每天在主画面领一次圣诞红包：灵玉 +200（免费）。', '设置的音乐、音效改成音量滑杆（0–100%）。', '大幅改善手机上的流畅度。'],
      en: ['Dec 20–26 only: snow on the road, red lanterns and snowy pine trees along the way, and Santa hats for your heroes and their pack.', 'Treasure urns turn into gift boxes — they still give you extra foxes.', 'Claim a free holiday gift on the home screen once a day during the event: +200 jade.', 'Music and sound settings are now volume sliders (0–100%).', 'Much smoother on phones.'],
      ja: ['12/20〜12/26 限定：道に雪が舞い、赤い提灯と雪をかぶった松の木が並び、狐仙と分身がサンタ帽をかぶります。', '宝の甕がプレゼント箱に。開けると分身が増えるのは同じです。', '期間中は毎日 1 回、ホーム画面でクリスマスプレゼントを受け取れます：霊玉 +200（無料）。', '設定の音楽・効果音が音量スライダー（0〜100%）になりました。', 'スマホでの動作を大幅に軽量化しました。'],
    },
  },
  {
    id: 4, date: '2026-12-20',
    title: { 'zh-Hant': '聖誕祭加碼：異獸也戴上紅帽', 'zh-Hans': '圣诞祭加码：异兽也戴上红帽', en: 'Yule Fest extras: hats for the beasts too', ja: 'クリスマス祭の追加：異獣もサンタ帽' },
    body: {
      'zh-Hant': ['聖誕祭期間（到 12/26），路上的異獸和每關首領也戴上聖誕帽。', '結算畫面換上節慶裝扮：朱紅金框、兩盞福字燈籠。', '失敗時結算會寫出「這局撿到多少靈玉、失敗只能帶回一半」，不再像是少算。', '設定新增「意見回饋」，可以直接告訴我們問題或建議。', '局內畫面改用 WebGL 繪製，手機更順。', '修正網頁版的一些問題。'],
      'zh-Hans': ['圣诞祭期间（到 12/26），路上的异兽和每关首领也戴上圣诞帽。', '结算画面换上节庆装扮：朱红金框、两盏福字灯笼。', '失败时结算会写出「这局捡到多少灵玉、失败只能带回一半」，不再像是少算。', '设置新增「意见反馈」，可以直接告诉我们问题或建议。', '局内画面改用 WebGL 绘制，手机更顺。', '修正网页版的一些问题。'],
      en: ['During the Yule Fest (until Dec 26), the beasts on the road and every stage boss wear Santa hats too.', 'The results screen gets festive: a red-and-gold frame and two lucky lanterns.', 'On defeat, the results now show how much jade you picked up and that only half is kept — no more "missing" jade.', 'New in Settings: Feedback — tell us about bugs or ideas directly.', 'Stages are now drawn with WebGL for smoother play on phones.', 'Fixed a few web version issues.'],
      ja: ['クリスマス祭の期間中（12/26 まで）、道中の異獣と各ステージのボスもサンタ帽をかぶります。', 'リザルト画面がお祭り仕様に：朱と金の枠と「福」の提灯 2 つ。', '失敗時のリザルトに「拾った霊玉と、失敗時は半分だけ獲得」と表示するようにしました。', '設定に「ご意見」を追加。不具合や要望を直接送れます。', 'ステージの描画を WebGL にして、スマホでより滑らかになりました。', 'Web 版のいくつかの問題を修正しました。'],
    },
  },
  {
    id: 5, date: '2026-12-21',
    title: { 'zh-Hant': '武器覺醒＋聖誕福燈', 'zh-Hans': '武器觉醒＋圣诞福灯', en: 'Weapon Awakening + Yule lanterns', ja: '武器覚醒＋クリスマスの福灯' },
    body: {
      'zh-Hant': ['武器升到最高級（6 級）會「覺醒」：傷害再 +15%、多貫穿一隻，子彈變大發金光。', '聖誕祭期間（到 12/26），每關路上多三盞會飄的福燈，射破就掉靈玉（不擋路、不扣分身）。'],
      'zh-Hans': ['武器升到最高级（6 级）会「觉醒」：伤害再 +15%、多贯穿一只，子弹变大发金光。', '圣诞祭期间（到 12/26），每关路上多三盏会飘的福灯，射破就掉灵玉（不挡路、不扣分身）。'],
      en: ['Max out a weapon (Lv.6) to Awaken it: +15% damage, pierces one more target, and bigger golden shots.', 'During the Yule Fest (until Dec 26), three floating lucky lanterns appear in every stage — shoot them for jade (they never block you or cost foxes).'],
      ja: ['武器を最大レベル（Lv.6）にすると「覚醒」：ダメージさらに +15%、貫通 +1、弾が大きく金色に輝きます。', 'クリスマス祭の期間中（12/26 まで）、各ステージに浮かぶ福灯が 3 つ登場。撃ち破ると霊玉がもらえます（道をふさがず、分身も減りません）。'],
    },
  },
  {
    id: 6, date: '2026-12-21',
    title: { 'zh-Hant': '靈泉湧現・鳥居掛冬青', 'zh-Hans': '灵泉涌现・鸟居挂冬青', en: 'Spirit Springs & holly gates', ja: '霊泉の湧出・鳥居に柊' },
    body: {
      'zh-Hant': ['新玩法「靈泉」：第 3 關起，每關路上有三汪青玉靈泉，移到那條道走進去，分身立刻增加。', '雪夜聖誕祭：鳥居門頂積雪，正中掛上冬青金鈴（活動到 12/26）。', '公開網頁版用自動遊玩或快轉打完的局不再給靈玉與關卡進度。'],
      'zh-Hans': ['新玩法「灵泉」：第 3 关起，每关路上有三汪青玉灵泉，移到那条道走进去，分身立刻增加。', '雪夜圣诞祭：鸟居门顶积雪，正中挂上冬青金铃（活动到 12/26）。', '公开网页版用自动游玩或快转打完的局不再给灵玉与关卡进度。'],
      en: ['New: Spirit Springs. From stage 3, three jade-green springs appear on the road each stage. Steer into that lane to gain foxes instantly.', 'Yule Fest: the torii gates now carry snow and a holly-and-bell charm (until Dec 26).', 'On the public web version, runs finished with auto-play or fast-forward no longer give jade or stage progress.'],
      ja: ['新要素「霊泉」：ステージ 3 から、道に青玉色の霊泉が毎回 3 か所。その道に入ると分身がすぐ増えます。', '雪夜の聖誕祭：鳥居の上に雪、中央に柊と金の鈴（12/26 まで）。', '公開ウェブ版では、自動プレイや早送りで終えたプレイに霊玉とステージ進行が付かなくなりました。'],
    },
  },
  {
    id: 7, date: '2026-12-21',
    title: { 'zh-Hant': '首領新招式：連環雷與滾地妖珠', 'zh-Hans': '首领新招式：连环雷与滚地妖珠', en: 'New boss moves', ja: 'ボスの新技：連環雷と転がる妖珠' },
    body: {
      'zh-Hant': ['第 4 關起首領會用新招式。「連環雷」：三條道照順序落雷，最紅的那條先落，等它落完再換過去。', '「滾地妖珠」：妖珠沿著道滾過來，閃開，或集中火力擊碎拿靈玉。第 10 關起一次兩顆，第 13 關起兩招輪流用。', '雪夜聖誕祭期間（到 12/26），妖珠會變成綁著紅緞帶的大雪球。'],
      'zh-Hans': ['第 4 关起首领会用新招式。「连环雷」：三条道照顺序落雷，最红的那条先落，等它落完再换过去。', '「滚地妖珠」：妖珠沿着道滚过来，闪开，或集中火力击碎拿灵玉。第 10 关起一次两颗，第 13 关起两招轮流用。', '雪夜圣诞祭期间（到 12/26），妖珠会变成绑着红缎带的大雪球。'],
      en: ['Bosses learn new moves from stage 4. Chain Lightning: bolts hit the three lanes one after another. The reddest lane goes first, so wait for it to strike, then step in.', 'Rolling Orb: an orb rolls down a lane. Dodge it, or smash it with focused fire for jade. Two at once from stage 10; from stage 13 bosses alternate both moves.', 'During the Yule Fest (until Dec 26), orbs become giant snowballs wrapped in red ribbon.'],
      ja: ['ステージ 4 からボスが新技を使います。「連環雷」：3 本の道に順番に落雷。いちばん赤い道が先なので、落ちた後に移りましょう。', '「転がる妖珠」：道に沿って妖珠が転がってきます。避けるか、集中攻撃で砕いて霊玉を獲得。ステージ 10 からは 2 個同時、13 からは両方の技を交互に使います。', '雪夜の聖誕祭の期間中（12/26 まで）、妖珠は赤いリボンの大雪玉になります。'],
    },
  },
  {
    id: 8, date: '2026-12-21',
    title: { 'zh-Hant': '疾行錄：里程碑獎勵', 'zh-Hans': '疾行录：里程碑奖励', en: 'Fox Chronicle: milestone rewards', ja: '疾走録：目標達成の報酬' },
    body: {
      'zh-Hant': ['主畫面右上角多了「疾行錄」：十一項跨局里程碑，每項三階，達成就能領靈玉（免費）。', '通過的關卡、星數、擁有的狐仙會直接算進去；擊倒數、寶甕、靈泉等從這次更新後開始累積。', '雪夜聖誕祭期間（到 12/26）另有兩項限定：射破福燈、擊碎大雪球。'],
      'zh-Hans': ['主画面右上角多了「疾行录」：十一项跨局里程碑，每项三阶，达成就能领灵玉（免费）。', '通过的关卡、星数、拥有的狐仙会直接算进去；击倒数、宝瓮、灵泉等从这次更新后开始累积。', '雪夜圣诞祭期间（到 12/26）另有两项限定：射破福灯、击碎大雪球。'],
      en: ['New on the home screen (top right): the Fox Chronicle, with eleven long-term milestones of three tiers each. Reach them to claim free jade.', 'Stages cleared, stars and heroes you already have count right away. Beasts, urns, springs and the rest start counting from this update.', 'Two extra milestones during the Yule Fest (until Dec 26): pop lanterns and smash giant snowballs.'],
      ja: ['ホーム画面の右上に「疾走録」が登場。11 項目・各 3 段階の目標を達成すると霊玉がもらえます（無料）。', 'クリア済みステージ・星・狐仙はすぐに反映。撃破数・宝の甕・霊泉などは今回の更新後から数えます。', '雪夜の聖誕祭の期間中（12/26 まで）は限定目標が 2 つ：福灯を撃つ、大雪玉を砕く。'],
    },
  },
  {
    id: 9, date: '2026-12-21',
    title: { 'zh-Hant': '每日試煉與聖誕禮盒', 'zh-Hans': '每日试炼与圣诞礼盒', en: 'Daily Trial and Yule gift boxes', ja: '毎日の試練と聖誕の贈り物' },
    body: {
      'zh-Hant': ['主畫面多了「每日試煉」（第 3 關開放）：每天換一條賽道與一種規則，當天第一次通過領 150 靈玉，免費、不限次數挑戰。', '五種規則輪流：獸潮、疾風、泉湧、孤膽、寶庫，難度跟著你的進度。', '雪夜聖誕祭期間（到 12/26），試煉賽道上多了聖誕禮盒，打破加分身又得靈玉。', '疾行錄新增「日日精進」：累積通過每日試煉的天數。'],
      'zh-Hans': ['主画面多了「每日试炼」（第 3 关开放）：每天换一条赛道与一种规则，当天第一次通过领 150 灵玉，免费、不限次数挑战。', '五种规则轮流：兽潮、疾风、泉涌、孤胆、宝库，难度跟着你的进度。', '雪夜圣诞祭期间（到 12/26），试炼赛道上多了圣诞礼盒，打破加分身又得灵玉。', '疾行录新增「日日精进」：累积通过每日试炼的天数。'],
      en: ['New on the home screen: the Daily Trial (from stage 3). A new course and rule every day, with 150 free jade for your first clear. Try as often as you like.', 'Five rules take turns: Beast Tide, Gale Run, Spring Tide, Lone Fox and Treasure Road. The difficulty follows your progress.', 'During the Yule Fest (until Dec 26), trial courses also hold gift boxes that give extra foxes and jade.', 'New Chronicle milestone, Daily Devotion: counts the days you clear the trial.'],
      ja: ['ホーム画面に「毎日の試練」が登場（ステージ 3 で解放）。毎日コースとルールが変わり、その日の初クリアで霊玉 150（無料）。挑戦は何度でも。', 'ルールは 5 種類が日替わり：獣の大群、疾風、湧き泉、孤高、宝物庫。難しさは進み具合に合わせて変化。', '雪夜の聖誕祭の期間中（12/26 まで）は、試練のコースに贈り物の箱が登場。壊すと分身と霊玉が増えます。', '疾走録に「日々精進」を追加：毎日の試練をクリアした日数を数えます。'],
    },
  },
  {
    id: 10, date: '2026-12-22',
    title: { 'zh-Hant': '行旅圖卷與雪夜主畫面', 'zh-Hans': '行旅图卷与雪夜主画面', en: 'Journey Scroll and a snowy home screen', ja: '旅の絵巻と雪夜のホーム画面' },
    body: {
      'zh-Hant': ['主畫面右側多了「圖卷」：十二處場景各有一張圖與一段故事，說的是赤璃為什麼提著燈一路跑，路上又遇見了誰。', '每到一處新場景就翻開一張，已經走過的現在就能讀。第一次讀各得 40 靈玉，免費。', '聖誕限定圖卷「雪夜的禮物」：12/26 前翻開，之後會一直留著。', '雪夜聖誕祭期間，主畫面換上雪夜神社的背景。', '手機橫放時，主畫面按鈕不再超出畫面。'],
      'zh-Hans': ['主画面右侧多了「图卷」：十二处场景各有一张图与一段故事，说的是赤璃为什么提着灯一路跑，路上又遇见了谁。', '每到一处新场景就翻开一张，已经走过的现在就能读。第一次读各得 40 灵玉，免费。', '圣诞限定图卷「雪夜的礼物」：12/26 前翻开，之后会一直留着。', '雪夜圣诞祭期间，主画面换上雪夜神社的背景。', '手机横放时，主画面按钮不再超出画面。'],
      en: ['New on the home screen: Tales. Each of the twelve lands has a painting and a short story about why Chili runs with a lantern, and who joins along the way.', 'A tale opens whenever you reach a new land, and the lands you have already visited are ready to read. Your first read of each earns 40 free jade.', 'Yule special tale, "Gifts on a Snowy Night": open it by Dec 26 and it stays in your scroll for good.', 'During the Yule Fest, the home screen shows a shrine on a snowy night.', 'Home screen buttons no longer run off the screen when a phone is held sideways.'],
      ja: ['ホーム画面の右側に「絵巻」が登場。十二の土地それぞれに一枚の絵と短い物語があり、赤璃が提灯を手に走る理由と、道中の出会いが描かれます。', '新しい土地に着くたびに一枚増えます。すでに訪れた土地の分はすぐ読めます。初めて読むと 1 枚につき霊玉 40（無料）。', '聖誕限定の絵巻「雪夜の贈り物」：12/26 までに開けば、その後もずっと残ります。', '雪夜の聖誕祭の期間中、ホーム画面の背景が雪夜の神社に変わります。', 'スマホを横向きにしたとき、ホーム画面のボタンが画面外にはみ出す問題を修正しました。'],
    },
  },
  {
    id: 11, date: '2026-12-22',
    title: { 'zh-Hant': '首領第三招：喚妖群', 'zh-Hans': '首领第三招：唤妖群', en: 'New boss move: Minion Swarm', ja: 'ボスの新技：妖群召喚' },
    body: {
      'zh-Hant': ['首領學會第三招「喚妖群」：從身前喚出一排小妖朝隊伍走來，只留一條空道。', '鑽進空道就能閃過；射倒小妖也算擊殺、會掉靈玉。第 10 關起後面還跟著第二排，空道不在同一條。', '第 4 關起首領輪流使出連環雷、滾地妖珠與喚妖群。', '雪夜聖誕祭期間，被喚出的小妖也戴著紅帽，現身時捲起一陣雪。'],
      'zh-Hans': ['首领学会第三招「唤妖群」：从身前唤出一排小妖朝队伍走来，只留一条空道。', '钻进空道就能闪过；射倒小妖也算击杀、会掉灵玉。第 10 关起后面还跟着第二排，空道不在同一条。', '第 4 关起首领轮流使出连环雷、滚地妖珠与唤妖群。', '雪夜圣诞祭期间，被唤出的小妖也戴着红帽，现身时卷起一阵雪。'],
      en: ['Bosses learned a third move, Minion Swarm: a row of minions marches at your pack, leaving one lane open.', 'Slip into the open lane to dodge, or shoot them down for kills and jade. From stage 10 a second row follows, with its gap in a different lane.', 'From stage 4, bosses rotate between Chain Lightning, Rolling Orb and Minion Swarm.', 'During the Yule Fest, summoned minions wear red hats too and arrive in a swirl of snow.'],
      ja: ['ボスが三つ目の技「妖群召喚」を覚えました。小妖の列が隊列に向かって歩いてきます。空いている道は一本だけ。', '空いた道に入ればかわせます。小妖を倒せば撃破数と霊玉に。ステージ 10 からは二列目も続き、空きの道は別の場所です。', 'ステージ 4 から、ボスは連環雷・転がる妖珠・妖群召喚を順番に使います。', '雪夜の聖誕祭の期間中は、呼び出された小妖も赤い帽子をかぶり、雪を巻き上げて現れます。'],
    },
  },
  {
    id: 12, date: '2026-12-22',
    title: { 'zh-Hant': '每日試煉新規則：結界陣', 'zh-Hans': '每日试炼新规则：结界阵', en: 'New Daily Trial: Barrier Run', ja: '毎日の試練に新ルール：結界の道' },
    body: {
      'zh-Hant': ['每日試煉多了第六種規則「結界陣」：沿路多了人數結界，門檻較低、大獎多半是乘法，人不夠會被彈開。', '六種規則每天輪替一種。', '雪夜聖誕祭期間打倒首領，會灑出一陣禮物雨，祝你聖誕快樂！'],
      'zh-Hans': ['每日试炼多了第六种规则「结界阵」：沿路多了人数结界，门槛较低、大奖多半是乘法，人不够会被弹开。', '六种规则每天轮替一种。', '雪夜圣诞祭期间打倒首领，会洒出一阵礼物雨，祝你圣诞快乐！'],
      en: ['Daily Trials get a sixth rule, Barrier Run: squad barriers line the road with lower bars and mostly multiplier prizes — come up short and you bounce off.', 'The six rules rotate one per day.', 'During the Yule Fest, defeating a boss now sets off a shower of gifts. Merry Christmas!'],
      ja: ['毎日の試練に六つ目のルール「結界の道」：道に人数結界が並び、条件は低めで大当たりはたいてい掛け算。足りないと弾かれます。', '六つのルールが一日ずつ交代します。', '雪夜の聖誕祭の期間中は、ボスを倒すと贈り物が降り注ぎます。メリークリスマス！'],
    },
  },
  {
    id: 13, date: '2026-12-22',
    title: { 'zh-Hant': '首領新招：狐火旋風', 'zh-Hans': '首领新招：狐火旋风', en: 'New boss move: Foxfire Whirlwind', ja: 'ボスの新技：狐火の旋風' },
    body: {
      'zh-Hant': ['首領學會第四招「狐火旋風」：旋風從別條道捲過來，半路會橫移到你出招時站的那條道。地上的旋渦圈標出它要去哪裡，提早換道就能閃過。', '旋風射不破，只能躲。第 10 關起兩道旋風交叉換道，找第三條道站好。', '雪夜聖誕祭期間（到 12/26）變成紅緞帶風雪旋風。'],
      'zh-Hans': ['首领学会第四招「狐火旋风」：旋风从别条道卷过来，半路会横移到你出招时站的那条道。地上的旋涡圈标出它要去哪里，提早换道就能闪过。', '旋风射不破，只能躲。第 10 关起两道旋风交叉换道，找第三条道站好。', '雪夜圣诞祭期间（到 12/26）变成红缎带风雪旋风。'],
      en: ['Bosses learn a fourth move, Foxfire Whirlwind: it spins in from another lane, then swerves into the lane you were standing in when it was cast. A swirl on the ground marks where it is heading, so switch lanes early to dodge it.', 'Whirlwinds can\'t be shot down — only dodged. From stage 10, two whirlwinds cross lanes; stand in the third.', 'During the Yule Fest (until Dec 26) they become blizzard whirlwinds wrapped in red ribbon.'],
      ja: ['ボスが四つ目の技「狐火の旋風」を覚えました。旋風は別のレーンから迫り、途中で技を出した時にあなたがいたレーンへ横すべりします。地面の渦が行き先の目印。早めにレーンを変えればかわせます。', '旋風は撃ち落とせず、よけるしかありません。ステージ 10 からは二つの旋風がレーンを入れ替えるので、三つ目のレーンへ。', '雪夜の聖誕祭の期間中（12/26 まで）は赤いリボンの吹雪の旋風になります。'],
    },
  },
  {
    id: 14, date: '2026-12-23',
    title: { 'zh-Hant': '流泉與疾行錄「破風」', 'zh-Hans': '流泉与疾行录「破风」', en: 'Drifting Springs & a new feat', ja: '流泉と疾行録「破風」' },
    body: {
      'zh-Hant': ['第 8 關起，每關第二汪靈泉變成「流泉」：它會在三條道之間來回流動，頂上是金色光柱，身後留下水痕。看準它流到哪裡再走進去，分身比一般靈泉多。', '疾行錄新增「破風」：閃過首領的狐火旋風就記一次，三階都有靈玉可領。', '修正：電腦版按住方向鍵時切到別的視窗，回來後隊伍不會再自己一直往旁邊滑。', '雪夜聖誕祭到 12/26，記得每天領紅包！'],
      'zh-Hans': ['第 8 关起，每关第二汪灵泉变成「流泉」：它会在三条道之间来回流动，顶上是金色光柱，身后留下水痕。看准它流到哪里再走进去，分身比一般灵泉多。', '疾行录新增「破风」：闪过首领的狐火旋风就记一次，三阶都有灵玉可领。', '修正：电脑版按住方向键时切到别的窗口，回来后队伍不会再自己一直往旁边滑。', '雪夜圣诞祭到 12/26，记得每天领红包！'],
      en: ['From stage 8, the second spirit spring in each stage becomes a Drifting Spring: it glides back and forth across the three lanes under a golden beam, leaving ripples behind. Read where it is heading and step in — it gives more clones than a normal spring.', 'New feat, Gale Dancer: every boss whirlwind you dodge counts, with jade at all three tiers.', 'Fix: on PC, switching windows while holding an arrow key no longer leaves your squad sliding sideways when you come back.', 'The Yule Fest runs until Dec 26 — grab your daily holiday gift!'],
      ja: ['ステージ 8 から、各ステージ二つ目の霊泉が「流泉」に。三つのレーンを行き来し、金色の光の柱と水の跡が目印です。行き先を読んで入れば、普通の霊泉より多く分身が増えます。', '疾行録に「破風」を追加：ボスの狐火旋風をかわすたびに記録され、三段階すべてで霊玉がもらえます。', '修正：PC で矢印キーを押したまま別のウィンドウに切り替えても、戻った後に隊列が横へ滑り続けなくなりました。', '雪夜の聖誕祭は 12/26 まで。毎日のクリスマスプレゼントをお忘れなく！'],
    },
  },
  {
    id: 15, date: '2026-12-23',
    title: { 'zh-Hant': '狐耳雪人與疾行錄「逐流」', 'zh-Hans': '狐耳雪人与疾行录「逐流」', en: 'Fox-eared snowmen & a new feat', ja: '狐耳の雪だるまと疾行録「流れ追い」' },
    body: {
      'zh-Hant': ['雪夜聖誕祭期間，路上的岩石變成圍著朱紅圍巾、戴金鈴的狐耳雪人！擋路的方式和岩石一樣，撞上去會炸成一片雪花，還是要繞開喔。', '疾行錄新增「逐流」：第 8 關起接住流動的流泉就記一次，三階都有靈玉可領。', '平安夜快到了！聖誕祭到 12/26，記得每天領紅包。'],
      'zh-Hans': ['雪夜圣诞祭期间，路上的岩石变成围着朱红围巾、戴金铃的狐耳雪人！挡路的方式和岩石一样，撞上去会炸成一片雪花，还是要绕开哦。', '疾行录新增「逐流」：第 8 关起接住流动的流泉就记一次，三阶都有灵玉可领。', '平安夜快到了！圣诞祭到 12/26，记得每天领红包。'],
      en: ['During the Yule Fest, the rocks on the road turn into fox-eared snowmen with red scarves and golden bells! They block the way just like rocks and burst into snow if you run into one, so steer around them.', 'New feat, Stream Chaser: every Drifting Spring you catch (stage 8 and up) counts, with jade at all three tiers.', 'Christmas Eve is almost here! The Yule Fest runs until Dec 26 — grab your daily holiday gift.'],
      ja: ['雪夜の聖誕祭の間、道の岩が朱色のマフラーと金の鈴をつけた狐耳の雪だるまに！岩と同じく道をふさぎ、ぶつかると雪が舞い散ります。うまくよけましょう。', '疾行録に「流れ追い」を追加：ステージ 8 からの流れる流泉をつかまえるたびに記録され、三段階すべてで霊玉がもらえます。', 'もうすぐクリスマスイブ！聖誕祭は 12/26 まで。毎日のクリスマスプレゼントをお忘れなく。'],
    },
  },
  {
    id: 16, date: '2026-12-23',
    title: { 'zh-Hant': '機緣門與疾行錄「機緣」', 'zh-Hans': '机缘门与疾行录「机缘」', en: 'Fortune Gates & a new feat', ja: '機縁の門と疾行録「機縁」' },
    body: {
      'zh-Hant': ['第 6 關起，每關會有一道門藏起數字、只寫著「？」——這是機緣門（第 12 關起兩道）。走進去才揭曉：好的機緣比一般門更大（加法多六成、×2 變 ×3），壞的就和一般門一樣。旁邊一定有看得見的好門，想穩就走那邊。', '疾行錄新增「機緣」：在機緣門拿到好結果就記一次，三階都有靈玉可領。', '雪夜聖誕祭期間，機緣門包成綠色包裝紙、繫上紅金緞帶的禮物門。聖誕祭到 12/26，平安夜快樂！'],
      'zh-Hans': ['第 6 关起，每关会有一道门藏起数字、只写着「？」——这是机缘门（第 12 关起两道）。走进去才揭晓：好的机缘比一般门更大（加法多六成、×2 变 ×3），坏的就和一般门一样。旁边一定有看得见的好门，想稳就走那边。', '疾行录新增「机缘」：在机缘门拿到好结果就记一次，三阶都有灵玉可领。', '雪夜圣诞祭期间，机缘门包成绿色包装纸、系上红金缎带的礼物门。圣诞祭到 12/26，平安夜快乐！'],
      en: ['From stage 6, one gate per stage hides its number and only shows "?" — a Fortune Gate (two from stage 12). You find out when you walk through: good fortune beats a normal gate (+60% on add, ×2 becomes ×3), bad luck is the same as a normal gate. There is always a visible good gate beside it if you want to play safe.', 'New feat, Fortune Seeker: every good result from a Fortune Gate counts, with jade at all three tiers.', 'During the Yule Fest, Fortune Gates are wrapped in green paper with red-and-gold ribbons. The fest runs until Dec 26 — happy Christmas Eve!'],
      ja: ['ステージ 6 から、各ステージに数字を隠して「？」だけを掲げた門が一つ現れます——機縁の門です（ステージ 12 からは二つ）。くぐってみるまで分かりません：当たりは普通の門より大きく（足し算は 6 割増し、×2 は ×3 に）、はずれは普通の門と同じです。隣には必ず見える良い門があるので、堅実に行くならそちらへ。', '疾行録に「機縁」を追加：機縁の門で当たりを引くたびに記録され、三段階すべてで霊玉がもらえます。', '雪夜の聖誕祭の間、機縁の門は緑の包み紙に紅と金のリボンを掛けたプレゼントの門に。聖誕祭は 12/26 まで。メリークリスマスイブ！'],
    },
  },
  {
    id: 17, date: '2026-12-23',
    title: { 'zh-Hant': '聖誕夜金福燈與半掩門', 'zh-Hans': '圣诞夜金福灯与半掩门', en: 'Yule Eve lanterns & Half-veiled Gates', ja: '聖誕の夜の金の福灯と半開きの門' },
    body: {
      'zh-Hant': ['12/24、12/25 兩天是聖誕夜：每關中間那盞福燈變成金福燈，靈玉是平常的 3 倍；主畫面的燈籠也換成紅金交錯。', '第 12 關起，每關第二道機緣門變成半掩門：露出 ＋、×、−、÷ 符號，只藏住數字。看得到是好是壞，但到底多少還是要走進去才知道。', '聖誕祭到 12/26，祝大家聖誕快樂！'],
      'zh-Hans': ['12/24、12/25 两天是圣诞夜：每关中间那盏福灯变成金福灯，灵玉是平常的 3 倍；主画面的灯笼也换成红金交错。', '第 12 关起，每关第二道机缘门变成半掩门：露出 ＋、×、−、÷ 符号，只藏住数字。看得到是好是坏，但到底多少还是要走进去才知道。', '圣诞祭到 12/26，祝大家圣诞快乐！'],
      en: ['Dec 24 and 25 are Yule Eve: the middle lantern of every stage turns into a Golden Lantern worth 3× the jade, and the home-screen lanterns alternate red and gold.', 'From stage 12, the second Fortune Gate of each stage is Half-veiled: it shows its sign (+, ×, −, ÷) and hides only the number. You can tell good from bad, but how much is still a surprise.', 'The Yule Fest runs until Dec 26 — merry Christmas!'],
      ja: ['12/24・12/25 の二日間は聖誕の夜：各ステージの真ん中の福灯が金の福灯になり、霊玉がいつもの 3 倍に。ホーム画面の提灯も紅と金の交互になります。', 'ステージ 12 から、各ステージ二つ目の機縁の門が半開きの門に：＋・×・−・÷ の記号だけが見えて、数字は隠れたまま。当たりかはずれかは分かっても、いくつかはくぐってのお楽しみ。', '聖誕祭は 12/26 まで。メリークリスマス！'],
    },
  },
  {
    id: 18, date: '2026-12-24',
    title: { 'zh-Hant': '金睛精怪現身', 'zh-Hans': '金睛精怪现身', en: 'Golden-eyed Elites appear', ja: '金睛の精怪あらわる' },
    body: {
      'zh-Hant': ['第 7 關起，每關有兩隻異獸化成金睛精怪（第 15 關起三隻）：腳下踩著金色八卦符陣、身後一圈金光，血比較厚，打倒可以拿到一大把靈玉。', '聖誕祭期間符陣換成朱紅金邊、綴著冬青與紅果。', '疾行錄新增「降精」：打倒金睛精怪。', '聖誕祭到 12/26，聖誕夜金福燈 12/24、12/25 登場，祝大家聖誕快樂！'],
      'zh-Hans': ['第 7 关起，每关有两只异兽化成金睛精怪（第 15 关起三只）：脚下踩着金色八卦符阵、身后一圈金光，血比较厚，打倒可以拿到一大把灵玉。', '圣诞祭期间符阵换成朱红金边、缀着冬青与红果。', '疾行录新增「降精」：打倒金睛精怪。', '圣诞祭到 12/26，圣诞夜金福灯 12/24、12/25 登场，祝大家圣诞快乐！'],
      en: ['From stage 7, two beasts in every stage (three from stage 15) become Golden-eyed Elites: they stand on a golden trigram seal with a halo of light, take more hits, and drop a big handful of jade.', 'During the Yule Fest their seal turns crimson and gold, trimmed with holly and red berries.', 'New Chronicle entry "Elite Hunter": defeat Golden-eyed Elites.', 'The Yule Fest runs until Dec 26, with Golden Lanterns on Dec 24–25 — merry Christmas!'],
      ja: ['ステージ 7 から、各ステージ 2 体の異獣が金睛の精怪に（ステージ 15 からは 3 体）：足元に金の八卦の陣、背中に金の光をまとい、体力が高めですが、倒すと霊玉をたっぷり落とします。', 'クリスマス祭の間は陣が紅と金になり、ヒイラギと赤い実で飾られます。', '疾走録に「精怪退治」を追加：金睛の精怪を倒そう。', '聖誕祭は 12/26 まで、金の福灯は 12/24・12/25 に登場。メリークリスマス！'],
    },
  },
  {
    id: 19, date: '2026-12-24',
    title: { 'zh-Hant': '精怪領陣', 'zh-Hans': '精怪领阵', en: 'Elites lead the swarm', ja: '精怪が群れを率いる' },
    body: {
      'zh-Hant': ['第 10 關起，首領的「喚妖群」每一排小妖裡會有一隻金睛精怪領頭：金光符陣、血比較厚，射倒一樣拿精怪靈玉，也算進疾行錄「降精」。', '先集中火力打掉精怪，或從空道閃過去都可以。聖誕祭期間精怪小妖也戴著紅帽、踩著冬青符陣。', '平安夜快樂！聖誕祭到 12/26，金福燈 12/24、12/25 還在路上等你。'],
      'zh-Hans': ['第 10 关起，首领的「唤妖群」每一排小妖里会有一只金睛精怪领头：金光符阵、血比较厚，射倒一样拿精怪灵玉，也算进疾行录「降精」。', '先集中火力打掉精怪，或从空道闪过去都可以。圣诞祭期间精怪小妖也戴着红帽、踩着冬青符阵。', '平安夜快乐！圣诞祭到 12/26，金福灯 12/24、12/25 还在路上等你。'],
      en: ['From stage 10, every row of a boss\'s Minion Swarm is led by a Golden-eyed Elite: golden seal, tougher hide, and elite jade when you shoot it down. It counts toward the "Elite Hunter" chronicle too.', 'Focus fire on the elite, or slip through the empty lane. During the Yule Fest the elite minions wear Santa hats and stand on holly seals.', 'Happy Christmas Eve! The Yule Fest runs until Dec 26, and the Golden Lanterns are out on Dec 24–25.'],
      ja: ['ステージ 10 から、ボスの「妖群召喚」の各列に金睛の精怪が 1 体まじって群れを率います：金の陣、高めの体力。撃ち倒せば精怪の霊玉がもらえ、疾走録「精怪退治」にも数えられます。', '精怪に火力を集中するか、空いた道ですり抜けるか。クリスマス祭の間は精怪の小妖もサンタ帽をかぶり、ヒイラギの陣に立ちます。', 'ハッピー・クリスマスイブ！聖誕祭は 12/26 まで、金の福灯は 12/24・12/25 に登場中です。'],
    },
  },
  {
    id: 20, date: '2026-12-24',
    title: { 'zh-Hant': '金睛加持', 'zh-Hans': '金睛加持', en: 'Golden Eye blessing', ja: '金睛の加護' },
    body: {
      'zh-Hant': ['打倒金睛精怪會得到「金睛加持」：6 秒內火力 +30%，隊伍腳下亮起符陣、子彈帶金光，畫面右下角會倒數。加持期間再打倒一隻就重新計時。', '首領喚來的精怪小妖也算——先打掉領陣的精怪，再趁加持猛攻首領。聖誕祭期間腳下是朱紅冬青符陣。', '修正：首領的小妖或妖珠被打倒一隻後，排在後面的那隻有時打不到、也撞不到。'],
      'zh-Hans': ['打倒金睛精怪会得到「金睛加持」：6 秒内火力 +30%，队伍脚下亮起符阵、子弹带金光，画面右下角会倒数。加持期间再打倒一只就重新计时。', '首领唤来的精怪小妖也算——先打掉领阵的精怪，再趁加持猛攻首领。圣诞祭期间脚下是朱红冬青符阵。', '修正：首领的小妖或妖珠被打倒一只后，排在后面的那只有时打不到、也撞不到。'],
      en: ['Defeating a Golden-eyed Elite now grants the Golden Eye blessing: +30% firepower for 6 seconds. A seal glows under your pack, your shots turn golden, and a timer counts down at the bottom right. Defeat another elite to reset the timer.', 'Elite minions summoned by bosses count too — take out the leader first, then use the blessing to burn the boss down. During the Yule Fest the seal is the red holly one.', 'Fixed: after one boss minion or demon orb was shot down, the one behind it sometimes could not be hit and passed through your pack.'],
      ja: ['金睛の精怪を倒すと「金睛の加護」を獲得：6 秒間、火力 +30%。足元に陣が光り、弾が金色に輝き、画面右下で残り時間をカウントします。加護中にもう 1 体倒すと時間がリセットされます。', 'ボスが呼び出す精怪の小妖も対象です。先に群れを率いる精怪を倒し、加護のあるうちにボスへ集中攻撃しましょう。クリスマス祭の間はヒイラギの赤い陣になります。', '修正：ボスの小妖や妖珠を 1 体倒すと、その後ろの 1 体に弾が当たらず、ぶつかりもしないことがある問題。'],
    },
  },
  {
    id: 21, date: '2026-12-24',
    title: { 'zh-Hant': '測試回饋修正', 'zh-Hans': '测试反馈修正', en: 'Tester feedback fixes', ja: 'テスター報告の修正' },
    body: {
      'zh-Hant': ['武器門如果和手上的武器相同，現在改成「武器 +1」（門上也這樣寫），不再白走一趟。',
        '同一個瀏覽器開兩個分頁時，舊分頁不會再用舊進度蓋掉新進度：另一個分頁存檔後，這邊會馬上換成最新的靈玉、關卡與角色。',
        '打贏或全滅後、結算出現前按 Esc，不會再把結算視窗關掉。電腦上主畫面的面板（強化、角色、疾行錄、圖卷、設定……）可以按 Esc 關閉。',
        '遊戲開著跨過午夜時，雪夜聖誕祭與聖誕夜金福燈會照當下日期自動開關，不用重新整理。',
        '疾行錄新增「金睛之威」：累積發動金睛加持可領靈玉。'],
      'zh-Hans': ['武器门如果和手上的武器相同，现在改成「武器 +1」（门上也这样写），不再白走一趟。',
        '同一个浏览器开两个标签页时，旧标签页不会再用旧进度盖掉新进度：另一个标签页存档后，这边会马上换成最新的灵玉、关卡与角色。',
        '打赢或全灭后、结算出现前按 Esc，不会再把结算窗口关掉。电脑上主画面的面板（强化、角色、疾行录、图卷、设置……）可以按 Esc 关闭。',
        '游戏开着跨过午夜时，雪夜圣诞祭与圣诞夜金福灯会照当下日期自动开关，不用刷新。',
        '疾行录新增「金睛之威」：累计发动金睛加持可领灵玉。'],
      en: ['A weapon gate showing the weapon you already hold now gives Weapon +1 (and says so on the gate) instead of doing nothing.',
        'With the game open in two tabs of the same browser, an older tab no longer overwrites newer progress: when another tab saves, this one switches to the latest jade, stage and heroes right away.',
        'Pressing Esc after a win or wipe-out, just before the results appear, no longer closes the results panel. On PC, home-screen panels (Upgrades, Heroes, Chronicle, Tales, Settings…) can be closed with Esc.',
        'If the game stays open past midnight, the Snowy Yule Fest and the Yule Eve Golden Lantern now turn on or off by the current date without a reload.',
        'New Chronicle milestone "Golden Fury": trigger the Golden Eye blessing to claim jade.'],
      ja: ['手持ちと同じ武器の武器門は「武器 +1」になりました（門にもそう表示されます）。何も起きないことはもうありません。',
        '同じブラウザーで 2 つのタブを開いているとき、古いタブが新しい進行状況を上書きしなくなりました。別のタブで保存されると、こちらもすぐ最新の霊玉・ステージ・キャラに切り替わります。',
        '勝利または全滅のあと、リザルトが出る前に Esc を押しても、リザルト画面が閉じなくなりました。PC ではホーム画面のパネル（強化、キャラ、疾走録、絵巻、設定など）を Esc で閉じられます。',
        'ゲームを開いたまま日付が変わっても、雪夜の聖誕祭と聖夜の金福灯が現在の日付に合わせて自動で切り替わります（再読み込み不要）。',
        '疾走録に「金睛の威」を追加：金睛の加護を発動して霊玉を受け取れます。'],
    },
  },
];
export const latestNewsId = () => NEWS.reduce((m, n) => Math.max(m, n.id), 0);
export const unseenNews = seen => NEWS.filter(n => n.id > (seen || 0)).sort((a, b) => b.id - a.id);
