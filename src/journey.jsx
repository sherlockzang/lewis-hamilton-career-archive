import { useState } from 'react';
import { ArrowRight, Award, Compass, Flame, HeartCrack, Milestone, ShieldAlert, Trophy } from 'lucide-react';
import { byRace, player, races, reviewed, snapshot, teams, wins } from './archive.js';
import { gpLabel, pointsLabel, posDisplay, useLocale } from './locale.jsx';
import { racePath } from './model.js';
import { Link, useRoute } from './router.jsx';
import { NextLink, Section, SourceNote, Team } from './ui.jsx';
import './journey.css';

function ageAt(iso) {
  const parts = iso.split('-').map(Number);
  const y = parts[0];
  const m = parts[1] || 1;
  const d = parts[2] || 7;
  let age = y - 1985;
  if (m < 1 || (m === 1 && d < 7)) age -= 1;
  return Math.max(0, age);
}

const JOURNEY_CHAPTERS = [
  {
    id: 'ch-roots',
    num: '01',
    short: ['Stevenage & GP2', '起点与青训'],
    span: '1985 — 2006',
    era: 'mclaren',
    title: ['Stevenage, #44 Karting & McLaren’s Ten-Year Pact', '斯蒂夫尼奇起点、#44 号卡丁车与迈凯伦十年之约'],
    intro: [
      'Before Formula One, Anthony Hamilton worked multiple jobs so young Lewis could race a second-hand kart numbered 44 — leading a ten-year-old boy to walk up to McLaren boss Ron Dennis at the 1995 Autosport Awards.',
      '在进入 F1 围场前，父亲安东尼·汉密尔顿曾同时打几份工，才供得起小刘易斯驾驶那辆车牌来自自家轿车的「44 号」卡丁车；也正是这份背水一战的坚持，促成了 10 岁少年在颁奖台前主动敲开罗恩·丹尼斯之门的佳话。'
    ],
    nodes: [
      {
        id: 'born-1985', date: '1985-01-07', age: 0, kind: 'origin', team: null,
        title: ['Born in Stevenage, Hertfordshire', '生于英国赫特福德郡斯蒂夫尼奇'],
        text: [
          'Lewis Carl Davidson Hamilton is born on 7 January 1985 in Stevenage, named by his parents Carmen and Anthony in tribute to Olympic sprinter Carl Lewis.',
          '1985 年 1 月 7 日生于英格兰斯蒂夫尼奇。母亲卡门与父亲安东尼以奥运短跑名将卡尔·刘易斯（Carl Lewis）之名，为他取名刘易斯·卡尔·戴维森·汉密尔顿。'
        ],
        sources: ['wikiHamilton']
      },
      {
        id: 'kart-44-1993', date: '1993', age: 8, kind: 'origin', team: null,
        title: ['Father Anthony works multiple jobs; #44 hits the track', '父亲打多份工筹款，「44 号」驶上卡丁赛道'],
        text: [
          'After an initial radio-controlled car sparked his coordination at age five and a go-kart followed at six/eight, Anthony Hamilton works extra shifts across IT contracting and odd jobs to fund weekend racing. Lewis picks car number 44 from the registration plate of his dad’s Vauxhall Cavalier (F44).',
          '5 岁玩遥控车便展露惊人空间感，8 岁正式参加卡丁车竞赛。面对高昂参赛费用，父亲安东尼咬牙兼职多份工作、在拖车旁手把手修车；小汉密尔顿则顺手将父亲二手沃克斯豪尔轿车车牌「F44」中的「44」选作赛车编号——这个数字一直伴随他至今。'
        ],
        sources: ['wikiHamilton', 'f1Driver']
      },
      {
        id: 'dennis-1995', date: '1995-12', age: 10, kind: 'turn', team: null,
        tag: ['Age 10 promise', '10 岁立约'],
        title: ['Meets McLaren boss Ron Dennis at the Autosport Awards', 'Autosport 颁奖夜：10 岁少年直面罗恩·丹尼斯'],
        text: [
          'Crowned the youngest winner of the British Cadet Karting Championship at ten, Hamilton approaches McLaren team principal Ron Dennis in an oversized tuxedo: “Hi, I’m Lewis Hamilton. I won the British Championship and one day I want to be racing your cars.” Dennis signs his autograph book: “Phone me in nine years, we’ll sort something out then.”',
          '10 岁成为史上最年轻英国青少年组卡丁冠军后，身着稍大一号礼服的汉密尔顿独自走向迈凯伦掌门人罗恩·丹尼斯自我介绍：「总有一天我会为您效力。」丹尼斯在签名簿留下回信：「九年后给我打电话。」'
        ],
        quote: ['“Hi, I’m Lewis Hamilton... one day I want to be racing your cars.” — Age 10, 1995 Autosport Awards', '「总有一天我会驾驶您的赛车。」——10 岁的汉密尔顿，1995 年 Autosport 晚宴'],
        sources: ['wikiHamilton']
      },
      {
        id: 'mclaren-academy-1998', date: '1998', age: 13, kind: 'turn', team: 'mclaren',
        title: ['Ron Dennis calls early — signs McLaren programme at 13', '无需等到九年：13 岁正式签约迈凯伦青训'],
        text: [
          'Barely three years later, Dennis picks up the phone himself and signs 13-year-old Hamilton to the McLaren-Mercedes Young Driver Programme, including an option toward a future Formula One seat.',
          '其实丹尼斯根本没等九年——仅仅三年后的 1998 年，迈凯伦便亲自联系 13 岁的汉密尔顿并签下青训扶持合约，成为当时最年轻的 F1 车队储备合约车手。'
        ],
        sources: ['wikiHamilton', 'mclaren']
      },
      {
        id: 'gp2-2006', date: '2006-09', age: 21, kind: 'glory', team: 'mclaren',
        title: ['Sweeps Formula Renault UK, F3 Euro & 2006 GP2 Championship', '横扫低级别梯队，新秀夺得 2006 GP2 总冠军叩开 F1'],
        text: [
          'After conquering British Formula Renault (2003, 10 wins in 15 starts) and the Formula 3 Euro Series (2005, 15 wins in 20 starts), Hamilton captures the 2006 GP2 Series title with ART Grand Prix — highlighted by his famous Istanbul Sprint charge from deep in the pack to 2nd.',
          '先后赢下英国雷诺方程式（2003 年 15 战 10 胜）与 F3 欧锦赛（2005 年 20 战 15 胜）后，汉密尔顿于 2006 年新秀出征 GP2 系列赛（代表 ART 车队）在土耳其站献上从队尾超至第 2 的名场面，最终夺得总冠军并拿到 2007 迈凯伦 F1 正式席位。'
        ],
        sources: ['wikiGp2', 'laureus', 'wikiHamilton']
      }
    ]
  },
  {
    id: 'ch-mclaren',
    num: '02',
    short: ['McLaren Era', '迈凯伦首冠'],
    span: '2007 — 2012',
    era: 'mclaren',
    title: ['Nine Debut Podiums, Shanghai Agony & the Interlagos Miracle', '惊艳九连登台、上海砂石痛惜与 2008 巴西最后一弯首冠'],
    intro: [
      'A blistering rookie season alongside two-time champion Fernando Alonso ended in heartbreak by a single point — before 2008 delivered one of Formula One’s greatest final-corner title deciders and six tumultuous McLaren campaigns closed with bold change.',
      '2007 年与卫冕冠军阿隆索搭档完成历史级新秀季，却在上海遭遇关键退赛、以 1 分痛失总冠军；一年后他在银石雨战封神并在英特拉格斯最后一弯缔造奇迹，却又在 2012 年屡遭机械可靠性的重创，促使他在生涯十字路口做出了投奔梅赛德斯的惊天决定。'
    ],
    nodes: [
      {
        id: 'melbourne-2007', date: '2007-03-18', kind: 'turn', team: 'mclaren',
        raceId: '2007-03-18-australia',
        title: ['Debut podium in Melbourne triggers record 9-race streak', '墨尔本首秀即登台，创连续 9 场站上领奖台历史纪录'],
        text: [
          'Qualifying 4th and overtaking double champion teammate Alonso at Turn 1, Hamilton finishes P3 in Australia and stands on the podium across every one of his first nine F1 races (Australia through Great Britain).',
          'F1 生涯第一场排位即居第 4、发车一号弯直超两届世界冠军队友阿隆索，以第 3 名完赛并随即创下连续 9 场新秀登台的 F1 历史纪录。'
        ],
        sources: ['f1db', 'wiki2007']
      },
      {
        id: 'montreal-2007', date: '2007-06-10', kind: 'glory', team: 'mclaren',
        raceId: '2007-06-10-canada',
        title: ['First Pole & Maiden Grand Prix Victory in Canada (Win #001)', '蒙特利尔加冕生涯首杆与 F1 第 1 胜'],
        text: [
          'In only his sixth Formula One start, Hamilton claims pole position at Circuit Gilles Villeneuve and navigates four Safety Cars to take Win #001.',
          '个人第 6 场正赛就在加拿大维伦纽夫赛道锁定杆位，并在四次安全车干扰下稳稳冲线，拿下极具纪念意义的 F1 生涯第 1 胜。'
        ],
        sources: ['f1db', 'wiki2007']
      },
      {
        id: 'china-dnf-2007', date: '2007-10-07', kind: 'dnf', team: 'mclaren',
        raceId: '2007-10-07-china',
        reboundRaceId: '2008-03-16-australia',
        setbackDetail: ['Pit-entry gravel slide · championship lead slips away', '上海进站口滑进砂石区退赛 · 痛失提前卫冕良机'],
        returnDate: '2008-03-16',
        daysGap: 161,
        daysNote: ['wins 2008 season opener after 1-pt loss', '一分惜败后跨季揭幕战即重回胜轨'],
        title: ['Shanghai pit-entry DNF precedes 1-point rookie championship agony', '上海维修区砂石退赛，半步之遥以 1 分痛失新秀总冠军'],
        text: [
          'Needing only a solid finish in Shanghai to all but seal the 2007 crown, worn intermediate tyres pitch pole-sitter Hamilton off into the pit-lane entry gravel trap. Two weeks later at Interlagos a temporary gearbox glitch drops him to 18th; he recovers to P7, losing the title by a single point (109–110) to Kimi Räikkönen.',
          '手持巨大积分优势在上海杆位领跑，却在轮胎磨损殆尽后滑入进站口砂石区退赛。两周后巴西站赛车突现变速箱电子故障落至第 18，虽然奋力追回第 7，仍以 109 比 110 仅 1 分之差将新秀赛季总冠军让予莱科宁。'
        ],
        sources: ['f1db', 'wiki2007']
      },
      {
        id: 'brazil-2008', date: '2008-11-02', kind: 'glory', team: 'mclaren',
        raceId: '2008-11-02-brazil',
        title: ['“Is that Glock?!” — Last-corner maiden World Title at Interlagos', '「那是格洛克吗？！」巴西雨战最后一弯加冕首座世界冠军'],
        text: [
          'Fresh off a legendary wet triumph in Silverstone by 68.577 seconds, Hamilton needs P5 or higher in São Paulo while Felipe Massa crosses first. Overtaken by Sebastian Vettel late in drizzle, Hamilton passes Timo Glock on dry tyres at Junção — the final corner of the final lap — clinching his first F1 World Championship by a single point (98–97).',
          '经历银石暴雨领先 68.5 秒夺冠的封神一役，年终在英特拉格斯收官战背水一战（马萨率先冲线夺冠已达半分钟）：汉密尔顿在最后半圈倾盆大雨中追上使用干胎的丰田车手格洛克，在最后一弯完成绝杀升至第 5，以 98–97 的 1 分优势加冕个人首座世界冠军。'
        ],
        quote: ['“Is that Glock?! Is that Glock going slowly? Oh my goodness me, Hamilton is back in position again!”', '「那是格洛克吗？！汉密尔顿在最后一弯重新抢回了第五名！」'],
        sources: ['f1db', 'mclaren', 'wiki2008']
      },
      {
        id: 'singapore-2012', date: '2012-09-23', kind: 'dnf', team: 'mclaren',
        raceId: '2012-09-23-singapore',
        reboundRaceId: '2012-11-18-united-states',
        setbackDetail: ['Gearbox DNF while leading · fourth of six retirements in 2012', '新加坡领跑时因变速箱故障退赛 · 赛季第 4 次退赛，全年共 6 次'],
        returnDate: '2012-11-18',
        daysGap: 56,
        daysNote: ['final McLaren win at Austin', '奥斯汀拿下告别迈凯伦的最后胜利'],
        title: ['Singapore gearbox failure while leading precipitates departure from McLaren', '新加坡领跑爆变速箱：迈凯伦生涯最后一年接连故障促成离队'],
        text: [
          'Controlling the 2012 Singapore GP comfortably from pole, a gearbox failure forces Hamilton to pull off on lap 23. McLaren’s season had already been disrupted by pit-stop errors and his exclusion from qualifying in Spain. His move to Mercedes for 2013 was announced on 28 September. He later retired from the lead in Abu Dhabi on 4 November.',
          '从新加坡杆位起步遥遥领先，第 23 圈变速箱突发故障被迫熄火退赛。迈凯伦此前已遭遇西班牙站排位成绩被取消和进站失误。9 月 28 日，汉密尔顿宣布将在 2013 年加盟梅赛德斯。11 月 4 日，他又在阿布扎比站领跑时退赛。'
        ],
        sources: ['f1db', 'f1Results2012', 'mercedesMove2012']
      }
    ]
  },
  {
    id: 'ch-mercedes-rise',
    num: '03',
    short: ['Mercedes Dawn', '转投梅赛德斯'],
    span: '2013 — 2016',
    era: 'mercedes',
    title: ['Leaving Home, Hybrid Supremacy & the 2016 Title Duel', '质疑声中北上银箭、混动霸权启幕与 2016 雪邦引擎惊魂'],
    intro: [
      'Moving from McLaren to Mercedes before 2013 was ridiculed by pundits as career suicide. Four seasons later he stood on 53 wins and three titles — only for a heartbreaking engine blowout in Malaysia to swing a tense duel against Nico Rosberg.',
      '2013 年离开冠军车队迈凯伦投奔仅有一胜底蕴的梅赛德斯，被无数名宿视作「自我流放」；但尼基·劳达与罗斯·布朗押注 2014 混动规则迎来超级回报——尽管 2016 雪邦爆缸让他在五分惜败中度过失意之冬。'
    ],
    nodes: [
      {
        id: 'hungary-2013', date: '2013-07-28', kind: 'turn', team: 'mercedes',
        raceId: '2013-07-28-hungary',
        title: ['Maiden Mercedes victory at Hungaroring answers the sceptics', '亨格罗宁拿下梅赛德斯生涯首胜，回应所有质疑'],
        text: [
          'After joining Mercedes-AMG Petronas in a move brokered by Niki Lauda, Hamilton grabs five poles in his transitional 2013 campaign and converts pole into his first Silver Arrows win in scorching Hungarian heat.',
          '受传奇车手尼基·劳达劝说加盟梅赛德斯后，在过渡的 2013 赛季即豪取 5 个杆位，并于 7 月匈牙利大奖赛高温苦战中斩获银箭首胜。'
        ],
        sources: ['f1db', 'mercedes', 'wiki2013']
      },
      {
        id: 'wdc-2014-2015', date: '2014-11-23', kind: 'glory', team: 'mercedes',
        raceId: '2014-11-23-abu-dhabi',
        title: ['Reclaims the crown in hybrid dawn and retains #44 for back-to-back titles', '混动时代双冠加冕：破格保留 #44 卫冕 2015'],
        text: [
          'Winning 11 races in 2014 (culminating at Yas Marina) to seal his second title and retaining his personal #44 rather than the champion’s #1, Hamilton adds a third championship in Austin 2015 (10 wins, 11 poles).',
          '凭借 2014 赛季 11 胜于阿布扎比收官加冕第二冠，并开 F1 先河拒绝冠军「1 号」继续启用个人「44 号」卫冕征程；2015 年在美国奥斯汀提前三站蝉联三冠王。'
        ],
        sources: ['f1db', 'mercedes', 'wiki2014', 'wiki2015']
      },
      {
        id: 'malaysia-2016', date: '2016-10-02', kind: 'dnf', team: 'mercedes',
        raceId: '2016-10-02-malaysia',
        reboundRaceId: '2016-10-23-united-states',
        setbackDetail: ['Power-unit flames while leading Lap 41 · “Oh no, no!”', '雪邦第 41 圈领跑时引擎喷火爆缸，争夺四冠急转直下'],
        returnDate: '2016-10-23',
        daysGap: 21,
        daysNote: ['4-win streak starting Win #050 in Austin', '三周后在奥斯汀以第 50 胜开启收官四连胜'],
        title: ['Sepang engine blowout derails 2016 championship despite closing four-win sweep', '雪邦赛道领跑爆缸退赛，虽四连胜反扑仍五分之差无缘卫冕'],
        text: [
          'Cruising toward victory in Malaysia to reclaim the points lead, Hamilton’s engine erupts in flames on lap 41. Despite responding with four consecutive pole-to-flag victories from Austin (#050) to Abu Dhabi, teammate Nico Rosberg edges the 2016 title 385–380.',
          '正欲赢下马来西亚反超积分榜之际，赛车引擎在第 41 圈突发爆缸起火。尽管 21 天后他从奥斯汀（生涯第 50 胜）起用一波强势四连胜横扫赛季尾声，仍以 380 对 385 仅差 5 分惜败队友罗斯伯格。'
        ],
        quote: ['“Oh no, no! A brand new engine... someone doesn’t want me to win this year.” — Sepang radio, Oct 2016', '「不！全新的引擎……」——2016 年雪邦退赛后无限懊恼的电台呼喊'],
        sources: ['f1db', 'wiki2016']
      }
    ]
  },
  {
    id: 'ch-dynasty',
    num: '04',
    short: ['Seven-Title Dynasty', '七冠王朝'],
    span: '2017 — 2020',
    era: 'mercedes',
    title: ['Four Straight Championships, Portimão 92 & Equal on Seven', '四年四冠铸就银箭帝国、破舒马赫胜场纪录与伊斯坦布尔七冠王'],
    intro: [
      'From 2017 through 2020 Hamilton turned championship pressure into clinical precision: P14-to-P1 in German rain, a three-wheel British GP survival, surpassing 91 wins in Portugal and clinching world title No. 7 in Istanbul.',
      '2017 至 2020 四年连续斩获四座车手总冠军，汉密尔顿迎来巅峰之中的绝对统治期：霍根海姆逆转、三轮冲线、波尔蒂芒第 92 胜独居历史第一，直至 2020 年在伊斯坦布尔雨地加冕七冠并封爵。'
    ],
    nodes: [
      {
        id: 'hockenheim-2018', date: '2018-07-01', kind: 'dnf', team: 'mercedes',
        raceId: '2018-07-01-austria',
        reboundRaceId: '2018-07-22-germany',
        setbackDetail: ['Fuel-pressure DNF in Spielberg (double Mercedes DNF)', '奥地利燃油压力故障退赛（梅赛德斯双车零分离场）'],
        returnDate: '2018-07-22',
        daysGap: 21,
        daysNote: ['wins German GP from P14 grid in rain', '21 天后在霍根海姆雨战自 P14 发车神级逆转夺冠'],
        title: ['Bounces back from Austria DNF with legendary P14-to-P1 Hockenheim storm', '从奥地利双车退赛走出，21 天后霍根海姆第 14 起步雨中逆袭'],
        text: [
          'After suffering his only retirement of 2018 in Austria and enduring hydraulic qualifying failure in Germany (P14 grid), Hamilton scythes through a wet Hockenheim track to defeat Ferrari on home soil en route to Championship No. 5.',
          '奥地利燃料压力退赛仅过三周，德国站排位又因液压故障无奈第 14 起步；结果他在雨湿霍根海姆长驱直入逆转夺冠，随后开启下半年横扫并加冕个人第五冠。'
        ],
        sources: ['f1db', 'wiki2018']
      },
      {
        id: 'three-wheels-2020', date: '2020-08-02', kind: 'glory', team: 'mercedes',
        raceId: '2020-08-02-great-britain',
        title: ['Wins the 2020 British Grand Prix on three inflated tyres', '2020 英国大奖赛「三轮冲线」夺冠名场面'],
        text: [
          'Leading comfortably into the final lap at Silverstone, his front-left Pirelli tyre fails halfway round. Limping through Maggotts, Becketts and Stowe with sparks flying, Hamilton hangs on ahead of chasing Max Verstappen by 5.856 seconds.',
          '2020 年银石最后一圈左前轮突然爆胎漏气，汉密尔顿硬靠三条完好轮胎擦出火花撑过最后半圈，仅领先追击的维斯塔潘 5.856 秒冲过终点线。'
        ],
        sources: ['f1db', 'wiki2020']
      },
      {
        id: 'portimao-92-turkey-2020', date: '2020-11-15', kind: 'glory', team: 'mercedes',
        raceId: '2020-11-15-turkey',
        title: ['Breaks all-time wins mark (92) and seals 7th World Title in Istanbul', '波尔蒂芒破胜场世界纪录（92 胜），伊斯坦布尔雨中追平七冠传奇'],
        text: [
          'Having broken Michael Schumacher’s 91-win mark at Portimão on 25 October (by +25.592s), Hamilton produces a masterclass on treacherous low-grip asphalt in Turkey — starting 6th and nursing worn intermediates to win by over 31 seconds and equal Schumacher’s sacred record of seven world championships.',
          '10 月在葡萄牙斩获打破舒马赫纪录的第 92 胜；11 月 15 日土耳其低抓地力湿滑柏油赛道上，从第 6 位起步依靠单套半雨胎跑出「光头胎般速度」领先逾 31 秒冲线，以生涯第 7 座世界冠军并肩历史之巅（同年受封爵士）。'
        ],
        quote: ['“To all the kids out there who dream the impossible... you can do it too, I believe in you guys!” — Turkey 2020', '「致所有敢于做梦的孩子们：去追逐那些看似不可能的梦想，永远不要怀疑自己！」——2020 七冠夺冠夜'],
        sources: ['f1db', 'mercedes', 'wiki2020']
      }
    ]
  },
  {
    id: 'ch-drought',
    num: '05',
    short: ['Trials & Redemption', '945 天低谷与重生'],
    span: '2021 — 2024',
    era: 'mercedes',
    title: ['Sochi 100, Abu Dhabi Heartbreak & the 945-Day Drought Broken in Tears', '百胜里程碑、阿布扎比至暗一夜与 945 天 56 场冠军荒后的银石泪水'],
    intro: [
      'Reaching 100 wins in 2021 and delivering his breathtaking São Paulo weekend from P20 to P1, Hamilton stood one lap from a record eighth title in Abu Dhabi. Ground-effect regulations then plunged Mercedes into a gruelling two-and-a-half-year winless drought — making 7 July 2024 at Silverstone the most emotional triumph of his life.',
      '2021 年达成史无前例 F1 百胜、巴西逆天改命后，却在阿布扎比收官战最后一圈遭遇巨大争议错失第八冠；地效时代梅赛德斯跌入谷底，整整 945 天、56 站颗粒无收的折磨，最终化作 2024 年 7 月 7 日银石主场九冠落泪重生的滚烫一幕。'
    ],
    nodes: [
      {
        id: 'sochi-brazil-2021', date: '2021-11-14', kind: 'turn', team: 'mercedes',
        raceId: '2021-11-14-sao-paulo',
        title: ['100th F1 Win at Sochi & 25-place São Paulo recovery', '索契达成百年首百胜 + 巴西圣保罗总计超车 25 位逆转夺冠'],
        text: [
          'First claiming Win #100 in dramatic Sochi rain (26 Sep), Hamilton is disqualified from Friday qualifying at Interlagos for a DRS millimetre infringement, rockets from P20 to P5 in Saturday’s Sprint, serves a 5-place engine penalty to start P10 on Sunday, and hunts down Verstappen to win.',
          '9 月索契雨战达成 F1 历史首位百胜先生；11 月巴西站因排位赛尾翼 0.2 毫米违规被贬至第 20 起步，先在冲刺赛一路狂追至第 5，周日再叠加罚退从第 10 位正赛出发并正面超越维斯塔潘夺冠。'
        ],
        sources: ['f1db', 'wiki2021']
      },
      {
        id: 'abu-dhabi-2021', date: '2021-12-12', kind: 'setback', team: 'mercedes',
        raceId: '2021-12-12-abu-dhabi',
        reboundRaceId: '2024-07-07-great-britain',
        setbackDetail: ['Final-lap Safety Car title defeat · 56-race win drought begins', '阿布扎比最后一圈争议失冠 · 开启 938 天 / 56 站无胜低谷'],
        returnDate: '2024-07-07',
        daysGap: 938,
        daysNote: ['945d / 56 starts since Saudi 2021 win', '距阿布扎比 938 天 · 距 2021 沙特第 103 胜整整 945 天 / 56 场'],
        title: ['Final-lap Abu Dhabi heartbreak ushers in 945-day / 56-race winless winter', '阿布扎比最后一圈失冠与地效时代阵痛：945 天 56 场无胜考验'],
        text: [
          'Commanding the 2021 Abu Dhabi decider by over ten seconds until lap 53, a late Safety Car restart allowing only select lapped cars between Hamilton and Verstappen on fresh softs costs him an unprecedented eighth title on the final lap. Then ground-effect struggles (W13, W14), the 2023 Austin plank DSQ and a Melbourne engine blowout (2024) test his resolve across 56 straight winless Grands Prix.',
          '阿布扎比决战全场掌控优势，却因第 53 圈起的安全车争议放行仅相隔数车位且最后一圈重启，使旧硬胎汉密尔顿无奈在末圈被全新软胎维斯塔潘超越。随后 2022–2024 初梅赛德斯陷入海豚跳与竞争力下滑（其间更有 2023 奥斯汀亚军赛后取消、2024 墨尔本退赛），整整 945 天、跨越 56 场大奖赛未尝一胜（距上场 2021-12-05 沙特第 103 胜）。'
        ],
        sources: ['f1db', 'wiki2021', 'wiki2024']
      },
      {
        id: 'silverstone-2024', date: '2024-07-07', kind: 'glory', team: 'mercedes',
        raceId: '2024-07-07-great-britain',
        title: ['Silverstone 9th Victory — Tears on radio as 945-day drought breaks', '银石九冠王重返巅峰：跨越 945 天的泪洒围场'],
        text: [
          'In front of 164,000 Silverstone supporters on a treacherous wet-to-dry afternoon, Sir Lewis nails the late soft-tyre switch and holds off charging Max Verstappen by 1.465s for Win #104 — setting an all-time record of nine victories at a single circuit and breaking down on team radio.',
          '2024 年 7 月 7 日银石赛道湿干交替乱局中，汉密尔顿凭最后一次精准换装软胎夺回领跑、顶住维斯塔潘末段追击率先冲线（生涯第 104 胜），刷新同一赛道最多 9 胜历史纪录，在无线电中哽咽落泪：「这三年实在太艰难了！」'
        ],
        quote: ['“Since 2021, every day getting up, trying to fight, to train... there’s definitely been moments where you felt you weren’t good enough.” — Silverstone 2024', '「自 2021 年以来每天起床训练抗争，一度有过无数自我怀疑……这是最动情的一次胜利。」——2024 银石夺冠后'],
        sources: ['f1db', 'openf1', 'mercedes', 'wiki2024']
      }
    ]
  },
  {
    id: 'ch-ferrari',
    num: '06',
    short: ['Scuderia Ferrari', '法拉利新篇'],
    span: '2025 — 2026',
    era: 'ferrari',
    title: ['Maranello in Scarlet, First Ferrari Win in Barcelona & 105th Pole', '40 岁披上法拉利战袍：中国冲刺赛破冰、巴塞罗那首胜与墨西哥 105 杆'],
    intro: [
      'Answering motorsport’s most storied invitation at 40, Hamilton endured a tough podiumless first season in Ferrari red despite a Shanghai Sprint triumph — before breaking through in 2026 with a maiden Ferrari Grand Prix victory in Spain, career pole #105 in Mexico, and P5 overall with 283 points.',
      '40 岁告别效力十二年的梅赛德斯加盟法拉利：2025 适应年虽在第二站上海冲刺赛闪电夺魁却正赛惨遭取消，经历生涯唯一全年零正赛领奖台的考验；但 2026 年他在巴塞罗那终于驾驶法拉利登顶正赛（#106），更在墨西哥城刷新生涯第 105 个历史杆位，全年 23 站 22 站得分，最终积 283 分位列年度第 5。'
    ],
    nodes: [
      {
        id: 'china-2025', date: '2025-03-23', kind: 'setback', team: 'ferrari',
        raceId: '2025-03-23-china',
        reboundRaceId: '2026-06-14-barcelona-catalunya',
        setbackDetail: ['Shanghai Sprint win followed by Sunday GP plank DSQ · 2025 podiumless year', '中国站夺法拉利冲刺赛首胜后正赛 DSQ，2025 首季 24 战 0 正赛领奖台'],
        returnDate: '2026-06-14',
        daysGap: 448,
        daysNote: ['captured maiden Ferrari GP victory (#106) at Barcelona', '距上海周末 448 天后在巴塞罗那终圆法拉利正赛冠军梦'],
        title: ['Ferrari Shanghai Sprint glory followed by DSQ and a podiumless 2025 debut year', '法拉利红袍开局苦甜交织：上海赢冲刺赛却正赛 DSQ，经历 2025 无台阵痛'],
        text: [
          'Just two weekends into his Maranello chapter, Hamilton takes pole-to-flag Sprint victory in Shanghai — only for post-race scrutineering to disqualify his SF-25 from P6 in the main GP for excessive skid-block wear. Across 24 Grands Prix in 2025 he scores 156 points (four P4 finishes, P6 in WDC) without a single GP podium, compounded by two late DNFs at Zandvoort and Interlagos.',
          '披红战车仅两战便在上海赢下法拉利冲刺赛首胜（8 分），但次日正赛赛后车检底板磨损超标遭 DSQ。整个 2025 赛季受限于适配刹车与车尾特性，虽四次跑出第 4 获 156 分（年度第 6），却成为他 F1 生涯二十年来首次全年未登过正赛领奖台的漫长打磨年。'
        ],
        sources: ['f1db', 'openf1', 'ferrari', 'wiki2025']
      },
      {
        id: 'barcelona-2026', date: '2026-06-14', kind: 'glory', team: 'ferrari',
        raceId: '2026-06-14-barcelona-catalunya',
        title: ['Maiden Scuderia Ferrari Grand Prix Victory in Barcelona (Win #106)', '巴塞罗那-加泰罗尼亚大奖赛斩获法拉利正赛首胜（生涯第 106 胜）'],
        text: [
          'Following early 2026 podiums in China, Canada and Monaco, Hamilton starts P2 in Barcelona, charges into the lead and claims Fastest Lap to win by 19.561 seconds — delivering his 106th Grand Prix victory and first Grand Prix triumph for Scuderia Ferrari, 19 years and 4 days after Win #001 in Montreal.',
          '2026 新规元年先在沪、蒙特利尔与摩纳哥三登领奖台铺垫；6 月 14 日巴塞罗那站自第 2 位出发并刷出全场最快圈速，领先 19.561 秒夺魁！这不仅终结长达 686 天（2024 比利时站之后）的正赛冠军等待，更兑现了披上跃马红袍正赛夺冠的终极心愿（距 2007 加拿大首胜已整整 19 年零 4 天）。'
        ],
        sources: ['f1db', 'openf1', 'ferrari', 'wiki2026']
      },
      {
        id: 'madring-dnf-sepang-2026', date: '2026-09-13', kind: 'dnf', team: 'ferrari',
        raceId: '2026-09-13-spain',
        reboundRaceId: '2026-10-04-bahrain',
        setbackDetail: ['Brakes failure DNF from P4 grid at inaugural Madring Spanish GP', '马德里环赛道新西班牙大奖赛自 P4 发车因刹车故障退赛'],
        returnDate: '2026-10-04',
        daysGap: 21,
        daysNote: ['returned to podium (P3) at relocated Sepang round', '21 天后在马来西亚雪邦站重返领奖台（第 3 名）'],
        title: ['Madring brakes retirement answered by Sepang podium, Pole #105 & full-season finish', '马德里刹车退赛后雪邦登台回应，墨西哥破 105 杆并稳步收官 2026'],
        text: [
          'Retired by brakes failure while fighting inside the top four at Madrid’s inaugural Spanish GP, Hamilton hits right back three weeks later with P3 from the front row at Sepang (host of the relocated Bahrain round), lights up qualifying in Mexico City on 1 November for his 105th F1 pole position (finishing P2), and closes the 23-round season with consecutive P6 finishes in Qatar and Abu Dhabi — finishing P5 in the final standings (283 points).',
          '9 月新赛道马德里环赛（Spanish GP）前四争夺中遭遇刹车故障退赛；21 天后在重返亚洲的雪邦站（替代巴林举行）自头排发车登上季军领奖台；11 月 1 日墨西哥城站一举突破 105 杆大关并夺亚，随后在卡塔尔与阿布扎比收官战连续第 6 名完赛，以 283 分位列 2026 年度车手榜第 5。'
        ],
        sources: ['f1db', 'openf1', 'ferrari', 'wiki2026']
      }
    ]
  }
];

