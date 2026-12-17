import { useEffect, useRef } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { date } from '../domain/numbers.js';
import { IconButton } from '../components/UI.jsx';
import GardenForm from '../forms/GardenForm.jsx';
import CropForm from '../forms/CropForm.jsx';
import ExpenseForm from '../forms/ExpenseForm.jsx';
import { ScheduleForm, ZoneForm } from '../forms/IrrigationForms.jsx';
import TreeDialog from './TreeDialog.jsx';
import RecordDialog from './RecordDialog.jsx';

const components = { garden: GardenForm, crop: CropForm, expense: ExpenseForm, zone: ZoneForm, schedule: ScheduleForm, tree: TreeDialog, record: RecordDialog };
export default function DialogHost() {
  const C = useOrchard(), modal = C.ui.modal, ref = useRef(null), lastFocus = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (modal && !dialog.open) { lastFocus.current = document.activeElement; dialog.showModal(); }
    if (!modal && dialog.open) { dialog.close(); if (lastFocus.current?.isConnected) lastFocus.current.focus(); }
  }, [modal]);
  function cancel() { if (modal?.type === 'crop' && modal.gardenDraft) C.openModal('garden', { draft: modal.gardenDraft }); else C.closeModal(); }
  const Component = modal && components[modal.type];
  const tree = modal?.treeId ? C.findTree(modal.treeId) : null;
  const record = modal?.recordId ? C.observations.find(record => record.id === modal.recordId) : null;
  const recordTree = record && C.findTree(record.treeId);
  const heading = modal && ({ garden: ['Новый сад', 'Площадь и схема посадки определяют число деревьев'], crop: ['Новая культура', 'Культура, сорт и схема посадки'],
    expense: ['Новая затрата', C.garden.name + ' · фактический расход'], zone: [modal.zoneId ? 'Изменить зону' : 'Новая зона полива', 'Выбирайте отдельные деревья в любых рядах'], schedule: ['Интервал автополива', 'Автоматическое действие для выбранной зоны'],
    tree: [tree ? C.code(tree) : 'Дерево не найдено', C.garden.name + ' · паспорт растения'], record: [recordTree ? 'Осмотр ' + C.code(recordTree) : 'Осмотр не найден', record ? date(record.createdAt, true) + ' · Елена Соколова' : ''] }[modal.type]);
  return <dialog id="dialog" ref={ref} className={modal?.type === 'tree' ? 'drawer' : modal?.type === 'zone' ? 'zone-modal' : ''} aria-labelledby="modal-title" onCancel={event => { event.preventDefault(); cancel(); }} onClick={event => {
    if (event.target !== ref.current) return; const rect = ref.current.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) cancel();
  }}>{Component && <><div className="modal-head"><div><h2 id="modal-title">{heading[0]}</h2><p>{heading[1]}</p></div><IconButton icon="x" label="Закрыть" data-action="modal-close" onClick={cancel} /></div><div className="modal-body"><Component key={modal.key} modal={modal} onCancel={cancel} /></div></>}</dialog>;
}
