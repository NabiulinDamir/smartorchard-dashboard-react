import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { localMinute } from '../domain/time.js';
import { useOrchardSync } from './useOrchardSync.js';
import { createRepository } from '../services/backendRepository.js';
import { pageNames } from '../domain/constants.js';
import { pad, uid } from '../domain/numbers.js';

const OrchardContext = createContext(null);
const EMPTY = { crops: [], gardens: [], currentGarden: null, observations: [], zones: [], schedules: [], expenses: [] };
const EMPTY_GARDEN = Object.freeze({ id: null, name: '', cropId: null, areaHa: '0', places: 0, rows: 0, initialCount: 0, plantingDate: '', finance: { revenue: 0, annualRevenue: 0, annualCosts: 0 }, trees: [] });
const currentPage = () => {
  const name = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return pageNames[name] ? name : 'overview';
};
export function OrchardProvider({ children }) {
  const [now, setNow] = useState(localMinute);
  useEffect(() => {
    const clock = setInterval(() => setNow(localMinute()), 15000);
    return () => clearInterval(clock);
  }, []);
  const [ui, setUi] = useState(() => ({ page: currentPage(), selected: null, filter: 'all', query: '', regPage: 0,
    rowPage: 0, colPage: 0, boardMode: currentPage() === 'irrigation' ? 'zones' : 'health', selection: [], copies: '1', modal: null, mobileMenu: false, previewAt: null }));
  const [message, setMessage] = useState('');
  const editing = Boolean(ui.modal && !['tree', 'record'].includes(ui.modal.type));
  const { loadedData, setData, loadError, retry, write } = useOrchardSync(editing);
  const data = loadedData ?? EMPTY;
  const garden = data.gardens.find(item => item.id === data.currentGarden) || data.gardens[0] || EMPTY_GARDEN;
  const crop = data.crops.find(item => item.id === garden.cropId);
  const findTree = id => garden.trees.find(tree => tree.id === id);
  const coord = (row, place) => garden.trees.find(tree => tree.row === row && tree.place === place);
  const selected = findTree(ui.selected) || garden.trees[0];
  const code = tree => `${crop.prefix}-${pad(tree.row)}${pad(tree.place)}`;
  // The snapshot is already ordered by inspection time and ID, newest first.
  const observations = data.observations.filter(record => record.gardenId === garden.id);
  const last = tree => observations.find(record => record.treeId === tree.id);
  const counts = garden.trees.reduce((result, tree) => { result[tree.status]++; return result; }, { healthy: 0, warning: 0, dead: 0, unknown: 0 });
  const zones = data.zones.filter(zone => zone.gardenId === garden.id);
  const zoneFor = tree => zones.find(zone => zone.treeIds.includes(tree.id));
  const schedules = data.schedules.filter(item => item.gardenId === garden.id).sort((a, b) => a.start.localeCompare(b.start));
  const scheduleTime = ui.page === 'irrigation' && ui.previewAt ? ui.previewAt : now;
  const active = zone => !!zone && schedules.some(item => item.zoneId === zone.id && scheduleTime >= item.start && scheduleTime < item.end);
  const costs = data.expenses.filter(item => item.gardenId === garden.id);
  const total = costs.reduce((sum, item) => sum + item.cents, 0);

  useEffect(() => { if (!message) return; const timer = setTimeout(() => setMessage(''), 3500); return () => clearTimeout(timer); }, [message]);
  useEffect(() => {
    const onHash = () => setUi(previous => {
      const page = currentPage();
      return { ...previous, page, mobileMenu: false, boardMode: page === 'irrigation' ? 'zones' : page === 'overview' ? 'health' : previous.boardMode };
    });
    window.addEventListener('hashchange', onHash); return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const gardenId = useRef(null);
  gardenId.current = garden.id;
  const repo = useMemo(() => createRepository({ setData, gardenId: () => gardenId.current }), []);
  const lastGarden = useRef(null);
  useEffect(() => {
    if (lastGarden.current && lastGarden.current !== garden.id) {
      setUi(previous => ({ ...previous, selected: null, filter: 'all', query: '', regPage: 0,
        rowPage: 0, colPage: 0, selection: [], modal: null, previewAt: null }));
    }
    lastGarden.current = garden.id;
  }, [garden.id]);
  if (!loadedData && loadError) return <main className="connection-state"><section className="card" role="alert">
    <h1>Не удалось загрузить данные сада</h1>
    <p>{loadError}</p>
    <button type="button" className="btn" onClick={retry}>Повторить загрузку</button>
  </section></main>;
  if (!loadedData) return <main className="connection-state" role="status">Загружаем данные SmartOrchard…</main>;
  async function submit(action, fallback) {
    try { return (await write(action)) ?? true; }
    catch (error) { setMessage(error.message || fallback); return false; }
  }
  function navigate(page) {
    setUi(previous => ({ ...previous, page, mobileMenu: false,
      boardMode: page === 'irrigation' ? 'zones' : page === 'overview' ? 'health' : previous.boardMode,
      selection: page === 'qr' && selected && !previous.selection.length ? [selected.id] : previous.selection }));
    window.location.hash = '/' + page; window.scrollTo({ top: 0 });
  }
  function chooseGarden(id) {
    const reset = () => setUi(previous => ({ ...previous, selected: null, filter: 'all', query: '', regPage: 0, rowPage: 0, colPage: 0,
      selection: [], boardMode: previous.page === 'irrigation' ? 'zones' : 'health', modal: null }));
    return write(() => repo.chooseGarden(id)).then(reset).catch(error => setMessage(error.message || 'Не удалось открыть сад.'));
  }
  function filterBy(filter, toBoard = false) {
    if (toBoard) window.location.hash = '/board';
    setUi(previous => {
      const page = toBoard ? 'board' : previous.page;
      const tree = garden.trees.find(tree => filter === 'all' || tree.status === filter);
      return { ...previous, page, filter, regPage: 0, ...(tree && ['board', 'overview'].includes(page)
        ? { selected: tree.id, rowPage: Math.floor((tree.row - 1) / (page === 'overview' ? 6 : 8)), colPage: Math.floor((tree.place - 1) / 12) } : {}) };
    });
  }
  const openModal = (type, props = {}) => setUi(previous => ({ ...previous, modal: { type, key: uid(), ...props } }));
  const closeModal = () => setUi(previous => ({ ...previous, modal: null }));
  function showQR(tree) { setUi(previous => ({ ...previous, selected: tree.id, selection: [tree.id], modal: null })); navigate('qr'); }
  return <OrchardContext.Provider value={{ data, today: now.slice(0, 10), scheduleTime, repo, ui, setUi, garden, crop, findTree, coord, selected, code, observations, last,
    counts, zones, zoneFor, schedules, active, costs, total, message, toast: setMessage, submit, chooseGarden, loadError, retry,
    navigate, filterBy, openModal, closeModal, showQR }}>
    {children}
  </OrchardContext.Provider>;
}
export const useOrchard = () => {
  const context = useContext(OrchardContext);
  if (!context) throw new Error('OrchardProvider is missing.');
  return context;
};
