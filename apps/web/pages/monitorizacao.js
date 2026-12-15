import { useState } from 'react';
import { API_BASE_URL, fetchAnimais, pickAnimal } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';
import { formatDataHora } from '../lib/datas.js';
import { FrescuraLeitura, useAtualizacaoPeriodica } from '../lib/tempoReal.js';
import GraficoTelemetria from '../components/GraficoTelemetria.js';

// Intervalo entre atualizações automáticas da página (RNF-02).
const ATUALIZACAO_MS = 5000;

function readCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  const entry = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

function decodeJwtPayload(token) {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

async function fetchFromApi(path, token) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });

  if (!response.ok) {
    let message = `A API devolveu ${response.status} para ${path}.`;
    try {
      const body = await response.json();
      if (typeof body?.message === 'string' && body.message) {
        message = body.message;
      }
    } catch {
      // Mantém a mensagem genérica quando o corpo não é JSON.
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export async function getServerSideProps({ req, query }) {
  const denied = requireAuthSSR(req, ['TUTOR', 'VETERINARIO']);
  if (denied) return denied;
  const token = readCookie(req.headers.cookie, 'miau_token');

  if (!token) {
    return {
      props: {
        serie: null,
        alertas: null,
        error: 'Sessão não autenticada: é necessário o token JWT de veterinário.',
        viewer: null,
      },
    };
  }

  const payload = decodeJwtPayload(token);
  const viewer = payload ? { role: payload.role ?? null, sub: payload.sub ?? null } : null;

  // Tutor (UC-04): dados reais do internamento do seu animal, incluindo a telemetria
  // mais recente. A série completa e os alertas são só da equipa veterinária (CT-03.1).
  if (viewer?.role === 'TUTOR') {
    let animais = [];
    let animalId = null;
    try {
      animais = await fetchAnimais(token);
      animalId = pickAnimal(animais, typeof query.animalId === 'string' ? query.animalId : null)?.id ?? null;
      if (!animalId) {
        return { props: { viewer, animais, animalId: null, internamento: null, error: 'Não existem animais associados a esta conta.' } };
      }
      const internamento = await fetchFromApi(`/api/v1/animais/${encodeURIComponent(animalId)}/internamento`, token);
      return { props: { viewer, animais, animalId, internamento, error: null } };
    } catch (error) {
      // 404: o animal é do tutor, só não está internado — não é um erro.
      if (error.status === 404 && animalId) {
        return { props: { viewer, animais, animalId, internamento: null, error: null } };
      }
      return { props: { viewer, animais, animalId, internamento: null, error: error.message } };
    }
  }

  // Veterinário: só os animais a que está associado têm dados clínicos acessíveis.
  let animais = [];
  try {
    animais = (await fetchAnimais(token)).filter((animal) => animal.associado);
    const animal = pickAnimal(animais, typeof query.animalId === 'string' ? query.animalId : null);
    if (!animal) {
      return { props: { serie: null, alertas: null, animais, animalId: null, viewer, error: 'Não está associado a nenhum animal: não há dados de monitorização para mostrar.' } };
    }

    const [serie, alertas] = await Promise.all([
      fetchFromApi(`/api/v1/animais/${animal.id}/telemetria`, token),
      fetchFromApi(`/api/v1/animais/${animal.id}/alertas`, token),
    ]);

    return { props: { serie, alertas, animais, animalId: animal.id, error: null, viewer } };
  } catch (error) {
    return { props: { serie: null, alertas: null, animais, animalId: null, error: error.message, viewer } };
  }
}

function LimitesAlertaForm({ animalId }) {
  const [maxTemp, setMaxTemp] = useState('39.0');
  const [status, setStatus] = useState(null);

  async function onSubmit(event) {
    event.preventDefault();
    setStatus('A guardar...');
    try {
      const token = document.cookie
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith('miau_token='))
        ?.slice('miau_token='.length);
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${animalId}/limites-alerta`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${decodeURIComponent(token ?? '')}` },
        body: JSON.stringify({
          limites: [
            { parameter: 'TEMPERATURE', min: 35.0, max: Number(maxTemp), unit: 'C' },
            { parameter: 'HEART_RATE', min: 60, max: 160, unit: 'bpm' },
            { parameter: 'RESPIRATORY_RATE', min: 10, max: 40, unit: 'rpm' },
          ],
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Erro ao guardar limites.');
      setStatus('Limites guardados.');
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <section aria-labelledby="limites-alerta" className="card">
      <h2 id="limites-alerta">Limites de alerta</h2>
      <form onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="maxTemp">Temperatura máx. (°C)</label>
          <input id="maxTemp" name="maxTemp" value={maxTemp} onChange={(e) => setMaxTemp(e.target.value)} />
        </div>
        <div className="actions">
          <button type="submit">Guardar limites</button>
        </div>
      </form>
      {status && <p data-testid="limites-status" className="meta" style={{ marginTop: 10 }}>{status}</p>}
    </section>
  );
}

function SinalVital({ testId, label, valor, unidade }) {
  return (
    <div className="stat vital">
      <div className="stat-label">{label}</div>
      <div className="stat-value" data-testid={testId}>{valor} <span className="vital-unit">{unidade}</span></div>
    </div>
  );
}

function TutorMonitorizacaoView({ animais, animalId, internamento, error }) {
  const animal = animais.find((item) => item.id === animalId);
  const leitura = internamento?.telemetriaMaisRecente ?? null;

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Monitorização</h1>
        <p>Sinais vitais mais recentes do seu animal durante o internamento. A página atualiza-se sozinha.</p>
      </div>

      {animais.length > 1 && (
        <form method="get" className="card">
          <label htmlFor="animal">Animal</label>
          <div className="inline-form">
            <select id="animal" name="animalId" defaultValue={animalId ?? undefined}>
              {animais.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            <button type="submit">Ver monitorização</button>
          </div>
        </form>
      )}

      {error && <p role="alert">{error}</p>}

      {!error && !internamento && (
        <section className="card empty-state" data-testid="sem-internamento">
          <p>{animal ? `${animal.name} não está internado` : 'Este animal não está internado'}, por isso não há sinais vitais a acompanhar.</p>
        </section>
      )}

      {internamento && (
        <section className="card" data-testid="monitorizacao-tutor">
          <h2 style={{ marginBottom: 4 }}>{animal?.name ?? 'O seu animal'}</h2>
          <p className="meta">
            Estado: <strong data-testid="estado-internamento">{internamento.estadoAtual}</strong>
            {internamento.responsavel && <> · Equipa responsável: {internamento.responsavel}</>}
          </p>

          {leitura ? (
            <>
              <p className="meta" style={{ margin: '12px 0' }}>
                Última leitura em{' '}
                <time data-testid="tutor-recolhida-em" dateTime={leitura.recolhidaEm}>{formatDataHora(leitura.recolhidaEm)}</time>{' '}
                <FrescuraLeitura recolhidaEm={leitura.recolhidaEm} />
              </p>
              <div className="stats vitals">
                <SinalVital testId="tutor-temperatura" label="🌡 Temperatura" valor={leitura.temperatura} unidade="°C" />
                <SinalVital testId="tutor-fc" label="❤ Frequência cardíaca" valor={leitura.frequenciaCardiaca} unidade="bpm" />
                <SinalVital testId="tutor-fr" label="🫁 Frequência respiratória" valor={leitura.frequenciaRespiratoria} unidade="rpm" />
              </div>
            </>
          ) : (
            <p>Ainda não há leituras dos sensores.</p>
          )}
        </section>
      )}
    </main>
  );
}

export default function MonitorizacaoPage({ serie, alertas, animais = [], animalId, error, viewer, internamento }) {
  useAtualizacaoPeriodica(ATUALIZACAO_MS);

  if (viewer?.role === 'TUTOR') {
    return <TutorMonitorizacaoView animais={animais} animalId={animalId} internamento={internamento} error={error} />;
  }

  if (error) {
    return (
      <main>
        <h1>MIAU — Monitorização clínica</h1>
        <p role="alert">{error}</p>
      </main>
    );
  }

  const latest = serie.leituras[0];

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Monitorização clínica</h1>
        <p>Acompanhamento de telemetria e alertas do animal internado.</p>
      </div>

      {animais.length > 1 && (
        <form method="get" className="card">
          <label htmlFor="animal">Animal</label>
          <div className="inline-form">
            <select id="animal" name="animalId" defaultValue={animalId}>
              {animais.map((animal) => (
                <option key={animal.id} value={animal.id}>{animal.name}</option>
              ))}
            </select>
            <button type="submit">Ver monitorização</button>
          </div>
        </form>
      )}

      <p data-testid="estado-anomalia" className="meta">Estado de anomalia: <strong>{alertas.anomalyState}</strong></p>

      {alertas.anomalyState === 'ANOMALOUS' && (
        <section data-testid="alerta-prioritario" role="alert">
          <h2>ALERTA PRIORITÁRIO — parâmetro fora dos limites de normalidade</h2>
          {alertas.alerts.map((alerta) => (
            <p key={alerta.alertId} data-testid="alerta-linha">
              {alerta.type}: {alerta.parameter} = {alerta.value} (limiar {alerta.limit}),
              detetado em <time dateTime={alerta.detectedAt}>{formatDataHora(alerta.detectedAt)}</time> — {alerta.status}
            </p>
          ))}
        </section>
      )}

      <section aria-labelledby="ultima-leitura" data-testid="ultima-leitura" className="card">
        <h2 id="ultima-leitura">Última leitura</h2>
        {latest ? (
          <dl>
            <dt>Recolhida em</dt>
            <dd data-testid="timestamp-leitura"><time dateTime={latest.recolhidaEm}>{formatDataHora(latest.recolhidaEm)}</time> <FrescuraLeitura recolhidaEm={latest.recolhidaEm} /></dd>
            <dt>Temperatura</dt>
            <dd data-testid="temperatura">{latest.temperatura} °C</dd>
            <dt>Frequência cardíaca</dt>
            <dd data-testid="frequencia-cardiaca">{latest.frequenciaCardiaca} bpm</dd>
            <dt>Frequência respiratória</dt>
            <dd data-testid="frequencia-respiratoria">{latest.frequenciaRespiratoria} rpm</dd>
          </dl>
        ) : (
          <p>Sem leituras disponíveis.</p>
        )}
      </section>

      <section aria-labelledby="serie-temporal" className="card">
        <h2 id="serie-temporal">Série temporal</h2>
        <GraficoTelemetria leituras={serie.leituras} />
        <table data-testid="serie-telemetria">
          <thead>
            <tr>
              <th>Recolhida em</th>
              <th>Temperatura (°C)</th>
              <th>Frequência cardíaca (bpm)</th>
              <th>Frequência respiratória (rpm)</th>
            </tr>
          </thead>
          <tbody>
            {serie.leituras.map((leitura) => (
              <tr key={leitura.recolhidaEm}>
                <td><time dateTime={leitura.recolhidaEm}>{formatDataHora(leitura.recolhidaEm)}</time></td>
                <td>{leitura.temperatura}</td>
                <td>{leitura.frequenciaCardiaca}</td>
                <td>{leitura.frequenciaRespiratoria}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <LimitesAlertaForm animalId={animalId} />
    </main>
  );
}
