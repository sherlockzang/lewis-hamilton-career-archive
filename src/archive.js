import { reviewed } from './sources.js';
import racesData from './data/races.json' with { type: 'json' };
import winsData from './data/wins.json' with { type: 'json' };
import circuitsData from './data/circuits.json' with { type: 'json' };
import seasonStatsData from './data/seasonStats.json' with { type: 'json' };
import teammateSessions from './data/teammateSessions.json' with { type: 'json' };

export { sources, reviewed } from './sources.js';

export const player = {
  name: 'Lewis Hamilton',
  fullName: 'Sir Lewis Carl Davidson Hamilton',
  born: '1985-01-07',
  birthplace: 'Stevenage, Hertfordshire, England',
  number: 44,
  team: 'ferrari',
  sources: ['f1Driver', 'wikiHamilton']
};

export const snapshot = {
  date: '2026-11-22',
  titles: 7,
  entries: 401,
  starts: 401,
  wins: 106,
  poles: 105,
  podiums: 209,
  fastestLaps: 70,
  dnfs: 35,
  points: 5285.5,
  sprintStarts: 30,
  sprintWins: 1,
  grandChelems: 6,
  sources: ['f1db', 'openf1', 'wikiHamilton', 'wikiAchieve']
};

export const teams = {
  mclaren: { name: 'McLaren', code: 'MCL', era: 'mclaren', route: '/career/mclaren' },
  mercedes: { name: 'Mercedes', code: 'MER', era: 'mercedes', route: '/career/mercedes' },
  ferrari: { name: 'Ferrari', code: 'FER', era: 'ferrari', route: '/career/ferrari' }
};

export const competitions = {
  F1: 'FIA Formula One World Championship',
  GP2: 'GP2 Series'
};

export const circuits = circuitsData;

export const chapters = [
  {
    id: 'mclaren',
    name: ['McLaren', 'McLaren 迈凯伦'],
    date: '2007–2012',
    url: '/career/mclaren',
    intro: ['From an astonishing nine-podium rookie debut to his first World Championship on the final corner at Interlagos.', '从新秀季连续 9 站登台的震撼起步，到 2008 年巴西最后一弯绝杀首冠的迈凯伦六年。']
  },
  {
    id: 'mercedes',
    name: ['Mercedes', 'Mercedes 梅赛德斯'],
    date: '2013–2024',
    url: '/career/mercedes',
    intro: ['Twelve seasons, six World Drivers’ Championships and 84 constructor wins that rewrote the Formula One record books.', '十二载银箭传奇，六座车手世界冠军与打破历史纪录的单队 84 场分站胜利。']
  },
  {
    id: 'ferrari',
    name: ['Ferrari', 'Ferrari 法拉利'],
    date: '2025–',
    url: '/career/ferrari',
    intro: ['A scarlet chapter at Maranello: Sprint victory in China in 2025, a first Ferrari Grand Prix win in Barcelona in 2026, and career pole No. 105 in Mexico City.', '马拉内罗的红衣新章。2025 年在中国站赢得冲刺赛，2026 年在巴塞罗那为法拉利赢得首场正赛，并在墨西哥城拿下生涯第 105 杆。']
  }
];

export const races = racesData.map(row => ({
  ...row,
  teammateQualifying: teammateSessions[row.id]?.qualifying ?? null,
  teammateClassifiedRetirement: teammateSessions[row.id]?.classifiedRetirement ?? false
}));

export const seasonStats = seasonStatsData.map(row => ({
  ...row,
  dsqs: races.filter(race => race.season === row.season && race.team === row.team && race.finishType === 'dsq').length
}));

export const eraTotals = {
  mclaren: { starts: 110, wins: 21, poles: 26, podiums: 49, fastestLaps: 12, dnfs: 18, points: 913, titles: 1, asOf: '2012-11-25', sources: ['f1db', 'mclaren', 'wikiHamilton'] },
  mercedes: { starts: 246, wins: 84, poles: 78, podiums: 153, fastestLaps: 55, dnfs: 14, points: 3949.5, titles: 6, asOf: '2024-12-08', sources: ['f1db', 'mercedes', 'wikiHamilton'] },
  ferrari: { starts: 45, wins: 1, poles: 1, podiums: 7, fastestLaps: 3, dnfs: 3, points: 423, titles: 0, asOf: '2026-11-22', sources: ['f1db', 'ferrari', 'openf1', 'wikiHamilton'] }
};

export const byRace = Object.fromEntries(races.map(row => [row.id, row]));
export const byCode = Object.fromEntries(races.map(row => [row.code, row]));
export const raceBy = number => byCode[`LH-R-${String(number).padStart(4, '0')}`];

export const wins = winsData;

const record = (id, title, date, team, value, raceId, sources, detail, type = 'record', extra = {}) => ({
  id, title, date, team, value, race: raceId && byRace[raceId] ? raceId : null, sources, detail, type, ...extra
});