const SETBACK_LEDGER = [
  {
    date: '2007-10-07', team: 'mclaren', returnDate: '2008-03-16', daysOut: 161,
    daysNote: ['1-pt rookie loss', '1 分痛失新秀冠后跨季首战即胜'],
    title: ['Shanghai pit-entry gravel DNF', '上海进站口滑沙退赛（丢掉新秀首冠良机）'],
    raceId: '2007-10-07-china', reboundRaceId: '2008-03-16-australia',
    impact: ['Lost 2007 World Championship by 1 point in Brazil two weeks later.', '上海零分导致两周后巴西战以 109–110 一分惜败莱科宁。'],
    comeback: ['Won 2008 opener from pole in Melbourne and clinched title #1 in Interlagos.', '翌年墨尔本揭幕战杆位全胜开启夺冠赛季，并于巴西绝杀封王。']
  },
  {
    date: '2012-09-23', team: 'mclaren', returnDate: '2012-11-18', daysOut: 56,
    daysNote: ['gearbox failure', '领先退赛后最终季尾美站夺冠'],
    title: ['Singapore gearbox failure while leading', '新加坡杆位领跑突现变速箱故障退赛'],
    raceId: '2012-09-23-singapore', reboundRaceId: '2012-11-18-united-states',
    impact: ['Ended realistic 2012 title hopes and triggered move to Mercedes.', '直接终结 2012 争冠可能，促使他正式签约转投梅赛德斯。'],
    comeback: ['Won the inaugural Austin GP (#021) as a McLaren farewell victory.', '56 天后在奥斯汀美洲赛道赢得效力迈凯伦的第 21 场也是最后一场胜利。']
  },
  {
    date: '2016-10-02', team: 'mercedes', returnDate: '2016-10-23', daysOut: 21,
    daysNote: ['engine blowout', '引擎爆缸失利后开启四连胜'],
    title: ['Sepang engine blowout on lap 41', '马来西亚雪邦领跑第 41 圈引擎爆缸退赛'],
    raceId: '2016-10-02-malaysia', reboundRaceId: '2016-10-23-united-states',
    impact: ['Swung the 2016 title pendulum toward Rosberg (lost by 5 pts: 380–385).', '白丢领跑 25 分，虽全力反扑仍最终 5 分差距丢掉四冠机会。'],
    comeback: ['Swept all final 4 races starting with Win #050 in Austin.', '21 天后在奥斯汀拿下第 50 胜起，收官连赢美国、墨西哥、巴西与阿布扎比四站。']
  },
  {
    date: '2018-07-01', team: 'mercedes', returnDate: '2018-07-22', daysOut: 21,
    daysNote: ['fuel pressure', '三周后德国站 P14 发车夺冠'],
    title: ['Austrian GP fuel-pressure DNF', '奥地利红牛环燃油压力故障退赛'],
    raceId: '2018-07-01-austria', reboundRaceId: '2018-07-22-germany',
    impact: ['Only mechanical DNF of 2018; temporarily surrendered championship lead.', '2018 全年唯一退赛，积分榜短暂落后维特尔。'],
    comeback: ['Stormed from 14th on the grid in Hockenheim rain to retake the lead.', '21 天后德国站在排位故障第 14 起步，冒雨完成逆天夺冠反转赛季。']
  },
  {
    date: '2021-12-12', team: 'mercedes', returnDate: '2024-07-07', daysOut: 938,
    daysNote: ['945d / 56 starts winless since Saudi', '距沙特首尾 945 天 / 56 场无胜'],
    title: ['2021 Abu Dhabi finale & winless drought (945d since Win #103)', '2021 阿布扎比失冠与地效时代 56 站冠军荒（距上胜 945 天）'],
    raceId: '2021-12-12-abu-dhabi', reboundRaceId: '2024-07-07-great-britain',
    impact: ['Last-lap title defeat followed by 2.5 winless years (W13/W14/early W15), 938 days from Abu Dhabi and 945 days / 56 races since Jeddah Win #103.', '末圈痛失第八冠后连续两个半赛季无缘冠军，距阿布扎比 938 天、距 2021-12-05 沙特第 103 胜整整 945 天（56 站）。'],
    comeback: ['Won record 9th British Grand Prix (Win #104) at Silverstone in front of 164k fans.', '2024-07-07 银石湿干换胎决胜夺得个人第 104 胜，含泪创下单站 9 胜传奇。']
  },
  {
    date: '2023-10-22', team: 'mercedes', returnDate: '2023-10-29', daysOut: 7,
    daysNote: ['plank DSQ', '七天后墨西哥即重回亚军领奖台'],
    title: ['United States GP P2 disqualified (plank wear)', '美国奥斯汀亚军赛后底板磨损 DSQ 取消成绩'],
    raceId: '2023-10-22-united-states', reboundRaceId: '2023-10-29-mexico',
    impact: ['Stripped of 18 GP points after finishing right on Verstappen’s tail (kept 7 Sprint pts).', '周日激战夺亚却因颠簸赛道木板磨损超标零分收场（冲刺赛亚军 7 分保留）。'],
    comeback: ['Charged from P6 to P2 with Fastest Lap in Mexico City just 7 days later.', '仅隔 7 天在墨西哥城从第 6 发车再度杀入亚军并拿最快圈速。']
  },
  {
    date: '2025-03-23', team: 'ferrari', returnDate: '2026-06-14', daysOut: 448,
    daysNote: ['Ferrari adapt year', '经受 2025 适应阵痛后 2026 巴塞罗那首胜'],
    title: ['Shanghai GP DSQ & 2025 podiumless debut year', '2025 中国站正赛取消成绩与法拉利适应期低谷'],
    raceId: '2025-03-23-china', reboundRaceId: '2026-06-14-barcelona-catalunya',
    impact: ['Scored Ferrari’s first Sprint win but was DSQ’d from GP; finished 2025 P6 with 0 GP podiums.', '尽管周六夺中国冲刺赛首胜，周日底板再被 DSQ；2025 首季成为其生涯唯一 0 领奖台赛季。'],
    comeback: ['Won the 2026 Barcelona-Catalunya GP (#106) by 19.561s for maiden Ferrari GP victory.', '448 天后在巴塞罗那兑现法拉利正赛首胜（第 106 胜），赛季连登 7 次领奖台。']
  },
  {
    date: '2026-09-13', team: 'ferrari', returnDate: '2026-10-04', daysOut: 21,
    daysNote: ['Madring brakes', '21 天后雪邦重返领奖台 + 墨西哥 105 杆'],
    title: ['Madring Spanish GP brakes DNF', '2026 马德里环西班牙站前四争夺突发刹车退赛'],
    raceId: '2026-09-13-spain', reboundRaceId: '2026-10-04-bahrain',
    impact: ['Lost points in the inaugural Madrid street round while starting P4.', '排位第 4 位在马德里新街道赛因刹车系统退赛失分。'],
    comeback: ['Qualified P2 and finished P3 at Sepang, grabbed career pole #105 in Mexico City, and closed the season P5 overall with 283 points.', '21 天后在替代巴林的雪邦站夺季军，11 月 1 日墨西哥城再破 105 杆位大关，最终积 283 分收官年度第 5。']
  }
];

