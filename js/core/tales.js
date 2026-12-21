// 行旅圖卷（第 10 輪）：每到一處新場景就多一張圖與一段故事，第一次讀完領靈玉（免費）。純函式，Node 可測。
// 圖在 img/tale_<id>.jpg（tools/gen_tales.py）；場景名稱沿用 i18n 的 th_<id>。
import { THEMES } from './rules.js';
import { getLang, LANGS } from './i18n.js';

export const TALE_JADE = 40;
export const STAGES_PER_LAND = 3;   // 和 rules.js 的 themeOf 一致：每 3 關換一個場景
export const TALES = [...THEMES, 'xmas'];   // xmas：聖誕限定，活動期間才能翻開（讀過的留著）

// [標題, 內文] × 繁中／简中／English／日本語
export const TEXT = {
  meadow: [
    ['提燈', '青丘的長明燈滅了。老狐仙把最後一點火苗收進紙燈籠，交給赤璃：「送回太初之庭，燈就會再亮。這火不怕風，只怕靜。你一停下，它就會熄。」\n赤璃沒有多問，提著燈跑了起來。'],
    ['提灯', '青丘的长明灯灭了。老狐仙把最后一点火苗收进纸灯笼，交给赤璃：「送回太初之庭，灯就会再亮。这火不怕风，只怕静。你一停下，它就会熄。」\n赤璃没有多问，提着灯跑了起来。'],
    ['The Lantern', 'The eternal lamp of Qingqiu had gone out. The old fox sage caught its last ember in a paper lantern and gave it to Chili. "Carry it to the Garden of Origin and the lamp will burn again. It has no fear of wind, only of stillness. Stop, and it dies."\nChili asked nothing more, took the lantern, and ran.'],
    ['提灯', '青丘の常夜灯が消えた。老いた狐仙は最後の火種を提灯に収め、赤璃に託した。「太初の庭へ届ければ、灯はまたともる。この火が恐れるのは風ではなく静けさだ。足を止めれば消えてしまう」\n赤璃は何も聞かず、提灯を手に走り出した。'],
  ],
  forest: [
    ['竹影', '竹林裡沒有路，只有一道道發光的門。羽弦坐在竹梢上說，門是從前的旅人留下的，選對了有人同行，選錯了就獨自上路。\n赤璃穿過第一道門，再回頭，身後已經跟著一群追著燈火的小狐靈。'],
    ['竹影', '竹林里没有路，只有一道道发光的门。羽弦坐在竹梢上说，门是从前的旅人留下的，选对了有人同行，选错了就独自上路。\n赤璃穿过第一道门，再回头，身后已经跟着一群追着灯火的小狐灵。'],
    ['Bamboo Shadows', 'There was no path through the bamboo, only gate after glowing gate. "Travelers left them long ago," Yuxian called down from the treetops. "Choose well and you gain company. Choose badly and you walk alone."\nChili ran through the first gate and looked back. A crowd of little fox spirits was following the light.'],
    ['竹の影', '竹林に道はなく、光る門だけが並んでいた。竹の梢に座る羽弦が言う。「昔の旅人が残した門だ。正しく選べば道連れができ、間違えれば独り旅になる」\n最初の門をくぐって振り返ると、灯りを追う小さな狐の霊たちがついて来ていた。'],
  ],
  snow: [
    ['雪徑', '雪原冷得連火苗都縮成一粒豆。霜華守在這裡，從不讓人帶火經過。\n那盞燈在風雪裡晃了很久，霜華看了很久，最後伸手替它擋住了風：「我不討厭火，只是太久沒見過了。」'],
    ['雪径', '雪原冷得连火苗都缩成一粒豆。霜华守在这里，从不让人带火经过。\n那盏灯在风雪里晃了很久，霜华看了很久，最后伸手替它挡住了风：「我不讨厌火，只是太久没见过了。」'],
    ['The Snow Path', 'On the snowfield the flame shrank to the size of a bean. Shuanghua guarded this place and let no one bring fire across it.\nThe lantern swayed in the blizzard for a long while, and for just as long Shuanghua watched. At last a hand reached out to shield it. "I never hated fire. I had only gone too long without seeing one."'],
    ['雪の小道', '雪原の寒さに、火は豆粒ほどに縮んだ。ここを守る霜華は、火を持つ者を決して通さない。\n吹雪に揺れる灯りを、霜華は長いあいだ見つめていた。やがて手を伸ばし、風をさえぎる。「火が嫌いなのではない。久しく見ていなかっただけだ」'],
  ],
  volcano: [
    ['借火', '山裡的火比燈裡的大上千倍，開口說願意分赤璃一些。赤璃搖頭：「借來的火燒得旺，卻不認得回青丘的路。」\n火山哈哈大笑，震得山石滾落，正好鋪成一條過河的路。'],
    ['借火', '山里的火比灯里的大上千倍，开口说愿意分赤璃一些。赤璃摇头：「借来的火烧得旺，却不认得回青丘的路。」\n火山哈哈大笑，震得山石滚落，正好铺成一条过河的路。'],
    ['Borrowed Fire', 'The fire in the mountain was a thousand times greater than the one in the lantern, and it offered to share. Chili shook their head. "Borrowed fire burns bright, but it does not know the way home to Qingqiu."\nThe volcano roared with laughter, and the rocks it shook loose fell into a path across the lava.'],
    ['借り火', '山の火は提灯の火の千倍も大きく、少し分けてやろうと言った。赤璃は首を振る。「借りた火はよく燃える。でも青丘への帰り道を知らない」\n火山は大笑いし、揺れて転げ落ちた岩が、溶岩の川を渡る道になった。'],
  ],
  sea: [
    ['潮信', '浪花每天送來一封沒寄出的信，都是從前的提燈人寫的。最後一封只有兩行：「我停下來看了一次日落，燈就滅了。我不後悔，但請你替我跑完。」\n赤璃把信摺好，收進燈籠底下。'],
    ['潮信', '浪花每天送来一封没寄出的信，都是从前的提灯人写的。最后一封只有两行：「我停下来看了一次日落，灯就灭了。我不后悔，但请你替我跑完。」\n赤璃把信折好，收进灯笼底下。'],
    ['Letters on the Tide', 'Each day the waves brought in a letter never sent, written by lantern bearers of the past. The last held only two lines: "I stopped once to watch the sunset, and my light went out. I regret nothing, but please finish the run for me."\nChili folded the letter and tucked it beneath the lantern.'],
    ['潮の便り', '波は毎日、出されなかった手紙を運んでくる。かつての灯の運び手たちが書いたものだ。最後の一通は二行だけ。「一度だけ立ち止まって夕日を見たら、灯が消えた。悔いはない。でも、どうか代わりに走り切ってほしい」\n赤璃は手紙をたたみ、提灯の底にしまった。'],
  ],
  moon: [
    ['少一顆星', '星闌在月橋上數星星，每次數到最後都少一顆，就在青丘的方向。赤璃舉起燈籠：「是不是這一顆？」\n星闌看了看燈，又看了看天，收起星圖，跟著跑了起來。'],
    ['少一颗星', '星阑在月桥上数星星，每次数到最后都少一颗，就在青丘的方向。赤璃举起灯笼：「是不是这一颗？」\n星阑看了看灯，又看了看天，收起星图，跟着跑了起来。'],
    ['The Missing Star', 'On the moon bridge Xinglan was counting stars, and every count came up one short, always in the direction of Qingqiu. Chili held up the lantern. "Could it be this one?"\nXinglan looked at the light, then at the sky, rolled up the star chart, and started running too.'],
    ['足りない星', '月の橋で星を数える星闌。何度数えても、青丘の方角の星がひとつ足りない。赤璃は提灯を掲げた。「もしかして、これ？」\n星闌は灯りを見て、空を見て、星図をしまうと、一緒に走り出した。'],
  ],
  desert: [
    ['沙中城', '流沙底下埋著一座沒有名字的城。金曜守著城門，說要等大家回來。赤璃問等了多久，金曜答不上來。\n燈光照上劍身，映出一條通往城外的路。金曜看了很久，第一次離開了城門。'],
    ['沙中城', '流沙底下埋着一座没有名字的城。金曜守着城门，说要等大家回来。赤璃问等了多久，金曜答不上来。\n灯光照上剑身，映出一条通往城外的路。金曜看了很久，第一次离开了城门。'],
    ['City in the Sand', 'A city with no name lay buried under the sands. Jinyao stood at its gate, waiting for everyone to come home. "How long has it been?" asked Chili. Jinyao could not say.\nLantern light slid along the blade and showed a road leading out. Jinyao looked at it for a long time, then left the gate for the very first time.'],
    ['砂の中の都', '流砂の下に、名もない都が眠っている。金曜は城門を守り、皆の帰りを待つという。どれくらい待ったのかと赤璃が聞いても、答えは出てこない。\n灯りが剣を照らし、外へ続く道を映した。金曜は長いこと見つめ、初めて城門を離れた。'],
  ],
  swamp: [
    ['雷聲', '雷澤的雷專找提燈的人。小狐靈嚇得擠成一團，卻沒有一隻跑開，反而圍成一圈，把燈籠護在中間。\n赤璃這才明白，牠們追的從來不只是光，而是一起跑的人。'],
    ['雷声', '雷泽的雷专找提灯的人。小狐灵吓得挤成一团，却没有一只跑开，反而围成一圈，把灯笼护在中间。\n赤璃这才明白，它们追的从来不只是光，而是一起跑的人。'],
    ['Thunder', 'In the marsh, lightning hunts for whoever carries a light. The little fox spirits huddled together in fright, yet not one of them fled. They formed a ring and kept the lantern safe in the middle.\nThen Chili understood. They had never been following only the light, but someone to run with.'],
    ['雷鳴', '雷沢の雷は、灯りを持つ者をねらって落ちる。狐の霊たちは震えて身を寄せ合ったが、一匹も逃げず、輪になって提灯を守った。\n赤璃はようやく気づいた。みんなが追っていたのは光だけではない。一緒に走る仲間だったのだ。'],
  ],
  kunlun: [
    ['補階', '崑崙的石階斷了一段，玄嶽每天搬一塊石頭去補，從不說累。赤璃沒有繞路，提著燈來來回回，和狐靈們一起搬。\n最後一塊石頭放下時，關了千年的山門自己開了。'],
    ['补阶', '昆仑的石阶断了一段，玄岳每天搬一块石头去补，从不说累。赤璃没有绕路，提着灯来来回回，和狐灵们一起搬。\n最后一块石头放下时，关了千年的山门自己开了。'],
    ['Mending the Stairs', 'Part of the Kunlun stairway had fallen away. Every day Xuanyue carried up one stone to mend it and never complained. Chili did not look for a way around, but ran back and forth, lantern in hand, hauling stones with the fox spirits.\nWhen the last one was set in place, a gate closed for a thousand years opened by itself.'],
    ['石段を継ぐ', '崑崙の石段は途中で崩れていた。玄嶽は毎日ひとつずつ石を運び、疲れたとは決して言わない。赤璃は回り道をせず、提灯を手に行ったり来たり、狐の霊たちと石を運んだ。\n最後の石を置いたとき、千年閉じていた山門がひとりでに開いた。'],
  ],
  sky: [
    ['雲上', '九天之上沒有夜晚，也沒有人需要燈。守門的仙鶴問：「這裡這麼亮，何必再跑？」\n緋櫻從花瓣裡探出頭，搶著替赤璃回答：「因為底下還是黑的呀。」'],
    ['云上', '九天之上没有夜晚，也没有人需要灯。守门的仙鹤问：「这里这么亮，何必再跑？」\n绯樱从花瓣里探出头，抢着替赤璃回答：「因为底下还是黑的呀。」'],
    ['Above the Clouds', 'In the Ninth Heaven there is no night, and no one needs a lamp. "It is so bright here," said the crane at the gate. "Why keep running?"\nFeiying popped out of a swirl of petals and answered before Chili could. "Because it is still dark down there!"'],
    ['雲の上', '九天に夜はなく、灯りを必要とする者もいない。門番の鶴がたずねた。「ここはこんなに明るい。なぜまだ走る？」\n花びらの中から緋桜が顔を出し、赤璃より先に答えた。「だって、下はまだ暗いもの」'],
  ],
  nether: [
    ['歸燈', '黃泉兩岸開滿紅花，河上漂著一盞盞熄滅的燈籠。朱綾把它們撈起來，記得每一位提燈人的名字。\n赤璃用自己的火把燈籠全部點亮。本以為火會越分越小，它卻比出發時還要大。'],
    ['归灯', '黄泉两岸开满红花，河上漂着一盏盏熄灭的灯笼。朱绫把它们捞起来，记得每一位提灯人的名字。\n赤璃用自己的火把灯笼全部点亮。本以为火会越分越小，它却比出发时还要大。'],
    ['Lanterns Return', 'Red flowers cover both banks of the Yellow Springs, and burnt-out lanterns drift on the water. Zhuling gathers them one by one and remembers the name of every bearer.\nChili lit them all from a single flame. It should have grown smaller with each one. Instead it burned larger than on the day the journey began.'],
    ['帰る灯', '黄泉の両岸には赤い花が咲き、川には消えた提灯がいくつも漂う。朱綾はそれをすくい上げ、運び手の名をひとり残らず覚えている。\n赤璃は自分の火で、すべての提灯をともした。分けるほど小さくなるはずの火は、旅立ちの日より大きくなっていた。'],
  ],
  origin: [
    ['燈亮', '赤璃把火苗放進太初之庭的石燈，光沿著來時的路，一處一處亮回青丘。老狐仙的聲音在風裡說：「燈亮了，不過夜晚還會再來。」\n赤璃笑了笑，提起燈籠，又跑了起來。'],
    ['灯亮', '赤璃把火苗放进太初之庭的石灯，光沿着来时的路，一处一处亮回青丘。老狐仙的声音在风里说：「灯亮了，不过夜晚还会再来。」\n赤璃笑了笑，提起灯笼，又跑了起来。'],
    ['The Lamp Is Lit', 'Chili set the flame inside the stone lamp of the Garden of Origin, and light ran back along the road, land after land, all the way to Qingqiu. The old sage spoke on the wind. "The lamp is lit. But night will come again."\nChili smiled, picked up the lantern, and began to run once more.'],
    ['灯ともる', '赤璃が太初の庭の石灯籠に火を移すと、光は来た道をたどり、ひとつまたひとつと青丘までともっていった。風の中で老狐仙の声がする。「灯はともった。だが、夜はまた来る」\n赤璃は笑って提灯を持ち上げ、また走り出した。'],
  ],
  xmas: [
    ['雪夜的禮物', '聖誕夜下起大雪，大家把燈籠掛上松樹，給還在趕路的旅人指路。\n天亮時，樹下多了八份禮物，誰都說不是自己放的。只有雪地上留著一排小小的腳印，通往每個人的門口。'],
    ['雪夜的礼物', '圣诞夜下起大雪，大家把灯笼挂上松树，给还在赶路的旅人指路。\n天亮时，树下多了八份礼物，谁都说不是自己放的。只有雪地上留着一排小小的脚印，通往每个人的门口。'],
    ['Gifts on a Snowy Night', 'Heavy snow fell on Christmas night, so everyone hung lanterns on the pine tree to guide travelers still on the road.\nBy morning eight gifts lay beneath it, and no one would admit to leaving them. There was only a line of tiny paw prints in the snow, leading to every door.'],
    ['雪夜の贈り物', '聖誕の夜、大雪が降った。みんなは松の木に提灯をつるし、まだ道を急ぐ旅人の目印にした。\n朝になると、木の下に贈り物が八つ。誰もが自分ではないと言う。雪の上には小さな足跡が一列、みんなの戸口へと続いていた。'],
  ],
};
/** 目前語言的 { title, body: [段落…] } */
export function taleText(id) {
  const row = TEXT[id][Math.max(0, LANGS.indexOf(getLang()))];
  return { title: row[0], body: row[1].split('\n') };
}
/** 走到第幾關翻開（聖誕限定是 0：看日期） */
export const taleStage = id => (id === 'xmas' ? 0 : THEMES.indexOf(id) * STAGES_PER_LAND + 1);
export const taleRead = (s, id) => s.tales.includes(id);
export const taleOpen = (s, id, xmas = false) => (id === 'xmas' ? xmas || taleRead(s, id) : s.level >= taleStage(id));
/** 要列出的圖卷：聖誕限定排最前面，活動外沒讀過就不列 */
export const taleList = (s, xmas = false) => (taleOpen(s, 'xmas', xmas) ? ['xmas', ...THEMES] : [...THEMES]);
export const taleNew = (s, xmas = false) => TALES.filter(id => taleOpen(s, id, xmas) && !taleRead(s, id)).length;
/** 主畫面掛軸顯示哪一張：最早還沒讀的；都讀過就放走到最遠的場景 */
export function taleCover(s, xmas = false) {
  const open = taleList(s, xmas).filter(id => taleOpen(s, id, xmas));
  return open.find(id => !taleRead(s, id)) || open[open.length - 1];
}
/** 讀一張：第一次給靈玉，回傳給了多少 */
export function readTale(s, id, xmas = false) {
  if (!TALES.includes(id) || !taleOpen(s, id, xmas) || taleRead(s, id)) return 0;
  s.tales = [...s.tales, id]; s.jade += TALE_JADE;
  return TALE_JADE;
}
export const normTales = v => (Array.isArray(v) ? TALES.filter(id => v.includes(id)) : []);
