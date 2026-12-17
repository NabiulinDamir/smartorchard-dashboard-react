import { useEffect, useState } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { date } from '../domain/numbers.js';
import TreePanel, { RecordRow } from '../components/TreePanel.jsx';
import { Empty, FormError } from '../components/UI.jsx';
import Icon from '../components/Icon.jsx';

export default function TreeDialog({ modal }) {
  const C = useOrchard(), tree = C.findTree(modal.treeId), [tab, setTab] = useState('history'), [note, setNote] = useState(''), [error, setError] = useState('');
  useEffect(() => { if (tree) C.loadNotes(tree.id); }, [tree?.id]);
  if (!tree) return <Empty title="Дерево недоступно">Выберите дерево текущего сада.</Empty>;
  const records = C.observations.filter(record => record.treeId === tree.id);
  async function submit(event) {
    event.preventDefault();
    if (!note.trim()) return setError('Введите текст заметки.');
    if (!await C.submit(() => C.repo.addNote(tree.id, note.trim()), next => { next.gardens.find(garden => garden.id === C.garden.id).trees.find(item => item.id === tree.id).notes.push({ text: note.trim(), createdAt: new Date().toISOString() }); }, 'Не удалось сохранить заметку.')) return setError('Заметка не сохранена.');
    setNote(''); setError(''); C.toast('Заметка добавлена.');
  }
  return <><TreePanel tree={tree} drawer /><div className="tabs"><button type="button" data-drawer-tab="history" className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>История осмотров <small>{records.length}</small></button><button type="button" data-drawer-tab="notes" className={tab === 'notes' ? 'active' : ''} onClick={() => setTab('notes')}>Заметки <small>{tree.notes.length}</small></button></div>
    {tab === 'history' ? records.length ? records.map(record => <RecordRow key={record.id} record={record} />) : <Empty title="Осмотров пока нет" icon="clipboard-list">Осмотры добавляются в мобильном приложении.</Empty>
      : <>{tree.notes.map((item, i) => <div key={i} className="note-item">{item.text}<br /><small>{date(item.createdAt, true)}</small></div>)}{!tree.notes.length && <p className="inline-note note-empty">Заметок пока нет.</p>}
        <form data-form="note" className="note-form" onSubmit={submit} noValidate><label className="field">Новая заметка<textarea data-model="note" maxLength={2000} value={note} onChange={event => { setNote(event.target.value); setError(''); }} /></label><FormError>{error}</FormError><button className="btn secondary full" type="submit"><Icon name="plus" />Добавить заметку</button></form></>}
  </>;
}
