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
      ['Use the homepage cards or six-pillar navigation (Career, Races, Wins, Seasons, Honours, Analytics) to jump anywhere in the archive.', '全站分为生涯、比赛、胜场、赛季、荣誉与数据分析六个栏目。电脑端使用顶部导航，手机端使用底栏；同一栏目内的页面，可通过标题上方的标签切换。'],
      ['Search for a circuit, season and round (2025 R02), or win number (#100). Tap a championship year on the home page to open the season.', '搜索赛道、赛季与分站（如 2025 第2站）或胜场编号（如 #100）即可直达。首页的七个夺冠年份都可以点开。'],
      ['Click “Share poster” on the homepage, Honours, Records, any Race, Win or Season to export high-res shareable posters.', '首页、荣誉、纪录以及每场比赛、胜场与赛季页，都可以生成分享海报。']
    ]
  },
  {
    icon: Milestone, label: ['The Road Here', '汉密尔顿的来时路'],
    title: ['From Stevenage karting to Scuderia Ferrari', '了解汉密尔顿的成长历程'],
    tips: [
      ['Read chapters from 1985 Stevenage, Anthony Hamilton’s multiple jobs, meeting Ron Dennis at age 10, McLaren titles, Mercedes dynasty, 2021 Abu Dhabi & the 945-day drought, 2024 Silverstone redemption and Ferrari 2025–2026.', '串联 1985 年斯蒂夫尼奇卡丁车起点、10 岁结识罗恩·丹尼斯、13 岁签约迈凯伦青训、2008 最后一弯首冠、七冠百胜、2021–2024 低谷反弹与 2025–2026 法拉利红衣新篇。'],
      ['Filter nodes by “Setbacks”, “Major DNFs” or “Highlights”, or toggle Compact scan.', '可按「挫折与反弹」「仅退赛」「仅高光」筛选，也可切换「精简显示」。'],
      ['Scroll to the Major DNF & comeback ledger at the bottom for every setback’s date, rebound date and direct links to both Grands Prix.', '页面底部列出历次重大退赛与反弹，可直达对应比赛。']
    ]
  },
  {
    icon: Trophy, label: ['Honours & Records', '荣誉与纪录'],
    title: ['Explore the 7 crowns, cabinet and record book', '浏览荣誉与纪录'],
    tips: [
      ['Honours opens with a dedicated showcase for his 7 F1 World Drivers’ Championships and Knighthood, followed by titles, podiums, Laureus/BBC SPOTY/DHL/FIA awards and royal honours.', '「荣誉」页分为世界冠军、年度前三、个人荣誉与国家勋章，可按车队筛选。'],
      ['Open “Records & achievements” to browse live dataset badges, the Win Milestone Ladder, F1 Record Book benchmarks (vs Schumacher) and Grand Chelems.', '「纪录」页可查看生涯亮点、胜场里程碑、全部纪录与大满贯。']
    ]
  },
  {
    icon: ClipboardList, label: ['Races', '比赛'],
    title: ['Explore every Grand Prix start', '查比赛、看名次'],
    tips: [
      ['Filter all 403 Formula One race entries from Melbourne 2007 through the 2026 Abu Dhabi finale by constructor, season, circuit, pole, fastest lap or result.', '可按车队、赛季、赛道与赛果筛选全部 403 场比赛。'],
      ['Open a round to compare qualifying, grid and race results with his teammate. Sprint points are listed separately.', '点开分站即可对比两位队友的排位、发车和正赛成绩。冲刺赛积分单独列出。']
    ]
  },
  {
    icon: Flag, label: ['Wins', '胜场'],
    title: ['Look up an individual Grand Prix victory', '找到某一场胜利'],
    tips: [
      ['Search for a win number and press Enter, jump via milestone buttons (#1, #50, #92, #100, Silverstone #9, first Ferrari win), or filter by starting grid band.', '在搜索框输入胜场编号（如 #100）后按回车，或点里程碑编号直达。也可以按车队和发车顺位筛选。'],
      ['Switch between Ledger, Grid and Charts to inspect all career wins coloured by constructor, starting grid or pole and Grand Chelem status.', '可切换列表、网格与图表三种视图。']
    ]
  },
  {
    icon: CalendarRange, label: ['Seasons & Circuits', '赛季与赛道'],
    title: ['Compare seasons and circuits side by side', '把几个赛季放在一起比较'],
    tips: [
      ['The interactive 2007–2026 Season Strip adapts across Points, Wins, Poles and Podiums, and links directly to Season Detail and 3-season comparison.', '「赛季」页顶部展示各赛季战绩，点选即可打开对应赛季；勾选两至三个赛季可并列比较。'],
      ['Visit Circuits to rank every F1 track Hamilton has raced on by wins, poles, podiums and starts.', '「赛道」页列出参加过比赛的每条赛道，可按胜场、杆位等排序。']
    ]
  },
  {
    icon: ChartColumn, label: ['Analytics Lab', '数据分析'],
    title: ['Compare qualifying, grid and race results', '对比排位、发车与正赛成绩'],
    tips: [
      ['Pick metrics (Points, Wins, Podiums, Poles, Grid, Finish, Positions Gained, Win %) and chart types (Bars, Line, Cumulative, Scatter, Heatmap, Table).', '先用「筛选」确定比赛范围，再选择数据项与图表类型；也可从「常用图表」开始。'],
      ['Compare constructors (McLaren vs Mercedes vs Ferrari), toggle rolling race windows, inspect individual Grands Prix or export PNG/SVG/CSV.', '可比较车队时期，也可查看近期平均；「导出」可保存图片与数据。']
    ]
  },
  {
    icon: BookOpen, label: ['Eras & Data', '全站页面与来源'],
    title: ['Explore constructor eras and verify sources', '全站页面与数据来源'],
    tips: [
      ['Open “More” (desktop) or “Menu” (mobile) for McLaren (2007–2012), Mercedes (2013–2024), Ferrari (2025–2026), Timeline and Data Transparency.', '电脑端点「更多」，手机端点「菜单」，可查看全站页面及说明。'],
      ['Check Coverage, Sources, Conflicts & gaps and Methodology for counting rules (Sprint points, DSQs, 2021 half-points, official FIA poles).', '「数据说明」列出收录情况、数据来源、数据差异与统计说明。'],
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
