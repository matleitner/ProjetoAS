import Link from 'next/link';
import { fetchAnimais, fetchApi, pickAnimal, readCookie } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';
import { formatDataHora } from '../lib/datas.js';

const ESTADOS = {
  internado: { label: 'Internado', tom: 'warn' },
  alta: { label: 'Alta', tom: 'ok' },
};

export async function getServerSideProps({ req, query }) {
  const denied = requireAuthSSR(req, ['TUTOR']);
  if (denied) return denied;
  const token = readCookie(req.headers.cookie, 'miau_token');
  const requestedId = typeof query.animalId === 'string' ? query.animalId : null;
  const vazio = { animais: [], animalId: null, internamento: null, naoInternado: false };

  let animais = [];
  let animalId = null;
  try {
    animais = await fetchAnimais(token);
    animalId = pickAnimal(animais, requestedId)?.id ?? null;
    if (!animalId) {
      return { props: { ...vazio, animais, error: 'Não existem animais associados a esta conta.' } };
    }

    const internamento = await fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}/internamento`, token);
    return { props: { animais, animalId, internamento, naoInternado: false, error: null } };
  } catch (error) {
    // 404: o animal existe e é do tutor, só não tem internamento — não é um erro.
    if (error.status === 404 && animalId) {
      return { props: { animais, animalId, internamento: null, naoInternado: true, error: null } };
    }
    if (error.status === 401 || error.status === 403) return { notFound: true };
    return { props: { ...vazio, animais, animalId, error: error.message } };
  }
}

function SinalVital({ testId, label, valor, unidade }) {
  return (
    <div className="stat vital">
      <div className="stat-label">{label}</div>
      <div className="stat-value" data-testid={testId}>{valor} <span className="vital-unit">{unidade}</span></div>
    </div>
  );
}

export default function InternamentosPage({ animais, animalId, internamento, naoInternado, error }) {
  const animal = animais.find((item) => item.id === animalId);
  const estado = internamento ? (ESTADOS[internamento.estadoAtual] ?? { label: internamento.estadoAtual, tom: 'neutral' }) : null;
  const telemetria = internamento?.telemetriaMaisRecente;
  const evolucao = internamento ? [...internamento.evolucao].reverse() : [];

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Internamentos</h1>
        <p>Acompanhe o estado do seu animal durante o internamento: sinais vitais, equipa responsável e evolução.</p>
      </div>

      {animais.length > 0 && (
        <form method="get" className="card">
          <label htmlFor="animal">Animal</label>
          <div className="inline-form">
            <select id="animal" name="animalId" defaultValue={animalId}>
              {animais.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            <button type="submit">Consultar internamento</button>
          </div>
        </form>
      )}

      {error && <p role="alert">{error}</p>}

      {naoInternado && (
        <section className="card empty-state">
          <div className="empty-state-icon" aria-hidden="true">🏡</div>
          <h2>{animal?.name ?? 'Este animal'} não está internado</h2>
          <p className="meta">Não há nenhum internamento ativo. Se precisar, pode marcar uma consulta.</p>
          <Link className="btn" href="/consultas">Marcar consulta</Link>
        </section>
      )}

      {internamento && (
        <>
          <section className="card stay-hero" aria-labelledby="estado-internamento">
            <div className="stay-hero-main">
              <div className="passport-avatar" aria-hidden="true">{animal?.species === 'Felino' ? '🐱' : '🐶'}</div>
              <div>
                <p className="meta" style={{ marginBottom: 2 }}>Internamento de</p>
                <h2 id="estado-internamento" className="stay-name">{animal?.name}</h2>
                <span className={`status-pill status-${estado.tom}`}>
                  <span className="status-dot" aria-hidden="true" />
                  <span data-testid="estado-atual" className="status-text">{internamento.estadoAtual}</span>
                </span>
              </div>
            </div>
            <dl className="stay-facts">
              <div>
                <dt>Equipa responsável</dt>
                <dd data-testid="responsavel">{internamento.responsavel ?? 'Não informado'}</dd>
              </div>
              <div>
                <dt>Previsão de alta</dt>
                <dd data-testid="previsao-alta">
                  {internamento.previsaoAlta ? (
                    <>
                      <time dateTime={internamento.previsaoAlta.previstaPara}>{formatDataHora(internamento.previsaoAlta.previstaPara)}</time>
                      {internamento.previsaoAlta.observacoes && (
                        <span className="meta stay-note">{internamento.previsaoAlta.observacoes}</span>
                      )}
                    </>
                  ) : 'Ainda sem previsão'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="card" aria-labelledby="telemetria-recente" data-testid="telemetria-recente">
            <div className="section-row">
              <h2 id="telemetria-recente" style={{ margin: 0 }}>Sinais vitais</h2>
              {telemetria && (
                <span className="meta" data-testid="telemetria-recolhida-em">
                  Última leitura: <time dateTime={telemetria.recolhidaEm}>{formatDataHora(telemetria.recolhidaEm)}</time>
                </span>
              )}
            </div>
            {telemetria ? (
              <div className="stats vitals">
                <SinalVital testId="telemetria-temperatura" label="🌡 Temperatura" valor={telemetria.temperatura} unidade="°C" />
                <SinalVital testId="telemetria-fc" label="❤ Frequência cardíaca" valor={telemetria.frequenciaCardiaca} unidade="bpm" />
                <SinalVital testId="telemetria-fr" label="🫁 Frequência respiratória" valor={telemetria.frequenciaRespiratoria} unidade="rpm" />
              </div>
            ) : (
              <p className="meta">Ainda não há leituras do dispositivo de monitorização.</p>
            )}
          </section>

          <section className="card" aria-labelledby="evolucao-internamento" data-testid="evolucao">
            <h2 id="evolucao-internamento">Evolução</h2>
            {evolucao.length === 0 ? (
              <p className="meta">Sem registos de evolução.</p>
            ) : (
              <ol className="timeline">
                {evolucao.map((registo, i) => (
                  <li key={registo.registadoEm} data-testid="registo-evolucao" className={i === 0 ? 'timeline-latest' : undefined}>
                    <div className="timeline-head">
                      <time dateTime={registo.registadoEm}>{formatDataHora(registo.registadoEm)}</time>
                      <span className="badge">{ESTADOS[registo.estado]?.label ?? registo.estado}</span>
                    </div>
                    {registo.descricao && <p>{registo.descricao}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </main>
  );
}
