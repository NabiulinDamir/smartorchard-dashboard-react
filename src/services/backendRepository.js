import { api, photoUrl } from './apiClient.js';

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
  photoKind: record.photo_path ? 'file' : record.sample_photo ? 'sample' : null, photoPath: record.photo_path,
  ai: record.original_ai ? { diagnosis: record.original_ai.diagnosis, recommendations: record.original_ai.recommendations } : null,
  edited: false,
});

const zoneFromApi = zone => ({ id: zone.id, gardenId: zone.garden_id, name: zone.name, color: COLORS[zone.color] || 'one', treeIds: [...zone.tree_ids] });
const scheduleFromApi = item => ({ id: item.id, gardenId: item.garden_id, zoneId: item.zone_id, start: item.start, end: item.end });
const expenseFromApi = item => ({ id: item.id, gardenId: item.garden_id, title: item.title, category: item.category, quantity: item.quantity, unit: item.unit, price: item.price, cents: item.total_cents, occurredAt: item.date });
const noteFromApi = note => ({ id: note.id, text: note.text, createdAt: note.created_at });

const expensePayload = expense => ({ title: expense.title, category: expense.category, quantity: expense.quantity, unit: expense.unit, price: expense.price, date: expense.occurredAt });

export const listNotes = (gardenId, treeId) => api.get(`/gardens/${gardenId}/trees/${treeId}/notes`).then(notes => notes.map(noteFromApi));

// Общего списка осмотров по саду в API нет: listObservations привязан к дереву.
// Читаем пачками ограниченной ширины, чтобы не ставить сотни запросов в одну очередь.
async function loadObservations(gardenId, trees, width = 16) {
  const result = [];
  for (let start = 0; start < trees.length; start += width) {
    const batch = await Promise.all(trees.slice(start, start + width)
      .map(tree => api.get(`/gardens/${gardenId}/trees/${tree.id}/observations`).catch(() => [])));
    result.push(...batch.flat());
  }
  return result;
}

export async function loadGardenParts(gardenId) {
  const [trees, zones, schedules, expenses] = await Promise.all([
    api.get(`/gardens/${gardenId}/trees`), api.get(`/gardens/${gardenId}/zones`),
    api.get(`/gardens/${gardenId}/schedules`), api.get(`/gardens/${gardenId}/expenses`),
  ]);
  const observations = await loadObservations(gardenId, trees);
  return {
    trees: trees.map(treeFromApi), zones: zones.map(zoneFromApi), schedules: schedules.map(scheduleFromApi),
    expenses: expenses.map(expenseFromApi), observations: observations.map(observationFromApi),
  };
}

export async function load() {
  const [crops, gardens, settings] = await Promise.all([api.get('/crops'), api.get('/gardens'), api.get('/settings').catch(() => null)]);
  const mapped = gardens.map(gardenFromApi);
  const current = settings?.current_garden_id && mapped.some(garden => garden.id === settings.current_garden_id)
    ? settings.current_garden_id : mapped[0]?.id ?? null;
  const parts = current ? await loadGardenParts(current) : { trees: [], zones: [], schedules: [], expenses: [], observations: [] };
  return {
    schema: 2, source: 'api', crops: crops.map(cropFromApi),
    gardens: mapped.map(garden => garden.id === current ? { ...garden, trees: parts.trees } : garden),
    currentGarden: current, observations: parts.observations, zones: parts.zones, schedules: parts.schedules, expenses: parts.expenses,
  };
}

// Репозиторий пишет на сервер и сразу приводит локальное состояние к ответу сервера.
export function createRepository({ setData, gardenId }) {
  return {
    async createCrop(crop) {
      const created = await api.post('/crops', {
        name: crop.name, variety: crop.variety || undefined, row_spacing: crop.row, tree_spacing: crop.tree, prefix: crop.prefix,
      });
      setData(previous => ({ ...previous, crops: [...previous.crops, cropFromApi(created)] }));
    },
    async createGarden(garden) {
      const created = await api.post('/gardens', {
        name: garden.name, crop_id: garden.cropId, area_ha: garden.areaHa, planting_date: garden.plantingDate, places_per_row: garden.places,
      });
      const parts = await loadGardenParts(created.id);
      await api.patch('/settings', { current_garden_id: created.id }).catch(() => null);
      setData(previous => ({ ...previous, gardens: [...previous.gardens, { ...gardenFromApi(created), trees: parts.trees }],
        currentGarden: created.id, zones: parts.zones, schedules: parts.schedules, expenses: parts.expenses, observations: parts.observations }));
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
      const parts = await loadGardenParts(id);
      setData(previous => ({ ...previous, currentGarden: id, ...parts }));
    },
    async loadNotes(treeId) {
      const notes = await listNotes(gardenId(), treeId);
      setData(previous => ({ ...previous, gardens: previous.gardens.map(garden => garden.id === gardenId()
        ? { ...garden, trees: garden.trees.map(tree => tree.id === treeId ? { ...tree, notes } : tree) } : garden) }));
    },
  };
}

export { photoUrl };