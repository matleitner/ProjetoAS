import Link from 'next/link';
import { fetchAnimais, fetchApi, pickAnimal, readCookie } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';
import { formatData, formatDataHora } from '../lib/datas.js';

const ESTADOS = {
  internado: { label: 'Internado', tom: 'warn' },
  alta: { label: 'Alta', tom: 'ok' },
};

export async function getServerSideProps({ req, query }) {
  const denied = requireAuthSSR(req, ['TUTOR']);
  if (denied) return denied;
  const token = readCookie(req.headers.cookie, 'miau_token');
  const requestedId = typeof query.animalId === 'string' ? query.animalId : null;
  const vazio = { animais: [], animalId: null, internamento: null, naoInternado: false, boletins: null, boletinsErro: null };

  let animais = [];
  let animalId = null;
  try {
    animais = await fetchAnimais(token);
    animalId = pickAnimal(animais, requestedId)?.id ?? null;
    if (!animalId) {
      return { props: { ...vazio, animais, error: 'Não existem animais associados a esta conta.' } };
    }

    // UC-07.S3: os boletins vêm em paralelo; uma falha neles não esconde o internamento.
    const [internamento, boletinsResultado] = await Promise.all([
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}/internamento`, token),
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}/internamento/boletins`, token)
        .then((lista) => ({ boletins: lista.boletins, boletinsErro: null }))
        .catch((erro) => ({ boletins: null, boletinsErro: erro.message || 'Não foi possível carregar os boletins.' })),
    ]);
    return { props: { animais, animalId, internamento, naoInternado: false, error: null, ...boletinsResultado } };
  } catch (error) {
    // 404: o animal existe e é do tutor, só não tem internamento — não é um erro.
    if (error.status === 404 && animalId) {
      return { props: { ...vazio, animais, animalId, naoInternado: true, error: null } };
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

function leituraMaisRecente(parametros = []) {
  return parametros.reduce((maisRecente, leitura) => (
    !maisRecente || leitura.recolhidaEm > maisRecente.recolhidaEm ? leitura : maisRecente
  ), null);
}

// Vista do tutor (UC-07.S3): sem o estado de envio nem a lista de leituras.
function BoletimDiario({ boletim }) {
  const resumo = boletim.resumo ?? {};
  const leitura = leituraMaisRecente(resumo.parametrosDoDia);
  const estado = resumo.estado ? (ESTADOS[resumo.estado]?.label ?? resumo.estado) : null;
  return (
    <li data-testid="boletim-diario" className="card" style={{ marginBottom: 12 }}>
      <h3 style={{ marginBottom: 4 }}>
        Boletim de <time data-testid="boletim-diario-data" dateTime={boletim.dataBoletim}>{formatData(boletim.dataBoletim)}</time>
      </h3>
      {estado && (
        <p className="meta" data-testid="boletim-diario-internamento">
          {estado}{resumo.responsavel && <> · {resumo.responsavel}</>}
        </p>
      )}
      <p data-testid="boletim-diario-notas">{resumo.notas ? resumo.notas : <span className="meta">Sem notas do veterinário.</span>}</p>
      {leitura && (
        <p className="meta" data-testid="boletim-diario-sinais">
          Sinais vitais em <time dateTime={leitura.recolhidaEm}>{formatDataHora(leitura.recolhidaEm)}</time>:{' '}
          {leitura.temperatura} °C · {leitura.frequenciaCardiaca} bpm · {leitura.frequenciaRespiratoria} rpm
        </p>
      )}
    </li>
  );
}

export default function InternamentosPage({ animais, animalId, internamento, naoInternado, error, boletins = null, boletinsErro = null }) {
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

          <section className="card" aria-labelledby="boletins-diarios" data-testid="boletins-diarios">
            <h2 id="boletins-diarios">Boletins diários</h2>
            {boletinsErro && <p role="alert">{boletinsErro}</p>}
            {boletins && boletins.length === 0 && <p className="meta">Ainda não há boletins para este internamento.</p>}
            {boletins && boletins.length > 0 && (
              <ul className="clean">
                {boletins.map((boletim) => <BoletimDiario key={boletim.boletimId} boletim={boletim} />)}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
