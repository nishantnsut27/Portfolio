import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Reveal } from '@/components/common/Reveal';
import statsData from './data/stats.json';
import kaggleActivity from './data/heatmap.json';
import { kaggleCompetitions, kaggleBadges, kaggleActiveCompetitions } from './components/KaggleAnalytics';

type ActivityDay = { date: string; count: number };
const source = statsData.leetcode;
const leetcodeDays: ActivityDay[] = Object.entries(JSON.parse(source.matchedUser.userCalendar.submissionCalendar) as Record<string, number>)
  .map(([timestamp, count]) => ({ date: new Date(Number(timestamp) * 1000).toISOString().slice(0, 10), count }));
const kaggleDays: ActivityDay[] = kaggleActivity.map(day => {
  const [date, month, year] = day.Date.split('/');
  return { date: `${year}-${month}-${date}`, count: Number(day.Submission) + Number(day.Scripts) + Number(day['Discussion Post']) + Number(day.Dataset) };
});

const ActivityHeatmap = ({ days, platform }: { days: ActivityDay[]; platform: string }) => {
  const calendar = useMemo(() => {
    const lookup = new Map(days.map(day => [day.date, day.count]));
    const dates = days.map(day => day.date).sort();
    const lastDate = dates[dates.length - 1];
    if (!lastDate) return [];
    const end = new Date(`${lastDate}T00:00:00Z`);
    return Array.from({ length: 182 }, (_, index) => {
      const date = new Date(end); date.setUTCDate(end.getUTCDate() - 181 + index);
      const key = date.toISOString().slice(0, 10);
      return { date: key, count: lookup.get(key) || 0 };
    });
  }, [days]);
  return <div className="activity-wrap">
    <div className="activity-heading"><span className="mono">ACTIVITY / LAST 26 RECORDED WEEKS</span><span className="mono">{calendar[0]?.date} — {calendar[calendar.length - 1]?.date}</span></div>
    <div className="activity-scroll" tabIndex={0} role="region" aria-label={`${platform} activity heatmap, scroll to see all dates`}>
      <div className="activity-grid" role="img" aria-label={`${platform} daily activity from ${calendar[0]?.date} to ${calendar[calendar.length - 1]?.date}; ${calendar.reduce((sum, day) => sum + day.count, 0)} recorded activities.`}>
        {calendar.map(day => <span key={day.date} className={`activity-cell level-${day.count === 0 ? 0 : day.count < 2 ? 1 : day.count < 4 ? 2 : day.count < 7 ? 3 : 4}`} title={`${day.date}: ${day.count} activities`} />)}
      </div>
    </div>
    <div className="activity-legend mono"><span>LESS</span>{[0, 1, 2, 3, 4].map(level => <i key={level} className={`activity-cell level-${level}`} />)}<span>MORE</span></div>
  </div>;
};

const ContestChart = () => {
  const history = [...source.userContestRankingHistory].sort((a, b) => a.contest.startTime - b.contest.startTime);
  const ratings = history.map(item => item.rating);
  const min = Math.min(...ratings) - 100;
  const max = Math.max(...ratings) + 100;
  const points = ratings.map((rating, index) => `${16 + index / Math.max(ratings.length - 1, 1) * 608},${114 - (rating - min) / (max - min) * 94}`).join(' ');
  return <div className="contest-chart"><span className="mono">CONTEST RATING / RECORDED PROGRESS</span>
    <svg viewBox="0 0 640 135" role="img" aria-label={`Contest rating across ${ratings.length} recorded contests, from ${Math.round(ratings[0])} to ${Math.round(ratings[ratings.length - 1])}.`}>
      {[30, 70, 110].map(y => <line key={y} x1="16" y1={y} x2="624" y2={y} stroke="var(--rule)" strokeDasharray="3 5" />)}
      <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
      {ratings.map((rating, index) => <circle key={index} cx={16 + index / Math.max(ratings.length - 1, 1) * 608} cy={114 - (rating - min) / (max - min) * 94} r="3.5" fill="var(--accent)"><title>{Math.round(rating)}</title></circle>)}
    </svg>
    <div className="chart-range mono">
      <span>{new Date(history[0].contest.startTime * 1000).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })} · {Math.round(ratings[0]).toLocaleString()} RATING</span>
      <span>{new Date(history[history.length - 1].contest.startTime * 1000).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })} · {Math.round(ratings[ratings.length - 1]).toLocaleString()} RATING</span>
    </div>
  </div>;
};

