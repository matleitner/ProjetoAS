import { useState } from 'react';
import { API_BASE_URL, decodeViewer, fetchApi, readCookie } from '../lib/animais.js';
import { formatDataHora } from '../lib/datas.js';

function toIsoUtc(datetimeLocal) {
  // datetime-local gives "YYYY-MM-DDTHH:MM" (sem timezone). Tratamos como UTC para consistência com o sistema.
  if (!datetimeLocal) return '';
  return `${datetimeLocal.length === 16 ? datetimeLocal + ':00' : datetimeLocal}Z`;
}

export async function getServerSideProps({ req }) {
  const token = readCookie(req.headers.cookie, 'miau_token');
  if (!token) {
    return { props: { token: null, items: [], error: 'Sessão não autenticada: é necessário iniciar sessão como veterinário.' } };
  }
  if (decodeViewer(token).role !== 'VETERINARIO') {
    return { props: { token: null, items: [], error: 'A gestão de disponibilidades está disponível apenas para médicos veterinários.' } };
  }
  try {
    const items = await fetchApi('/api/v1/veterinarios/me/disponibilidades', token);
    return { props: { token, items, error: null } };
  } catch (error) {
    return { props: { token, items: [], error: error.message } };
  }
}

export default function DisponibilidadesPage({ token, items: initial, error }) {
  const [items, setItems] = useState(initial);
  const [dataHora, setDataHora] = useState('');
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const res = await fetch(`${API_BASE_URL}/api/v1/veterinarios/me/disponibilidades`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setItems(await res.json());
  }

  async function criar(e) {
    e.preventDefault();
    setMessage(null);
    const iso = toIsoUtc(dataHora);
    if (!iso) { setMessage('Indique uma data e hora.'); return; }
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/veterinarios/me/disponibilidades`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataHora: iso }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(body.message ?? `Erro (${res.status}).`);
        return;
      }
      setDataHora('');
      setItems((prev) => [...prev, { ...body, ocupada: false }].sort((a, b) => a.dataHora.localeCompare(b.dataHora)));
      setMessage('Disponibilidade criada.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remover(id) {
    setMessage(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/veterinarios/me/disponibilidades/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 204) {
        setItems((prev) => prev.filter((i) => i.disponibilidadeId !== id));
        setMessage('Disponibilidade removida.');
        return;
      }
      const body = await res.json().catch(() => ({}));
      setMessage(body.message ?? `Erro (${res.status}).`);
      await refresh();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Disponibilidades</h1>
        <p>Defina os horários em que está disponível para consultas. Os tutores só verão slots do veterinário responsável pelo animal.</p>
      </div>

      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <section className="card" aria-labelledby="nova-disp">
            <h2 id="nova-disp">Propor novo horário</h2>
            <form onSubmit={criar} className="inline-form">
              <label htmlFor="dataHora">Data e hora (UTC)</label>
              <input
                id="dataHora"
                data-testid="disp-datetime"
                type="datetime-local"
                value={dataHora}
                onChange={(e) => setDataHora(e.target.value)}
                required
              />
              <button type="submit" data-testid="disp-criar" disabled={busy}>{busy ? 'A guardar…' : 'Adicionar disponibilidade'}</button>
            </form>
            {message && <p role="status" data-testid="disp-message" style={{ marginTop: 10 }}>{message}</p>}
          </section>

          <section className="card" aria-labelledby="minhas-disp">
            <h2 id="minhas-disp">Os meus horários</h2>
            {items.length === 0 ? (
              <p className="meta">Ainda não definiu disponibilidades.</p>
            ) : (
              <table data-testid="disp-table">
                <thead>
                  <tr><th>Data/hora</th><th>Estado</th><th></th></tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.disponibilidadeId} data-testid="disp-row" data-id={item.disponibilidadeId}>
                      <td><time dateTime={item.dataHora}>{formatDataHora(item.dataHora)}</time></td>
                      <td>{item.ocupada ? 'Ocupada (consulta marcada)' : 'Livre'}</td>
                      <td>
                        {!item.ocupada && (
                          <button type="button" className="secondary-link" data-testid="disp-remover" onClick={() => remover(item.disponibilidadeId)}>
                            Remover
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </main>
  );
}
