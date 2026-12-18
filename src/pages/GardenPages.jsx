import { useOrchard } from '../state/OrchardContext.jsx';
import { fmt } from '../domain/numbers.js';
import { Button, CardHeader, Detail, Empty, Heading } from '../components/UI.jsx';
import Icon from '../components/Icon.jsx';
import OrchardBoard from '../components/OrchardBoard.jsx';
import TreePanel, { HealthCard, RecordRow } from '../components/TreePanel.jsx';

export function FirstGarden() {
  const { data, openModal } = useOrchard();
  const hasCrops = data.crops.length > 0;
  return <section className="card first-garden">
    <div className="first-garden-mark"><Icon name="trees" /></div>
    <h1>Создайте первый сад</h1>
    <p>{hasCrops
      ? 'Выберите культуру и укажите площадь участка. По схеме посадки мы рассчитаем число деревьев и рядов.'
      : 'Сначала добавьте культуру и укажите расстояния между деревьями и рядами. Затем задайте площадь сада.'}</p>
    {hasCrops
      ? <Button icon="plus" data-action="new-garden" onClick={() => openModal('garden')}>Создать сад</Button>
      : <Button icon="plus" data-action="new-crop" onClick={() => openModal('crop', { thenGarden: true })}>Добавить культуру</Button>}
  </section>;
}

export function OverviewPage() {
  const C = useOrchard(), { garden, crop, counts } = C, n = garden.trees.length;
  const metrics = [
    ['all', 'Деревьев в саду', n, 'trees', `${garden.rows} ряда · до ${garden.places} мест`],
    ['healthy', 'Здоровые', counts.healthy, 'check', `${fmt(counts.healthy / n * 100, 1)}% посадок`],
    ['warning', 'Есть отклонения', counts.warning, 'scan-eye', 'Открыть деревья'],
    ['unknown', 'Не обследовано', counts.unknown, 'circle-dashed', `${fmt((n - counts.unknown) / n * 100, 1)}% деревьев обследовано`],
  ];
  return <><Heading title={garden.name} action={<Button icon="plus" data-action="new-garden" onClick={() => C.openModal('garden')}>Новый сад</Button>}>{crop.name}{crop.variety && ` · ${crop.variety}`}<span>·</span>{fmt(Number(garden.areaHa), 4)} га<span>·</span>Схема {crop.row} × {crop.tree} м</Heading>
    <div className="stats">{metrics.map(([status, title, count, icon, foot]) => <button type="button" key={status} className={`stat ${status}`} data-stat-filter={status} onClick={() => C.filterBy(status, true)}><div className="stat-label">{title}<Icon name={icon} /></div><div className="stat-value">{fmt(count)}</div><div className="stat-foot">{status !== 'all' && <i className={`dot ${status}`} />}{foot}</div></button>)}</div>
    <div className="content-grid"><div><OrchardBoard overview /><section className="card section-gap"><CardHeader title="Последние осмотры" action={<button type="button" className="link-btn" onClick={() => C.navigate('observations')}>Все осмотры<Icon name="arrow-up-right" /></button>}>История наблюдений по выбранному саду</CardHeader>
      {C.observations.slice(0, 3).map(record => <RecordRow key={record.id} record={record} />)}{!C.observations.length && <Empty title="Осмотров пока нет" icon="scan-eye">Осмотры добавляются в мобильном приложении.</Empty>}
    </section></div><div><TreePanel /><div className="section-gap"><HealthCard /></div></div></div>
  </>;
}
export function BoardPage() {
  const C = useOrchard();
  return <><Heading title="Доска сада">{C.garden.name} · {fmt(C.garden.trees.length)} деревьев · {fmt(Number(C.garden.areaHa), 4)} га</Heading><div className="content-grid"><OrchardBoard /><TreePanel /></div></>;
}
export function GardensPage() {
  const C = useOrchard();
  return <><Heading title="Мои сады" picker={false} action={<Button icon="plus" data-action="new-garden" onClick={() => C.openModal('garden')}>Создать сад</Button>}>Реестр участков и структура посадок</Heading>
    <div className="garden-cards">{C.data.gardens.map(garden => {
      const crop = C.data.crops.find(crop => crop.id === garden.cropId);
      return <section className="card garden-card" key={garden.id}><div className="garden-art" /><h2>{garden.name}</h2><small>{crop.name}{crop.variety && ' · ' + crop.variety}</small><div className="garden-details"><Detail label="Площадь">{fmt(Number(garden.areaHa), 4)} га</Detail><Detail label="Деревьев">{fmt(garden.initialCount)}</Detail><Detail label="Схема посадки">{crop.row} × {crop.tree} м</Detail><Detail label="Структура">{garden.rows} ряда · до {garden.places} мест</Detail></div>
        <Button kind="secondary full" data-open-garden={garden.id} onClick={() => { C.chooseGarden(garden.id); C.navigate('overview'); }}>Открыть сад<Icon name="arrow-up-right" /></Button></section>;
    })}</div>
  </>;
}
export function CropsPage() {
  const C = useOrchard();
  return <><Heading title="Культуры" picker={false} action={<Button icon="plus" data-action="new-crop" onClick={() => C.openModal('crop')}>Создать культуру</Button>}>Справочник культур, сортов и схем посадки</Heading>
    <div className="catalog-list">{C.data.crops.map(crop => <section className="card catalog-card" key={crop.id}><Icon name="sprout" /><h2>{crop.name}</h2><small>{crop.variety || 'Сорт не указан'}</small><div className="catalog-details"><Detail label="Между рядами">{crop.row} м</Detail><Detail label="Между деревьями">{crop.tree} м</Detail><Detail label="Плотность">{fmt(10000 / (Number(crop.row) * Number(crop.tree)), 1)} деревьев/га</Detail></div><p className="hint">Культура и схема выбираются при создании сада.</p></section>)}</div>
    {!C.data.crops.length && <section className="card"><Empty title="Культур пока нет">Добавьте культуру и укажите расстояния между рядами и деревьями.</Empty></section>}
  </>;
}
export function ObservationsPage() {
  const C = useOrchard();
  return <><Heading title="Осмотры и ИИ">{C.garden.name} · история осмотров и сохраненные результаты</Heading><section className="card"><CardHeader title="История осмотров" action={<span className="badge">{C.observations.length} записей</span>}>Фото, наблюдения и рекомендации</CardHeader>
    {C.observations.map(record => <RecordRow key={record.id} record={record} />)}{!C.observations.length && <Empty title="Осмотров пока нет" icon="scan-eye">Фото, диагнозы и рекомендации появятся после сохранения осмотров в мобильном приложении.</Empty>}
  </section></>;
}