export function Journey() {
  const { t, zh, hant, date, num } = useLocale();
  const { params, setParams } = useRoute();
  const mood = params.get('mood') || 'all';
  const [compact, setCompact] = useState(false);

  const kindMeta = {
    origin: { label: t('Origin', '起点'), icon: Compass, cls: 'kind-origin' },
    turn: { label: t('Turning point', '转折节点'), icon: Flame, cls: 'kind-turn' },
    glory: { label: t('Pinnacle', '巅峰加冕'), icon: Trophy, cls: 'kind-glory' },
    setback: { label: t('Drought & adversity', '逆境与低谷'), icon: HeartCrack, cls: 'kind-setback' },
    dnf: { label: t('Major DNF', '重大退赛'), icon: ShieldAlert, cls: 'kind-dnf' }
  };

  const pills = [
    ['all', t('Full story', '完整历程')],
    ['trials', t('Setbacks & comebacks', '挫折与逆袭')],
    ['dnfs', t('Major DNFs', '只看重大退赛')],
    ['glory', t('Milestones & crowns', '仅看高光时刻')]
  ];

  const filterNode = n => {
    if (mood === 'all') return true;
    if (mood === 'trials') return ['dnf', 'setback', 'turn'].includes(n.kind);
    if (mood === 'dnfs') return ['dnf', 'setback'].includes(n.kind);
    if (mood === 'glory') return n.kind === 'glory';
    return true;
  };

  const visibleChapters = JOURNEY_CHAPTERS
    .map(ch => ({ ...ch, nodes: ch.nodes.filter(filterNode) }))
    .filter(ch => ch.nodes.length > 0);

  const totalNodes = visibleChapters.reduce((sum, ch) => sum + ch.nodes.length, 0);

  return <div className="journey-page">
    <section className="journey-hero">
      <div className="journey-hero-inner">
        <p className="journey-eyebrow">{t('Biography & resilience ledger · 1985 — 2026', '生平深度档案 · 1985 — 2026')}</p>
        <h1>{t('The Road Here: Sir Lewis Hamilton', '汉密尔顿的来时路')}</h1>
        <p className="journey-lead">
          {t(
            'A Stevenage schoolboy whose father worked four jobs to keep a second-hand #44 kart running — rising to seven Formula One World Championships, surviving Abu Dhabi 2021 and a 945-day drought, tearing up at Silverstone, and wearing Scuderia Ferrari red at forty-one.',
            '从斯蒂夫尼奇依靠父亲兼职打工勉强维系的 44 号卡丁车起步，到 10 岁直面迈凯伦掌门人、新秀一分惜败、巴西最后一弯首冠、质疑声中北上梅赛德斯缔造七冠王朝；又在 2021 阿布扎比至暗一夜与 945 天无胜漫冬后泪洒银石，最终披上法拉利战袍跨越 106 胜与 105 杆。'
          )}
        </p>
        <dl className="journey-hero-stats">
          <div><dt>{t('Karting start', '卡丁车号牌')}</dt><dd className="journey-stat-label">#44 (F44)</dd></div>
          <div><dt>{t('World titles', '世界冠军')}</dt><dd>{num(snapshot.titles)}×</dd></div>
          <div><dt>{t('Wins / Poles', '胜场 / 杆位')}</dt><dd>{num(snapshot.wins)} / {num(snapshot.poles)}</dd></div>
          <div><dt>{t('GP starts', 'F1 正赛出场')}</dt><dd>{num(snapshot.starts)}</dd></div>
          <div><dt>{t('Drought broken', '银石终结低谷')}</dt><dd className="journey-stat-label">945 {t('days', '天')}</dd></div>
        </dl>
        <div className="journey-hero-actions">
          <NextLink href="/honours">{t('7× WDC & Royal honours cabinet', '进入七冠与爵士荣誉陈列柜')}</NextLink>
          <NextLink href="/wins">{t('Explore all 106 victories', '浏览全部 106 场分站胜利')}</NextLink>
          <a className="next-link" href="#setback-ledger">{t('Jump to DNF & Comeback Ledger', '直达重大退赛与反弹清单')} <ArrowRight size={15} aria-hidden="true" /></a>
        </div>
      </div>
    </section>

    <div className="journey-controls">
      <nav className="section-tabs journey-chapter-nav" aria-label={t('Journey chapters', '来时路章节')}>
        {visibleChapters.map(ch => <a key={ch.id} href={'#' + ch.id}><span className="catalogue">{ch.num}</span> {t(ch.short)}</a>)}
        <a href="#setback-ledger"><ShieldAlert size={14} aria-hidden="true" /> {t('Setback Ledger', '退赛与反弹清单')}</a>
      </nav>
      <div className="journey-filter-bar">
        <div className="journey-pills" role="group" aria-label={t('Filter story nodes', '筛选历程节点')}>
          {pills.map(([key, label]) => <button key={key} type="button"
            className={'journey-pill' + (mood === key ? ' active' : '')}
            aria-pressed={mood === key}
            onClick={() => setParams({ mood: key === 'all' ? null : key })}>{label}</button>)}
        </div>
        <div className="journey-meta-right">
          <span className="meta">{totalNodes} {t('chapters & turning points', '个关键节点')}</span>
          <button type="button" className="text-button" onClick={() => setCompact(v => !v)}>
            {compact ? t('Expanded reading', '展开全文') : t('Compact scan', '精简速览')}
          </button>
        </div>
      </div>
    </div>

    {visibleChapters.map(ch => (
      <section className={'journey-chapter ' + ch.era} id={ch.id} key={ch.id}>
        <header className="journey-chapter-head">
          <div className="journey-chapter-num">{ch.num}</div>
          <div>
            <p className="catalogue meta">{ch.span}</p>
            <h2>{t(ch.title)}</h2>
            {!compact && <p className="journey-chapter-intro">{t(ch.intro)}</p>}
          </div>
        </header>

        <ol className="journey-spine">
          {ch.nodes.map(node => {
            const meta = kindMeta[node.kind];
            const Icon = meta.icon;
            const linkedRace = node.raceId ? byRace[node.raceId] : null;
            const reboundRace = node.reboundRaceId ? byRace[node.reboundRaceId] : null;
            const age = node.age ?? ageAt(node.date);
            return <li key={node.id} id={node.id} className={'journey-node ' + meta.cls + (node.team ? ' ' + teams[node.team].era : '')}>
              <span className="journey-dot" aria-hidden="true"><Icon size={14} /></span>
              <article className="journey-card">
                <div className="journey-card-top">
                  <span className="catalogue journey-date">{date(node.date, true)}</span>
                  <span className="journey-age">{t(`Age ${age}`, `${age} 岁`)}</span>
                  <span className={'journey-tag ' + meta.cls}>{node.tag ? t(node.tag) : meta.label}</span>
                  {node.team && <span className="journey-team"><Team id={node.team} /></span>}
                </div>
                <h3>{t(node.title)}</h3>
                {node.setbackDetail && <div className="journey-setback-meta">
                  <p className="journey-setback-pill"><ShieldAlert size={14} aria-hidden="true" /> {t(node.setbackDetail)}</p>
                  {node.returnDate
                    ? <p className="journey-rebound-pill">{t('Rebound', '重返胜轨/领奖台')} · <span className="catalogue">{date(node.returnDate, true)}</span>{node.daysGap != null && <> ({node.daysGap}{t('d', ' 天')}{node.daysNote && ` · ${t(node.daysNote)}`})</>}</p>
                    : <p className="journey-rebound-pill pending">{t('Season in progress', '赛季进行中')}</p>}
                </div>}
                {!compact && <p className="journey-body">{t(node.text)}</p>}
                {!compact && node.quote && <blockquote className="journey-quote">{t(node.quote)}</blockquote>}
                <div className="journey-card-foot">
                  <div className="journey-race-links">
                    {linkedRace && <Link className="journey-race-link" href={racePath(linkedRace)}>
                      <span>{['dnf', 'setback'].includes(node.kind) ? t('Incident: ', '事发比赛：') : ''}{date(linkedRace.date, true)} · {gpLabel(linkedRace.gp, zh, hant)} ({posDisplay(linkedRace.position, linkedRace.positionText, t)})</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>}
                    {reboundRace && <Link className="journey-race-link rebound-link" href={racePath(reboundRace)}>
                      <span>{t('Comeback: ', '反弹正名：')}{date(reboundRace.date, true)} · {gpLabel(reboundRace.gp, zh, hant)} ({posDisplay(reboundRace.position, reboundRace.positionText, t)})</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>}
                  </div>
                  <SourceNote ids={node.sources} asOf={node.date.length >= 4 ? node.date : reviewed} />
                </div>
              </article>
            </li>;
          })}
        </ol>
      </section>
    ))}

    <Section id="setback-ledger" label={t('Major DNF, drought & comeback ledger', '重大退赛、低谷与反弹清单')}
      action={<span className="meta">{SETBACK_LEDGER.length} {t('documented turning setbacks', '次重大退赛 / 低谷反弹记录')}</span>}>
      <p className="meta journey-ledger-note">{t('Every career-defining mechanical failure, disqualification or winless drought documented in FIA/F1DB records, paired with the exact rebound race.', '每项重大机械故障退赛、赛后取消成绩或漫长冠军荒均标明事发日期与重返胜轨/领奖台日期，并可一键跳转查阅两站完整赛况。')}</p>
      <div className="setback-ledger-grid">
        {SETBACK_LEDGER.map(item => {
          const m = byRace[item.raceId];
          const rm = item.reboundRaceId ? byRace[item.reboundRaceId] : null;
          return <article className={'setback-card ' + teams[item.team].era} key={item.date}>
            <div className="setback-card-head">
              <span className="journey-age">{t(`Age ${ageAt(item.date)}`, `${ageAt(item.date)} 岁`)}</span>
              <Team id={item.team} />
              <span className="setback-duration catalogue">{item.daysOut}{t(' days', ' 天')}{item.daysNote ? ` · ${t(item.daysNote)}` : ''}</span>
            </div>
            <h3>{t(item.title)}</h3>
            <dl className="setback-dates-strip">
              <div>
                <dt>{t('Incident', '事发日期')}</dt>
                <dd className="catalogue">{date(item.date, true)}</dd>
              </div>
              <span className="setback-dates-arrow" aria-hidden="true">→</span>
              <div>
                <dt>{t('Rebounded', '反弹日期')}</dt>
                <dd className="catalogue">{date(item.returnDate, true)}</dd>
              </div>
            </dl>
            <p className="meta">{t(item.impact)}</p>
            <p className="setback-comeback"><Milestone size={14} aria-hidden="true" /> <span>{t(item.comeback)}</span></p>
            <div className="setback-card-links">
              {m && <Link className="journey-race-link" href={racePath(m)}>{t('Incident race', '事发分站')} ({posDisplay(m.position, m.positionText, t)}) <ArrowRight size={13} aria-hidden="true" /></Link>}
              {rm && <Link className="journey-race-link rebound-link" href={racePath(rm)}>{t('Rebound race', '反弹分站')} ({posDisplay(rm.position, rm.positionText, t)}) <ArrowRight size={13} aria-hidden="true" /></Link>}
            </div>
          </article>;
        })}
      </div>
    </Section>
  </div>;
}
