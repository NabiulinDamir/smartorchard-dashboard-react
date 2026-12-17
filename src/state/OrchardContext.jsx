import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadMockData, saveMockData } from '../services/mockRepository.js';
import { createRepository, load as loadBackend } from '../services/backendRepository.js';
import { DEMO_TIME, pageNames } from '../domain/constants.js';
import { pad, uid } from '../domain/numbers.js';

const OrchardContext = createContext(null);
const EMPTY = { schema: 2, crops: [], gardens: [], currentGarden: null, observations: [], zones: [], schedules: [], expenses: [] };
const EMPTY_GARDEN = Object.freeze({ id: null, name: '', cropId: null, areaHa: '0', places: 0, rows: 0, initialCount: 0, plantingDate: '', finance: { revenue: 0, annualRevenue: 0, annualCosts: 0 }, trees: [] });
const currentPage = () => {
  const name = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return pageNames[name] ? name : 'overview';
};
export function OrchardProvider({ children }) {
  const [data, setData] = useState(EMPTY);
  const [source, setSource] = useState('loading');
  const dataRef = useRef(data);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const loaded = await loadBackend();
        if (!alive) return;
        if (!loaded.gardens.length) throw new Error('В базе SmartOrchard нет садов. Заполните базу командой npm run seed.');
        setData(loaded); setSource('api');
      } catch (error) {
        if (!alive) return;
        setData(loadMockData()); setSource('demo');
        setMessage(error.code === 'NETWORK' ? 'Сервер SmartOrchard недоступен — показаны демонстрационные данные.' : error.message);
      }
    })();
    return () => { alive = false; };
  }, []);
  const [ui, setUi] = useState(() => ({ page: currentPage(), selected: null, filter: 'all', query: '', regPage: 0,
    rowPage: 0, colPage: 0, boardMode: currentPage() === 'irrigation' ? 'zones' : 'health', selection: [], copies: '1', modal: null, mobileMenu: false, previewAt: DEMO_TIME }));
  const [message, setMessage] = useState('');
  const garden = data.gardens.find(item => item.id === data.currentGarden) || data.gardens[0] || EMPTY_GARDEN;
  const crop = data.crops.find(item => item.id === garden.cropId);
  const findTree = id => garden.trees.find(tree => tree.id === id);
  const coord = (row, place) => garden.trees.find(tree => tree.row === row && tree.place === place);
  const selected = findTree(ui.selected) || coord(3, 5) || garden.trees[0];
  const code = tree => `${crop.prefix}-${pad(tree.row)}${pad(tree.place)}`;
  const observations = data.observations.filter(record => record.gardenId === garden.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const last = tree => observations.find(record => record.treeId === tree.id);
  const counts = garden.trees.reduce((result, tree) => { result[tree.status]++; return result; }, { healthy: 0, warning: 0, dead: 0, unknown: 0 });
  const zones = data.zones.filter(zone => zone.gardenId === garden.id);
  const zoneFor = tree => zones.find(zone => zone.treeIds.includes(tree.id));
  const schedules = data.schedules.filter(item => item.gardenId === garden.id).sort((a, b) => a.start.localeCompare(b.start));
  const active = zone => !!zone && schedules.some(item => item.zoneId === zone.id && ui.previewAt >= item.start && ui.previewAt < item.end);
  const costs = data.expenses.filter(item => item.gardenId === garden.id);
  const total = costs.reduce((sum, item) => sum + item.cents, 0);

  useEffect(() => { dataRef.current = data; }, [data]);
  useEffect(() => { if (source !== 'demo') return; try { saveMockData(data); } catch { setMessage('Не удалось сохранить моки в браузере. Проверьте доступное место.'); } }, [data, source]);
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
  if (source === 'loading') return <main className="main"><section className="card"><div className="card-body">
    <h2>Загрузка данных SmartOrchard</h2><p className="hint">Читаем сады, деревья, зоны полива и осмотры с сервера.</p></div></section></main>;
  function mutate(updater) {
    try {
      const next = structuredClone(dataRef.current); updater(next); saveMockData(next); dataRef.current = next; setData(next); return next;
    } catch { setMessage('Изменения не сохранены. Проверьте доступное место в браузере.'); return null; }
  }
  // Единая точка записи: при подключенном сервере — репозиторий API, иначе — локальные моки.
  async function submit(action, updater, fallback) {
    try {
      if (source === 'api') { await action(); return true; }
      return mutate(updater);
    } catch (error) { setMessage(error.message || fallback); return false; }
  }
  function loadNotes(treeId) {
    if (source !== 'api') return;
    repo.loadNotes(treeId).catch(() => { /* Заметки не должны блокировать работу дэшборда. */ });
  }
  function navigate(page) {
    setUi(previous => ({ ...previous, page, mobileMenu: false,
      boardMode: page === 'irrigation' ? 'zones' : page === 'overview' ? 'health' : previous.boardMode,
      selection: page === 'qr' && !previous.selection.length ? [selected.id] : previous.selection }));
    window.location.hash = '/' + page; window.scrollTo({ top: 0 });
  }
  function chooseGarden(id) {
    const reset = () => setUi(previous => ({ ...previous, selected: null, filter: 'all', query: '', regPage: 0, rowPage: 0, colPage: 0,
      selection: [], boardMode: previous.page === 'irrigation' ? 'zones' : 'health', modal: null }));
    if (source === 'api') return repo.chooseGarden(id).then(reset).catch(error => setMessage(error.message || 'Не удалось открыть сад.'));
    if (!mutate(next => { next.currentGarden = id; })) return;
    reset();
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
  return <OrchardContext.Provider value={{ data, source, repo, ui, setUi, garden, crop, findTree, coord, selected, code, observations, last,
    counts, zones, zoneFor, schedules, active, costs, total, message, toast: setMessage, submit, chooseGarden, loadNotes,
    navigate, filterBy, openModal, closeModal, showQR }}>
    {children}
  </OrchardContext.Provider>;
}
export const useOrchard = () => {
  const context = useContext(OrchardContext);
  if (!context) throw new Error('OrchardProvider is missing.');
  return context;
};
