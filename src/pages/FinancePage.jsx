import { useState } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { categories } from '../domain/constants.js';
import { date, exportCSV, fixed, fmt, money, noun } from '../domain/numbers.js';
import { Button, CardHeader, Empty, Field, Heading, InfoNote } from '../components/UI.jsx';
import Icon from '../components/Icon.jsx';

export default function FinancePage() {
  const C = useOrchard(), [draft, setDraft] = useState(() => Object.fromEntries(Object.entries(C.garden.finance).map(([key, value]) => [key, String(value / 100)])));
  const total = C.total, finance = C.garden.finance, remaining = Math.max(0, total - finance.revenue), net = finance.annualRevenue - finance.annualCosts;
  const years = Math.round(remaining / net * 10) / 10;
  const payback = !total ? 'Нет затрат' : !remaining ? 'Затраты покрыты' : net <= 0 ? 'Не окупается' : remaining / net < .1 ? 'Менее 0,1 года' : fmt(years, 1) + ' ' + (Number.isInteger(years) ? noun(years, 'год', 'года', 'лет') : 'года');
  const metrics = [['Накопленные затраты', money(total), 'receipt'], ['Полученная выручка', money(finance.revenue), 'circle-dollar-sign'], ['Осталось покрыть', money(remaining), 'chart-column'], ['Оценка срока', payback, 'chart-no-axes-combined']];
  async function calculate() {
    const numbers = Object.entries(draft).map(([key, value]) => [key, fixed(value, 2)]);
    if (numbers.some(([, value]) => value === null || value > 100000000000000n)) return C.toast('Введите неотрицательные суммы с точностью до копеек.');
    const finance = Object.fromEntries(numbers.map(([key, value]) => [key, Number(value)]));
    if (await C.submit(() => C.repo.updateFinance(finance), next => { next.gardens.find(garden => garden.id === C.garden.id).finance = finance; }, 'Не удалось сохранить сценарий.')) C.toast('Сценарный расчет обновлен.');
  }
  const download = () => exportCSV([['Дата', 'Наименование', 'Категория', 'Количество', 'Единица', 'Цена ₽', 'Сумма ₽'], ...C.costs.map(item => [item.occurredAt, item.title, item.category, item.quantity, item.unit, item.price, (item.cents / 100).toFixed(2)])], 'SmartOrchard-затраты.csv');
  return <><Heading title="Затраты и окупаемость" action={<Button icon="plus" data-action="new-expense" onClick={() => C.openModal('expense')}>Новая затрата</Button>}>{C.garden.name} · расходы с начала учета</Heading><InfoNote>Затраты относятся к саду. Прогноз строится по заданным значениям выручки и годовых расходов.</InfoNote>
    <div className="stats">{metrics.map(([label, value, icon]) => <div className="stat" key={label}><div className="stat-label">{label}<Icon name={icon} /></div><div className="stat-value financial-value">{value}</div><div className="stat-foot">{label === 'Оценка срока' ? 'Сценарная оценка' : 'RUB · с начала учета'}</div></div>)}</div>
    <div className="content-grid"><div><section className="card"><CardHeader title="История затрат" action={<Button icon="download" kind="secondary small" onClick={download}>CSV</Button>}>{C.costs.length} {noun(C.costs.length, 'запись', 'записи', 'записей')}</CardHeader>
      <div className="table-scroll"><table><thead><tr><th>Наименование</th><th>Категория</th><th>Дата</th><th>Сумма</th></tr></thead><tbody>{C.costs.slice().sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)).map(item => <tr key={item.id}><td><strong>{item.title}</strong><br /><small>{item.quantity} {item.unit} × {item.price} ₽</small></td><td className="muted">{item.category}</td><td className="muted">{date(item.occurredAt)}</td><td className="money"><strong>{money(item.cents)}</strong></td></tr>)}</tbody></table></div>{!C.costs.length && <Empty title="Затраты еще не добавлены" icon="receipt">Создайте первую запись фактического расхода.</Empty>}
    </section><section className="card section-gap"><CardHeader title="Структура затрат" /><div className="card-body"><div className="cost-bars">{categories.map(category => [category, C.costs.filter(item => item.category === category).reduce((sum, item) => sum + item.cents, 0)]).filter(([, value]) => value > 0).map(([category, value]) => <div className="cost-bar" key={category}><div className="sub-row"><span>{category}</span><strong>{money(value)}</strong></div><div className="cost-bar-track"><span style={{ width: total ? value / total * 100 + '%' : '0%' }} /></div></div>)}{!total && <p className="inline-note">Структура появится после добавления затрат.</p>}</div></div></section></div>
      <section className="card finance-summary"><div className="eyebrow">Сценарный прогноз</div><h2>До покрытия затрат</h2><div className={`payback ${payback.length > 12 ? 'long-payback' : ''}`}>{payback}</div><p className="inline-note">При чистом годовом потоке {money(net)}.</p><div className="finance-fields">{[['revenue', 'Полученная выручка, ₽'], ['annualRevenue', 'Ожидаемая выручка за год, ₽'], ['annualCosts', 'Ожидаемые расходы за год, ₽']].map(([key, label]) => <Field key={key} name={key} label={label} type="number" min="0" step="0.01" value={draft[key]} onChange={value => setDraft(previous => ({ ...previous, [key]: value }))} data-finance={key} />)}<Button kind="secondary full" data-action="finance-calculate" onClick={calculate}>Пересчитать сценарий</Button></div><p className="hint">Остаток покрытия / положительный годовой поток. Равномерный будущий доход, без новых капитальных вложений и дисконтирования.</p></section>
    </div>
  </>;
}
