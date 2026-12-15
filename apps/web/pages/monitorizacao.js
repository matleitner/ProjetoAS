import { useState } from 'react';
import { API_BASE_URL, fetchAnimais, pickAnimal } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';
import { API_BASE_URL, fetchAnimais, pickAnimal } from '../lib/animais.js';
import { formatDataHora } from '../lib/datas.js';
import GraficoTelemetria from '../components/GraficoTelemetria.js';

const FOTO_COR_POR_ESPECIE = { Canino: '#d9ecee', Felino: '#f2ead8' };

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

  // Vista de demonstração para tutor (sem alterar lógica/backend): mostra dados fictícios.
  if (viewer?.role === 'TUTOR') {
    let animal = { nome: 'O seu animal', especie: 'Animal de estimação', fotoCor: '#dbeaf5' };
    try {
      const [primeiro] = await fetchAnimais(token);
      if (primeiro) {
        animal = {
          nome: primeiro.name,
          especie: primeiro.breed ? `${primeiro.species} (${primeiro.breed})` : primeiro.species,
          fotoCor: FOTO_COR_POR_ESPECIE[primeiro.species] ?? '#dbeaf5',
        };
      }
    } catch {
      // Mantém o placeholder genérico se a lista não estiver disponível.
    }
    return {
      props: {
        serie: null,
        alertas: null,
        error: null,
        viewer: { ...viewer, animal },
      },
    };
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

function TutorMonitorizacaoView({ animal }) {
  // Dados fictícios para demonstração (frontend apenas).
  const fake = {
    estado: 'Estável',
    temperatura: '38.4 °C',
    freqCardiaca: '92 bpm',
    freqRespiratoria: '24 rpm',
    ultimaAtualizacao: 'há 2 minutos (exemplo)',
    nota: 'O seu animal está a ser monitorizado pela equipa clínica. Estes valores são ilustrativos.',
  };

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Monitorização clínica</h1>
        <p>Vista de acompanhamento para tutor (dados de demonstração).</p>
      </div>

      <section className="card">
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 280px) minmax(0, 1fr)', gap: 20, alignItems: 'start' }}>
          <div
            aria-label={`Placeholder de imagem de ${animal.nome}`}
            style={{
              minHeight: 220,
              borderRadius: 14,
              background: animal.fotoCor || '#d9ecee',
              border: '2px dashed rgba(31,111,120,.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              gap: 8,
              padding: 20,
              textAlign: 'center',
              color: '#486581',
              fontWeight: 700,
            }}
          >
            <div style={{ fontSize: '2.2rem' }}>🐶</div>
            <div>{animal.nome}</div>
            <div style={{ fontSize: '.85rem', fontWeight: 400, color: '#5b6472' }}>Imagem do animal (placeholder)</div>
          </div>

          <div>
            <p><span className="badge">Tutor</span></p>
            <h2 style={{ marginBottom: 4 }}>{animal.nome}</h2>
            <p className="meta" style={{ marginBottom: 16 }}>{animal.especie}</p>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="card" style={{ marginBottom: 0, padding: 16 }}>
                <div className="meta">Estado</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#027a48' }}>{fake.estado}</div>
              </div>
              <div className="card" style={{ marginBottom: 0, padding: 16 }}>
                <div className="meta">Última atualização</div>
                <div style={{ fontWeight: 600 }}>{fake.ultimaAtualizacao}</div>
              </div>
              <div className="card" style={{ marginBottom: 0, padding: 16 }}>
                <div className="meta">Temperatura</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1f6f78' }}>{fake.temperatura}</div>
              </div>
              <div className="card" style={{ marginBottom: 0, padding: 16 }}>
                <div className="meta">Frequência cardíaca</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1f6f78' }}>{fake.freqCardiaca}</div>
              </div>
              <div className="card" style={{ marginBottom: 0, padding: 16 }}>
                <div className="meta">Frequência respiratória</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1f6f78' }}>{fake.freqRespiratoria}</div>
              </div>
              <div className="card" style={{ marginBottom: 0, padding: 16 }}>
                <div className="meta">Nota</div>
                <div className="meta">{fake.nota}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function MonitorizacaoPage({ serie, alertas, animais = [], animalId, error, viewer }) {
  if (viewer?.role === 'TUTOR') {
    return <TutorMonitorizacaoView animal={viewer.animal} />;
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
            <dd data-testid="timestamp-leitura"><time dateTime={latest.recolhidaEm}>{formatDataHora(latest.recolhidaEm)}</time></dd>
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
