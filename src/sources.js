import { currentRelease } from './changelog.js';
import extraSources from './data/extraSources.json' with { type: 'json' };

export const reviewed = currentRelease.reviewed ?? currentRelease.date;

const source = (publisher, title, url, scope, checked = '2026-11-27') => ({ publisher, title, url, scope, checked });
const auditSource = (publisher, title, url, scope) => source(publisher, title, url, scope, reviewed);

const wikiSeasonSources = Object.fromEntries(
  Array.from({ length: 20 }, (_, i) => {
    const year = String(2007 + i);
    return [
      `wiki_${year}`,
      source(
        'Wikipedia',
        `${year} Formula One World Championship`,
        `https://en.wikipedia.org/wiki/${year}_Formula_One_World_Championship`,
        [`${year} Grand Prix calendar, entrants and championship standings`, `${year} 赛季大奖赛赛程、参赛名单与年度积分榜`]
      )
    ];
  })
);

const curatedSources = {
  f1Italy2009: auditSource('Formula 1', '2009 Italian Grand Prix · race result',
    'https://www.formula1.com/en/results/2009/races/855/italy/race-result', ['P12 and DNF', '第 12 名并退赛']),
  f1Spain2010: auditSource('Formula 1', '2010 Spanish Grand Prix · race result',
    'https://www.formula1.com/en/results/2010/races/864/spain/race-result', ['P14 and DNF', '第 14 名并退赛']),
  f1Europe2012: auditSource('Formula 1', '2012 European Grand Prix · race result',
    'https://www.formula1.com/en/results/2012/races/17/europe/race-result', ['P19 and DNF', '第 19 名并退赛']),
  f1AbuDhabi2022: auditSource('Formula 1', '2022 Abu Dhabi Grand Prix · race result',
    'https://www.formula1.com/en/results/2022/races/1138/united-arab-emirates/race-result', ['P18 and DNF', '第 18 名并退赛']),
  mercedesAbuDhabi2022: auditSource('Mercedes-AMG Petronas', '2022 Abu Dhabi Grand Prix · team report',
    'https://www.mercedesamgf1.com/news/george-finishes-fifth-in-final-race-of-the-season', ['Loss of hydraulic pressure', '液压压力丧失']),
  fiaBelgium2024: auditSource('FIA', '2024 Belgian Grand Prix · final race classification',
    'https://www.fia.com/sites/default/files/decision-document/2024%20Belgian%20Grand%20Prix%20-%20Final%20Race%20Classification.pdf',
    ['Final win classification and 0.647-second gap to Piastri', '最终名次及领先皮亚斯特里 0.647 秒']),
  f1Pole2021: auditSource('Formula 1', '2021 pole positions',
    'https://www.formula1.com/en/results/2021/awards/pole-positions', ['Official 2021 British Grand Prix pole', '2021 英国大奖赛杆位归属']),
  f1Sprint2022: auditSource('Formula 1', '2022 Sprint format explained',
    'https://www.formula1.com/en/latest/article/how-does-the-f1-sprint-work-the-format-explained-ahead-of-imola.4ep6uU8VYFMgftvTYxkZdI.html.4ep6uU8VYFMgftvTYxkZdI',
    ['2021 and 2022 Sprint pole and grid rules', '2021 与 2022 冲刺赛杆位及发车规则']),
  mercedesPodium200: auditSource('Mercedes-AMG Petronas', '2024 Hungary · Hamilton’s 200th podium',
    'https://www.mercedesamgf1.com/reports/hungarian-gp-lewis-secures-200th-grand-prix-podium', ['Location of career podium No. 200', '生涯第 200 次登台地点']),
  f1CareerRecords2026: auditSource('Formula 1', 'Lewis Hamilton’s career records in numbers',
    'https://www.formula1.com/en/latest/article/in-numbers-the-incredible-records-hamilton-holds-ahead-of-his-400th-grand-prix.1yNnQ8vuefRFhQj4AprTh0.1yNnQ8vuefRFhQj4AprTh0',
    ['First Ferrari Grand Prix win and career pole No. 105', '法拉利正赛首胜及生涯第 105 杆']),
  f1Results2012: auditSource('Formula 1', '2012 Lewis Hamilton · race-by-race results',
    'https://www.formula1.com/en/results/2012/drivers/LEWHAM01/lewis-hamilton', ['2012 retirement count and dates', '2012 赛季退赛数及日期']),
  mercedesMove2012: auditSource('Mercedes-AMG Petronas', 'Hamilton to Mercedes · team announcement (reprinted)',
    'https://racingnews.co/2012/09/28/f1-lewis-hamilton-moving-to-mercedes-perez-to-mclaren/', ['28 September 2012 transfer announcement', '2012 年 9 月 28 日转会公告']),
  f1db: auditSource(
    'F1DB',
    'F1DB Open Formula One Database (v2026.23.0)',
    'https://github.com/f1db/f1db/releases/tag/v2026.23.0',
    ['Full race-by-race F1 entrants, qualifying, sprint results, fastest laps, standings and circuits through 2026 Rd 23 finale', '截至 2026 赛季阿布扎比收官战（第 23 站）的全部 F1 正赛、排位、冲刺赛、最快圈速、积分榜与赛道主库']
  ),
  openf1: source(
    'OpenF1',
    'OpenF1 Timing & Telemetry API (2023–2026)',
    'https://api.openf1.org/v1/sessions',
    ['Session classifications and starting grids for modern F1 seasons (2023–2026)', '2023–2026 现代赛季官方计时结果与发车顺位交叉核验']
  ),
  f1Driver: auditSource(
    'Formula 1',
    'Lewis Hamilton · Official F1 Driver Profile',
    'https://www.formula1.com/en/drivers/lewis-hamilton',
    ['Official F1 biography, championships and driver records overview', 'F1 官方车手档案、世界冠军与纪录概览']
  ),
  fiaPortal: source(
    'FIA',
    'Federation Internationale de l’Automobile',
    'https://www.fia.com/',
    ['FIA World Drivers’ Championship regulations, classifications and FIA Pole Position Trophy rules', 'FIA 世界车手锦标赛规程、官方赛果与杆位奖口径']
  ),
  wikiHamilton: source(
    'Wikipedia',
    'Lewis Hamilton',
    'https://en.wikipedia.org/wiki/Lewis_Hamilton',
    ['Biographical chronology, junior karting/GP2 career, team moves and F1 season summary', '早年卡丁车与 GP2 经历、生平年份、车队转会与 F1 生涯汇总']
  ),
  wikiAchievements: source(
    'Wikipedia',
    'List of career achievements by Lewis Hamilton',
    'https://en.wikipedia.org/wiki/List_of_career_achievements_by_Lewis_Hamilton',
    ['Indexed Grand Prix victories, pole positions, Grand Chelems, records and major awards', '分站胜场、杆位、大满贯、官方纪录与重大奖项清单']
  ),
  wikiRecords: source(
    'Wikipedia',
    'List of Formula One driver records',
    'https://en.wikipedia.org/wiki/List_of_Formula_One_driver_records',
    ['All-time Formula One driver benchmarks and prior record holders', 'F1 历史车手纪录与原纪录保持者基准对照']
  ),
  wikiWinners: source(
    'Wikipedia',
    'List of Formula One Grand Prix winners',
    'https://en.wikipedia.org/wiki/List_of_Formula_One_Grand_Prix_winners',
    ['Cross-check of career Grand Prix victory count', 'F1 历史分站冠军总数交叉核验']
  ),
  wikiPoles: source(
    'Wikipedia',
    'List of Formula One polesitters',
    'https://en.wikipedia.org/wiki/List_of_Formula_One_polesitters',
    ['Cross-check of career Formula One pole position count', 'F1 历史杆位总数交叉核验']
  ),
  wikiGp2: source(
    'Wikipedia',
    '2006 GP2 Series',
    'https://en.wikipedia.org/wiki/2006_GP2_Series',
    ['Rookie 2006 GP2 Series title campaign with ART Grand Prix', '2006 年代表 ART Grand Prix 新秀赛季夺得 GP2 总冠军记录']
  ),
  ...wikiSeasonSources,
  mclaren: source(
    'McLaren Racing',
    'McLaren Formula 1 Heritage (2007–2012)',
    'https://www.mclaren.com/racing/formula-1/',
    ['McLaren Racing era context (2007–2012) and 2008 championship', '2007–2012 McLaren 时期与 2008 年首冠背景']
  ),
  mercedes: source(
    'Mercedes-AMG Petronas',
    'Mercedes-AMG Petronas F1 Team (2013–2024)',
    'https://www.mercedesamgf1.com/',
    ['Mercedes era context (2013–2024), six titles and 84 constructor wins', '2013–2024 梅赛德斯时期、六座世界冠军与 84 场分站胜场背景']
  ),
  ferrari: source(
    'Scuderia Ferrari',
    'Scuderia Ferrari HP (2025–2026)',
    'https://www.ferrari.com/en-EN/formula1',
    ['Scuderia Ferrari chapter (2025–2026)', '2025–2026 法拉利红色时期车队资料']
  ),
  laureus: source(
    'Laureus',
    'Lewis Hamilton · Laureus Ambassador & 2020 Winner',
    'https://www.laureus.com/ambassadors/lewis-hamilton',
    ['2020 Laureus World Sportsman of the Year and junior single-seater citations', '2020 年劳伦斯世界体育奖年度最佳男运动员与早年低级别赛事核对']
  ),
  bbcSpoty: source(
    'BBC Sport',
    'BBC Sports Personality of the Year Archive',
    'https://www.bbc.co.uk/sport/sports-personality',
    ['BBC Sports Personality of the Year winners (2014 & 2020)', '2014 与 2020 年 BBC 年度体育人物奖项核对']
  )
};

export const sources = { ...extraSources, ...curatedSources };
