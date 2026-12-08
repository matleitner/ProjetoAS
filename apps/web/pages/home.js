import Link from 'next/link';

export default function HomePage() {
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
          <article className="feature-card">
            <div className="img-placeholder ph-teal">Imagem / ícone (consultas)</div>
            <h3>Marcação de consultas</h3>
            <p className="meta">Consulta horários disponíveis e agenda consultas com confirmação imediata.</p>
          </article>
          <article className="feature-card">
            <div className="img-placeholder ph-green">Imagem / ícone (monitorização)</div>
            <h3>Monitorização IoT</h3>
            <p className="meta">Acompanha leituras e alertas de parâmetros clínicos durante o internamento.</p>
          </article>
          <article className="feature-card">
            <div className="img-placeholder ph-sand">Imagem / ícone (histórico)</div>
            <h3>Histórico clínico</h3>
            <p className="meta">Consulta o perfil do animal e o histórico clínico de forma organizada.</p>
          </article>
          <article className="feature-card">
            <div className="img-placeholder ph-blue">Imagem / ícone (internamento)</div>
            <h3>Estado de internamento</h3>
            <p className="meta">Vê o estado atual, evolução e previsões associadas ao internamento.</p>
          </article>
          <article className="feature-card">
            <div className="img-placeholder ph-rose">Imagem / ícone (passaporte)</div>
            <h3>Passaporte clínico</h3>
            <p className="meta">Regista e consulta informação clínica relevante num único lugar.</p>
          </article>
          <article className="feature-card">
            <div className="img-placeholder ph-slate">Imagem / ícone (boletim)</div>
            <h3>Boletins e limites</h3>
            <p className="meta">Envia boletins e configura limites de alerta para apoiar decisões clínicas.</p>
          </article>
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
