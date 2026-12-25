import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CalendarRange, ChartColumn, ClipboardList, Compass, Flag, Globe, Milestone, Trophy } from 'lucide-react';
import { useLocale } from './locale.jsx';
import { Dialog } from './ui.jsx';
import './guide.css';

const guideKey = 'lh-guide-seen';

export function hasSeenGuide() {
  try { return localStorage.getItem(guideKey) === '1'; } catch { return false; }
}

export function markGuideSeen() {
  try { localStorage.setItem(guideKey, '1'); } catch {}
}

const chapters = [
  {
    icon: Compass, label: ['Getting around', '浏览与搜索'],
    title: ['Find your way around', '先找你想看的内容'],
    tips: [
      ['Use the homepage cards or six-pillar navigation (Career, Races, Wins, Seasons, Honours, Analytics) to jump anywhere in the archive.', '全站分为生涯、比赛、胜场、赛季、荣誉与数据分析六个栏目。电脑端用顶部导航，手机端用可折叠底栏。'],
      ['Open Search (⌘K / Ctrl+K) and type a circuit, a season such as 2008 or 2026, or a win number like #106.', '点搜索（或按 ⌘K / Ctrl+K），输入赛道、赛季（如 2008 或 2026）或胜场编号（如 #106）即可直达。'],
      ['Click “Share poster” on the homepage, Honours, Records, any Race, Win or Season to export high-res shareable posters.', '首页、荣誉、纪录及每场分站/胜场/赛季页均支持一键生成高清数据分享海报。']
    ]
  },
  {
    icon: Milestone, label: ['The Road Here', '汉密尔顿的来时路'],
    title: ['From Stevenage karting to Scuderia Ferrari', '沿着 41 年来时路读懂汉密尔顿'],
    tips: [
      ['Read chapters from 1985 Stevenage, Anthony Hamilton’s multiple jobs, meeting Ron Dennis at age 10, McLaren titles, Mercedes dynasty, 2021 Abu Dhabi & the 945-day drought, 2024 Silverstone redemption and Ferrari 2025–2026.', '串联 1985 年斯蒂夫尼奇卡丁车起点、10 岁结识罗恩·丹尼斯、13 岁签约迈凯伦青训、2008 最后一弯首冠、七冠百胜、2021–2024 低谷反弹与 2025–2026 法拉利红衣新篇。'],
      ['Filter nodes by “Setbacks, DNFs & droughts”, “DNFs & incidents” or “Triumphs & titles”, or toggle Compact scan.', '支持按「挫折、退赛与低谷」「仅看退赛与事故」「仅看高光与夺冠」筛选，并可切换「精简速览」。'],
      ['Scroll to the Major DNF & comeback ledger at the bottom for every setback’s date, rebound date and direct links to both Grands Prix.', '页面底部设有「重大退赛/低谷与反弹清单」，标明事发日期与重返胜轨日期并可直达两场大奖赛。']
    ]
  },
  {
    icon: Trophy, label: ['Honours & Records', '荣誉与纪录'],
    title: ['Explore the 7 crowns, cabinet and record book', '浏览七冠荣耀、陈列柜与纪录墙'],
    tips: [
      ['Honours opens with a dedicated showcase for his 7 F1 World Drivers’ Championships and Knighthood, followed by titles, podiums, Laureus/BBC SPOTY/DHL/FIA awards and royal honours.', '「荣誉」页顶部独立呈现 7 座 F1 世界冠军与爵士封号，下方按世界冠军、年度前三、个人大奖与英国王室勋章分类展示并支持按车队筛选。'],
      ['Open “Records & achievements” to browse live dataset badges, the Win Milestone Ladder, F1 Record Book benchmarks (vs Schumacher) and Grand Chelems.', '进入「纪录与成就墙」可查看实时成就徽章、胜场里程碑阶梯、F1 纪录册基准对比与大满贯档案。']
    ]
  },
  {
    icon: ClipboardList, label: ['Races', '比赛中心'],
    title: ['Explore every Grand Prix start', '查阅每一场 F1 大奖赛'],
    tips: [
      ['Filter all 403 Formula One race entries from Melbourne 2007 through the 2026 Abu Dhabi finale by constructor, season, circuit, pole, fastest lap or result.', '可按车队、赛季、赛道、杆位、最快圈与完赛层级筛选 2007–2026 全部 403 场 F1 正赛记录。'],
      ['Open any race to inspect Qualifying, Starting Grid, Race Finish, Sprint results, weekend position trajectory and primary sources.', '点开任意分站可查看排位、发车、完赛、冲刺赛成绩、周末名次走势及资料来源。']
    ]
  },
  {
    icon: Flag, label: ['Wins', '胜场档案'],
    title: ['Look up an individual Grand Prix victory', '追踪每一场分站冠军'],
    tips: [
      ['Enter any career win number in “Go to Win No.”, jump via milestone buttons (#1, #50, #92, #100, Silverstone #9, first Ferrari win), or filter by starting grid band.', '输入生涯胜场编号或使用里程碑按钮直达对应分站胜利，支持按发车顺位区间、车队与大满贯筛选。'],
      ['Switch between Ledger, Grid and Charts to inspect all career wins coloured by constructor, circuit or starting grid.', '可切换列表、方格矩阵与分布图表三种视图浏览全部胜场。']
    ]
  },
  {
    icon: CalendarRange, label: ['Seasons & Circuits', '赛季与赛道'],
    title: ['Compare seasons and circuits side by side', '并排对比赛季与赛道表现'],
    tips: [
      ['The interactive 2007–2026 Season Strip adapts across Points, Wins, Poles and Podiums, and links directly to Season Detail and 3-season comparison.', '「赛季」页顶部的 2007–2026 赛季条带支持按积分、胜场、杆位、领奖台联动切换，并可勾选最多三个赛季并排比较。'],
      ['Visit Circuits to rank every F1 track Hamilton has raced on by wins, poles, podiums and average finish.', '在「赛道档案」中可按胜场、杆位、领奖台或场均排名浏览其征战过的全部 F1 赛道。']
    ]
  },
  {
    icon: ChartColumn, label: ['Analytics Lab', '分析平台'],
    title: ['Build and export custom F1 telemetry charts', '自定义查询、对比与导出图表'],
    tips: [
      ['Pick metrics (Points, Wins, Podiums, Poles, Grid, Finish, Positions Gained, Win %) and chart types (Bars, Line, Cumulative, Scatter, Heatmap, Table).', '支持自由组合积分、胜场、领奖台、杆位、排位/完赛名次、发车净胜位次等指标与多类图表。'],
      ['Compare constructors (McLaren vs Mercedes vs Ferrari), toggle rolling race windows, inspect individual Grands Prix or export PNG/SVG/CSV.', '支持三支车队时期或自定义 A/B 对比、滚动窗口分析及 PNG/SVG/CSV 一键导出。']
    ]
  },
  {
    icon: BookOpen, label: ['Eras & Data', '车队与数据透明度'],
    title: ['Explore constructor eras and verify sources', '分车队查阅并追溯数据口径'],
    tips: [
      ['Open “More” (desktop) or “Menu” (mobile) for McLaren (2007–2012), Mercedes (2013–2024), Ferrari (2025–2026), Timeline and Data Transparency.', '桌面点「更多」、手机点「菜单」可访问 McLaren / Mercedes / Ferrari 车队专题页、时间线与数据透明度中心。'],
      ['Check Coverage, Sources, Conflicts & gaps and Methodology for counting rules (Sprint points, DSQs, 2021 half-points, official FIA poles).', '在「数据」板块中核对全量覆盖矩阵、来源登记及积分制演进、退赛/取消成绩、冲刺赛等官方统计口径。'],
      ['To reopen this guide anytime, click Settings (gear icon) and choose “Replay site guide”.', '随时可点击右上角齿轮「设置」中的「重新查看引导」再次打开本引导。']
    ]
  }
];

