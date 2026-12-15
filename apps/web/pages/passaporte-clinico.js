import { useState } from 'react';
import Link from 'next/link';
import { API_BASE_URL, TIPOS_REGISTO as TIPOS, decodeViewer, fetchAnimais, fetchApi, readCookie } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';
import { formatData, formatDataHora, inputLocalParaIso, paraInputLocal } from '../lib/datas.js';

export async function getServerSideProps({ req, query }) {
  const denied = requireAuthSSR(req, ['TUTOR', 'VETERINARIO']);
  if (denied) return denied;
  const token = readCookie(req.headers.cookie, 'miau_token');
  const { role } = decodeViewer(token);
  const requestedId = typeof query.animalId === 'string' ? query.animalId : null;

  try {
    const animais = await fetchAnimais(token);
    const animalId = requestedId ?? animais[0]?.id ?? null;
    if (!animalId) {
      return { props: { error: 'Não existem animais associados a esta conta.' } };
    }

    const [animal, history] = await Promise.all([
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}`, token),
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}/historico-clinico`, token),
    ]);
    const resumo = animais.find((item) => item.id === animalId);

    return {
      props: {
        token,
        role,
        animais,
        animal: { ...animal, tutorName: resumo?.tutorName ?? null },
        records: history.records,
        canEdit: role === 'VETERINARIO' && Boolean(resumo?.podeRegistarPassaporte),
        defaultDate: paraInputLocal(new Date()),
        error: null,
      },
    };
  } catch (error) {
    if (error.status === 401 || error.status === 403) return { notFound: true };
    return { props: { error: error.message } };
  }
}

function EntradaForm({ token, animal, defaultDate, onCreated }) {
  const [type, setType] = useState('vaccine');
  const [date, setDate] = useState(defaultDate);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(null);
  const [created, setCreated] = useState(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    const isoDate = inputLocalParaIso(date);
    if (!isoDate) {
      setStatus('Indique a data e a hora da entrada.');
      return;
    }
    setStatus('A guardar...');
    setCreated(null);
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${animal.id}/passaporte-clinico`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ type, date: isoDate, description }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Erro ao registar entrada.');
      setCreated(body);
      setDescription('');
      setStatus('Entrada registada no passaporte clínico.');
      onCreated(body);
    } catch (err) {
      setStatus(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card" aria-labelledby="nova-entrada">
      <h2 id="nova-entrada">Nova entrada no passaporte de {animal.name}</h2>
      <form onSubmit={onSubmit}>
        <div className="grid grid-3" style={{ gap: 14 }}>
          <div className="field">
            <label htmlFor="type">Tipo</label>
            <select id="type" name="type" value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(TIPOS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="date">Data e hora</label>
            <input id="date" name="date" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
        </div>
        <div className="field">
          <label htmlFor="description">Descrição</label>
          <input id="description" name="description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="actions">
          <button type="submit" disabled={saving}>Registar entrada</button>
        </div>
      </form>
      {status && <p data-testid="passaporte-status" className="meta" style={{ marginTop: 12 }}>{status}</p>}
      {created && (
        <section data-testid="passaporte-entrada-criada" className="notice-ok">
          <strong>Entrada criada</strong>
          <span data-testid="passaporte-entry-id" style={{ display: 'none' }}>{created.id}</span>
          <div><span data-testid="passaporte-entry-type">{created.type}</span> — <span data-testid="passaporte-entry-description">{created.description}</span></div>
        </section>
      )}
    </section>
  );
}

export default function PassaporteClinicoPage({ token, role, animais = [], animal, records = [], canEdit, defaultDate, error }) {
  const [entries, setEntries] = useState(records);
  const isVet = role === 'VETERINARIO';

  if (error) {
    return (
      <main>
        <h1>MIAU — Passaporte Clínico Digital</h1>
        <p role="alert">{error}</p>
      </main>
    );
  }

  const ordered = [...entries].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Passaporte Clínico Digital</h1>
        <p>O registo clínico de um animal: identificação, vacinas, tratamentos, exames e observações.</p>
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
            <button type="submit">Abrir passaporte</button>
          </div>
        </form>
      )}

      <section className="card passport-id" aria-labelledby="identificacao">
        <div className="passport-avatar" aria-hidden="true">{animal.species === 'Felino' ? '🐱' : '🐶'}</div>
        <div>
          <p className="meta" style={{ marginBottom: 2 }}>Passaporte de</p>
          <h2 id="identificacao" style={{ fontSize: '1.6rem', marginBottom: 12 }}>{animal.name}</h2>
          <dl>
            <dt>Espécie / raça</dt>
            <dd>{animal.species}{animal.breed ? ` — ${animal.breed}` : ''}</dd>
            <dt>Data de nascimento</dt>
            <dd>{formatData(animal.birthDate)}</dd>
            <dt>Microchip</dt>
            <dd>{animal.microchip}</dd>
            <dt>Peso</dt>
            <dd>{animal.weight} kg</dd>
            {animal.tutorName && (<><dt>Tutor</dt><dd>{animal.tutorName}</dd></>)}
          </dl>
        </div>
      </section>

      {canEdit && <EntradaForm token={token} animal={animal} defaultDate={defaultDate} onCreated={(entry) => setEntries((prev) => [...prev, entry])} />}
      {isVet && !canEdit && (
        <p className="meta card" data-testid="passaporte-sem-permissao">Só pode consultar este passaporte: para registar entradas é necessária uma consulta anterior com {animal.name}.</p>
      )}

      <section className="card" aria-labelledby="entradas">
        <h2 id="entradas">Entradas ({entries.length})</h2>
        {ordered.length === 0 ? (
          <p className="meta">Ainda não há entradas no passaporte.</p>
        ) : (
          <ul className="clean" data-testid="passaporte-entradas">
            {ordered.map((entry) => (
              <li key={entry.id} className="passport-entry">
                <span className={`badge badge-${entry.type}`}>{TIPOS[entry.type] ?? entry.type}</span>
                <div>
                  <div>{entry.description}</div>
                  <div className="meta"><time dateTime={entry.date}>{formatDataHora(entry.date)}</time>{entry.veterinarian ? ` · ${entry.veterinarian}` : ''}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="meta">
        <Link href={`/?animalId=${animal.id}`}>Ver perfil do animal</Link>
      </p>
    </main>
  );
}
