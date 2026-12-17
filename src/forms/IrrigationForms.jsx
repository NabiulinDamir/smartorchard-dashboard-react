import { useState } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { normalize, overlaps, pad, uid } from '../domain/numbers.js';
import { Field, FormError, IconButton } from '../components/UI.jsx';
import FormActions from './FormActions.jsx';

export function ZoneForm({ modal, onCancel }) {
  const C = useOrchard(), original = C.zones.find(zone => zone.id === modal.zoneId);
  const [draft, setDraft] = useState(() => ({ id: original?.id || null, name: original?.name || '', color: original?.color || ['one', 'two', 'three'][C.zones.length % 3], treeIds: [...(original?.treeIds || [])] }));
  const [error, setError] = useState(''), [rowPage, setRowPage] = useState(0), [colPage, setColPage] = useState(0);
  const r1 = rowPage * 8 + 1, r2 = Math.min(r1 + 7, C.garden.rows), p1 = colPage * 12 + 1, p2 = Math.min(p1 + 11, C.garden.places);
  const cells = [<span key="corner" />];
  for (let p = p1; p <= p2; p++) cells.push(<span key={`col-${p}`} className="col-label">{pad(p)}</span>);
  for (let r = r1; r <= r2; r++) {
    cells.push(<span key={`row-${r}`} className="row-label">{pad(r)}</span>);
    for (let p = p1; p <= p2; p++) {
      const tree = C.coord(r, p);
      if (!tree) { cells.push(<span key={`empty-${r}-${p}`} className="empty-cell" />); continue; }
      const owner = C.zoneFor(tree), occupied = owner && owner.id !== draft.id, selected = draft.treeIds.includes(tree.id);
      cells.push(<button key={tree.id} type="button" className={`tree-cell ${selected ? 'selected' : ''} ${occupied ? 'occupied' : ''}`} data-zone-cell={tree.id} aria-label={`Ряд ${r}, место ${p}${occupied ? ', занято другой зоной' : ''}`} aria-pressed={selected} disabled={occupied} onClick={() => { setDraft(previous => ({ ...previous, treeIds: previous.treeIds.includes(tree.id) ? previous.treeIds.filter(id => id !== tree.id) : [...previous.treeIds, tree.id] })); setError(''); }}>{pad(p)}</button>);
    }
  }
  async function submit(event) {
    event.preventDefault();
    if (!draft.name.trim()) return setError('Укажите название зоны.');
    if (!draft.treeIds.length) return setError('Выберите хотя бы одно дерево.');
    if (C.zones.some(zone => zone.id !== draft.id && normalize(zone.name) === normalize(draft.name))) return setError('Зона с таким названием уже есть.');
    if (draft.treeIds.some(id => !C.findTree(id) || C.zones.some(zone => zone.id !== draft.id && zone.treeIds.includes(id)))) return setError('Часть клеток недоступна или занята другой зоной.');
    const zone = { ...draft, id: draft.id || uid(), name: draft.name.trim(), gardenId: C.garden.id }, update = Boolean(draft.id);
    if (!await C.submit(() => C.repo.saveZone(zone, update), next => { const index = next.zones.findIndex(item => item.id === zone.id); if (index < 0) next.zones.push(zone); else next.zones[index] = zone; }, 'Не удалось сохранить зону.')) return setError('Зона не сохранена.');
    C.setUi(previous => ({ ...previous, modal: null, boardMode: 'zones' })); C.toast(`Зона сохранена · ${zone.treeIds.length} деревьев.`);
  }
  return <form data-form="zone" onSubmit={submit} noValidate><div className="form-row"><Field name="name" label="Название зоны" maxLength={60} value={draft.name} onChange={name => { setDraft(previous => ({ ...previous, name })); setError(''); }} /><Field name="color" label="Цвет на доске" options={[[ 'one', 'Зеленый' ], [ 'two', 'Сиреневый' ], [ 'three', 'Оливковый' ]]} value={draft.color} onChange={color => setDraft(previous => ({ ...previous, color }))} /></div>
    <div className="modal-toolbar"><small>Выбрано деревьев: <strong id="zone-count">{draft.treeIds.length}</strong></small><button type="button" className="link-btn" onClick={() => setDraft(previous => ({ ...previous, treeIds: [] }))}>Очистить выбор</button></div><div className="zone-picker-grid"><div className="orchard-grid" style={{ '--cols': p2 - p1 + 1 }}>{cells}</div><div className="board-footer"><small>Ряды {r1}–{r2} · места {p1}–{p2}</small><span className="pagers"><IconButton icon="chevron-up" label="Предыдущие ряды зоны" disabled={!rowPage} onClick={() => setRowPage(rowPage - 1)} /><IconButton icon="chevron-down" label="Следующие ряды зоны" disabled={r2 === C.garden.rows} onClick={() => setRowPage(rowPage + 1)} /><IconButton icon="chevron-left" label="Предыдущие места зоны" disabled={!colPage} onClick={() => setColPage(colPage - 1)} /><IconButton icon="chevron-right" label="Следующие места зоны" disabled={p2 === C.garden.places} onClick={() => setColPage(colPage + 1)} /></span></div></div><p className="hint">Дерево может входить только в одну зону. Занятые другой зоной клетки недоступны.</p><FormError>{error}</FormError><FormActions onCancel={onCancel}>Сохранить зону</FormActions></form>;
}
export function ScheduleForm({ onCancel }) {
  const C = useOrchard(), [draft, setDraft] = useState({ zoneId: C.zones[0]?.id || '', start: '2026-10-29T11:00', end: '2026-10-29T11:30' }), [error, setError] = useState('');
  function field(key, value) { setDraft(previous => ({ ...previous, [key]: value })); setError(''); }
  async function submit(event) {
    event.preventDefault();
    if (!C.zones.some(zone => zone.id === draft.zoneId)) return setError('Сначала создайте и выберите зону.');
    if (!draft.start || !draft.end || !Number.isFinite(Date.parse(draft.start)) || !Number.isFinite(Date.parse(draft.end)) || draft.end <= draft.start) return setError('Окончание должно быть позже начала.');
    if (C.schedules.some(item => item.zoneId === draft.zoneId && overlaps(item, draft))) return setError('В этой зоне уже есть пересекающийся интервал.');
    const schedule = { ...draft, id: uid(), gardenId: C.garden.id };
    if (!await C.submit(() => C.repo.createSchedule(schedule), next => { next.schedules.push(schedule); }, 'Не удалось сохранить интервал.')) return setError('Интервал не сохранен.');
    C.closeModal(); C.toast('Интервал автополива добавлен.');
  }
  return <form data-form="schedule" onSubmit={submit} noValidate><Field name="zoneId" label="Зона полива" options={C.zones.map(zone => [zone.id, `${zone.name} · ${zone.treeIds.length} деревьев`])} value={draft.zoneId} onChange={value => field('zoneId', value)} /><div className="form-row"><Field name="start" label="Начало" type="datetime-local" value={draft.start} onChange={value => field('start', value)} /><Field name="end" label="Окончание" type="datetime-local" value={draft.end} onChange={value => field('end', value)} /></div><p className="inline-note">Начало включительно, окончание исключительно. Пересечения в одной зоне не допускаются. Исполнение в макете демонстрационное.</p><FormError>{error}</FormError><FormActions onCancel={onCancel}>Сохранить интервал</FormActions></form>;
}
