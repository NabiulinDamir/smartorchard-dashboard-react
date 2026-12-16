import { useOrchard } from '../state/OrchardContext.jsx';
import { plural, statuses } from '../domain/constants.js';
import { pad } from '../domain/numbers.js';
import Icon from './Icon.jsx';
import { Button, IconButton } from './UI.jsx';

export default function OrchardBoard({ overview = false }) {
  const C = useOrchard(), { ui, setUi, garden, counts } = C;
  const rowsPerPage = overview ? 6 : 8;
  const rowPage = Math.min(ui.rowPage, Math.max(0, Math.ceil(garden.rows / rowsPerPage) - 1));
  const colPage = Math.min(ui.colPage, Math.max(0, Math.ceil(garden.places / 12) - 1));
  const r1 = rowPage * rowsPerPage + 1, r2 = Math.min(r1 + rowsPerPage - 1, garden.rows);
  const p1 = colPage * 12 + 1, p2 = Math.min(p1 + 11, garden.places), zoneMode = ui.boardMode === 'zones';
  const cells = [<span key="corner" />];
  for (let p = p1; p <= p2; p++) cells.push(<span key={`col-${p}`} className="col-label">{pad(p)}</span>);
  for (let r = r1; r <= r2; r++) {
    cells.push(<span key={`row-${r}`} className="row-label">{pad(r)}</span>);
    for (let p = p1; p <= p2; p++) {
      const tree = C.coord(r, p);
      if (!tree) { cells.push(<span key={`empty-${r}-${p}`} className="empty-cell" aria-label="Место без дерева" />); continue; }
      const zone = C.zoneFor(tree), dim = !zoneMode && ui.filter !== 'all' && ui.filter !== tree.status;
      const className = `tree-cell ${zoneMode ? zone ? 'zone-' + zone.color : 'zone-none' : tree.status}${C.selected.id === tree.id ? ' selected' : ''}${dim ? ' dim' : ''}${C.active(zone) ? ' watering' : ''}`;
      cells.push(<button key={tree.id} type="button" className={className} data-tree={tree.id} disabled={dim} aria-pressed={C.selected.id === tree.id}
        aria-label={`Ряд ${r}, место ${p}, ${statuses[tree.status]}${zone ? ', ' + zone.name : ''}`} onClick={() => setUi(previous => ({ ...previous, selected: tree.id }))}>{pad(p)}</button>);
    }
  }
  function step(axis, value) { setUi(previous => ({ ...previous, [axis]: (axis === 'rowPage' ? rowPage : colPage) + value })); }
  function locate() { setUi(previous => ({ ...previous, rowPage: Math.floor((C.selected.row - 1) / rowsPerPage), colPage: Math.floor((C.selected.place - 1) / 12) })); }
  return <section className="card"><div className="card-head"><div><div className="card-heading"><Icon name="trees" /><h2>Доска сада</h2></div><small>Одна клетка — одно дерево</small></div>
    {overview ? <button type="button" className="link-btn" onClick={() => C.navigate('board')}>Развернуть доску<Icon name="arrow-up-right" /></button>
      : <div className="segmented">{[['health', 'Состояния'], ['zones', 'Зоны полива']].map(([mode, name]) => <button type="button" key={mode} data-board-mode={mode} className={ui.boardMode === mode ? 'active' : ''} onClick={() => setUi(previous => ({ ...previous, boardMode: mode }))}>{name}</button>)}</div>}
    </div><div className="board-tools">{zoneMode ? <><span className="muted board-caption">Зоны из отдельных клеток</span><Button kind="secondary small" icon="plus" data-action="new-zone" onClick={() => C.openModal('zone')}>Создать зону</Button></>
      : <><div className="chips">{[['all', 'Все', garden.trees.length], ['warning', 'Есть отклонения', counts.warning], ['unknown', 'Без осмотра', counts.unknown]].map(([key, name, count]) => <button type="button" key={key} className={`chip ${ui.filter === key ? 'active' : ''}`} data-filter={key} onClick={() => C.filterBy(key)}>{name}<b>{count}</b></button>)}</div><button type="button" className="link-btn" onClick={locate}><Icon name="locate-fixed" />К дереву</button></>}
    </div><div className="board-wrap"><div className="orchard-grid" style={{ '--cols': p2 - p1 + 1 }} aria-label="Доска деревьев">{cells}</div></div>
    <div className="board-footer"><small>Ряды {r1}–{r2} из {garden.rows} · места {p1}–{p2}</small><div className="pagers">
      <IconButton icon="chevron-up" label="Предыдущие ряды" disabled={!rowPage} onClick={() => step('rowPage', -1)} /><IconButton icon="chevron-down" label="Следующие ряды" disabled={r2 === garden.rows} onClick={() => step('rowPage', 1)} /><span>·</span>
      <IconButton icon="chevron-left" label="Предыдущие места" disabled={!colPage} onClick={() => step('colPage', -1)} /><IconButton icon="chevron-right" label="Следующие места" disabled={p2 === garden.places} onClick={() => step('colPage', 1)} />
    </div></div><div className="legend">{zoneMode ? C.zones.map(zone => <span key={zone.id}><i className={`zone-swatch ${zone.color}`} />{zone.name} · {zone.treeIds.length}</span>)
      : Object.entries(counts).map(([status, count]) => <span key={status}><i className={`dot ${status}`} />{plural[status]} · {count}</span>)}
      {!zoneMode && C.zones.some(C.active) && <span className="water-legend"><Icon name="droplets" />Полоса — действует демополив</span>}
    </div></section>;
}
