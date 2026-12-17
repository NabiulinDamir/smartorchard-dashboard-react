import { useState } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { DEMO_DATE } from '../domain/constants.js';
import { estimate, fmt, makeGarden, uid } from '../domain/numbers.js';
import { Field, FormError } from '../components/UI.jsx';
import Icon from '../components/Icon.jsx';
import FormActions from './FormActions.jsx';

export default function GardenForm({ modal, onCancel }) {
  const C = useOrchard(), [draft, setDraft] = useState(() => modal.draft || { name: '', cropId: C.data.crops[0].id, areaHa: '', places: '5', placesManual: false, plantingDate: DEMO_DATE });
  const [error, setError] = useState(''), crop = C.data.crops.find(crop => crop.id === draft.cropId), calculation = estimate(draft.areaHa, crop);
  const placesText = !draft.placesManual && calculation?.count >= 1 && calculation.count <= 10000 ? String(Math.ceil(Math.sqrt(calculation.count))) : draft.places;
  const places = Number(placesText), rows = calculation && places > 0 ? Math.ceil(calculation.count / places) : 0;
  const layout = calculation?.count >= 1 && calculation.count <= 10000 && Number.isInteger(places) && places > 0 && places <= Math.min(100, calculation.count) && rows <= 100;
  function field(key, value) { setDraft(previous => ({ ...previous, [key]: value, ...(key === 'places' ? { placesManual: true } : {}) })); setError(''); }
  async function submit(event) {
    event.preventDefault();
    if (!draft.name.trim()) return setError('Укажите название сада.');
    if (!calculation) return setError('Укажите положительную площадь, до четырех знаков после запятой.');
    if (calculation.count < 1 || calculation.count > 10000) return setError('Расчет должен дать от 1 до 10 000 деревьев.');
    if (!layout) return setError('Задайте от 1 до 100 мест в полном ряду и не больше 100 рядов.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.plantingDate) || draft.plantingDate > DEMO_DATE) return setError('Укажите дату посадки не позже 29 октября 2026.');
    const area = draft.areaHa.replace(',', '.'), name = draft.name.trim(), count = calculation.count;
    // Деревья сада создает бэкенд; локальный объект нужен для моков и для сообщения об успехе.
    const garden = { id: uid(), name, cropId: draft.cropId, areaHa: area, places, rows, initialCount: count, plantingDate: draft.plantingDate, finance: { revenue: 0, annualRevenue: 0, annualCosts: 0 }, trees: [] };
    if (!await C.submit(() => C.repo.createGarden(garden), next => {
      const mock = makeGarden({ name, crop, area, places, plantingDate: draft.plantingDate });
      next.gardens.push(mock); next.currentGarden = mock.id;
    }, 'Не удалось создать сад.')) return setError('Сад не создан. Проверьте площадь и число мест в ряду.');
    C.setUi(previous => ({ ...previous, modal: null, selected: null, selection: [], filter: 'all', query: '', rowPage: 0, colPage: 0, regPage: 0, boardMode: 'health' }));
    C.navigate('overview'); C.toast(`Создан сад · ${fmt(count)} деревьев.`);
  }
  return <form data-form="garden" onSubmit={submit} noValidate>
    <Field name="name" label="Название сада" value={draft.name} maxLength={80} placeholder="Например, Южный сад" onChange={value => field('name', value)} />
    <Field name="cropId" label="Культура и сорт" options={C.data.crops.map(crop => [crop.id, crop.name + (crop.variety ? ' · ' + crop.variety : '')])} value={draft.cropId} onChange={value => field('cropId', value)} />
    <button type="button" className="link-btn crop-shortcut" data-action="garden-new-crop" onClick={() => C.openModal('crop', { gardenDraft: { ...draft, places: placesText } })}><Icon name="plus" />Создать культуру</button>
    <div className="form-row"><Field name="rowSpacing" label="Между рядами, м" value={crop.row} readOnly onChange={() => {}} /><Field name="treeSpacing" label="Между деревьями, м" value={crop.tree} readOnly onChange={() => {}} /></div>
    <div className="form-row"><Field name="areaHa" label="Площадь, га" type="number" min="0.0001" step="0.0001" placeholder="0,0288" value={draft.areaHa} onChange={value => field('areaHa', value)} /><Field name="plantingDate" label="Дата посадки" type="date" max={DEMO_DATE} value={draft.plantingDate} onChange={value => field('plantingDate', value)} /></div>
    <div className="calculation" id="garden-calculation"><div className="sub-row"><span>Будет создано деревьев</span><strong>{calculation ? fmt(calculation.count) : '—'}</strong></div><p className="formula">N = площадь × 10 000 / ({crop.row} × {crop.tree}){calculation && <><br />{draft.areaHa} × 10 000 / ({crop.row} × {crop.tree}) = {fmt(calculation.raw, 4)} → {fmt(calculation.count)}</>}</p>
      {layout && <div className="layout-preview"><div>Рядов<b>{rows}</b></div><div>В полном ряду<b>{places}</b></div><div>В последнем<b>{calculation.count - (rows - 1) * places}</b></div></div>}
    </div><div className="form-row"><Field name="places" label="Мест в полном ряду" type="number" min="1" max="100" step="1" value={placesText} onChange={value => field('places', value)} /><p className="inline-note">Количество округляется вниз. Последний ряд может быть неполным. Доступно до 10 000 деревьев.</p></div><p className="inline-note">Схема подставляется из справочника культур. Значения в моках — демонстрационные.</p>
    <FormError>{error}</FormError><FormActions onCancel={onCancel}>Создать сад</FormActions>
  </form>;
}