export const Analytics = () => {
  const [platform, setPlatform] = useState<'leetcode' | 'kaggle'>('leetcode');
  const solved = source.matchedUser.submitStats.acSubmissionNum;
  const total = solved.find(item => item.difficulty === 'All')!.count;
  return (
    <section id="analytics" className="analytics section">
      <div className="shell">
        <SectionHeading title="Practice, in pixels" number="04" />
        <Reveal className="analytics-surface">
          <div className="analytics-top">
            <div className="platform-tabs" role="tablist" aria-label="Coding platform">
              {(['leetcode', 'kaggle'] as const).map(tab => <button key={tab} role="tab" id={`tab-${tab}`} aria-selected={platform === tab} aria-controls={`panel-${tab}`}
                tabIndex={platform === tab ? 0 : -1} onClick={() => setPlatform(tab)}
                onKeyDown={event => {
                  if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                    event.preventDefault(); const next = event.key === 'Home' ? 'leetcode' : event.key === 'End' ? 'kaggle' : platform === 'leetcode' ? 'kaggle' : 'leetcode';
                    setPlatform(next); document.getElementById(`tab-${next}`)?.focus();
                  }
                }}>
                {platform === tab && <motion.span className="platform-selected" layoutId="platform" transition={{ type: 'spring', stiffness: 350, damping: 30 }} />}
                <span>{tab === 'leetcode' ? 'LeetCode' : 'Kaggle'}</span>
              </button>)}
            </div>
            <span className="mono snapshot-label">{platform === 'leetcode' ? `UPDATED ${new Date(statsData.lastUpdated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase()}` : 'PROFILE SNAPSHOT · RECORDED DATA'}</span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={platform} id={`panel-${platform}`} role="tabpanel" aria-labelledby={`tab-${platform}`}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
              {platform === 'leetcode' ? <>
                <div className="analytics-summary">
                  <div className="main-stat"><strong>{total}<span>.</span></strong><span>Problems solved</span><a className="text-link" href="https://leetcode.com/u/yournishantraj/" target="_blank" rel="noopener noreferrer">yournishantraj </a></div>
                  <div className="difficulty-stats">{solved.filter(item => item.difficulty !== 'All').map(item => <div key={item.difficulty}>
                    <div><span>{item.difficulty}</span><strong>{item.count}</strong></div><div className="difficulty-track"><span style={{ width: `${item.count / total * 100}%` }} /></div>
                  </div>)}</div>
                  <div className="secondary-stats"><div><span className="mono">CONTEST RATING</span><strong>{Math.round(source.userContestRanking.rating).toLocaleString()}</strong></div>
                    <div><span className="mono">TOP PERCENTAGE</span><strong>{source.userContestRanking.topPercentage}%</strong></div>
                    <div><span className="mono">GLOBAL RANK</span><strong>{source.matchedUser.profile.ranking.toLocaleString()}</strong></div></div>
                </div>
                <ContestChart />
                <ActivityHeatmap days={leetcodeDays} platform="LeetCode" />
              </> : <>
                <div className="kaggle-summary"><div className="main-stat"><strong>{kaggleCompetitions.length}<span>.</span></strong><span>Recorded competitions</span><a className="text-link" href="https://www.kaggle.com/nishant30488" target="_blank" rel="noopener noreferrer">nishant30488 </a></div>
                  <div className="competition-list">{kaggleCompetitions.map(comp => <a key={comp.name} href={comp.url} target="_blank" rel="noopener noreferrer">
                    <span>{comp.name}<small className="mono">{comp.total.toLocaleString()} TEAMS</small></span><strong>#{comp.rank.toLocaleString()}</strong>
                  </a>)}</div></div>
                <ActivityHeatmap days={kaggleDays} platform="Kaggle" />
                <div className="kaggle-extras"><div><span className="mono">EARNED BADGES / {kaggleBadges.length}</span><div className="badge-list">{kaggleBadges.map((badge, index) => <img key={index} src={badge.src} alt={`${badge.name}, ${badge.subtitle}`} title={`${badge.name} · ${badge.subtitle}`} width="32" height="32" loading="lazy" />)}</div></div>
                  <div><span className="mono">MORE EXPERIMENTS</span>{kaggleActiveCompetitions.map(comp => <a key={comp.name} className="text-link" href={comp.url} target="_blank" rel="noopener noreferrer">{comp.name}</a>)}</div></div>
              </>}
            </motion.div>
          </AnimatePresence>
        </Reveal>
      </div>
    </section>
  );
};
