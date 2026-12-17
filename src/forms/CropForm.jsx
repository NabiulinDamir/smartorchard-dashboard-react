import { useState } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { estimate, sameCrop, uid } from '../domain/numbers.js';
import { Field, FormError } from '../components/UI.jsx';
import FormActions from './FormActions.jsx';

export default function CropForm({ modal, onCancel }) {
  const C = useOrchard(), [draft, setDraft] = useState({ name: '', variety: '', row: '', tree: '' }), [error, setError] = useState('');
  function field(key, value) { setDraft(previous => ({ ...previous, [key]: value })); setError(''); }
  async function submit(event) {
    event.preventDefault();
    const crop = { name: draft.name.trim(), variety: draft.variety.trim(), row: draft.row.trim().replace(',', '.'), tree: draft.tree.trim().replace(',', '.') };
    if (!crop.name || crop.name.length > 60 || crop.variety.length > 60) return setError('Укажите название культуры до 60 символов. Сорт — до 60 символов.');
    if (!estimate('1', crop)) return setError('Укажите положительные расстояния, до трех знаков после запятой.');
    if (C.data.crops.some(item => sameCrop(item, crop))) return setError('Такая культура с этим сортом и схемой посадки уже есть.');
    crop.id = uid(); crop.prefix = { Миндаль: 'МД', Яблоня: 'ЯБ', Груша: 'ГР' }[crop.name] || 'СД';
    if (!await C.submit(() => C.repo.createCrop(crop), next => { next.crops.push(crop); }, 'Не удалось создать культуру.')) return setError('Культура не создана. Проверьте название и расстояния.');
    if (modal.gardenDraft) C.openModal('garden', { draft: { ...modal.gardenDraft, cropId: crop.id } }); else C.closeModal();
    C.toast('Культура создана и доступна для новых садов.');
  }
  return <form data-form="crop" onSubmit={submit} noValidate><Field name="name" label="Культура" maxLength={60} placeholder="Например, Вишня" value={draft.name} onChange={value => field('name', value)} /><Field name="variety" label="Сорт" maxLength={60} placeholder="Необязательно" value={draft.variety} onChange={value => field('variety', value)} /><div className="form-row"><Field name="row" label="Между рядами, м" type="number" min="0.001" step="0.001" value={draft.row} onChange={value => field('row', value)} /><Field name="tree" label="Между деревьями, м" type="number" min="0.001" step="0.001" value={draft.tree} onChange={value => field('tree', value)} /></div><p className="inline-note">Укажите положительные расстояния, до трех знаков после запятой. Схема используется для расчета числа деревьев при создании сада.</p><FormError>{error}</FormError><FormActions onCancel={onCancel} cancelLabel={modal.gardenDraft ? 'К созданию сада' : 'Отмена'}>Создать культуру</FormActions></form>;
}
