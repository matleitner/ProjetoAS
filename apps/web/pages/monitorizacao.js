import { useState } from 'react';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://127.0.0.1:4000';
const ANIMAL_ID = '11111111-1111-4111-8111-111111111111';

const TUTOR_ANIMAIS = {
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa': { nome: 'Luna', especie: 'Canino (Labrador)', fotoCor: '#d9ecee' },
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb': { nome: 'Milo', especie: 'Felino (Europeu)', fotoCor: '#f2ead8' },
};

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
    throw new Error(message);
  }

  return response.json();
}

export async function getServerSideProps({ req }) {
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
    const animal = TUTOR_ANIMAIS[viewer.sub] ?? { nome: 'O seu animal', especie: 'Animal de estimação', fotoCor: '#dbeaf5' };
    return {
      props: {
        serie: null,
        alertas: null,
        error: null,
        viewer: { ...viewer, animal },
      },
    };
  }

  try {
    const [serie, alertas] = await Promise.all([
      fetchFromApi(`/api/v1/animais/${ANIMAL_ID}/telemetria`, token),
      fetchFromApi(`/api/v1/animais/${ANIMAL_ID}/alertas`, token),
    ]);

    return { props: { serie, alertas, error: null, viewer } };
  } catch (error) {
    return { props: { serie: null, alertas: null, error: error.message, viewer } };
  }
}

function LimitesAlertaForm() {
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
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${ANIMAL_ID}/limites-alerta`, {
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

export default function MonitorizacaoPage({ serie, alertas, error, viewer }) {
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

      <p data-testid="estado-anomalia" className="meta">Estado de anomalia: <strong>{alertas.anomalyState}</strong></p>

      {alertas.anomalyState === 'ANOMALOUS' && (
        <section data-testid="alerta-prioritario" role="alert">
          <h2>ALERTA PRIORITÁRIO — parâmetro fora dos limites de normalidade</h2>
          {alertas.alerts.map((alerta) => (
            <p key={alerta.alertId} data-testid="alerta-linha">
              {alerta.type}: {alerta.parameter} = {alerta.value} (limiar {alerta.limit}),
              detetado em {alerta.detectedAt} — {alerta.status}
            </p>
          ))}
        </section>
      )}

      <section aria-labelledby="ultima-leitura" data-testid="ultima-leitura" className="card">
        <h2 id="ultima-leitura">Última leitura</h2>
        {latest ? (
          <dl>
            <dt>Recolhida em</dt>
            <dd data-testid="timestamp-leitura">{latest.recolhidaEm}</dd>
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
                <td>{leitura.recolhidaEm}</td>
                <td>{leitura.temperatura}</td>
                <td>{leitura.frequenciaCardiaca}</td>
                <td>{leitura.frequenciaRespiratoria}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <LimitesAlertaForm />
    </main>
  );
}
