import { useState } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { categories, DEMO_DATE } from '../domain/constants.js';
import { expenseSum, money, uid } from '../domain/numbers.js';
import { Field, FormError } from '../components/UI.jsx';
import FormActions from './FormActions.jsx';

export default function ExpenseForm({ onCancel }) {
  const C = useOrchard(), [draft, setDraft] = useState({ title: '', category: 'Материалы', quantity: '1', unit: 'шт.', price: '', occurredAt: DEMO_DATE }), [error, setError] = useState('');
  const total = expenseSum(draft.quantity, draft.price);
  function field(key, value) { setDraft(previous => ({ ...previous, [key]: value })); setError(''); }
  async function submit(event) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.unit.trim()) return setError('Укажите название и единицу измерения.');
    if (total === null) return setError('Количество должно быть больше нуля, цена — не меньше нуля.');
    if (!draft.occurredAt || draft.occurredAt > DEMO_DATE) return setError('Укажите дату фактического расхода не позже 29 октября 2026.');
    const expense = { ...draft, id: uid(), gardenId: C.garden.id, title: draft.title.trim(), unit: draft.unit.trim(), cents: total };
    if (!await C.submit(() => C.repo.createExpense(expense), next => { next.expenses.push(expense); }, 'Не удалось сохранить затрату.')) return setError('Затрата не создана.');
    C.closeModal(); C.toast('Затрата добавлена в расчет сада.');
  }
  return <form data-form="expense" onSubmit={submit} noValidate><Field name="title" label="Наименование" value={draft.title} maxLength={100} placeholder="Например, удобрения" onChange={value => field('title', value)} /><Field name="category" label="Категория" options={categories.map(name => [name, name])} value={draft.category} onChange={value => field('category', value)} /><div className="form-row"><Field name="quantity" label="Количество" type="number" min="0.001" step="0.001" value={draft.quantity} onChange={value => field('quantity', value)} /><Field name="unit" label="Единица" maxLength={20} value={draft.unit} onChange={value => field('unit', value)} /></div><div className="form-row"><Field name="price" label="Цена за единицу, ₽" type="number" min="0" step="0.01" value={draft.price} onChange={value => field('price', value)} /><Field name="occurredAt" label="Дата расхода" type="date" max={DEMO_DATE} value={draft.occurredAt} onChange={value => field('occurredAt', value)} /></div><div className="calculation"><div className="sub-row"><span>Сумма затраты</span><strong id="expense-estimate">{total === null ? '—' : money(total)}</strong></div></div><p className="inline-note">Затрата относится напрямую к саду и учитывается в оценке окупаемости.</p><FormError>{error}</FormError><FormActions onCancel={onCancel}>Создать затрату</FormActions></form>;
}