const guideLocales = [
  ['zh-CN', '简体中文', 'zh-CN'],
  ['zh-TW', '繁體中文', 'zh-TW'],
  ['en-GB', 'English', 'en']
];

export function SiteGuide({ open, close, setLocale }) {
  const { t, lang } = useLocale();
  const [step, setStep] = useState(0);
  const heading = useRef(null);
  const topicList = useRef(null);
  const chapter = chapters[step];
  const Icon = chapter.icon;
  const last = step === chapters.length - 1;
  useEffect(() => {
    if (!open) setStep(0);
    else if (document.activeElement !== topicList.current) heading.current?.focus();
  }, [open, step]);

  return <Dialog open={open} close={close} className="site-guide" title={t('Site guide', '新手引导')} closeLabel={t('Skip guide', '跳过引导')}>
    <div className="guide-progress-bar" aria-hidden="true"><span style={{ width: ((step + 1) / chapters.length) * 100 + '%' }} /></div>
    <div className="guide-layout">
      <nav aria-label={t('Guide topics', '引导主题')} className="guide-topics">
        <ol>{chapters.map(({ label, icon: TopicIcon }, index) => <li key={label[0]}>
          <button type="button" onClick={() => setStep(index)} aria-current={step === index ? 'step' : undefined}>
            <span className="guide-topic-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <TopicIcon size={15} aria-hidden="true" />
            <span>{t(label)}</span>
          </button>
        </li>)}</ol>
      </nav>
      <section className="guide-content">
        <div className="guide-status">
          <div className="guide-step-meta">
            <span className="guide-topic-badge" aria-hidden="true"><Icon size={18} /></span>
            <p className="guide-progress" aria-live="polite">{t(`Step ${step + 1} of ${chapters.length}`, `第 ${step + 1} 步，共 ${chapters.length} 步`)}</p>
          </div>
          <label className="guide-mobile-topics">
            <span className="sr-only">{t('Choose a guide topic', '选择引导主题')}</span>
            <select ref={topicList} value={step} onChange={event => setStep(Number(event.target.value))}>
              {chapters.map(({ label }, index) => <option key={label[0]} value={index}>{t(label)}</option>)}
            </select>
          </label>
        </div>
        <h3 ref={heading} tabIndex={-1}>{t(chapter.title)}</h3>
        <ol className="guide-tips">{chapter.tips.map((tip, idx) => <li key={tip[0]}>
          <span className="guide-tip-index" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
          <span>{t(tip)}</span>
        </li>)}</ol>
      </section>
    </div>
    <div className="guide-actions">
      <div className="guide-languages" role="group" aria-label={t('Language', '语言')}>
        <Globe size={15} aria-hidden="true" />
        {guideLocales.filter(([code]) => code !== lang).map(([code, name, tag], idx) => <span key={code} className="guide-lang-item">
          {idx > 0 && <span className="guide-lang-sep" aria-hidden="true">·</span>}
          <button type="button" className="text-button guide-language" onClick={() => setLocale(code)}>
            <span lang={tag}>{name}</span>
          </button>
        </span>)}
      </div>
      <div className="guide-step-buttons">
        {step > 0 && <button type="button" className="button secondary" onClick={() => setStep(step - 1)}>
          <ArrowLeft size={16} aria-hidden="true" />{t('Back', '上一步')}
        </button>}
        <button type="button" className="button primary" onClick={last ? close : () => setStep(step + 1)}>
          {last ? t('Finish guide', '完成引导') : t('Next', '下一步')}<ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  </Dialog>;
}
