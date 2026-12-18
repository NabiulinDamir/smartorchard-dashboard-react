import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate, expenseSum, sameCrop, overlaps } from '../src/domain/numbers.js';
import { diseaseRecords, availableDiagnoses, calculateDisease, defaultDiseaseFilter, validPeriod } from '../src/domain/analytics.js';
import { gardenFromApi } from '../src/services/backendRepository.js';
import { localDay, localMinute, nextInterval } from '../src/domain/time.js';

const crop = { id: 'crop-test', name: 'Миндаль', variety: 'Никитский', row: '6', tree: '4' };
test('decimal planting formula preserves exact integer boundaries', () => {
  assert.equal(estimate('0.0288', crop).count, 12);
  assert.equal(estimate('0.0312', crop).count, 13);
  assert.equal(estimate('0.032', crop).count, 13);
  assert.equal(estimate('0', crop), null);
  assert.equal(estimate('1', { ...crop, row: '0' }), null);
  assert.equal(estimate('0.00001', crop), null);
});
test('garden rows reflect the server tree count, including a partial last row', () => {
  const garden = gardenFromApi({
    id: 'g', crop_id: crop.id, initial_tree_count: 13, places_per_row: 5,
    finance: { revenue_cents: 0, annual_revenue_cents: 0, annual_costs_cents: 0 },
  });
  assert.equal(garden.rows, 3);
  assert.equal(garden.initialCount, 13);
  assert.deepEqual(garden.trees, []);
});
test('crop duplicate detection ignores case, spaces and numeric formatting', () => {
  assert.ok(sameCrop(crop, { ...crop, name: '  МИНДАЛЬ ', variety: 'никитский', row: '6.000', tree: '4,000' }));
  assert.equal(sameCrop(crop, { ...crop, tree: '3' }), false);
});
test('expense totals round half up to kopecks', () => {
  assert.equal(expenseSum('10', '200'), 200000);
  assert.equal(expenseSum('1.25', '150.50'), 18813);
  assert.equal(expenseSum('0', '12'), null);
  assert.equal(expenseSum('1', '-1'), null);
});
test('watering intervals use an exclusive end', () => {
  const a = { start: '2024-10-29T09:00', end: '2024-10-29T10:00' };
  assert.ok(overlaps(a, { start: '2024-10-29T09:30', end: '2024-10-29T10:30' }));
  assert.equal(overlaps(a, { start: '2024-10-29T10:00', end: '2024-10-29T11:00' }), false);
});
test('analytics count first detections once, across all available history', () => {
  const garden = { id: 'g', trees: Array.from({ length: 10 }, (_, i) => ({ id: 't' + i })) };
  const record = (treeId, day, diagnosis) => ({ id: treeId + day + diagnosis, gardenId: 'g', treeId, createdAt: day + 'T12:00:00', diagnosis, status: 'warning' });
  const data = { observations: [record('t0', '2024-09-15', 'Тест'), record('t0', '2024-10-02', 'Тест'), record('t1', '2024-10-01', 'Тест'), record('t1', '2024-10-03', 'Тест'), record('t2', '2024-10-01', '')] };
  const filters = { start: '2024-10-01', end: '2024-10-29', diagnosis: 'all' };
  const result = calculateDisease(data, garden, filters);
  assert.equal(result.latest.length, 2); assert.equal(result.newly.length, 1); assert.equal(result.previous, 1);
  assert.equal(result.rate, 10); assert.equal(result.change, 0);
  assert.equal(result.buckets.reduce((sum, item) => sum + item.count, 0), 1);
  data.observations.push(record('t1', '2024-10-04', 'Другой диагноз'));
  assert.equal(calculateDisease(data, garden, filters).newly.length, 1);
  assert.equal(calculateDisease(data, garden, { ...filters, diagnosis: 'другой диагноз' }).newly.length, 1);
});
test('invalid, empty and zero-denominator analytics do not produce false percentages', () => {
  assert.equal(validPeriod('2024-10-30', '2024-10-29'), false);
  assert.equal(validPeriod('2024-02-30', '2024-10-29'), false);
  const result = calculateDisease({ observations: [] }, { id: 'g', trees: [] }, defaultDiseaseFilter());
  assert.equal(result.rate, null); assert.equal(result.change, null); assert.equal(result.latest.length, 0);
});
test('analytics use the current calendar day and a rolling 30-day window', () => {
  assert.equal(defaultDiseaseFilter().end, localDay());
  assert.equal(defaultDiseaseFilter('2025-01-05').start, '2024-12-07');
  assert.equal(validPeriod('2999-01-01', '2999-01-02'), false);
});
test('local calendar and proposed watering interval handle midnight', () => {
  const now = new Date(2025, 11, 31, 23, 47);
  assert.equal(localMinute(now), '2025-12-31T23:47');
  assert.deepEqual(nextInterval(now), { start: '2026-01-01T00:00', end: '2026-01-01T00:30' });
});
test('distinct diagnoses from inspections keep their original names', () => {
  const names = ['Бурая пятнистость', 'Белая пятнистость'];
  const observations = names.map((diagnosis, i) => ({
    id: String(i), gardenId: 'g', treeId: 't', createdAt: '2024-04-01T10:30', diagnosis,
  }));
  const entries = availableDiagnoses({ observations }, { id: 'g', trees: [{ id: 't' }] });
  assert.deepEqual(new Set(entries.map(([, name]) => name)), new Set(names));
});

test('inspection order respects time zones and fractions of a second', () => {
  const garden = { id: 'g', trees: [{ id: 't' }] };
  const observations = ['2026-10-03T06:00:00.000321Z', '2026-10-03T10:00:00+05:00', '2026-10-03T06:00:00Z']
    .map((createdAt, index) => ({ createdAt, id: String(index), treeId: 't', gardenId: 'g', diagnosis: 'Пятна' }));
  assert.deepEqual(diseaseRecords({ observations }, garden).map(row => row.id), ['1', '2', '0']);
});
