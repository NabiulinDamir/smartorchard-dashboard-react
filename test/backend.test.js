import test from 'node:test';
import assert from 'node:assert/strict';
import { createRepository, load, mapSnapshot } from '../src/services/backendRepository.js';

function useFetch(t, handler) {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = handler;
}

const empty = {
  crops: [], gardens: [], trees_by_garden: {}, observations: [], notes: [],
  zones: [], schedules: [], expenses: [], settings: { current_garden_id: null },
};

test('an empty database stays empty and needs no writes', async t => {
  const requests = [];
  useFetch(t, async (url, options) => {
    requests.push([options.method, url]);
    return Response.json({ revision: 'one', data: empty });
  });
  const { data } = await load();
  assert.equal(data.currentGarden, null);
  for (const items of Object.values(data)) if (items !== null) assert.deepEqual(items, []);
  assert.deepEqual(requests, [['GET', '/v1/sync']]);
});

test('connection failures and HTML from a misconfigured proxy are reported', async t => {
  useFetch(t, async () => { throw new TypeError('offline'); });
  await assert.rejects(load(), { code: 'NETWORK' });
  globalThis.fetch = async () => new Response('<!doctype html>');
  await assert.rejects(load(), { code: 'INVALID_RESPONSE' });
});

test('a new garden can reference the crop ID returned by the server', async t => {
  const response = { id: 'server-id', prefix: 'ВИ', name: 'Вишня', row_spacing: '5', tree_spacing: '4' };
  useFetch(t, async () => Response.json(response));
  let state = { crops: [] };
  const repo = createRepository({ setData: update => { state = update(state); } });
  const crop = await repo.createCrop({ name: 'Вишня', row: '5', tree: '4' });
  assert.equal(crop.id, response.id);
  assert.equal(crop.prefix, response.prefix);
  assert.deepEqual(state.crops, [crop]);
});

test('unchanged revisions skip all garden and per-tree reads', async t => {
  const calls = [];
  useFetch(t, async url => {
    calls.push(url);
    return Response.json({ revision: 'rev', data: null });
  });
  assert.equal((await load('rev')).data, null);
  assert.deepEqual(calls, ['/v1/sync?since=rev']);
  await assert.rejects(load(), /актуальные данные/);
});

test('one revision contains the active garden, observations, notes, watering and expenses', () => {
  const garden = id => ({ id, finance: {}, places_per_row: 1, initial_tree_count: 1 });
  const state = mapSnapshot({ ...empty, gardens: [garden('a'), garden('b')],
    trees_by_garden: { a: [{ id: 't1' }], b: [{ id: 't2', status: 'WARNING' }] },
    notes: [{ tree_id: 't2', text: 'Проверить' }],
    observations: [{ tree_id: 't2', garden_id: 'b', status: 'WARNING' }],
    zones: [{ id: 'z', garden_id: 'b', tree_ids: ['t2'], color: 0 }],
    schedules: [{ zone_id: 'z', garden_id: 'b' }], expenses: [{ garden_id: 'b', total_cents: 500 }],
    settings: { current_garden_id: 'b' } });
  assert.equal(state.currentGarden, 'b');
  assert.deepEqual(state.gardens[0].trees[0].notes, []);
  assert.equal(state.gardens[1].trees[0].notes[0].text, 'Проверить');
  assert.equal(state.observations[0].status, 'warning');
  assert.equal(state.zones[0].treeIds[0], 't2');
  assert.equal(state.schedules[0].zoneId, state.zones[0].id);
  assert.equal(state.expenses[0].cents, 500);
});
