import { useOrchard } from '../state/OrchardContext.jsx';
import { date, noun } from '../domain/numbers.js';
import { Button, CardHeader, Empty, Heading, IconButton, InfoNote } from '../components/UI.jsx';
import OrchardBoard from '../components/OrchardBoard.jsx';

export default function IrrigationPage() {
  const C = useOrchard();
  function addSchedule() { if (!C.zones.length) { C.openModal('zone'); C.toast('Сначала создайте зону из клеток.'); } else C.openModal('schedule'); }
  async function removeSchedule(id) { if (await C.submit(() => C.repo.deleteSchedule(id), 'Не удалось удалить интервал.')) C.toast('Интервал удален.'); }
  return <><Heading title="Автополив" action={<Button icon="plus" data-action="new-schedule" onClick={addSchedule}>Новый интервал</Button>}>{C.garden.name} · зоны из отдельных деревьев</Heading>
    <InfoNote>На доске показан полив по расписанию. Фактическая подача воды зависит от оборудования.</InfoNote>
    <div className="content-grid"><div><OrchardBoard /><section className="card section-gap"><CardHeader title="Интервалы полива" action={<label className="field preview-time">Показать расписание на<input type="datetime-local" value={C.scheduleTime} data-input="preview-time" onChange={event => C.setUi(previous => ({ ...previous, previewAt: event.target.value || null }))} /></label>} />
      {C.ui.previewAt && <button type="button" className="link-btn reset-time" onClick={() => C.setUi(previous => ({ ...previous, previewAt: null }))}>Вернуться к текущему времени</button>}
      {C.schedules.map(schedule => { const zone = C.zones.find(zone => zone.id === schedule.zoneId), active = C.scheduleTime >= schedule.start && C.scheduleTime < schedule.end; return <div className="schedule-row" key={schedule.id}><div><h3>{zone?.name || 'Зона удалена'}</h3><small>{date(schedule.start)} · {zone?.treeIds.length || 0} деревьев</small></div><div className="schedule-time">{schedule.start.slice(11, 16)} — {schedule.end.slice(11, 16)}</div><span className={`badge ${active ? 'water' : ''}`}>{active ? 'Действует' : C.scheduleTime >= schedule.end ? 'Завершен' : 'Запланирован'}</span><IconButton icon="trash-2" label={`Удалить интервал ${zone?.name || ''}`} data-delete-schedule={schedule.id} onClick={() => removeSchedule(schedule.id)} /></div>; })}
      {!C.schedules.length && <Empty title="Интервалов пока нет" icon="calendar-range">Задайте, где и когда действует автополив.</Empty>}
    </section></div><section className="card"><CardHeader title="Зоны полива" action={<IconButton icon="plus" label="Создать зону" data-action="new-zone" onClick={() => C.openModal('zone')} />}>{C.zones.length} {noun(C.zones.length, 'зона', 'зоны', 'зон')} · выбор клеток</CardHeader>
      {C.zones.map(zone => <div className="zone-row" key={zone.id}><i className={`zone-swatch ${zone.color}`} /><span className="zone-name"><strong>{zone.name}</strong><small>{zone.treeIds.length} деревьев</small></span><button type="button" data-edit-zone={zone.id} onClick={() => C.openModal('zone', { zoneId: zone.id })}>Изменить</button></div>)}
      {!C.zones.length && <Empty title="Зон пока нет" icon="droplets">Выберите деревья на доске.</Empty>}<div className="card-body"><p className="hint">Зона может пересекать несколько рядов. Каждое дерево входит не более чем в одну зону.</p></div>
    </section></div>
  </>;
}
