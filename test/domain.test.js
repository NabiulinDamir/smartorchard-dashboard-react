import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate, expenseSum, makeGarden, sameCrop, overlaps } from '../src/domain/numbers.js';
import { calculateDisease, defaultDiseaseFilter, validPeriod } from '../src/domain/analytics.js';
import { createMockData } from '../src/mocks/seed.js';
import { loadMockData, saveMockData } from '../src/services/mockRepository.js';

const crop = { id: 'crop-test', name: 'Миндаль', variety: 'Никитский', row: '6', tree: '4' };
test('decimal planting formula preserves exact integer boundaries', () => {
  assert.equal(estimate('0.0288', crop).count, 12);
  assert.equal(estimate('0.0312', crop).count, 13);
  assert.equal(estimate('0.032', crop).count, 13);
  assert.equal(estimate('0', crop), null);
  assert.equal(estimate('1', { ...crop, row: '0' }), null);
  assert.equal(estimate('0.00001', crop), null);
});
test('partial last row creates no phantom trees', () => {
  const garden = makeGarden({ name: 'Тест', crop, area: '0.032', places: 5, plantingDate: '2026-04-10' });
  assert.equal(garden.rows, 3); assert.equal(garden.trees.length, 13);
  assert.equal(garden.trees.at(-1).place, 3);
  assert.equal(garden.trees.some(tree => tree.row === 3 && tree.place === 4), false);
  assert.ok(garden.trees.every(tree => tree.status === 'unknown'));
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
  const a = { start: '2026-10-29T09:00', end: '2026-10-29T10:00' };
  assert.ok(overlaps(a, { start: '2026-10-29T09:30', end: '2026-10-29T10:30' }));
  assert.equal(overlaps(a, { start: '2026-10-29T10:00', end: '2026-10-29T11:00' }), false);
});
test('analytics count first detections once, across all available history', () => {
  const garden = { id: 'g', trees: Array.from({ length: 10 }, (_, i) => ({ id: 't' + i })) };
  const record = (treeId, day, diagnosis) => ({ id: treeId + day + diagnosis, gardenId: 'g', treeId, createdAt: day + 'T12:00:00+05:00', diagnosis, status: 'warning' });
  const data = { observations: [record('t0', '2026-09-15', 'Тест'), record('t0', '2026-10-02', 'Тест'), record('t1', '2026-10-01', 'Тест'), record('t1', '2026-10-03', 'Тест'), record('t2', '2026-10-01', '')] };
  const filters = { start: '2026-10-01', end: '2026-10-29', diagnosis: 'all' };
  const result = calculateDisease(data, garden, filters);
  assert.equal(result.latest.length, 2); assert.equal(result.newly.length, 1); assert.equal(result.previous, 1);
  assert.equal(result.rate, 10); assert.equal(result.change, 0);
  assert.equal(result.buckets.reduce((sum, item) => sum + item.count, 0), 1);
  data.observations.push(record('t1', '2026-10-04', 'Другой диагноз'));
  assert.equal(calculateDisease(data, garden, filters).newly.length, 1);
  assert.equal(calculateDisease(data, garden, { ...filters, diagnosis: 'другой диагноз' }).newly.length, 1);
});
test('invalid, empty and zero-denominator analytics do not produce false percentages', () => {
  assert.equal(validPeriod('2026-10-30', '2026-10-29'), false);
  assert.equal(validPeriod('2026-02-30', '2026-10-29'), false);
  const result = calculateDisease({ observations: [] }, { id: 'g', trees: [] }, defaultDiseaseFilter());
  assert.equal(result.rate, null); assert.equal(result.change, null); assert.equal(result.latest.length, 0);
});
test('the original mock gardens, diagnoses and expenses remain consistent', () => {
  const data = createMockData();
  assert.deepEqual(data.gardens.map(garden => garden.trees.length), [833, 300, 13]);
  assert.equal(new Set(data.gardens.flatMap(garden => garden.trees.map(tree => tree.id))).size, 1146);
  assert.equal(data.expenses.reduce((sum, item) => sum + item.cents, 0), 124000000);
  const result = calculateDisease(data, data.gardens[0], defaultDiseaseFilter());
  assert.equal(result.newly.length, 21); assert.equal(result.previous, 12);
  assert.equal(result.change, 75);
  assert.equal(data.observations.filter(record => record.gardenId === data.gardens[2].id).length, 0);
});
test('the mock repository persists edits and recovers from malformed saved JSON', () => {
  const entries = new Map(), storage = { getItem: key => entries.get(key), setItem: (key, value) => entries.set(key, value) };
  const data = loadMockData(storage); data.gardens[0].name = 'Измененный сад'; saveMockData(data, storage);
  assert.equal(loadMockData(storage).gardens[0].name, 'Измененный сад');
  entries.forEach((_, key) => entries.set(key, '{broken'));
  assert.equal(loadMockData(storage).gardens[0].name, 'Северный сад');
});
