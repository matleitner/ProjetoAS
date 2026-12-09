import Link from 'next/link';
import { useSessionRole, visibleFor } from '../lib/sessao.js';

// roles: perfis a quem o cartão interessa (sem roles = todos), como no menu lateral.
const FUNCIONALIDADES = [
  { href: '/consultas', icon: '📅', cor: 'ph-teal', titulo: 'Marcação de consultas', roles: ['TUTOR'],
    texto: 'Consulta horários disponíveis e agenda consultas com confirmação imediata.' },
  { href: '/agenda', icon: '🗓', cor: 'ph-teal', titulo: 'Agenda de consultas', roles: ['VETERINARIO'],
    texto: 'Vê num calendário as consultas marcadas consigo, com o animal e o tutor.' },
  { href: '/monitorizacao', icon: '📈', cor: 'ph-green', titulo: 'Monitorização IoT',
    texto: 'Acompanha leituras e alertas de parâmetros clínicos durante o internamento.' },
  { href: '/', icon: '🐾', cor: 'ph-sand', titulo: 'Histórico clínico',
    texto: 'Consulta o perfil do animal e o histórico clínico de forma organizada.' },
  { href: '/internamentos', icon: '🏥', cor: 'ph-blue', titulo: 'Estado de internamento', roles: ['TUTOR'],
    texto: 'Vê o estado atual, evolução e previsões associadas ao internamento.' },
  { href: '/passaporte-clinico', icon: '📋', cor: 'ph-rose', titulo: 'Passaporte clínico',
    texto: 'Regista e consulta informação clínica relevante num único lugar.' },
  { href: '/boletim', icon: '✉', cor: 'ph-slate', titulo: 'Boletins e limites', roles: ['VETERINARIO'],
    texto: 'Envia boletins e configura limites de alerta para apoiar decisões clínicas.' },
];

export default function HomePage() {
  const role = useSessionRole();
  return (
    <main>
      <section className="hero">
        <div>
          <div className="hero-kicker">MIAU · Monitorize Internal Animals Unit</div>
          <h1>Cuidado veterinário mais próximo, mesmo à distância.</h1>
          <p>
            A MIAU ajuda tutores e equipas veterinárias a acompanhar animais internados,
            consultar informação clínica e reagir mais cedo a sinais importantes — numa
            plataforma simples, segura e pensada para o dia a dia da clínica.
          </p>
          <div className="hero-actions">
            <Link href="/login" className="btn-light">Entrar (demo)</Link>
            <Link href="/monitorizacao" className="btn-ghost">Ver monitorização</Link>
          </div>
        </div>
        <div className="hero-media" aria-label="Espaço para imagem principal">
          <div className="hero-media-inner">
            <div className="hero-media-icon">🐾</div>
            <div className="hero-media-label">Imagem principal (placeholder)</div>
            <div className="hero-media-sub">Substituir este bloco por uma fotografia/ilustração</div>
          </div>
        </div>
      </section>

      <section className="stats" aria-label="Indicadores de demonstração">
        <div className="stat">
          <div className="stat-value">24/7</div>
          <div className="stat-label">Acompanhamento durante o internamento</div>
        </div>
        <div className="stat">
          <div className="stat-value">+120</div>
          <div className="stat-label">Animais acompanhados (exemplo)</div>
        </div>
        <div className="stat">
          <div className="stat-value">2 perfis</div>
          <div className="stat-label">Tutor e Veterinário com acessos distintos</div>
        </div>
        <div className="stat">
          <div className="stat-value">100%</div>
          <div className="stat-label">Foco no bem-estar animal (muito fake, mas com boa intenção)</div>
        </div>
      </section>

      <section className="card">
        <div className="section-head">
          <h2>O que podes fazer na MIAU</h2>
          <p>Funcionalidades de demonstração para apoiar o acompanhamento clínico e a comunicação com o tutor.</p>
        </div>
        <div className="grid grid-3">
          {visibleFor(FUNCIONALIDADES, role).map((f) => (
            <Link key={f.href} href={f.href} className="feature-card feature-link">
              <div className={`feature-icon ${f.cor}`} aria-hidden="true">{f.icon}</div>
              <h3>{f.titulo}</h3>
              <p className="meta">{f.texto}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid split">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="section-head">
            <h2>Pensado para tutores e veterinários</h2>
            <p>Uma experiência simples para cada perfil, com informação certa no momento certo.</p>
          </div>
          <ul className="clean">
            <li><strong>Tutores</strong> — acompanham o estado do animal, consultam dados e recebem maior tranquilidade.</li>
            <li><strong>Veterinários</strong> — registam informação clínica, configuram limites e acompanham alertas.</li>
            <li><strong>Clínica</strong> — melhora a comunicação e organiza o acompanhamento durante o internamento (conteúdo ilustrativo).</li>
          </ul>
          <p className="footer-note">* Conteúdo de demonstração para o projeto MIAU (ProjetoAS / Grupo 22).</p>
        </div>
        <div className="img-placeholder-large ph-teal">
          Espaço para imagem da clínica / equipa
          <span>Div colorida de placeholder — substituir por imagem real mais tarde</span>
        </div>
      </section>

      <section style={{ marginTop: 20 }}>
        <div className="cta-band">
          <div>
            <h2>Pronto para explorar a demo?</h2>
            <p>Entra com um perfil de teste e navega pelas áreas da plataforma na barra lateral.</p>
          </div>
          <div className="actions" style={{ marginTop: 0 }}>
            <Link href="/login" className="btn-light">Ir para Login (dev)</Link>
            <Link href="/" className="btn-ghost">Área de animais</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
