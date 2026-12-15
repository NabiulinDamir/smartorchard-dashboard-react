import { uid, makeGarden } from '../domain/numbers.js';
import { shift, diagnosisNames } from '../domain/analytics.js';
import { DEMO_DATE } from '../domain/constants.js';

export function createMockData() {
  const crops = [
    { id: 'crop-almond', name: 'Миндаль', variety: 'Никитский', row: '6', tree: '4', prefix: 'МД' },
    { id: 'crop-apple', name: 'Яблоня', variety: 'Гала', row: '4', tree: '2', prefix: 'ЯБ' },
    { id: 'crop-pear', name: 'Груша', variety: 'Лада', row: '5', tree: '3', prefix: 'ГР' },
  ];
  const north = makeGarden({ name: 'Северный сад', crop: crops[0], area: '2', places: 35, plantingDate: '2021-03-15', seeded: true });
  const apple = makeGarden({ name: 'Яблоневый сад', crop: crops[1], area: '0.24', places: 20, plantingDate: '2024-04-12', seeded: true });
  const trial = makeGarden({ name: 'Опытный участок', crop: crops[0], area: '0.032', places: 5, plantingDate: '2026-04-10' });
  const at = (r, p) => north.trees.find(tree => tree.row === r && tree.place === p);
  const tree = at(3, 5), second = at(2, 3), third = at(4, 8);
  tree.status = 'warning'; second.status = 'healthy'; third.status = 'unknown';
  const diagnosis = 'Признаки пятнистости листьев';
  const recommendations = 'Повторно осмотреть листья с обеих сторон и соседние деревья. Зафиксировать распространение пятен и уточнить причину у агронома.';
  const observations = [
    { id: uid(), gardenId: north.id, treeId: third.id, createdAt: '2026-10-28T14:10:00+05:00', status: 'unknown', comment: 'Осмотр ствола. Нужна дополнительная фотография.', diagnosis: '', recommendations: '', photoKind: null, ai: null },
    { id: uid(), gardenId: north.id, treeId: second.id, createdAt: '2026-10-29T08:45:00+05:00', status: 'healthy', comment: 'Видимых отклонений при осмотре не обнаружено.', diagnosis: '', recommendations: '', photoKind: null, ai: null },
    { id: uid(), gardenId: north.id, treeId: tree.id, createdAt: '2026-10-29T09:20:00+05:00', status: 'warning', comment: 'Светлые пятна на нескольких листьях.', diagnosis, recommendations, photoKind: 'sample', ai: { diagnosis, recommendations }, edited: false },
  ];
  const zone = (name, color, coords) => ({ id: uid(), gardenId: north.id, name, color, treeIds: coords.map(([r, p]) => at(r, p).id) });
  const zones = [
    zone('Молодые посадки', 'one', [[1, 2], [1, 3], [2, 2], [2, 3], [2, 4], [3, 3], [3, 4], [3, 5], [4, 4], [4, 5], [5, 4], [5, 5]]),
    zone('Восточная линия', 'two', [[1, 9], [1, 10], [2, 10], [2, 11], [3, 10], [3, 11], [4, 11], [4, 12]]),
  ];
  north.finance = { revenue: 36000000, annualRevenue: 90000000, annualCosts: 30000000 };
  const expenses = [
    ['Закладка сада', 'Посадочный материал', 76000000, '2021-03-15'],
    ['Капельная система', 'Оборудование', 22000000, '2021-03-20'],
    ['Удобрения', 'Материалы', 14000000, '2026-04-15'],
    ['Вода, энергия и услуги', 'Услуги', 12000000, '2026-10-20'],
  ].map(([title, category, cents, occurredAt]) => ({ id: uid(), gardenId: north.id, title, category, cents, quantity: '1', unit: 'компл.', price: String(cents / 100), occurredAt }));
  const data = { schema: 1, crops, gardens: [north, apple, trial], currentGarden: north.id, observations, zones,
    schedules: [
      { id: uid(), gardenId: north.id, zoneId: zones[0].id, start: '2026-10-29T09:00', end: '2026-10-29T10:30' },
      { id: uid(), gardenId: north.id, zoneId: zones[1].id, start: '2026-10-29T18:00', end: '2026-10-29T18:30' },
    ], expenses };
  seedDiseaseHistory(data);
  return data;
}

function seedDiseaseHistory(data) {
  const dates = ['2026-08-08', '2026-08-24', '2026-09-01', '2026-09-10', '2026-09-18', '2026-09-26', '2026-10-02', '2026-10-06', '2026-10-12', '2026-10-18', '2026-10-21', '2026-10-24', '2026-10-27'];
  data.gardens.slice(0, 2).forEach((garden, gi) => {
    const occupied = new Set(data.observations.filter(record => record.gardenId === garden.id).map(record => record.treeId));
    garden.trees.filter(tree => !occupied.has(tree.id) && tree.status !== 'dead').slice(10, gi ? 22 : 48).forEach((tree, i) => {
      const first = dates[Math.min(dates.length - 1, Math.floor(i / 3))];
      const key = Object.keys(diagnosisNames)[i % 3], label = diagnosisNames[key];
      const record = (day, positive, comment) => ({ id: uid(), gardenId: garden.id, treeId: tree.id, createdAt: day + 'T10:15:00+05:00', status: positive ? 'warning' : 'healthy',
        diagnosis: positive ? label : '', diagnosisCode: positive ? key : null, recommendations: positive ? 'Повторно осмотреть дерево и уточнить предполагаемую причину у агронома.' : 'Продолжить наблюдение.',
        comment, photoKind: null, ai: null, demo: true, source: 'mobile' });
      const history = [record(first, true, 'Демонстрационный осмотр из мобильного приложения.')];
      if (shift(first, 2) <= DEMO_DATE) history.push(record(shift(first, 2), true, 'Повторное наблюдение того же предполагаемого диагноза.'));
      if (i % 3 === 0 && shift(first, 10) <= DEMO_DATE) history.push(record(shift(first, 10), false, 'При повторном осмотре видимых отклонений не обнаружено.'));
      data.observations.push(...history); tree.status = history.at(-1).status;
    });
  });
}