export const records = [
  record(
    'world-championships-7',
    ['Joint-most F1 World Drivers’ Championships', 'F1 历史并列最多世界冠军'],
    '2020-11-15', 'mercedes', 7, '2020-11-15-turkey',
    ['f1Driver', 'wikiRecords', 'wikiAchieve'],
    ['With his wet-weather victory in Istanbul, Hamilton secured his seventh World Drivers’ Championship (2008, 2014, 2015, 2017, 2018, 2019, 2020), equalling Michael Schumacher.', '2020 年土耳其大奖赛雨战登顶后，汉密尔顿加冕生涯第 7 座世界车手总冠军（2008、2014、2015、2017–2020），追平迈克尔·舒马赫的历史最高纪录。'],
    'record',
    { unit: ['titles', '座世界冠军'], benchmark: ['Michael Schumacher · 7 (2004)', '追平原纪录：Michael Schumacher · 7 冠'] }
  ),
  record(
    'all-time-wins-106',
    ['Most Grand Prix victories in F1 history', 'F1 历史分站冠军总数纪录'],
    '2026-06-14', 'ferrari', 106, '2026-06-14-barcelona-catalunya',
    ['f1db', 'wikiWinners', 'wikiRecords', 'openf1'],
    ['Surpassed Michael Schumacher’s long-standing benchmark of 91 wins at Portimão in 2020, later extending the all-time mark to 106 with his maiden Scuderia Ferrari Grand Prix win in Barcelona.', '2020 年在葡萄牙波尔蒂芒以第 92 胜打破舒马赫保持的 91 胜历史纪录，并凭借 2026 巴塞罗那代表法拉利首胜将纪录延续至 106 场。'],
    'record',
    { unit: ['wins', '场胜场'], benchmark: ['Michael Schumacher · 91', '原纪录：Michael Schumacher · 91 胜'] }
  ),
  record(
    'all-time-poles-105',
    ['Most pole positions in F1 history', 'F1 历史杆位总数纪录'],
    '2026-11-01', 'ferrari', 105, '2026-11-01-mexico',
    ['f1db', 'wikiPoles', 'wikiRecords', 'openf1', 'f1CareerRecords2026'],
    ['Passed Michael Schumacher’s 68 poles at Monza 2017 and reached pole No. 105 at the 2026 Mexican Grand Prix.', '2017 年在蒙扎突破舒马赫的 68 杆大关后持续领跑，2026 年墨西哥站再夺生涯第 105 个官方杆位。'],
    'record',
    { unit: ['poles', '个杆位'], benchmark: ['Michael Schumacher · 68', '原纪录：Michael Schumacher · 68 杆'] }
  ),
  record(
    'all-time-podiums-209',
    ['Most podium finishes in F1 history', 'F1 历史领奖台总数纪录'],
    '2026-11-01', 'ferrari', 209, '2026-11-01-mexico',
    ['f1db', 'mercedesPodium200', 'wikiRecords'],
    ['Passed Michael Schumacher’s 155 podiums in 2020, became the first F1 driver to reach 200 at the 2024 Hungarian Grand Prix, one race after podium No. 199 at Silverstone, and reached podium No. 209 in Mexico City.', '2020 年超越舒马赫的 155 次登台纪录，2024 年在银石拿到第 199 次领奖台，随后在匈牙利站成为 F1 首位达到 200 次领奖台的车手，2026 年墨西哥站将纪录扩大至第 209 次。'],
    'record',
    { unit: ['podiums', '次登台'], benchmark: ['Michael Schumacher · 155', '原纪录：Michael Schumacher · 155 次'] }
  ),
  record(
    'career-points-5285',
    ['Most championship points scored', 'F1 历史总积分纪录'],
    '2026-11-22', 'ferrari', 5285.5, '2026-11-22-las-vegas',
    ['f1db', 'wikiRecords', 'openf1'],
    ['Through Las Vegas 2026, Hamilton has accumulated 5,285.5 World Championship points across 354 points-scoring weekends (348 with Grand Prix points and six with points from the Sprint only). The total includes 5,195.5 Grand Prix points and 90 Sprint points.', '截至 2026 拉斯维加斯站，汉密尔顿已在 354 站有得分的周末累计斩获 5,285.5 个世界锦标赛积分，位居历史第一。其中 348 站正赛得分，6 站只在冲刺赛得分。总积分由正赛 5,195.5 分和冲刺赛 90 分组成。'],
    'record',
    { unit: ['pts', '分'], benchmark: ['354 points-scoring weekends', '354 个得分周末（含只在冲刺赛得分的周末）'] }
  ),
  record(
    'silverstone-9-wins',
    ['Most wins at a single Grand Prix / circuit', '单一分站与赛道最多胜场纪录（银石 9 胜）'],
    '2024-07-07', 'mercedes', 9, '2024-07-07-great-britain',
    ['f1db', 'wikiRecords', 'mercedes'],
    ['Nine British Grand Prix victories at Silverstone (2008, 2014–2017, 2019–2021, 2024) broke Michael Schumacher’s 8 French GPs and Ayrton Senna’s 6 Monaco GPs benchmarks, alongside 16 Silverstone podiums.', '在银石赛道 9 次赢下英国大奖赛（2008、2014–2017、2019–2021、2024），打破舒马赫（法国 8 胜）与塞纳（摩纳哥 6 胜）保持的单一分站纪录，并在银石累计 16 次登台。'],
    'record',
    { unit: ['wins', '胜'], benchmark: ['Michael Schumacher · 8 (French GP)', '原纪录：Michael Schumacher · 8 胜'] }
  ),
  record(
    'mercedes-84-wins',
    ['Most victories with a single constructor', '效力单一车队最多分站冠军纪录'],
    '2024-07-28', 'mercedes', 84, '2024-07-28-belgium',
    ['f1db', 'wikiRecords', 'mercedes'],
    ['Eighty-four Grand Prix victories with Mercedes-AMG Petronas (2013–2024) stand well ahead of Michael Schumacher’s 72 with Ferrari.', '2013–2024 年为梅赛德斯车队赢下 84 场大奖赛胜利，大幅超越舒马赫在法拉利创造的 72 胜原纪录。'],
    'record',
    { unit: ['wins', '胜'], benchmark: ['Michael Schumacher · 72 (Ferrari)', '原纪录：Michael Schumacher · 72 胜（法拉利）'] }
  ),
  record(
    'circuits-won-31',
    ['Most different circuits won at', '征服最多不同赛道纪录'],
    '2021-12-05', 'mercedes', 31, '2021-12-05-saudi-arabia',
    ['f1db', 'wikiRecords'],
    ['Winning the inaugural Saudi Arabian Grand Prix in Jeddah extended Hamilton’s F1 record to victories at 31 distinct Grand Prix venues.', '在吉达滨海赛道拿下首届沙特大奖赛冠军后，将自己保持的 F1 历史不同赛道夺冠纪录推高至 31 条。'],
    'record',
    { unit: ['circuits', '条赛道'], benchmark: ['All-time No. 1 (31 venues)', '独居 F1 历史第一'] }
  ),
  record(
    'winning-seasons-17',
    ['Most seasons & longest span with a victory', '最多夺冠赛季（17 季）与最长夺冠跨度'],
    '2026-06-14', 'ferrari', 17, '2026-06-14-barcelona-catalunya',
    ['f1db', 'wikiRecords'],
    ['Hamilton won in 15 consecutive seasons from debut (2007–2021, matching Schumacher), plus 2024 and 2026 — spanning 19 years, 4 days from Canada 2007 to Barcelona 2026.', '2007–2021 连续 15 赛季夺冠追平舒马赫后，又在 2024 与 2026 年站上最高领奖台，累计 17 个有冠军入账的赛季，首尾胜跨度长达 19 年 4 天。'],
    'record',
    { unit: ['seasons', '个赛季'], benchmark: ['15 consecutive (2007–21) · 19y 4d span', '连续 15 季追平历史纪录 · 跨度历史第一'] }
  ),
  record(
    'rookie-9-podiums',
    ['Consecutive podiums from Formula One debut', 'F1 生涯首秀起连续登台纪录'],
    '2007-07-08', 'mclaren', 9, '2007-07-08-great-britain',
    ['f1db', 'wikiRecords', 'mclaren'],
    ['Hamilton finished on the podium in all nine opening Grands Prix of his 2007 rookie campaign (Australia through Great Britain), an unmatched debut streak.', '2007 年新秀季从澳大利亚首秀起至英国站连续 9 场登上领奖台，缔造至今无人接近的 F1 新秀开局纪录。'],
    'record',
    { unit: ['podiums', '连登台'], benchmark: ['Previous mark · 2 (Peter Arundell)', '新秀首秀期历史第一'] }
  ),
  record(
    'consecutive-points-48-54',
    ['Consecutive Championship points finishes', '连续得分场次纪录（48 轮 / 54 次正赛出场）'],
    '2020-11-29', 'mercedes', 48, '2020-11-29-bahrain',
    ['f1db', 'wikiRecords'],
    ['Scored points in 48 consecutive Championship Grands Prix (2018 Britain to 2020 Bahrain before missing Sakhir with COVID-19) and 54 consecutive starts entered through 2021 Monaco.', '自 2018 英国站至 2020 巴林站连续 48 场大奖赛全勤积分完赛（创绝对连续场次纪录）；按个人实际发车计更延续至 2021-05-23 摩纳哥达 54 场。'],
    'record',
    { unit: ['races', '场'], benchmark: ['54 consecutive starts entered (2018–21)', '若按个人实际连续发车统计达 54 场'] }
  ),
  record(
    'maiden-win-canada-2007',
    ['Maiden F1 Pole Position & Victory (Win #001)', 'F1 生涯首杆与首胜（第 001 胜）'],
    '2007-06-10', 'mclaren', 1, '2007-06-10-canada',
    ['f1db', 'wiki2007', 'wikiAchieve'],
    ['Converted his first career pole into his maiden Formula One victory at Circuit Gilles Villeneuve in only his sixth Grand Prix start.', '个人第 6 场 F1 正赛便在蒙特利尔维伦纽夫赛道包揽首杆与首胜。'],
    'milestone',
    { unit: ['win #', '第 1 胜'], benchmark: ['6th career start', '第 6 场正赛达成'] }
  ),
  record(
    'century-win-100',
    ['100th Formula One Grand Prix Victory (Win #100)', 'F1 历史首位百胜车手（第 100 胜）'],
    '2021-09-26', 'mercedes', 100, '2021-09-26-russia',
    ['f1db', 'wikiAchieve', 'mercedes'],
    ['Became the first driver in Formula One history to reach 100 Grand Prix victories after a late rain-tyre call in Sochi.', '2021 年俄罗斯索契收官阶段果断换上半雨胎逆转夺冠，成为 F1 百年历史上首位「百胜先生」。'],
    'milestone',
    { unit: ['wins', '胜'], benchmark: ['281st career start', '第 281 场正赛达成'] }
  ),
  record(
    'ferrari-maiden-win-106',
    ['First Grand Prix Win with Scuderia Ferrari (Win #106)', '披上法拉利红袍的正赛首胜（第 106 胜）'],
    '2026-06-14', 'ferrari', 106, '2026-06-14-barcelona-catalunya',
    ['f1db', 'openf1', 'wiki2026', 'ferrari'],
    ['Triumphed at the 2026 Barcelona-Catalunya Grand Prix with Fastest Lap from P2 on the grid, securing his first Grand Prix victory for Scuderia Ferrari.', '2026 年巴塞罗那-加泰罗尼亚大奖赛自第 2 位起步并刷出最快圈速夺冠，迎来加盟法拉利后的首场正赛胜利与生涯第 106 胜。'],
    'milestone',
    { unit: ['win #', '第 106 胜'], benchmark: ['387th career start · +19.561s margin', '第 387 场正赛 · 领先 19.561 秒夺冠'] }
  )
];

