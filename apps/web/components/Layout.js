import Link from 'next/link';
import { useRouter } from 'next/router';

const LINKS = [
  { href: '/home', label: 'Início', icon: '⌂' },
  { href: '/', label: 'Animais (Tutor)', icon: '🐾' },
  { href: '/consultas', label: 'Consultas', icon: '📅' },
  { href: '/internamentos', label: 'Internamentos', icon: '🏥' },
  { href: '/monitorizacao', label: 'Monitorização', icon: '📈' },
  { href: '/passaporte-clinico', label: 'Passaporte Clínico', icon: '📋' },
  { href: '/boletim', label: 'Boletim / Limites', icon: '⚙' },
  { href: '/login', label: 'Login (dev)', icon: '🔑' },
];

export default function Layout({ children }) {
  const { pathname } = useRouter();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Link href="/home" className="brand" aria-label="MIAU início">
            <span className="brand-mark">MIAU</span>
          </Link>
          <div className="brand-sub">Monitorize Internal<br />Animals Unit</div>
        </div>
        <nav className="side-nav" aria-label="Navegação lateral">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link key={link.href} href={link.href} className={`side-nav-link${active ? ' active' : ''}`}>
                <span className="side-nav-icon" aria-hidden="true">{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <div className="sidebar-foot-box">
            <div className="sidebar-foot-title">ProjetoAS · Grupo 22</div>
            <div className="sidebar-foot-text">Demo académica (AS)</div>
          </div>
        </div>
      </aside>
      <div className="app-content">
        <header className="topbar">
          <div className="topbar-inner">
            <span className="topbar-title">Plataforma MIAU</span>
            <span className="topbar-meta">Cuidado veterinário com monitorização</span>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
