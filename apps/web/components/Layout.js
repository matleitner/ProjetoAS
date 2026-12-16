import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';
import { ROLE_LABEL, useSessionUser, visibleFor } from '../lib/sessao.js';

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
  { href: '/admin/clinicas', label: 'Clínicas (admin)', icon: '🏢', roles: ['ADMIN'] },
  { href: '/admin/veterinarios', label: 'Veterinários (admin)', icon: '⚙', roles: ['ADMIN'] },
  { href: '/login', label: 'Login', icon: '🔑', public: true, hideWhenAuth: true },
];

function initials(user) {
  const source = (user?.nome || user?.name || user?.email || '').trim();
  if (!source) return '•';
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  const letters = (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
  return letters.toUpperCase() || '•';
}

export default function Layout({ children }) {
  const { pathname } = useRouter();
  const user = useSessionUser();
  const role = user?.role ?? null;
  const links = visibleFor(LINKS, role);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className={`app-shell${sidebarOpen ? '' : ' sidebar-collapsed'}`}>
      <aside className={`sidebar${sidebarOpen ? ' open' : ' closed'}`} aria-hidden={!sidebarOpen}>
        <div className="sidebar-brand">
          <Link href="/home" className="brand" aria-label="MIAU início">
            <picture>
              <source type="image/webp" srcSet="/miau-logo.webp" />
              <img src="/miau-logo.png" alt="MIAU" className="brand-logo" width="300" height="134" />
            </picture>
          </Link>
          <div className="brand-sub">Monitorize Internal<br />Animals Unit</div>
        </div>
        <nav id="sidebar-nav" className="side-nav" aria-label="Navegação lateral">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link key={link.href} href={link.href} className={`side-nav-link${active ? ' active' : ''}`}>
                <span className="side-nav-icon" aria-hidden="true">{link.icon}</span>
                <span className="side-nav-label">{link.label}</span>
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
            <div className="topbar-left">
              <button
                type="button"
                className="sidebar-toggle"
                aria-label={sidebarOpen ? 'Fechar menu lateral' : 'Abrir menu lateral'}
                aria-expanded={sidebarOpen}
                aria-controls="sidebar-nav"
                onClick={() => setSidebarOpen((v) => !v)}
              >
                <span aria-hidden="true">{sidebarOpen ? '✕' : '☰'}</span>
              </button>
              <span className="topbar-title">Plataforma MIAU</span>
            </div>
            <div className="topbar-meta">
              {role ? (
                <div className="profile-chip" title={user?.email || ROLE_LABEL[role]}>
                  <span className="profile-avatar" aria-hidden="true">{initials(user)}</span>
                  <span className="profile-info">
                    <span className="profile-name">{user?.nome || user?.name || ROLE_LABEL[role]}</span>
                    <span className="profile-role">{ROLE_LABEL[role]}{user?.email ? ` · ${user.email}` : ''}</span>
                  </span>
                </div>
              ) : (
                <Link href="/login" className="btn" style={{ textDecoration: 'none' }}>Iniciar sessão</Link>
              )}
            </div>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