const honour = (id, title, zhTitle, type, team, season, sources, extra = {}) => ({
  id, title, zhTitle, type, team, season, sources, ...extra
});

export const honours = [
  // 7x Formula One World Drivers' Championships
  honour('wdc-2008', 'FIA Formula One World Drivers’ Champion', 'F1 世界车手总冠军', 'wdc', 'mclaren', '2008', ['f1db', 'mclaren', 'wiki2008'], { note: ['Clinched by 1 point (98–97) on the final corner at Interlagos.', '巴西收官战最后一弯惊险夺得 P5，以 1 分（98–97）险胜马萨首封世界冠军。'] }),
  honour('wdc-2014', 'FIA Formula One World Drivers’ Champion', 'F1 世界车手总冠军', 'wdc', 'mercedes', '2014', ['f1db', 'mercedes', 'wiki2014']),
  honour('wdc-2015', 'FIA Formula One World Drivers’ Champion', 'F1 世界车手总冠军', 'wdc', 'mercedes', '2015', ['f1db', 'mercedes', 'wiki2015']),
  honour('wdc-2017', 'FIA Formula One World Drivers’ Champion', 'F1 世界车手总冠军', 'wdc', 'mercedes', '2017', ['f1db', 'mercedes', 'wiki2017']),
  honour('wdc-2018', 'FIA Formula One World Drivers’ Champion', 'F1 世界车手总冠军', 'wdc', 'mercedes', '2018', ['f1db', 'mercedes', 'wiki2018']),
  honour('wdc-2019', 'FIA Formula One World Drivers’ Champion', 'F1 世界车手总冠军', 'wdc', 'mercedes', '2019', ['f1db', 'mercedes', 'wiki2019']),
  honour('wdc-2020', 'FIA Formula One World Drivers’ Champion', 'F1 世界车手总冠军', 'wdc', 'mercedes', '2020', ['f1db', 'mercedes', 'wiki2020'], { note: ['Equalled Michael Schumacher’s all-time record of 7 world titles.', '追平迈克尔·舒马赫保持的 7 冠历史纪录。'] }),

  // World Championship Top-3 Finishes
  honour('wdc-2007-p2', 'Formula One World Championship · Runner-up (P2)', 'F1 年度车手总亚军', 'championship', 'mclaren', '2007', ['f1db', 'wiki2007'], { note: ['Lost rookie title by 1 point (109 vs Kimi Räikkönen’s 110).', '新秀赛季仅以 1 分之差惜败莱科宁屈居亚军（109 分）。'] }),
  honour('wdc-2016-p2', 'Formula One World Championship · Runner-up (P2)', 'F1 年度车手总亚军', 'championship', 'mercedes', '2016', ['f1db', 'wiki2016'], { note: ['10 wins & 12 poles; finished 5 points behind teammate Nico Rosberg (380–385).', '单季 10 胜 12 杆，最终 5 分之差惜败队友罗斯伯格。'] }),
  honour('wdc-2021-p2', 'Formula One World Championship · Runner-up (P2)', 'F1 年度车手总亚军', 'championship', 'mercedes', '2021', ['f1db', 'wiki2021'], { note: ['Finished 8 points behind Max Verstappen (387.5–395.5) after controversial Abu Dhabi finale.', '阿布扎比收官争议后以 387.5 分居亚军。'] }),
  honour('wdc-2023-p3', 'Formula One World Championship · Third Place (P3)', 'F1 年度车手季军', 'championship', 'mercedes', '2023', ['f1db', 'wiki2023'], { note: ['Best of the rest behind dominant Red Bull Racing with 234 points.', '驾驶梅赛德斯 W14 稳居年度第三（234 分）。'] }),
  honour('wdc-2026-p3', 'Formula One World Championship · Third Place (P3*)', 'F1 年度车手积分榜前三（进行中）', 'championship', 'ferrari', '2026', ['f1db', 'wiki2026'], { provisional: true, note: ['Provisional P3 (267 points) through Round 21 Las Vegas GP ahead of Qatar & Abu Dhabi.', '截至 2026-11-27 第 21 站拉斯维加斯后暂列积分榜第 3（267 分）。'] }),

  // Individual Awards, FIA Trophies & Junior Championships
  honour('laureus-2020', 'Laureus World Sportsman of the Year', '劳伦斯世界体育奖·年度最佳男运动员', 'individual', 'mercedes', '2020', ['laureus', 'wikiAchieve'], { shared: true, note: ['Joint winner alongside Lionel Messi in 2020.', '2020 年与梅西共同荣膺劳伦斯最佳男运动员奖。'] }),
  honour('laureus-breakthrough-2008', 'Laureus World Breakthrough of the Year', '劳伦斯世界体育奖·年度最佳突破奖', 'individual', 'mclaren', '2008', ['wikiHamilton', 'laureus']),
  ...['2014', '2020'].map(s => honour(`bbc-spoty-${s}`, 'BBC Sports Personality of the Year', 'BBC 年度体育人物', 'individual', 'mercedes', s, ['bbcSpoty', 'wikiAchieve'])),
  ...['2015', '2016', '2017', '2018'].map(s => honour(`fia-pole-${s}`, 'FIA Pole Position Trophy / Pole Award', 'FIA 年度杆位大奖', 'individual', 'mercedes', s, ['fiaPortal', 'wikiAchieve'])),
  ...['2014', '2015', '2017', '2019', '2020'].map(s => honour(`dhl-fl-${s}`, 'DHL Fastest Lap Award', 'DHL 年度最快圈速奖', 'individual', 'mercedes', s, ['wikiHamilton', 'f1db'])),
  ...['2007', '2008', '2012', '2014', '2015', '2016', '2017', '2018', '2019', '2020', '2021', '2023'].map(s =>
    honour(`hawthorn-${s}`, 'Hawthorn Memorial Trophy', '霍索恩纪念杯（英联邦年度最佳F1车手）', 'individual', Number(s) < 2013 ? 'mclaren' : 'mercedes', s, ['wikiHamilton', 'wikiAchieve'])
  ),
  honour('bandini-2009', 'Lorenzo Bandini Trophy', '洛伦佐·班迪尼奖', 'individual', 'mclaren', '2009', ['wikiHamilton', 'wikiAchieve']),
  honour('fia-action-2022', 'FIA Action of the Year', 'FIA 年度最佳超车/瞬间奖', 'individual', 'mercedes', '2022', ['wikiAchieve']),
  honour('gp2-2006', 'GP2 Series Champion', 'GP2 系列赛总冠军', 'individual', null, '2006', ['wikiGp2', 'wikiHamilton', 'laureus'], { note: ['Rookie champion with ART Grand Prix (5 wins, 114 pts), earning 2007 McLaren F1 drive.', '效力 ART Grand Prix 新秀夺冠（5 胜），赢得 2007 年迈凯伦正式席位。'] }),
  honour('f3-euro-2005', 'Formula 3 Euro Series Champion', 'F3 欧洲系列赛总冠军', 'individual', null, '2005', ['wikiHamilton', 'laureus'], { note: ['15 victories in 20 races with ASM Formule 3.', '代表 ASM Formule 3 20 战 15 胜压倒性夺冠。'] }),
  honour('fr-uk-2003', 'British Formula Renault 2.0 Champion', '英国雷诺方程式 2.0 总冠军', 'individual', null, '2003', ['wikiHamilton'], { note: ['10 wins from 15 races.', '15 战 10 胜锁定英国雷诺方程式年度冠军。'] }),

  // British Royal Orders & International State Honours
  honour('knight-2021', 'Knight Bachelor (Sir Lewis Hamilton)', '大英帝国下级勋位爵士（Knight Bachelor）', 'order', 'mercedes', '2021', ['wikiHamilton', 'wikiAchieve'], { note: ['Awarded in the 2021 New Year Honours and invested at Windsor Castle.', '名列 2021 新年授勋名单受封爵士，于温莎城堡授衔。'] }),
  honour('mbe-2009', 'Member of the Order of the British Empire (MBE)', '大英帝国员佐勋章（MBE）', 'order', 'mclaren', '2009', ['wikiHamilton', 'wikiAchieve'], { note: ['Awarded in the 2009 New Year Honours after his maiden world title.', '2008 年夺得首个 F1 世界冠军后荣膺 MBE 勋章。'] }),
  honour('brazil-citizen-2022', 'Honorary Citizen of Brazil', '巴西国家荣誉公民', 'order', 'mercedes', '2022', ['wikiAchieve'], { note: ['Conferred by the Brazilian Chamber of Deputies in Brasília in Nov 2022.', '2022 年 11 月获巴西众议院授予荣誉公民称号。'] })
];

