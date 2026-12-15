import { DEMO_DATE } from './constants.js';
import { normalize } from './numbers.js';

const DAY = 86400000;
export const diagnosisNames = { 'leaf-spot': 'Пятнистость листьев', 'powdery-mildew': 'Мучнистая роса', moniliosis: 'Монилиоз' };
export const ms = day => Date.parse(day + 'T00:00:00Z');
export const iso = value => new Date(value).toISOString().slice(0, 10);
export const shift = (day, count) => iso(ms(day) + count * DAY);
export const observationDay = record => iso(new Date(record.createdAt).getTime() + 5 * 3600000);
export const diagnosisKey = record => record.diagnosis?.trim()
  ? record.diagnosisCode || (/пятнистост/i.test(record.diagnosis) ? 'leaf-spot' : normalize(record.diagnosis)) : null;
export const defaultDiseaseFilter = () => ({ start: shift(DEMO_DATE, -29), end: DEMO_DATE, diagnosis: 'all', period: '30' });

export function validPeriod(start, end) {
  const validDate = day => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(ms(day)) && iso(ms(day)) === day;
  return validDate(start) && validDate(end) && start <= end && end <= DEMO_DATE && ms(end) - ms(start) <= 365 * DAY;
}
export function diseaseRecords(data, garden) {
  const ids = new Set(garden.trees.map(tree => tree.id));
  return data.observations.filter(record => record.gardenId === garden.id && ids.has(record.treeId) && diagnosisKey(record))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}
export function availableDiagnoses(data, garden) {
  const result = new Map();
  diseaseRecords(data, garden).forEach(record => {
    const key = diagnosisKey(record);
    result.set(key, diagnosisNames[key] || record.diagnosis.trim());
  });
  return [...result].sort((a, b) => a[1].localeCompare(b[1], 'ru'));
}
// First detection is unique per tree for the selected diagnosis, across all history.
export function calculateDisease(data, garden, filters) {
  const { start, end, diagnosis } = filters;
  if (!validPeriod(start, end)) return null;
  const all = diseaseRecords(data, garden), filtered = all.filter(record => diagnosis === 'all' || diagnosisKey(record) === diagnosis);
  const first = new Map(), latest = new Map();
  filtered.forEach(record => {
    if (!first.has(record.treeId)) first.set(record.treeId, record);
    const day = observationDay(record);
    if (day >= start && day <= end) latest.set(record.treeId, record);
  });
  const newly = [...first.values()].filter(record => observationDay(record) >= start && observationDay(record) <= end);
  const days = Math.round((ms(end) - ms(start)) / DAY) + 1;
  const previousStart = shift(start, -days), previousEnd = shift(start, -1);
  const previous = [...first.values()].filter(record => observationDay(record) >= previousStart && observationDay(record) <= previousEnd).length;
  const step = days <= 7 ? 1 : Math.ceil(days / 6), buckets = [];
  for (let time = ms(start); time <= ms(end); time += step * DAY) {
    const a = iso(time), b = iso(Math.min(ms(end), time + (step - 1) * DAY));
    buckets.push({ start: a, end: b, count: newly.filter(record => observationDay(record) >= a && observationDay(record) <= b).length });
  }
  const distribution = availableDiagnoses(data, garden).map(([key, text]) => ({ key, text,
    count: new Set(all.filter(record => diagnosisKey(record) === key && observationDay(record) >= start && observationDay(record) <= end).map(record => record.treeId)).size,
  })).filter(item => item.count).sort((a, b) => b.count - a.count);
  return { newly, latest: [...latest.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)),
    previous, previousStart, previousEnd, rate: garden.trees.length ? newly.length / garden.trees.length * 100 : null,
    change: previous ? (newly.length - previous) / previous * 100 : null, buckets, distribution, days };
}
