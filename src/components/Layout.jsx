import { useEffect, useRef } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { pages, pageNames } from '../domain/constants.js';
import Icon from './Icon.jsx';

export default function Layout({ children }) {
  const C = useOrchard(), search = useRef(null);
  const { ui, setUi, navigate, observations } = C;
  useEffect(() => {
    function keydown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); search.current?.focus(); }
      if (event.key === 'Escape') setUi(previous => ({ ...previous, mobileMenu: false }));
    }
    window.addEventListener('keydown', keydown); return () => window.removeEventListener('keydown', keydown);
  }, [setUi]);
  function searchTree(value) { setUi(previous => ({ ...previous, query: value, regPage: 0 })); if (ui.page !== 'registry') navigate('registry'); }
  return <><a className="skip-link" href="#main" onClick={event => { event.preventDefault(); document.getElementById('main').focus(); }}>К содержимому</a>
    <aside className={`sidebar ${ui.mobileMenu ? 'open' : ''}`} aria-label="Основная навигация">
      <a className="brand" href="#/overview"><span className="brand-mark"><Icon name="sprout" /></span>SmartOrchard</a>
      <div className="sidebar-kicker">Управление садом</div><nav className="side-nav">
        {pages.map(([id, name, icon]) => <button key={id} type="button" className={`nav-item ${ui.page === id ? 'active' : ''}`} data-page={id} aria-current={ui.page === id ? 'page' : undefined} onClick={() => navigate(id)}>
          <Icon name={icon} />{name}{id === 'observations' && <span className="nav-count">{observations.length}</span>}
        </button>)}
      </nav>
    </aside>
    {ui.mobileMenu && <button type="button" className="menu-backdrop" aria-label="Закрыть меню" onClick={() => setUi(previous => ({ ...previous, mobileMenu: false }))} />}
    <div className="workspace"><header className="topbar"><div className="breadcrumb"><button type="button" className="menu-toggle" aria-label="Открыть меню" onClick={() => setUi(previous => ({ ...previous, mobileMenu: !previous.mobileMenu }))}><Icon name="menu" /></button>SmartOrchard<Icon name="chevron-right" /><b>{pageNames[ui.page]}</b></div>
      <div className="top-actions">{C.garden.id && <label className="search"><Icon name="search" /><input id="global-search" ref={search} value={ui.query} onChange={event => searchTree(event.target.value)} placeholder="Найти дерево…" aria-label="Поиск дерева" /><span className="key-hint">Ctrl K</span></label>}<time className="top-date" dateTime={C.today}>{new Date(C.today + 'T00:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</time></div>
    </header><main id="main" tabIndex={-1} className="main">
      {C.loadError && <div className="module-banner" role="status">Нет связи с сервером. Показаны последние загруженные данные.
        <button className="link-btn" onClick={C.retry}>Повторить</button></div>}
      {children}</main></div>
    {C.message && <div id="toast" role="status">{C.message}</div>}
  </>;
}
