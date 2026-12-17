import { useOrchard } from '../state/OrchardContext.jsx';
import { statuses } from '../domain/constants.js';
import { date, exportCSV } from '../domain/numbers.js';
import Icon from '../components/Icon.jsx';
import { Badge, Button, Empty, Heading, Pagination } from '../components/UI.jsx';

export default function RegistryPage() {
  const C = useOrchard(), { ui, setUi } = C;
  const query = ui.query.toLocaleLowerCase('ru').trim(), pair = query.match(/^(\d+)\s*:\s*(\d+)$/);
  const list = C.garden.trees.filter(tree => (ui.filter === 'all' || tree.status === ui.filter) && (!query || (pair
    ? tree.row === Number(pair[1]) && tree.place === Number(pair[2])
    : [C.code(tree).toLowerCase(), `ряд ${tree.row} место ${tree.place}`].some(text => text.includes(query)))));
  const pages = Math.max(1, Math.ceil(list.length / 12)), page = Math.min(ui.regPage, pages - 1), trees = list.slice(page * 12, page * 12 + 12);
  const selected = ui.selection.filter(id => C.findTree(id));
  function selectTree(tree, checked) {
    if (checked && selected.length >= 24) return C.toast('Можно выбрать до 24 деревьев за один вывод.');
    setUi(previous => ({ ...previous, selection: checked ? [...new Set([...previous.selection, tree.id])] : previous.selection.filter(id => id !== tree.id) }));
  }
  function selectPage(checked) {
    const ids = trees.map(tree => tree.id), next = checked ? [...new Set([...selected, ...ids])] : selected.filter(id => !ids.includes(id));
    if (next.length > 24) return C.toast('Можно выбрать до 24 деревьев.');
    setUi(previous => ({ ...previous, selection: next }));
  }
  const download = () => exportCSV([['Дерево', 'Ряд', 'Место', 'Состояние', 'Культура', 'Сорт'], ...list.map(tree => [C.code(tree), tree.row, tree.place, statuses[tree.status], C.crop.name, C.crop.variety])], 'SmartOrchard-деревья.csv');
  return <><Heading title="Реестр деревьев" action={<Button icon="download" kind="secondary" data-action="export-trees" onClick={download}>Экспорт CSV</Button>}>{C.garden.name} · поиск по коду, ряду и месту</Heading>
    <section className="card qr-selection"><div className="filters"><label className="search"><Icon name="search" /><input id="table-search" value={ui.query} onChange={event => setUi(previous => ({ ...previous, query: event.target.value, regPage: 0 }))} placeholder="Код дерева или координаты, например 3:5" aria-label="Поиск по реестру" /></label>
      <select className="small-select" value={ui.filter} onChange={event => C.filterBy(event.target.value)} aria-label="Фильтр состояния"><option value="all">Все состояния</option>{Object.entries(statuses).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></div>
    {!!selected.length && <div className="selected-bar"><span>Выбрано деревьев: <strong>{selected.length}</strong></span><span className="selection-actions"><button type="button" className="link-btn" data-action="clear-selection" onClick={() => setUi(previous => ({ ...previous, selection: [] }))}>Снять выбор</button><button type="button" className="link-btn" onClick={() => C.navigate('qr')}><Icon name="qr-code" />Подготовить этикетки</button></span></div>}
    <div className="table-scroll"><table><thead><tr><th><input type="checkbox" data-select-page checked={!!trees.length && trees.every(tree => selected.includes(tree.id))} onChange={event => selectPage(event.target.checked)} aria-label="Выбрать деревья на этой странице" /></th><th>Дерево</th><th>Координаты</th><th>Состояние</th><th>Последний осмотр</th><th /></tr></thead><tbody>
      {trees.map(tree => { const record = C.last(tree); return <tr key={tree.id}><td><input type="checkbox" data-select-tree={tree.id} checked={selected.includes(tree.id)} onChange={event => selectTree(tree, event.target.checked)} aria-label={`Выбрать ${C.code(tree)}`} /></td><td><button type="button" className="link-btn" data-open-tree={tree.id} onClick={() => C.openModal('tree', { treeId: tree.id })}><strong>{C.code(tree)}</strong></button></td><td className="muted">Ряд {tree.row} · место {tree.place}</td><td><Badge status={tree.status} /></td><td className="muted">{record ? date(record.createdAt) : '—'}</td><td><button type="button" className="table-action" aria-label={`Паспорт ${C.code(tree)}`} onClick={() => C.openModal('tree', { treeId: tree.id })}><Icon name="arrow-up-right" /></button></td></tr>; })}
    </tbody></table></div>{!trees.length && <Empty title="Деревья не найдены" icon="search">Измените запрос или фильтр состояния.</Empty>}
    <Pagination page={page} count={pages} from={page * 12 + 1} to={Math.min((page + 1) * 12, list.length)} total={list.length} onChange={regPage => setUi(previous => ({ ...previous, regPage }))} />
  </section></>;
}
