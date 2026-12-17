// Наполняет базу SmartOrchardBackend демонстрационными данными через публичный API.
// Файлы бэкенда не меняются: используются только эндпоинты из openapi.yaml.
// Запуск: npm run seed   (бэкенд должен быть поднят: docker compose up -d --build)
const BASE = process.env.SEED_API_URL || 'http://127.0.0.1:8080/v1';

async function request(method, path, body) {
  const response = await fetch(BASE + path, {
    method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(`${method} ${path} → ${response.status}: ${data?.error?.message || text}`);
  return data;
}

const get = path => request('GET', path);
const post = (path, body) => request('POST', path, body);
const patch = (path, body) => request('PATCH', path, body);

// Осмотр принимается как multipart/form-data, original_ai — строкой JSON.
async function observation(gardenId, treeId, payload) {
  const form = new FormData();
  form.set('status', payload.status);
  if (payload.comment) form.set('comment', payload.comment);
  if (payload.diagnosis) form.set('diagnosis', payload.diagnosis);
  if (payload.recommendations) form.set('recommendations', payload.recommendations);
  if (payload.ai) form.set('original_ai', JSON.stringify(payload.ai));
  const response = await fetch(`${BASE}/gardens/${gardenId}/trees/${treeId}/observations`, { method: 'POST', body: form });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(`POST осмотр ${treeId} → ${response.status}: ${data?.error?.message || text}`);
  return data;
}

const CROPS = [
  { name: 'Миндаль', variety: 'Никитский', row_spacing: '6', tree_spacing: '4', prefix: 'МД' },
  { name: 'Яблоня', variety: 'Гала', row_spacing: '4', tree_spacing: '2', prefix: 'ЯБ' },
];
const GARDENS = [
  { name: 'Северный сад', crop: 'Миндаль', area_ha: '0.12', planting_date: '2021-03-15', places_per_row: 10 },
  { name: 'Яблоневый сад', crop: 'Яблоня', area_ha: '0.04', planting_date: '2024-04-12', places_per_row: 10 },
];
const EXPENSES = [
  { title: 'Закладка сада', category: 'Посадочный материал', quantity: '1', unit: 'компл.', price: '760000', date: '2021-03-15' },
  { title: 'Капельная система', category: 'Оборудование', quantity: '1', unit: 'компл.', price: '220000', date: '2021-03-20' },
  { title: 'Удобрения', category: 'Материалы', quantity: '14', unit: 'кг', price: '1000', date: '2026-04-15' },
  { title: 'Вода, энергия и услуги', category: 'Услуги', quantity: '12', unit: 'компл.', price: '1000', date: '2026-10-20' },
];
const SPOTTED = {
  diagnosis: 'Пятнистость листьев',
  recommendations: 'Симптомы: округлые светло-коричневые пятна с тёмной каймой. Агротехника: сбор и уничтожение опавшей листвы. Биозащита: Фитоспорин-М каждые 10–14 дней.',
  ai: { diagnosis: 'Грибковая пятнистость / Клястероспориоз', recommendations: 'Повторно осмотреть листья с обеих сторон и уточнить причину у агронома.' },
};

async function main() {
  const existing = await get('/gardens');
  if (existing.length) { console.log(`В базе уже есть садов: ${existing.length}. Наполнение пропущено.`); return; }

  const crops = [];
  for (const crop of CROPS) crops.push(await post('/crops', crop));
  console.log(`Культур создано: ${crops.length}`);

  const gardens = [];
  for (const spec of GARDENS) {
    const crop = crops.find(item => item.name === spec.crop);
    const garden = await post('/gardens', { name: spec.name, crop_id: crop.id, area_ha: spec.area_ha, planting_date: spec.planting_date, places_per_row: spec.places_per_row });
    gardens.push(garden);
    console.log(`Сад «${garden.name}»: ${garden.initial_tree_count} деревьев, ${Math.ceil(garden.initial_tree_count / garden.places_per_row)} ряда`);
  }

  const [north] = gardens;
  await patch('/settings', { current_garden_id: north.id });
  await patch(`/gardens/${north.id}/finance`, { revenue_cents: 36000000, annual_revenue_cents: 90000000, annual_costs_cents: 30000000 });
  for (const expense of EXPENSES) await post(`/gardens/${north.id}/expenses`, expense);
  console.log(`Затрат добавлено: ${EXPENSES.length}`);

  const trees = await get(`/gardens/${north.id}/trees`);
  const pick = (from, count) => trees.slice(from, from + count).map(tree => tree.id);
  const zones = [
    await post(`/gardens/${north.id}/zones`, { name: 'Молодые посадки', color: 0, tree_ids: pick(0, 12) }),
    await post(`/gardens/${north.id}/zones`, { name: 'Восточная линия', color: 1, tree_ids: pick(20, 8) }),
  ];
  await post(`/gardens/${north.id}/schedules`, { zone_id: zones[0].id, start: '2026-10-29T09:00', end: '2026-10-29T10:30' });
  await post(`/gardens/${north.id}/schedules`, { zone_id: zones[1].id, start: '2026-10-29T18:00', end: '2026-10-29T18:30' });
  console.log(`Зон: ${zones.length}, интервалов полива: 2`);

  let records = 0;
  for (let index = 0; index < 10; index += 1) {
    await observation(north.id, trees[index].id, { status: 'WARNING', comment: 'Светлые пятна на нескольких листьях.', ...SPOTTED });
    records += 1;
  }
  for (let index = 10; index < 18; index += 1) {
    await observation(north.id, trees[index].id, { status: 'HEALTHY', comment: 'Видимых отклонений при осмотре не обнаружено.' });
    records += 1;
  }
  console.log(`Омотров создано: ${records}`);
  console.log('База заполнена. Запустите дэшборд: npm run dev');
}

main().catch(error => { console.error('Наполнение не выполнено:', error.message); process.exitCode = 1; });