const event = (id, date, team, type, title, text, sources, url) => ({ id, date, team, type, title, text, sources, url });

export const timeline = [
  event('born-stevenage', '1985-01-07', null, 'debut', ['Born in Stevenage, Hertfordshire', '出生于英国斯蒂夫尼奇'], ['Lewis Carl Davidson Hamilton is born in Stevenage; his father Anthony will later juggle multiple jobs to fund his karting.', '刘易斯·汉密尔顿生于英格兰斯蒂夫尼奇；父亲安东尼随后身兼数职打工筹款，支持年幼的他征战卡丁赛场。'], ['wikiHamilton'], '/journey#born-1985'),
  event('dennis-encounter-1995', '1995-12', null, 'junior', ['Meets Ron Dennis at the Autosport Awards', '10 岁结识罗恩·丹尼斯：立约未来驾驶迈凯伦'], ['After winning the British Cadet Karting title at age 10, Hamilton tells McLaren boss Ron Dennis he wants to drive his F1 cars one day.', '10 岁夺得英国青少年组卡丁全国冠军后，在颁奖晚宴主动走向迈凯伦领队罗恩·丹尼斯立下“十年后驾驶您的赛车”之约。'], ['wikiHamilton'], '/journey#dennis-1995'),
  event('mclaren-young-driver-1998', '1998', 'mclaren', 'transfer', ['Signed to McLaren Young Driver Programme', '13 岁正式签约迈凯伦青训体系'], ['Ron Dennis signs Hamilton to McLaren-Mercedes’s young driver support scheme at 13, making him the youngest driver under F1 team contract.', '13 岁获迈凯伦-梅赛德斯签下青训扶持合约，成为当时最年轻的 F1 厂商签约新星。'], ['wikiHamilton'], '/journey#mclaren-academy-1998'),
  event('gp2-title-2006', '2006-09', 'mclaren', 'junior', ['Wins rookie GP2 Series Championship', '新秀赛季夺得 GP2 总冠军'], ['Secures the 2006 GP2 title with ART Grand Prix to clinch a McLaren Formula One seat.', '代表 ART 车队在新秀赛季夺得 GP2 总冠军，正式叩开 F1 大门。'], ['wikiGp2', 'laureus'], '/journey#gp2-2006'),
  event('f1-debut-2007', '2007-03-18', 'mclaren', 'debut', ['F1 debut podium in Melbourne', '澳大利亚大奖赛 F1 首秀登台（季军）'], ['Finishes P3 on debut in Australia, launching a record run of 9 consecutive podiums.', '在墨尔本完成 F1 首秀并登上领奖台（第 3 名），开启连续 9 站登台的历史新秀纪录。'], ['f1db', 'wiki2007'], '/races/2007-03-18-australia'),
  event('first-win-2007', '2007-06-10', 'mclaren', 'milestone', ['Maiden pole & victory in Montreal', '加拿大大奖赛斩获 F1 首杆与生涯第 1 胜'], ['Hamilton claims his first Formula One pole and win at Circuit Gilles Villeneuve.', '于蒙特利尔维伦纽夫赛道锁定首个杆位并赢下个人第 1 座 F1 分站冠军。'], ['f1db', 'wikiWinners'], '/wins/1'),
  event('china-gravel-2007', '2007-10-07', 'mclaren', 'dnf', ['Shanghai pit-entry DNF & 1-point title loss', '上海退赛与新秀季 1 分惜败总冠军'], ['Worn tyres pitch Hamilton into the Shanghai pit-lane gravel trap (DNF); two weeks later he misses the 2007 title by 1 point in Brazil.', '在几乎触手可及的新秀首冠前夜因轮胎磨损滑进上海维修区通道砂石区退赛，最终在巴西站以 1 分之差屈居总亚军。'], ['f1db', 'wiki2007'], '/races/2007-10-07-china'),
  event('first-title-2008', '2008-11-02', 'mclaren', 'honour', ['Maiden World Championship in Interlagos finale', '巴西收官战最后一弯首夺世界冠军'], ['Overtakes Timo Glock on the final corner to finish P5 and clinch the 2008 crown by 1 point.', '雨中最后一弯超越格洛克升至第 5，以 98–97 险胜马萨首封世界冠军。'], ['f1db', 'mclaren', 'wiki2008'], '/races/2008-11-02-brazil'),
  event('singapore-dnf-2012', '2012-09-23', 'mclaren', 'dnf', ['Singapore gearbox failure while leading', '新加坡领跑时变速箱故障退赛（离队转折）'], ['Mechanical DNF while leading comfortably seals his resolve to leave McLaren for Mercedes for 2013.', '从杆位领跑退赛后促使汉密尔顿下定决心接受尼基·劳达邀约，于 2013 年转投梅赛德斯。'], ['f1db', 'wiki2012'], '/races/2012-09-23-singapore'),
  event('mercedes-move-2013', '2013-03-17', 'mercedes', 'transfer', ['Joins Mercedes amid widespread scepticism', '转投梅赛德斯：质疑声中开启银箭首秀'], ['Critics question leaving McLaren for Mercedes, yet Hamilton takes five poles and his first Silver Arrows win in Hungary by mid-season.', '在普遍不看好的舆论中转投梅赛德斯，首季即轰下 5 个杆位并于匈牙利斩获银箭首胜。'], ['f1db', 'mercedes'], '/career/mercedes'),
  event('malaysia-blowout-2016', '2016-10-02', 'mercedes', 'dnf', ['Sepang engine blowout in 2016 title fight', '马来西亚雪邦爆缸退赛痛失争冠主动'], ['Leading comfortably with 15 laps left when his power unit fails; misses the 2016 title by 5 points despite winning the final four races.', '雪邦赛道领跑时引擎突发爆缸，尽管随后四连胜收官仍以 5 分差距丢冠。'], ['f1db', 'wiki2016'], '/races/2016-10-02-malaysia'),
  event('hockenheim-recovery-2018', '2018-07-22', 'mercedes', 'milestone', ['P14-to-P1 comeback in German rain', '霍根海姆雨战 P14 发车逆转夺冠'], ['Bounces back from a double DNF at Austria 21 days earlier to win the German GP from 14th on the grid.', '距奥地利站双车机械退赛仅 21 天后，在德国大雨中自第 14 位发车逆转封王。'], ['f1db', 'wiki2018'], '/races/2018-07-22-germany'),
  event('knighthood-2021', '2021-01-01', 'mercedes', 'honour', ['Knighted in the 2021 New Year Honours', '获封大英帝国下级勋位爵士（Sir Lewis）'], ['Created a Knight Bachelor for services to motorsport.', '因在赛车运动的杰出贡献在 2021 新年授勋名单受封爵士。'], ['wikiHamilton', 'wikiAchieve'], '/honours#knight-2021'),
  event('abu-dhabi-2021', '2021-12-12', 'mercedes', 'setback', ['Abu Dhabi finale defeat & onset of 945-day drought', '阿布扎比争议收官痛失八冠，开启漫长低谷'], ['Loses lead on final lap after controversial late Safety Car procedure; triggers a 945-day, 56-race wait for his next win.', '阿布扎比收官战最后一圈遭遇极具争议的安全车重启逆转，与史无前例第八冠擦肩而过，并随之进入长达 945 天的无胜谷底。'], ['f1db', 'wiki2021'], '/races/2021-12-12-abu-dhabi'),
  event('silverstone-2024', '2024-07-07', 'mercedes', 'milestone', ['Record 9th British GP victory breaks 945-day drought', '银石 9 胜加冕：泪洒主场终结 945 天 56 场冠军荒'], ['Beats Verstappen and Norris in mixed conditions for win No. 104 — his emotional ninth triumph at Silverstone.', '历经 945 天、56 场无胜等待后在银石雨水变局中重夺冠军（生涯第 104 胜），刷新同一赛道最多胜历史纪录。'], ['f1db', 'openf1', 'mercedes'], '/races/2024-07-07-great-britain'),
  event('ferrari-2025-sprint', '2025-03-23', 'ferrari', 'setback', ['Shanghai Sprint victory & Sunday DSQ at Ferrari', '披红袍夺中国站冲刺赛首胜，周日正赛因底板磨损 DSQ'], ['Takes Scuderia Ferrari Sprint victory in round two before post-race plank-wear DSQ during a podiumless 2025 debut campaign.', '加盟法拉利第 2 站即赢下上海冲刺赛冠军，但周日正赛遭遇底板磨损取消成绩，2025 适应期全程无正赛领奖台。'], ['f1db', 'openf1', 'ferrari'], '/races/2025-03-23-china'),
  event('las-vegas-2026', '2026-11-22', 'ferrari', 'milestone', ['2026 Round 21 cut-off · P3 in WDC standings', '截至 2026 第 21 站拉斯维加斯站：暂列年度积分榜第 3'], ['Completes 401st F1 Grand Prix start through Las Vegas 2026 with 267 points, following maiden Ferrari GP win #106 and 105th pole in Mexico.', '完成 2026 巴塞罗那法拉利首胜（#106）与墨西哥第 105 杆后，截至 11 月 22 日拉斯维加斯第 401 场正赛暂以 267 分位列年度第三。'], ['f1db', 'openf1', 'wiki2026'], '/races/2026-11-22-las-vegas'),
  ...records.map(r => event(r.id, r.date, r.team, r.type, r.title, r.detail, r.sources, `/records/${r.id}`))
].sort((a, b) => b.date.localeCompare(a.date));

