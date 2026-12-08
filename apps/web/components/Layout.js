import Link from 'next/link';
import { useRouter } from 'next/router';

const LINKS = [
  { href: '/', label: 'Animais (Tutor)' },
  { href: '/consultas', label: 'Consultas' },
  { href: '/internamentos', label: 'Internamentos' },
  { href: '/monitorizacao', label: 'Monitorização' },
  { href: '/passaporte-clinico', label: 'Passaporte Clínico' },
  { href: '/boletim', label: 'Boletim / Limites' },
];

export default function Layout({ children }) {
  const { pathname } = useRouter();
  return (
    <>
      <header className="shell-header">
        <div className="shell-header-inner">
          <Link href="/" className="brand" aria-label="MIAU início">
            <span className="brand-mark">MIAU</span>
            <span className="brand-sub">Monitorize Internal Animals Unit</span>
          </Link>
          <nav className="nav" aria-label="Navegação principal">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={pathname === link.href ? 'active' : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {children}
    </>
  );
}
