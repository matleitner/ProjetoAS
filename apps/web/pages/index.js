import Link from 'next/link';
import { useState } from 'react';
import { API_BASE_URL, TIPOS_REGISTO, decodeViewer, fetchAnimais, fetchApi, readCookie } from '../lib/animais.js';
import { formatData, formatDataHora } from '../lib/datas.js';

export async function getServerSideProps({ req, query }) {
  const token = readCookie(req.headers.cookie, 'miau_token');

  if (!token) {
    return { props: { error: 'Sessão não autenticada: é necessário iniciar sessão (token JWT).' } };
  }

  const { role } = decodeViewer(token);
  const requestedId = typeof query.animalId === 'string' ? query.animalId : null;

  try {
    const animais = await fetchAnimais(token);
    // Um animal pedido explicitamente vai sempre à API, que decide (403 se não for permitido).
    const animalId = requestedId ?? animais[0]?.id ?? null;
    if (!animalId) {
      return { props: { role, animais, error: 'Não existem animais associados a esta conta.' } };
    }

    const [animal, history, vetInfo] = await Promise.all([
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}`, token),
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}/historico-clinico`, token),
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}/clinica`, token).catch(() => ({ clinica: null })),
    ]);

    let clinicas = [];
    if (role === 'TUTOR') {
      clinicas = await fetchApi('/api/v1/clinicas', token).catch(() => []);
    }

    return { props: { role, animais, animal, history, clinica: vetInfo.clinica ?? null, clinicas } };
  } catch (error) {
    const message = error.status === 403 ? `Acesso negado: ${error.message}` : error.message;
    return { props: { error: message } };
  }
}

export default function AnimaisPage({ role = null, animais = [], animal, history, clinica = null, clinicas = [], error }) {
  const isVet = role === 'VETERINARIO';
  const isTutor = role === 'TUTOR';
  const [clinicaAtual, setClinicaAtual] = useState(clinica);
  const [clinicaSelecionada, setClinicaSelecionada] = useState(clinica?.id ?? '');
  const [clinicaMsg, setClinicaMsg] = useState(null);
  const [savingClinica, setSavingClinica] = useState(false);

  async function guardarClinica() {
    setClinicaMsg(null);
    const token = document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith('miau_token='));
    const tokenValue = token ? decodeURIComponent(token.slice('miau_token='.length)) : null;
    if (!tokenValue) { setClinicaMsg('Sessão não autenticada.'); return; }
    if (!clinicaSelecionada) { setClinicaMsg('Selecione uma clínica.'); return; }
    setSavingClinica(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${encodeURIComponent(animal.id)}/clinica`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${tokenValue}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ clinicaId: clinicaSelecionada }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { setClinicaMsg(body.message ?? `Erro (${res.status}).`); return; }
      setClinicaAtual({ id: body.clinicaId, nome: body.clinicaNome, cidade: body.clinicaCidade ?? null });
      setClinicaMsg('Clínica associada com sucesso.');
    } catch (e) {
      setClinicaMsg(e.message);
    } finally {
      setSavingClinica(false);
    }
  }

  async function removerClinica() {
    setClinicaMsg(null);
    const token = document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith('miau_token='));
    const tokenValue = token ? decodeURIComponent(token.slice('miau_token='.length)) : null;
    if (!tokenValue) { setClinicaMsg('Sessão não autenticada.'); return; }
    setSavingClinica(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${encodeURIComponent(animal.id)}/clinica`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenValue}` },
      });
      if (!res.ok && res.status !== 204) {
        const body = await res.json().catch(() => ({}));
        setClinicaMsg(body.message ?? `Erro (${res.status}).`);
        return;
      }
      setClinicaAtual(null);
      setClinicaSelecionada('');
      setClinicaMsg('Clínica desassociada.');
    } catch (e) {
      setClinicaMsg(e.message);
    } finally {
      setSavingClinica(false);
    }
  }

  if (error) {
    return (
      <main>
        <h1>MIAU — Área de animais</h1>
        <p role="alert">{error}</p>
      </main>
    );
  }

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Área de animais</h1>
        <p>{isVet ? 'Todos os animais registados na clínica.' : 'Os animais associados à sua conta.'}</p>
      </div>

      {animais.length > 1 && (
        <form method="get" className="card">
          <label htmlFor="animal">Animal</label>
          <div className="inline-form">
            <select id="animal" name="animalId" defaultValue={animal.id}>
              {animais.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}{isVet && item.tutorName ? ` — tutor: ${item.tutorName}` : ''}
                </option>
              ))}
            </select>
            <button type="submit">Ver animal</button>
          </div>
        </form>
      )}

      <section aria-labelledby="perfil-do-animal" className="card">
        <h2 id="perfil-do-animal">Perfil do animal</h2>
        <h3>{animal.name}</h3>
        <dl>
          <dt>Espécie</dt>
          <dd>{animal.species}</dd>
          <dt>Raça</dt>
          <dd>{animal.breed}</dd>
          <dt>Data de nascimento</dt>
          <dd>{formatData(animal.birthDate)}</dd>
          <dt>Peso</dt>
          <dd>{animal.weight} kg</dd>
          <dt>Microchip</dt>
          <dd>{animal.microchip}</dd>
          <dt>Clínica / estabelecimento</dt>
          <dd data-testid="clinica-associada">{clinicaAtual ? `${clinicaAtual.nome}${clinicaAtual.cidade ? ` (${clinicaAtual.cidade})` : ''}` : 'Nenhuma clínica associada'}</dd>
        </dl>
        <p style={{ marginTop: 12 }}>{animal.clinicalSummary}</p>
        <div className="actions">
          <Link className="btn" href={`/passaporte-clinico?animalId=${animal.id}`}>Abrir passaporte clínico</Link>
          <Link className="btn secondary-btn" href={`/consultas?animalId=${animal.id}`}>Marcar consulta</Link>
        </div>
      </section>

      {isTutor && (
        <section aria-labelledby="clinica-responsavel" className="card">
          <h2 id="clinica-responsavel">Clínica / estabelecimento</h2>
          <p className="meta">Selecione a clínica responsável por este animal. A marcação mostrará apenas os médicos e horários dessa clínica.</p>
          <div className="inline-form" style={{ marginTop: 10 }}>
            <label htmlFor="clinicaSelect" className="sr-only">Clínica</label>
            <select id="clinicaSelect" data-testid="clinica-select" value={clinicaSelecionada} onChange={(e) => setClinicaSelecionada(e.target.value)}>
              <option value="">Selecionar clínica…</option>
              {clinicas.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}{c.cidade ? ` (${c.cidade})` : ''} — {c.totalVeterinarios} médico(s)</option>
              ))}
            </select>
            <button type="button" data-testid="clinica-associar" onClick={guardarClinica} disabled={savingClinica || !clinicaSelecionada}>
              {savingClinica ? 'A guardar…' : 'Associar clínica'}
            </button>
            {clinicaAtual && (
              <button type="button" className="secondary-link" data-testid="clinica-desassociar" onClick={removerClinica} disabled={savingClinica}>
                Remover associação
              </button>
            )}
          </div>
          {clinicaMsg && <p role="status" data-testid="clinica-msg" style={{ marginTop: 10 }}>{clinicaMsg}</p>}
        </section>
      )}

      <section aria-labelledby="historico-clinico" className="card">
        <h2 id="historico-clinico">Histórico clínico</h2>
        <ul className="clean">
          {history.records.map((record) => (
            <li key={record.id}>
              <strong>{TIPOS_REGISTO[record.type] ?? record.type}</strong> — <time dateTime={record.date}>{formatDataHora(record.date)}</time>: {record.description}
              {record.veterinarian ? ` (${record.veterinarian})` : ''}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
