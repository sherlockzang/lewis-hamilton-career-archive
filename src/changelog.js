export const releases = [
  {
    version: '0.1.1',
    date: '2026-11-29',
    summary: ['Historical data corrections through the 2026 Las Vegas Grand Prix', '历史数据校正，覆盖截至 2026 年拉斯维加斯大奖赛'],
    changes: [
      ['Recorded four classified retirements as DNFs while keeping their official positions: 2009 Italy (P12), 2010 Spain (P14), 2012 Europe (P19) and 2022 Abu Dhabi (P18, loss of hydraulic pressure). The four season totals changed from 2 to 3, 3 to 4, 5 to 6 and 1 to 2 respectively. Career DNFs rose from 31 to 35, McLaren from 15 to 18 and Mercedes from 13 to 14.',
        '补记四场有分类名次的退赛，并保留官方名次：2009 意大利站（第 12）、2010 西班牙站（第 14）、2012 欧洲站（第 19）、2022 阿布扎比站（第 18，液压压力丧失）。对应赛季退赛数分别由 2、3、5、1 次修正为 3、4、6、2 次。生涯退赛由 31 增至 35 次，迈凯伦时期由 15 增至 18 次，梅赛德斯时期由 13 增至 14 次。'],
      ['Race lists, details and CSV exports preserve both the classification and retirement status. CSV also includes teammate qualifying positions. The season tables and comparison show DNFs and disqualifications separately. The three disqualifications were at Australia 2009, the United States 2023 and China 2025. The result heatmap counts each retirement or disqualification once.',
        '比赛列表、详情与 CSV 导出保留分类名次和退赛状态，CSV 也新增队友排位名次。赛季表及比较页分别列出退赛与取消成绩。三场取消成绩为 2009 澳大利亚、2023 美国及 2025 中国站。赛果热图对每场退赛或取消成绩只计一次。'],
      ['Corrected win No. 105 at Belgium 2024 from 1.173s to 0.647s, the gap between Hamilton and official runner-up Oscar Piastri after George Russell’s disqualification.',
        '2024 比利时站第 105 胜的夺冠优势由 1.173 秒修正为 0.647 秒，即拉塞尔被取消成绩后，汉密尔顿与亚军皮亚斯特里之间的差距。'],
      ['Added teammate qualifying positions to 401 race records from F1DB and split qualifying, Grand Prix grid and race head-to-heads. Pit-lane starts rank behind grid starters. Race comparisons exclude nine classified teammate retirements as well as Hamilton’s retirements. Against Kovalainen, the former 27–8 becomes 26–9 in qualifying and 25–10 on the Grand Prix grid.',
        '从 F1DB 补入 401 个周末的队友排位名次，分开统计排位赛、正赛发车顺位和双方完赛的交锋。维修区发车排在赛道发车之后。双方完赛对比排除汉密尔顿的退赛，也排除了队友有名次的 9 场退赛。对科瓦莱宁原显示 27–8，现为排位 26–9、正赛发车 25–10。'],
      ['Corrected the Sprint-era pole rules. Verstappen took the 2021 British Grand Prix pole after winning the Sprint. In 2022 Friday qualifying awarded pole honours, while the Sprint result and penalties still set the Grand Prix grid.',
        '更正早期冲刺赛杆位口径。2021 英国站维斯塔潘赢得冲刺赛并取得正赛杆位。2022 年由周五排位第一获得杆位荣誉，正赛发车顺位仍由冲刺赛结果和罚退决定。'],
      ['Moved career podium No. 200 from Silverstone to Hungary 2024. Clarified Ferrari milestone locations: the first Grand Prix win in Barcelona and career pole No. 105 in Mexico City, both in 2026.',
        '将生涯第 200 次领奖台从英国银石更正为 2024 匈牙利站。明确 2026 年法拉利里程碑地点：正赛首胜在巴塞罗那，第 105 杆在墨西哥城。'],
      ['Clarified that 209 podiums count Grands Prix and that the 2025 China Sprint win is recorded separately. The 354 points-scoring weekends comprise 348 with Grand Prix points and six with Sprint points only.',
        '明确 209 次领奖台均为正赛领奖台，2025 中国站冲刺赛首胜单独统计。354 个得分周末包括 348 个正赛得分的周末和 6 个只在冲刺赛得分的周末。'],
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
    summary: ['Initial trilingual archive release (Simplified Chinese, Traditional Chinese, English) covering 401 F1 starts, 106 wins, 105 poles, 209 podiums, 20 seasons, Honours showcase, Records wall, The Road Here journey, Analytics Lab and GitHub Pages build.',
      '首个三语（简/繁/英）正式发布版本：涵盖 401 场 F1 正赛、106 场胜场、105 次杆位、209 次领奖台、20 个完整赛季、七冠爵士荣誉殿堂、历史纪录册、《汉密尔顿的来时路》深度叙事、Analytics Lab 分析平台与 GitHub Pages 构建。']
  }
];

export const currentRelease = releases[0];