export const issues = [
  {
    id: 'C-001',
    status: 'open',
    title: ['2026 season cut-off (Round 21 · 27 Nov 2026)', '2026 赛季统计截止至第 21 站（2026-11-27）'],
    text: ['Includes all 21 held rounds of the 2026 World Championship through Las Vegas (22 Nov UTC / 21 Nov local) and incorporates the cancellation of the Saudi GP and relocation of the Bahrain GP to Sepang (4 Oct). Qatar (29 Nov) and Abu Dhabi (6 Dec) take place after the cut-off.', '收录截至 2026 年 11 月 22 日（拉斯维加斯站，当地时间 11 月 21 日夜赛）已举办的全部 21 站比赛（含沙特站取消及 10 月 4 日巴林站迁至雪邦举办的调整）；第 22 站卡塔尔（11-29）与第 23 站阿布扎比（12-06）将在截至日后举行。'],
    sources: ['f1db', 'openf1', 'wiki2026']
  },
  {
    id: 'C-002',
    status: 'resolved',
    title: ['2012 Spanish GP qualifying exclusion (Pole Count = 105)', '2012 西班牙站排位取消成绩不计入 105 杆'],
    text: ['Hamilton set the fastest Q3 time at Catalunya in 2012 (1:21.707) but was excluded for failing to return with a required 1-litre fuel sample, starting 24th. Official FIA statistics credit pole to Pastor Maldonado and keep Hamilton’s career pole total at 105.', '2012 年西班牙站汉密尔顿跑出 Q3 最快单圈，但因未能提供足额赛后油样被 FIA 取消排位成绩退至末位发车。官方杆位记归马尔多纳多，本档案遵循 FIA 口径不计入 105 杆。'],
    sources: ['f1db', 'wiki2012', 'wikiPoles', 'fiaPortal']
  },
  {
    id: 'C-003',
    status: 'resolved',
    title: ['Disqualifications vs Sprint points retention (2009 AUS · 2023 USA · 2025 CHN)', '正赛取消成绩（DSQ）与冲刺赛积分保留口径'],
    text: ['Post-race disqualifications void Grand Prix classification and GP points (0.0), while Sprint race points remain unaffected. In 2023 USA (Austin) Hamilton retained P2 Sprint points (7.0) and in 2025 China (Shanghai) he retained his Sprint victory points (8.0); OpenF1 omits the DSQ flag for 2023 Austin while correctly listing 0 points.', '正赛赛后 DSQ 仅清零大奖赛名次与正赛积分（gpPoints = 0），同一周末已产生的冲刺赛得分独立保留：2023 美国奥斯汀保留冲刺赛 P2 的 7 分，2025 中国上海保留冲刺赛 P1 的 8 分（另注：OpenF1 2023 奥斯汀正赛仅标 0 分未置 dsq 布尔值，档案以 F1DB 与 FIA 裁决为准）。'],
    sources: ['f1db', 'openf1', 'wiki2023', 'wiki2025']
  },
  {
    id: 'C-004',
    status: 'resolved',
    title: ['2021–2022 Sprint grid vs official Pole statistics', '2021–2022 年早期冲刺赛周末的官方杆位归属'],
    text: ['In 2021 the Sprint result and applicable penalties set the Grand Prix grid and its pole position. At Silverstone, Hamilton was fastest in Friday qualifying and started the Grand Prix second after Verstappen won the Sprint and claimed pole. In 2022 the Friday qualifying winner received pole honours while the Sprint result still set the Grand Prix grid, subject to penalties.', '2021 年，冲刺赛结果和罚退共同决定正赛发车顺位及杆位。英国站汉密尔顿周五排位第一，维斯塔潘赢得冲刺赛并取得正赛杆位，汉密尔顿正赛从第二位起步。2022 年改由周五排位第一获得杆位荣誉，正赛发车顺位仍由冲刺赛结果和罚退决定。'],
    sources: ['f1db', 'f1Pole2021', 'f1Sprint2022']
  },
  {
    id: 'C-005',
    status: 'resolved',
    title: ['48 consecutive rounds vs 54 consecutive starts in the points', '2020 萨基尔缺赛与连续 48 场 / 54 次出场得分口径说明'],
    text: ['Missing the 2020 Sakhir GP (Round 16) due to COVID-19 separates Hamilton’s official 48 consecutive World Championship Grands Prix in the points (2018 Britain – 2020 Bahrain) from his 54 consecutive entered Grand Prix starts scoring points (2018 Britain – 2021 Monaco). Career entries and starts both stand identically at 401 because he withdrew prior to Sakhir.', '因确诊新冠缺席 2020 年萨基尔大奖赛（当季第 16 站未报名参赛），汉密尔顿在「连续举办分站全勤得分」榜单为 48 场（2018 英国至 2020 巴林），而在「个人连续实际发车场次得分」口径上延续至 2021 摩纳哥共 54 场。因萨基尔未报名出战，个人F1总参赛场次与总发车次数同为 401 场。'],
    sources: ['f1db', 'wikiRecords', 'wiki2020']
  },
  {
    id: 'C-006',
    status: 'resolved',
    title: ['2021 Belgian GP half-points & 5,285.5 total', '2021 比利时斯帕半数积分（7.5 分）与生涯 0.5 分来源'],
    text: ['The rain-shortened 2021 Belgian Grand Prix awarded half points to the top ten; Hamilton’s P3 classification yielded 7.5 points, accounting for the .5 in his 5,285.5 career points total (matching F1DB standings across every season 2007–2026).', '2021 年比利时站因暴雨未能进行完整赛程而减半授分，汉密尔顿获第 3 名记 7.5 分，系其生涯 5,285.5 总积分中唯一的小数尾差来源。'],
    sources: ['f1db', 'wiki2021']
  }
];
