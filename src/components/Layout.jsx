import { useEffect, useRef } from 'react';
import { useOrchard } from '../state/OrchardContext.jsx';
import { MOBILE_URL, pages, pageNames } from '../domain/constants.js';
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
      </nav><div className="sidebar-footer"><a className="mobile-link" href={MOBILE_URL} target="_blank" rel="noreferrer"><Icon name="smartphone" />Мобильный макет<Icon name="arrow-up-right" /></a>
        <div className="demo-note">{C.source === 'api' ? <>Данные сервера SmartOrchard<br />API /v1 · PostgreSQL</> : <>Демонстрационный макет<br />Изменения сохраняются в этом браузере</>}</div>
        <div className="profile"><span className="avatar">ЕС</span><span><strong>Елена Соколова</strong><small>Агроном</small></span></div>
      </div></aside>
    {ui.mobileMenu && <button type="button" className="menu-backdrop" aria-label="Закрыть меню" onClick={() => setUi(previous => ({ ...previous, mobileMenu: false }))} />}
    <div className="workspace"><header className="topbar"><div className="breadcrumb"><button type="button" className="menu-toggle" aria-label="Открыть меню" onClick={() => setUi(previous => ({ ...previous, mobileMenu: !previous.mobileMenu }))}><Icon name="menu" /></button>SmartOrchard<Icon name="chevron-right" /><b>{pageNames[ui.page]}</b></div>
      <div className="top-actions"><label className="search"><Icon name="search" /><input id="global-search" ref={search} value={ui.query} onChange={event => searchTree(event.target.value)} placeholder="Найти дерево…" aria-label="Поиск дерева" /><span className="key-hint">Ctrl K</span></label><span className="top-date">29 октября 2026</span><span className="demo-pill">{C.source === 'api' ? 'API' : 'ДЕМО'}</span></div>
    </header><main id="main" tabIndex={-1} className="main">{children}</main></div>
    {C.message && <div id="toast" role="status">{C.message}</div>}
  </>;
}
