export const releases = [
  {
    version: '0.3.1',
    date: '2026-12-30',
    reviewed: '2026-12-26',
    summary: ['More accurate search and consistent wording. No career data changed.', '搜索更准，用词与颜色统一，生涯数据没有改动。'],
    changes: [
      ['Searching a place with a year, such as Silverstone 2019, now finds that year only. P1 no longer includes P10 to P19.',
        '搜索「银石 2019」这类地点加年份，只显示对应年份；搜索 P1 不再混入 P10 至 P19。'],
      ['Wins are green and podiums bronze in season calendars, matching the race list.',
        '赛季页的夺冠与领奖台颜色，和比赛列表保持一致。'],
      ['Chinese wording is consistent across the site, circuit names no longer repeat in Traditional Chinese, and spacing on race pages is fixed.',
        '统一「比赛」「胜场」「发车」等用词，修复繁体版赛道名重复与分站页间距。']
    ],
    sources: ['f1db']
  },
  {
    version: '0.3.0',
    date: '2026-12-29',
    reviewed: '2026-12-26',
    summary: ['Explore Hamilton’s career by championship season and Grand Prix weekend.', '按车手冠军赛季和大奖赛周末浏览汉密尔顿的生涯。'],
    changes: [
      ['Open a championship year from the home page or search for a round such as 2025 R02.',
        '首页可直接打开七个夺冠赛季，也能搜索「2025 第2站」这样的分站。'],
      ['Qualifying, starting grid, race classification and Sprint results have separate fields on race pages and posters.',
        '分站页和海报分别列出排位、发车、正赛和冲刺赛成绩，区分正赛积分与周末总积分。'],
      ['Season calendars follow official round numbers. Teammate comparisons use shared starts. Analysis excludes pit lane starts and retirements from positions gained.',
        '赛历保留实际分站编号，队友交锋按共同参赛场次统计。维修区发车和退赛不计入净升位。']
    ],
    sources: ['f1db']
  },
  {
    version: '0.2.6',
    date: '2026-12-29',
    reviewed: '2026-12-26',
    summary: ['Faster ways to find races, wins and circuits. No career data changed.', '精简比赛、胜场和赛道的查找操作，生涯数据保持不变。'],
    changes: [
      ['Race lists show the finish and points together. Search for a circuit in Filters to preview the matching races.',
        '比赛列表集中展示完赛名次与积分。在筛选中搜索赛道，选中后可预览场次。'],
      ['Enter a win number such as #100 in Search or Wins to go straight to that victory.',
        '在全站搜索或胜场页输入 #100 或「第100胜」，即可直达该场胜利。'],
      ['Season comparison keeps your picks. In Analytics you can browse other races while one is pinned.',
        '切换赛季列表和比较页时保留已选赛季。在数据分析里固定一场比赛后，仍可翻页查看其他分站。']
    ],
    sources: ['f1db']
  },
  {
    version: '0.2.5',
    date: '2026-12-26',
    summary: ['A globe icon for the language menu. No career data changed.', '语言菜单改用地球图标，生涯数据没有改动。'],
    changes: [
      ['The tools at the top right are now all icons, evenly spaced. Tap the globe to choose a language; the current one is ticked.',
        '右上角的工具统一为图标，间距一致；点地球选择语言，当前语言带勾。']
    ],
    sources: ['f1db']
  },
  {
    version: '0.2.4',
    date: '2026-12-26',
    summary: ['A liquid glass tab bar on phones. No career data changed.', '手机底部标签栏换成液态玻璃效果，生涯数据没有改动。'],
    changes: [
      ['The bottom bar now bends the page behind it. Hold it and the selection lifts into a lens; drag to another section and let go to open it.',
        '底部标签栏会折射后面的页面内容；按住时选中项浮起成放大镜，拖到其他栏目松手即可打开。'],
      ['Based on Liquid Glass UI (MIT licence).', '效果基于开源组件 Liquid Glass UI（MIT 许可）。']
    ],
    sources: ['f1db']
  },
  {
    version: '0.2.3',
    date: '2026-12-25',
    summary: ['A new home page photo. No career data changed.', '更换首页主图，生涯数据没有改动。'],
    changes: [
      ['The home page, shared-link preview and default poster now use a June 2025 portrait of Hamilton outside 10 Downing Street, with a separate closer crop for phones.',
        '首页、分享链接预览与默认海报改用 Hamilton 2025 年 6 月在唐宁街 10 号门前的照片，手机版另作近景裁切。']
    ],
    sources: ['f1db']
  },
  {
    version: '0.2.2',
    date: '2026-12-25',
    summary: ['A colour scheme of its own: helmet yellow on carbon black. No career data changed.', '换上专属配色：头盔黄与碳黑，生涯数据没有改动。'],
    changes: [
      ['Yellow, after the helmet Hamilton has worn since karting, now marks the headline win count, main buttons, current tabs and key links. Backgrounds are neutral in both light and dark modes.',
        '黄色取自 Hamilton 从卡丁车时期就戴的头盔，用于首页胜场数、主要按钮、当前标签与重点链接；浅色与深色模式的底色都改为中性色。'],
      ['Orange, teal and red now stand only for McLaren, Mercedes and Ferrari, so interface colours no longer look like team data.',
        '橙、绿、红只代表迈凯伦、梅赛德斯与法拉利，界面颜色不再与车队数据混淆。'],
      ['The site icon is now a yellow 44 on black.', '网站图标改为黑底黄字的 44。']
    ],
    sources: ['f1db']
  },
  {
    version: '0.2.1',
    date: '2026-12-25',
    summary: ['Layout, wording and display fixes across the site; no career data changed.', '修正全站的版式、用语与显示错误，生涯数据没有改动。'],
    changes: [
      ['Restored the race page header, the season rows on phones and the win colours in the heatmap. Retired and disqualified results now fit their labels.',
        '修复比赛详情页头部、手机端赛季列表与热力墙的胜场颜色；「退赛」「取消成绩」标签不再溢出。'],
      ['Corrected the title count on the honours poster, the 5,301.5 career points shown as 5,302, and retirement wording on race posters.',
        '更正荣誉海报的世界冠军数量、被显示为 5,302 的生涯总积分（应为 5,301.5），以及退赛场次海报的文字。'],
      ['Simplified Chinese wording throughout and used Chinese team names consistently in the Chinese versions.',
        '简化全站中文用语，中文界面统一使用中文车队名。']
    ],
    sources: ['f1db']
  },
  {
    version: '0.2.0',
    date: '2026-12-25',
    summary: ['Full 2026 season completion (23 rounds through Abu Dhabi) and full Kane-aligned redesign: Liquid Glass navigation, shareable data posters, 3-mode career output charts and plain-Chinese UI copy.',
      '补全 2026 赛季全部 23 站收官数据（含卡塔尔与阿布扎比），并同步全新导航架构、液态玻璃动效、数据分享海报、三模式生涯产出图与直白中文文案。'],
    changes: [
      ['Completed the 2026 World Championship using F1DB v2026.23.0: 403 starts, 106 wins, 105 poles (No. 105 in Mexico City), 209 podiums, 70 fastest laps, 35 DNFs and 5,301.5 points across 356 scoring weekends (350 GP + 6 Sprint-only). Hamilton finishes 2026 P5 with 283 points; Ferrari finishes P2 in the Constructors’ Championship with 545 points.',
        '基于 F1DB v2026.23.0 补全 2026 赛季至阿布扎比收官战全部 23 站：生涯总计 403 场正赛、106 胜、105 杆（墨西哥城第 105 杆）、209 次领奖台、70 次最快圈速、35 次退赛与 5,301.5 积分（356 个得分周末，含 350 个正赛得分与 6 个仅冲刺赛得分）。Hamilton 2026 年度第 5（283 分），法拉利车队第 2（545 分）。'],
      ['Removed the provisional 2026 P3 WDC honour entry after the final standings placed Hamilton P5.',
        '2026 赛季正式收官后移除了原暂定年度前三荣誉条目（最终成绩第 5 名）。'],
      ['Redesigned shell, navigation (6 top-level pillars with Liquid Glass sliding lens and mobile bottom dock), cool slate surface tokens, collapsible source notes, two-column detail pages, switchable 3-mode career output chart (Seasons / Cumulative / Heatmap) and shareable data posters across Career, Race, Win, Season, Honours and Records.',
        '重构全站视觉与交互：六栏顶层导航与液态玻璃滑块、移动端可折叠底栏、冷色浅底与深蓝英雄卡、折叠式数据来源、双栏详情页、三模式生涯产出图（赛季柱图 / 累计曲线 / 热力矩阵），以及生涯/比赛/胜场/赛季/荣誉/纪录 6 类高清数据分享海报。']
    ],
    sources: ['f1db', 'openf1', 'f1CareerRecords2026']
  },
  {
    version: '0.1.1',
    date: '2026-11-29',
    summary: ['Historical data corrections through the 2026 Azerbaijan Grand Prix (September cut-off)', '历史数据校正，覆盖截至 2026 年 9 月阿塞拜疆大奖赛'],
    changes: [
      ['Recorded four classified retirements as DNFs while keeping their official positions: 2009 Italy (P12), 2010 Spain (P14), 2012 Europe (P19) and 2022 Abu Dhabi (P18, loss of hydraulic pressure). The four season totals changed from 2 to 3, 3 to 4, 5 to 6 and 1 to 2 respectively. Career DNFs rose from 31 to 35, McLaren from 15 to 18 and Mercedes from 13 to 14.',
        '补记四场有分类名次的退赛，并保留官方名次：2009 意大利站（第 12）、2010 西班牙站（第 14）、2012 欧洲站（第 19）、2022 阿布扎比站（第 18，液压压力丧失）。对应赛季退赛数分别由 2、3、5、1 次修正为 3、4、6、2 次。生涯退赛由 31 增至 35 次，迈凯伦时期由 15 增至 18 次，梅赛德斯时期由 13 增至 14 次。'],
      ['Race lists, details and CSV exports preserve both the classification and retirement status. CSV also includes teammate qualifying positions. The season tables and comparison show DNFs and disqualifications separately. The three disqualifications were at Australia 2009, the United States 2023 and China 2025. The result heatmap counts each retirement or disqualification once.',
        '比赛列表、详情与 CSV 导出保留分类名次和退赛状态，CSV 也新增队友排位名次。赛季表及比较页分别列出退赛与取消成绩。三场取消成绩为 2009 澳大利亚、2023 美国及 2025 中国站。赛果热图对每场退赛或取消成绩只计一次。'],
      ['Corrected win No. 105 at Belgium 2024 from 1.173s to 0.647s, the gap between Hamilton and official runner-up Oscar Piastri after George Russell’s disqualification.',
        '2024 比利时站第 105 胜的夺冠优势由 1.173 秒修正为 0.647 秒，即拉塞尔被取消成绩后，汉密尔顿与亚军皮亚斯特里之间的差距。'],
      ['Added teammate qualifying positions from F1DB across all 395 race weekends and split qualifying, Grand Prix grid and race head-to-heads. Pit-lane starts rank behind grid starters. Race comparisons exclude nine classified teammate retirements as well as Hamilton’s retirements. Against Kovalainen, the former 27–8 becomes 26–9 in qualifying and 25–10 on the Grand Prix grid.',
        '从 F1DB 补入全部 395 个周末的队友排位名次，分开统计排位赛、正赛发车顺位和双方完赛的交锋。维修区发车排在赛道发车之后。双方完赛对比排除汉密尔顿的退赛，也排除了队友有名次的 9 场退赛。对科瓦莱宁原显示 27–8，现为排位 26–9、正赛发车 25–10。'],
      ['Corrected the Sprint-era pole rules. Verstappen took the 2021 British Grand Prix pole after winning the Sprint. In 2022 Friday qualifying awarded pole honours, while the Sprint result and penalties still set the Grand Prix grid.',
        '更正早期冲刺赛杆位口径。2021 英国站维斯塔潘赢得冲刺赛并取得正赛杆位。2022 年由周五排位第一获得杆位荣誉，正赛发车顺位仍由冲刺赛结果和罚退决定。'],
      ['Moved career podium No. 200 from Silverstone to Hungary 2024 and clarified that his maiden Ferrari Grand Prix victory came in Barcelona in 2026.',
        '将生涯第 200 次领奖台从英国银石更正为 2024 匈牙利站，并明确 2026 年法拉利正赛首胜地点为巴塞罗那。'],
      ['Clarified that 207 podiums count Grands Prix and that the 2025 China Sprint win is recorded separately. The 348 points-scoring weekends comprise 342 with Grand Prix points and six with Sprint points only.',
        '明确 207 次领奖台均为正赛领奖台，2025 中国站冲刺赛首胜单独统计。348 个得分周末包括 342 个正赛得分的周末和 6 个只在冲刺赛得分的周末。'],
      ['Corrected the 2012 timeline. Singapore was the fourth of six retirements. Hamilton’s Mercedes move was announced on 28 September, before his 4 November retirement in Abu Dhabi.',
        '更正 2012 年时间线。新加坡站是当年第 4 次退赛，全年共 6 次。加盟梅赛德斯的消息于 9 月 28 日宣布，阿布扎比站退赛发生于 11 月 4 日。']
    ],
    teammateChanges: [
      { id: 'Fernando Alonso', before: '10–7', qualifying: '9–8', grid: '10–7', finish: '6–9 → 6–9' },
      { id: 'Heikki Kovalainen', before: '27–8', qualifying: '26–9', grid: '25–10', finish: '16–8 → 15–7' },
      { id: 'Jenson Button', before: '43–15', qualifying: '43–14', grid: '40–18', finish: '26–15 → 24–13' },
      { id: 'Nico Rosberg', before: '42–36', qualifying: '42–34', grid: '42–36', finish: '39–27 → 37–27' },
      { id: 'Valtteri Bottas', before: '71–29', qualifying: '69–29', grid: '69–31', finish: '66–24 → 65–24' },
      { id: 'George Russell', before: '24–44', qualifying: '29–39', grid: '29–39', finish: '28–29 → 27–28' },
      { id: 'Charles Leclerc', before: '14–31', qualifying: '14–31', grid: '13–32', finish: '12–27 → 11–27' }
    ],
    sources: ['f1Driver', 'f1Italy2009', 'f1Spain2010', 'f1Europe2012', 'f1AbuDhabi2022', 'mercedesAbuDhabi2022', 'fiaBelgium2024', 'f1db', 'f1Pole2021', 'f1Sprint2022', 'mercedesPodium200', 'f1CareerRecords2026', 'f1Results2012', 'mercedesMove2012']
  },
  {
    version: '0.1.0',
    date: '2026-11-27',
    summary: ['Initial trilingual archive release (Simplified Chinese, Traditional Chinese, English) covering 395 F1 starts, 106 wins, 104 poles, 207 podiums, 20 seasons, Honours showcase, Records wall, The Road Here journey, Analytics Lab and GitHub Pages build.',
      '首个三语（简/繁/英）正式发布版本：涵盖 395 场 F1 正赛、106 场胜场、104 次杆位、207 次领奖台、20 个完整赛季、七冠爵士荣誉殿堂、历史纪录册、《汉密尔顿的来时路》深度叙事、Analytics Lab 分析平台与 GitHub Pages 构建。']
  }
];

export const currentRelease = releases[0];
