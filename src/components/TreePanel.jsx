import { useOrchard } from '../state/OrchardContext.jsx';
import { date, fmt } from '../domain/numbers.js';
import { plural } from '../domain/constants.js';
import Icon from './Icon.jsx';
import { Badge, Button, Detail } from './UI.jsx';

export default function TreePanel({ tree: provided, drawer = false }) {
  const C = useOrchard(), tree = provided || C.selected;
  const { garden, crop } = C, zone = C.zoneFor(tree), record = C.last(tree), compact = C.ui.page === 'overview' && !drawer;
  return <section className="card tree-panel">
    {!compact && <div className="tree-mini-visual"><Icon name="tree-deciduous" /></div>}
    <div className="eyebrow">Паспорт дерева</div><div className="tree-code">{C.code(tree)}</div><p className="coords">Ряд {tree.row} · место {tree.place}</p><Badge status={tree.status} />
    {C.active(zone) && <div className="inline-water"><Icon name="droplets" />Действует демополив · {zone.name}</div>}
    <div className="tree-details">{compact ? <Detail label="Культура и сорт">{crop.name}{crop.variety && ' · ' + crop.variety}</Detail> : <><Detail label="Культура">{crop.name}</Detail><Detail label="Сорт">{crop.variety || 'Не указан'}</Detail></>}
      <Detail label="Год посадки">{garden.plantingDate.slice(0, 4)}</Detail>{!compact && <Detail label="Схема посадки">{crop.row} × {crop.tree} м</Detail>}
      <Detail label="Последний осмотр">{record ? date(record.createdAt) : 'Не проводился'}</Detail><Detail label="Зона полива">{zone?.name || 'Без зоны'}</Detail>
    </div><Button icon="qr-code" kind="secondary full" data-action="tree-qr" onClick={() => C.showQR(tree)}>QR-этикетка</Button>
    {!drawer && <div className="passport-link"><button type="button" className="link-btn" data-open-tree={tree.id} onClick={() => C.openModal('tree', { treeId: tree.id })}>Открыть паспорт и историю<Icon name="arrow-up-right" /></button></div>}
    {!compact && record?.diagnosis && <div className="latest-diagnosis"><div className="sub-row"><span className="eyebrow">Последний осмотр</span>{record.ai && <span className="badge">{C.source === 'api' ? 'ИИ' : 'Демо ИИ'}</span>}</div><p>{record.diagnosis}</p><button type="button" className="link-btn" data-record={record.id} onClick={() => C.openModal('record', { recordId: record.id })}>Фото и результат<Icon name="chevron-right" /></button></div>}
  </section>;
}
export function RecordRow({ record }) {
  const C = useOrchard(), tree = C.findTree(record.treeId);
  if (!tree) return null;
  return <button type="button" className="inspection-row" data-record={record.id} onClick={() => C.openModal('record', { recordId: record.id })}>
    <span className="inspection-icon"><Icon name={record.ai ? 'scan-eye' : 'clipboard-check'} /></span><span className="description"><strong>{C.code(tree)} · {record.diagnosis || 'Осмотр дерева'}</strong><small>Ряд {tree.row}, место {tree.place} · {record.ai ? (C.source === 'api' ? 'ИИ · проверено садоводом' : 'Демо ИИ · проверено садоводом') : 'Ручной осмотр'}</small></span>
    <span className="time">{date(record.createdAt)}<br /><Badge status={record.status} /></span><Icon name="chevron-right" />
  </button>;
}
export function HealthCard() {
  const { counts, garden } = useOrchard(), count = garden.trees.length;
  return <section className="card"><div className="card-head"><h2>Состояние посадок</h2><Icon name="chart-pie" /></div><div className="card-body">
    <div className="sub-row"><small>Обследовано</small><strong>{fmt((count - counts.unknown) / count * 100, 1)}%</strong></div><div className="progress-bar" aria-label="Доли состояний">{Object.entries(counts).map(([status, n]) => <span key={status} className={status} style={{ width: n / count * 100 + '%' }} title={`${plural[status]}: ${n}`} />)}</div>
    <div className="health-list">{Object.entries(counts).map(([status, n]) => <span key={status}><i className={`dot ${status}`} />{plural[status]}<b>{n}</b></span>)}</div><p className="summary-note">По последним сохраненным состояниям деревьев. Предположение ИИ применяется после проверки и сохранения осмотра.</p>
  </div></section>;
}
