type DailyValue = {_id: string; sales?: number; orders?: number};
type ReportingRange = {from: string; to: string; timeZone: string};

/** Complete the reporting calendar; an absent aggregate row represents zero activity. */
export function reportingTrend(rows: DailyValue[], range: ReportingRange) {
  const day = (value: string) => {
    const date = new Date(value);
    if (!Number.isFinite(+date)) return '';
    return new Intl.DateTimeFormat('en-CA', {timeZone: range.timeZone || 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit'}).format(date);
  };
  const first = day(range.from), last = day(range.to);
  if (!first || !last || first > last) return [];
  const indexed = new Map(rows.map(row => [row._id, row]));
  const result = [];
  for (let date = new Date(first + 'T12:00:00Z'); date.toISOString().slice(0, 10) <= last && result.length < 367; date = new Date(+date + 86400000)) {
    const key = date.toISOString().slice(0, 10), value = indexed.get(key);
    result.push({_id: key, sales: value?.sales ?? 0, orders: value?.orders ?? 0});
  }
  return result;
}

export function trendDate(value: string) {
  return new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', timeZone: 'Europe/London'}).format(new Date(value + 'T12:00:00Z'));
}
