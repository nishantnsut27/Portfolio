// Refreshes src/data/leetcode.json from the public LeetCode profile: node scripts/update-leetcode.mjs
// Any failure exits non-zero and leaves the existing file as it was.
import { rename, rm, writeFile } from 'node:fs/promises';

const USER = 'yournishantraj';
const DAY = 86400;
const file = new URL('../src/data/leetcode.json', import.meta.url);
const temp = new URL('../src/data/leetcode.json.tmp', import.meta.url);

const query = `query Profile($user: String!, $from: Int!, $to: Int!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: $user) {
    submitStats { acSubmissionNum { difficulty count } }
    profile { ranking }
    rolling: userCalendar { submissionCalendar }
    before: userCalendar(year: $from) { submissionCalendar }
    after: userCalendar(year: $to) { submissionCalendar }
  }
  userContestRanking(username: $user) { attendedContestsCount rating globalRanking totalParticipants topPercentage }
  userContestRankingHistory(username: $user) { attended rating ranking contest { title startTime } }
}`;

const whole = (value, name) => {
  if (!Number.isInteger(value) || value < 0) throw new Error(`${name} is missing or not a count: ${value}`);
  return value;
};

const update = async () => {
  const now = new Date();
  const last = Math.floor(now.getTime() / 1000 / DAY) * DAY;
  const year = now.getUTCFullYear();
  // The day after today's date last year, so the window is exactly one year with no date in it twice.
  const first = Date.UTC(year - 1, now.getUTCMonth(), now.getUTCDate() + 1) / 1000;

  const response = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: `https://leetcode.com/u/${USER}/` },
    body: JSON.stringify({ query, variables: { user: USER, from: year - 1, to: year } }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`LeetCode answered HTTP ${response.status}`);
  const { data, errors } = await response.json();
  if (errors) throw new Error(JSON.stringify(errors));
  if (!data?.matchedUser) throw new Error(`No public profile for ${USER}`);
  const { matchedUser: me, userContestRanking: ranking } = data;

  const count = (rows, difficulty) => whole(rows?.find((r) => r.difficulty === difficulty)?.count, difficulty);
  const tally = (difficulty) => ({
    solved: count(me.submitStats?.acSubmissionNum, difficulty),
    total: count(data.allQuestionsCount, difficulty),
  });
  const solved = { all: tally('All'), easy: tally('Easy'), medium: tally('Medium'), hard: tally('Hard') };
  if (solved.easy.solved + solved.medium.solved + solved.hard.solved !== solved.all.solved) {
    throw new Error('Easy, medium and hard do not add up to the solved total');
  }

  // userCalendar(year) stops at the calendar year, so the trailing year is cut from two of them.
  const calendar = (c, name) => {
    if (!c?.submissionCalendar) throw new Error(`The ${name} submission calendar is missing`);
    return JSON.parse(c.submissionCalendar);
  };
  const byDay = { ...calendar(me.before, year - 1), ...calendar(me.after, year) };
  const days = [];
  for (let t = first; t <= last; t += DAY) days.push(whole(byDay[t] ?? 0, new Date(t * 1000).toISOString()));
  const sum = days.reduce((a, b) => a + b, 0);
  const rolling = Object.entries(calendar(me.rolling, 'rolling')).reduce(
    (a, [t, n]) => (t >= first && t <= last ? a + n : a),
    0,
  );
  if (rolling !== sum) console.warn(`Note: LeetCode's own rolling year has ${rolling} submissions, the merged one ${sum}`);

  // A contest that was entered but never ranked comes back with rank 0, and is not in the attended count.
  const contests = (data.userContestRankingHistory ?? [])
    .filter((c) => c.attended && c.ranking > 0)
    .map((c) => ({ time: c.contest.startTime, title: c.contest.title, rating: Math.round(c.rating), rank: c.ranking }));

  // JSON.stringify drops undefined, so a figure LeetCode did not return is simply absent.
  const json = JSON.stringify({
    updated: now.toISOString().slice(0, 10),
    rank: me.profile?.ranking ?? undefined,
    solved,
    contest: ranking?.rating
      ? {
          rating: Math.round(ranking.rating),
          ranking: ranking.globalRanking ?? undefined,
          participants: ranking.totalParticipants ?? undefined,
          attended: ranking.attendedContestsCount ?? undefined,
          top: ranking.topPercentage ?? undefined,
        }
      : undefined,
    contests,
    days,
  });
  await writeFile(temp, `${json}\n`);
  await rename(temp, file);

  console.log(
    `${solved.all.solved} of ${solved.all.total} solved, ${sum} submissions on ${days.filter(Boolean).length} of ${days.length} days, ${contests.length} contests`,
  );
};

try {
  await update();
} catch (error) {
  await rm(temp, { force: true }).catch(() => {});
  console.error(`leetcode.json was not changed. ${error.message}`);
  process.exitCode = 1;
}
