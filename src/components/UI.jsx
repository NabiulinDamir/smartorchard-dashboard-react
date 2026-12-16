import { useId } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { statuses } from '../domain/constants.js';
import Icon from './Icon.jsx';

export function Button({ children, icon, kind = '', className = '', ...props }) {
  return <button type="button" className={`btn ${kind} ${className}`.trim()} {...props}>{icon && <Icon name={icon} />}{children}</button>;
}
export function IconButton({ icon, label, ...props }) { return <button type="button" className="icon-btn" aria-label={label} {...props}><Icon name={icon} /></button>; }
export function Badge({ status }) {
  const icon = status === 'healthy' ? 'check' : status === 'warning' ? 'triangle-alert' : status === 'dead' ? 'x' : 'circle-dashed';
  return <span className={`badge ${status}`}><Icon name={icon} />{statuses[status]}</span>;
}
export function Detail({ label, children }) { return <div className="detail"><span>{label}</span><span>{children}</span></div>; }
export function Empty({ title, children, icon = 'sprout' }) { return <div className="empty"><Icon name={icon} /><h3>{title}</h3><p>{children}</p></div>; }
export function GardenPicker() {
  const { data, garden, chooseGarden } = useOrchard();
  return <select className="garden-select" value={garden.id} onChange={event => chooseGarden(event.target.value)} aria-label="Текущий сад" data-input="garden">
    {data.gardens.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select>;
}
export function Heading({ title, children, action, picker = true }) {
  return <div className="page-heading"><div><div className="eyebrow">Помощник садовода</div><h1>{title}</h1><div className="page-sub">{children}</div></div>
    <div className="heading-actions">{picker && <GardenPicker />}{action}</div></div>;
}
export function CardHeader({ title, children, action }) { return <div className="card-head"><div><h2>{title}</h2>{children && <small>{children}</small>}</div>{action}</div>; }
export function Field({ label, value, onChange, name, options, ...props }) {
  const id = useId();
  return <label className="field" htmlFor={id}>{label}{options
    ? <select id={id} name={name} data-model={name} value={value} onChange={event => onChange(event.target.value)} {...props}>{options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>
    : <input id={id} name={name} data-model={name} value={value} onChange={event => onChange(event.target.value)} {...props} />}</label>;
}
export function FormError({ children }) { return children ? <div className="error" role="alert">{children}</div> : null; }
export function InfoNote({ children }) { return <div className="module-banner"><Icon name="info" /><span>{children}</span></div>; }
export function Pagination({ page, count, onChange, from, to, total, label = 'страница' }) {
  return <div className="table-footer"><span>{total ? `${from}–${to} из ${total}` : 'Нет результатов'}</span><div className="pagers">
    <IconButton icon="chevron-left" label={`Предыдущая ${label}`} disabled={page === 0} onClick={() => onChange(page - 1)} />
    <span>{page + 1} / {Math.max(1, count)}</span><IconButton icon="chevron-right" label={`Следующая ${label}`} disabled={page + 1 >= count} onClick={() => onChange(page + 1)} />
  </div></div>;
}
