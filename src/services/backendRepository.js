import { api } from './apiClient.js';

// Контракт бэкенда использует UPPER_CASE состояния и числовые цвета зон, дэшборд — нижний регистр и CSS-классы.
const STATUS = { HEALTHY: 'healthy', WARNING: 'warning', DEAD: 'dead', UNKNOWN: 'unknown' };
const COLORS = ['one', 'two', 'three'];

export const cropFromApi = crop => ({ id: crop.id, name: crop.name, variety: crop.variety || '', row: crop.row_spacing, tree: crop.tree_spacing, prefix: crop.prefix });

export const gardenFromApi = garden => ({
  id: garden.id, name: garden.name, cropId: garden.crop_id, areaHa: garden.area_ha, places: garden.places_per_row,
  rows: Math.ceil(garden.initial_tree_count / garden.places_per_row), initialCount: garden.initial_tree_count, plantingDate: garden.planting_date,
  finance: { revenue: garden.finance.revenue_cents, annualRevenue: garden.finance.annual_revenue_cents, annualCosts: garden.finance.annual_costs_cents },
  trees: [],
});

const treeFromApi = tree => ({ id: tree.id, row: tree.row, place: tree.place, status: STATUS[tree.status], notes: [] });

const observationFromApi = record => ({
  id: record.id, gardenId: record.garden_id, treeId: record.tree_id, createdAt: record.created_at, status: STATUS[record.status],
  comment: record.comment || '', diagnosis: record.diagnosis || '', recommendations: record.recommendations || '',
  photoPath: record.photo_path,
  ai: record.original_ai ? { diagnosis: record.original_ai.diagnosis, recommendations: record.original_ai.recommendations } : null,
});

const zoneFromApi = zone => ({ id: zone.id, gardenId: zone.garden_id, name: zone.name, color: COLORS[zone.color] || 'one', treeIds: [...zone.tree_ids] });
const scheduleFromApi = item => ({ id: item.id, gardenId: item.garden_id, zoneId: item.zone_id, start: item.start, end: item.end });
const expenseFromApi = item => ({ id: item.id, gardenId: item.garden_id, title: item.title, category: item.category, quantity: item.quantity, unit: item.unit, price: item.price, cents: item.total_cents, occurredAt: item.date });
const noteFromApi = note => ({ id: note.id, text: note.text, createdAt: note.created_at });

const expensePayload = expense => ({ title: expense.title, category: expense.category, quantity: expense.quantity, unit: expense.unit, price: expense.price, date: expense.occurredAt });

export function mapSnapshot(snapshot) {
  const notes = new Map();
  for (const note of snapshot.notes) {
    if (!notes.has(note.tree_id)) notes.set(note.tree_id, []);
    notes.get(note.tree_id).push(noteFromApi(note));
  }
  const gardens = snapshot.gardens.map(garden => ({
    ...gardenFromApi(garden),
    trees: snapshot.trees_by_garden[garden.id].map(tree => ({
      ...treeFromApi(tree), notes: notes.get(tree.id) ?? [],
    })),
  }));
  const selected = snapshot.settings.current_garden_id;
  return {
    crops: snapshot.crops.map(cropFromApi), gardens,
    currentGarden: gardens.find(g => g.id === selected)?.id ?? gardens[0]?.id ?? null,
    observations: snapshot.observations.map(observationFromApi),
    zones: snapshot.zones.map(zoneFromApi), schedules: snapshot.schedules.map(scheduleFromApi),
    expenses: snapshot.expenses.map(expenseFromApi),
  };
}

export async function load(since = null, signal) {
  const path = since ? `/sync?since=${encodeURIComponent(since)}` : '/sync';
  const { revision, data } = await api.get(path, signal);
  if (!revision || (data === null && since !== revision)) throw new Error('Не удалось получить актуальные данные.');
  return { revision, data: data === null ? null : mapSnapshot(data) };
}

// Репозиторий пишет на сервер и сразу приводит локальное состояние к ответу сервера.
export function createRepository({ setData, gardenId }) {
  return {
    async createCrop(crop) {
      const created = await api.post('/crops', {
        name: crop.name, variety: crop.variety || undefined, row_spacing: crop.row, tree_spacing: crop.tree,
      });
      const saved = cropFromApi(created);
      setData(previous => ({ ...previous, crops: [...previous.crops, saved] }));
      return saved;
    },
    async createGarden(garden) {
      const created = await api.post('/gardens', {
        name: garden.name, crop_id: garden.cropId, area_ha: garden.areaHa, planting_date: garden.plantingDate, places_per_row: garden.places,
      });
      const trees = await api.get(`/gardens/${created.id}/trees`);
      setData(previous => ({ ...previous, gardens: [...previous.gardens, { ...gardenFromApi(created), trees: trees.map(treeFromApi) }],
        currentGarden: created.id }));
    },
    async createExpense(expense) {
      const created = await api.post(`/gardens/${gardenId()}/expenses`, expensePayload(expense));
      setData(previous => ({ ...previous, expenses: [...previous.expenses, expenseFromApi(created)] }));
    },
    async saveZone(zone, update) {
      const payload = { name: zone.name, color: COLORS.indexOf(zone.color), tree_ids: zone.treeIds };
      const saved = update
        ? await api.put(`/gardens/${gardenId()}/zones/${zone.id}`, payload)
        : await api.post(`/gardens/${gardenId()}/zones`, payload);
      const mapped = zoneFromApi(saved);
      setData(previous => ({ ...previous, zones: update
        ? previous.zones.map(item => item.id === mapped.id ? mapped : item) : [...previous.zones, mapped] }));
    },
    async createSchedule(schedule) {
      const created = await api.post(`/gardens/${gardenId()}/schedules`, { zone_id: schedule.zoneId, start: schedule.start, end: schedule.end });
      setData(previous => ({ ...previous, schedules: [...previous.schedules, scheduleFromApi(created)] }));
    },
    async deleteSchedule(id) {
      await api.delete(`/gardens/${gardenId()}/schedules/${id}`);
      setData(previous => ({ ...previous, schedules: previous.schedules.filter(item => item.id !== id) }));
    },
    async addNote(treeId, text) {
      const created = await api.post(`/gardens/${gardenId()}/trees/${treeId}/notes`, { text });
      setData(previous => ({ ...previous, gardens: previous.gardens.map(garden => garden.id === gardenId()
        ? { ...garden, trees: garden.trees.map(tree => tree.id === treeId ? { ...tree, notes: [...tree.notes, noteFromApi(created)] } : tree) } : garden) }));
    },
    async updateFinance(finance) {
      const saved = await api.patch(`/gardens/${gardenId()}/finance`, {
        revenue_cents: finance.revenue, annual_revenue_cents: finance.annualRevenue, annual_costs_cents: finance.annualCosts,
      });
      setData(previous => ({ ...previous, gardens: previous.gardens.map(garden => garden.id === gardenId()
        ? { ...garden, finance: { revenue: saved.revenue_cents, annualRevenue: saved.annual_revenue_cents, annualCosts: saved.annual_costs_cents } } : garden) }));
    },
    async chooseGarden(id) {
      await api.patch('/settings', { current_garden_id: id });
      setData(previous => ({ ...previous, currentGarden: id }));
    },
  };
}
