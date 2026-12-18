// Date and datetime-local controls use the browser's calendar and time zone.
export function localMinute(value = new Date()) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export const localDay = value => localMinute(value).slice(0, 10);

export function nextInterval(now = new Date()) {
  const halfHour = 30 * 60000;
  const start = (Math.floor(now.getTime() / halfHour) + 1) * halfHour;
  return { start: localMinute(start), end: localMinute(start + halfHour) };
}
