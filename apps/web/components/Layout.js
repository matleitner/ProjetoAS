import Link from 'next/link';
import { useRouter } from 'next/router';
import { ROLE_LABEL, useSessionRole, visibleFor } from '../lib/sessao.js';

// roles: perfis que veem o link (sem roles = todos os autenticados). public: visível sem sessão.
const LINKS = [
  { href: '/home', label: 'Início', icon: '⌂', public: true },
  { href: '/', label: 'Animais', icon: '🐾', roles: ['TUTOR', 'VETERINARIO'] },
  { href: '/perfil', label: 'Perfil', icon: '👤', roles: ['TUTOR'] },
  { href: '/consultas', label: 'Marcar consulta', icon: '📅', roles: ['TUTOR'] },
  { href: '/seguro', label: 'Seguro / Validação', icon: '🛡', roles: ['TUTOR'] },
  { href: '/seguradora', label: 'Inbox Seguradora', icon: '📥', roles: ['SEGURADORA'] },
  { href: '/agenda', label: 'Agenda', icon: '🗓', roles: ['VETERINARIO'] },
  { href: '/disponibilidades', label: 'Disponibilidades', icon: '⏱', roles: ['VETERINARIO'] },
  { href: '/internamentos', label: 'Internamentos', icon: '🏥', roles: ['TUTOR'] },
  { href: '/monitorizacao', label: 'Monitorização', icon: '📈', roles: ['TUTOR', 'VETERINARIO'] },
  { href: '/passaporte-clinico', label: 'Passaporte Clínico', icon: '📋', roles: ['TUTOR', 'VETERINARIO'] },
  { href: '/boletim', label: 'Boletim diário', icon: '✉', roles: ['VETERINARIO'] },
  { href: '/admin/veterinarios', label: 'Veterinários (admin)', icon: '⚙', roles: ['ADMIN'] },
  { href: '/login', label: 'Login', icon: '🔑', public: true },
];

export default function Layout({ children }) {
  const { pathname } = useRouter();
  const role = useSessionRole();
  const links = visibleFor(LINKS, role);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Link href="/home" className="brand" aria-label="MIAU início">
            <img src="/miau-logo.png" alt="MIAU" className="brand-logo" width="519" height="232" />
          </Link>
          <div className="brand-sub">Monitorize Internal<br />Animals Unit</div>
        </div>
        <nav className="side-nav" aria-label="Navegação lateral">
          {links.map((link) => {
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
            {role && (
              <button type="button" className="secondary" style={{marginTop:8}} onClick={() => { document.cookie = 'miau_token=; path=/; max-age=0'; window.location.href = '/login'; }}>Terminar sessão</button>
            )}
          </div>
        </div>
      </aside>
      <div className="app-content">
        <header className="topbar">
          <div className="topbar-inner">
            <span className="topbar-title">Plataforma MIAU</span>
            <span className="topbar-meta">
              {role ? <>Sessão: <span className="badge">{ROLE_LABEL[role]}</span></> : 'Cuidado veterinário com monitorização'}
            </span>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
