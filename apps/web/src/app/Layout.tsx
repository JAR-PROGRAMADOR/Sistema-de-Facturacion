import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { List } from '@phosphor-icons/react';
import { useAuth } from '../shared/auth/AuthProvider';
import { CompanyPicker } from '../shared/ui/CompanyPicker';
import { Logo } from '../shared/ui/Logo';
import { NavIcon, type NavIconName } from '../shared/ui/NavIcon';
import { LANGUAGES } from '../i18n';

export function Layout() {
  const { t, i18n } = useTranslation();
  const { signOut, isPlatform } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const isDashboard = location.pathname === '/inicio';

  // Título de la página según la ruta. Antes mostraba el id del usuario
  // (claims.sub, un UUID), que se veía feo junto a la insignia Plataforma.
  const pageTitles: Record<string, string> = {
    '/inicio': t('nav.dashboard'),
    '/empresas': t('nav.companies'),
    '/licencias': t('nav.licenses'),
    '/roles': t('nav.roles'),
    '/usuarios': t('nav.users'),
    '/productos': t('nav.products'),
    '/categorias': t('nav.categories'),
    '/inventario': t('nav.inventory'),
    '/clientes': t('nav.customers'),
    '/proveedores': t('nav.suppliers'),
    '/ventas': t('nav.sales'),
    '/caja': t('nav.cash'),
    '/facturas': t('nav.invoices'),
    '/reportes': t('nav.reports'),
    '/auditoria': t('nav.audit'),
    '/compras': t('nav.purchases'),
    '/configuracion': t('nav.settings'),
  };
  const pageTitle = pageTitles[location.pathname] ?? '';

  const handleSignOut = async () => {
    await signOut();
    nav('/login', { replace: true });
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? 'sidebar__link sidebar__link--active' : 'sidebar__link';

  // Menú lateral organizado en grupos plegables. Cada opción lleva su icono
  // (una llave para Licencias, etc.) además del texto, para reconocerla
  // de un vistazo y no solo por las letras.
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});
  const toggleGroup = (id: string) =>
    setClosedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  const navGroups: Array<{ id: string; label: string; links: Array<{ to: string; label: string; icon: NavIconName }> }> = [
    {
      id: 'sales',
      label: t('nav.salesGroup'),
      links: [
        { to: '/ventas', label: t('nav.sales'), icon: 'sales' },
        { to: '/facturas', label: t('nav.invoices'), icon: 'invoices' },
        { to: '/caja', label: t('nav.cash'), icon: 'cash' },
        { to: '/clientes', label: t('nav.customers'), icon: 'customers' },
      ],
    },
    {
      id: 'inventory',
      label: t('nav.inventoryGroup'),
      links: [
        { to: '/productos', label: t('nav.products'), icon: 'products' },
        { to: '/categorias', label: t('nav.categories'), icon: 'categories' },
        { to: '/inventario', label: t('nav.inventory'), icon: 'inventory' },
        { to: '/proveedores', label: t('nav.suppliers'), icon: 'suppliers' },
        { to: '/compras', label: t('nav.purchases'), icon: 'purchases' },
      ],
    },
    {
      id: 'admin',
      label: t('nav.adminGroup'),
      links: [
        { to: '/usuarios', label: t('nav.users'), icon: 'users' },
        { to: '/roles', label: t('nav.roles'), icon: 'roles' },
        { to: '/reportes', label: t('nav.reports'), icon: 'reports' },
        { to: '/auditoria', label: t('nav.audit'), icon: 'audit' },
        { to: '/configuracion', label: t('nav.settings'), icon: 'settings' },
      ],
    },
  ];

  // En móvil el menú lateral es un cajón deslizable: se abre con el botón
  // de hamburguesa del encabezado y se cierra al navegar o al tocar el fondo.
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  return (
    <div className={`app-shell${isDashboard ? ' app-shell--dashboard' : ''}${navOpen ? ' app-shell--nav-open' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar__brand">
          <Logo />
        </div>
        <nav className="sidebar__nav">
          <NavLink to="/inicio" className={linkClass}>
            <NavIcon name="home" />
            <span>{t('nav.home')}</span>
          </NavLink>
          {isPlatform && (
            <section className="sidebar__group">
              <button
                type="button"
                className="sidebar__group-toggle"
                onClick={() => toggleGroup('platform')}
                aria-expanded={!closedGroups['platform']}
              >
                <span>{t('nav.platform')}</span>
                <span className={`sidebar__chevron${closedGroups['platform'] ? ' sidebar__chevron--closed' : ''}`} aria-hidden="true">
                  <NavIcon name="chevron" size={14} />
                </span>
              </button>
              {!closedGroups['platform'] && (
                <div className="sidebar__group-links">
                  <NavLink to="/empresas" className={linkClass}>
                    <NavIcon name="companies" />
                    <span>{t('nav.companies')}</span>
                  </NavLink>
                  <NavLink to="/licencias" className={linkClass}>
                    <NavIcon name="licenses" />
                    <span>{t('nav.licenses')}</span>
                  </NavLink>
                </div>
              )}
            </section>
          )}
          {navGroups.map((group) => (
            <section key={group.id} className="sidebar__group">
              <button
                type="button"
                className="sidebar__group-toggle"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={!closedGroups[group.id]}
              >
                <span>{group.label}</span>
                <span className={`sidebar__chevron${closedGroups[group.id] ? ' sidebar__chevron--closed' : ''}`} aria-hidden="true">
                  <NavIcon name="chevron" size={14} />
                </span>
              </button>
              {!closedGroups[group.id] && (
                <div className="sidebar__group-links">
                  {group.links.map((link) => (
                    <NavLink key={link.to} to={link.to} className={linkClass}>
                      <NavIcon name={link.icon} />
                      <span>{link.label}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </section>
          ))}
        </nav>
      </aside>
      {navOpen && (
        <button
          type="button"
          className="sidebar__backdrop"
          aria-label={t('nav.closeMenu')}
          onClick={() => setNavOpen(false)}
        />
      )}

      <div className="app-main">
        <header className="app-header">
          <div className="app-header__meta">
            <button
              type="button"
              className="app-header__menu"
              onClick={() => setNavOpen((v) => !v)}
              aria-expanded={navOpen}
              aria-label={t('nav.openMenu')}
            >
              <List size={22} weight="bold" aria-hidden="true" />
            </button>
            <span className="app-header__title">{pageTitle}</span>
            {isPlatform && <span className="badge">{t('auth.platform')}</span>}
          </div>
          <div className="app-header__actions">
            <CompanyPicker />
            <select
              value={i18n.resolvedLanguage}
              onChange={(e) => void i18n.changeLanguage(e.target.value)}
              aria-label={t('language')}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn--ghost" onClick={handleSignOut}>
              {t('auth.signOut')}
            </button>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}