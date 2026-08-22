export const RELATIONSHIP_START = '2025-04-09';
export const RELATIONSHIP_END = '2026-08-21';

const DAY_MS = 86_400_000;

const parseDay = (value) => new Date(`${value}T00:00:00Z`);

const enumerateDates = (start, end) => {
  const dates = [];
  for (let time = parseDay(start).getTime(); time <= parseDay(end).getTime(); time += DAY_MS) {
    dates.push(new Date(time).toISOString().slice(0, 10));
  }
  return dates;
};

export const formatRelationshipMonth = (key) => {
  const [year, month] = key.split('-');
  return `${year} 年 ${Number(month)} 月`;
};

export function buildRelationshipInsights(
  byDay,
  start = RELATIONSHIP_START,
  end = RELATIONSHIP_END,
) {
  const dates = enumerateDates(start, end);
  const missingDates = [];
  const monthMap = new Map();
  let me = 0;
  let her = 0;
  let activeDays = 0;

  for (const date of dates) {
    const values = byDay[date];
    if (!values) {
      missingDates.push(date);
      continue;
    }

    // chatByDay / chatByMonth are generated as [星星布丁, 捞鱼].
    // Normalize them here so every consumer can use explicit `me` / `her` names.
    const [dayHer = 0, dayMe = 0] = values;
    const key = date.slice(0, 7);
    const month = monthMap.get(key) || { key, me: 0, her: 0, activeDays: 0 };

    month.me += dayMe;
    month.her += dayHer;
    month.activeDays += 1;
    monthMap.set(key, month);
    me += dayMe;
    her += dayHer;
    activeDays += 1;
  }

  const months = [...monthMap.values()].map((month) => ({
    ...month,
    label: formatRelationshipMonth(month.key),
    total: month.me + month.her,
  }));

  return {
    start,
    end,
    calendarDays: dates.length,
    activeDays,
    missingDates,
    me,
    her,
    total: me + her,
    months,
  };
}
